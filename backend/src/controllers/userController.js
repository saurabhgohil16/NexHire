const User = require('../models/User');
const AIUsageLog = require('../models/AIUsageLog');
const { encrypt, decrypt } = require('../services/EncryptionService');
const { SAFE_USER_PROJECTION } = require('../middleware/authMiddleware');
const {
    PROVIDER_IDS,
    CREDENTIAL_POLICIES,
    getProvider,
    getPlatformKey,
    serializePublicCatalog,
} = require('../services/ai/registry');
const gateway = require('../services/ai/gateway');

const hasStoredKey = (user, providerId) => {
    const map = user?.aiProviderConfigs;
    const fromMap =
        map instanceof Map
            ? map.get(providerId)?.apiKeyEncrypted
            : map?.[providerId]?.apiKeyEncrypted;
    if (fromMap) return true;
    if (providerId === 'gemini') return Boolean(user?.geminiApiKeyEncrypted);
    if (providerId === 'openai') return Boolean(user?.openaiApiKeyEncrypted);
    return false;
};

const getEncryptedKeyForUser = (user, providerId) => {
    const map = user?.aiProviderConfigs;
    const fromMap =
        map instanceof Map
            ? map.get(providerId)?.apiKeyEncrypted
            : map?.[providerId]?.apiKeyEncrypted;
    if (fromMap) return fromMap;
    if (providerId === 'gemini') return user?.geminiApiKeyEncrypted || '';
    if (providerId === 'openai') return user?.openaiApiKeyEncrypted || '';
    return '';
};

const buildProvidersPayload = (user) => {
    const catalog = serializePublicCatalog().map((p) => ({
        ...p,
        hasPersonalKey: hasStoredKey(user, p.id),
    }));
    const policy =
        user?.aiCredentialPolicy && CREDENTIAL_POLICIES.includes(user.aiCredentialPolicy)
            ? user.aiCredentialPolicy
            : user?.usePersonalKeyOnly
            ? 'personal_only'
            : 'platform_preferred';

    return {
        preferredAIProvider: user?.preferredAIProvider || 'gemini',
        preferredAIModel: user?.preferredAIModel || '',
        aiCredentialPolicy: policy,
        usePersonalKeyOnly: policy === 'personal_only',
        providers: catalog,
    };
};

const getPlatformKeyAvailability = () => ({
    platformGeminiAvailable: Boolean(getPlatformKey('gemini')),
    platformOpenAIAvailable: Boolean(getPlatformKey('openai')),
});

// ── LEGACY BACKWARD-COMPATIBLE ENDPOINTS ──────────────────────────────────────

// @desc    Get safe BYOK configuration status (booleans only, never keys)
// @route   GET /api/user/apikey/status
exports.getApiKeyStatus = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select('geminiApiKeyEncrypted openaiApiKeyEncrypted aiProviderConfigs preferredAIProvider preferredAIModel aiCredentialPolicy usePersonalKeyOnly')
            .lean();
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const payload = buildProvidersPayload(user);
        return res.json({
            success: true,
            hasGeminiKey: hasStoredKey(user, 'gemini'),
            hasOpenAIKey: hasStoredKey(user, 'openai'),
            preferredAIProvider: payload.preferredAIProvider,
            preferredAIModel: payload.preferredAIModel,
            aiCredentialPolicy: payload.aiCredentialPolicy,
            usePersonalKeyOnly: payload.usePersonalKeyOnly,
            ...getPlatformKeyAvailability(),
        });
    } catch (error) {
        console.error('[UserController] getApiKeyStatus error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load API key status' });
    }
};

// @desc    Save Gemini/OpenAI BYOK API keys and AI provider preferences (legacy + compatible)
// @route   POST /api/user/apikey
exports.saveApiKey = async (req, res) => {
    try {
        const setOps = {};
        const geminiApiKey = req.body.geminiApiKey !== undefined ? String(req.body.geminiApiKey).trim() : '';
        const openaiApiKey = req.body.openaiApiKey !== undefined ? String(req.body.openaiApiKey).trim() : '';
        const { preferredAIProvider, usePersonalKeyOnly, aiCredentialPolicy } = req.body;

        if (geminiApiKey) {
            if (!getProvider('gemini').keyValidator(geminiApiKey)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid Gemini API key format. Expected a key starting with "AIza" or "AQ".',
                });
            }
            const enc = encrypt(geminiApiKey);
            setOps.geminiApiKeyEncrypted = enc;
            setOps['aiProviderConfigs.gemini'] = { apiKeyEncrypted: enc, updatedAt: new Date() };
        }

        if (openaiApiKey) {
            if (!getProvider('openai').keyValidator(openaiApiKey)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid OpenAI API key format. Expected a key starting with "sk-".',
                });
            }
            const enc = encrypt(openaiApiKey);
            setOps.openaiApiKeyEncrypted = enc;
            setOps['aiProviderConfigs.openai'] = { apiKeyEncrypted: enc, updatedAt: new Date() };
        }

        if (preferredAIProvider !== undefined) {
            if (!PROVIDER_IDS.includes(preferredAIProvider)) {
                return res.status(400).json({
                    success: false,
                    message: `preferredAIProvider must be one of: ${PROVIDER_IDS.join(', ')}.`,
                });
            }
            setOps.preferredAIProvider = preferredAIProvider;
        }

        if (aiCredentialPolicy !== undefined) {
            if (!CREDENTIAL_POLICIES.includes(aiCredentialPolicy)) {
                return res.status(400).json({
                    success: false,
                    message: `aiCredentialPolicy must be one of: ${CREDENTIAL_POLICIES.join(', ')}.`,
                });
            }
            setOps.aiCredentialPolicy = aiCredentialPolicy;
            setOps.usePersonalKeyOnly = aiCredentialPolicy === 'personal_only';
        } else if (usePersonalKeyOnly !== undefined) {
            setOps.usePersonalKeyOnly = Boolean(usePersonalKeyOnly);
            setOps.aiCredentialPolicy = usePersonalKeyOnly ? 'personal_only' : 'personal_preferred';
        }

        if (Object.keys(setOps).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Provide at least one API key or AI preference to update.',
            });
        }

        const updated = await User.findByIdAndUpdate(
            req.user._id,
            { $set: setOps },
            { returnDocument: 'after', runValidators: true }
        )
            .select('geminiApiKeyEncrypted openaiApiKeyEncrypted aiProviderConfigs preferredAIProvider preferredAIModel aiCredentialPolicy usePersonalKeyOnly')
            .lean();

        const payload = buildProvidersPayload(updated);
        return res.json({
            success: true,
            message: 'AI provider settings saved securely',
            hasGeminiKey: hasStoredKey(updated, 'gemini'),
            hasOpenAIKey: hasStoredKey(updated, 'openai'),
            preferredAIProvider: payload.preferredAIProvider,
            preferredAIModel: payload.preferredAIModel,
            aiCredentialPolicy: payload.aiCredentialPolicy,
            usePersonalKeyOnly: payload.usePersonalKeyOnly,
            ...getPlatformKeyAvailability(),
        });
    } catch (error) {
        console.error('[UserController] saveApiKey error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to save API key securely' });
    }
};

// @desc    Remove a stored BYOK API key for the authenticated user
// @route   DELETE /api/user/apikey/:provider
exports.deleteApiKey = async (req, res) => {
    try {
        const provider = String(req.params.provider || '').toLowerCase();
        if (!PROVIDER_IDS.includes(provider)) {
            return res.status(400).json({ success: false, message: 'Unsupported AI provider.' });
        }

        const unsetOps = { [`aiProviderConfigs.${provider}`]: 1 };
        if (provider === 'gemini') unsetOps.geminiApiKeyEncrypted = 1;
        if (provider === 'openai') unsetOps.openaiApiKeyEncrypted = 1;

        const updated = await User.findByIdAndUpdate(
            req.user._id,
            { $unset: unsetOps },
            { returnDocument: 'after' }
        )
            .select('geminiApiKeyEncrypted openaiApiKeyEncrypted aiProviderConfigs preferredAIProvider preferredAIModel aiCredentialPolicy usePersonalKeyOnly')
            .lean();

        const meta = getProvider(provider);
        const payload = buildProvidersPayload(updated);
        return res.json({
            success: true,
            message: `${meta?.name || provider} API key removed.`,
            hasGeminiKey: hasStoredKey(updated, 'gemini'),
            hasOpenAIKey: hasStoredKey(updated, 'openai'),
            preferredAIProvider: payload.preferredAIProvider,
            preferredAIModel: payload.preferredAIModel,
            aiCredentialPolicy: payload.aiCredentialPolicy,
            usePersonalKeyOnly: payload.usePersonalKeyOnly,
            ...getPlatformKeyAvailability(),
        });
    } catch (error) {
        console.error('[UserController] deleteApiKey error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to remove API key' });
    }
};

// ── UNIVERSAL MULTI-PROVIDER AI SETTINGS ENDPOINTS ────────────────────────────

// @desc    Get full multi-provider catalog & safe user connection status
// @route   GET /api/user/ai/providers
exports.getAIProviders = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select('geminiApiKeyEncrypted openaiApiKeyEncrypted aiProviderConfigs preferredAIProvider preferredAIModel aiCredentialPolicy usePersonalKeyOnly')
            .lean();
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });

        return res.json({
            success: true,
            ...buildProvidersPayload(user),
        });
    } catch (error) {
        console.error('[UserController] getAIProviders error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load AI providers' });
    }
};

// @desc    Save or replace an encrypted API key for any supported provider
// @route   POST /api/user/ai/providers/:provider/key
exports.saveProviderKey = async (req, res) => {
    try {
        const providerId = String(req.params.provider || '').toLowerCase();
        const meta = getProvider(providerId);
        if (!meta) {
            return res.status(400).json({ success: false, message: 'Unsupported AI provider.' });
        }

        const apiKey = String(req.body.apiKey || '').trim();
        if (!apiKey || !meta.keyValidator(apiKey)) {
            return res.status(400).json({
                success: false,
                message: `Invalid ${meta.name} API key format. Expected: ${meta.keyPrefixHint}.`,
            });
        }

        const encrypted = encrypt(apiKey);
        const setOps = {
            [`aiProviderConfigs.${providerId}`]: { apiKeyEncrypted: encrypted, updatedAt: new Date() },
        };
        if (providerId === 'gemini') setOps.geminiApiKeyEncrypted = encrypted;
        if (providerId === 'openai') setOps.openaiApiKeyEncrypted = encrypted;

        const updated = await User.findByIdAndUpdate(
            req.user._id,
            { $set: setOps },
            { returnDocument: 'after' }
        )
            .select('geminiApiKeyEncrypted openaiApiKeyEncrypted aiProviderConfigs preferredAIProvider preferredAIModel aiCredentialPolicy usePersonalKeyOnly')
            .lean();

        return res.json({
            success: true,
            message: `${meta.name} API key encrypted and saved.`,
            ...buildProvidersPayload(updated),
        });
    } catch (error) {
        console.error('[UserController] saveProviderKey error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to save provider key' });
    }
};

// @desc    Delete an encrypted API key for any supported provider
// @route   DELETE /api/user/ai/providers/:provider/key
exports.deleteProviderKey = async (req, res) => {
    try {
        const providerId = String(req.params.provider || '').toLowerCase();
        const meta = getProvider(providerId);
        if (!meta) {
            return res.status(400).json({ success: false, message: 'Unsupported AI provider.' });
        }

        const unsetOps = { [`aiProviderConfigs.${providerId}`]: 1 };
        if (providerId === 'gemini') unsetOps.geminiApiKeyEncrypted = 1;
        if (providerId === 'openai') unsetOps.openaiApiKeyEncrypted = 1;

        const updated = await User.findByIdAndUpdate(
            req.user._id,
            { $unset: unsetOps },
            { returnDocument: 'after' }
        )
            .select('geminiApiKeyEncrypted openaiApiKeyEncrypted aiProviderConfigs preferredAIProvider preferredAIModel aiCredentialPolicy usePersonalKeyOnly')
            .lean();

        return res.json({
            success: true,
            message: `${meta.name} API key removed.`,
            ...buildProvidersPayload(updated),
        });
    } catch (error) {
        console.error('[UserController] deleteProviderKey error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to remove provider key' });
    }
};

// @desc    Validate a supplied or stored provider key without exposing secrets
// @route   POST /api/user/ai/providers/:provider/validate
exports.validateProviderKey = async (req, res) => {
    try {
        const providerId = String(req.params.provider || '').toLowerCase();
        const meta = getProvider(providerId);
        if (!meta) {
            return res.status(400).json({ success: false, message: 'Unsupported AI provider.' });
        }

        let apiKey = String(req.body.apiKey || '').trim();
        if (!apiKey) {
            const user = await User.findById(req.user._id)
                .select('geminiApiKeyEncrypted openaiApiKeyEncrypted aiProviderConfigs')
                .lean();
            const enc = getEncryptedKeyForUser(user, providerId);
            if (!enc) {
                return res.status(400).json({
                    success: false,
                    valid: false,
                    message: `No ${meta.name} key provided or saved yet.`,
                });
            }
            apiKey = decrypt(enc);
        }

        const model = req.body.model ? String(req.body.model).trim() : null;
        const result = await gateway.validateCredential({ providerId, apiKey, model });
        return res.status(result.valid ? 200 : 200).json({ success: true, ...result });
    } catch (error) {
        console.error('[UserController] validateProviderKey error:', error.message);
        return res.status(500).json({
            success: false,
            valid: false,
            message: 'Credential validation could not be completed.',
        });
    }
};

// @desc    Update preferred provider, model, and explicit 4-mode credential policy
// @route   PUT /api/user/ai/preferences
exports.updateAIPreferences = async (req, res) => {
    try {
        const { preferredAIProvider, preferredAIModel, aiCredentialPolicy } = req.body;
        const setOps = {};

        if (preferredAIProvider !== undefined) {
            if (!PROVIDER_IDS.includes(preferredAIProvider)) {
                return res.status(400).json({ success: false, message: 'Unsupported AI provider.' });
            }
            setOps.preferredAIProvider = preferredAIProvider;
        }

        if (preferredAIModel !== undefined) {
            const targetProvider = preferredAIProvider || req.user.preferredAIProvider || 'gemini';
            const meta = getProvider(targetProvider);
            const cleanModel = String(preferredAIModel || '').trim();
            if (cleanModel && meta && !meta.models.some((m) => m.id === cleanModel)) {
                return res.status(400).json({
                    success: false,
                    message: `Model "${cleanModel}" is not in the supported catalog for ${meta.name}.`,
                });
            }
            setOps.preferredAIModel = cleanModel;
        }

        if (aiCredentialPolicy !== undefined) {
            if (!CREDENTIAL_POLICIES.includes(aiCredentialPolicy)) {
                return res.status(400).json({
                    success: false,
                    message: `aiCredentialPolicy must be one of: ${CREDENTIAL_POLICIES.join(', ')}.`,
                });
            }
            setOps.aiCredentialPolicy = aiCredentialPolicy;
            setOps.usePersonalKeyOnly = aiCredentialPolicy === 'personal_only';
        }

        if (Object.keys(setOps).length === 0) {
            return res.status(400).json({ success: false, message: 'No AI preference changes provided.' });
        }

        const updated = await User.findByIdAndUpdate(
            req.user._id,
            { $set: setOps },
            { returnDocument: 'after', runValidators: true }
        )
            .select('geminiApiKeyEncrypted openaiApiKeyEncrypted aiProviderConfigs preferredAIProvider preferredAIModel aiCredentialPolicy usePersonalKeyOnly')
            .lean();

        return res.json({
            success: true,
            message: 'AI preferences updated.',
            ...buildProvidersPayload(updated),
        });
    } catch (error) {
        console.error('[UserController] updateAIPreferences error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to update AI preferences' });
    }
};

// @desc    Get authenticated user's recent AI usage metrics (no secrets)
// @route   GET /api/user/ai/usage
exports.getAIUsage = async (req, res) => {
    try {
        const [recent, summary] = await Promise.all([
            AIUsageLog.find({ userId: req.user._id })
                .select('provider model source task promptTokens completionTokens totalTokens latencyMs success errorCode createdAt')
                .sort({ createdAt: -1 })
                .limit(20)
                .lean(),
            AIUsageLog.aggregate([
                { $match: { userId: req.user._id } },
                {
                    $group: {
                        _id: '$provider',
                        requests: { $sum: 1 },
                        successes: { $sum: { $cond: ['$success', 1, 0] } },
                        totalTokens: { $sum: { $ifNull: ['$totalTokens', 0] } },
                    },
                },
                { $sort: { requests: -1 } },
            ]),
        ]);

        return res.json({
            success: true,
            summary: summary.map((s) => ({
                provider: s._id,
                requests: s.requests,
                successes: s.successes,
                totalTokens: s.totalTokens,
            })),
            recent,
        });
    } catch (error) {
        console.error('[UserController] getAIUsage error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load AI usage metrics' });
    }
};

// @desc    Complete Onboarding (Companies, Prep Level, etc)
// @route   POST /api/user/onboarding
exports.completeOnboarding = async (req, res) => {
    try {
        const { targetCompanies, preparationLevel, currentSemester, resumeText } = req.body;

        const updatePayload = {
            onboardingComplete: true,
        };

        if (Array.isArray(targetCompanies)) {
            updatePayload.targetCompanies = targetCompanies
                .map((c) => String(c).trim())
                .filter(Boolean)
                .slice(0, 20);
        }
        if (preparationLevel) {
            updatePayload.preparationLevel = preparationLevel;
        }
        if (currentSemester !== undefined) {
            updatePayload.currentSemester = Number(currentSemester);
        }
        if (resumeText !== undefined) {
            updatePayload.resumeText = String(resumeText).slice(0, 3000);
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            updatePayload,
            { new: true, runValidators: true }
        ).select(SAFE_USER_PROJECTION);

        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        return res.json(user);
    } catch (error) {
        console.error('[UserController] completeOnboarding error:', error.message);
        return res.status(500).json({ success: false, message: 'Onboarding update failed' });
    }
};
