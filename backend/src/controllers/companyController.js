const mongoose = require('mongoose');
const Company = require('../models/Company');
const CompanyQuestion = require('../models/CompanyQuestion');
const CompanyUserProgress = require('../models/CompanyUserProgress');
const { ensureSeedCompanies } = require('../data/seedCompanies');

const toSlug = (str) =>
    String(str || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

// @desc    Student Company Hub dashboard stats
// @route   GET /api/companies/dashboard
exports.getDashboard = async (req, res) => {
    try {
        await ensureSeedCompanies();
        const userId = req.user._id;

        const [totalCompanies, totalQuestions, userProgressDocs] = await Promise.all([
            Company.countDocuments({ isPublished: true }),
            CompanyQuestion.countDocuments({ isPublished: true }),
            CompanyUserProgress.find({ userId }),
        ]);

        const savedCompanies = userProgressDocs.filter((p) => p.saved).length;
        const practicedQuestions = userProgressDocs.reduce(
            (sum, p) => sum + (p.practicedQuestionIds?.length || 0),
            0
        );
        const completedRoadmapSteps = userProgressDocs.reduce(
            (sum, p) => sum + (p.completedRoadmapSteps?.length || 0),
            0
        );

        return res.json({
            totalCompanies,
            totalQuestions,
            savedCompanies,
            practicedQuestions,
            completedRoadmapSteps,
        });
    } catch (error) {
        console.error('[CompanyController] getDashboard error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load company dashboard' });
    }
};

// @desc    Searchable, filterable, paginated company directory
// @route   GET /api/companies
exports.getCompanies = async (req, res) => {
    try {
        await ensureSeedCompanies();
        const { search, category, difficulty, saved, page = 1, limit = 24 } = req.query;

        const filter = { isPublished: true };
        if (category && category !== 'ALL') filter.category = category;
        if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty)) {
            filter.difficulty = difficulty;
        }
        if (search && String(search).trim()) {
            const safeRegex = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.$or = [
                { name: { $regex: safeRegex, $options: 'i' } },
                { industry: { $regex: safeRegex, $options: 'i' } },
                { skills: { $regex: safeRegex, $options: 'i' } },
                { roles: { $regex: safeRegex, $options: 'i' } },
            ];
        }

        const [companies, progressDocs, questionCounts] = await Promise.all([
            Company.find(filter).sort({ name: 1 }),
            CompanyUserProgress.find({ userId: req.user._id }),
            CompanyQuestion.aggregate([
                { $match: { isPublished: true } },
                { $group: { _id: '$companySlug', count: { $sum: 1 } } },
            ]),
        ]);

        const progMap = new Map(progressDocs.map((p) => [String(p.companyId), p]));
        const qCountMap = new Map(questionCounts.map((q) => [q._id, q.count]));

        let enriched = companies.map((c) => {
            const prog = progMap.get(String(c._id));
            return {
                id: c._id,
                slug: c.slug,
                name: c.name,
                shortCode: c.shortCode || c.name.slice(0, 2).toUpperCase(),
                accentColor: c.accentColor,
                industry: c.industry,
                category: c.category,
                difficulty: c.difficulty,
                roles: c.roles,
                skills: c.skills,
                questionCount: qCountMap.get(c.slug) || 0,
                saved: Boolean(prog?.saved),
                practicedCount: prog?.practicedQuestionIds?.length || 0,
                completedSteps: prog?.completedRoadmapSteps?.length || 0,
                totalSteps: c.roadmap?.length || 0,
            };
        });

        if (saved === 'true') {
            enriched = enriched.filter((c) => c.saved);
        }

        const total = enriched.length;
        const safeLimit = Math.min(50, Math.max(1, Number(limit) || 24));
        const safePage = Math.max(1, Number(page) || 1);
        const start = (safePage - 1) * safeLimit;

        return res.json({
            companies: enriched.slice(start, start + safeLimit),
            total,
            page: safePage,
            limit: safeLimit,
        });
    } catch (error) {
        console.error('[CompanyController] getCompanies error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load companies' });
    }
};

// @desc    Company detail + user progress + question bank
// @route   GET /api/companies/:slug
exports.getCompanyBySlug = async (req, res) => {
    try {
        await ensureSeedCompanies();
        const slug = String(req.params.slug || '').trim().toLowerCase();
        const filter = { slug };
        if (req.user.role !== 'admin') filter.isPublished = true;

        const company = await Company.findOne(filter);
        if (!company) {
            return res.status(404).json({ success: false, message: 'Company not found' });
        }

        const [progress, questions] = await Promise.all([
            CompanyUserProgress.findOne({ userId: req.user._id, companyId: company._id }),
            CompanyQuestion.find({ companySlug: slug, isPublished: true }).sort({ category: 1, difficulty: 1 }),
        ]);

        const practicedSet = new Set((progress?.practicedQuestionIds || []).map(String));
        const bookmarkedSet = new Set((progress?.bookmarkedQuestionIds || []).map(String));

        return res.json({
            company,
            progress: {
                saved: Boolean(progress?.saved),
                completedRoadmapSteps: progress?.completedRoadmapSteps || [],
                practicedCount: practicedSet.size,
                bookmarkedCount: bookmarkedSet.size,
            },
            questions: questions.map((q) => ({
                id: q._id,
                category: q.category,
                difficulty: q.difficulty,
                prompt: q.prompt,
                explanation: q.explanation,
                sourceLabel: q.sourceLabel,
                practiced: practicedSet.has(String(q._id)),
                bookmarked: bookmarkedSet.has(String(q._id)),
            })),
        });
    } catch (error) {
        console.error('[CompanyController] getCompanyBySlug error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load company details' });
    }
};

// @desc    Toggle saved company
// @route   PATCH /api/companies/:slug/save
exports.toggleSaveCompany = async (req, res) => {
    try {
        const company = await Company.findOne({ slug: String(req.params.slug).toLowerCase(), isPublished: true });
        if (!company) return res.status(404).json({ success: false, message: 'Company not found' });

        const existing = await CompanyUserProgress.findOne({ userId: req.user._id, companyId: company._id });
        const nextSaved = !existing?.saved;
        await CompanyUserProgress.findOneAndUpdate(
            { userId: req.user._id, companyId: company._id },
            {
                $set: { saved: nextSaved, updatedAt: new Date() },
                $setOnInsert: { companySlug: company.slug },
            },
            { upsert: true }
        );
        return res.json({ saved: nextSaved });
    } catch (error) {
        console.error('[CompanyController] toggleSaveCompany error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update saved state' });
    }
};

// @desc    Toggle roadmap step completion
// @route   PATCH /api/companies/:slug/roadmap/:step
exports.toggleRoadmapStep = async (req, res) => {
    try {
        const stepNum = Number(req.params.step);
        if (!Number.isInteger(stepNum) || stepNum < 1) {
            return res.status(400).json({ success: false, message: 'Invalid roadmap step' });
        }

        const company = await Company.findOne({ slug: String(req.params.slug).toLowerCase(), isPublished: true });
        if (!company) return res.status(404).json({ success: false, message: 'Company not found' });

        const existing = await CompanyUserProgress.findOne({ userId: req.user._id, companyId: company._id });
        const current = new Set(existing?.completedRoadmapSteps || []);
        if (current.has(stepNum)) current.delete(stepNum);
        else current.add(stepNum);

        const nextSteps = Array.from(current).sort((a, b) => a - b);
        await CompanyUserProgress.findOneAndUpdate(
            { userId: req.user._id, companyId: company._id },
            {
                $set: { completedRoadmapSteps: nextSteps, updatedAt: new Date() },
                $setOnInsert: { companySlug: company.slug },
            },
            { upsert: true }
        );
        return res.json({ completedRoadmapSteps: nextSteps });
    } catch (error) {
        console.error('[CompanyController] toggleRoadmapStep error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update roadmap step' });
    }
};

// @desc    Toggle practiced or bookmarked state on a company question
// @route   PATCH /api/companies/:slug/questions/:questionId/:action
exports.toggleQuestionFlag = async (req, res) => {
    try {
        const { slug, questionId, action } = req.params;
        if (!['practice', 'bookmark'].includes(action)) {
            return res.status(400).json({ success: false, message: 'Invalid action' });
        }
        if (!mongoose.Types.ObjectId.isValid(questionId)) {
            return res.status(400).json({ success: false, message: 'Invalid question ID' });
        }

        const [company, question] = await Promise.all([
            Company.findOne({ slug: String(slug).toLowerCase() }),
            CompanyQuestion.findById(questionId),
        ]);
        if (!company || !question || String(question.companyId) !== String(company._id)) {
            return res.status(404).json({ success: false, message: 'Company question not found' });
        }

        const field = action === 'practice' ? 'practicedQuestionIds' : 'bookmarkedQuestionIds';
        const existing = await CompanyUserProgress.findOne({ userId: req.user._id, companyId: company._id });
        const hasIt = existing?.[field]?.some((id) => String(id) === String(questionId));

        await CompanyUserProgress.findOneAndUpdate(
            { userId: req.user._id, companyId: company._id },
            {
                [hasIt ? '$pull' : '$addToSet']: { [field]: question._id },
                $set: { updatedAt: new Date() },
                $setOnInsert: { companySlug: company.slug },
            },
            { upsert: true }
        );

        return res.json({ [action === 'practice' ? 'practiced' : 'bookmarked']: !hasIt });
    } catch (error) {
        console.error('[CompanyController] toggleQuestionFlag error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update question status' });
    }
};

// ── ADMIN ENDPOINTS (requireAdmin enforced) ──────────────────────────────────

// @route   GET /api/companies/admin/all
exports.adminGetAll = async (req, res) => {
    try {
        await ensureSeedCompanies();
        const companies = await Company.find({}).sort({ name: 1 });
        return res.json({ companies });
    } catch (error) {
        console.error('[CompanyController] adminGetAll error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load companies' });
    }
};

// @route   POST /api/companies
exports.adminCreateCompany = async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const slug = toSlug(req.body.slug || name);
        if (!name || !slug) {
            return res.status(400).json({ success: false, message: 'Company name is required' });
        }

        const company = await Company.create({
            slug,
            name,
            shortCode: String(req.body.shortCode || name.slice(0, 2)).toUpperCase(),
            accentColor: req.body.accentColor || '#4F46E5',
            industry: req.body.industry || 'Information Technology',
            website: req.body.website || '',
            category: req.body.category || 'Service-based',
            difficulty: req.body.difficulty || 'medium',
            overview: String(req.body.overview || '').trim(),
            roles: Array.isArray(req.body.roles) ? req.body.roles : [],
            skills: Array.isArray(req.body.skills) ? req.body.skills : [],
            isPublished: req.body.isPublished !== false,
        });

        return res.status(201).json({ company });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Company with this slug already exists' });
        }
        console.error('[CompanyController] adminCreateCompany error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to create company' });
    }
};

// @route   PUT /api/companies/:id
exports.adminUpdateCompany = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid company ID' });
        }

        const allowed = ['name', 'industry', 'website', 'category', 'difficulty', 'overview', 'roles', 'skills', 'isPublished', 'accentColor'];
        const update = {};
        allowed.forEach((key) => {
            if (req.body[key] !== undefined) update[key] = req.body[key];
        });

        const company = await Company.findByIdAndUpdate(
            req.params.id,
            update,
            { returnDocument: 'after', runValidators: true }
        );
        if (!company) return res.status(404).json({ success: false, message: 'Company not found' });

        return res.json({ company });
    } catch (error) {
        console.error('[CompanyController] adminUpdateCompany error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update company' });
    }
};

// @route   POST /api/companies/:slug/questions
exports.adminAddQuestion = async (req, res) => {
    try {
        const company = await Company.findOne({ slug: String(req.params.slug).toLowerCase() });
        if (!company) return res.status(404).json({ success: false, message: 'Company not found' });

        const key = `${company.slug}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const question = await CompanyQuestion.create({
            key,
            companyId: company._id,
            companySlug: company.slug,
            category: req.body.category || 'Technical',
            difficulty: req.body.difficulty || 'medium',
            prompt: String(req.body.prompt || '').trim(),
            explanation: String(req.body.explanation || '').trim(),
            sourceLabel: req.body.sourceLabel || 'General Guidance',
        });

        return res.status(201).json({ question });
    } catch (error) {
        console.error('[CompanyController] adminAddQuestion error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to add question' });
    }
};

// @route   DELETE /api/companies/:slug/questions/:questionId
exports.adminDeleteQuestion = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.questionId)) {
            return res.status(400).json({ success: false, message: 'Invalid question ID' });
        }
        await CompanyQuestion.deleteOne({
            _id: req.params.questionId,
            companySlug: String(req.params.slug).toLowerCase(),
        });
        return res.json({ success: true });
    } catch (error) {
        console.error('[CompanyController] adminDeleteQuestion error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to delete question' });
    }
};
