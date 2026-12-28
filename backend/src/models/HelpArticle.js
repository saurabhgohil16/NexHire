const mongoose = require('mongoose');

const helpArticleSchema = new mongoose.Schema({
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    categorySlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    tags: [{ type: String, trim: true }],
    articleType: {
        type: String,
        enum: ['guide', 'faq', 'troubleshooting'],
        default: 'guide',
        index: true,
    },
    isPublished: { type: Boolean, default: true, index: true },
    isPopular: { type: Boolean, default: false },
    views: { type: Number, default: 0, min: 0 },
    helpfulCount: { type: Number, default: 0, min: 0 },
    notHelpfulCount: { type: Number, default: 0, min: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});

helpArticleSchema.index({ title: 'text', summary: 'text', content: 'text', tags: 'text' });
helpArticleSchema.index({ categorySlug: 1, isPublished: 1, isPopular: -1 });

module.exports = mongoose.model('HelpArticle', helpArticleSchema);
