const AIInterviewQuestion = require('../models/AIInterviewQuestion');
const AIInterviewUserProgress = require('../models/AIInterviewUserProgress');
const {
    ensureSeedAIEngineering,
    loadAIEngineeringDataset,
} = require('../data/seedAIEngineering');

const ALLOWED_DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced']);
const ALLOWED_AVAILABILITY = new Set(['written', 'external_links_only', 'question_only']);
const ALLOWED_STATUS = new Set(['unseen', 'practiced', 'confident']);
const ALLOWED_SUBCATEGORIES = new Set([
    'Concept',
    'Architecture',
    'Scenario',
    'Comparison',
    'Coding',
    'Math & Estimation',
    'Behavioral',
]);

function escapeRegex(value = '') {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function serializeQuestion(doc, prog) {
    return {
        id: doc.questionId,
        questionId: doc.questionId,
        question: doc.question,
        answer: doc.answer ?? null,
        answerAvailability: doc.answerAvailability,
        category: doc.category,
        categorySlug: doc.categorySlug,
        subcategory: doc.subcategory,
        difficulty: doc.difficulty,
        difficultySource: doc.difficultySource || 'nexhire_inferred',
        referenceLinks: doc.referenceLinks || [],
        sourceRepository: doc.sourceRepository,
        attribution: doc.attribution,
        supplementaryExplanation: doc.supplementaryExplanation || null,
        order: doc.order,
        userState: {
            bookmarked: Boolean(prog?.bookmarked),
            status: prog?.status || 'unseen',
            notes: prog?.notes || '',
            practiceCount: prog?.practiceCount || 0,
            lastPracticedAt: prog?.lastPracticedAt || null,
        },
    };
}

function buildQuestionFilter(query) {
    const filter = { isPublished: true };
    if (query.category && query.category !== 'ALL') {
        filter.categorySlug = String(query.category).toLowerCase().trim();
    }
    if (query.subcategory && ALLOWED_SUBCATEGORIES.has(query.subcategory)) {
        filter.subcategory = query.subcategory;
    }
    if (query.difficulty && ALLOWED_DIFFICULTIES.has(query.difficulty)) {
        filter.difficulty = query.difficulty;
    }
    if (query.answerAvailability && ALLOWED_AVAILABILITY.has(query.answerAvailability)) {
        filter.answerAvailability = query.answerAvailability;
    }
    const rawSearch = String(query.q || '').trim();
    if (rawSearch) {
        const re = new RegExp(escapeRegex(rawSearch), 'i');
        filter.$or = [{ question: re }, { category: re }, { subcategory: re }];
    }
    return filter;
}

// @desc    Get categories, counts, Must Know checklist, attribution, and user progress summary
// @route   GET /api/ai-engineering/categories
exports.getCategories = async (req, res) => {
    try {
        await ensureSeedAIEngineering();
        const dataset = loadAIEngineeringDataset();
        const userId = req.user._id;

        const [questions, progressDocs] = await Promise.all([
            AIInterviewQuestion.find({ isPublished: true })
                .select('questionId category categorySlug answerAvailability subcategory order')
                .lean(),
            AIInterviewUserProgress.find({ userId })
                .select('questionKey bookmarked status practiceCount')
                .lean(),
        ]);

        const progMap = new Map(progressDocs.map((p) => [p.questionKey, p]));
        const categoryOrder = new Map(dataset.categories.map((c, idx) => [c.slug, idx]));
        const catMap = new Map();

        let totalWithLinks = 0;
        let totalQuestionOnly = 0;
        let totalWritten = 0;
        let practicedCount = 0;
        let confidentCount = 0;
        let bookmarkedCount = 0;

        for (const q of questions) {
            if (!catMap.has(q.categorySlug)) {
                catMap.set(q.categorySlug, {
                    name: q.category,
                    slug: q.categorySlug,
                    total: 0,
                    withLinks: 0,
                    questionOnly: 0,
                    written: 0,
                    practiced: 0,
                    confident: 0,
                    bookmarked: 0,
                });
            }
            const cat = catMap.get(q.categorySlug);
            cat.total += 1;

            if (q.answerAvailability === 'external_links_only') {
                cat.withLinks += 1;
                totalWithLinks += 1;
            } else if (q.answerAvailability === 'written') {
                cat.written += 1;
                totalWritten += 1;
            } else {
                cat.questionOnly += 1;
                totalQuestionOnly += 1;
            }

            const p = progMap.get(q.questionId);
            if (p?.bookmarked) {
                cat.bookmarked += 1;
                bookmarkedCount += 1;
            }
            if (p?.status === 'practiced') {
                cat.practiced += 1;
                practicedCount += 1;
            } else if (p?.status === 'confident') {
                cat.confident += 1;
                confidentCount += 1;
            }
        }

        const categories = Array.from(catMap.values()).sort(
            (a, b) => (categoryOrder.get(a.slug) ?? 999) - (categoryOrder.get(b.slug) ?? 999)
        );

        return res.json({
            totalQuestions: questions.length,
            totalCategories: categories.length,
            answerCoverage: {
                written: totalWritten,
                externalLinksOnly: totalWithLinks,
                questionOnly: totalQuestionOnly,
            },
            userSummary: {
                unseen: Math.max(0, questions.length - practicedCount - confidentCount),
                practiced: practicedCount,
                confident: confidentCount,
                bookmarked: bookmarkedCount,
                completionPercent:
                    questions.length > 0
                        ? Math.round(((practicedCount + confidentCount) / questions.length) * 100)
                        : 0,
            },
            mustKnow: dataset.mustKnow,
            attribution: dataset.metadata.attribution,
            sourceRepository: dataset.metadata.sourceRepository,
            subcategories: Array.from(ALLOWED_SUBCATEGORIES),
            categories,
        });
    } catch (error) {
        console.error('[AIEngineering] getCategories error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to load AI Engineering categories',
        });
    }
};

// @desc    Paginated, searchable, filterable list of AI Engineering questions
// @route   GET /api/ai-engineering/questions
exports.getQuestions = async (req, res) => {
    try {
        await ensureSeedAIEngineering();
        const userId = req.user._id;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

        const filter = buildQuestionFilter(req.query);
        const statusFilter = req.query.status && req.query.status !== 'ALL' ? req.query.status : null;
        const bookmarkedOnly = req.query.bookmarked === 'true';

        // If user-scoped filters are active, narrow questionKeys first
        if (bookmarkedOnly || (statusFilter && ALLOWED_STATUS.has(statusFilter))) {
            if (statusFilter === 'unseen') {
                const seenDocs = await AIInterviewUserProgress.find({
                    userId,
                    status: { $in: ['practiced', 'confident'] },
                })
                    .select('questionKey')
                    .lean();
                const seenKeys = seenDocs.map((d) => d.questionKey);
                if (seenKeys.length > 0) {
                    filter.questionId = { $nin: seenKeys };
                }
                if (bookmarkedOnly) {
                    const bmDocs = await AIInterviewUserProgress.find({ userId, bookmarked: true })
                        .select('questionKey')
                        .lean();
                    const bmKeys = bmDocs.map((d) => d.questionKey).filter((k) => !seenKeys.includes(k));
                    filter.questionId = { $in: bmKeys };
                }
            } else {
                const pQuery = { userId };
                if (bookmarkedOnly) pQuery.bookmarked = true;
                if (statusFilter && ALLOWED_STATUS.has(statusFilter)) pQuery.status = statusFilter;
                const matchingProg = await AIInterviewUserProgress.find(pQuery)
                    .select('questionKey')
                    .lean();
                filter.questionId = { $in: matchingProg.map((d) => d.questionKey) };
            }
        }

        const [total, docs] = await Promise.all([
            AIInterviewQuestion.countDocuments(filter),
            AIInterviewQuestion.find(filter)
                .sort({ categorySlug: 1, order: 1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
        ]);

        const keys = docs.map((d) => d.questionId);
        const progDocs = await AIInterviewUserProgress.find({
            userId,
            questionKey: { $in: keys },
        }).lean();
        const progMap = new Map(progDocs.map((p) => [p.questionKey, p]));

        return res.json({
            questions: docs.map((d) => serializeQuestion(d, progMap.get(d.questionId))),
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
        });
    } catch (error) {
        console.error('[AIEngineering] getQuestions error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to load AI Engineering questions',
        });
    }
};

// @desc    Get random question(s) for practice sessions (works offline without external AI)
// @route   GET /api/ai-engineering/questions/random
exports.getRandomQuestions = async (req, res) => {
    try {
        await ensureSeedAIEngineering();
        const userId = req.user._id;
        const count = Math.min(30, Math.max(1, parseInt(req.query.count, 10) || 1));

        const filter = buildQuestionFilter(req.query);
        const statusFilter = req.query.status && req.query.status !== 'ALL' ? req.query.status : null;
        const bookmarkedOnly = req.query.bookmarked === 'true';

        if (bookmarkedOnly || (statusFilter && ALLOWED_STATUS.has(statusFilter))) {
            if (statusFilter === 'unseen') {
                const seenDocs = await AIInterviewUserProgress.find({
                    userId,
                    status: { $in: ['practiced', 'confident'] },
                })
                    .select('questionKey')
                    .lean();
                const seenKeys = seenDocs.map((d) => d.questionKey);
                if (bookmarkedOnly) {
                    const bmDocs = await AIInterviewUserProgress.find({ userId, bookmarked: true })
                        .select('questionKey')
                        .lean();
                    filter.questionId = {
                        $in: bmDocs.map((d) => d.questionKey).filter((k) => !seenKeys.includes(k)),
                    };
                } else if (seenKeys.length > 0) {
                    filter.questionId = { $nin: seenKeys };
                }
            } else {
                const pQuery = { userId };
                if (bookmarkedOnly) pQuery.bookmarked = true;
                if (statusFilter && ALLOWED_STATUS.has(statusFilter)) pQuery.status = statusFilter;
                const matchingProg = await AIInterviewUserProgress.find(pQuery)
                    .select('questionKey')
                    .lean();
                filter.questionId = { $in: matchingProg.map((d) => d.questionKey) };
            }
        }

        const sampled = await AIInterviewQuestion.aggregate([
            { $match: filter },
            { $sample: { size: count } },
        ]);

        const keys = sampled.map((d) => d.questionId);
        const progDocs = await AIInterviewUserProgress.find({
            userId,
            questionKey: { $in: keys },
        }).lean();
        const progMap = new Map(progDocs.map((p) => [p.questionKey, p]));

        return res.json({
            questions: sampled.map((d) => serializeQuestion(d, progMap.get(d.questionId))),
            count: sampled.length,
        });
    } catch (error) {
        console.error('[AIEngineering] getRandomQuestions error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to sample random AI Engineering questions',
        });
    }
};

// @desc    Get single question detail + prev/next navigation in same category
// @route   GET /api/ai-engineering/questions/:questionId
exports.getQuestionById = async (req, res) => {
    try {
        await ensureSeedAIEngineering();
        const userId = req.user._id;
        const { questionId } = req.params;

        const doc = await AIInterviewQuestion.findOne({ questionId, isPublished: true }).lean();
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Question not found' });
        }

        const [prog, prevDoc, nextDoc] = await Promise.all([
            AIInterviewUserProgress.findOne({ userId, questionKey: doc.questionId }).lean(),
            AIInterviewQuestion.findOne({
                categorySlug: doc.categorySlug,
                order: { $lt: doc.order },
                isPublished: true,
            })
                .sort({ order: -1 })
                .select('questionId question')
                .lean(),
            AIInterviewQuestion.findOne({
                categorySlug: doc.categorySlug,
                order: { $gt: doc.order },
                isPublished: true,
            })
                .sort({ order: 1 })
                .select('questionId question')
                .lean(),
        ]);

        return res.json({
            question: serializeQuestion(doc, prog),
            navigation: {
                prev: prevDoc ? { questionId: prevDoc.questionId, question: prevDoc.question } : null,
                next: nextDoc ? { questionId: nextDoc.questionId, question: nextDoc.question } : null,
            },
        });
    } catch (error) {
        console.error('[AIEngineering] getQuestionById error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to load question details',
        });
    }
};

// @desc    Toggle bookmark for a question
// @route   PATCH /api/ai-engineering/questions/:questionId/bookmark
exports.toggleBookmark = async (req, res) => {
    try {
        await ensureSeedAIEngineering();
        const userId = req.user._id;
        const { questionId } = req.params;

        const doc = await AIInterviewQuestion.findOne({ questionId, isPublished: true }).select('_id questionId');
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Question not found' });
        }

        const existing = await AIInterviewUserProgress.findOne({ userId, questionKey: doc.questionId });
        const nextBookmarked = !existing?.bookmarked;

        const updated = await AIInterviewUserProgress.findOneAndUpdate(
            { userId, questionKey: doc.questionId },
            {
                $set: {
                    bookmarked: nextBookmarked,
                    updatedAt: new Date(),
                },
                $setOnInsert: {
                    questionId: doc._id,
                    status: 'unseen',
                    notes: '',
                    practiceCount: 0,
                },
            },
            { upsert: true, new: true }
        ).lean();

        return res.json({
            questionId: doc.questionId,
            bookmarked: updated.bookmarked,
            status: updated.status,
        });
    } catch (error) {
        console.error('[AIEngineering] toggleBookmark error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to update bookmark',
        });
    }
};

// @desc    Update self-assessment status, notes, and practice count
// @route   PATCH /api/ai-engineering/questions/:questionId/progress
exports.updateProgress = async (req, res) => {
    try {
        await ensureSeedAIEngineering();
        const userId = req.user._id;
        const { questionId } = req.params;
        const { status, notes, incrementPractice } = req.body;

        const doc = await AIInterviewQuestion.findOne({ questionId, isPublished: true }).select('_id questionId');
        if (!doc) {
            return res.status(404).json({ success: false, message: 'Question not found' });
        }

        const setFields = { updatedAt: new Date() };
        if (status !== undefined) {
            if (!ALLOWED_STATUS.has(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid status. Use unseen, practiced, or confident.',
                });
            }
            setFields.status = status;
            if (status !== 'unseen') {
                setFields.lastPracticedAt = new Date();
            }
        }
        if (notes !== undefined) {
            setFields.notes = String(notes).slice(0, 4000);
        }

        const updateOp = {
            $set: setFields,
            $setOnInsert: {
                questionId: doc._id,
                bookmarked: false,
            },
        };

        if (incrementPractice) {
            updateOp.$inc = { practiceCount: 1 };
            setFields.lastPracticedAt = new Date();
        } else {
            updateOp.$setOnInsert.practiceCount = 0;
        }
        if (status === undefined) {
            updateOp.$setOnInsert.status = 'unseen';
        }
        if (notes === undefined) {
            updateOp.$setOnInsert.notes = '';
        }

        const updated = await AIInterviewUserProgress.findOneAndUpdate(
            { userId, questionKey: doc.questionId },
            updateOp,
            { upsert: true, new: true }
        ).lean();

        return res.json({
            questionId: doc.questionId,
            userState: {
                bookmarked: Boolean(updated.bookmarked),
                status: updated.status,
                notes: updated.notes || '',
                practiceCount: updated.practiceCount || 0,
                lastPracticedAt: updated.lastPracticedAt || null,
            },
        });
    } catch (error) {
        console.error('[AIEngineering] updateProgress error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to update question progress',
        });
    }
};

// @desc    User progress stats summary for AI Engineering Question Bank
// @route   GET /api/ai-engineering/stats
exports.getStats = async (req, res) => {
    try {
        await ensureSeedAIEngineering();
        const userId = req.user._id;

        const [totalQuestions, progressDocs] = await Promise.all([
            AIInterviewQuestion.countDocuments({ isPublished: true }),
            AIInterviewUserProgress.find({ userId })
                .select('bookmarked status practiceCount lastPracticedAt')
                .lean(),
        ]);

        let bookmarked = 0;
        let practiced = 0;
        let confident = 0;
        let totalPracticeRuns = 0;

        for (const p of progressDocs) {
            if (p.bookmarked) bookmarked += 1;
            if (p.status === 'practiced') practiced += 1;
            if (p.status === 'confident') confident += 1;
            totalPracticeRuns += p.practiceCount || 0;
        }

        return res.json({
            totalQuestions,
            unseen: Math.max(0, totalQuestions - practiced - confident),
            practiced,
            confident,
            bookmarked,
            totalPracticeRuns,
            completionPercent:
                totalQuestions > 0 ? Math.round(((practiced + confident) / totalQuestions) * 100) : 0,
        });
    } catch (error) {
        console.error('[AIEngineering] getStats error:', error.message);
        return res.status(500).json({
            success: false,
            message: 'Failed to load AI Engineering stats',
        });
    }
};
