const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
    geminiApiKeyEncrypted: { type: String }, // Legacy BYOK Gemini key (preserved)
    openaiApiKeyEncrypted: { type: String }, // Legacy BYOK OpenAI key (preserved)
    aiProviderConfigs: {
        type: Map,
        of: new mongoose.Schema(
            {
                apiKeyEncrypted: { type: String, required: true },
                updatedAt: { type: Date, default: Date.now },
            },
            { _id: false }
        ),
        default: undefined,
    },
    preferredAIProvider: {
        type: String,
        enum: ['gemini', 'openai', 'anthropic', 'groq', 'mistral', 'deepseek', 'openrouter', 'together'],
        default: 'gemini',
    },
    preferredAIModel: { type: String, default: '' },
    aiCredentialPolicy: {
        type: String,
        enum: ['personal_only', 'platform_only', 'personal_preferred', 'platform_preferred'],
        default: 'platform_preferred',
    },
    usePersonalKeyOnly: { type: Boolean, default: false },
    onboardingComplete: { type: Boolean, default: false },
    targetCompanies: [{ type: String }],
    preparationLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    role: { type: String, enum: ['student', 'admin'], default: 'student', index: true },
    isActive: { type: Boolean, default: true, index: true },
    lastLoginAt: { type: Date, default: null },
    currentSemester: { type: Number },
    resumeText: { type: String },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);