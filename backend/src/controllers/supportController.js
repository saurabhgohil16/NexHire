const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const HelpCategory = require('../models/HelpCategory');
const HelpArticle = require('../models/HelpArticle');
const ArticleFeedback = require('../models/ArticleFeedback');
const SupportTicket = require('../models/SupportTicket');
const TicketMessage = require('../models/TicketMessage');
const SupportNotification = require('../models/SupportNotification');
const { ensureSeedSupport } = require('../data/seedSupport');
const { UPLOAD_DIR } = require('../middleware/supportUpload');

const ALLOWED_PRIORITIES = new Set(['low', 'normal', 'high', 'urgent']);

function escapeRegex(value = '') {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mapUploadedFiles(files = []) {
    return files.map((f) => ({
        storedName: f.filename,
        originalName: path.basename(f.originalname || 'attachment').slice(0, 120),
        mimeType: f.mimetype,
        sizeBytes: f.size,
    }));
}

function generateTicketNumber() {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    return `NH-${datePart}-${suffix}`;
}

// @desc    Get active help categories with published article counts
// @route   GET /api/support/categories
exports.getCategories = async (req, res) => {
    try {
        await ensureSeedSupport();
        const [categories, counts] = await Promise.all([
            HelpCategory.find({ isActive: true }).sort({ order: 1, name: 1 }).lean(),
            HelpArticle.aggregate([
                { $match: { isPublished: true } },
                { $group: { _id: '$categorySlug', count: { $sum: 1 } } },
            ]),
        ]);
        const countMap = new Map(counts.map((c) => [c._id, c.count]));
        return res.json({
            categories: categories.map((c) => ({
                ...c,
                articleCount: countMap.get(c.slug) || 0,
            })),
        });
    } catch (error) {
        console.error('[Support] getCategories error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load help categories' });
    }
};

// @desc    Search/filter published help articles
// @route   GET /api/support/articles
exports.getArticles = async (req, res) => {
    try {
        await ensureSeedSupport();
        const filter = { isPublished: true };
        if (req.query.category && req.query.category !== 'ALL') {
            filter.categorySlug = String(req.query.category).toLowerCase().trim();
        }
        if (req.query.type && ['guide', 'faq', 'troubleshooting'].includes(req.query.type)) {
            filter.articleType = req.query.type;
        }
        if (req.query.popular === 'true') {
            filter.isPopular = true;
        }
        const q = String(req.query.q || '').trim();
        if (q) {
            const re = new RegExp(escapeRegex(q), 'i');
            filter.$or = [{ title: re }, { summary: re }, { content: re }, { tags: re }];
        }

        const sortMode = req.query.sort === 'recent'
            ? { updatedAt: -1 }
            : req.query.sort === 'views'
                ? { views: -1, updatedAt: -1 }
                : { isPopular: -1, views: -1, updatedAt: -1 };

        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 25));
        const articles = await HelpArticle.find(filter)
            .sort(sortMode)
            .limit(limit)
            .select('-content')
            .lean();

        return res.json({ articles });
    } catch (error) {
        console.error('[Support] getArticles error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load help articles' });
    }
};

// @desc    Get single article detail + increment views + related articles + user feedback
// @route   GET /api/support/articles/:slug
exports.getArticleBySlug = async (req, res) => {
    try {
        await ensureSeedSupport();
        const slug = String(req.params.slug).toLowerCase().trim();

        const article = await HelpArticle.findOneAndUpdate(
            { slug, isPublished: true },
            { $inc: { views: 1 } },
            { new: true }
        ).lean();

        if (!article) {
            return res.status(404).json({ success: false, message: 'Article not found' });
        }

        const [category, related, feedback] = await Promise.all([
            HelpCategory.findOne({ slug: article.categorySlug }).select('slug name icon').lean(),
            HelpArticle.find({
                categorySlug: article.categorySlug,
                slug: { $ne: article.slug },
                isPublished: true,
            })
                .sort({ isPopular: -1, views: -1 })
                .limit(4)
                .select('slug title summary articleType updatedAt')
                .lean(),
            ArticleFeedback.findOne({ articleId: article._id, userId: req.user._id }).lean(),
        ]);

        return res.json({
            article,
            category: category || null,
            relatedArticles: related,
            userFeedback: feedback ? (feedback.helpful ? 'helpful' : 'not_helpful') : null,
        });
    } catch (error) {
        console.error('[Support] getArticleBySlug error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load article' });
    }
};

// @desc    Submit or toggle helpful / not helpful feedback on an article
// @route   POST /api/support/articles/:id/feedback
exports.submitArticleFeedback = async (req, res) => {
    try {
        const { id } = req.params;
        const { helpful } = req.body;
        if (typeof helpful !== 'boolean') {
            return res.status(400).json({ success: false, message: 'helpful boolean is required' });
        }

        const article = await HelpArticle.findOne({ _id: id, isPublished: true });
        if (!article) {
            return res.status(404).json({ success: false, message: 'Article not found' });
        }

        const existing = await ArticleFeedback.findOne({ articleId: article._id, userId: req.user._id });
        if (!existing) {
            await ArticleFeedback.create({ articleId: article._id, userId: req.user._id, helpful });
            if (helpful) article.helpfulCount += 1;
            else article.notHelpfulCount += 1;
            await article.save();
        } else if (existing.helpful !== helpful) {
            existing.helpful = helpful;
            existing.updatedAt = new Date();
            await existing.save();
            if (helpful) {
                article.helpfulCount += 1;
                article.notHelpfulCount = Math.max(0, article.notHelpfulCount - 1);
            } else {
                article.notHelpfulCount += 1;
                article.helpfulCount = Math.max(0, article.helpfulCount - 1);
            }
            await article.save();
        }

        return res.json({
            helpfulCount: article.helpfulCount,
            notHelpfulCount: article.notHelpfulCount,
            userFeedback: helpful ? 'helpful' : 'not_helpful',
        });
    } catch (error) {
        console.error('[Support] submitArticleFeedback error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to save feedback' });
    }
};

// @desc    Create a new support ticket (with optional attachments)
// @route   POST /api/support/tickets
exports.createTicket = async (req, res) => {
    try {
        await ensureSeedSupport();
        const subject = String(req.body.subject || '').trim();
        const description = String(req.body.description || '').trim();
        const categorySlug = String(req.body.categorySlug || 'technical-issues').toLowerCase().trim();
        const priority = ALLOWED_PRIORITIES.has(req.body.priority) ? req.body.priority : 'normal';

        if (subject.length < 4 || subject.length > 180) {
            return res.status(400).json({ success: false, message: 'Subject must be between 4 and 180 characters.' });
        }
        if (description.length < 10 || description.length > 5000) {
            return res.status(400).json({ success: false, message: 'Description must be between 10 and 5000 characters.' });
        }

        const catExists = await HelpCategory.findOne({ slug: categorySlug }).lean();
        if (!catExists) {
            return res.status(400).json({ success: false, message: 'Invalid support category.' });
        }

        const attachments = mapUploadedFiles(req.files || []);
        const ticket = await SupportTicket.create({
            ticketNumber: generateTicketNumber(),
            userId: req.user._id,
            categorySlug,
            subject,
            description,
            priority,
            status: 'open',
            attachments,
            lastMessageAt: new Date(),
        });

        await TicketMessage.create({
            ticketId: ticket._id,
            senderId: req.user._id,
            senderRole: 'student',
            senderName: req.user.name || 'Student',
            body: description,
            attachments,
        });

        await SupportNotification.create({
            userId: req.user._id,
            ticketId: ticket._id,
            ticketNumber: ticket.ticketNumber,
            type: 'ticket_created',
            title: `Ticket ${ticket.ticketNumber} created`,
            message: `We received your request: "${ticket.subject}". Notifications are delivered in-app.`,
        });

        return res.status(201).json({
            ticket,
            emailNotificationSent: false,
            notificationNote: 'In-app notification created. External email delivery is not configured.',
        });
    } catch (error) {
        console.error('[Support] createTicket error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to create support ticket' });
    }
};

// @desc    List current student's support tickets
// @route   GET /api/support/tickets
exports.getMyTickets = async (req, res) => {
    try {
        const filter = { userId: req.user._id };
        if (req.query.status && ['open', 'in_progress', 'waiting_for_student', 'resolved', 'closed'].includes(req.query.status)) {
            filter.status = req.query.status;
        }
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 15));

        const [total, tickets] = await Promise.all([
            SupportTicket.countDocuments(filter),
            SupportTicket.find(filter)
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
        console.error('[Support] getMyTickets error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load tickets' });
    }
};

// @desc    Get single ticket + messages (owner-only unless admin)
// @route   GET /api/support/tickets/:id
exports.getTicketDetail = async (req, res) => {
    try {
        const ticket = await SupportTicket.findById(req.params.id).lean();
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        const isOwner = String(ticket.userId) === String(req.user._id);
        if (!isOwner && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Access denied to this ticket' });
        }

        const [messages, category] = await Promise.all([
            TicketMessage.find({ ticketId: ticket._id }).sort({ createdAt: 1 }).lean(),
            HelpCategory.findOne({ slug: ticket.categorySlug }).select('slug name').lean(),
        ]);

        return res.json({ ticket, messages, category: category || null });
    } catch (error) {
        console.error('[Support] getTicketDetail error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load ticket details' });
    }
};

// @desc    Student replies to their own ticket
// @route   POST /api/support/tickets/:id/messages
exports.replyToTicket = async (req, res) => {
    try {
        const ticket = await SupportTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        if (String(ticket.userId) !== String(req.user._id)) {
            return res.status(403).json({ success: false, message: 'Access denied to this ticket' });
        }
        if (ticket.status === 'closed') {
            return res.status(400).json({ success: false, message: 'Closed tickets cannot receive new replies.' });
        }

        const body = String(req.body.body || '').trim();
        if (!body || body.length > 5000) {
            return res.status(400).json({ success: false, message: 'Reply message is required (max 5000 chars).' });
        }

        const attachments = mapUploadedFiles(req.files || []);
        const msg = await TicketMessage.create({
            ticketId: ticket._id,
            senderId: req.user._id,
            senderRole: 'student',
            senderName: req.user.name || 'Student',
            body,
            attachments,
        });

        if (ticket.status === 'waiting_for_student' || ticket.status === 'resolved') {
            ticket.status = 'open';
        }
        ticket.lastMessageAt = new Date();
        ticket.updatedAt = new Date();
        await ticket.save();

        return res.status(201).json({ message: msg, ticket });
    } catch (error) {
        console.error('[Support] replyToTicket error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to send reply' });
    }
};

// @desc    Student closes their own ticket
// @route   PATCH /api/support/tickets/:id/close
exports.closeMyTicket = async (req, res) => {
    try {
        const ticket = await SupportTicket.findById(req.params.id);
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        if (String(ticket.userId) !== String(req.user._id)) {
            return res.status(403).json({ success: false, message: 'Access denied to this ticket' });
        }
        ticket.status = 'closed';
        ticket.closedAt = new Date();
        ticket.updatedAt = new Date();
        await ticket.save();

        return res.json({ ticket });
    } catch (error) {
        console.error('[Support] closeMyTicket error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to close ticket' });
    }
};

// @desc    Download attachment securely (owner or admin only)
// @route   GET /api/support/tickets/:id/attachments/:storedName
exports.downloadAttachment = async (req, res) => {
    try {
        const ticket = await SupportTicket.findById(req.params.id).lean();
        if (!ticket) {
            return res.status(404).json({ success: false, message: 'Ticket not found' });
        }
        const isOwner = String(ticket.userId) === String(req.user._id);
        if (!isOwner && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }

        const safeFile = path.basename(req.params.storedName);
        const fullPath = path.join(UPLOAD_DIR, safeFile);
        if (!fullPath.startsWith(UPLOAD_DIR) || !fs.existsSync(fullPath)) {
            return res.status(404).json({ success: false, message: 'Attachment not found' });
        }

        const foundMeta = (ticket.attachments || []).find((a) => a.storedName === safeFile);
        if (!foundMeta) {
            const msgWithFile = await TicketMessage.findOne({
                ticketId: ticket._id,
                'attachments.storedName': safeFile,
            }).lean();
            if (!msgWithFile) {
                return res.status(404).json({ success: false, message: 'Attachment record not found' });
            }
        }

        return res.download(fullPath, foundMeta?.originalName || safeFile);
    } catch (error) {
        console.error('[Support] downloadAttachment error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to download attachment' });
    }
};

// @desc    List student's in-app support notifications
// @route   GET /api/support/notifications
exports.getNotifications = async (req, res) => {
    try {
        const notifications = await SupportNotification.find({ userId: req.user._id })
            .sort({ createdAt: -1 })
            .limit(20)
            .lean();
        const unreadCount = notifications.filter((n) => !n.read).length;
        return res.json({
            notifications,
            unreadCount,
            emailConfigured: false,
        });
    } catch (error) {
        console.error('[Support] getNotifications error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load support notifications' });
    }
};

// @desc    Mark all support notifications as read
// @route   PATCH /api/support/notifications/read
exports.markNotificationsRead = async (req, res) => {
    try {
        await SupportNotification.updateMany({ userId: req.user._id, read: false }, { $set: { read: true } });
        return res.json({ success: true });
    } catch (error) {
        console.error('[Support] markNotificationsRead error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to mark notifications read' });
    }
};
