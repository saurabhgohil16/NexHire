const KnowledgeTopic = require('../models/KnowledgeTopic');
const LearningProgress = require('../models/LearningProgress');
const TopicsProgress = require('../models/TopicsProgress');
const { ensureSeedKnowledge } = require('../data/seedKnowledge');

const CATEGORIES = [
    'Programming Languages',
    'Core Computer Science',
    'Web Development',
    'Data Science & AI',
    'System Design',
    'Interview & Placement Prep',
];

// Map interview TopicsProgress subjects to KnowledgeTopic subjects
const SUBJECT_ALIASES = {
    DSA: 'DSA',
    DBMS: 'DBMS',
    OS: 'OS',
    CN: 'CN',
    OOP: 'OOP',
};

// @desc    Knowledge Hub dashboard stats + personalized weak-topic recommendations
// @route   GET /api/learn/dashboard
exports.getDashboard = async (req, res) => {
    try {
        await ensureSeedKnowledge();
        const userId = req.user._id;

        const [topics, progressDocs, weakInterviewTopics] = await Promise.all([
            KnowledgeTopic.find({ isPublished: true }).select('slug category subject title level readMinutes order'),
            LearningProgress.find({ userId }),
            TopicsProgress.find({ userId, averageScore: { $lt: 6 }, totalSessionsCompleted: { $gt: 0 } })
                .select('subject topic averageScore')
                .sort({ averageScore: 1 })
                .limit(5),
        ]);

        const progMap = new Map(progressDocs.map((p) => [String(p.topicId), p]));
        const catStats = new Map(
            CATEGORIES.map((c) => [c, { category: c, total: 0, completed: 0 }])
        );

        let completedCount = 0;
        let bookmarkedCount = 0;

        topics.forEach((t) => {
            if (!catStats.has(t.category)) {
                catStats.set(t.category, { category: t.category, total: 0, completed: 0 });
            }
            catStats.get(t.category).total += 1;

            const prog = progMap.get(String(t._id));
            if (prog?.status === 'completed') {
                completedCount += 1;
                catStats.get(t.category).completed += 1;
            }
            if (prog?.bookmarked) {
                bookmarkedCount += 1;
            }
        });

        // Personalized recommendations from actual weak interview subjects first
        const weakSubjects = new Set(
            weakInterviewTopics
                .map((w) => SUBJECT_ALIASES[w.subject])
                .filter(Boolean)
        );

        const recommendedTopics = topics
            .filter((t) => {
                const prog = progMap.get(String(t._id));
                return prog?.status !== 'completed';
            })
            .sort((a, b) => {
                const aWeak = weakSubjects.has(a.subject) ? 0 : 1;
                const bWeak = weakSubjects.has(b.subject) ? 0 : 1;
                if (aWeak !== bWeak) return aWeak - bWeak;
                return (a.order || 0) - (b.order || 0);
            })
            .slice(0, 4)
            .map((t) => ({
                slug: t.slug,
                title: t.title,
                subject: t.subject,
                category: t.category,
                level: t.level,
                readMinutes: t.readMinutes,
                reason: weakSubjects.has(t.subject)
                    ? `Recommended from your ${t.subject} interview score`
                    : 'Next in your learning path',
            }));

        return res.json({
            totalTopics: topics.length,
            completedCount,
            bookmarkedCount,
            completionPercent:
                topics.length > 0 ? Math.round((completedCount / topics.length) * 100) : 0,
            byCategory: Array.from(catStats.values()),
            recommendedTopics,
            categories: CATEGORIES,
        });
    } catch (error) {
        console.error('[LearnController] getDashboard error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load Knowledge Hub dashboard' });
    }
};

// @desc    Filterable & searchable list of topics with user progress
// @route   GET /api/learn/topics
exports.getTopics = async (req, res) => {
    try {
        await ensureSeedKnowledge();
        const { category, level, status, search } = req.query;

        const filter = { isPublished: true };
        if (category && category !== 'ALL' && CATEGORIES.includes(category)) {
            filter.category = category;
        }
        if (level && ['beginner', 'intermediate', 'advanced'].includes(level)) {
            filter.level = level;
        }
        if (search && String(search).trim()) {
            const safeRegex = String(search)
                .trim()
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.$or = [
                { title: { $regex: safeRegex, $options: 'i' } },
                { subject: { $regex: safeRegex, $options: 'i' } },
                { summary: { $regex: safeRegex, $options: 'i' } },
                { keyTakeaways: { $regex: safeRegex, $options: 'i' } },
            ];
        }

        const [topics, progressDocs] = await Promise.all([
            KnowledgeTopic.find(filter)
                .select('slug category subject title level summary readMinutes order interviewQA quiz')
                .sort({ order: 1 }),
            LearningProgress.find({ userId: req.user._id }),
        ]);

        const progMap = new Map(progressDocs.map((p) => [String(p.topicId), p]));

        let enriched = topics.map((t) => {
            const prog = progMap.get(String(t._id));
            return {
                id: t._id,
                slug: t.slug,
                category: t.category,
                subject: t.subject,
                title: t.title,
                level: t.level,
                summary: t.summary,
                readMinutes: t.readMinutes,
                qaCount: Array.isArray(t.interviewQA) ? t.interviewQA.length : 0,
                quizCount: Array.isArray(t.quiz) ? t.quiz.length : 0,
                completed: prog?.status === 'completed',
                bookmarked: Boolean(prog?.bookmarked),
                bestQuizScore: prog?.bestQuizScore ?? null,
            };
        });

        if (status === 'completed') enriched = enriched.filter((t) => t.completed);
        else if (status === 'bookmarked') enriched = enriched.filter((t) => t.bookmarked);
        else if (status === 'unstarted') enriched = enriched.filter((t) => !t.completed);

        return res.json({
            topics: enriched,
            categories: CATEGORIES,
        });
    } catch (error) {
        console.error('[LearnController] getTopics error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load topics' });
    }
};

// @desc    Full topic content (quiz answers/explanations stripped before submit)
// @route   GET /api/learn/topics/:slug
exports.getTopicBySlug = async (req, res) => {
    try {
        await ensureSeedKnowledge();
        const slug = String(req.params.slug || '').trim().toLowerCase();

        const topic = await KnowledgeTopic.findOne({ slug, isPublished: true });
        if (!topic) {
            return res.status(404).json({ success: false, message: 'Topic not found' });
        }

        const progress = await LearningProgress.findOneAndUpdate(
            { userId: req.user._id, topicId: topic._id },
            {
                $set: { lastViewedAt: new Date() },
                $setOnInsert: { topicSlug: topic.slug, status: 'in_progress', bookmarked: false },
            },
            { upsert: true, returnDocument: 'after' }
        );

        // Resolve only PUBLISHED related topics so draft/unpublished items never leak to students
        const relatedSlugs = Array.isArray(topic.relatedSlugs) ? topic.relatedSlugs : [];
        const relatedTopics =
            relatedSlugs.length > 0
                ? await KnowledgeTopic.find({
                      slug: { $in: relatedSlugs },
                      isPublished: true,
                  })
                      .select('slug title subject category level readMinutes')
                      .lean()
                : [];

        return res.json({
            topic: {
                id: topic._id,
                slug: topic.slug,
                category: topic.category,
                subject: topic.subject,
                title: topic.title,
                level: topic.level,
                summary: topic.summary,
                readMinutes: topic.readMinutes,
                sections: topic.sections,
                interviewQA: topic.interviewQA,
                keyTakeaways: Array.isArray(topic.keyTakeaways) ? topic.keyTakeaways : [],
                relatedTopics,
                quiz: (topic.quiz || []).map((q, index) => ({
                    index,
                    prompt: q.prompt,
                    options: q.options,
                })),
            },
            progress: {
                completed: progress.status === 'completed',
                bookmarked: Boolean(progress.bookmarked),
                bestQuizScore: progress.bestQuizScore ?? null,
                quizAttempts: progress.quizAttempts || 0,
            },
        });
    } catch (error) {
        console.error('[LearnController] getTopicBySlug error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load topic' });
    }
};

// @desc    Toggle bookmark on a topic
// @route   PATCH /api/learn/topics/:slug/bookmark
exports.toggleBookmark = async (req, res) => {
    try {
        await ensureSeedKnowledge();
        const topic = await KnowledgeTopic.findOne({
            slug: String(req.params.slug || '').trim().toLowerCase(),
            isPublished: true,
        });
        if (!topic) {
            return res.status(404).json({ success: false, message: 'Topic not found' });
        }

        const existing = await LearningProgress.findOne({
            userId: req.user._id,
            topicId: topic._id,
        });

        const nextBookmarked = !existing?.bookmarked;
        const updated = await LearningProgress.findOneAndUpdate(
            { userId: req.user._id, topicId: topic._id },
            {
                $set: { bookmarked: nextBookmarked, lastViewedAt: new Date() },
                $setOnInsert: { topicSlug: topic.slug, status: 'in_progress' },
            },
            { upsert: true, returnDocument: 'after' }
        );

        return res.json({ bookmarked: updated.bookmarked });
    } catch (error) {
        console.error('[LearnController] toggleBookmark error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update bookmark' });
    }
};

// @desc    Toggle completion status on a topic
// @route   PATCH /api/learn/topics/:slug/complete
exports.toggleComplete = async (req, res) => {
    try {
        await ensureSeedKnowledge();
        const topic = await KnowledgeTopic.findOne({
            slug: String(req.params.slug || '').trim().toLowerCase(),
            isPublished: true,
        });
        if (!topic) {
            return res.status(404).json({ success: false, message: 'Topic not found' });
        }

        const existing = await LearningProgress.findOne({
            userId: req.user._id,
            topicId: topic._id,
        });

        const nextCompleted = existing?.status !== 'completed';
        const updated = await LearningProgress.findOneAndUpdate(
            { userId: req.user._id, topicId: topic._id },
            {
                $set: {
                    status: nextCompleted ? 'completed' : 'in_progress',
                    completedAt: nextCompleted ? new Date() : null,
                    lastViewedAt: new Date(),
                },
                $setOnInsert: { topicSlug: topic.slug, bookmarked: false },
            },
            { upsert: true, returnDocument: 'after' }
        );

        return res.json({ completed: updated.status === 'completed' });
    } catch (error) {
        console.error('[LearnController] toggleComplete error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update completion status' });
    }
};

// @desc    Grade topic quiz server-side and return instant feedback
// @route   POST /api/learn/topics/:slug/quiz
exports.submitQuiz = async (req, res) => {
    try {
        await ensureSeedKnowledge();
        const topic = await KnowledgeTopic.findOne({
            slug: String(req.params.slug || '').trim().toLowerCase(),
            isPublished: true,
        });
        if (!topic) {
            return res.status(404).json({ success: false, message: 'Topic not found' });
        }

        const submitted = Array.isArray(req.body.answers) ? req.body.answers : [];
        const quiz = topic.quiz || [];
        if (quiz.length === 0) {
            return res.status(400).json({ success: false, message: 'No quiz available for this topic' });
        }

        let score = 0;
        const results = quiz.map((q, idx) => {
            const rawSel = submitted[idx];
            const selectedIndex =
                rawSel !== null &&
                rawSel !== undefined &&
                Number.isInteger(Number(rawSel)) &&
                Number(rawSel) >= 0 &&
                Number(rawSel) <= 3
                    ? Number(rawSel)
                    : null;
            const isCorrect = selectedIndex !== null && selectedIndex === q.correctIndex;
            if (isCorrect) score += 1;
            return {
                index: idx,
                selectedIndex,
                correctIndex: q.correctIndex,
                isCorrect,
                explanation: q.explanation,
            };
        });

        const percent = Math.round((score / quiz.length) * 100);

        const existing = await LearningProgress.findOne({
            userId: req.user._id,
            topicId: topic._id,
        });
        const bestQuizScore =
            existing?.bestQuizScore !== null && existing?.bestQuizScore !== undefined
                ? Math.max(existing.bestQuizScore, percent)
                : percent;

        await LearningProgress.findOneAndUpdate(
            { userId: req.user._id, topicId: topic._id },
            {
                $set: { bestQuizScore, lastViewedAt: new Date() },
                $inc: { quizAttempts: 1 },
                $setOnInsert: { topicSlug: topic.slug, status: 'in_progress', bookmarked: false },
            },
            { upsert: true }
        );

        return res.json({
            score,
            total: quiz.length,
            percent,
            bestQuizScore,
            results,
        });
    } catch (error) {
        console.error('[LearnController] submitQuiz error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to grade quiz' });
    }
};
