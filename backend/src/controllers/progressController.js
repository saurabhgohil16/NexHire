const TopicsProgress = require('../models/TopicsProgress');
const Session = require('../models/Session');

/**
 * Compute consecutive daily practice streak (UTC calendar days) from actual completed sessions.
 */
const calculateStreak = (sessions) => {
    if (!Array.isArray(sessions) || sessions.length === 0) return 0;

    const uniqueDays = new Set(
        sessions.map((s) => new Date(s.createdAt).toISOString().slice(0, 10))
    );

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const todayStr = today.toISOString().slice(0, 10);
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    // Streak is active only if user completed a session today or yesterday
    let cursor = uniqueDays.has(todayStr)
        ? new Date(today)
        : uniqueDays.has(yesterdayStr)
        ? new Date(yesterday)
        : null;

    if (!cursor) return 0;

    let streak = 0;
    while (uniqueDays.has(cursor.toISOString().slice(0, 10))) {
        streak += 1;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
    }

    return streak;
};

// @desc    Get all topic progress and real derived analytics for the dashboard
// @route   GET /api/progress/dashboard
exports.getDashboardStats = async (req, res) => {
    try {
        const userId = req.user._id;

        const [topicsProgress, completedSessions] = await Promise.all([
            TopicsProgress.find({ userId }).sort({ lastPracticed: -1 }),
            Session.find({ userId, status: 'completed' })
                .select('topic subject overallScore createdAt status')
                .sort({ createdAt: -1 }),
        ]);

        const totalSessionsFromTopics = topicsProgress.reduce(
            (acc, curr) => acc + (curr.totalSessionsCompleted || 0),
            0
        );
        const completedInterviews = completedSessions.length;
        const totalSessions = Math.max(totalSessionsFromTopics, completedInterviews);

        const scoredTopics = topicsProgress.filter(
            (t) => t.totalSessionsCompleted > 0 && Number.isFinite(t.averageScore)
        );
        const averageScore = scoredTopics.length > 0
            ? Number(
                (
                    scoredTopics.reduce((sum, t) => sum + t.averageScore, 0) /
                    scoredTopics.length
                ).toFixed(2)
            )
            : 0;

        const weakTopics = topicsProgress.filter(
            (t) => t.totalSessionsCompleted > 0 && t.averageScore < 5
        );

        const streak = calculateStreak(completedSessions);

        const recentActivities = completedSessions.slice(0, 10).map((s) => ({
            id: s._id,
            type: 'interview',
            topic: s.topic,
            subject: s.subject,
            score: s.overallScore,
            status: s.status,
            date: s.createdAt,
        }));

        return res.json({
            topicsProgress,
            totalSessions,
            completedInterviews,
            averageScore,
            streak,
            weakTopics,
            recentActivities,
        });
    } catch (error) {
        console.error('[ProgressController] getDashboardStats error:', error.message);
        return res.status(500).json({ success: false, message: 'Error fetching dashboard stats' });
    }
};

// @desc    Get topics where the user is struggling (averageScore < 5)
// @route   GET /api/progress/weakareas
exports.getWeakAreas = async (req, res) => {
    try {
        const weakTopics = await TopicsProgress.find({
            userId: req.user._id,
            averageScore: { $lt: 5 },
            totalSessionsCompleted: { $gt: 0 },
        }).sort({ averageScore: 1 });

        return res.json({ weakTopics });
    } catch (error) {
        console.error('[ProgressController] getWeakAreas error:', error.message);
        return res.status(500).json({ success: false, message: 'Error fetching weak areas' });
    }
};

exports._helpers = { calculateStreak };
