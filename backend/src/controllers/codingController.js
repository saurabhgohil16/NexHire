const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const UserProblemProgress = require('../models/UserProblemProgress');
const CodeExecutionService = require('../services/CodeExecutionService');
const { ensureSeedProblems } = require('../data/seedProblems');

const DSA_TOPICS = [
    'Arrays',
    'Strings',
    'Searching & Sorting',
    'Hashing',
    'Two Pointers & Sliding Window',
    'Linked Lists',
    'Stack & Queue',
    'Recursion & Backtracking',
    'Trees & BST',
    'Dynamic Programming',
    'Greedy Algorithms',
    'Math & Bit Manipulation',
];

const ensureLibrary = async () => {
    await ensureSeedProblems();
};

// Prevents duplicate simultaneous Run/Submit calls from the same user on the same problem
// while keeping independent users completely isolated.
const inFlightExecutions = new Set();

// @desc    Coding Arena dashboard stats (real DB-derived)
// @route   GET /api/coding/dashboard
exports.getCodingDashboard = async (req, res) => {
    try {
        await ensureLibrary();
        const userId = req.user._id;

        const [problems, progressDocs, recentSubmissions] = await Promise.all([
            Problem.find({ isPublished: true }).select('slug title difficulty topics order'),
            UserProblemProgress.find({ userId }),
            Submission.find({ userId, mode: 'submit' })
                .select('problemSlug problemTitle language status passedCount totalCount executionTimeMs submittedAt')
                .sort({ submittedAt: -1 })
                .limit(8),
        ]);

        const progressByProblemId = new Map(
            progressDocs.map((p) => [String(p.problemId), p])
        );

        const byDifficulty = {
            easy: { total: 0, solved: 0 },
            medium: { total: 0, solved: 0 },
            hard: { total: 0, solved: 0 },
        };

        const topicStats = new Map();
        let solvedCount = 0;
        let attemptedCount = 0;

        problems.forEach((p) => {
            if (byDifficulty[p.difficulty]) byDifficulty[p.difficulty].total += 1;
            const prog = progressByProblemId.get(String(p._id));
            const isSolved = prog?.status === 'solved';
            const isAttempted = Boolean(prog);

            if (isSolved) {
                solvedCount += 1;
                if (byDifficulty[p.difficulty]) byDifficulty[p.difficulty].solved += 1;
            }
            if (isAttempted) attemptedCount += 1;

            (p.topics || []).forEach((t) => {
                if (!topicStats.has(t)) topicStats.set(t, { topic: t, total: 0, solved: 0 });
                const entry = topicStats.get(t);
                entry.total += 1;
                if (isSolved) entry.solved += 1;
            });
        });

        const byTopic = Array.from(topicStats.values()).sort((a, b) => b.total - a.total);
        const recommendedTopics = byTopic
            .filter((t) => t.solved < t.total)
            .slice(0, 4)
            .map((t) => t.topic);

        return res.json({
            totalProblems: problems.length,
            solvedCount,
            attemptedCount,
            completionPercent:
                problems.length > 0 ? Math.round((solvedCount / problems.length) * 100) : 0,
            byDifficulty,
            byTopic,
            recommendedTopics,
            recentAttempts: recentSubmissions,
            providerConfigured: CodeExecutionService.isConfigured(),
        });
    } catch (error) {
        console.error('[CodingController] getCodingDashboard error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load Coding Arena dashboard' });
    }
};

// @desc    Filterable, paginated problem library (never returns hiddenTestCases)
// @route   GET /api/coding/problems
exports.getProblems = async (req, res) => {
    try {
        await ensureLibrary();
        const {
            topic,
            difficulty,
            status,
            company,
            search,
            page = 1,
            limit = 30,
        } = req.query;

        const filter = { isPublished: true };
        if (topic && topic !== 'ALL') filter.topics = topic;
        if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) {
            filter.difficulty = difficulty;
        }
        if (company && company !== 'ALL') filter.companyTags = company;
        if (search && String(search).trim()) {
            const safeRegex = String(search)
                .trim()
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.$or = [
                { title: { $regex: safeRegex, $options: 'i' } },
                { topics: { $regex: safeRegex, $options: 'i' } },
            ];
        }

        const safeLimit = Math.min(50, Math.max(1, Number(limit) || 30));
        const safePage = Math.max(1, Number(page) || 1);

        const [allMatching, progressDocs] = await Promise.all([
            Problem.find(filter)
                .select('-hiddenTestCases -starterCode')
                .sort({ order: 1, title: 1 }),
            UserProblemProgress.find({ userId: req.user._id }),
        ]);

        const progMap = new Map(progressDocs.map((p) => [String(p.problemId), p]));

        let enriched = allMatching.map((p) => {
            const prog = progMap.get(String(p._id));
            return {
                id: p._id,
                slug: p.slug,
                title: p.title,
                difficulty: p.difficulty,
                topics: p.topics,
                companyTags: p.companyTags || [],
                userStatus: prog?.status || 'unsolved',
                attempts: prog?.attempts || 0,
            };
        });

        if (status && ['solved', 'attempted', 'unsolved'].includes(status)) {
            enriched = enriched.filter((item) => item.userStatus === status);
        }

        const total = enriched.length;
        const start = (safePage - 1) * safeLimit;
        const paged = enriched.slice(start, start + safeLimit);

        return res.json({
            problems: paged,
            total,
            page: safePage,
            limit: safeLimit,
            topics: DSA_TOPICS,
            providerConfigured: CodeExecutionService.isConfigured(),
        });
    } catch (error) {
        console.error('[CodingController] getProblems error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load problems' });
    }
};

// @desc    Get problem detail by slug (strictly excludes hiddenTestCases)
// @route   GET /api/coding/problems/:slug
exports.getProblemBySlug = async (req, res) => {
    try {
        await ensureLibrary();
        const slug = String(req.params.slug || '').trim().toLowerCase();

        const problem = await Problem.findOne({ slug, isPublished: true }).select('-hiddenTestCases');
        if (!problem) {
            return res.status(404).json({ success: false, message: 'Problem not found' });
        }

        const [progress, recentSubmissions] = await Promise.all([
            UserProblemProgress.findOne({ userId: req.user._id, problemId: problem._id }),
            Submission.find({ userId: req.user._id, problemId: problem._id })
                .select('language mode status passedCount totalCount executionTimeMs memoryKb submittedAt')
                .sort({ submittedAt: -1 })
                .limit(10),
        ]);

        return res.json({
            problem: {
                id: problem._id,
                slug: problem.slug,
                title: problem.title,
                difficulty: problem.difficulty,
                topics: problem.topics,
                description: problem.description,
                inputFormat: problem.inputFormat,
                outputFormat: problem.outputFormat,
                constraints: problem.constraints,
                examples: problem.examples,
                sampleTestCases: problem.sampleTestCases,
                hints: problem.hints,
                starterCode: problem.starterCode,
                supportedLanguages: problem.supportedLanguages,
                companyTags: problem.companyTags || [],
            },
            progress: progress
                ? {
                      status: progress.status,
                      attempts: progress.attempts,
                      bestTimeMs: progress.bestTimeMs,
                      lastLanguage: progress.lastLanguage,
                      solvedAt: progress.solvedAt,
                  }
                : { status: 'unsolved', attempts: 0, bestTimeMs: null },
            recentSubmissions,
            providerConfigured: CodeExecutionService.isConfigured(),
        });
    } catch (error) {
        console.error('[CodingController] getProblemBySlug error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load problem details' });
    }
};

// @desc    Run code against sample test cases via sandboxed provider
// @route   POST /api/coding/run
exports.runCode = async (req, res) => {
    const { slug, language, code } = req.body;
    const lockKey = `${req.user._id}:${String(slug).toLowerCase()}`;
    if (inFlightExecutions.has(lockKey)) {
        return res.status(409).json({
            success: false,
            status: 'running',
            message: 'Execution is already in progress for this problem. Please wait.',
        });
    }

    inFlightExecutions.add(lockKey);
    try {
        await ensureLibrary();

        const problem = await Problem.findOne({ slug: String(slug).toLowerCase(), isPublished: true });
        if (!problem) {
            return res.status(404).json({ success: false, message: 'Problem not found' });
        }

        const evalResult = await CodeExecutionService.evaluateCode({
            language,
            code,
            testCases: problem.sampleTestCases || [],
            hideDetails: false,
        });

        if (!evalResult.configured) {
            return res.status(503).json({
                success: false,
                configured: false,
                status: 'unavailable',
                message: evalResult.message,
            });
        }

        return res.json({
            success: true,
            configured: true,
            mode: 'run',
            ...evalResult,
        });
    } catch (error) {
        console.error('[CodingController] runCode error:', error.message);
        const status = [429, 502, 503].includes(error.statusCode) ? error.statusCode : 502;
        return res.status(status).json({
            success: false,
            status: status === 429 ? 'rate_limited' : 'error',
            message:
                status === 429 || status === 503
                    ? error.message
                    : 'Code execution provider is currently unavailable.',
        });
    } finally {
        inFlightExecutions.delete(lockKey);
    }
};

// @desc    Submit code against hidden test cases (never leaks hidden test data)
// @route   POST /api/coding/submit
exports.submitCode = async (req, res) => {
    const { slug, language, code } = req.body;
    const lockKey = `${req.user._id}:${String(slug).toLowerCase()}`;
    if (inFlightExecutions.has(lockKey)) {
        return res.status(409).json({
            success: false,
            status: 'running',
            message: 'A submission is already running for this problem. Please wait.',
        });
    }

    inFlightExecutions.add(lockKey);
    try {
        await ensureLibrary();

        const problem = await Problem.findOne({ slug: String(slug).toLowerCase(), isPublished: true });
        if (!problem) {
            return res.status(404).json({ success: false, message: 'Problem not found' });
        }

        const allHidden = [...(problem.sampleTestCases || []), ...(problem.hiddenTestCases || [])];

        const evalResult = await CodeExecutionService.evaluateCode({
            language,
            code,
            testCases: allHidden,
            hideDetails: true,
        });

        if (!evalResult.configured) {
            return res.status(503).json({
                success: false,
                configured: false,
                status: 'unavailable',
                message: evalResult.message,
            });
        }

        const submission = await Submission.create({
            userId: req.user._id,
            problemId: problem._id,
            problemSlug: problem.slug,
            problemTitle: problem.title,
            language,
            code,
            mode: 'submit',
            status: evalResult.status,
            passedCount: evalResult.passedCount,
            totalCount: evalResult.totalCount,
            executionTimeMs: evalResult.executionTimeMs,
            memoryKb: evalResult.memoryKb,
            errorOutput: evalResult.errorOutput || '',
        });

        // Update UserProblemProgress
        const isAccepted = evalResult.status === 'accepted';
        const existing = await UserProblemProgress.findOne({
            userId: req.user._id,
            problemId: problem._id,
        });

        if (!existing) {
            await UserProblemProgress.create({
                userId: req.user._id,
                problemId: problem._id,
                problemSlug: problem.slug,
                status: isAccepted ? 'solved' : 'attempted',
                attempts: 1,
                bestTimeMs: isAccepted ? evalResult.executionTimeMs : null,
                lastLanguage: language,
                lastSubmittedAt: new Date(),
                solvedAt: isAccepted ? new Date() : null,
            });
        } else {
            existing.attempts += 1;
            existing.lastLanguage = language;
            existing.lastSubmittedAt = new Date();
            if (isAccepted) {
                existing.status = 'solved';
                if (!existing.solvedAt) existing.solvedAt = new Date();
                if (
                    evalResult.executionTimeMs !== null &&
                    (existing.bestTimeMs === null || evalResult.executionTimeMs < existing.bestTimeMs)
                ) {
                    existing.bestTimeMs = evalResult.executionTimeMs;
                }
            }
            await existing.save();
        }

        return res.status(201).json({
            success: true,
            configured: true,
            submissionId: submission._id,
            mode: 'submit',
            status: evalResult.status,
            passedCount: evalResult.passedCount,
            totalCount: evalResult.totalCount,
            executionTimeMs: evalResult.executionTimeMs,
            memoryKb: evalResult.memoryKb,
            errorOutput: evalResult.errorOutput,
            results: evalResult.results,
        });
    } catch (error) {
        console.error('[CodingController] submitCode error:', error.message);
        const status = [429, 502, 503].includes(error.statusCode) ? error.statusCode : 502;
        return res.status(status).json({
            success: false,
            status: status === 429 ? 'rate_limited' : 'error',
            message:
                status === 429 || status === 503
                    ? error.message
                    : 'Submission could not be evaluated because the execution provider failed.',
        });
    } finally {
        inFlightExecutions.delete(lockKey);
    }
};

// @desc    Owner-scoped submission history
// @route   GET /api/coding/submissions
exports.getSubmissions = async (req, res) => {
    try {
        const { problemSlug, status } = req.query;
        const filter = { userId: req.user._id, mode: 'submit' };
        if (problemSlug && String(problemSlug).trim()) {
            filter.problemSlug = String(problemSlug).trim().toLowerCase();
        }
        if (
            status &&
            [
                'accepted',
                'wrong_answer',
                'compilation_error',
                'runtime_error',
                'time_limit_exceeded',
                'error',
            ].includes(status)
        ) {
            filter.status = status;
        }

        const submissions = await Submission.find(filter)
            .select('problemSlug problemTitle language status passedCount totalCount executionTimeMs memoryKb submittedAt')
            .sort({ submittedAt: -1 })
            .limit(100);

        return res.json({ submissions });
    } catch (error) {
        console.error('[CodingController] getSubmissions error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load submissions' });
    }
};

// @desc    Owner-scoped submission detail (includes code for review)
// @route   GET /api/coding/submissions/:id
exports.getSubmissionById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: 'Invalid submission ID' });
        }

        const submission = await Submission.findById(id);
        if (!submission) {
            return res.status(404).json({ success: false, message: 'Submission not found' });
        }
        if (String(submission.userId) !== String(req.user._id)) {
            return res.status(403).json({ success: false, message: 'Not authorized to view this submission' });
        }

        return res.json({ submission });
    } catch (error) {
        console.error('[CodingController] getSubmissionById error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load submission' });
    }
};

