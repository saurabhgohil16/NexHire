const mongoose = require('mongoose');

const aiInterviewUserProgressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    questionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AIInterviewQuestion',
        required: true,
    },
    questionKey: { type: String, required: true, trim: true },
    bookmarked: { type: Boolean, default: false },
    status: {
        type: String,
        enum: ['unseen', 'practiced', 'confident'],
        default: 'unseen',
    },
    notes: { type: String, default: '', maxlength: 4000 },
    practiceCount: { type: Number, default: 0, min: 0 },
    lastPracticedAt: { type: Date, default: null },
    updatedAt: { type: Date, default: Date.now },
});

aiInterviewUserProgressSchema.index({ userId: 1, questionId: 1 }, { unique: true });
aiInterviewUserProgressSchema.index({ userId: 1, questionKey: 1 }, { unique: true });
aiInterviewUserProgressSchema.index({ userId: 1, bookmarked: 1 });
aiInterviewUserProgressSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('AIInterviewUserProgress', aiInterviewUserProgressSchema);
