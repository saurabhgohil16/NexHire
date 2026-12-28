/**
 * Central Universal Multi-Provider AI Gateway for NexHire.
 * Supports 8 providers, 4 explicit credential policies, model capability checks,
 * timeout handling, secret redaction, and token usage logging.
 */

const { decrypt } = require('../EncryptionService');
const AIUsageLog = require('../../models/AIUsageLog');
const {
    PROVIDER_IDS,
    CREDENTIAL_POLICIES,
    getProvider,
    getPlatformKey,
    getModelMetadata,
    findCompatibleAlternative,
} = require('./registry');
const {
    AIGatewayError,
    classifyProviderError,
    buildAggregatedError,
    redactSecrets,
} = require('./errors');
const geminiAdapter = require('./adapters/geminiAdapter');
const openaiAdapter = require('./adapters/openaiAdapter');
const anthropicAdapter = require('./adapters/anthropicAdapter');
const openAICompatibleAdapter = require('./adapters/openAICompatibleAdapter');

const safeDecrypt = (encryptedValue, label = 'key') => {
    if (!encryptedValue || typeof encryptedValue !== 'string') return '';
    try {
        return String(decrypt(encryptedValue) || '').trim();
    } catch {
        console.warn(`[AIGateway] Failed to decrypt stored BYOK ${label}; verify ENCRYPTION_KEY.`);
        return '';
    }
};

const getUserEncryptedKey = (user, providerId) => {
    if (!user) return '';
    const configs = user.aiProviderConfigs;
    const fromMap =
        configs instanceof Map
            ? configs.get(providerId)?.apiKeyEncrypted
            : configs?.[providerId]?.apiKeyEncrypted;
    if (fromMap) return fromMap;
    // Backward compatibility with legacy fields
    if (providerId === 'gemini') return user.geminiApiKeyEncrypted || '';
    if (providerId === 'openai') return user.openaiApiKeyEncrypted || '';
    return '';
};

const getEffectivePolicy = (user) => {
    if (user?.aiCredentialPolicy && CREDENTIAL_POLICIES.includes(user.aiCredentialPolicy)) {
        return user.aiCredentialPolicy;
    }
    return user?.usePersonalKeyOnly ? 'personal_only' : 'platform_preferred';
};

const dispatchAdapter = async (providerMeta, params) => {
    switch (providerMeta.adapter) {
        case 'gemini':
            return geminiAdapter.invoke(params);
        case 'openai':
            return openaiAdapter.invoke(params);
        case 'anthropic':
            return anthropicAdapter.invoke({ ...params, endpoint: providerMeta.endpoint });
        case 'openai-compatible':
            return openAICompatibleAdapter.invoke({
                ...params,
                endpoint: providerMeta.endpoint,
                extraHeaders: providerMeta.extraHeaders || {},
            });
        default:
            throw new AIGatewayError(`Unsupported adapter for provider "${providerMeta.id}".`, {
                statusCode: 400,
                code: 'UNSUPPORTED_PROVIDER',
                provider: providerMeta.id,
            });
    }
};

/**
 * Resolve ordered candidate list honoring the user's explicit credential policy:
 * - personal_only: personal key(s) only; never use platform keys
 * - platform_only: platform key(s) only; never use personal keys
 * - personal_preferred: personal key first, then platform fallback
 * - platform_preferred: platform key first, then personal fallback
 */
const resolveCandidates = (user, requestedProvider = null, requestedModel = null) => {
    const policy = getEffectivePolicy(user);
    const preferredProvider = String(
        requestedProvider || user?.preferredAIProvider || 'gemini'
    ).toLowerCase();

    const orderedProviders = [
        preferredProvider,
        ...PROVIDER_IDS.filter((id) => id !== preferredProvider),
    ].filter((id) => Boolean(getProvider(id)));

    const buildEntry = (providerId, source) => {
        const meta = getProvider(providerId);
        const apiKey =
            source === 'byok'
                ? safeDecrypt(getUserEncryptedKey(user, providerId), providerId)
                : getPlatformKey(providerId);
        if (!apiKey) return null;

        const modelId =
            providerId === preferredProvider && requestedModel
                ? requestedModel
                : providerId === String(user?.preferredAIProvider || '').toLowerCase() &&
                  user?.preferredAIModel
                ? user.preferredAIModel
                : meta.defaultModel;

        return { provider: providerId, meta, apiKey, source, model: modelId };
    };

    const candidates = [];

    for (const providerId of orderedProviders) {
        if (policy === 'personal_only') {
            const c = buildEntry(providerId, 'byok');
            if (c) candidates.push(c);
        } else if (policy === 'platform_only') {
            const c = buildEntry(providerId, 'platform');
            if (c) candidates.push(c);
        } else if (policy === 'platform_preferred') {
            const p = buildEntry(providerId, 'platform');
            const b = buildEntry(providerId, 'byok');
            if (p) candidates.push(p);
            if (b) candidates.push(b);
        } else {
            // personal_preferred (default)
            const b = buildEntry(providerId, 'byok');
            const p = buildEntry(providerId, 'platform');
            if (b) candidates.push(b);
            if (p) candidates.push(p);
        }
    }

    return { policy, candidates };
};

const recordUsage = async ({ userId, provider, model, source, task, usage, latencyMs, success, errorCode }) => {
    if (!userId) return;
    try {
        await AIUsageLog.create({
            userId,
            provider,
            model,
            source,
            task: task || 'general',
            promptTokens: usage?.promptTokens ?? null,
            completionTokens: usage?.completionTokens ?? null,
            totalTokens: usage?.totalTokens ?? null,
            latencyMs,
            success,
            errorCode: errorCode || null,
        });
    } catch {
        // Non-blocking metrics write
    }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const resolveTimeoutMs = (requested) => {
    const raw = requested ?? parseInt(String(process.env.AI_REQUEST_TIMEOUT_MS || ''), 10);
    if (!Number.isFinite(raw)) return 30000;
    return Math.min(60000, Math.max(5000, raw));
};

const MAX_TRANSIENT_RETRIES = 1;
const TRANSIENT_RETRY_DELAY_MS = 400;

/**
 * Execute a normalized generation request through the multi-provider gateway.
 */
exports.generate = async ({
    user = null,
    systemPrompt = '',
    chatHistory = [],
    userMessage = '',
    requestedProvider = null,
    requestedModel = null,
    requiredCapability = null,
    task = 'general',
    maxTokens = 2048,
    timeoutMs,
    jsonMode = false,
}) => {
    const effectiveTimeoutMs = resolveTimeoutMs(timeoutMs);
    const { policy, candidates } = resolveCandidates(user, requestedProvider, requestedModel);

    if (candidates.length === 0) {
        const msg =
            policy === 'personal_only'
                ? 'Personal API Key Only mode is enabled. Please add a valid API key in Settings to continue.'
                : policy === 'platform_only'
                ? 'NexHire AI is temporarily unavailable. Please try again later or switch to your own API key in Settings.'
                : 'AI features are currently unavailable. Add your personal API key in Settings to continue, or try again later.';
        throw new AIGatewayError(msg, { statusCode: 503, code: 'NO_CREDENTIALS' });
    }

    const failures = [];
    for (const candidate of candidates) {
        if (requiredCapability) {
            const modelMeta = getModelMetadata(candidate.provider, candidate.model);
            if (modelMeta && !modelMeta.capabilities?.[requiredCapability]) {
                const alt = findCompatibleAlternative(candidate.provider, requiredCapability);
                failures.push({
                    provider: candidate.provider,
                    source: candidate.source,
                    statusCode: 400,
                    code: 'UNSUPPORTED_CAPABILITY',
                    label: `model "${candidate.model}" does not support "${requiredCapability}"${
                        alt ? ` (try ${alt.provider}:${alt.model})` : ''
                    }`,
                    retryable: false,
                });
                continue;
            }
        }

        const start = Date.now();
        let lastErr = null;
        let classified = null;
        let result = null;

        for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
            try {
                result = await dispatchAdapter(candidate.meta, {
                    apiKey: candidate.apiKey,
                    model: candidate.model,
                    systemPrompt,
                    chatHistory,
                    userMessage,
                    maxTokens,
                    timeoutMs: effectiveTimeoutMs,
                    jsonMode: Boolean(jsonMode && getModelMetadata(candidate.provider, candidate.model)?.capabilities?.json),
                });
                lastErr = null;
                break;
            } catch (err) {
                lastErr = err;
                classified = classifyProviderError(err, candidate.provider, candidate.source);
                // Retry once ONLY for transient provider-unavailable failures (never invalid key, quota, or timeout)
                if (attempt < MAX_TRANSIENT_RETRIES && classified.code === 'PROVIDER_UNAVAILABLE') {
                    await sleep(TRANSIENT_RETRY_DELAY_MS);
                    continue;
                }
                break;
            }
        }

        const latencyMs = Date.now() - start;
        if (result && !lastErr) {
            recordUsage({
                userId: user?._id,
                provider: candidate.provider,
                model: result.modelUsed || candidate.model,
                source: candidate.source,
                task,
                usage: result.usage,
                latencyMs,
                success: true,
            });

            return {
                text: result.text,
                provider: candidate.provider,
                model: result.modelUsed || candidate.model,
                source: candidate.source,
                usage: result.usage,
                latencyMs,
            };
        }

        failures.push(classified);
        console.error(
            `[AIGateway] ${candidate.provider} (${candidate.source}) [${classified.statusCode} ${classified.code}] failed: ${redactSecrets(lastErr?.message)}`
        );
        recordUsage({
            userId: user?._id,
            provider: candidate.provider,
            model: candidate.model,
            source: candidate.source,
            task,
            usage: null,
            latencyMs,
            success: false,
            errorCode: classified.code,
        });
    }

    throw buildAggregatedError(failures, policy);
};

/**
 * Validate a single provider credential with a tiny live request (never stores or logs the key).
 */
exports.validateCredential = async ({ providerId, apiKey, model = null, timeoutMs = 15000 }) => {
    const meta = getProvider(providerId);
    if (!meta) {
        return { valid: false, statusCode: 400, code: 'UNSUPPORTED_PROVIDER', message: 'Unsupported AI provider.' };
    }
    if (!apiKey || typeof apiKey !== 'string') {
        return { valid: false, statusCode: 400, code: 'MISSING_KEY', message: 'API key is required.' };
    }

    const targetModel = model || meta.defaultModel;
    const start = Date.now();
    try {
        const result = await dispatchAdapter(meta, {
            apiKey: apiKey.trim(),
            model: targetModel,
            systemPrompt: 'Reply with OK only.',
            chatHistory: [],
            userMessage: 'ping',
            maxTokens: 16,
            timeoutMs,
        });
        return {
            valid: true,
            provider: meta.id,
            model: result.modelUsed || targetModel,
            latencyMs: Date.now() - start,
            message: `${meta.name} credential verified successfully.`,
        };
    } catch (err) {
        const classified = classifyProviderError(err, meta.id, 'byok');
        return {
            valid: false,
            provider: meta.id,
            model: targetModel,
            statusCode: classified.statusCode,
            code: classified.code,
            latencyMs: Date.now() - start,
            message: `${meta.name} validation failed: ${classified.label}.`,
        };
    }
};

exports._helpers = { resolveCandidates, getEffectivePolicy, getUserEncryptedKey };
