const mongoose = require('mongoose');
const ResumeAnalysis = require('../models/ResumeAnalysis');
const User = require('../models/User');
const { extractResumeText, normalizeText } = require('../services/ResumeParserService');
const { analyzeResumeWithAI } = require('../services/ResumeAnalysisService');

const loadAuthorizedAnalysis = async (id, userId) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return { status: 400, message: 'Invalid analysis ID' };
    }
    const record = await ResumeAnalysis.findById(id);
    if (!record) {
        return { status: 404, message: 'Resume analysis not found' };
    }
    if (String(record.userId) !== String(userId)) {
        return { status: 403, message: 'Not authorized to access this resume analysis' };
    }
    return { record };
};

// @desc    Upload PDF/DOCX (or pasted text) and run AI resume analysis
// @route   POST /api/resume/analyze
exports.analyzeResume = async (req, res) => {
    try {
        const targetRole = String(req.body.targetRole || 'Software Engineer').trim().slice(0, 100);
        const jobDescription = String(req.body.jobDescription || '').trim().slice(0, 4000);

        let fileMeta;
        if (req.file) {
            fileMeta = await extractResumeText(req.file);
        } else if (req.body.resumeText && String(req.body.resumeText).trim().length >= 40) {
            const text = normalizeText(req.body.resumeText).slice(0, 15000);
            fileMeta = {
                fileType: 'text',
                fileName: String(req.body.fileName || 'Pasted Resume').trim().slice(0, 80),
                fileSizeBytes: Buffer.byteLength(text, 'utf8'),
                extractedText: text,
            };
        } else {
            return res.status(400).json({
                success: false,
                message: 'Please upload a PDF/DOCX file or paste at least 40 characters of resume text.',
            });
        }

        // Load full user server-side so BYOK encrypted keys work in AIService without exposing them
        const fullUser = await User.findById(req.user._id);

        const { analysis, providerUsed } = await analyzeResumeWithAI({
            user: fullUser || req.user,
            resumeText: fileMeta.extractedText,
            targetRole,
            jobDescription,
        });

        const record = await ResumeAnalysis.create({
            userId: req.user._id,
            fileName: fileMeta.fileName,
            fileType: fileMeta.fileType,
            fileSizeBytes: fileMeta.fileSizeBytes,
            targetRole,
            jobDescription,
            extractedText: fileMeta.extractedText,
            providerUsed,
            ...analysis,
        });

        return res.status(201).json({
            success: true,
            analysis: record,
        });
    } catch (error) {
        const status = error.statusCode || 500;
        if (status >= 500) {
            console.error('[ResumeController] analyzeResume error:', error.message);
        }
        return res.status(status).json({
            success: false,
            message:
                status < 500 || status === 502 || status === 503
                    ? error.message
                    : 'Failed to analyze resume. Please try again.',
        });
    }
};

// @desc    List owner's previous resume analyses (omits bulky extractedText)
// @route   GET /api/resume/history
exports.getHistory = async (req, res) => {
    try {
        const analyses = await ResumeAnalysis.find({ userId: req.user._id })
            .select('fileName fileType fileSizeBytes targetRole scores matchingSkills missingSkills appliedSummary createdAt')
            .sort({ createdAt: -1 })
            .limit(50);

        return res.json({ analyses });
    } catch (error) {
        console.error('[ResumeController] getHistory error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load resume history' });
    }
};

// @desc    Get single resume analysis (owner-only)
// @route   GET /api/resume/:id
exports.getAnalysisById = async (req, res) => {
    try {
        const auth = await loadAuthorizedAnalysis(req.params.id, req.user._id);
        if (!auth.record) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }
        return res.json({ analysis: auth.record });
    } catch (error) {
        console.error('[ResumeController] getAnalysisById error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load resume analysis' });
    }
};

// @desc    Toggle checklist item or mark improved summary/bullets applied
// @route   PATCH /api/resume/:id/apply
exports.updateAnalysisState = async (req, res) => {
    try {
        const auth = await loadAuthorizedAnalysis(req.params.id, req.user._id);
        if (!auth.record) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        const record = auth.record;
        if (typeof req.body.appliedSummary === 'boolean') {
            record.appliedSummary = req.body.appliedSummary;
        }
        if (typeof req.body.bulletIndex === 'number' && record.bulletImprovements[req.body.bulletIndex]) {
            record.bulletImprovements[req.body.bulletIndex].applied = Boolean(req.body.applied);
        }
        if (typeof req.body.checklistIndex === 'number' && record.checklist[req.body.checklistIndex]) {
            record.checklist[req.body.checklistIndex].done = Boolean(req.body.done);
        }

        await record.save();
        return res.json({ success: true, analysis: record });
    } catch (error) {
        console.error('[ResumeController] updateAnalysisState error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update analysis state' });
    }
};

// @desc    Delete an individual resume analysis (owner-only)
// @route   DELETE /api/resume/:id
exports.deleteAnalysis = async (req, res) => {
    try {
        const auth = await loadAuthorizedAnalysis(req.params.id, req.user._id);
        if (!auth.record) {
            return res.status(auth.status).json({ success: false, message: auth.message });
        }

        await ResumeAnalysis.deleteOne({ _id: auth.record._id, userId: req.user._id });
        return res.json({ success: true, message: 'Resume analysis deleted' });
    } catch (error) {
        console.error('[ResumeController] deleteAnalysis error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to delete resume analysis' });
    }
};
