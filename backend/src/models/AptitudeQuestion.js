const mongoose = require('mongoose');

const aptitudeQuestionSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true, trim: true },
    category: {
        type: String,
        enum: [
            'Quantitative Aptitude',
            'Logical Reasoning',
            'Verbal Ability',
            'Data Interpretation',
        ],
        required: true,
        index: true,
    },
    topic: { type: String, required: true, trim: true, index: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true, index: true },
    prompt: { type: String, required: true },
    options: {
        type: [String],
        validate: [(arr) => Array.isArray(arr) && arr.length === 4, 'Exactly 4 options are required'],
        required: true,
    },
    correctIndex: { type: Number, min: 0, max: 3, required: true },
    explanation: { type: String, required: true },
    // Practice pattern tags (e.g. TCS NQT Pattern)
    companyTags: [{ type: String, trim: true }],
    isPublished: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
});

aptitudeQuestionSchema.index({ category: 1, topic: 1, difficulty: 1 });

module.exports = mongoose.model('AptitudeQuestion', aptitudeQuestionSchema);
