const mongoose = require('mongoose');

const interviewRoundSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PlacementApplication',
        required: true,
        index: true,
    },
    roundNumber: { type: Number, required: true, min: 1 },
    roundType: {
        type: String,
        enum: ['Online Assessment', 'Technical', 'System Design', 'Managerial', 'HR', 'Other'],
        default: 'Technical',
    },
    scheduledAt: { type: Date, default: null },
    mode: { type: String, enum: ['Online', 'Offline'], default: 'Online' },
    interviewerNotes: { type: String, default: '' },
    prepNotes: { type: String, default: '' },
    outcome: {
        type: String,
        enum: ['Pending', 'Passed', 'Failed', 'Rescheduled'],
        default: 'Pending',
    },
    feedback: { type: String, default: '' },
    nextSteps: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
});

interviewRoundSchema.index({ userId: 1, scheduledAt: 1 });

module.exports = mongoose.model('InterviewRound', interviewRoundSchema);
