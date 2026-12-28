const mongoose = require('mongoose');

const companyQuestionSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true, trim: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    companySlug: { type: String, required: true, lowercase: true, index: true },
    category: {
        type: String,
        enum: [
            'Technical',
            'Programming',
            'DSA',
            'DBMS & SQL',
            'OOP',
            'OS',
            'CN',
            'HR',
            'Behavioral',
        ],
        required: true,
        index: true,
    },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium', index: true },
    prompt: { type: String, required: true },
    explanation: { type: String, required: true },
    sourceLabel: {
        type: String,
        enum: ['General Guidance', 'Community Pattern'],
        default: 'General Guidance',
    },
    isPublished: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
});

companyQuestionSchema.index({ companySlug: 1, category: 1, difficulty: 1 });

module.exports = mongoose.model('CompanyQuestion', companyQuestionSchema);
