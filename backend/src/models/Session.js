const mongoose = require('mongoose');

const questionItemSchema = new mongoose.Schema(
    {
        questionText: String,
        userAnswer: String,
        score: Number,
        aiFeedback: String,
        strengths: [{ type: String }],
        missingPoints: [{ type: String }],
        improvement: String,
        modelAnswer: String,
        timestamp: { type: Date, default: Date.now },
    },
    { _id: false }
);

const sessionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    topic: { type: String, required: true },
    subject: { type: String, enum: ['DSA', 'OS', 'DBMS', 'CN', 'OOP', 'HR'], required: true },

    // Phase 04 interview configuration (all optional for backward compatibility)
    role: { type: String, default: 'Software Engineer' },
    interviewType: {
        type: String,
        enum: ['technical', 'hr', 'behavioral', 'mixed'],
        default: 'technical',
    },
    difficulty: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced'],
        default: 'beginner',
    },
    questionCountTarget: { type: Number, default: 8, min: 1, max: 20 },
    topics: [{ type: String }],
    topicDistribution: {
        type: String,
        enum: ['balanced', 'weighted', 'sequential'],
        default: 'balanced',
    },
    jobDescription: { type: String, default: '' },
    customInstructions: { type: String, default: '' },
    providerUsed: {
        type: String,
        enum: ['gemini', 'openai', 'anthropic', 'groq', 'mistral', 'deepseek', 'openrouter', 'together', ''],
        default: '',
    },

    questionsAsked: [questionItemSchema],
    currentQuestion: { type: String, default: '' },
    overallScore: { type: Number, default: 0 },
    improvementAreas: [{ type: String }],
    evaluation: { type: mongoose.Schema.Types.Mixed, default: null },
    durationSeconds: { type: Number, default: 0 },
    completedAt: { type: Date, default: null },

    status: { type: String, enum: ['in-progress', 'completed', 'abandoned'], default: 'in-progress' },
    createdAt: { type: Date, default: Date.now },
});

sessionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Session', sessionSchema);
