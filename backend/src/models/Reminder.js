const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    applicationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PlacementApplication',
        default: null,
        index: true,
    },
    title: { type: String, required: true, trim: true },
    type: {
        type: String,
        enum: ['deadline', 'interview', 'follow_up', 'prep'],
        default: 'follow_up',
    },
    dueAt: { type: Date, required: true },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
});

reminderSchema.index({ userId: 1, dueAt: 1, completed: 1 });

module.exports = mongoose.model('Reminder', reminderSchema);
