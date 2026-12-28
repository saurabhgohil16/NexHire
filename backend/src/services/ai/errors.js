/**
 * Standardized error helpers for the NexHire Multi-Provider AI Gateway.
 * Ensures raw provider secrets or API keys never leak into messages or logs.
 */

const SECRET_PATTERNS = [
    /AIza[0-9A-Za-z_-]{16,}/g,
    /sk-[0-9A-Za-z_-]{16,}/g,
    /gsk_[0-9A-Za-z_-]{16,}/g,
    /sk-or-[0-9A-Za-z_-]{16,}/g,
    /sk-ant-[0-9A-Za-z_-]{16,}/g,
];

const redactSecrets = (input) => {
    let text = String(input || '');
    for (const pattern of SECRET_PATTERNS) {
        text = text.replace(pattern, '[REDACTED]');
    }
    return text;
};

class AIGatewayError extends Error {
    constructor(message, { statusCode = 503, code = 'AI_UNAVAILABLE', provider = null, source = null, retryable = false, details = null } = {}) {
        super(redactSecrets(message));
        this.name = 'AIGatewayError';
        this.statusCode = statusCode;
        this.code = code;
        this.provider = provider;
        this.source = source;
        this.retryable = retryable;
        this.details = details;
    }
}

const classifyProviderError = (err, provider = 'unknown', source = 'unknown') => {
    if (err instanceof AIGatewayError) {
        return {
            statusCode: err.statusCode,
            code: err.code,
            label: err.message,
            retryable: err.retryable,
            provider,
            source,
        };
    }

    const raw = redactSecrets(err?.message || '').toLowerCase();
    const status = Number(err?.status || err?.statusCode || 0);

    if (err?.name === 'TimeoutError' || err?.name === 'AbortError' || raw.includes('timed out') || raw.includes('timeout')) {
        return {
            statusCode: 504,
            code: 'TIMEOUT',
            label: 'request timed out',
            retryable: true,
            provider,
            source,
        };
    }

    if (
        status === 401 ||
        raw.includes('api_key_invalid') ||
        raw.includes('api key not valid') ||
        raw.includes('invalid api key') ||
        raw.includes('incorrect api key') ||
        raw.includes('invalid x-api-key') ||
        raw.includes('authentication') ||
        raw.includes('unauthorized')
    ) {
        return {
            statusCode: 401,
            code: 'INVALID_KEY',
            label: 'invalid or revoked API key',
            retryable: false,
            provider,
            source,
        };
    }

    if (status === 403 || raw.includes('permission') || raw.includes('forbidden')) {
        return {
            statusCode: 403,
            code: 'FORBIDDEN',
            label: 'API key lacks permission or access is blocked',
            retryable: false,
            provider,
            source,
        };
    }

    if (status === 404 || raw.includes('model_not_found') || raw.includes('does not exist')) {
        return {
            statusCode: 404,
            code: 'MODEL_NOT_FOUND',
            label: 'selected model is unavailable for this account',
            retryable: false,
            provider,
            source,
        };
    }

    if (
        status === 429 ||
        raw.includes('quota') ||
        raw.includes('credits') ||
        raw.includes('rate limit') ||
        raw.includes('insufficient_quota') ||
        raw.includes('billing')
    ) {
        return {
            statusCode: 429,
            code: 'QUOTA_OR_RATE_LIMIT',
            label: 'quota, credits, or rate limit exceeded',
            retryable: true,
            provider,
            source,
        };
    }

    return {
        statusCode: 503,
        code: 'PROVIDER_UNAVAILABLE',
        label: 'temporarily unavailable',
        retryable: true,
        provider,
        source,
    };
};

const buildAggregatedError = (failures, policy) => {
    const summary = failures.map((f) => `${f.provider} (${f.source}): ${f.label}`).join('; ');
    const isPersonalOnly = policy === 'personal_only';
    const isPlatformOnly = policy === 'platform_only';

    let statusCode = 503;
    let code = 'AI_UNAVAILABLE';
    let message = 'All eligible AI providers are temporarily unavailable. Please try again shortly.';

    if (failures.length > 0 && failures.every((f) => f.code === 'INVALID_KEY' || f.code === 'FORBIDDEN')) {
        statusCode = 401;
        code = 'INVALID_KEY';
        message = isPersonalOnly
            ? 'Your personal AI API key appears invalid or revoked. Update it in Settings or change your credential policy.'
            : 'Configured AI API keys are invalid or revoked. Check your provider settings.';
    } else if (failures.length > 0 && failures.every((f) => f.code === 'QUOTA_OR_RATE_LIMIT')) {
        statusCode = 429;
        code = 'QUOTA_OR_RATE_LIMIT';
        message = isPersonalOnly
            ? 'Your personal AI API key has exceeded its quota or credits. Check provider billing or adjust your credential policy.'
            : isPlatformOnly
            ? 'Platform AI providers have reached their quota or credit limit. Add your own API key in Settings.'
            : 'All eligible AI providers have reached their quota or credit limit. Add a personal API key in Settings.';
    } else if (failures.length > 0 && failures.every((f) => f.code === 'TIMEOUT')) {
        statusCode = 504;
        code = 'TIMEOUT';
        message = 'AI provider requests timed out. Please try again shortly.';
    }

    const err = new AIGatewayError(message, { statusCode, code });
    err.providerSummary = summary;
    return err;
};

module.exports = {
    AIGatewayError,
    classifyProviderError,
    buildAggregatedError,
    redactSecrets,
};
