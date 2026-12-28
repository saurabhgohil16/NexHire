const mongoose = require('mongoose');

const prepUserProgressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'PrepContentItem', required: true },
    contentId: { type: String, required: true, trim: true },
    hubSection: {
        type: String,
        enum: ['ai_ml', 'cs_roadmap', 'placement_dsa'],
        required: true,
    },
    bookmarked: { type: Boolean, default: false },
    status: {
        type: String,
        enum: ['unseen', 'practiced', 'completed', 'confident'],
        default: 'unseen',
    },
    notes: { type: String, default: '', maxlength: 4000 },
    practiceCount: { type: Number, default: 0, min: 0 },
    lastVisitedAt: { type: Date, default: null },
    updatedAt: { type: Date, default: Date.now },
});

prepUserProgressSchema.index({ userId: 1, itemId: 1 }, { unique: true });
prepUserProgressSchema.index({ userId: 1, contentId: 1 }, { unique: true });
prepUserProgressSchema.index({ userId: 1, hubSection: 1, status: 1 });
prepUserProgressSchema.index({ userId: 1, bookmarked: 1 });

module.exports = mongoose.model('PrepUserProgress', prepUserProgressSchema);
