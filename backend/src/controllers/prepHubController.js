const PrepContentItem = require('../models/PrepContentItem');
const PrepUserProgress = require('../models/PrepUserProgress');
const AIInterviewQuestion = require('../models/AIInterviewQuestion');
const { ensureSeedPrepHub, loadPrepHubDataset } = require('../data/seedPrepHub');
const { ensureSeedAIEngineering } = require('../data/seedAIEngineering');

const ALLOWED_SECTIONS = new Set(['ai_ml', 'cs_roadmap', 'placement_dsa']);
const ALLOWED_TYPES = new Set([
    'interview_question',
    'coding_problem',
    'roadmap_item',
    'markdown_guide',
    'pdf_resource',
    'external_reference',
]);
const ALLOWED_DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced']);
const ALLOWED_STATUS = new Set(['unseen', 'practiced', 'completed', 'confident']);
const ALLOWED_IMPORT_STATUS = new Set(['imported', 'reference_only', 'pending_license_review']);

function escapeRegex(value = '') {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeItem(doc, prog) {
    return {
        contentId: doc.contentId,
        hubSection: doc.hubSection,
        contentType: doc.contentType,
        title: doc.title,
        description: doc.description,
        bodyMarkdown: doc.bodyMarkdown ?? null,
        answer: doc.answer ?? null,
        answerAvailability: doc.answerAvailability,
        category: doc.category,
        categorySlug: doc.categorySlug,
        subcategory: doc.subcategory,
        difficulty: doc.difficulty,
        difficultyOrigin: doc.difficultyOrigin,
        tags: doc.tags || [],
        referenceLinks: doc.referenceLinks || [],
        sources: doc.sources || [],
        license: doc.license,
        attribution: doc.attribution,
        importStatus: doc.importStatus,
        supplementaryExplanation: doc.supplementaryExplanation || null,
        order: doc.order,
        userState: {
            bookmarked: Boolean(prog?.bookmarked),
            status: prog?.status || 'unseen',
            notes: prog?.notes || '',
            practiceCount: prog?.practiceCount || 0,
            lastVisitedAt: prog?.lastVisitedAt || null,
        },
    };
}

function buildFilter(query) {
    const filter = { isPublished: true };
    if (query.section && ALLOWED_SECTIONS.has(query.section)) {
        filter.hubSection = query.section;
    }
    if (query.category && query.category !== 'ALL') {
        filter.categorySlug = String(query.category).toLowerCase().trim();
    }
    if (query.contentType && ALLOWED_TYPES.has(query.contentType)) {
        filter.contentType = query.contentType;
    }
    if (query.difficulty && ALLOWED_DIFFICULTIES.has(query.difficulty)) {
        filter.difficulty = query.difficulty;
    }
    if (query.importStatus && ALLOWED_IMPORT_STATUS.has(query.importStatus)) {
        filter.importStatus = query.importStatus;
    }
    const q = String(query.q || '').trim();
    if (q) {
        const re = new RegExp(escapeRegex(q), 'i');
        filter.$or = [{ title: re }, { description: re }, { category: re }, { tags: re }];
    }
    return filter;
}

// @desc    Overview stats for all 4 Preparation Hub pillars (including untouched AI Engineering bank)
// @route   GET /api/prep-hub/overview
exports.getOverview = async (req, res) => {
    try {
        await Promise.all([ensureSeedPrepHub(), ensureSeedAIEngineering()]);
        const userId = req.user._id;
        const dataset = loadPrepHubDataset();

        const [items, progressDocs, aiBankCount] = await Promise.all([
            PrepContentItem.find({ isPublished: true })
                .select('contentId hubSection category categorySlug contentType importStatus license.name order')
                .lean(),
            PrepUserProgress.find({ userId })
                .select('contentId hubSection bookmarked status')
                .lean(),
            AIInterviewQuestion.countDocuments({ isPublished: true }),
        ]);

        const progMap = new Map(progressDocs.map((p) => [p.contentId, p]));
        const sectionStats = {
            ai_ml: { total: 0, completed: 0, bookmarked: 0 },
            cs_roadmap: { total: 0, completed: 0, bookmarked: 0 },
            placement_dsa: { total: 0, completed: 0, bookmarked: 0 },
        };
        const categoryMap = new Map();

        for (const item of items) {
            const s = sectionStats[item.hubSection];
            if (s) s.total += 1;

            const catKey = `${item.hubSection}::${item.categorySlug}`;
            if (!categoryMap.has(catKey)) {
                categoryMap.set(catKey, {
                    hubSection: item.hubSection,
                    name: item.category,
                    slug: item.categorySlug,
                    total: 0,
                    completed: 0,
                    order: item.order || 0,
                });
            }
            const cat = categoryMap.get(catKey);
            cat.total += 1;

            const p = progMap.get(item.contentId);
            if (p?.bookmarked && s) s.bookmarked += 1;
            if (p && (p.status === 'completed' || p.status === 'confident' || p.status === 'practiced')) {
                if (s) s.completed += 1;
                cat.completed += 1;
            }
        }

        const categoriesBySection = {
            ai_ml: [],
            cs_roadmap: [],
            placement_dsa: [],
        };
        for (const cat of categoryMap.values()) {
            categoriesBySection[cat.hubSection]?.push(cat);
        }
        for (const key of Object.keys(categoriesBySection)) {
            categoriesBySection[key].sort((a, b) => a.order - b.order);
        }

        return res.json({
            sections: sectionStats,
            aiEngineeringBankCount: aiBankCount,
            categoriesBySection,
            metadata: dataset.metadata,
        });
    } catch (error) {
        console.error('[PrepHub] getOverview error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load Preparation Hub overview' });
    }
};

// @desc    Searchable, paginated, filterable list of Preparation Hub items
// @route   GET /api/prep-hub/items
exports.getItems = async (req, res) => {
    try {
        await ensureSeedPrepHub();
        const userId = req.user._id;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const filter = buildFilter(req.query);

        const statusFilter = req.query.status && ALLOWED_STATUS.has(req.query.status) ? req.query.status : null;
        const bookmarkedOnly = req.query.bookmarked === 'true';

        if (bookmarkedOnly || statusFilter) {
            if (statusFilter === 'unseen') {
                const seenDocs = await PrepUserProgress.find({
                    userId,
                    status: { $in: ['practiced', 'completed', 'confident'] },
                })
                    .select('contentId')
                    .lean();
                const seenIds = seenDocs.map((d) => d.contentId);
                if (bookmarkedOnly) {
                    const bmDocs = await PrepUserProgress.find({ userId, bookmarked: true })
                        .select('contentId')
                        .lean();
                    filter.contentId = {
                        $in: bmDocs.map((d) => d.contentId).filter((id) => !seenIds.includes(id)),
                    };
                } else if (seenIds.length > 0) {
                    filter.contentId = { $nin: seenIds };
                }
            } else {
                const pQuery = { userId };
                if (bookmarkedOnly) pQuery.bookmarked = true;
                if (statusFilter) pQuery.status = statusFilter;
                const matching = await PrepUserProgress.find(pQuery).select('contentId').lean();
                filter.contentId = { $in: matching.map((d) => d.contentId) };
            }
        }

        const [total, docs] = await Promise.all([
            PrepContentItem.countDocuments(filter),
            PrepContentItem.find(filter)
                .sort({ order: 1, contentId: 1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .select('-bodyMarkdown -answer')
                .lean(),
        ]);

        const ids = docs.map((d) => d.contentId);
        const progDocs = await PrepUserProgress.find({
            userId,
            contentId: { $in: ids },
        }).lean();
        const progMap = new Map(progDocs.map((p) => [p.contentId, p]));

        return res.json({
            items: docs.map((d) => serializeItem(d, progMap.get(d.contentId))),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        });
    } catch (error) {
        console.error('[PrepHub] getItems error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load Preparation Hub items' });
    }
};

// @desc    Sample random items for self-paced practice
// @route   GET /api/prep-hub/items/random
exports.getRandomItems = async (req, res) => {
    try {
        await ensureSeedPrepHub();
        const userId = req.user._id;
        const count = Math.min(20, Math.max(1, parseInt(req.query.count, 10) || 1));
        const filter = buildFilter(req.query);

        const sampled = await PrepContentItem.aggregate([
            { $match: filter },
            { $sample: { size: count } },
        ]);

        const ids = sampled.map((d) => d.contentId);
        const progDocs = await PrepUserProgress.find({ userId, contentId: { $in: ids } }).lean();
        const progMap = new Map(progDocs.map((p) => [p.contentId, p]));

        return res.json({
            items: sampled.map((d) => serializeItem(d, progMap.get(d.contentId))),
            count: sampled.length,
        });
    } catch (error) {
        console.error('[PrepHub] getRandomItems error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to sample random items' });
    }
};

// @desc    Get single item detail (including full Markdown answer if available)
// @route   GET /api/prep-hub/items/:contentId
exports.getItemById = async (req, res) => {
    try {
        await ensureSeedPrepHub();
        const userId = req.user._id;
        const { contentId } = req.params;

        const doc = await PrepContentItem.findOne({ contentId, isPublished: true }).lean();
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Item not found' });
        }

        const prog = await PrepUserProgress.findOne({ userId, contentId: doc.contentId }).lean();
        return res.json({ item: serializeItem(doc, prog) });
    } catch (error) {
        console.error('[PrepHub] getItemById error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load item details' });
    }
};

// @desc    Toggle bookmark on a PrepContentItem
// @route   PATCH /api/prep-hub/items/:contentId/bookmark
exports.toggleBookmark = async (req, res) => {
    try {
        await ensureSeedPrepHub();
        const userId = req.user._id;
        const { contentId } = req.params;

        const doc = await PrepContentItem.findOne({ contentId, isPublished: true })
            .select('_id contentId hubSection')
            .lean();
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Item not found' });
        }

        const existing = await PrepUserProgress.findOne({ userId, contentId: doc.contentId });
        const nextBookmarked = !existing?.bookmarked;

        const updated = await PrepUserProgress.findOneAndUpdate(
            { userId, contentId: doc.contentId },
            {
                $set: { bookmarked: nextBookmarked, updatedAt: new Date() },
                $setOnInsert: {
                    itemId: doc._id,
                    hubSection: doc.hubSection,
                    status: 'unseen',
                    notes: '',
                    practiceCount: 0,
                },
            },
            { upsert: true, new: true }
        ).lean();

        return res.json({
            contentId: doc.contentId,
            bookmarked: updated.bookmarked,
            status: updated.status,
        });
    } catch (error) {
        console.error('[PrepHub] toggleBookmark error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to toggle bookmark' });
    }
};

// @desc    Update status / completion / personal notes on a PrepContentItem
// @route   PATCH /api/prep-hub/items/:contentId/progress
exports.updateProgress = async (req, res) => {
    try {
        await ensureSeedPrepHub();
        const userId = req.user._id;
        const { contentId } = req.params;
        const { status, notes, incrementPractice } = req.body;

        const doc = await PrepContentItem.findOne({ contentId, isPublished: true })
            .select('_id contentId hubSection')
            .lean();
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Item not found' });
        }

        const setFields = { updatedAt: new Date() };
        if (status !== undefined) {
            if (!ALLOWED_STATUS.has(status)) {
                return res.status(400).json({ success: false, message: 'Invalid status value' });
            }
            setFields.status = status;
            if (status !== 'unseen') setFields.lastVisitedAt = new Date();
        }
        if (notes !== undefined) {
            setFields.notes = String(notes).slice(0, 4000);
        }

        const updateOp = {
            $set: setFields,
            $setOnInsert: {
                itemId: doc._id,
                hubSection: doc.hubSection,
                bookmarked: false,
            },
        };
        if (incrementPractice) {
            updateOp.$inc = { practiceCount: 1 };
            setFields.lastVisitedAt = new Date();
        } else {
            updateOp.$setOnInsert.practiceCount = 0;
        }
        if (status === undefined) updateOp.$setOnInsert.status = 'unseen';
        if (notes === undefined) updateOp.$setOnInsert.notes = '';

        const updated = await PrepUserProgress.findOneAndUpdate(
            { userId, contentId: doc.contentId },
            updateOp,
            { upsert: true, new: true }
        ).lean();

        return res.json({
            contentId: doc.contentId,
            userState: {
                bookmarked: Boolean(updated.bookmarked),
                status: updated.status,
                notes: updated.notes || '',
                practiceCount: updated.practiceCount || 0,
                lastVisitedAt: updated.lastVisitedAt || null,
            },
        });
    } catch (error) {
        console.error('[PrepHub] updateProgress error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to save progress' });
    }
};
