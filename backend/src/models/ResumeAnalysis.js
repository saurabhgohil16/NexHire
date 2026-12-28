const mongoose = require('mongoose');

const sectionFeedbackSchema = new mongoose.Schema(
    {
        name: String,
        status: { type: String, enum: ['strong', 'needs_improvement', 'missing'], default: 'needs_improvement' },
        feedback: String,
    },
    { _id: false }
);

const bulletImprovementSchema = new mongoose.Schema(
    {
        original: String,
        improved: String,
        reason: String,
        applied: { type: Boolean, default: false },
    },
    { _id: false }
);

const checklistItemSchema = new mongoose.Schema(
    {
        label: String,
        priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
        done: { type: Boolean, default: false },
    },
    { _id: false }
);

const resumeAnalysisSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, required: true, trim: true },
    fileType: { type: String, enum: ['pdf', 'docx', 'text'], required: true },
    fileSizeBytes: { type: Number, default: 0 },
    targetRole: { type: String, default: 'Software Engineer', trim: true },
    jobDescription: { type: String, default: '' },
    extractedText: { type: String, default: '' },
    providerUsed: { type: String, enum: ['gemini', 'openai', ''], default: '' },

    scores: {
        overall: { type: Number, min: 0, max: 100, default: 0 },
        atsCompatibility: { type: Number, min: 0, max: 100, default: 0 },
        skillsRelevance: { type: Number, min: 0, max: 100, default: 0 },
        projectPresentation: { type: Number, min: 0, max: 100, default: 0 },
        experienceAchievements: { type: Number, min: 0, max: 100, default: 0 },
        contentClarity: { type: Number, min: 0, max: 100, default: 0 },
    },
    scoreExplanations: {
        overall: { type: String, default: '' },
        atsCompatibility: { type: String, default: '' },
        skillsRelevance: { type: String, default: '' },
        projectPresentation: { type: String, default: '' },
        experienceAchievements: { type: String, default: '' },
        contentClarity: { type: String, default: '' },
    },

    sections: [sectionFeedbackSchema],
    matchingSkills: [{ type: String }],
    missingSkills: [{ type: String }],
    relevantHighlights: [{ type: String }],
    bulletImprovements: [bulletImprovementSchema],
    strongerActionVerbs: [{ type: String }],
    vagueStatements: [{ type: String }],
    improvedSummary: { type: String, default: '' },
    appliedSummary: { type: Boolean, default: false },
    suggestions: [{ type: String }],
    checklist: [checklistItemSchema],

    createdAt: { type: Date, default: Date.now, index: true },
});

resumeAnalysisSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ResumeAnalysis', resumeAnalysisSchema);
