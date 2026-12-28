const mongoose = require('mongoose');

const messageAttachmentSchema = new mongoose.Schema(
    {
        storedName: { type: String, required: true },
        originalName: { type: String, required: true },
        mimeType: { type: String, required: true },
        sizeBytes: { type: Number, required: true },
    },
    { _id: false }
);

const ticketMessageSchema = new mongoose.Schema({
    ticketId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportTicket', required: true, index: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderRole: { type: String, enum: ['student', 'admin'], required: true },
    senderName: { type: String, required: true },
    body: { type: String, required: true, maxlength: 5000 },
    attachments: [messageAttachmentSchema],
    createdAt: { type: Date, default: Date.now },
});

ticketMessageSchema.index({ ticketId: 1, createdAt: 1 });

module.exports = mongoose.model('TicketMessage', ticketMessageSchema);
