const mongoose = require('mongoose');

const userProblemProgressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    problemSlug: { type: String, required: true },
    status: { type: String, enum: ['attempted', 'solved'], default: 'attempted' },
    attempts: { type: Number, default: 1 },
    bestTimeMs: { type: Number, default: null },
    lastLanguage: { type: String, enum: ['python', 'cpp', 'java'], default: 'python' },
    lastSubmittedAt: { type: Date, default: Date.now },
    solvedAt: { type: Date, default: null },
});

userProblemProgressSchema.index({ userId: 1, problemId: 1 }, { unique: true });
userProblemProgressSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('UserProblemProgress', userProblemProgressSchema);

