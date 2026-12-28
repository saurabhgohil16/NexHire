const mongoose = require('mongoose');
const PlacementApplication = require('../models/PlacementApplication');
const { APPLICATION_STATUSES } = require('../models/PlacementApplication');
const InterviewRound = require('../models/InterviewRound');
const Reminder = require('../models/Reminder');

const ACTIVE_EXCLUDED = new Set(['Rejected', 'Withdrawn', 'Selected']);

const loadAuthorizedApp = async (id, userId) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return { status: 400, message: 'Invalid application ID' };
    }
    const app = await PlacementApplication.findById(id);
    if (!app) return { status: 404, message: 'Application not found' };
    if (String(app.userId) !== String(userId)) {
        return { status: 403, message: 'Not authorized to access this application' };
    }
    return { app };
};

// @desc    Real Placement Tracker dashboard & analytics
// @route   GET /api/applications/dashboard
exports.getDashboard = async (req, res) => {
    try {
        const userId = req.user._id;
        const now = new Date();

        const [applications, upcomingRounds, pendingReminders] = await Promise.all([
            PlacementApplication.find({ userId }).sort({ updatedAt: -1 }),
            InterviewRound.find({ userId, scheduledAt: { $gte: now }, outcome: 'Pending' })
                .populate('applicationId', 'companyName role status')
                .sort({ scheduledAt: 1 })
                .limit(6),
            Reminder.find({ userId, completed: false })
                .populate('applicationId', 'companyName role')
                .sort({ dueAt: 1 })
                .limit(8),
        ]);

        const statusCounts = new Map(APPLICATION_STATUSES.map((s) => [s, 0]));
        const monthlyCounts = new Map();

        let activeApplications = 0;
        let offersReceived = 0;
        let selectedCount = 0;
        let rejectedCount = 0;

        applications.forEach((a) => {
            statusCounts.set(a.status, (statusCounts.get(a.status) || 0) + 1);
            if (!ACTIVE_EXCLUDED.has(a.status)) activeApplications += 1;
            if (a.status === 'Offer Received') offersReceived += 1;
            if (a.status === 'Selected') selectedCount += 1;
            if (a.status === 'Rejected') rejectedCount += 1;

            const d = new Date(a.appliedDate || a.createdAt);
            const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
            monthlyCounts.set(monthKey, (monthlyCounts.get(monthKey) || 0) + 1);
        });

        const totalApplications = applications.length;
        const conversionRate =
            totalApplications > 0
                ? Math.round(((offersReceived + selectedCount) / totalApplications) * 100)
                : 0;

        const statusDistribution = Array.from(statusCounts.entries())
            .filter(([, count]) => count > 0)
            .map(([status, count]) => ({ status, count }));

        const monthlyActivity = Array.from(monthlyCounts.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .slice(-6)
            .map(([month, count]) => ({ month, count }));

        return res.json({
            totalApplications,
            activeApplications,
            upcomingInterviews: upcomingRounds.length,
            offersReceived,
            selectedCount,
            rejectedCount,
            conversionRate,
            statusDistribution,
            monthlyActivity,
            upcomingRounds,
            pendingReminders,
        });
    } catch (error) {
        console.error('[ApplicationController] getDashboard error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load placement dashboard' });
    }
};

// @desc    List owner's applications (filterable & paginated)
// @route   GET /api/applications
exports.getApplications = async (req, res) => {
    try {
        const { search, status, jobType, page = 1, limit = 50 } = req.query;
        const filter = { userId: req.user._id };

        if (status && status !== 'ALL' && APPLICATION_STATUSES.includes(status)) {
            filter.status = status;
        }
        if (jobType && jobType !== 'ALL') {
            filter.jobType = jobType;
        }
        if (search && String(search).trim()) {
            const safeRegex = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.$or = [
                { companyName: { $regex: safeRegex, $options: 'i' } },
                { role: { $regex: safeRegex, $options: 'i' } },
                { location: { $regex: safeRegex, $options: 'i' } },
            ];
        }

        const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
        const safePage = Math.max(1, Number(page) || 1);

        const [applications, total] = await Promise.all([
            PlacementApplication.find(filter)
                .sort({ updatedAt: -1 })
                .skip((safePage - 1) * safeLimit)
                .limit(safeLimit),
            PlacementApplication.countDocuments(filter),
        ]);

        return res.json({
            applications,
            total,
            page: safePage,
            limit: safeLimit,
            statuses: APPLICATION_STATUSES,
        });
    } catch (error) {
        console.error('[ApplicationController] getApplications error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load applications' });
    }
};

// @desc    Create a new placement application
// @route   POST /api/applications
exports.createApplication = async (req, res) => {
    try {
        const companyName = String(req.body.companyName || '').trim();
        const role = String(req.body.role || '').trim();

        const app = await PlacementApplication.create({
            userId: req.user._id,
            companyName,
            companySlug: String(req.body.companySlug || companyName)
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, ''),
            role,
            jobType: req.body.jobType || 'Full-time',
            status: APPLICATION_STATUSES.includes(req.body.status) ? req.body.status : 'Interested',
            location: String(req.body.location || '').trim(),
            appliedDate: req.body.appliedDate ? new Date(req.body.appliedDate) : null,
            deadline: req.body.deadline ? new Date(req.body.deadline) : null,
            jobDescription: String(req.body.jobDescription || '').slice(0, 5000),
            applicationLink: String(req.body.applicationLink || '').trim(),
            source: String(req.body.source || '').trim(),
            notes: String(req.body.notes || '').slice(0, 3000),
        });

        return res.status(201).json({ application: app });
    } catch (error) {
        console.error('[ApplicationController] createApplication error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to create application' });
    }
};

// @desc    Get single application with rounds & reminders (owner-only)
// @route   GET /api/applications/:id
exports.getApplicationById = async (req, res) => {
    try {
        const auth = await loadAuthorizedApp(req.params.id, req.user._id);
        if (!auth.app) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        const [rounds, reminders] = await Promise.all([
            InterviewRound.find({ applicationId: auth.app._id, userId: req.user._id }).sort({ roundNumber: 1, scheduledAt: 1 }),
            Reminder.find({ applicationId: auth.app._id, userId: req.user._id }).sort({ dueAt: 1 }),
        ]);

        return res.json({
            application: auth.app,
            rounds,
            reminders,
            statuses: APPLICATION_STATUSES,
        });
    } catch (error) {
        console.error('[ApplicationController] getApplicationById error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load application' });
    }
};

// @desc    Update application details or status (used by edit form & Kanban drag-drop)
// @route   PUT /api/applications/:id
exports.updateApplication = async (req, res) => {
    try {
        const auth = await loadAuthorizedApp(req.params.id, req.user._id);
        if (!auth.app) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        const allowed = [
            'companyName',
            'role',
            'jobType',
            'status',
            'location',
            'appliedDate',
            'deadline',
            'jobDescription',
            'applicationLink',
            'source',
            'notes',
        ];
        allowed.forEach((key) => {
            if (req.body[key] !== undefined) {
                if (key === 'appliedDate' || key === 'deadline') {
                    auth.app[key] = req.body[key] ? new Date(req.body[key]) : null;
                } else if (key === 'status') {
                    if (APPLICATION_STATUSES.includes(req.body.status)) {
                        auth.app.status = req.body.status;
                    }
                } else {
                    auth.app[key] = req.body[key];
                }
            }
        });
        auth.app.updatedAt = new Date();
        await auth.app.save();

        return res.json({ application: auth.app });
    } catch (error) {
        console.error('[ApplicationController] updateApplication error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update application' });
    }
};

// @desc    Delete application & cascade its rounds/reminders
// @route   DELETE /api/applications/:id
exports.deleteApplication = async (req, res) => {
    try {
        const auth = await loadAuthorizedApp(req.params.id, req.user._id);
        if (!auth.app) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        await Promise.all([
            InterviewRound.deleteMany({ applicationId: auth.app._id, userId: req.user._id }),
            Reminder.deleteMany({ applicationId: auth.app._id, userId: req.user._id }),
            PlacementApplication.deleteOne({ _id: auth.app._id, userId: req.user._id }),
        ]);

        return res.json({ success: true });
    } catch (error) {
        console.error('[ApplicationController] deleteApplication error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to delete application' });
    }
};

// ── Interview Rounds ─────────────────────────────────────────────────────────

// @route   POST /api/applications/:id/rounds
exports.addRound = async (req, res) => {
    try {
        const auth = await loadAuthorizedApp(req.params.id, req.user._id);
        if (!auth.app) return res.status(auth.status).json({ success: false, message: auth.message });

        const count = await InterviewRound.countDocuments({ applicationId: auth.app._id });
        const round = await InterviewRound.create({
            userId: req.user._id,
            applicationId: auth.app._id,
            roundNumber: Number(req.body.roundNumber) || count + 1,
            roundType: req.body.roundType || 'Technical',
            scheduledAt: req.body.scheduledAt ? new Date(req.body.scheduledAt) : null,
            mode: req.body.mode || 'Online',
            interviewerNotes: String(req.body.interviewerNotes || '').trim(),
            prepNotes: String(req.body.prepNotes || '').trim(),
            outcome: req.body.outcome || 'Pending',
            feedback: String(req.body.feedback || '').trim(),
            nextSteps: String(req.body.nextSteps || '').trim(),
        });

        auth.app.updatedAt = new Date();
        await auth.app.save();
        return res.status(201).json({ round });
    } catch (error) {
        console.error('[ApplicationController] addRound error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to add interview round' });
    }
};

// @route   PUT /api/applications/:id/rounds/:roundId
exports.updateRound = async (req, res) => {
    try {
        const auth = await loadAuthorizedApp(req.params.id, req.user._id);
        if (!auth.app) return res.status(auth.status).json({ success: false, message: auth.message });

        if (!mongoose.Types.ObjectId.isValid(req.params.roundId)) {
            return res.status(400).json({ success: false, message: 'Invalid round ID' });
        }

        const update = {};
        ['roundType', 'scheduledAt', 'mode', 'interviewerNotes', 'prepNotes', 'outcome', 'feedback', 'nextSteps'].forEach((k) => {
            if (req.body[k] !== undefined) {
                update[k] = k === 'scheduledAt' ? (req.body[k] ? new Date(req.body[k]) : null) : req.body[k];
            }
        });

        const round = await InterviewRound.findOneAndUpdate(
            { _id: req.params.roundId, applicationId: auth.app._id, userId: req.user._id },
            update,
            { returnDocument: 'after' }
        );
        if (!round) return res.status(404).json({ success: false, message: 'Round not found' });

        return res.json({ round });
    } catch (error) {
        console.error('[ApplicationController] updateRound error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update interview round' });
    }
};

// @route   DELETE /api/applications/:id/rounds/:roundId
exports.deleteRound = async (req, res) => {
    try {
        const auth = await loadAuthorizedApp(req.params.id, req.user._id);
        if (!auth.app) return res.status(auth.status).json({ success: false, message: auth.message });

        await InterviewRound.deleteOne({
            _id: req.params.roundId,
            applicationId: auth.app._id,
            userId: req.user._id,
        });
        return res.json({ success: true });
    } catch (error) {
        console.error('[ApplicationController] deleteRound error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to delete round' });
    }
};

// ── Reminders & Calendar ─────────────────────────────────────────────────────

// @route   GET /api/applications/reminders/all
exports.getReminders = async (req, res) => {
    try {
        const reminders = await Reminder.find({ userId: req.user._id })
            .populate('applicationId', 'companyName role')
            .sort({ completed: 1, dueAt: 1 });
        return res.json({ reminders });
    } catch (error) {
        console.error('[ApplicationController] getReminders error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load reminders' });
    }
};

// @route   POST /api/applications/reminders
exports.createReminder = async (req, res) => {
    try {
        let applicationId = null;
        if (req.body.applicationId) {
            const auth = await loadAuthorizedApp(req.body.applicationId, req.user._id);
            if (!auth.app) return res.status(auth.status).json({ success: false, message: auth.message });
            applicationId = auth.app._id;
        }

        const reminder = await Reminder.create({
            userId: req.user._id,
            applicationId,
            title: String(req.body.title || '').trim(),
            type: req.body.type || 'follow_up',
            dueAt: new Date(req.body.dueAt),
        });
        return res.status(201).json({ reminder });
    } catch (error) {
        console.error('[ApplicationController] createReminder error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to create reminder' });
    }
};

// @route   PATCH /api/applications/reminders/:reminderId/toggle
exports.toggleReminder = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.reminderId)) {
            return res.status(400).json({ success: false, message: 'Invalid reminder ID' });
        }
        const rem = await Reminder.findOne({ _id: req.params.reminderId, userId: req.user._id });
        if (!rem) return res.status(404).json({ success: false, message: 'Reminder not found' });

        rem.completed = !rem.completed;
        rem.completedAt = rem.completed ? new Date() : null;
        await rem.save();
        return res.json({ reminder: rem });
    } catch (error) {
        console.error('[ApplicationController] toggleReminder error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to toggle reminder' });
    }
};

// @route   DELETE /api/applications/reminders/:reminderId
exports.deleteReminder = async (req, res) => {
    try {
        await Reminder.deleteOne({ _id: req.params.reminderId, userId: req.user._id });
        return res.json({ success: true });
    } catch (error) {
        console.error('[ApplicationController] deleteReminder error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to delete reminder' });
    }
};

// @route   GET /api/applications/calendar/events
exports.getCalendarEvents = async (req, res) => {
    try {
        const userId = req.user._id;
        const [rounds, appsWithDeadlines, reminders] = await Promise.all([
            InterviewRound.find({ userId, scheduledAt: { $ne: null } })
                .populate('applicationId', 'companyName role')
                .sort({ scheduledAt: 1 }),
            PlacementApplication.find({ userId, deadline: { $ne: null } })
                .select('companyName role deadline status'),
            Reminder.find({ userId, completed: false }).populate('applicationId', 'companyName role'),
        ]);

        const events = [
            ...rounds.map((r) => ({
                id: `round-${r._id}`,
                kind: 'interview',
                title: `${r.applicationId?.companyName || 'Interview'} — ${r.roundType}`,
                subtitle: `${r.applicationId?.role || ''} · ${r.mode}`,
                date: r.scheduledAt,
                applicationId: r.applicationId?._id || null,
            })),
            ...appsWithDeadlines.map((a) => ({
                id: `deadline-${a._id}`,
                kind: 'deadline',
                title: `${a.companyName} — Application Deadline`,
                subtitle: a.role,
                date: a.deadline,
                applicationId: a._id,
            })),
            ...reminders.map((rem) => ({
                id: `reminder-${rem._id}`,
                kind: 'reminder',
                title: rem.title,
                subtitle: rem.applicationId ? rem.applicationId.companyName : rem.type,
                date: rem.dueAt,
                applicationId: rem.applicationId?._id || null,
            })),
        ].sort((a, b) => new Date(a.date) - new Date(b.date));

        return res.json({ events });
    } catch (error) {
        console.error('[ApplicationController] getCalendarEvents error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load calendar events' });
    }
};
