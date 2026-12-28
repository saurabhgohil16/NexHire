const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
    {
        storedName: { type: String, required: true },
        originalName: { type: String, required: true },
        mimeType: { type: String, required: true },
        sizeBytes: { type: Number, required: true },
    },
    { _id: false }
);

const supportTicketSchema = new mongoose.Schema({
    ticketNumber: { type: String, required: true, unique: true, trim: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    categorySlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, required: true, maxlength: 5000 },
    priority: {
        type: String,
        enum: ['low', 'normal', 'high', 'urgent'],
        default: 'normal',
        index: true,
    },
    status: {
        type: String,
        enum: ['open', 'in_progress', 'waiting_for_student', 'resolved', 'closed'],
        default: 'open',
        index: true,
    },
    attachments: [attachmentSchema],
    lastMessageAt: { type: Date, default: Date.now },
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});

supportTicketSchema.index({ userId: 1, createdAt: -1 });
supportTicketSchema.index({ status: 1, priority: 1, updatedAt: -1 });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
