const mongoose = require('mongoose');
const AptitudeQuestion = require('../models/AptitudeQuestion');
const AptitudeAttempt = require('../models/AptitudeAttempt');
const { ensureSeedAptitude } = require('../data/seedAptitude');

const CATEGORIES = [
    'Quantitative Aptitude',
    'Logical Reasoning',
    'Verbal Ability',
    'Data Interpretation',
];

const COMPANY_PATTERNS = [
    'TCS NQT Pattern',
    'Infosys Pattern',
    'Wipro Pattern',
    'Cognizant Pattern',
    'Capgemini Pattern',
    'HCL Pattern',
];

const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

const loadAuthorizedAttempt = async (id, userId) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return { status: 400, message: 'Invalid attempt ID' };
    }
    const attempt = await AptitudeAttempt.findById(id);
    if (!attempt) {
        return { status: 404, message: 'Attempt not found' };
    }
    if (String(attempt.userId) !== String(userId)) {
        return { status: 403, message: 'Not authorized to access this test attempt' };
    }
    return { attempt };
};

/**
 * Grade an attempt exclusively on the backend and persist final metrics.
 */
const gradeAndFinalizeAttempt = async (attempt, submittedAnswers = null, expired = false) => {
    const questions = await AptitudeQuestion.find({ _id: { $in: attempt.questionIds } });
    const qMap = new Map(questions.map((q) => [String(q._id), q]));

    // Merge incoming answers if provided
    const answerMap = new Map(
        (attempt.answers || []).map((a) => [String(a.questionId), a])
    );

    if (Array.isArray(submittedAnswers)) {
        submittedAnswers.forEach((a) => {
            const qid = String(a?.questionId || '');
            if (!qMap.has(qid)) return;
            const sel =
                a?.selectedIndex !== null &&
                a?.selectedIndex !== undefined &&
                Number.isInteger(Number(a.selectedIndex)) &&
                Number(a.selectedIndex) >= 0 &&
                Number(a.selectedIndex) <= 3
                    ? Number(a.selectedIndex)
                    : null;
            answerMap.set(qid, {
                questionId: qMap.get(qid)._id,
                selectedIndex: sel,
                markedForReview: Boolean(a?.markedForReview),
            });
        });
    }

    const finalAnswers = attempt.questionIds.map((qid) => {
        const key = String(qid);
        return (
            answerMap.get(key) || {
                questionId: qid,
                selectedIndex: null,
                markedForReview: false,
            }
        );
    });

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    const catStats = new Map();
    const topicStats = new Map();

    const review = attempt.questionIds.map((qid, idx) => {
        const q = qMap.get(String(qid));
        const ans = finalAnswers[idx];
        const selectedIndex = ans?.selectedIndex ?? null;
        const isCorrect = selectedIndex !== null && q && selectedIndex === q.correctIndex;

        if (selectedIndex === null) unansweredCount += 1;
        else if (isCorrect) correctCount += 1;
        else incorrectCount += 1;

        if (q) {
            if (!catStats.has(q.category)) catStats.set(q.category, { category: q.category, total: 0, correct: 0 });
            const cEntry = catStats.get(q.category);
            cEntry.total += 1;
            if (isCorrect) cEntry.correct += 1;

            if (!topicStats.has(q.topic)) topicStats.set(q.topic, { topic: q.topic, total: 0, correct: 0 });
            const tEntry = topicStats.get(q.topic);
            tEntry.total += 1;
            if (isCorrect) tEntry.correct += 1;
        }

        return {
            id: q?._id,
            category: q?.category,
            topic: q?.topic,
            difficulty: q?.difficulty,
            prompt: q?.prompt,
            options: q?.options || [],
            selectedIndex,
            markedForReview: Boolean(ans?.markedForReview),
            correctIndex: q?.correctIndex,
            isCorrect,
            explanation: q?.explanation || '',
        };
    });

    const totalQuestions = attempt.questionIds.length;
    const accuracyPercent =
        totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    const now = new Date();
    const rawElapsed = Math.floor((now.getTime() - new Date(attempt.startedAt).getTime()) / 1000);
    const maxAllowed = attempt.durationMinutes * 60;
    const timeTakenSeconds = Math.max(0, Math.min(rawElapsed, maxAllowed));

    const categoryBreakdown = Array.from(catStats.values()).map((c) => ({
        category: c.category,
        total: c.total,
        correct: c.correct,
        accuracy: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0,
    }));

    const weakTopics = Array.from(topicStats.values())
        .filter((t) => t.total > 0 && t.correct / t.total < 0.6)
        .map((t) => t.topic);

    attempt.answers = finalAnswers;
    attempt.submittedAt = now;
    attempt.status = expired ? 'expired' : 'completed';
    attempt.score = correctCount;
    attempt.totalQuestions = totalQuestions;
    attempt.correctCount = correctCount;
    attempt.incorrectCount = incorrectCount;
    attempt.unansweredCount = unansweredCount;
    attempt.accuracyPercent = accuracyPercent;
    attempt.timeTakenSeconds = timeTakenSeconds;
    attempt.categoryBreakdown = categoryBreakdown;
    attempt.weakTopics = weakTopics;

    await attempt.save();

    return { attempt, review };
};

// @desc    Aptitude dashboard & real user analytics
// @route   GET /api/aptitude/dashboard
exports.getDashboard = async (req, res) => {
    try {
        await ensureSeedAptitude();
        const userId = req.user._id;

        const [totalQuestions, completedAttempts, activeAttempt] = await Promise.all([
            AptitudeQuestion.countDocuments({ isPublished: true }),
            AptitudeAttempt.find({
                userId,
                status: { $in: ['completed', 'expired'] },
            }).sort({ submittedAt: -1 }),
            AptitudeAttempt.findOne({ userId, status: 'in_progress' })
                .select('title mode durationMinutes startedAt expiresAt totalQuestions')
                .sort({ startedAt: -1 }),
        ]);

        // Auto-expire stale active attempt if past expiresAt
        let resumable = null;
        if (activeAttempt) {
            if (new Date() > new Date(activeAttempt.expiresAt)) {
                const fullExpired = await AptitudeAttempt.findById(activeAttempt._id);
                if (fullExpired && fullExpired.status === 'in_progress') {
                    await gradeAndFinalizeAttempt(fullExpired, null, true);
                }
            } else {
                resumable = {
                    id: activeAttempt._id,
                    title: activeAttempt.title,
                    mode: activeAttempt.mode,
                    totalQuestions: activeAttempt.totalQuestions,
                    remainingSeconds: Math.max(
                        0,
                        Math.floor((new Date(activeAttempt.expiresAt).getTime() - Date.now()) / 1000)
                    ),
                };
            }
        }

        const testsCompleted = completedAttempts.length;
        const averageAccuracy =
            testsCompleted > 0
                ? Math.round(
                      completedAttempts.reduce((s, a) => s + (a.accuracyPercent || 0), 0) /
                          testsCompleted
                  )
                : 0;
        const bestScore =
            testsCompleted > 0
                ? Math.max(...completedAttempts.map((a) => a.accuracyPercent || 0))
                : 0;

        // Aggregate category accuracy from real completed attempts
        const catTotals = new Map(
            CATEGORIES.map((cat) => [cat, { category: cat, total: 0, correct: 0, accuracy: 0 }])
        );
        const weakCounts = new Map();

        completedAttempts.forEach((att) => {
            (att.categoryBreakdown || []).forEach((cb) => {
                if (!catTotals.has(cb.category)) {
                    catTotals.set(cb.category, { category: cb.category, total: 0, correct: 0, accuracy: 0 });
                }
                const entry = catTotals.get(cb.category);
                entry.total += cb.total || 0;
                entry.correct += cb.correct || 0;
            });
            (att.weakTopics || []).forEach((wt) => {
                weakCounts.set(wt, (weakCounts.get(wt) || 0) + 1);
            });
        });

        const categoryStats = Array.from(catTotals.values()).map((c) => ({
            ...c,
            accuracy: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0,
        }));

        const weakTopics = Array.from(weakCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([topic, count]) => ({ topic, occurrences: count }));

        const recentAttempts = completedAttempts.slice(0, 6).map((a) => ({
            id: a._id,
            title: a.title,
            mode: a.mode,
            score: a.score,
            totalQuestions: a.totalQuestions,
            accuracyPercent: a.accuracyPercent,
            timeTakenSeconds: a.timeTakenSeconds,
            status: a.status,
            submittedAt: a.submittedAt,
        }));

        return res.json({
            totalQuestions,
            testsCompleted,
            averageAccuracy,
            bestScore,
            categoryStats,
            weakTopics,
            recentAttempts,
            activeAttempt: resumable,
            categories: CATEGORIES,
            companyPatterns: COMPANY_PATTERNS,
        });
    } catch (error) {
        console.error('[AptitudeController] getDashboard error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load aptitude dashboard' });
    }
};

// @desc    Get available categories, topics, and question counts
// @route   GET /api/aptitude/topics
exports.getTopics = async (req, res) => {
    try {
        await ensureSeedAptitude();
        const questions = await AptitudeQuestion.find({ isPublished: true }).select(
            'category topic difficulty companyTags'
        );

        const topicMap = new Map();
        questions.forEach((q) => {
            const k = `${q.category}::${q.topic}`;
            if (!topicMap.has(k)) {
                topicMap.set(k, { category: q.category, topic: q.topic, count: 0 });
            }
            topicMap.get(k).count += 1;
        });

        return res.json({
            categories: CATEGORIES,
            companyPatterns: COMPANY_PATTERNS,
            topics: Array.from(topicMap.values()),
            totalQuestions: questions.length,
        });
    } catch (error) {
        console.error('[AptitudeController] getTopics error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load aptitude topics' });
    }
};

// @desc    Start a randomized aptitude test (never returns correctIndex or explanation)
// @route   POST /api/aptitude/start
exports.startAttempt = async (req, res) => {
    try {
        await ensureSeedAptitude();
        const {
            mode = 'mock',
            category = '',
            topic = '',
            difficulty = '',
            companyTag = '',
            questionCount = 8,
            durationMinutes = 10,
        } = req.body;

        const filter = { isPublished: true };
        let title = 'Timed Mock Test';

        if (mode === 'topic') {
            if (category && CATEGORIES.includes(category)) filter.category = category;
            if (topic && String(topic).trim()) filter.topic = String(topic).trim();
            title = topic ? `${topic} Practice` : category || 'Topic Practice';
        } else if (mode === 'company') {
            if (companyTag && COMPANY_PATTERNS.includes(companyTag)) {
                filter.companyTags = companyTag;
                title = `${companyTag} Practice`;
            } else {
                title = 'Company-Style Practice';
            }
        } else {
            title = 'Full Aptitude Mock Test';
        }

        if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) {
            filter.difficulty = difficulty;
        }

        let pool = await AptitudeQuestion.find(filter).select('-correctIndex -explanation');
        if (pool.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No questions matched your selected filters. Try broadening your selection.',
            });
        }

        const safeCount = Math.min(pool.length, Math.max(1, Math.min(24, Number(questionCount) || 8)));
        const safeDuration = Math.max(1, Math.min(60, Number(durationMinutes) || 10));
        const selected = shuffle(pool).slice(0, safeCount);

        const startedAt = new Date();
        const expiresAt = new Date(startedAt.getTime() + safeDuration * 60 * 1000);

        const attempt = await AptitudeAttempt.create({
            userId: req.user._id,
            mode,
            title,
            category: category || '',
            topic: topic || '',
            companyTag: companyTag || '',
            questionIds: selected.map((q) => q._id),
            answers: selected.map((q) => ({
                questionId: q._id,
                selectedIndex: null,
                markedForReview: false,
            })),
            durationMinutes: safeDuration,
            startedAt,
            expiresAt,
            status: 'in_progress',
            totalQuestions: selected.length,
        });

        return res.status(201).json({
            attemptId: attempt._id,
            title: attempt.title,
            mode: attempt.mode,
            durationMinutes: attempt.durationMinutes,
            expiresAt: attempt.expiresAt,
            remainingSeconds: safeDuration * 60,
            questions: selected.map((q) => ({
                id: q._id,
                category: q.category,
                topic: q.topic,
                difficulty: q.difficulty,
                prompt: q.prompt,
                options: q.options,
            })),
        });
    } catch (error) {
        console.error('[AptitudeController] startAttempt error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to start aptitude test' });
    }
};

// @desc    Load an attempt (sanitized if in_progress; full review if completed/expired)
// @route   GET /api/aptitude/attempts/:id
exports.getAttemptById = async (req, res) => {
    try {
        await ensureSeedAptitude();
        const auth = await loadAuthorizedAttempt(req.params.id, req.user._id);
        if (!auth.attempt) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        const attempt = auth.attempt;

        // Auto-submit if time has already expired
        if (attempt.status === 'in_progress' && new Date() > new Date(attempt.expiresAt)) {
            const { attempt: finalized, review } = await gradeAndFinalizeAttempt(attempt, null, true);
            return res.json({
                attempt: finalized,
                review,
            });
        }

        const questions = await AptitudeQuestion.find({ _id: { $in: attempt.questionIds } });
        const qMap = new Map(questions.map((q) => [String(q._id), q]));

        if (attempt.status === 'in_progress') {
            const remainingSeconds = Math.max(
                0,
                Math.floor((new Date(attempt.expiresAt).getTime() - Date.now()) / 1000)
            );
            return res.json({
                attempt: {
                    id: attempt._id,
                    title: attempt.title,
                    mode: attempt.mode,
                    status: attempt.status,
                    durationMinutes: attempt.durationMinutes,
                    startedAt: attempt.startedAt,
                    expiresAt: attempt.expiresAt,
                    remainingSeconds,
                    answers: attempt.answers,
                },
                questions: attempt.questionIds.map((qid) => {
                    const q = qMap.get(String(qid));
                    return {
                        id: q?._id,
                        category: q?.category,
                        topic: q?.topic,
                        difficulty: q?.difficulty,
                        prompt: q?.prompt,
                        options: q?.options || [],
                    };
                }),
            });
        }

        // Completed/expired → full review with correctIndex and explanation
        const ansMap = new Map(
            (attempt.answers || []).map((a) => [String(a.questionId), a])
        );
        const review = attempt.questionIds.map((qid) => {
            const q = qMap.get(String(qid));
            const a = ansMap.get(String(qid));
            const selectedIndex = a?.selectedIndex ?? null;
            return {
                id: q?._id,
                category: q?.category,
                topic: q?.topic,
                difficulty: q?.difficulty,
                prompt: q?.prompt,
                options: q?.options || [],
                selectedIndex,
                markedForReview: Boolean(a?.markedForReview),
                correctIndex: q?.correctIndex,
                isCorrect: selectedIndex !== null && q && selectedIndex === q.correctIndex,
                explanation: q?.explanation || '',
            };
        });

        return res.json({ attempt, review });
    } catch (error) {
        console.error('[AptitudeController] getAttemptById error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load test attempt' });
    }
};

// @desc    Save in-progress answers & review flags for resume support
// @route   PATCH /api/aptitude/attempts/:id/save
exports.saveAttemptProgress = async (req, res) => {
    try {
        const auth = await loadAuthorizedAttempt(req.params.id, req.user._id);
        if (!auth.attempt) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        const attempt = auth.attempt;
        if (attempt.status !== 'in_progress') {
            return res.status(409).json({ success: false, message: 'Test is already submitted' });
        }

        const allowedIds = new Set(attempt.questionIds.map((id) => String(id)));
        const existingMap = new Map(
            (attempt.answers || []).map((a) => [String(a.questionId), a])
        );

        const incoming = Array.isArray(req.body.answers) ? req.body.answers : [];
        incoming.forEach((a) => {
            const qid = String(a?.questionId || '');
            if (!allowedIds.has(qid)) return;
            const sel =
                a?.selectedIndex !== null &&
                a?.selectedIndex !== undefined &&
                Number.isInteger(Number(a.selectedIndex)) &&
                Number(a.selectedIndex) >= 0 &&
                Number(a.selectedIndex) <= 3
                    ? Number(a.selectedIndex)
                    : null;
            existingMap.set(qid, {
                questionId: new mongoose.Types.ObjectId(qid),
                selectedIndex: sel,
                markedForReview: Boolean(a?.markedForReview),
            });
        });

        attempt.answers = attempt.questionIds.map((qid) => {
            const key = String(qid);
            return (
                existingMap.get(key) || {
                    questionId: qid,
                    selectedIndex: null,
                    markedForReview: false,
                }
            );
        });

        await attempt.save();
        return res.json({ success: true });
    } catch (error) {
        console.error('[AptitudeController] saveAttemptProgress error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to save progress' });
    }
};

// @desc    Submit & grade aptitude attempt on backend (idempotency enforced)
// @route   POST /api/aptitude/attempts/:id/submit
exports.submitAttempt = async (req, res) => {
    try {
        const auth = await loadAuthorizedAttempt(req.params.id, req.user._id);
        if (!auth.attempt) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        const attempt = auth.attempt;
        if (attempt.status !== 'in_progress') {
            return res.status(409).json({
                success: false,
                message: 'This test attempt has already been submitted.',
            });
        }

        const expired = new Date() > new Date(attempt.expiresAt);
        const { attempt: finalized, review } = await gradeAndFinalizeAttempt(
            attempt,
            req.body.answers || null,
            expired
        );

        return res.json({
            success: true,
            attempt: finalized,
            review,
        });
    } catch (error) {
        console.error('[AptitudeController] submitAttempt error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to submit test attempt' });
    }
};

// @desc    Owner-scoped aptitude test history
// @route   GET /api/aptitude/history
exports.getHistory = async (req, res) => {
    try {
        const attempts = await AptitudeAttempt.find({ userId: req.user._id })
            .select(
                'title mode category topic companyTag score totalQuestions correctCount incorrectCount unansweredCount accuracyPercent timeTakenSeconds status startedAt submittedAt'
            )
            .sort({ startedAt: -1 })
            .limit(50);

        return res.json({ attempts });
    } catch (error) {
        console.error('[AptitudeController] getHistory error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load test history' });
    }
};
