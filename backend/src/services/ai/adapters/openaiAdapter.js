const OpenAI = require('openai');

const callWithTimeout = (promise, timeoutMs) =>
    Promise.race([
        promise,
        new Promise((_, reject) => {
            const err = new Error(`OpenAI request timed out after ${timeoutMs}ms`);
            err.name = 'TimeoutError';
            setTimeout(() => reject(err), timeoutMs);
        }),
    ]);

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
    model = 'gpt-4o-mini',
    systemPrompt = '',
    chatHistory = [],
    userMessage = '',
    maxTokens = 2048,
    timeoutMs = 30000,
    jsonMode = false,
}) => {
    const openai = new OpenAI({ apiKey });
    const messages = normalizeMessages(systemPrompt, chatHistory, userMessage);

    const payload = {
        model,
        messages,
        max_tokens: maxTokens,
    };
    if (jsonMode) {
        payload.response_format = { type: 'json_object' };
    }

    const completion = await callWithTimeout(
        openai.chat.completions.create(payload),
        timeoutMs
    );

    const choice = completion.choices?.[0];
    const usage = completion.usage
        ? {
              promptTokens: completion.usage.prompt_tokens ?? null,
              completionTokens: completion.usage.completion_tokens ?? null,
              totalTokens: completion.usage.total_tokens ?? null,
          }
        : null;

    return {
        text: choice?.message?.content || '',
        modelUsed: completion.model || model,
        usage,
    };
};
