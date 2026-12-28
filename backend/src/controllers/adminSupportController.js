const SupportTicket = require('../models/SupportTicket');
const TicketMessage = require('../models/TicketMessage');
const HelpArticle = require('../models/HelpArticle');
const HelpCategory = require('../models/HelpCategory');
const SupportNotification = require('../models/SupportNotification');
const { ensureSeedSupport } = require('../data/seedSupport');

const ALLOWED_STATUS = new Set(['open', 'in_progress', 'waiting_for_student', 'resolved', 'closed']);
const ALLOWED_PRIORITY = new Set(['low', 'normal', 'high', 'urgent']);

function escapeRegex(value = '') {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function slugify(value = '') {
    return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// @desc    Admin support overview stats + feedback totals (real DB aggregation)
// @route   GET /api/admin/support/overview
exports.getAdminSupportOverview = async (req, res) => {
    try {
        await ensureSeedSupport();
        const [ticketStats, articleStats, categoriesCount] = await Promise.all([
            SupportTicket.aggregate([
                { $group: { _id: '$status', count: { $sum: 1 } } },
            ]),
            HelpArticle.aggregate([
                {
                    $group: {
                        _id: null,
                        totalArticles: { $sum: 1 },
                        publishedArticles: { $sum: { $cond: ['$isPublished', 1, 0] } },
                        totalViews: { $sum: '$views' },
                        helpfulTotal: { $sum: '$helpfulCount' },
                        notHelpfulTotal: { $sum: '$notHelpfulCount' },
                    },
                },
            ]),
            HelpCategory.countDocuments({ isActive: true }),
        ]);

        const byStatus = {
            open: 0,
            in_progress: 0,
            waiting_for_student: 0,
            resolved: 0,
            closed: 0,
        };
        let totalTickets = 0;
        for (const row of ticketStats) {
            if (byStatus[row._id] !== undefined) byStatus[row._id] = row.count;
            totalTickets += row.count;
        }
        const unresolved = byStatus.open + byStatus.in_progress + byStatus.waiting_for_student;

        const art = articleStats[0] || {
            totalArticles: 0,
            publishedArticles: 0,
            totalViews: 0,
            helpfulTotal: 0,
            notHelpfulTotal: 0,
        };

        return res.json({
            tickets: {
                total: totalTickets,
                unresolved,
                byStatus,
            },
            knowledgeBase: {
                categories: categoriesCount,
                ...art,
            },
            emailConfigured: false,
        });
    } catch (error) {
        console.error('[AdminSupport] getOverview error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load support overview' });
    }
};

// @desc    Admin paginated ticket listing with search & filters
// @route   GET /api/admin/support/tickets
exports.listAdminTickets = async (req, res) => {
    try {
        const filter = {};
        if (req.query.status && ALLOWED_STATUS.has(req.query.status)) {
            filter.status = req.query.status;
        }
        if (req.query.priority && ALLOWED_PRIORITY.has(req.query.priority)) {
            filter.priority = req.query.priority;
        }
        if (req.query.category && req.query.category !== 'ALL') {
            filter.categorySlug = String(req.query.category).toLowerCase().trim();
        }
        const q = String(req.query.q || '').trim();
        if (q) {
            const re = new RegExp(escapeRegex(q), 'i');
            filter.$or = [{ ticketNumber: re }, { subject: re }, { description: re }];
        }

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

        const [total, tickets] = await Promise.all([
            SupportTicket.countDocuments(filter),
            SupportTicket.find(filter)
                .populate('userId', 'name email')
                .sort({ updatedAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
        ]);

        return res.json({
            tickets,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        });
    } catch (error) {
        console.error('[AdminSupport] listTickets error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load support tickets' });
    }
};

// @desc    Admin updates ticket status or priority
// @route   PATCH /api/admin/support/tickets/:id
exports.updateAdminTicket = async (req, res) => {
    try {
        const ticket = await SupportTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }

        const prevStatus = ticket.status;
        if (req.body.status !== undefined) {
            if (!ALLOWED_STATUS.has(req.body.status)) {
                return res.status(400).json({ success: false, message: 'Invalid status' });
            }
            ticket.status = req.body.status;
            if (req.body.status === 'resolved') ticket.resolvedAt = new Date();
            if (req.body.status === 'closed') ticket.closedAt = new Date();
        }
        if (req.body.priority !== undefined) {
            if (!ALLOWED_PRIORITY.has(req.body.priority)) {
                return res.status(400).json({ success: false, message: 'Invalid priority' });
            }
            ticket.priority = req.body.priority;
        }
        ticket.updatedAt = new Date();
        await ticket.save();

        if (req.body.status && req.body.status !== prevStatus) {
            const label = req.body.status.replace(/_/g, ' ');
            await SupportNotification.create({
                userId: ticket.userId,
                ticketId: ticket._id,
                ticketNumber: ticket.ticketNumber,
                type: req.body.status === 'resolved' ? 'ticket_resolved' : 'status_changed',
                title: `Ticket ${ticket.ticketNumber} is now ${label}`,
                message: `Your support request "${ticket.subject}" was updated to ${label}.`,
            });
        }

        return res.json({ ticket });
    } catch (error) {
        console.error('[AdminSupport] updateTicket error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update ticket' });
    }
};

// @desc    Admin replies to a ticket
// @route   POST /api/admin/support/tickets/:id/messages
exports.replyAdminTicket = async (req, res) => {
    try {
        const ticket = await SupportTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        const body = String(req.body.body || '').trim();
        if (!body || body.length > 5000) {
            return res.status(400).json({ success: false, message: 'Reply body is required (max 5000 chars).' });
        }

        const msg = await TicketMessage.create({
            ticketId: ticket._id,
            senderId: req.user._id,
            senderRole: 'admin',
            senderName: req.user.name || 'Support Admin',
            body,
            attachments: [],
        });

        if (req.body.status && ALLOWED_STATUS.has(req.body.status)) {
            ticket.status = req.body.status;
            if (req.body.status === 'resolved') ticket.resolvedAt = new Date();
        } else if (ticket.status === 'open') {
            ticket.status = 'waiting_for_student';
        }
        ticket.lastMessageAt = new Date();
        ticket.updatedAt = new Date();
        await ticket.save();

        await SupportNotification.create({
            userId: ticket.userId,
            ticketId: ticket._id,
            ticketNumber: ticket.ticketNumber,
            type: 'admin_reply',
            title: `New reply on ${ticket.ticketNumber}`,
            message: `Support replied to "${ticket.subject}".`,
        });

        return res.status(201).json({ message: msg, ticket });
    } catch (error) {
        console.error('[AdminSupport] replyTicket error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to send admin reply' });
    }
};

// @desc    Admin lists all articles (including unpublished)
// @route   GET /api/admin/support/articles
exports.listAdminArticles = async (req, res) => {
    try {
        await ensureSeedSupport();
        const articles = await HelpArticle.find().sort({ updatedAt: -1 }).lean();
        return res.json({ articles });
    } catch (error) {
        console.error('[AdminSupport] listArticles error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load articles' });
    }
};

// @desc    Admin creates a help article
// @route   POST /api/admin/support/articles
exports.createAdminArticle = async (req, res) => {
    try {
        const title = String(req.body.title || '').trim();
        const summary = String(req.body.summary || '').trim();
        const content = String(req.body.content || '').trim();
        const categorySlug = String(req.body.categorySlug || '').toLowerCase().trim();
        const slug = slugify(req.body.slug || title);

        if (!title || !summary || !content || !categorySlug || !slug) {
            return res.status(400).json({ success: false, message: 'title, summary, content, and categorySlug are required.' });
        }

        const exists = await HelpArticle.findOne({ slug }).lean();
        if (exists) {
            return res.status(409).json({ success: false, message: 'An article with this slug already exists.' });
        }

        const article = await HelpArticle.create({
            slug,
            title,
            summary,
            content,
            categorySlug,
            tags: Array.isArray(req.body.tags) ? req.body.tags : [],
            articleType: ['guide', 'faq', 'troubleshooting'].includes(req.body.articleType) ? req.body.articleType : 'guide',
            isPublished: req.body.isPublished !== false,
            isPopular: Boolean(req.body.isPopular),
            createdBy: req.user._id,
        });

        return res.status(201).json({ article });
    } catch (error) {
        console.error('[AdminSupport] createArticle error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to create article' });
    }
};

// @desc    Admin updates a help article
// @route   PATCH /api/admin/support/articles/:id
exports.updateAdminArticle = async (req, res) => {
    try {
        const article = await HelpArticle.findById(req.params.id);
        if (!article) {
            return res.status(404).json({ success: false, message: 'Article not found' });
        }
        const fields = ['title', 'summary', 'content', 'categorySlug', 'articleType', 'isPublished', 'isPopular', 'tags'];
        for (const f of fields) {
            if (req.body[f] !== undefined) article[f] = req.body[f];
        }
        article.updatedAt = new Date();
        await article.save();
        return res.json({ article });
    } catch (error) {
        console.error('[AdminSupport] updateArticle error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update article' });
    }
};

// @desc    Admin deletes a help article
// @route   DELETE /api/admin/support/articles/:id
exports.deleteAdminArticle = async (req, res) => {
    try {
        const deleted = await HelpArticle.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: 'Article not found' });
        }
        return res.json({ success: true, deletedId: req.params.id });
    } catch (error) {
        console.error('[AdminSupport] deleteArticle error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to delete article' });
    }
};
