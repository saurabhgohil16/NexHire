const mongoose = require('mongoose');

const supportNotificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportTicket', required: true },
    ticketNumber: { type: String, required: true },
    type: {
        type: String,
        enum: ['ticket_created', 'admin_reply', 'status_changed', 'ticket_resolved'],
        required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false, index: true },
    createdAt: { type: Date, default: Date.now },
});

supportNotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

module.exports = mongoose.model('SupportNotification', supportNotificationSchema);
