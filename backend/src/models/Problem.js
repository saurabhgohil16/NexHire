const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema(
    {
        input: { type: String, required: true },
        expectedOutput: { type: String, required: true },
        explanation: { type: String, default: '' },
    },
    { _id: false }
);

const problemSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], required: true, index: true },
    topics: [{ type: String, trim: true }],
    description: { type: String, required: true },
    inputFormat: { type: String, default: '' },
    outputFormat: { type: String, default: '' },
    constraints: [{ type: String }],
    examples: [testCaseSchema],
    sampleTestCases: [testCaseSchema],
    hiddenTestCases: [testCaseSchema],
    hints: [{ type: String }],
    starterCode: {
        python: { type: String, default: '' },
        cpp: { type: String, default: '' },
        java: { type: String, default: '' },
    },
    supportedLanguages: {
        type: [String],
        default: ['python', 'cpp', 'java'],
    },
    // Populated only when backed by verified information
    companyTags: [{ type: String, trim: true }],
    isPublished: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
});

problemSchema.index({ topics: 1, difficulty: 1 });
problemSchema.index({ companyTags: 1 });

module.exports = mongoose.model('Problem', problemSchema);

