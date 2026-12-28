const mongoose = require('mongoose');

const referenceLinkSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
        domain: { type: String, required: true, trim: true },
        resourceType: {
            type: String,
            enum: ['article', 'video', 'social', 'newsletter'],
            default: 'article',
        },
    },
    { _id: false }
);

const aiInterviewQuestionSchema = new mongoose.Schema({
    questionId: { type: String, required: true, unique: true, trim: true, index: true },
    question: { type: String, required: true, trim: true },
    answer: { type: String, default: null },
    answerAvailability: {
        type: String,
        enum: ['written', 'external_links_only', 'question_only'],
        required: true,
        index: true,
    },
    category: { type: String, required: true, trim: true, index: true },
    categorySlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    subcategory: {
        type: String,
        enum: [
            'Concept',
            'Architecture',
            'Scenario',
            'Comparison',
            'Coding',
            'Math & Estimation',
            'Behavioral',
        ],
        default: 'Concept',
        index: true,
    },
    difficulty: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced'],
        default: 'intermediate',
        index: true,
    },
    difficultySource: {
        type: String,
        enum: ['source', 'nexhire_inferred'],
        default: 'nexhire_inferred',
    },
    referenceLinks: [referenceLinkSchema],
    sourceRepository: {
        name: { type: String, required: true },
        url: { type: String, required: true },
        file: { type: String, default: 'README.md' },
        lineNumber: { type: Number, default: null },
        license: { type: String, default: 'Apache-2.0' },
    },
    attribution: {
        author: { type: String, default: 'Amit Shekhar' },
        organization: { type: String, default: 'Outcome School' },
        organizationUrl: { type: String, default: 'https://outcomeschool.com' },
        copyright: { type: String, default: 'Copyright (C) 2026 Outcome School' },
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

aiInterviewQuestionSchema.index({ categorySlug: 1, order: 1 });
aiInterviewQuestionSchema.index({
    categorySlug: 1,
    difficulty: 1,
    answerAvailability: 1,
    subcategory: 1,
});
aiInterviewQuestionSchema.index({
    question: 'text',
    category: 'text',
    subcategory: 'text',
});

module.exports = mongoose.model('AIInterviewQuestion', aiInterviewQuestionSchema);
