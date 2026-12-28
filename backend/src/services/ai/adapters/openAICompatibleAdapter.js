/**
 * Shared OpenAI-compatible REST adapter used by Groq, Mistral AI, DeepSeek,
 * OpenRouter, and Together AI.
 */

const normalizeMessages = (systemPrompt, chatHistory = [], userMessage = '') => {
    const messages = [];
    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });

    (chatHistory || []).forEach((msg) => {
        const role = msg.role === 'model' ? 'assistant' : msg.role || 'user';
        const text = Array.isArray(msg.parts)
            ? msg.parts.map((p) => p.text).join('\n')
            : String(msg.content || msg.text || '');
        if (text) messages.push({ role, content: text });
    });

    if (userMessage) messages.push({ role: 'user', content: userMessage });
    return messages;
};

exports.invoke = async ({
    apiKey,
    endpoint,
    extraHeaders = {},
    model,
    systemPrompt = '',
    chatHistory = [],
    userMessage = '',
    maxTokens = 2048,
    timeoutMs = 30000,
    jsonMode = false,
}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const payload = {
            model,
            messages: normalizeMessages(systemPrompt, chatHistory, userMessage),
            max_tokens: maxTokens,
        };
        if (jsonMode) {
            payload.response_format = { type: 'json_object' };
        }

        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                authorization: `Bearer ${apiKey}`,
                ...extraHeaders,
            },
            body: JSON.stringify(payload),
            signal: controller.signal,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const err = new Error(
                data?.error?.message || data?.message || `Provider HTTP ${res.status}`
            );
            err.status = res.status;
            throw err;
        }

        const text = data?.choices?.[0]?.message?.content || '';
        const usage = data?.usage
            ? {
                  promptTokens: data.usage.prompt_tokens ?? null,
                  completionTokens: data.usage.completion_tokens ?? null,
                  totalTokens: data.usage.total_tokens ?? null,
              }
            : null;

        return {
            text,
            modelUsed: data?.model || model,
            usage,
        };
    } finally {
        clearTimeout(timer);
    }
};
