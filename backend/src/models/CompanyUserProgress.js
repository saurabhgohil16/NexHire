const mongoose = require('mongoose');

const companyUserProgressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    companySlug: { type: String, required: true, lowercase: true },
    saved: { type: Boolean, default: false },
    practicedQuestionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CompanyQuestion' }],
    bookmarkedQuestionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CompanyQuestion' }],
    completedRoadmapSteps: [{ type: Number }],
    updatedAt: { type: Date, default: Date.now },
});

companyUserProgressSchema.index({ userId: 1, companyId: 1 }, { unique: true });
companyUserProgressSchema.index({ userId: 1, saved: 1 });

module.exports = mongoose.model('CompanyUserProgress', companyUserProgressSchema);
