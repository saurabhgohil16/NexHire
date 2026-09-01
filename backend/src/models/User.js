const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    geminiApiKeyEncrypted: { type: String }, // For the BYOK model
    onboardingComplete: { type: Boolean, default: false },
    targetCompanies: [{ type: String }],
    preparationLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    currentSemester: { type: Number },
    resumeText: { type: String },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);