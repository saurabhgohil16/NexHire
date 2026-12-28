const mongoose = require('mongoose');
const Session = require('../models/Session');
const User = require('../models/User');
const QuestionsLog = require('../models/QuestionsLog');
const AIService = require('../services/AIService');
const TopicsProgress = require('../models/TopicsProgress');

const ALLOWED_SUBJECTS = ['DSA', 'OS', 'DBMS', 'CN', 'OOP', 'HR'];
const ALLOWED_TYPES = ['technical', 'hr', 'behavioral', 'mixed'];
const ALLOWED_DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
const ALLOWED_COUNTS = [5, 10, 15];

const getConfidenceLevel = (avgScore) => {
    if (avgScore >= 8) return 'strong';
    if (avgScore >= 6) return 'intermediate';
    if (avgScore > 0) return 'beginner';
    return 'not-started';
};

/**
 * Safely compute a running average and update TopicsProgress without overwriting historical averages.
 */
const recordTopicScore = async (userId, topic, subject, rawScore) => {
    const score = Number(rawScore);
    if (!Number.isFinite(score) || score < 0 || score > 10) {
        return null;
    }

    const existing = await TopicsProgress.findOne({ userId, topic });
    if (!existing) {
        return TopicsProgress.create({
            userId,
            subject,
            topic,
            totalSessionsCompleted: 1,
            averageScore: Number(score.toFixed(2)),
            lastPracticed: new Date(),
            confidenceLevel: getConfidenceLevel(score),
            scoreHistory: [{ date: new Date(), score }],
        });
    }

    const prevCount = Math.max(0, existing.totalSessionsCompleted || 0);
    const prevAvg = Number.isFinite(existing.averageScore) ? existing.averageScore : 0;
    const newCount = prevCount + 1;
    const newAvg = Number((((prevAvg * prevCount) + score) / newCount).toFixed(2));

    existing.subject = existing.subject || subject;
    existing.totalSessionsCompleted = newCount;
    existing.averageScore = newAvg;
    existing.lastPracticed = new Date();
    existing.confidenceLevel = getConfidenceLevel(newAvg);
    existing.scoreHistory.push({ date: new Date(), score });
    if (existing.scoreHistory.length > 10) {
        existing.scoreHistory = existing.scoreHistory.slice(-10);
    }

    await existing.save();
    return existing;
};

/**
 * Normalize AI evaluation JSON into a consistent backward-compatible shape.
 */
const normalizeEvaluation = (rawEval, fallbackOverall = 0) => {
    const clamp = (v, fb = 0) => {
        const n = Number(v);
        if (!Number.isFinite(n)) return fb;
        return Math.min(10, Math.max(0, Number(n.toFixed(1))));
    };

    const strArr = (val) =>
        Array.isArray(val) ? val.map((x) => String(x).trim()).filter(Boolean) : [];

    const overall = clamp(rawEval?.overall, fallbackOverall);
    const scores = Array.isArray(rawEval?.scores)
        ? rawEval.scores.map((s) => ({
              question: String(s?.question || ''),
              score: clamp(s?.score, 0),
              feedback: String(s?.feedback || ''),
              strengths: strArr(s?.strengths),
              missingPoints: strArr(s?.missingPoints),
              improvement: String(s?.improvement || ''),
              modelAnswer: String(s?.modelAnswer || ''),
          }))
        : [];

    return {
        type: 'evaluation',
        overall,
        technicalScore: rawEval?.technicalScore !== undefined ? clamp(rawEval.technicalScore, overall) : null,
        communicationScore:
            rawEval?.communicationScore !== undefined ? clamp(rawEval.communicationScore, overall) : null,
        relevanceScore: rawEval?.relevanceScore !== undefined ? clamp(rawEval.relevanceScore, overall) : null,
        strengths: strArr(rawEval?.strengths),
        weakAreas: strArr(rawEval?.weakAreas),
        improve: strArr(rawEval?.improve),
        recommendedTopics: strArr(rawEval?.recommendedTopics),
        nextSteps: strArr(rawEval?.nextSteps),
        scores,
    };
};

/**
 * Fetch a session and verify ownership. Returns { session } or { status, message }.
 */
const loadAuthorizedSession = async (sessionId, userId) => {
    if (!mongoose.Types.ObjectId.isValid(sessionId)) {
        return { status: 400, message: 'Invalid session ID' };
    }

    const session = await Session.findById(sessionId);
    if (!session) {
        return { status: 404, message: 'Session not found' };
    }

    if (String(session.userId) !== String(userId)) {
        return { status: 403, message: 'Not authorized to access this session' };
    }

    return { session };
};

// @desc    Start a new configurable interview session
// @route   POST /api/session/start
exports.startSession = async (req, res) => {
    try {
        const topic = String(req.body.topic || '').trim();
        const subject = String(req.body.subject || '').trim().toUpperCase();
        const role = String(req.body.role || 'Software Engineer').trim().slice(0, 80);
        const interviewType = ALLOWED_TYPES.includes(req.body.interviewType)
            ? req.body.interviewType
            : 'technical';
        const difficulty = ALLOWED_DIFFICULTIES.includes(req.body.difficulty)
            ? req.body.difficulty
            : 'intermediate';
        const rawCount = Number(req.body.questionCount);
        const questionCountTarget = ALLOWED_COUNTS.includes(rawCount) ? rawCount : 8;
        const rawTopics = Array.isArray(req.body.topics)
            ? req.body.topics.map((t) => String(t).trim()).filter(Boolean)
            : [];
        // Deduplicate while preserving user selection order; fall back to primary topic
        const seenTopics = new Set();
        const topics = [];
        for (const t of rawTopics.length > 0 ? rawTopics : [topic]) {
            const key = t.toLowerCase();
            if (!seenTopics.has(key) && topics.length < 20) {
                seenTopics.add(key);
                topics.push(t);
            }
        }
        const topicDistribution = ['balanced', 'weighted', 'sequential'].includes(req.body.topicDistribution)
            ? req.body.topicDistribution
            : 'balanced';
        const jobDescription = String(req.body.jobDescription || '').trim().slice(0, 2000);
        const customInstructions = String(req.body.customInstructions || '').trim().slice(0, 600);
        const provider = req.body.provider || null;

        if (!topic || !ALLOWED_SUBJECTS.includes(subject)) {
            return res.status(400).json({
                success: false,
                message: 'Valid topic and subject are required',
            });
        }

        // Load server-only full user doc so BYOK keys can be decrypted inside AIService
        const [fullUser, history, topicProgress] = await Promise.all([
            User.findById(req.user._id),
            QuestionsLog.find({ userId: req.user._id, topic }).select('questionText'),
            TopicsProgress.findOne({ userId: req.user._id, topic }),
        ]);

        const config = {
            role,
            interviewType,
            difficulty,
            questionCountTarget,
            topics,
            topicDistribution,
            currentQuestionNumber: 1,
            jobDescription,
            customInstructions,
        };

        const aiResult = await AIService.generateAIResponseWithMeta(
            fullUser || req.user,
            topic,
            history,
            topicProgress || {},
            [],
            "Hello, I'm ready to begin the interview.",
            provider,
            config
        );

        const session = await Session.create({
            userId: req.user._id,
            topic,
            subject,
            role,
            interviewType,
            difficulty,
            questionCountTarget,
            topics,
            topicDistribution,
            jobDescription,
            customInstructions,
            providerUsed: aiResult.provider || '',
            currentQuestion: aiResult.text,
            status: 'in-progress',
        });

        await QuestionsLog.create({
            userId: req.user._id,
            topic,
            questionText: aiResult.text,
        });

        return res.status(201).json({
            sessionId: session._id,
            question: aiResult.text,
            questionNumber: 1,
            targetQuestions: questionCountTarget,
            topics,
            topicDistribution,
            role,
            interviewType,
            difficulty,
        });
    } catch (error) {
        console.error('[SessionController] startSession Error:', error.message);
        const status = [401, 403, 429, 503].includes(error.statusCode) ? error.statusCode : 500;
        return res.status(status).json({
            success: false,
            message:
                status !== 500
                    ? error.message
                    : 'Failed to start interview session. Please verify your AI provider configuration.',
        });
    }
};

// @desc    Submit an answer and get next question or structured evaluation
// @route   POST /api/session/answer
exports.answerSession = async (req, res) => {
    try {
        const { sessionId, questionText, userAnswer } = req.body;
        const user = req.user;

        const authResult = await loadAuthorizedSession(sessionId, user._id);
        if (!authResult.session) {
            return res.status(authResult.status).json({
                success: false,
                message: authResult.message,
            });
        }

        const session = authResult.session;
        if (session.status !== 'in-progress') {
            return res.status(409).json({
                success: false,
                message: `Cannot answer a session with status "${session.status}"`,
            });
        }

        // Prevent accidental duplicate submission of the exact same question back-to-back
        const lastTurn = session.questionsAsked[session.questionsAsked.length - 1];
        if (lastTurn && String(lastTurn.questionText || '').trim() === String(questionText || '').trim()) {
            return res.status(409).json({
                success: false,
                message: 'This question has already been answered.',
            });
        }

        // Reconstruct conversation history (strict User-Model ordering)
        const chatHistory = [
            { role: 'user', parts: [{ text: 'I am ready to start the interview.' }] },
            { role: 'model', parts: [{ text: 'Understood. I will now begin the interview.' }] },
        ];

        session.questionsAsked.forEach((q) => {
            chatHistory.push({ role: 'user', parts: [{ text: 'Please proceed.' }] });
            chatHistory.push({ role: 'model', parts: [{ text: q.questionText }] });
            chatHistory.push({ role: 'user', parts: [{ text: q.userAnswer }] });
        });

        chatHistory.push({ role: 'model', parts: [{ text: questionText }] });

        const targetCount = session.questionCountTarget || 8;
        const answeredAfterThis = session.questionsAsked.length + 1;
        const isLastQuestion = answeredAfterThis >= targetCount;

        const aiPrompt = isLastQuestion
            ? `${userAnswer}\n\nThat was question ${answeredAfterThis} of ${targetCount} (the final question). Provide the complete final evaluation in the exact JSON schema requested in the system instructions.`
            : userAnswer;

        const fullUser = await User.findById(user._id);
        const config = {
            role: session.role,
            interviewType: session.interviewType,
            difficulty: session.difficulty,
            questionCountTarget: targetCount,
            topics: Array.isArray(session.topics) && session.topics.length > 0 ? session.topics : [session.topic],
            topicDistribution: session.topicDistribution || 'balanced',
            currentQuestionNumber: answeredAfterThis + 1,
            jobDescription: session.jobDescription,
            customInstructions: session.customInstructions,
            ...(isLastQuestion ? { task: 'interview_evaluation', jsonMode: true, maxTokens: 4096 } : {}),
        };

        const aiResult = await AIService.generateAIResponseWithMeta(
            fullUser || user,
            session.topic,
            session.questionsAsked.map((q) => q.questionText),
            {},
            chatHistory,
            aiPrompt,
            session.providerUsed || null,
            config
        );

        session.questionsAsked.push({
            questionText,
            userAnswer,
            timestamp: new Date(),
        });

        const aiResponse = aiResult.text;

        const parseEvaluationJson = (rawText) => {
            const cleaned = String(rawText || '')
                .replace(/```json\s*/gi, '')
                .replace(/```\s*/g, '')
                .trim();
            const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error('No JSON object found in AI response');
            try {
                return JSON.parse(jsonMatch[0]);
            } catch {
                // Tolerate harmless trailing commas emitted by some models
                const repaired = jsonMatch[0].replace(/,\s*([}\]])/g, '$1');
                return JSON.parse(repaired);
            }
        };

        if (isLastQuestion || aiResponse.includes('"overall"')) {
            try {
                let parsed;
                try {
                    parsed = parseEvaluationJson(aiResponse);
                } catch (firstErr) {
                    if (!isLastQuestion) throw firstErr;
                    const retryResult = await AIService.generateAIResponseWithMeta(
                        fullUser || user,
                        session.topic,
                        session.questionsAsked.map((q) => q.questionText),
                        {},
                        chatHistory,
                        `${aiPrompt}\n\nIMPORTANT: Return ONLY a single valid JSON object matching the FINAL EVALUATION JSON SCHEMA. No markdown fences, no extra text, and keep each feedback/modelAnswer concise.`,
                        aiResult.provider || session.providerUsed || null,
                        { ...config, task: 'interview_evaluation', jsonMode: true, maxTokens: 4096 }
                    );
                    parsed = parseEvaluationJson(retryResult.text);
                }
                const evaluation = normalizeEvaluation(parsed, 0);

                // Merge per-question scores/details back into questionsAsked
                evaluation.scores.forEach((s, idx) => {
                    if (session.questionsAsked[idx]) {
                        session.questionsAsked[idx].score = s.score;
                        session.questionsAsked[idx].aiFeedback = s.feedback;
                        session.questionsAsked[idx].strengths = s.strengths;
                        session.questionsAsked[idx].missingPoints = s.missingPoints;
                        session.questionsAsked[idx].improvement = s.improvement;
                        session.questionsAsked[idx].modelAnswer = s.modelAnswer;
                    }
                });

                session.overallScore = evaluation.overall;
                session.improvementAreas = evaluation.improve || [];
                session.evaluation = evaluation;
                session.currentQuestion = '';
                session.status = 'completed';
                session.completedAt = new Date();
                session.durationSeconds = Math.max(
                    0,
                    Math.floor((session.completedAt.getTime() - new Date(session.createdAt).getTime()) / 1000)
                );
                if (aiResult.provider) session.providerUsed = aiResult.provider;
                await session.save();

                if (Number.isFinite(evaluation.overall)) {
                    await recordTopicScore(user._id, session.topic, session.subject, evaluation.overall);
                }

                return res.json({
                    type: 'evaluation',
                    sessionId: session._id,
                    data: evaluation,
                });
            } catch (parseErr) {
                console.error('[SessionController] Evaluation parse failed:', parseErr.message);
                return res.status(502).json({
                    success: false,
                    message: 'AI returned a malformed evaluation. Please try submitting again.',
                });
            }
        }

        await QuestionsLog.create({
            userId: user._id,
            topic: session.topic,
            questionText: aiResponse,
        });

        session.currentQuestion = aiResponse;
        await session.save();
        return res.json({
            type: 'question',
            content: aiResponse,
            questionNumber: answeredAfterThis + 1,
            targetQuestions: targetCount,
        });
    } catch (error) {
        console.error('[SessionController] answerSession Error:', error.message);
        const status = [401, 403, 429, 503].includes(error.statusCode) ? error.statusCode : 500;
        return res.status(status).json({
            success: false,
            message: status !== 500 ? error.message : 'Error processing interview answer',
        });
    }
};

// @desc    End, pause, or abandon a session
// @route   POST /api/session/end
exports.endSession = async (req, res) => {
    try {
        const { sessionId, abandoned, pause, evaluation, durationSeconds } = req.body;

        const authResult = await loadAuthorizedSession(sessionId, req.user._id);
        if (!authResult.session) {
            return res.status(authResult.status).json({
                success: false,
                message: authResult.message,
            });
        }

        const session = authResult.session;
        const alreadyCompleted = session.status === 'completed';
        const safeClientDuration =
            Number.isFinite(Number(durationSeconds)) && Number(durationSeconds) >= 0
                ? Math.min(86400, Math.floor(Number(durationSeconds)))
                : null;

        if (pause) {
            if (session.status === 'in-progress' && safeClientDuration !== null) {
                session.durationSeconds = Math.max(session.durationSeconds || 0, safeClientDuration);
                await session.save();
            }
            return res.json({
                success: true,
                status: session.status,
                durationSeconds: session.durationSeconds || 0,
                message: 'Session saved for later',
            });
        }

        if (abandoned) {
            if (!alreadyCompleted) {
                session.status = 'abandoned';
                session.durationSeconds =
                    safeClientDuration !== null
                        ? Math.max(session.durationSeconds || 0, safeClientDuration)
                        : session.durationSeconds || 0;
                await session.save();
            }
            return res.json({ success: true, message: `Session marked as ${session.status}` });
        }

        if (alreadyCompleted) {
            return res.json({ success: true, message: 'Session already completed' });
        }

        session.status = 'completed';
        session.completedAt = new Date();
        session.durationSeconds =
            safeClientDuration !== null
                ? Math.max(session.durationSeconds || 0, safeClientDuration)
                : session.durationSeconds ||
                  Math.max(
                      0,
                      Math.floor((session.completedAt.getTime() - new Date(session.createdAt).getTime()) / 1000)
                  );

        if (evaluation && Number.isFinite(Number(evaluation.overall))) {
            const normalized = normalizeEvaluation(evaluation, 0);
            session.overallScore = normalized.overall;
            session.improvementAreas = normalized.improve || [];
            session.evaluation = normalized;
            await recordTopicScore(req.user._id, session.topic, session.subject, normalized.overall);
        }

        await session.save();
        return res.json({ success: true, message: `Session marked as ${session.status}` });
    } catch (error) {
        console.error('[SessionController] endSession Error:', error.message);
        return res.status(500).json({ success: false, message: 'Error ending session' });
    }
};

// @desc    Delete an interview session (owner-only)
// @route   DELETE /api/session/:id
exports.deleteSession = async (req, res) => {
    try {
        const authResult = await loadAuthorizedSession(req.params.id, req.user._id);
        if (!authResult.session) {
            return res.status(authResult.status).json({
                success: false,
                message: authResult.message,
            });
        }

        await Session.deleteOne({ _id: authResult.session._id, userId: req.user._id });
        return res.json({ success: true, message: 'Interview session deleted' });
    } catch (error) {
        console.error('[SessionController] deleteSession Error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to delete interview session' });
    }
};

// @desc    Get authenticated user's most recent in-progress session with full Q&A
// @route   GET /api/session/active
exports.getActiveSession = async (req, res) => {
    try {
        const s = await Session.findOne({ userId: req.user._id, status: 'in-progress' })
            .sort({ createdAt: -1 });

        if (!s) {
            return res.json({ session: null });
        }

        return res.json({
            session: {
                id: s._id,
                topic: s.topic,
                subject: s.subject,
                topics: Array.isArray(s.topics) && s.topics.length > 0 ? s.topics : [s.topic],
                topicDistribution: s.topicDistribution || 'balanced',
                role: s.role || 'Software Engineer',
                interviewType: s.interviewType || 'technical',
                difficulty: s.difficulty || 'beginner',
                questionCountTarget: s.questionCountTarget || 8,
                currentQuestion: s.currentQuestion || '',
                durationSeconds: s.durationSeconds || 0,
                questionsAsked: (s.questionsAsked || []).map((q) => ({
                    questionText: q.questionText || '',
                    userAnswer: q.userAnswer || '',
                    timestamp: q.timestamp || s.createdAt,
                })),
                status: s.status,
                createdAt: s.createdAt,
            },
        });
    } catch (error) {
        console.error('[SessionController] getActiveSession Error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load active session' });
    }
};

// @desc    Get authenticated user's interview history
// @route   GET /api/session/history
exports.getSessionHistory = async (req, res) => {
    try {
        const sessions = await Session.find({ userId: req.user._id })
            .select(
                'topic subject role interviewType difficulty questionCountTarget topics topicDistribution overallScore status durationSeconds createdAt completedAt questionsAsked'
            )
            .sort({ createdAt: -1 })
            .limit(50);

        const formatted = sessions.map((s) => ({
            id: s._id,
            topic: s.topic,
            subject: s.subject,
            topics: Array.isArray(s.topics) && s.topics.length > 0 ? s.topics : [s.topic],
            topicDistribution: s.topicDistribution || 'balanced',
            role: s.role || 'Software Engineer',
            interviewType: s.interviewType || 'technical',
            difficulty: s.difficulty || 'beginner',
            questionCountTarget: s.questionCountTarget || 8,
            questionsAnswered: Array.isArray(s.questionsAsked) ? s.questionsAsked.length : 0,
            overallScore: s.overallScore || 0,
            status: s.status,
            durationSeconds: s.durationSeconds || 0,
            createdAt: s.createdAt,
            completedAt: s.completedAt || null,
        }));

        return res.json({ sessions: formatted });
    } catch (error) {
        console.error('[SessionController] getSessionHistory Error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load interview history' });
    }
};

// @desc    Get full session detail & evaluation (owner-only)
// @route   GET /api/session/:id
exports.getSessionById = async (req, res) => {
    try {
        const authResult = await loadAuthorizedSession(req.params.id, req.user._id);
        if (!authResult.session) {
            return res.status(authResult.status).json({
                success: false,
                message: authResult.message,
            });
        }

        const s = authResult.session;

        // Backward-compatible evaluation object for older sessions without `session.evaluation`
        const evaluation =
            s.evaluation ||
            (s.status === 'completed'
                ? {
                      type: 'evaluation',
                      overall: s.overallScore || 0,
                      technicalScore: null,
                      communicationScore: null,
                      relevanceScore: null,
                      strengths: [],
                      weakAreas: [],
                      improve: s.improvementAreas || [],
                      recommendedTopics: [],
                      nextSteps: [],
                      scores: (s.questionsAsked || []).map((q) => ({
                          question: q.questionText || '',
                          score: Number.isFinite(q.score) ? q.score : 0,
                          feedback: q.aiFeedback || '',
                          strengths: q.strengths || [],
                          missingPoints: q.missingPoints || [],
                          improvement: q.improvement || '',
                          modelAnswer: q.modelAnswer || '',
                      })),
                  }
                : null);

        return res.json({
            session: {
                id: s._id,
                topic: s.topic,
                subject: s.subject,
                topics: Array.isArray(s.topics) && s.topics.length > 0 ? s.topics : [s.topic],
                topicDistribution: s.topicDistribution || 'balanced',
                role: s.role || 'Software Engineer',
                interviewType: s.interviewType || 'technical',
                difficulty: s.difficulty || 'beginner',
                questionCountTarget: s.questionCountTarget || 8,
                overallScore: s.overallScore || 0,
                status: s.status,
                durationSeconds: s.durationSeconds || 0,
                currentQuestion: s.currentQuestion || '',
                questionsAsked: (s.questionsAsked || []).map((q) => ({
                    questionText: q.questionText || '',
                    userAnswer: q.userAnswer || '',
                    score: Number.isFinite(q.score) ? q.score : null,
                    aiFeedback: q.aiFeedback || '',
                    timestamp: q.timestamp || s.createdAt,
                })),
                createdAt: s.createdAt,
                completedAt: s.completedAt || null,
                evaluation,
            },
        });
    } catch (error) {
        console.error('[SessionController] getSessionById Error:', error.message);
        return res.status(500).json({ success: false, message: 'Failed to load interview session' });
    }
};

exports._helpers = { recordTopicScore, getConfidenceLevel, normalizeEvaluation };
