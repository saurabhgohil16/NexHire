/**
 * Anthropic Claude Messages API adapter using native fetch (no extra SDK dependency).
 * Endpoint: https://api.anthropic.com/v1/messages
 * Auth header: x-api-key + anthropic-version: 2023-06-01
 */

const normalizeAnthropicMessages = (chatHistory = [], userMessage = '') => {
    const messages = [];
    for (const msg of chatHistory || []) {
        const role = msg.role === 'model' || msg.role === 'assistant' ? 'assistant' : 'user';
        const text = Array.isArray(msg.parts)
            ? msg.parts.map((p) => p.text).join('\n')
            : String(msg.content || msg.text || '');
        if (!text) continue;
        // Anthropic requires strictly alternating roles; coalesce adjacent same-role turns
        if (messages.length > 0 && messages[messages.length - 1].role === role) {
            messages[messages.length - 1].content += `\n\n${text}`;
        } else {
            messages.push({ role, content: text });
        }
    }
    if (userMessage) {
        if (messages.length > 0 && messages[messages.length - 1].role === 'user') {
            messages[messages.length - 1].content += `\n\n${userMessage}`;
        } else {
            messages.push({ role: 'user', content: userMessage });
        }
    }
    return messages;
};

exports.invoke = async ({
    apiKey,
    endpoint = 'https://api.anthropic.com/v1/messages',
    model = 'claude-3-5-haiku-latest',
    systemPrompt = '',
    chatHistory = [],
    userMessage = '',
    maxTokens = 2048,
    timeoutMs = 30000,
}) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify({
                model,
                max_tokens: maxTokens,
                ...(systemPrompt ? { system: systemPrompt } : {}),
                messages: normalizeAnthropicMessages(chatHistory, userMessage),
            }),
            signal: controller.signal,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const err = new Error(data?.error?.message || `Anthropic HTTP ${res.status}`);
            err.status = res.status;
            throw err;
        }

        const text = Array.isArray(data.content)
            ? data.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n')
            : '';

        const usage = data.usage
            ? {
                  promptTokens: data.usage.input_tokens ?? null,
                  completionTokens: data.usage.output_tokens ?? null,
                  totalTokens:
                      (data.usage.input_tokens || 0) + (data.usage.output_tokens || 0) || null,
              }
            : null;

        return {
            text,
            modelUsed: data.model || model,
            usage,
        };
    } finally {
        clearTimeout(timer);
    }
};
