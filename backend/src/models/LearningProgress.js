const mongoose = require('mongoose');

const learningProgressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'KnowledgeTopic', required: true },
    topicSlug: { type: String, required: true },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
    bookmarked: { type: Boolean, default: false },
    bestQuizScore: { type: Number, default: null },
    quizAttempts: { type: Number, default: 0 },
    lastViewedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
});

learningProgressSchema.index({ userId: 1, topicId: 1 }, { unique: true });
learningProgressSchema.index({ userId: 1, bookmarked: 1 });
learningProgressSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('LearningProgress', learningProgressSchema);
