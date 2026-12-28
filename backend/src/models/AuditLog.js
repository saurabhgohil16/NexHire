const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    actorEmail: { type: String, default: '', trim: true, lowercase: true },
    actorRole: { type: String, enum: ['admin', 'student', 'system'], default: 'admin' },
    action: { type: String, required: true, trim: true, index: true },
    resourceType: { type: String, default: 'system', trim: true, index: true },
    resourceId: { type: String, default: '', trim: true },
    summary: { type: String, default: '', trim: true, maxlength: 400 },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ip: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now, index: true },
});

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ resourceType: 1, createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
