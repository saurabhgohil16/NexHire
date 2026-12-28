const Session = require('../models/Session');
const TopicsProgress = require('../models/TopicsProgress');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const UserProblemProgress = require('../models/UserProblemProgress');
const AptitudeAttempt = require('../models/AptitudeAttempt');
const KnowledgeTopic = require('../models/KnowledgeTopic');
const LearningProgress = require('../models/LearningProgress');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const Company = require('../models/Company');
const CompanyUserProgress = require('../models/CompanyUserProgress');
const PlacementApplication = require('../models/PlacementApplication');
const InterviewRound = require('../models/InterviewRound');
const Reminder = require('../models/Reminder');
const WeeklyPlan = require('../models/WeeklyPlan');
const { generateWithSystemPrompt } = require('./AIService');

const READINESS_WEIGHTS = {
    interviews: 25,
    coding: 20,
    aptitude: 20,
    knowledgeHub: 15,
    resume: 10,
    careerPrep: 10,
};

const READINESS_DISCLAIMER =
    'This score summarizes your recorded activity and performance inside NexHire. It is a preparation indicator only and does not guarantee placement or selection.';

const ALLOWED_MODULES = [
    'Interview Studio',
    'Coding Arena',
    'Aptitude',
    'Knowledge Hub',
    'Resume Analyzer',
    'Company Prep',
    'Placement Tracker',
];

const MODULE_ROUTES = {
    'Interview Studio': '/topics',
    'Coding Arena': '/coding',
    Aptitude: '/aptitude',
    'Knowledge Hub': '/learn',
    'Resume Analyzer': '/resume',
    'Company Prep': '/companies',
    'Placement Tracker': '/applications',
};

const clamp = (val, min = 0, max = 100) => Math.min(max, Math.max(min, val));
const round1 = (val) => Math.round((Number(val) || 0) * 10) / 10;

const toDayKey = (date) => new Date(date).toISOString().slice(0, 10);

const getMondayUtc = (baseDate = new Date()) => {
    const d = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate()));
    const day = d.getUTCDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setUTCDate(d.getUTCDate() + diff);
    return d.toISOString().slice(0, 10);
};

const buildStreak = (activeDaysSet) => {
    if (!activeDaysSet || activeDaysSet.size === 0) return 0;
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const todayStr = today.toISOString().slice(0, 10);
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);

    let cursor = activeDaysSet.has(todayStr)
        ? new Date(today)
        : activeDaysSet.has(yesterdayStr)
        ? new Date(yesterday)
        : null;
    if (!cursor) return 0;

    let streak = 0;
    while (activeDaysSet.has(cursor.toISOString().slice(0, 10))) {
        streak += 1;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return streak;
};

const buildDailyActivity = (timestampsByType, days = 14) => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const buckets = [];
    const bucketMap = new Map();

    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setUTCDate(d.getUTCDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
        const row = {
            date: key,
            label,
            total: 0,
            interviews: 0,
            coding: 0,
            aptitude: 0,
            learning: 0,
            resume: 0,
            applications: 0,
        };
        buckets.push(row);
        bucketMap.set(key, row);
    }

    for (const [type, timestamps] of Object.entries(timestampsByType)) {
        for (const ts of timestamps) {
            if (!ts) continue;
            const key = toDayKey(ts);
            const row = bucketMap.get(key);
            if (row) {
                row[type] = (row[type] || 0) + 1;
                row.total += 1;
            }
        }
    }

    return buckets;
};

const buildWeeklyActivity = (dailyRows) => {
    const weeks = new Map();
    for (const row of dailyRows) {
        const monday = getMondayUtc(new Date(`${row.date}T00:00:00Z`));
        if (!weeks.has(monday)) {
            weeks.set(monday, { weekStart: monday, label: `Wk ${monday.slice(5)}`, total: 0 });
        }
        weeks.get(monday).total += row.total;
    }
    return Array.from(weeks.values());
};

const computeReadiness = (modules) => {
    const interviewScore =
        modules.interviews.completed > 0
            ? clamp((modules.interviews.averageScore / 10) * 100)
            : null;

    const codingCompletion =
        modules.coding.totalProblems > 0
            ? (modules.coding.solved / modules.coding.totalProblems) * 100
            : 0;
    const codingScore =
        modules.coding.totalSubmissions > 0 || modules.coding.attempted > 0
            ? clamp(codingCompletion * 0.65 + modules.coding.accuracyPercent * 0.35)
            : null;

    const aptitudeScore =
        modules.aptitude.completedAttempts > 0
            ? clamp(modules.aptitude.averageAccuracy)
            : null;

    const knowledgeScore =
        modules.knowledgeHub.totalTopics > 0 &&
        (modules.knowledgeHub.completed > 0 || modules.knowledgeHub.inProgress > 0)
            ? clamp((modules.knowledgeHub.completed / modules.knowledgeHub.totalTopics) * 100)
            : null;

    const resumeScore =
        modules.resume.totalAnalyses > 0 ? clamp(modules.resume.latestScore) : null;

    const hasCareerPrep =
        modules.companyPrep.savedCompanies > 0 ||
        modules.companyPrep.practicedQuestions > 0 ||
        modules.placementTracker.totalApplications > 0;
    const careerPrepScore = hasCareerPrep
        ? clamp(
              Math.min(50, modules.companyPrep.practicedQuestions * 5 + modules.companyPrep.savedCompanies * 10) +
                  Math.min(50, modules.placementTracker.totalApplications * 10)
          )
        : null;

    const categories = [
        {
            key: 'interviews',
            label: 'AI Interviews',
            weight: READINESS_WEIGHTS.interviews,
            score: interviewScore !== null ? round1(interviewScore) : null,
            contribution:
                interviewScore !== null ? round1((interviewScore * READINESS_WEIGHTS.interviews) / 100) : 0,
            hasData: interviewScore !== null,
            basis:
                interviewScore !== null
                    ? `${modules.interviews.completed} completed, avg ${modules.interviews.averageScore}/10`
                    : 'No completed interviews yet',
        },
        {
            key: 'coding',
            label: 'Coding Arena',
            weight: READINESS_WEIGHTS.coding,
            score: codingScore !== null ? round1(codingScore) : null,
            contribution: codingScore !== null ? round1((codingScore * READINESS_WEIGHTS.coding) / 100) : 0,
            hasData: codingScore !== null,
            basis:
                codingScore !== null
                    ? `${modules.coding.solved}/${modules.coding.totalProblems} solved, ${modules.coding.accuracyPercent}% accuracy`
                    : 'No coding submissions yet',
        },
        {
            key: 'aptitude',
            label: 'Aptitude',
            weight: READINESS_WEIGHTS.aptitude,
            score: aptitudeScore !== null ? round1(aptitudeScore) : null,
            contribution:
                aptitudeScore !== null ? round1((aptitudeScore * READINESS_WEIGHTS.aptitude) / 100) : 0,
            hasData: aptitudeScore !== null,
            basis:
                aptitudeScore !== null
                    ? `${modules.aptitude.completedAttempts} tests, ${modules.aptitude.averageAccuracy}% avg accuracy`
                    : 'No completed aptitude tests yet',
        },
        {
            key: 'knowledgeHub',
            label: 'Knowledge Hub',
            weight: READINESS_WEIGHTS.knowledgeHub,
            score: knowledgeScore !== null ? round1(knowledgeScore) : null,
            contribution:
                knowledgeScore !== null ? round1((knowledgeScore * READINESS_WEIGHTS.knowledgeHub) / 100) : 0,
            hasData: knowledgeScore !== null,
            basis:
                knowledgeScore !== null
                    ? `${modules.knowledgeHub.completed}/${modules.knowledgeHub.totalTopics} topics completed`
                    : 'No topics started yet',
        },
        {
            key: 'resume',
            label: 'Resume Analyzer',
            weight: READINESS_WEIGHTS.resume,
            score: resumeScore !== null ? round1(resumeScore) : null,
            contribution: resumeScore !== null ? round1((resumeScore * READINESS_WEIGHTS.resume) / 100) : 0,
            hasData: resumeScore !== null,
            basis:
                resumeScore !== null
                    ? `Latest overall score ${modules.resume.latestScore}/100`
                    : 'No resume analyzed yet',
        },
        {
            key: 'careerPrep',
            label: 'Company & Tracker',
            weight: READINESS_WEIGHTS.careerPrep,
            score: careerPrepScore !== null ? round1(careerPrepScore) : null,
            contribution:
                careerPrepScore !== null ? round1((careerPrepScore * READINESS_WEIGHTS.careerPrep) / 100) : 0,
            hasData: careerPrepScore !== null,
            basis: hasCareerPrep
                ? `${modules.companyPrep.practicedQuestions} Qs practiced, ${modules.placementTracker.totalApplications} applications`
                : 'No saved companies or applications yet',
        },
    ];

    const activeCategories = categories.filter((c) => c.hasData);
    const totalContribution = round1(categories.reduce((sum, c) => sum + c.contribution, 0));
    const activeWeight = activeCategories.reduce((sum, c) => sum + c.weight, 0);
    const activeOnlyNormalized =
        activeWeight > 0
            ? round1(activeCategories.reduce((sum, c) => sum + c.score * c.weight, 0) / activeWeight)
            : 0;

    return {
        overallScore: totalContribution,
        activeOnlyScore: activeOnlyNormalized,
        activeModules: activeCategories.length,
        totalModules: categories.length,
        insufficientData: activeCategories.length === 0,
        methodology:
            'Weighted across AI Interviews (25%), Coding Arena (20%), Aptitude (20%), Knowledge Hub (15%), Resume Analyzer (10%), and Company Prep & Placement Tracker (10%). Modules with no recorded activity contribute 0.',
        disclaimer: READINESS_DISCLAIMER,
        categories,
    };
};

const extractJson = (text) => {
    const raw = String(text || '').trim();
    if (!raw) return null;
    const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1].trim() : raw;
    try {
        return JSON.parse(candidate);
    } catch {
        const start = candidate.indexOf('{');
        const end = candidate.lastIndexOf('}');
        if (start >= 0 && end > start) {
            try {
                return JSON.parse(candidate.slice(start, end + 1));
            } catch {
                return null;
            }
        }
        return null;
    }
};

exports.getStudentAnalytics = async (userId) => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 30);

    const [
        sessions,
        topicsProgress,
        publishedProblems,
        submissions,
        problemProgress,
        aptitudeAttempts,
        publishedTopics,
        learningProgress,
        resumeAnalyses,
        publishedCompanies,
        companyProgress,
        applications,
        upcomingRounds,
        pendingReminders,
    ] = await Promise.all([
        Session.find({ userId })
            .select('topic subject role interviewType difficulty overallScore status createdAt completedAt')
            .sort({ createdAt: -1 })
            .lean(),
        TopicsProgress.find({ userId }).sort({ lastPracticed: -1 }).lean(),
        Problem.find({ isPublished: true }).select('_id slug difficulty topics').lean(),
        Submission.find({ userId })
            .select('problemSlug language status mode submittedAt')
            .sort({ submittedAt: -1 })
            .lean(),
        UserProblemProgress.find({ userId })
            .select('problemId problemSlug status attempts lastSubmittedAt solvedAt')
            .lean(),
        AptitudeAttempt.find({ userId })
            .select(
                'mode title category topic status score totalQuestions correctCount accuracyPercent timeTakenSeconds categoryBreakdown weakTopics startedAt submittedAt'
            )
            .sort({ startedAt: -1 })
            .lean(),
        KnowledgeTopic.find({ isPublished: true }).select('_id slug category subject title').lean(),
        LearningProgress.find({ userId })
            .select('topicId topicSlug status bookmarked bestQuizScore quizAttempts lastViewedAt completedAt')
            .lean(),
        ResumeAnalysis.find({ userId })
            .select('fileName targetRole scores matchingSkills missingSkills checklist createdAt')
            .sort({ createdAt: -1 })
            .lean(),
        Company.find({ isPublished: true }).select('_id slug name roadmap').lean(),
        CompanyUserProgress.find({ userId }).lean(),
        PlacementApplication.find({ userId })
            .select('companyName role status deadline appliedDate createdAt updatedAt')
            .sort({ updatedAt: -1 })
            .lean(),
        InterviewRound.find({ userId, outcome: 'Pending', scheduledAt: { $gte: now } })
            .sort({ scheduledAt: 1 })
            .limit(10)
            .lean(),
        Reminder.find({ userId, completed: false, dueAt: { $gte: now } })
            .sort({ dueAt: 1 })
            .limit(10)
            .lean(),
    ]);

    // 1. Interviews
    const completedSessions = sessions.filter((s) => s.status === 'completed');
    const interviewAvg = completedSessions.length
        ? round1(completedSessions.reduce((sum, s) => sum + (s.overallScore || 0), 0) / completedSessions.length)
        : 0;
    const recentInterviews = completedSessions.slice(0, 10).reverse();
    const interviewTrend = recentInterviews.map((s) => ({
        date: toDayKey(s.completedAt || s.createdAt),
        label: new Date(s.completedAt || s.createdAt).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
        }),
        topic: s.topic,
        score: round1(s.overallScore || 0),
    }));

    // 2. Coding Arena
    const problemBySlug = new Map(publishedProblems.map((p) => [p.slug, p]));
    const solvedRows = problemProgress.filter((p) => p.status === 'solved');
    const byDifficulty = { easy: 0, medium: 0, hard: 0 };
    const topicSolved = new Map();
    for (const row of solvedRows) {
        const prob = problemBySlug.get(row.problemSlug);
        if (prob) {
            byDifficulty[prob.difficulty] = (byDifficulty[prob.difficulty] || 0) + 1;
            for (const t of prob.topics || []) {
                topicSolved.set(t, (topicSolved.get(t) || 0) + 1);
            }
        }
    }
    const submitModeSubs = submissions.filter((s) => s.mode !== 'run');
    const acceptedSubs = submitModeSubs.filter((s) => s.status === 'accepted').length;
    const codingAccuracy = submitModeSubs.length
        ? round1((acceptedSubs / submitModeSubs.length) * 100)
        : 0;

    // 3. Aptitude
    const completedAptitude = aptitudeAttempts.filter(
        (a) => a.status === 'completed' || a.status === 'expired'
    );
    const aptitudeAvgAcc = completedAptitude.length
        ? round1(
              completedAptitude.reduce((sum, a) => sum + (a.accuracyPercent || 0), 0) /
                  completedAptitude.length
          )
        : 0;
    const aptCategoryStats = new Map();
    const aptWeakCount = new Map();
    for (const att of completedAptitude) {
        for (const cb of att.categoryBreakdown || []) {
            if (!cb.category) continue;
            const prev = aptCategoryStats.get(cb.category) || { total: 0, correct: 0 };
            prev.total += cb.total || 0;
            prev.correct += cb.correct || 0;
            aptCategoryStats.set(cb.category, prev);
        }
        for (const wt of att.weakTopics || []) {
            aptWeakCount.set(wt, (aptWeakCount.get(wt) || 0) + 1);
        }
    }
    const aptitudeCategories = Array.from(aptCategoryStats.entries()).map(([category, v]) => ({
        category,
        total: v.total,
        correct: v.correct,
        accuracy: v.total > 0 ? round1((v.correct / v.total) * 100) : 0,
    }));
    const aptitudeTrend = completedAptitude
        .slice(0, 10)
        .reverse()
        .map((a) => ({
            date: toDayKey(a.submittedAt || a.startedAt),
            label: new Date(a.submittedAt || a.startedAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
            }),
            accuracy: round1(a.accuracyPercent || 0),
            title: a.title,
        }));

    // 4. Knowledge Hub
    const completedLearning = learningProgress.filter((l) => l.status === 'completed');
    const inProgressLearning = learningProgress.filter((l) => l.status === 'in_progress');
    const bookmarkedLearning = learningProgress.filter((l) => l.bookmarked);
    const quizRows = learningProgress.filter((l) => Number.isFinite(l.bestQuizScore));
    const avgQuizScore = quizRows.length
        ? round1(quizRows.reduce((s, l) => s + l.bestQuizScore, 0) / quizRows.length)
        : 0;

    // 5. Resume Analyzer
    const latestResume = resumeAnalyses[0] || null;
    const prevResume = resumeAnalyses[1] || null;
    const resumeTrend = resumeAnalyses
        .slice(0, 8)
        .reverse()
        .map((r) => ({
            date: toDayKey(r.createdAt),
            label: new Date(r.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
            }),
            overall: r.scores?.overall || 0,
            ats: r.scores?.atsCompatibility || 0,
        }));

    // 6. Company Prep
    const savedCompanies = companyProgress.filter((c) => c.saved).length;
    const practicedCompanyQuestions = companyProgress.reduce(
        (sum, c) => sum + (c.practicedQuestionIds?.length || 0),
        0
    );
    const completedRoadmapSteps = companyProgress.reduce(
        (sum, c) => sum + (c.completedRoadmapSteps?.length || 0),
        0
    );

    // 7. Placement Tracker
    const statusCounts = {};
    let activeApplications = 0;
    let offersReceived = 0;
    let selectedCount = 0;
    let rejectedCount = 0;
    const closedStatuses = new Set(['Selected', 'Rejected', 'Withdrawn']);
    for (const app of applications) {
        statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
        if (!closedStatuses.has(app.status)) activeApplications += 1;
        if (app.status === 'Offer Received') offersReceived += 1;
        if (app.status === 'Selected') selectedCount += 1;
        if (app.status === 'Rejected') rejectedCount += 1;
    }

    const upcomingDeadlines = applications
        .filter((a) => a.deadline && new Date(a.deadline) >= now && !closedStatuses.has(a.status))
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        .slice(0, 5)
        .map((a) => ({
            applicationId: a._id,
            companyName: a.companyName,
            role: a.role,
            deadline: a.deadline,
        }));

    const appById = new Map(applications.map((a) => [String(a._id), a]));
    const upcomingInterviews = upcomingRounds.slice(0, 5).map((r) => {
        const app = appById.get(String(r.applicationId));
        return {
            roundId: r._id,
            applicationId: r.applicationId,
            companyName: app?.companyName || 'Company',
            role: app?.role || '',
            roundType: r.roundType,
            scheduledAt: r.scheduledAt,
            mode: r.mode,
        };
    });

    // Cross-module activity timestamps & streak
    const timestampsByType = {
        interviews: completedSessions.map((s) => s.completedAt || s.createdAt),
        coding: submissions.map((s) => s.submittedAt),
        aptitude: completedAptitude.map((a) => a.submittedAt || a.startedAt),
        learning: learningProgress.map((l) => l.completedAt || l.lastViewedAt),
        resume: resumeAnalyses.map((r) => r.createdAt),
        applications: applications.map((a) => a.appliedDate || a.createdAt),
    };
    const activeDays = new Set();
    Object.values(timestampsByType).forEach((list) =>
        list.forEach((ts) => {
            if (ts) activeDays.add(toDayKey(ts));
        })
    );
    const streak = buildStreak(activeDays);
    const dailyActivity = buildDailyActivity(timestampsByType, 14);
    const weeklyActivity = buildWeeklyActivity(dailyActivity);
    const totalActionsLast30Days = Object.values(timestampsByType)
        .flat()
        .filter((ts) => ts && new Date(ts) >= thirtyDaysAgo).length;

    // Strengths & Weaknesses from REAL records
    const strengths = [];
    const weaknesses = [];

    for (const tp of topicsProgress) {
        if (tp.totalSessionsCompleted <= 0) continue;
        if (tp.averageScore >= 7.5) {
            strengths.push({
                source: 'Interview Studio',
                topic: tp.topic,
                metric: `${round1(tp.averageScore)}/10`,
                detail: `${tp.totalSessionsCompleted} session(s) completed`,
                targetRoute: '/topics',
            });
        } else if (tp.averageScore < 5.5) {
            weaknesses.push({
                source: 'Interview Studio',
                topic: tp.topic,
                metric: `${round1(tp.averageScore)}/10`,
                detail: `${tp.totalSessionsCompleted} session(s) averaging below 5.5`,
                targetRoute: '/topics',
            });
        }
    }

    for (const cat of aptitudeCategories) {
        if (cat.total < 2) continue;
        if (cat.accuracy >= 75) {
            strengths.push({
                source: 'Aptitude',
                topic: cat.category,
                metric: `${cat.accuracy}%`,
                detail: `${cat.correct}/${cat.total} questions correct`,
                targetRoute: '/aptitude',
            });
        } else if (cat.accuracy < 60) {
            weaknesses.push({
                source: 'Aptitude',
                topic: cat.category,
                metric: `${cat.accuracy}%`,
                detail: `${cat.correct}/${cat.total} questions correct`,
                targetRoute: '/aptitude',
            });
        }
    }

    if (latestResume && Array.isArray(latestResume.missingSkills)) {
        for (const skill of latestResume.missingSkills.slice(0, 4)) {
            weaknesses.push({
                source: 'Resume Analyzer',
                topic: skill,
                metric: 'Missing skill',
                detail: `Flagged in ${latestResume.fileName}`,
                targetRoute: '/resume',
            });
        }
    }

    const modules = {
        interviews: {
            totalSessions: sessions.length,
            completed: completedSessions.length,
            averageScore: interviewAvg,
            trend: interviewTrend,
            topicsPracticed: topicsProgress.filter((t) => t.totalSessionsCompleted > 0).length,
        },
        coding: {
            totalProblems: publishedProblems.length,
            solved: solvedRows.length,
            attempted: problemProgress.length,
            totalSubmissions: submitModeSubs.length,
            acceptedSubmissions: acceptedSubs,
            accuracyPercent: codingAccuracy,
            byDifficulty,
            solvedByTopic: Object.fromEntries(topicSolved),
        },
        aptitude: {
            totalAttempts: aptitudeAttempts.length,
            completedAttempts: completedAptitude.length,
            averageAccuracy: aptitudeAvgAcc,
            categories: aptitudeCategories,
            weakTopics: Array.from(aptWeakCount.entries())
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([topic]) => topic),
            trend: aptitudeTrend,
        },
        knowledgeHub: {
            totalTopics: publishedTopics.length,
            completed: completedLearning.length,
            inProgress: inProgressLearning.length,
            bookmarked: bookmarkedLearning.length,
            averageQuizScore: avgQuizScore,
            completionPercent: publishedTopics.length
                ? round1((completedLearning.length / publishedTopics.length) * 100)
                : 0,
        },
        resume: {
            totalAnalyses: resumeAnalyses.length,
            latestScore: latestResume?.scores?.overall ?? 0,
            latestAts: latestResume?.scores?.atsCompatibility ?? 0,
            scoreDelta:
                latestResume && prevResume
                    ? round1((latestResume.scores?.overall || 0) - (prevResume.scores?.overall || 0))
                    : 0,
            latestFileName: latestResume?.fileName || null,
            missingSkills: latestResume?.missingSkills?.slice(0, 8) || [],
            trend: resumeTrend,
        },
        companyPrep: {
            totalCompanies: publishedCompanies.length,
            savedCompanies,
            practicedQuestions: practicedCompanyQuestions,
            completedRoadmapSteps,
        },
        placementTracker: {
            totalApplications: applications.length,
            activeApplications,
            offersReceived,
            selectedCount,
            rejectedCount,
            statusCounts,
            upcomingInterviews,
            upcomingDeadlines,
            pendingReminders: pendingReminders.length,
        },
    };

    const readiness = computeReadiness(modules);

    // Historical summary comparisons (last 30 days vs total)
    const interviewsLast30 = completedSessions.filter(
        (s) => new Date(s.completedAt || s.createdAt) >= thirtyDaysAgo
    ).length;
    const submissionsLast30 = submitModeSubs.filter(
        (s) => new Date(s.submittedAt) >= thirtyDaysAgo
    ).length;
    const aptitudeLast30 = completedAptitude.filter(
        (a) => new Date(a.submittedAt || a.startedAt) >= thirtyDaysAgo
    ).length;

    return {
        readiness,
        activity: {
            streak,
            activeDaysCount: activeDays.size,
            totalActionsLast30Days,
            last30Breakdown: {
                interviews: interviewsLast30,
                codingSubmissions: submissionsLast30,
                aptitudeTests: aptitudeLast30,
            },
            daily: dailyActivity,
            weekly: weeklyActivity,
        },
        modules,
        strengths: strengths.slice(0, 8),
        weaknesses: weaknesses.slice(0, 8),
        topicsProgress,
        upcoming: {
            interviews: upcomingInterviews,
            deadlines: upcomingDeadlines,
            reminders: pendingReminders.slice(0, 5),
        },
    };
};

const buildDeterministicRecommendations = (analytics) => {
    const recs = [];
    const { modules, weaknesses, upcoming } = analytics;

    if (upcoming.interviews.length > 0) {
        const next = upcoming.interviews[0];
        recs.push({
            title: `Prepare for ${next.companyName} ${next.roundType}`,
            description: `You have an upcoming ${next.roundType} round scheduled on ${new Date(
                next.scheduledAt
            ).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}. Run a targeted mock interview and review company notes.`,
            module: 'Interview Studio',
            priority: 'high',
            targetRoute: '/interview',
            reason: 'Derived from your Placement Tracker upcoming interview schedule.',
        });
    }

    for (const w of weaknesses.slice(0, 3)) {
        recs.push({
            title: `Improve ${w.topic}`,
            description: `${w.source} shows ${w.metric} (${w.detail}). Dedicate a focused revision block and re-test yourself.`,
            module: w.source,
            priority: 'high',
            targetRoute: w.targetRoute || MODULE_ROUTES[w.source] || '/progress',
            reason: `Based on actual ${w.source} performance.`,
        });
    }

    if (modules.interviews.completed === 0) {
        recs.push({
            title: 'Complete your first AI mock interview',
            description:
                'No completed interview sessions are recorded yet. Start a 5-question beginner technical or HR round to establish your baseline.',
            module: 'Interview Studio',
            priority: 'high',
            targetRoute: '/topics',
            reason: 'Zero completed interviews in your account.',
        });
    }

    if (modules.coding.solved < Math.min(3, modules.coding.totalProblems)) {
        recs.push({
            title: 'Solve foundational DSA problems',
            description: `You have solved ${modules.coding.solved} of ${modules.coding.totalProblems} problems. Focus on Easy/Medium problems to build consistency and accuracy.`,
            module: 'Coding Arena',
            priority: 'medium',
            targetRoute: '/coding',
            reason: 'Based on your Coding Arena progress.',
        });
    }

    if (modules.aptitude.completedAttempts === 0) {
        recs.push({
            title: 'Take a timed Aptitude baseline test',
            description:
                'No completed aptitude tests yet. A short mock test will surface your strongest and weakest quantitative and logical topics.',
            module: 'Aptitude',
            priority: 'medium',
            targetRoute: '/aptitude',
            reason: 'Zero completed aptitude attempts.',
        });
    }

    if (modules.resume.totalAnalyses === 0) {
        recs.push({
            title: 'Analyze your resume for ATS readiness',
            description:
                'Upload your PDF or DOCX resume to uncover missing target-role skills and concrete bullet improvements.',
            module: 'Resume Analyzer',
            priority: 'medium',
            targetRoute: '/resume',
            reason: 'No resume analysis found.',
        });
    } else if (modules.resume.latestScore < 75) {
        recs.push({
            title: `Raise your resume score above 75`,
            description: `Your latest analysis (${modules.resume.latestFileName}) scored ${modules.resume.latestScore}/100. Review the flagged missing skills and checklist.`,
            module: 'Resume Analyzer',
            priority: 'medium',
            targetRoute: '/resume',
            reason: 'Based on your latest Resume Analyzer report.',
        });
    }

    if (modules.knowledgeHub.completed < Math.min(3, modules.knowledgeHub.totalTopics)) {
        recs.push({
            title: 'Build CS fundamentals in Knowledge Hub',
            description: `You have completed ${modules.knowledgeHub.completed} of ${modules.knowledgeHub.totalTopics} technical topics. Finish one core CS topic and its quiz this week.`,
            module: 'Knowledge Hub',
            priority: 'low',
            targetRoute: '/learn',
            reason: 'Based on your Knowledge Hub progress.',
        });
    }

    if (modules.placementTracker.totalApplications === 0) {
        recs.push({
            title: 'Start tracking target companies & applications',
            description:
                'Add companies you are preparing for or applying to so NexHire can align deadlines and interview prep with your schedule.',
            module: 'Placement Tracker',
            priority: 'low',
            targetRoute: '/applications',
            reason: 'No tracked applications yet.',
        });
    }

    return recs.slice(0, 6);
};

exports.generateRecommendations = async (user, analytics) => {
    const fallback = buildDeterministicRecommendations(analytics);

    const contextPayload = {
        readinessScore: analytics.readiness.overallScore,
        activeModules: analytics.readiness.activeModules,
        modules: {
            interviews: {
                completed: analytics.modules.interviews.completed,
                averageScore: analytics.modules.interviews.averageScore,
            },
            coding: {
                solved: analytics.modules.coding.solved,
                totalProblems: analytics.modules.coding.totalProblems,
                accuracyPercent: analytics.modules.coding.accuracyPercent,
            },
            aptitude: {
                completedAttempts: analytics.modules.aptitude.completedAttempts,
                averageAccuracy: analytics.modules.aptitude.averageAccuracy,
                weakTopics: analytics.modules.aptitude.weakTopics,
            },
            knowledgeHub: {
                completed: analytics.modules.knowledgeHub.completed,
                totalTopics: analytics.modules.knowledgeHub.totalTopics,
            },
            resume: {
                totalAnalyses: analytics.modules.resume.totalAnalyses,
                latestScore: analytics.modules.resume.latestScore,
                missingSkills: analytics.modules.resume.missingSkills,
            },
            companyPrep: {
                savedCompanies: analytics.modules.companyPrep.savedCompanies,
                practicedQuestions: analytics.modules.companyPrep.practicedQuestions,
            },
            placementTracker: {
                totalApplications: analytics.modules.placementTracker.totalApplications,
                activeApplications: analytics.modules.placementTracker.activeApplications,
                upcomingInterviews: analytics.upcoming.interviews.slice(0, 3),
                upcomingDeadlines: analytics.upcoming.deadlines.slice(0, 3),
            },
        },
        strengths: analytics.strengths.map((s) => `${s.topic} (${s.source}: ${s.metric})`),
        weaknesses: analytics.weaknesses.map((w) => `${w.topic} (${w.source}: ${w.metric})`),
    };

    const systemPrompt = `You are NexHire's placement preparation coach.
Given ONLY the student's actual aggregated progress JSON inside <student_analytics> tags, produce 4 to 6 concise, practical, personalized recommendations.
Do NOT invent statistics, scores, or claims not present in the JSON.
Never guarantee placement.

Return ONLY valid JSON matching this schema:
{
  "summary": "1-2 sentence honest summary of current preparation state",
  "recommendations": [
    {
      "title": "short action title",
      "description": "specific 1-2 sentence recommendation referencing real data",
      "module": "Interview Studio | Coding Arena | Aptitude | Knowledge Hub | Resume Analyzer | Company Prep | Placement Tracker",
      "priority": "high | medium | low",
      "reason": "exact data point triggering this recommendation"
    }
  ]
}`;

    try {
        const aiResult = await generateWithSystemPrompt(
            user,
            systemPrompt,
            `<student_analytics>\n${JSON.stringify(contextPayload)}\n</student_analytics>`
        );
        const parsed = extractJson(aiResult.text);
        if (parsed && Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0) {
            const sanitized = parsed.recommendations
                .slice(0, 6)
                .map((r) => {
                    const mod = ALLOWED_MODULES.includes(r.module) ? r.module : 'Knowledge Hub';
                    const prio = ['high', 'medium', 'low'].includes(r.priority) ? r.priority : 'medium';
                    return {
                        title: String(r.title || '').trim().slice(0, 120),
                        description: String(r.description || '').trim().slice(0, 320),
                        module: mod,
                        priority: prio,
                        targetRoute: MODULE_ROUTES[mod] || '/progress',
                        reason: String(r.reason || 'Based on your NexHire activity').trim().slice(0, 160),
                    };
                })
                .filter((r) => r.title && r.description);

            if (sanitized.length > 0) {
                return {
                    source: 'ai',
                    providerUsed: aiResult.provider,
                    summary: String(parsed.summary || '').trim().slice(0, 400),
                    recommendations: sanitized,
                    generatedAt: new Date(),
                };
            }
        }
    } catch {
        // Fall through honestly to deterministic analytics fallback
    }

    return {
        source: 'analytics_fallback',
        providerUsed: '',
        summary: analytics.readiness.insufficientData
            ? 'Complete your first activity in any NexHire module to unlock deeper personalized insights. Recommendations below are starter steps based on your empty account state.'
            : `AI recommendations are temporarily unavailable (no configured or reachable provider). Showing deterministic recommendations derived from your actual ${analytics.readiness.activeModules} active module(s).`,
        recommendations: fallback,
        generatedAt: new Date(),
    };
};

const buildDeterministicWeeklyPlan = (analytics) => {
    const tasks = [];
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const { modules, weaknesses, upcoming } = analytics;

    if (upcoming.interviews.length > 0) {
        const next = upcoming.interviews[0];
        tasks.push({
            title: `Mock prep for ${next.companyName} (${next.roundType})`,
            description: `Practice role-relevant questions ahead of your scheduled round.`,
            module: 'Interview Studio',
            topic: next.companyName,
            priority: 'high',
            targetRoute: '/interview',
            estimatedMinutes: 45,
            dayLabel: days[0],
        });
    }

    if (upcoming.deadlines.length > 0) {
        const dl = upcoming.deadlines[0];
        tasks.push({
            title: `Submit ${dl.companyName} application (${dl.role})`,
            description: `Deadline on ${new Date(dl.deadline).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
            })}. Review resume fit and apply.`,
            module: 'Placement Tracker',
            topic: dl.companyName,
            priority: 'high',
            targetRoute: '/applications',
            estimatedMinutes: 30,
            dayLabel: days[0],
        });
    }

    weaknesses.slice(0, 2).forEach((w, idx) => {
        tasks.push({
            title: `Strengthen weak area: ${w.topic}`,
            description: `${w.source} flagged ${w.metric}. Revise core concepts and practice.`,
            module: ALLOWED_MODULES.includes(w.source) ? w.source : 'Knowledge Hub',
            topic: w.topic,
            priority: 'high',
            targetRoute: w.targetRoute || MODULE_ROUTES[w.source] || '/learn',
            estimatedMinutes: 40,
            dayLabel: days[idx + 1] || 'Wednesday',
        });
    });

    tasks.push({
        title:
            modules.interviews.completed === 0
                ? 'Run baseline AI mock interview'
                : 'Complete one adaptive mock interview',
        description: 'Pick a target role and difficulty, then review question-by-question feedback.',
        module: 'Interview Studio',
        topic: 'Mock Interview',
        priority: modules.interviews.completed === 0 ? 'high' : 'medium',
        targetRoute: '/topics',
        estimatedMinutes: 30,
        dayLabel: 'Tuesday',
    });

    tasks.push({
        title:
            modules.coding.solved < modules.coding.totalProblems
                ? 'Solve 2 coding problems in Coding Arena'
                : 'Re-solve a timed Medium/Hard coding problem',
        description: `Currently ${modules.coding.solved}/${modules.coding.totalProblems} solved (${modules.coding.accuracyPercent}% accuracy).`,
        module: 'Coding Arena',
        topic: 'DSA',
        priority: 'medium',
        targetRoute: '/coding',
        estimatedMinutes: 60,
        dayLabel: 'Thursday',
    });

    tasks.push({
        title: 'Complete 1 timed Aptitude mock test',
        description:
            modules.aptitude.completedAttempts === 0
                ? 'Establish your quantitative, logical, and verbal baseline.'
                : `Current average accuracy is ${modules.aptitude.averageAccuracy}%. Aim to improve speed and accuracy.`,
        module: 'Aptitude',
        topic: 'Mock Test',
        priority: 'medium',
        targetRoute: '/aptitude',
        estimatedMinutes: 30,
        dayLabel: 'Friday',
    });

    tasks.push({
        title: 'Study 1 topic & quiz in Knowledge Hub',
        description: `Progress: ${modules.knowledgeHub.completed}/${modules.knowledgeHub.totalTopics} topics completed.`,
        module: 'Knowledge Hub',
        topic: 'Core CS',
        priority: 'low',
        targetRoute: '/learn',
        estimatedMinutes: 35,
        dayLabel: 'Saturday',
    });

    tasks.push({
        title:
            modules.resume.totalAnalyses === 0
                ? 'Upload & analyze your resume'
                : 'Apply top resume checklist improvements',
        description:
            modules.resume.totalAnalyses === 0
                ? 'Get ATS compatibility and skill gap feedback.'
                : `Latest score: ${modules.resume.latestScore}/100. Review flagged gaps.`,
        module: 'Resume Analyzer',
        topic: 'Resume',
        priority: modules.resume.totalAnalyses === 0 ? 'medium' : 'low',
        targetRoute: '/resume',
        estimatedMinutes: 25,
        dayLabel: 'Sunday',
    });

    return {
        focusSummary: analytics.readiness.insufficientData
            ? 'Starter weekly plan to establish your baseline across NexHire modules.'
            : `Focused weekly plan targeting your ${weaknesses.length} flagged weak area(s), ${upcoming.interviews.length} upcoming interview(s), and consistent practice across active modules.`,
        tasks: tasks.slice(0, 7),
    };
};

exports.generateAndSaveWeeklyPlan = async (user, analytics) => {
    const weekStart = getMondayUtc();
    const fallbackPlan = buildDeterministicWeeklyPlan(analytics);

    let planData = fallbackPlan;
    let source = 'analytics_fallback';
    let providerUsed = '';

    const systemPrompt = `You are NexHire's weekly placement study planner.
Using ONLY the student analytics inside <student_analytics>, generate a realistic 5-to-7 task weekly preparation plan.
Return ONLY valid JSON:
{
  "focusSummary": "1-2 sentence focus summary",
  "tasks": [
    {
      "title": "concise task title",
      "description": "specific action step",
      "module": "Interview Studio | Coding Arena | Aptitude | Knowledge Hub | Resume Analyzer | Company Prep | Placement Tracker",
      "topic": "topic name",
      "priority": "high | medium | low",
      "estimatedMinutes": 30,
      "dayLabel": "Monday"
    }
  ]
}`;

    try {
        const aiRes = await generateWithSystemPrompt(
            user,
            systemPrompt,
            `<student_analytics>\n${JSON.stringify({
                readinessScore: analytics.readiness.overallScore,
                weaknesses: analytics.weaknesses.slice(0, 5),
                upcomingInterviews: analytics.upcoming.interviews.slice(0, 4),
                upcomingDeadlines: analytics.upcoming.deadlines.slice(0, 4),
                modules: {
                    interviewsCompleted: analytics.modules.interviews.completed,
                    codingSolved: `${analytics.modules.coding.solved}/${analytics.modules.coding.totalProblems}`,
                    aptitudeAvgAccuracy: analytics.modules.aptitude.averageAccuracy,
                    knowledgeCompleted: `${analytics.modules.knowledgeHub.completed}/${analytics.modules.knowledgeHub.totalTopics}`,
                    resumeScore: analytics.modules.resume.latestScore,
                },
            })}\n</student_analytics>`
        );
        const parsed = extractJson(aiRes.text);
        if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length >= 3) {
            const sanitizedTasks = parsed.tasks.slice(0, 8).map((t) => {
                const mod = ALLOWED_MODULES.includes(t.module) ? t.module : 'Knowledge Hub';
                return {
                    title: String(t.title || '').trim().slice(0, 160),
                    description: String(t.description || '').trim().slice(0, 320),
                    module: mod,
                    topic: String(t.topic || '').trim().slice(0, 80),
                    priority: ['high', 'medium', 'low'].includes(t.priority) ? t.priority : 'medium',
                    targetRoute: MODULE_ROUTES[mod] || '/dashboard',
                    estimatedMinutes: Math.min(240, Math.max(10, Number(t.estimatedMinutes) || 30)),
                    dayLabel: String(t.dayLabel || 'Any day').trim().slice(0, 20),
                    completed: false,
                    completedAt: null,
                    note: '',
                };
            }).filter((t) => t.title);

            if (sanitizedTasks.length >= 3) {
                planData = {
                    focusSummary: String(parsed.focusSummary || fallbackPlan.focusSummary).slice(0, 500),
                    tasks: sanitizedTasks,
                };
                source = 'ai';
                providerUsed = aiRes.provider;
            }
        }
    } catch {
        // Use deterministic fallback honestly
    }

    const updated = await WeeklyPlan.findOneAndUpdate(
        { userId: user._id, weekStart },
        {
            $set: {
                focusSummary: planData.focusSummary,
                source,
                providerUsed,
                tasks: planData.tasks.map((t) => ({
                    ...t,
                    completed: Boolean(t.completed),
                    completedAt: t.completed ? t.completedAt || new Date() : null,
                    note: t.note || '',
                })),
                updatedAt: new Date(),
            },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return updated;
};

exports._helpers = {
    READINESS_WEIGHTS,
    READINESS_DISCLAIMER,
    computeReadiness,
    buildDeterministicRecommendations,
    buildDeterministicWeeklyPlan,
    getMondayUtc,
    buildStreak,
};
