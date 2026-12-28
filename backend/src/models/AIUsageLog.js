const mongoose = require('mongoose');

const aiUsageLogSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: String, required: true, index: true },
    model: { type: String, required: true },
    source: { type: String, enum: ['byok', 'platform'], required: true },
    task: { type: String, default: 'general' },
    promptTokens: { type: Number, default: null },
    completionTokens: { type: Number, default: null },
    totalTokens: { type: Number, default: null },
    latencyMs: { type: Number, default: null },
    success: { type: Boolean, default: true },
    errorCode: { type: String, default: null },
    createdAt: { type: Date, default: Date.now, index: true },
});

aiUsageLogSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('AIUsageLog', aiUsageLogSchema);
