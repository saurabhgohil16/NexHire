const Session = require('../models/Session');
const QuestionsLog = require('../models/QuestionsLog');
const AIService = require('../services/AIService');
const TopicsProgress = require('../models/TopicsProgress');

exports.startSession = async (req, res) => {
    try {
        const { topic, subject } = req.body;
        const user = req.user; // From protect middleware

        // 1. Get question history for this topic 
        const history = await QuestionsLog.find({ userId: user._id, topic }).select('questionText');

        // 2. Create the Session document
        const session = await Session.create({
            userId: user._id,
            topic,
            subject,
            status: 'in-progress'
        });

        // 3. Call AI for the first question 
        const aiResponse = await AIService.generateAIResponse(
            user,
            topic,
            history,
            {},
            [],
            "Hello, let's start the interview."
        );

        // 4. Log this first question so it's not repeated 
        await QuestionsLog.create({
            userId: user._id,
            topic,
            questionText: aiResponse
        });

        res.status(201).json({
            sessionId: session._id,
            question: aiResponse
        });

    } catch (error) {
        res.status(500).json({ message: 'Failed to start session', error: error.message });
    }
};

// @desc    Submit an answer and get next question or evaluation
// @route   POST /api/session/answer
exports.answerSession = async (req, res) => {
    try {
        const { sessionId, questionText, userAnswer } = req.body;
        const user = req.user;

        // 1. Fetch the session
        const session = await Session.findById(sessionId);
        if (!session) return res.status(404).json({ message: "Session not found" });

        // 2. RECONSTRUCT HISTORY (Strict User-Model-User order)
        let chatHistory = [
            { role: "user", parts: [{ text: "I am ready to start the technical interview." }] },
            { role: "model", parts: [{ text: "Understood. I will now begin the interview." }] }
        ];

        // Add previous turns from the database
        session.questionsAsked.forEach(q => {
            chatHistory.push({ role: "user", parts: [{ text: "What is your next question?" }] });
            chatHistory.push({ role: "model", parts: [{ text: q.questionText }] });
            chatHistory.push({ role: "user", parts: [{ text: q.userAnswer }] });
        });

        // The current question the AI asked is actually the start of a new 'model' turn
        chatHistory.push({ role: "model", parts: [{ text: questionText }] });

        // 3. Check if it's time to end (e.g., after 8 questions)
        const questionCount = session.questionsAsked.length;
        const isLastQuestion = questionCount >= 8;

        let aiPrompt = userAnswer;
        if (isLastQuestion) {
            aiPrompt = `USER ANSWER: ${userAnswer}. \n\n That was the last question. Now, provide the final evaluation in the exact JSON format requested in the system instructions.`;
        }

        // 4. Get AI Response
        const aiResponse = await AIService.generateAIResponse(
            user,
            session.topic,
            [],
            {},
            chatHistory,
            aiPrompt
        );

        // 5. Update Session Document (Push once)
        session.questionsAsked.push({
            questionText: questionText,
            userAnswer: userAnswer,
            timestamp: new Date()
        });

        // 6. Handle JSON Evaluation vs Next Question
        if (isLastQuestion || aiResponse.includes('"overall"')) {
            try {
                const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
                if (!jsonMatch) throw new Error("No JSON object found in AI response");

                const evaluation = JSON.parse(jsonMatch[0]);

                session.overallScore = evaluation.overall;
                session.improvementAreas = evaluation.improve || [];
                session.status = 'completed';
                await session.save();

                // Update TopicsProgress safely with subject included on insert
                await TopicsProgress.findOneAndUpdate(
                    { userId: user._id, topic: session.topic },
                    {
                        $inc: { totalSessionsCompleted: 1 },
                        $set: {
                            lastPracticed: new Date(),
                            averageScore: evaluation.overall,
                        },
                        $setOnInsert: {
                            subject: session.subject,
                            confidenceLevel: evaluation.overall >= 8 ? 'strong' : evaluation.overall >= 6 ? 'intermediate' : 'beginner'
                        },
                        $push: {
                            scoreHistory: {
                                $each: [{ date: new Date(), score: evaluation.overall }],
                                $slice: -10
                            }
                        }
                    },
                    { upsert: true }
                );

                return res.json({ type: 'evaluation', data: evaluation });

            } catch (e) {
                console.error("Evaluation parse failed:", e.message);
                console.error("Raw AI response:", aiResponse);
                return res.status(500).json({ 
                    message: 'AI returned malformed evaluation', 
                    raw: aiResponse 
                });
            }
        }

        // 7. If not finished, log the NEW question for future "no-repeat" memory
        await QuestionsLog.create({
            userId: user._id,
            topic: session.topic,
            questionText: aiResponse
        });

        await session.save();
        res.json({ type: 'question', content: aiResponse });

    } catch (error) {
        res.status(500).json({ message: 'Error processing answer', error: error.message });
    }
};

// @desc    End or abandon a session
// @route   POST /api/session/end
exports.endSession = async (req, res) => {
    try {
        const { sessionId, abandoned, evaluation } = req.body;
        const session = await Session.findById(sessionId);
        if (!session) return res.status(404).json({ message: 'Session not found' });

        if (abandoned) {
            session.status = 'abandoned';
        } else {
            session.status = 'completed';
            if (evaluation && evaluation.overall) {
                session.overallScore = evaluation.overall;
                session.improvementAreas = evaluation.improve || [];
            }
        }

        await session.save();
        res.json({ success: true, message: `Session marked as ${session.status}` });
    } catch (error) {
        res.status(500).json({ message: 'Error ending session', error: error.message });
    }
};