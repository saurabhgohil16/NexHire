const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true, index: true },
    problemSlug: { type: String, required: true },
    problemTitle: { type: String, required: true },
    language: { type: String, enum: ['python', 'cpp', 'java'], required: true },
    code: { type: String, required: true },
    mode: { type: String, enum: ['run', 'submit'], default: 'submit' },
    status: {
        type: String,
        enum: [
            'accepted',
            'wrong_answer',
            'compilation_error',
            'runtime_error',
            'time_limit_exceeded',
            'error',
        ],
        required: true,
    },
    passedCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    executionTimeMs: { type: Number, default: null },
    memoryKb: { type: Number, default: null },
    errorOutput: { type: String, default: '' },
    submittedAt: { type: Date, default: Date.now, index: true },
});

submissionSchema.index({ userId: 1, submittedAt: -1 });
submissionSchema.index({ userId: 1, problemSlug: 1 });

module.exports = mongoose.model('Submission', submissionSchema);

