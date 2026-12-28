const User = require('../models/User');
const WeeklyPlan = require('../models/WeeklyPlan');
const {
    getStudentAnalytics,
    generateRecommendations,
    generateAndSaveWeeklyPlan,
    _helpers,
} = require('../services/AnalyticsService');

// @desc    Get unified student progress analytics and readiness score
// @route   GET /api/analytics/overview
exports.getOverview = async (req, res) => {
    try {
        const analytics = await getStudentAnalytics(req.user._id);
        return res.json({ success: true, ...analytics });
    } catch (error) {
        console.error('[AnalyticsController] getOverview error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to compute analytics overview' });
    }
};

// @desc    Get personalized AI (or honest analytics fallback) recommendations
// @route   GET /api/analytics/recommendations
exports.getRecommendations = async (req, res) => {
    try {
        const [analytics, fullUser] = await Promise.all([
            getStudentAnalytics(req.user._id),
            User.findById(req.user._id),
        ]);
        const result = await generateRecommendations(fullUser || req.user, analytics);
        return res.json({ success: true, ...result });
    } catch (error) {
        console.error('[AnalyticsController] getRecommendations error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to generate recommendations' });
    }
};

// @desc    Get current week's (or latest) persisted weekly preparation plan
// @route   GET /api/analytics/weekly-plan
exports.getWeeklyPlan = async (req, res) => {
    try {
        const weekStart = _helpers.getMondayUtc();
        let plan = await WeeklyPlan.findOne({ userId: req.user._id, weekStart }).lean();
        if (!plan) {
            plan = await WeeklyPlan.findOne({ userId: req.user._id }).sort({ weekStart: -1 }).lean();
        }
        return res.json({ success: true, weekStart, plan: plan || null });
    } catch (error) {
        console.error('[AnalyticsController] getWeeklyPlan error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load weekly preparation plan' });
    }
};

// @desc    Generate & persist a weekly preparation plan from real student analytics
// @route   POST /api/analytics/weekly-plan/generate
exports.generateWeeklyPlan = async (req, res) => {
    try {
        const [analytics, fullUser] = await Promise.all([
            getStudentAnalytics(req.user._id),
            User.findById(req.user._id),
        ]);
        const plan = await generateAndSaveWeeklyPlan(fullUser || req.user, analytics);
        return res.status(201).json({ success: true, plan });
    } catch (error) {
        console.error('[AnalyticsController] generateWeeklyPlan error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to generate weekly preparation plan' });
    }
};

// @desc    Update task completion or note inside the user's weekly plan
// @route   PATCH /api/analytics/weekly-plan/tasks/:taskIndex
exports.updateWeeklyPlanTask = async (req, res) => {
    try {
        const taskIndex = Number(req.params.taskIndex);
        if (!Number.isInteger(taskIndex) || taskIndex < 0) {
            return res.status(400).json({ success: false, message: 'Invalid task index' });
        }

        const { completed, note, weekStart: requestedWeek } = req.body || {};
        const weekStart = requestedWeek || _helpers.getMondayUtc();

        const plan = await WeeklyPlan.findOne({ userId: req.user._id, weekStart });
        if (!plan) {
            return res.status(404).json({ success: false, message: 'Weekly plan not found' });
        }

        if (taskIndex >= plan.tasks.length) {
            return res.status(404).json({ success: false, message: 'Task not found in weekly plan' });
        }

        const task = plan.tasks[taskIndex];
        if (typeof completed === 'boolean') {
            task.completed = completed;
            task.completedAt = completed ? new Date() : null;
        }
        if (typeof note === 'string') {
            task.note = note.trim().slice(0, 300);
        }

        plan.updatedAt = new Date();
        await plan.save();

        return res.json({ success: true, plan });
    } catch (error) {
        console.error('[AnalyticsController] updateWeeklyPlanTask error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update weekly plan task' });
    }
};
