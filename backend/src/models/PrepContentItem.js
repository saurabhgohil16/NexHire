const mongoose = require('mongoose');

const referenceLinkSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
        domain: { type: String, default: '', trim: true },
        resourceType: {
            type: String,
            enum: ['article', 'video', 'social', 'newsletter'],
            default: 'article',
        },
    },
    { _id: false }
);

const sourceOriginSchema = new mongoose.Schema(
    {
        repository: { type: String, required: true },
        filePath: { type: String, required: true },
        lineNumber: { type: Number, default: null },
        originalTitle: { type: String, default: '' },
    },
    { _id: false }
);

const prepContentItemSchema = new mongoose.Schema({
    contentId: { type: String, required: true, unique: true, trim: true, index: true },
    hubSection: {
        type: String,
        enum: ['ai_ml', 'cs_roadmap', 'placement_dsa'],
        required: true,
        index: true,
    },
    contentType: {
        type: String,
        enum: [
            'interview_question',
            'coding_problem',
            'roadmap_item',
            'markdown_guide',
            'pdf_resource',
            'external_reference',
        ],
        required: true,
        index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    bodyMarkdown: { type: String, default: null },
    answer: { type: String, default: null },
    answerAvailability: {
        type: String,
        enum: ['written', 'external_links_only', 'question_only'],
        required: true,
        index: true,
    },
    category: { type: String, required: true, trim: true, index: true },
    categorySlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    subcategory: { type: String, default: '', trim: true },
    difficulty: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', null],
        default: 'intermediate',
        index: true,
    },
    difficultyOrigin: {
        type: String,
        enum: ['source', 'nexhire_inferred', null],
        default: 'nexhire_inferred',
    },
    tags: [{ type: String, trim: true }],
    referenceLinks: [referenceLinkSchema],
    sources: [sourceOriginSchema],
    license: {
        name: { type: String, required: true },
        redistributionAllowed: { type: Boolean, default: false },
        notes: { type: String, default: '' },
    },
    attribution: {
        author: { type: String, default: '' },
        organization: { type: String, default: '' },
        sourceUrl: { type: String, default: '' },
    },
    importStatus: {
        type: String,
        enum: ['imported', 'reference_only', 'pending_license_review'],
        default: 'reference_only',
        index: true,
    },
    supplementaryExplanation: {
        content: { type: String, default: null },
        origin: { type: String, enum: ['nexhire_generated', null], default: null },
        generatedAt: { type: Date, default: null },
    },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
});

prepContentItemSchema.index({ hubSection: 1, categorySlug: 1, order: 1 });
prepContentItemSchema.index({ hubSection: 1, contentType: 1, difficulty: 1 });
prepContentItemSchema.index({ title: 'text', description: 'text', category: 'text', tags: 'text' });

module.exports = mongoose.model('PrepContentItem', prepContentItemSchema);
