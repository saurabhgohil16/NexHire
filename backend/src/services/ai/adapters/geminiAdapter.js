const { GoogleGenerativeAI } = require('@google/generative-ai');

const callWithTimeout = (promise, timeoutMs) =>
    Promise.race([
        promise,
        new Promise((_, reject) => {
            const err = new Error(`Gemini request timed out after ${timeoutMs}ms`);
            err.name = 'TimeoutError';
            setTimeout(() => reject(err), timeoutMs);
        }),
    ]);

const normalizeGeminiHistory = (chatHistory = []) =>
    (chatHistory || []).map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : msg.role || 'user',
        parts: Array.isArray(msg.parts) ? msg.parts : [{ text: String(msg.content || msg.text || '') }],
    }));

const FALLBACK_MODELS = ['gemini-3.1-flash-lite', 'gemini-3-flash-preview', 'gemini-3.5-flash-lite'];

exports.invoke = async ({
    apiKey,
    model = 'gemini-3.1-flash-lite',
    systemPrompt = '',
    chatHistory = [],
    userMessage = '',
    maxTokens = 2048,
    timeoutMs = 30000,
    jsonMode = false,
}) => {
    const genAI = new GoogleGenerativeAI(apiKey);
    const history = normalizeGeminiHistory(chatHistory);

    const runChat = async (targetModelId) => {
        const targetModel = genAI.getGenerativeModel({ model: targetModelId });
        const generationConfig = { maxOutputTokens: maxTokens };
        if (jsonMode) {
            generationConfig.responseMimeType = 'application/json';
        }
        const chat = targetModel.startChat({
            history,
            generationConfig,
        });
        const prompt = systemPrompt
            ? `SYSTEM INSTRUCTION:\n${systemPrompt}\n\n${userMessage}`
            : userMessage;
        const result = await callWithTimeout(chat.sendMessage(prompt), timeoutMs);
        const response = result.response;
        const usageMeta = response.usageMetadata || null;
        return {
            text: response.text(),
            modelUsed: targetModelId,
            usage: usageMeta
                ? {
                    promptTokens: usageMeta.promptTokenCount ?? null,
                    completionTokens: usageMeta.candidatesTokenCount ?? null,
                    totalTokens: usageMeta.totalTokenCount ?? null,
                }
                : null,
        };
    };

    const candidates = [model, ...FALLBACK_MODELS.filter((m) => m !== model)];
    let lastErr = null;
    for (const targetModelId of candidates) {
        try {
            return await runChat(targetModelId);
        } catch (err) {
            lastErr = err;
            const msg = String(err?.message || '');
            const shouldFallback = msg.includes('404') || err?.name === 'TimeoutError';
            if (!shouldFallback) throw err;
        }
    }
    throw lastErr;
};
