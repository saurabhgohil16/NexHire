const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema({
    key: { type: String, unique: true, default: 'global', immutable: true },
    platformName: { type: String, default: 'NexHire', trim: true, maxlength: 60 },
    tagline: {
        type: String,
        default: 'Prepare Smarter. Interview Better. Get Hired.',
        trim: true,
        maxlength: 140,
    },
    registrationEnabled: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
    maintenanceMessage: {
        type: String,
        default: 'NexHire is undergoing scheduled maintenance. Please check back shortly.',
        trim: true,
        maxlength: 300,
    },
    supportEmail: { type: String, default: '', trim: true, lowercase: true, maxlength: 120 },
    defaultDifficulty: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced'],
        default: 'intermediate',
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
