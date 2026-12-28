const mongoose = require('mongoose');
const User = require('../models/User');
const Session = require('../models/Session');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const UserProblemProgress = require('../models/UserProblemProgress');
const AptitudeQuestion = require('../models/AptitudeQuestion');
const AptitudeAttempt = require('../models/AptitudeAttempt');
const KnowledgeTopic = require('../models/KnowledgeTopic');
const LearningProgress = require('../models/LearningProgress');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const Company = require('../models/Company');
const CompanyUserProgress = require('../models/CompanyUserProgress');
const PlacementApplication = require('../models/PlacementApplication');
const AuditLog = require('../models/AuditLog');
const PlatformSettings = require('../models/PlatformSettings');
const { SAFE_USER_PROJECTION } = require('../middleware/authMiddleware');
const pkg = require('../../package.json');

const logAdminAction = async (req, { action, resourceType, resourceId = '', summary = '', metadata = {} }) => {
    try {
        await AuditLog.create({
            actorId: req.user?._id || null,
            actorEmail: req.user?.email || '',
            actorRole: req.user?.role || 'admin',
            action,
            resourceType,
            resourceId: String(resourceId || ''),
            summary: String(summary || '').slice(0, 400),
            metadata,
            ip: req.ip || '',
        });
    } catch (err) {
        console.error('[AuditLog] Failed to write log:', err.message);
    }
};

const getOrCreateSettings = async () => {
    let settings = await PlatformSettings.findOne({ key: 'global' });
    if (!settings) {
        settings = await PlatformSettings.create({ key: 'global' });
    }
    return settings;
};

const getContentModel = (type) => {
    switch (type) {
        case 'problems':
            return { Model: Problem, labelField: 'title', keyField: 'slug', resourceType: 'coding_problem' };
        case 'aptitude':
            return { Model: AptitudeQuestion, labelField: 'topic', keyField: 'key', resourceType: 'aptitude_question' };
        case 'knowledge':
            return { Model: KnowledgeTopic, labelField: 'title', keyField: 'slug', resourceType: 'knowledge_topic' };
        case 'companies':
            return { Model: Company, labelField: 'name', keyField: 'slug', resourceType: 'company' };
        default:
            return null;
    }
};

const { PROVIDER_IDS, getPlatformKey } = require('../services/ai/registry');

const getProviderStatuses = () => {
    const statuses = {};
    for (const id of PROVIDER_IDS) {
        const configured = Boolean(getPlatformKey(id));
        statuses[id] = { configured, status: configured ? 'configured' : 'not_configured' };
    }
    const hasOnlineCompiler = Boolean(String(process.env.ONLINECOMPILER_API_KEY || '').trim());
    statuses.onlineCompiler = {
        configured: hasOnlineCompiler,
        status: hasOnlineCompiler ? 'configured' : 'not_configured',
    };
    const hasJudge0 = Boolean(
        String(process.env.JUDGE0_API_URL || '').trim() ||
            String(process.env.JUDGE0_RAPIDAPI_KEY || '').trim()
    );
    statuses.judge0 = { configured: hasJudge0, status: hasJudge0 ? 'configured' : 'not_configured' };
    return statuses;
};

// @desc    Real platform-wide statistics for Admin Dashboard
// @route   GET /api/admin/overview
exports.getOverview = async (req, res) => {
    try {
        const now = new Date();
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 30);

        const [
            totalUsers,
            totalStudents,
            totalAdmins,
            activeUsers,
            inactiveUsers,
            completedInterviews,
            totalInterviews,
            totalSubmissions,
            acceptedSubmissions,
            solvedProblemsCount,
            completedAptitude,
            completedKnowledge,
            totalResumes,
            companyProgressCount,
            totalApplications,
            registrationsAgg,
            contentCounts,
            recentLogs,
        ] = await Promise.all([
            User.countDocuments({}),
            User.countDocuments({ role: 'student' }),
            User.countDocuments({ role: 'admin' }),
            User.countDocuments({ isActive: { $ne: false } }),
            User.countDocuments({ isActive: false }),
            Session.countDocuments({ status: 'completed' }),
            Session.countDocuments({}),
            Submission.countDocuments({ mode: { $ne: 'run' } }),
            Submission.countDocuments({ mode: { $ne: 'run' }, status: 'accepted' }),
            UserProblemProgress.countDocuments({ status: 'solved' }),
            AptitudeAttempt.countDocuments({ status: { $in: ['completed', 'expired'] } }),
            LearningProgress.countDocuments({ status: 'completed' }),
            ResumeAnalysis.countDocuments({}),
            CompanyUserProgress.countDocuments({}),
            PlacementApplication.countDocuments({}),
            User.aggregate([
                { $match: { createdAt: { $gte: thirtyDaysAgo } } },
                {
                    $group: {
                        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                        count: { $sum: 1 },
                    },
                },
                { $sort: { _id: 1 } },
            ]),
            Promise.all([
                Problem.countDocuments({}),
                AptitudeQuestion.countDocuments({}),
                KnowledgeTopic.countDocuments({}),
                Company.countDocuments({}),
            ]),
            AuditLog.find({}).sort({ createdAt: -1 }).limit(8).lean(),
        ]);

        const regMap = new Map(registrationsAgg.map((r) => [r._id, r.count]));
        const registrationsTrend = [];
        for (let i = 13; i >= 0; i--) {
            const d = new Date(now);
            d.setUTCHours(0, 0, 0, 0);
            d.setUTCDate(d.getUTCDate() - i);
            const key = d.toISOString().slice(0, 10);
            registrationsTrend.push({
                date: key,
                label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }),
                count: regMap.get(key) || 0,
            });
        }

        return res.json({
            success: true,
            users: {
                total: totalUsers,
                students: totalStudents,
                admins: totalAdmins,
                active: activeUsers,
                inactive: inactiveUsers,
                newLast30Days: registrationsAgg.reduce((s, r) => s + r.count, 0),
                registrationsTrend,
            },
            activity: {
                interviewsTotal: totalInterviews,
                interviewsCompleted: completedInterviews,
                codingSubmissions: totalSubmissions,
                codingAccepted: acceptedSubmissions,
                codingSolvedRecords: solvedProblemsCount,
                aptitudeCompleted: completedAptitude,
                knowledgeCompleted: completedKnowledge,
                resumesAnalyzed: totalResumes,
                companyPrepRecords: companyProgressCount,
                placementApplications: totalApplications,
            },
            content: {
                codingProblems: contentCounts[0],
                aptitudeQuestions: contentCounts[1],
                knowledgeTopics: contentCounts[2],
                companies: contentCounts[3],
            },
            recentAuditLogs: recentLogs,
        });
    } catch (error) {
        console.error('[AdminController] getOverview error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load admin overview' });
    }
};

// @desc    List users with pagination, search, and filters
// @route   GET /api/admin/users
exports.listUsers = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
        const search = String(req.query.search || '').trim();
        const status = String(req.query.status || '').trim();
        const role = String(req.query.role || '').trim();

        const filter = {};
        if (search) {
            const safeRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [{ name: safeRegex }, { email: safeRegex }];
        }
        if (status === 'active') filter.isActive = { $ne: false };
        if (status === 'inactive') filter.isActive = false;
        if (role === 'student' || role === 'admin') filter.role = role;

        const [users, total] = await Promise.all([
            User.find(filter)
                .select(`${SAFE_USER_PROJECTION} -resumeText`)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            User.countDocuments(filter),
        ]);

        return res.json({
            success: true,
            users: users.map((u) => ({
                ...u,
                isActive: u.isActive !== false,
                role: u.role || 'student',
            })),
            pagination: {
                page,
                limit,
                total,
                pages: Math.max(1, Math.ceil(total / limit)),
            },
        });
    } catch (error) {
        console.error('[AdminController] listUsers error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load users' });
    }
};

// @desc    View a single user's safe profile and aggregate activity counts
// @route   GET /api/admin/users/:id
exports.getUserDetail = async (req, res) => {
    try {
        const userId = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }

        const user = await User.findById(userId)
            .select(`${SAFE_USER_PROJECTION} -resumeText`)
            .lean();
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const [
            interviewsCompleted,
            codingSolved,
            aptitudeCompleted,
            knowledgeCompleted,
            resumesAnalyzed,
            applicationsTracked,
            companyPrepSaved,
        ] = await Promise.all([
            Session.countDocuments({ userId, status: 'completed' }),
            UserProblemProgress.countDocuments({ userId, status: 'solved' }),
            AptitudeAttempt.countDocuments({ userId, status: { $in: ['completed', 'expired'] } }),
            LearningProgress.countDocuments({ userId, status: 'completed' }),
            ResumeAnalysis.countDocuments({ userId }),
            PlacementApplication.countDocuments({ userId }),
            CompanyUserProgress.countDocuments({ userId, saved: true }),
        ]);

        return res.json({
            success: true,
            user: {
                ...user,
                isActive: user.isActive !== false,
                role: user.role || 'student',
            },
            activity: {
                interviewsCompleted,
                codingSolved,
                aptitudeCompleted,
                knowledgeCompleted,
                resumesAnalyzed,
                applicationsTracked,
                companyPrepSaved,
            },
        });
    } catch (error) {
        console.error('[AdminController] getUserDetail error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load user details' });
    }
};

// @desc    Activate or deactivate a user account
// @route   PATCH /api/admin/users/:id/status
exports.updateUserStatus = async (req, res) => {
    try {
        const userId = req.params.id;
        const { isActive } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }
        if (String(userId) === String(req.user._id) && isActive === false) {
            return res.status(400).json({
                success: false,
                message: 'You cannot deactivate your own administrator account.',
            });
        }

        const user = await User.findByIdAndUpdate(
            userId,
            { $set: { isActive: Boolean(isActive) } },
            { returnDocument: 'after' }
        ).select(`${SAFE_USER_PROJECTION} -resumeText`);

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        await logAdminAction(req, {
            action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
            resourceType: 'user',
            resourceId: user._id,
            summary: `${isActive ? 'Activated' : 'Deactivated'} user account ${user.email}`,
            metadata: { email: user.email, isActive: Boolean(isActive) },
        });

        return res.json({ success: true, user });
    } catch (error) {
        console.error('[AdminController] updateUserStatus error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update user status' });
    }
};

// @desc    Change a user's role between student and admin
// @route   PATCH /api/admin/users/:id/role
exports.updateUserRole = async (req, res) => {
    try {
        const userId = req.params.id;
        const { role } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }
        if (String(userId) === String(req.user._id) && role !== 'admin') {
            return res.status(400).json({
                success: false,
                message: 'You cannot remove your own administrator role.',
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const previousRole = user.role || 'student';
        user.role = role;
        await user.save();

        await logAdminAction(req, {
            action: 'USER_ROLE_CHANGED',
            resourceType: 'user',
            resourceId: user._id,
            summary: `Changed role of ${user.email} from ${previousRole} to ${role}`,
            metadata: { email: user.email, previousRole, newRole: role },
        });

        const safeUser = await User.findById(user._id)
            .select(`${SAFE_USER_PROJECTION} -resumeText`)
            .lean();
        return res.json({ success: true, user: safeUser });
    } catch (error) {
        console.error('[AdminController] updateUserRole error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update user role' });
    }
};

// @desc    Permanently delete a user account and associated user-owned records
// @route   DELETE /api/admin/users/:id
exports.deleteUser = async (req, res) => {
    try {
        const userId = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({ success: false, message: 'Invalid user ID' });
        }
        if (String(userId) === String(req.user._id)) {
            return res.status(400).json({
                success: false,
                message: 'You cannot delete your own administrator account.',
            });
        }

        const user = await User.findById(userId).select('name email role').lean();
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        await Promise.all([
            Session.deleteMany({ userId }),
            Submission.deleteMany({ userId }),
            UserProblemProgress.deleteMany({ userId }),
            AptitudeAttempt.deleteMany({ userId }),
            LearningProgress.deleteMany({ userId }),
            ResumeAnalysis.deleteMany({ userId }),
            CompanyUserProgress.deleteMany({ userId }),
            PlacementApplication.deleteMany({ userId }),
        ]);
        await User.deleteOne({ _id: userId });

        await logAdminAction(req, {
            action: 'USER_DELETED',
            resourceType: 'user',
            resourceId: user._id,
            summary: `Deleted user account ${user.email} (${user.role || 'student'}) and associated data`,
            metadata: { email: user.email, role: user.role || 'student' },
        });

        return res.json({
            success: true,
            deletedUserId: String(user._id),
            message: `Account ${user.email} deleted permanently.`,
        });
    } catch (error) {
        console.error('[AdminController] deleteUser error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to delete user account' });
    }
};

// @desc    List existing platform content for admin management
// @route   GET /api/admin/content/:type
exports.listContent = async (req, res) => {
    try {
        const entry = getContentModel(req.params.type);
        if (!entry) {
            return res.status(400).json({ success: false, message: 'Unsupported content type' });
        }

        const search = String(req.query.search || '').trim();
        const published = String(req.query.published || '').trim();
        const filter = {};

        if (search) {
            const safeRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [{ [entry.labelField]: safeRegex }, { [entry.keyField]: safeRegex }];
        }
        if (published === 'true') filter.isPublished = true;
        if (published === 'false') filter.isPublished = false;

        const items = await entry.Model.find(filter)
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        const normalized = items.map((item) => ({
            _id: item._id,
            key: item[entry.keyField] || '',
            label: item[entry.labelField] || item.prompt?.slice(0, 80) || 'Untitled',
            category: item.category || item.subject || '',
            difficulty: item.difficulty || item.level || '',
            isPublished: item.isPublished !== false,
            createdAt: item.createdAt,
            preview: item.prompt?.slice(0, 120) || item.summary?.slice(0, 120) || item.overview?.slice(0, 120) || '',
        }));

        return res.json({ success: true, type: req.params.type, items: normalized });
    } catch (error) {
        console.error('[AdminController] listContent error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load content' });
    }
};

// @desc    Publish or unpublish (archive) an existing content item
// @route   PATCH /api/admin/content/:type/:id/publish
exports.toggleContentPublish = async (req, res) => {
    try {
        const entry = getContentModel(req.params.type);
        if (!entry) {
            return res.status(400).json({ success: false, message: 'Unsupported content type' });
        }
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid content ID' });
        }

        const isPublished = Boolean(req.body.isPublished);
        const item = await entry.Model.findByIdAndUpdate(
            req.params.id,
            { $set: { isPublished } },
            { returnDocument: 'after' }
        ).lean();

        if (!item) {
            return res.status(404).json({ success: false, message: 'Content item not found' });
        }

        await logAdminAction(req, {
            action: isPublished ? 'CONTENT_PUBLISHED' : 'CONTENT_UNPUBLISHED',
            resourceType: entry.resourceType,
            resourceId: item._id,
            summary: `${isPublished ? 'Published' : 'Unpublished'} ${entry.resourceType}: ${item[entry.labelField] || item[entry.keyField]}`,
            metadata: { type: req.params.type, isPublished },
        });

        return res.json({
            success: true,
            item: { _id: item._id, isPublished: item.isPublished },
        });
    } catch (error) {
        console.error('[AdminController] toggleContentPublish error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update publish state' });
    }
};

// @desc    Platform monitoring (safe status only, zero secrets)
// @route   GET /api/admin/monitoring
exports.getMonitoring = async (req, res) => {
    try {
        const dbStates = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
        const dbState = dbStates[mongoose.connection.readyState] || 'unknown';
        const memory = process.memoryUsage();
        const recentAdminActions = await AuditLog.find({}).sort({ createdAt: -1 }).limit(10).lean();

        return res.json({
            success: true,
            service: {
                name: 'NexHire API',
                version: pkg.version || '1.0.0',
                environment: process.env.NODE_ENV || 'development',
                uptimeSeconds: Math.round(process.uptime()),
                memoryMb: Math.round(memory.rss / (1024 * 1024)),
                nodeVersion: process.version,
                timestamp: new Date().toISOString(),
            },
            database: {
                status: dbState,
                healthy: mongoose.connection.readyState === 1,
            },
            providers: getProviderStatuses(),
            recentAdminActions,
        });
    } catch (error) {
        console.error('[AdminController] getMonitoring error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to fetch system status' });
    }
};

// @desc    Paginated audit log viewer (admin only)
// @route   GET /api/admin/audit-logs
exports.getAuditLogs = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const action = String(req.query.action || '').trim();
        const resourceType = String(req.query.resourceType || '').trim();

        const filter = {};
        if (action) filter.action = action;
        if (resourceType) filter.resourceType = resourceType;

        const [logs, total] = await Promise.all([
            AuditLog.find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            AuditLog.countDocuments(filter),
        ]);

        return res.json({
            success: true,
            logs,
            pagination: {
                page,
                limit,
                total,
                pages: Math.max(1, Math.ceil(total / limit)),
            },
        });
    } catch (error) {
        console.error('[AdminController] getAuditLogs error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to fetch audit logs' });
    }
};

// @desc    Get global platform settings + safe provider status flags
// @route   GET /api/admin/settings
exports.getSettings = async (req, res) => {
    try {
        const settings = await getOrCreateSettings();
        return res.json({
            success: true,
            settings,
            providers: getProviderStatuses(),
        });
    } catch (error) {
        console.error('[AdminController] getSettings error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load platform settings' });
    }
};

// @desc    Update controlled global platform settings
// @route   PUT /api/admin/settings
exports.updateSettings = async (req, res) => {
    try {
        const settings = await getOrCreateSettings();
        const {
            platformName,
            tagline,
            registrationEnabled,
            maintenanceMode,
            maintenanceMessage,
            supportEmail,
            defaultDifficulty,
        } = req.body;

        if (typeof platformName === 'string' && platformName.trim()) {
            settings.platformName = platformName.trim().slice(0, 60);
        }
        if (typeof tagline === 'string') {
            settings.tagline = tagline.trim().slice(0, 140);
        }
        if (typeof registrationEnabled === 'boolean') {
            settings.registrationEnabled = registrationEnabled;
        }
        if (typeof maintenanceMode === 'boolean') {
            settings.maintenanceMode = maintenanceMode;
        }
        if (typeof maintenanceMessage === 'string') {
            settings.maintenanceMessage = maintenanceMessage.trim().slice(0, 300);
        }
        if (typeof supportEmail === 'string') {
            settings.supportEmail = supportEmail.trim().toLowerCase().slice(0, 120);
        }
        if (['beginner', 'intermediate', 'advanced'].includes(defaultDifficulty)) {
            settings.defaultDifficulty = defaultDifficulty;
        }

        settings.updatedBy = req.user._id;
        settings.updatedAt = new Date();
        await settings.save();

        await logAdminAction(req, {
            action: 'SETTINGS_UPDATED',
            resourceType: 'platform_settings',
            resourceId: 'global',
            summary: `Updated platform settings (registration=${settings.registrationEnabled}, maintenance=${settings.maintenanceMode})`,
            metadata: {
                registrationEnabled: settings.registrationEnabled,
                maintenanceMode: settings.maintenanceMode,
            },
        });

        return res.json({ success: true, settings, providers: getProviderStatuses() });
    } catch (error) {
        console.error('[AdminController] updateSettings error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update platform settings' });
    }
};

exports._helpers = { getProviderStatuses };
