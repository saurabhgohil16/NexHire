const mongoose = require('mongoose');

const answerEntrySchema = new mongoose.Schema(
    {
        questionId: { type: mongoose.Schema.Types.ObjectId, ref: 'AptitudeQuestion', required: true },
        selectedIndex: { type: Number, min: 0, max: 3, default: null },
        markedForReview: { type: Boolean, default: false },
    },
    { _id: false }
);

const categoryBreakdownSchema = new mongoose.Schema(
    {
        category: String,
        total: Number,
        correct: Number,
        accuracy: Number,
    },
    { _id: false }
);

const aptitudeAttemptSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mode: { type: String, enum: ['topic', 'mock', 'company'], required: true },
    title: { type: String, required: true },
    category: { type: String, default: '' },
    topic: { type: String, default: '' },
    companyTag: { type: String, default: '' },
    questionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'AptitudeQuestion', required: true }],
    answers: [answerEntrySchema],
    durationMinutes: { type: Number, required: true, min: 1, max: 120 },
    startedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null },
    status: { type: String, enum: ['in_progress', 'completed', 'expired'], default: 'in_progress', index: true },
    score: { type: Number, default: 0 },
    totalQuestions: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    incorrectCount: { type: Number, default: 0 },
    unansweredCount: { type: Number, default: 0 },
    accuracyPercent: { type: Number, default: 0 },
    timeTakenSeconds: { type: Number, default: 0 },
    categoryBreakdown: [categoryBreakdownSchema],
    weakTopics: [{ type: String }],
});

aptitudeAttemptSchema.index({ userId: 1, startedAt: -1 });

module.exports = mongoose.model('AptitudeAttempt', aptitudeAttemptSchema);
