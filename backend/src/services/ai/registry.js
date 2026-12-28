/**
 * Canonical registry of supported AI providers, official endpoints,
 * auth conventions, models, and task-capability metadata.
 */

const CREDENTIAL_POLICIES = [
    'personal_only',
    'platform_only',
    'personal_preferred',
    'platform_preferred',
];

const PROVIDERS = {
    gemini: {
        id: 'gemini',
        name: 'Google Gemini',
        adapter: 'gemini',
        envKeys: ['SYSTEM_GEMINI_KEY', 'GEMINI_API_KEY'],
        keyPrefixHint: 'AIza or AQ',
        docsUrl: 'https://aistudio.google.com/app/apikey',
        defaultModel: 'gemini-3.1-flash-lite',
        keyValidator: (k) => (k.startsWith('AIza') || k.startsWith('AQ')) && k.length >= 20,
        models: [
            {
                id: 'gemini-3.1-flash-lite',
                name: 'Gemini 3.1 Flash Lite',
                contextWindow: 1000000,
                capabilities: { json: true, tools: true, streaming: true, vision: true, audio: true },
            },
            {
                id: 'gemini-3-flash-preview',
                name: 'Gemini 3 Flash Preview',
                contextWindow: 1000000,
                capabilities: { json: true, tools: true, streaming: true, vision: true, audio: true },
            },
            {
                id: 'gemini-3.5-flash-lite',
                name: 'Gemini 3.5 Flash Lite',
                contextWindow: 1000000,
                capabilities: { json: true, tools: true, streaming: true, vision: true, audio: true },
            },
            {
                id: 'gemini-3.6-flash',
                name: 'Gemini 3.6 Flash',
                contextWindow: 1000000,
                capabilities: { json: true, tools: true, streaming: true, vision: true, audio: true },
            },
        ],
    },
    openai: {
        id: 'openai',
        name: 'OpenAI',
        adapter: 'openai',
        envKeys: ['SYSTEM_OPENAI_KEY', 'OPENAI_API_KEY'],
        keyPrefixHint: 'sk-',
        docsUrl: 'https://platform.openai.com/api-keys',
        defaultModel: 'gpt-4o-mini',
        keyValidator: (k) => k.startsWith('sk-') && k.length >= 20,
        models: [
            {
                id: 'gpt-4o-mini',
                name: 'GPT-4o mini',
                contextWindow: 128000,
                capabilities: { json: true, tools: true, streaming: true, vision: true, audio: false },
            },
            {
                id: 'gpt-4o',
                name: 'GPT-4o',
                contextWindow: 128000,
                capabilities: { json: true, tools: true, streaming: true, vision: true, audio: false },
            },
        ],
    },
    anthropic: {
        id: 'anthropic',
        name: 'Anthropic Claude',
        adapter: 'anthropic',
        endpoint: 'https://api.anthropic.com/v1/messages',
        envKeys: ['SYSTEM_ANTHROPIC_KEY', 'ANTHROPIC_API_KEY'],
        keyPrefixHint: 'sk-ant-',
        docsUrl: 'https://console.anthropic.com/settings/keys',
        defaultModel: 'claude-3-5-haiku-latest',
        keyValidator: (k) => k.startsWith('sk-ant-') && k.length >= 20,
        models: [
            {
                id: 'claude-3-5-haiku-latest',
                name: 'Claude 3.5 Haiku',
                contextWindow: 200000,
                capabilities: { json: false, tools: true, streaming: true, vision: true, audio: false },
            },
            {
                id: 'claude-3-5-sonnet-latest',
                name: 'Claude 3.5 Sonnet',
                contextWindow: 200000,
                capabilities: { json: false, tools: true, streaming: true, vision: true, audio: false },
            },
        ],
    },
    groq: {
        id: 'groq',
        name: 'Groq',
        adapter: 'openai-compatible',
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        envKeys: ['SYSTEM_GROQ_KEY', 'GROQ_API_KEY'],
        keyPrefixHint: 'gsk_',
        docsUrl: 'https://console.groq.com/keys',
        defaultModel: 'llama-3.3-70b-versatile',
        keyValidator: (k) => k.startsWith('gsk_') && k.length >= 20,
        models: [
            {
                id: 'llama-3.3-70b-versatile',
                name: 'Llama 3.3 70B Versatile',
                contextWindow: 128000,
                capabilities: { json: true, tools: true, streaming: true, vision: false, audio: false },
            },
            {
                id: 'llama-3.1-8b-instant',
                name: 'Llama 3.1 8B Instant',
                contextWindow: 128000,
                capabilities: { json: true, tools: true, streaming: true, vision: false, audio: false },
            },
        ],
    },
    mistral: {
        id: 'mistral',
        name: 'Mistral AI',
        adapter: 'openai-compatible',
        endpoint: 'https://api.mistral.ai/v1/chat/completions',
        envKeys: ['SYSTEM_MISTRAL_KEY', 'MISTRAL_API_KEY'],
        keyPrefixHint: 'Mistral API key',
        docsUrl: 'https://console.mistral.ai/api-keys/',
        defaultModel: 'mistral-small-latest',
        keyValidator: (k) => k.length >= 16,
        models: [
            {
                id: 'mistral-small-latest',
                name: 'Mistral Small',
                contextWindow: 32000,
                capabilities: { json: true, tools: true, streaming: true, vision: false, audio: false },
            },
            {
                id: 'mistral-large-latest',
                name: 'Mistral Large',
                contextWindow: 128000,
                capabilities: { json: true, tools: true, streaming: true, vision: false, audio: false },
            },
        ],
    },
    deepseek: {
        id: 'deepseek',
        name: 'DeepSeek',
        adapter: 'openai-compatible',
        endpoint: 'https://api.deepseek.com/chat/completions',
        envKeys: ['SYSTEM_DEEPSEEK_KEY', 'DEEPSEEK_API_KEY'],
        keyPrefixHint: 'sk-',
        docsUrl: 'https://platform.deepseek.com/api_keys',
        defaultModel: 'deepseek-chat',
        keyValidator: (k) => k.startsWith('sk-') && k.length >= 20,
        models: [
            {
                id: 'deepseek-chat',
                name: 'DeepSeek Chat (V3)',
                contextWindow: 64000,
                capabilities: { json: true, tools: true, streaming: true, vision: false, audio: false },
            },
            {
                id: 'deepseek-reasoner',
                name: 'DeepSeek Reasoner (R1)',
                contextWindow: 64000,
                capabilities: { json: false, tools: false, streaming: true, vision: false, audio: false },
            },
        ],
    },
    openrouter: {
        id: 'openrouter',
        name: 'OpenRouter',
        adapter: 'openai-compatible',
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        extraHeaders: {
            'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:5173',
            'X-Title': 'NexHire Placement Prep',
        },
        envKeys: ['SYSTEM_OPENROUTER_KEY', 'OPENROUTER_API_KEY'],
        keyPrefixHint: 'sk-or-',
        docsUrl: 'https://openrouter.ai/keys',
        defaultModel: 'meta-llama/llama-3.3-70b-instruct',
        keyValidator: (k) => k.startsWith('sk-or-') && k.length >= 20,
        models: [
            {
                id: 'meta-llama/llama-3.3-70b-instruct',
                name: 'Llama 3.3 70B Instruct',
                contextWindow: 128000,
                capabilities: { json: true, tools: true, streaming: true, vision: false, audio: false },
            },
            {
                id: 'google/gemini-2.0-flash-001',
                name: 'Gemini 2.0 Flash (via OpenRouter)',
                contextWindow: 1000000,
                capabilities: { json: true, tools: true, streaming: true, vision: true, audio: false },
            },
        ],
    },
    together: {
        id: 'together',
        name: 'Together AI',
        adapter: 'openai-compatible',
        endpoint: 'https://api.together.xyz/v1/chat/completions',
        envKeys: ['SYSTEM_TOGETHER_KEY', 'TOGETHER_API_KEY'],
        keyPrefixHint: 'Together API key',
        docsUrl: 'https://api.together.ai/settings/api-keys',
        defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
        keyValidator: (k) => k.length >= 20,
        models: [
            {
                id: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
                name: 'Llama 3.3 70B Turbo',
                contextWindow: 128000,
                capabilities: { json: true, tools: true, streaming: true, vision: false, audio: false },
            },
            {
                id: 'Qwen/Qwen2.5-72B-Instruct-Turbo',
                name: 'Qwen 2.5 72B Turbo',
                contextWindow: 32768,
                capabilities: { json: true, tools: true, streaming: true, vision: false, audio: false },
            },
        ],
    },
};

const PROVIDER_IDS = Object.keys(PROVIDERS);

const getProvider = (providerId) => PROVIDERS[String(providerId || '').toLowerCase()] || null;

const getPlatformKey = (providerId) => {
    const provider = getProvider(providerId);
    if (!provider) return '';
    for (const envName of provider.envKeys) {
        const val = String(process.env[envName] || '').trim();
        if (val) return val;
    }
    return '';
};

const getModelMetadata = (providerId, modelId) => {
    const provider = getProvider(providerId);
    if (!provider) return null;
    const found = provider.models.find((m) => m.id === modelId);
    return found || provider.models[0] || null;
};

const findCompatibleAlternative = (providerId, requiredCapability) => {
    const provider = getProvider(providerId);
    if (provider) {
        const sameProvider = provider.models.find((m) => m.capabilities?.[requiredCapability]);
        if (sameProvider) return { provider: provider.id, model: sameProvider.id };
    }
    for (const p of Object.values(PROVIDERS)) {
        const alt = p.models.find((m) => m.capabilities?.[requiredCapability]);
        if (alt) return { provider: p.id, model: alt.id };
    }
    return null;
};

const serializePublicCatalog = () =>
    PROVIDER_IDS.map((id) => {
        const p = PROVIDERS[id];
        return {
            id: p.id,
            name: p.name,
            keyPrefixHint: p.keyPrefixHint,
            docsUrl: p.docsUrl,
            defaultModel: p.defaultModel,
            platformAvailable: Boolean(getPlatformKey(p.id)),
            models: p.models,
        };
    });

module.exports = {
    PROVIDERS,
    PROVIDER_IDS,
    CREDENTIAL_POLICIES,
    getProvider,
    getPlatformKey,
    getModelMetadata,
    findCompatibleAlternative,
    serializePublicCatalog,
};
