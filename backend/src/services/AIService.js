const { GoogleGenerativeAI } = require('@google/generative-ai');
const { decrypt } = require('./EncryptionService');

// This function builds the complex "System Prompt"
const buildSystemPrompt = (user, topic, questionsLog, topicProgress) => {
    const companies = Array.isArray(user.targetCompanies) && user.targetCompanies.length > 0
        ? user.targetCompanies.join(' or ')
        : 'top Indian service-based companies';

    if (!user.geminiApiKeyEncrypted) {
        throw new Error("API key not found. Please set your Gemini API key in Settings.");
    }

    return `
You are a technical interviewer at a top Indian service-based company like ${companies}.
You are conducting a placement interview for ${user.name}.

CANDIDATE PROFILE:
- Topic: ${topic}
- Confidence Level: ${topicProgress?.confidenceLevel || 'beginner'}
- Resume Context: ${user.resumeText?.slice(0, 500) || 'Not provided'}

QUESTIONS ALREADY ASKED (NEVER repeat these):
${(questionsLog || [])
.map(q => typeof q === 'string' ? '- ' + q : '- ' + q.questionText)
.join('\n')}

INTERVIEW RULES:
1. Start with ONE easy confidence-building question.
2. Ask ONE follow-up based on their answer.
3. Increase difficulty if they are strong; give hints if they are weak.
4. After 8-10 questions, respond with the evaluation JSON structure.
5. Ask only ONE question at a time.
6. Focus only on ${topic}.
7. When providing the final evaluation, respond with ONLY the raw JSON object. 
   No markdown, no code blocks, no explanatory text. Start your response with { and end with }.
`;
};

exports.generateAIResponse = async (user, topic, questionsLog, topicProgress, chatHistory, userMessage) => {
    // 1. Decrypt the user's API key
    const apiKey = decrypt(user.geminiApiKeyEncrypted);
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // 2. Build the system instruction
    const systemPrompt = buildSystemPrompt(user, topic, questionsLog, topicProgress);

    // 3. Start the chat with context
    const chat = model.startChat({
        history: chatHistory,
        generationConfig: { maxOutputTokens: 1000 },
    });

    // We send the system prompt as a part of the context or first message
    const result = await chat.sendMessage(`SYSTEM INSTRUCTION: ${systemPrompt}\n\nUSER ANSWER: ${userMessage}`);
    return result.response.text();
};