const mongoose = require('mongoose');

const roundSchema = new mongoose.Schema(
    {
        name: { type: String, required: true },
        description: { type: String, default: '' },
        label: { type: String, default: 'General Guidance' },
    },
    { _id: false }
);

const roadmapStepSchema = new mongoose.Schema(
    {
        step: { type: Number, required: true },
        title: { type: String, required: true },
        tasks: [{ type: String }],
    },
    { _id: false }
);

const faqSchema = new mongoose.Schema(
    {
        question: { type: String, required: true },
        answer: { type: String, required: true },
    },
    { _id: false }
);

const companySchema = new mongoose.Schema({
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    shortCode: { type: String, trim: true, default: '' },
    accentColor: { type: String, default: '#4F46E5' },
    industry: { type: String, default: 'Information Technology' },
    website: { type: String, default: '' },
    category: {
        type: String,
        enum: ['Product-based', 'Service-based', 'Startup', 'MNC'],
        required: true,
        index: true,
    },
    overview: { type: String, required: true },
    roles: [{ type: String }],
    skills: [{ type: String }],
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium', index: true },
    rounds: [roundSchema],
    prepTracks: {
        technical: [{ type: String }],
        hr: [{ type: String }],
        aptitude: [{ type: String }],
    },
    roadmap: [roadmapStepSchema],
    faqs: [faqSchema],
    dataNotice: {
        type: String,
        default: 'General preparation guidance based on typical placement patterns. Always verify current eligibility and hiring rounds on the company’s official careers page.',
    },
    isPublished: { type: Boolean, default: true, index: true },
    createdAt: { type: Date, default: Date.now },
});

companySchema.index({ name: 'text', overview: 'text', skills: 'text' });

module.exports = mongoose.model('Company', companySchema);
