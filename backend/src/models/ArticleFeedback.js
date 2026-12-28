const mongoose = require('mongoose');

const articleFeedbackSchema = new mongoose.Schema({
    articleId: { type: mongoose.Schema.Types.ObjectId, ref: 'HelpArticle', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    helpful: { type: Boolean, required: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});

articleFeedbackSchema.index({ articleId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('ArticleFeedback', articleFeedbackSchema);
