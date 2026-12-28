const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema(
    {
        heading: { type: String, required: true },
        body: { type: String, required: true },
        codeExample: { type: String, default: '' },
        language: { type: String, default: 'javascript' },
    },
    { _id: false }
);

const qaSchema = new mongoose.Schema(
    {
        question: { type: String, required: true },
        answer: { type: String, required: true },
        frequent: { type: Boolean, default: false },
    },
    { _id: false }
);

const quizItemSchema = new mongoose.Schema(
    {
        prompt: { type: String, required: true },
        options: {
            type: [String],
            validate: [(arr) => Array.isArray(arr) && arr.length === 4, 'Exactly 4 options required'],
            required: true,
        },
        correctIndex: { type: Number, min: 0, max: 3, required: true },
        explanation: { type: String, required: true },
    },
    { _id: false }
);

const knowledgeTopicSchema = new mongoose.Schema({
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: {
        type: String,
        enum: [
            'Programming Languages',
            'Core Computer Science',
            'Web Development',
            'Data Science & AI',
            'System Design',
            'Interview & Placement Prep',
        ],
        required: true,
        index: true,
    },
    subject: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner', index: true },
    summary: { type: String, required: true },
    readMinutes: { type: Number, default: 6 },
    sections: [sectionSchema],
    interviewQA: [qaSchema],
    quiz: [quizItemSchema],
    keyTakeaways: { type: [String], default: [] },
    relatedSlugs: { type: [String], default: [] },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
});

knowledgeTopicSchema.index({ category: 1, level: 1, order: 1 });

module.exports = mongoose.model('KnowledgeTopic', knowledgeTopicSchema);
