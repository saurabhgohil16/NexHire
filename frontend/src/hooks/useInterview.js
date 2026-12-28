import { useState, useCallback, useRef } from 'react';
import axiosInstance from '@/api/axiosInstance';

export const SESSION_STATUS = Object.freeze({
  IDLE: 'idle',
  STARTING: 'starting',
  IN_PROGRESS: 'in_progress',
  EVALUATING: 'evaluating',
  COMPLETED: 'completed',
  ERROR: 'error',
});

const ACTIVE_SESSION_KEY = 'nexhire_active_interview_id';

const hydrateSessionHistory = (session) => {
  const history = [];
  const asked = Array.isArray(session?.questionsAsked) ? session.questionsAsked : [];
  for (const q of asked) {
    if (q.questionText) {
      history.push({ role: 'ai', text: q.questionText, timestamp: q.timestamp || session.createdAt });
    }
    if (q.userAnswer) {
      history.push({ role: 'user', text: q.userAnswer, timestamp: q.timestamp || session.createdAt });
    }
  }
  if (session?.currentQuestion) {
    const last = history[history.length - 1];
    if (!last || last.role !== 'ai' || last.text !== session.currentQuestion) {
      history.push({ role: 'ai', text: session.currentQuestion, timestamp: new Date() });
    }
  }
  return history;
};

const useInterview = () => {
  const [status, setStatus] = useState(SESSION_STATUS.IDLE);
  const [sessionId, setSessionId] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [questionNumber, setQuestionNumber] = useState(0);
  const [targetQuestions, setTargetQuestions] = useState(5);
  const [evaluation, setEvaluation] = useState(null);
  const [error, setError] = useState(null);
  const [isAnswerLoading, setIsAnswerLoading] = useState(false);
  const [conversationHistory, setConversationHistory] = useState([]);

  const [sessionTopic, setSessionTopic] = useState('');
  const [sessionSubject, setSessionSubject] = useState('');
  const [sessionMeta, setSessionMeta] = useState({
    role: 'Software Engineer',
    interviewType: 'technical',
    difficulty: 'intermediate',
    topics: [],
    topicDistribution: 'balanced',
  });
  const [startTime, setStartTime] = useState(null);
  const [elapsedBaseSeconds, setElapsedBaseSeconds] = useState(0);
  const [lastFailedAnswer, setLastFailedAnswer] = useState(null);

  const sessionIdRef = useRef(null);
  const submittingRef = useRef(false);

  const addToHistory = useCallback((role, text) => {
    setConversationHistory((prev) => [...prev, { role, text, timestamp: new Date() }]);
  }, []);

  /**
   * Accepts either (topic, subject, options) for backward compatibility.
   */
  const startSession = useCallback(
    async (topic, subject, options = {}) => {
      if (status !== SESSION_STATUS.IDLE && status !== SESSION_STATUS.ERROR) {
        return null;
      }

      setStatus(SESSION_STATUS.STARTING);
      setError(null);
      setConversationHistory([]);
      setQuestionNumber(0);
      setEvaluation(null);

      const payload = {
        topic,
        subject,
        role: options.role || 'Software Engineer',
        interviewType: options.interviewType || 'technical',
        difficulty: options.difficulty || 'intermediate',
        questionCount: options.questionCount || 5,
        topics: Array.isArray(options.topics) && options.topics.length ? options.topics : [topic],
        topicDistribution: options.topicDistribution || 'balanced',
        jobDescription: options.jobDescription || '',
        customInstructions: options.customInstructions || '',
      };

      try {
        const res = await axiosInstance.post('/session/start', payload);
        const {
          sessionId: id,
          question: firstQuestion,
          targetQuestions: srvTarget,
          role,
          interviewType,
          difficulty,
          topics: srvTopics,
          topicDistribution: srvDist,
        } = res.data;

        setSessionId(id);
        sessionIdRef.current = id;
        try {
          sessionStorage.setItem(ACTIVE_SESSION_KEY, String(id));
        } catch {
          // ignore storage errors
        }
        setSessionTopic(topic);
        setSessionSubject(subject);
        setSessionMeta({
          role: role || payload.role,
          interviewType: interviewType || payload.interviewType,
          difficulty: difficulty || payload.difficulty,
          topics: Array.isArray(srvTopics) && srvTopics.length ? srvTopics : payload.topics,
          topicDistribution: srvDist || payload.topicDistribution,
        });
        setTargetQuestions(srvTarget || payload.questionCount);
        setStartTime(new Date());
        setElapsedBaseSeconds(0);
        setCurrentQuestion(firstQuestion);
        setQuestionNumber(1);
        addToHistory('ai', firstQuestion);
        setStatus(SESSION_STATUS.IN_PROGRESS);

        return firstQuestion;
      } catch (err) {
        const message =
          err.response?.data?.message ||
          'Failed to start session. Check your API key in Settings.';
        setError(message);
        setStatus(SESSION_STATUS.ERROR);
        throw err;
      }
    },
    [status, addToHistory]
  );

  const resumeActiveSession = useCallback(async (sessionIdOverride = null) => {
    setStatus(SESSION_STATUS.STARTING);
    setError(null);
    setEvaluation(null);

    try {
      const targetId =
        sessionIdOverride ||
        (() => {
          try {
            return sessionStorage.getItem(ACTIVE_SESSION_KEY) || null;
          } catch {
            return null;
          }
        })();

      let session = null;
      if (targetId) {
        try {
          const res = await axiosInstance.get(`/session/${targetId}`);
          if (res.data?.session && res.data.session.status === 'in-progress') {
            session = res.data.session;
          }
        } catch {
          // Fall back to /session/active
        }
      }

      if (!session) {
        const res = await axiosInstance.get('/session/active');
        session = res.data?.session || null;
      }

      if (!session) {
        try {
          sessionStorage.removeItem(ACTIVE_SESSION_KEY);
        } catch {
          // ignore
        }
        setStatus(SESSION_STATUS.IDLE);
        return null;
      }

      const history = hydrateSessionHistory(session);
      const answeredCount = Array.isArray(session.questionsAsked) ? session.questionsAsked.length : 0;

      setSessionId(session.id);
      sessionIdRef.current = session.id;
      try {
        sessionStorage.setItem(ACTIVE_SESSION_KEY, String(session.id));
      } catch {
        // ignore
      }
      setSessionTopic(session.topic);
      setSessionSubject(session.subject);
      setSessionMeta({
        role: session.role || 'Software Engineer',
        interviewType: session.interviewType || 'technical',
        difficulty: session.difficulty || 'intermediate',
        topics: Array.isArray(session.topics) && session.topics.length ? session.topics : [session.topic],
        topicDistribution: session.topicDistribution || 'balanced',
      });
      setTargetQuestions(session.questionCountTarget || 8);
      setQuestionNumber(answeredCount + (session.currentQuestion ? 1 : 0));
      setCurrentQuestion(session.currentQuestion || '');
      setConversationHistory(history);
      setElapsedBaseSeconds(Math.max(0, Number(session.durationSeconds) || 0));
      setStartTime(new Date());
      setStatus(SESSION_STATUS.IN_PROGRESS);
      return session;
    } catch {
      setStatus(SESSION_STATUS.IDLE);
      return null;
    }
  }, []);

  const submitAnswer = useCallback(
    async (answer) => {
      if (status !== SESSION_STATUS.IN_PROGRESS) return null;
      if (!answer.trim()) return null;
      if (submittingRef.current || isAnswerLoading) return null;

      submittingRef.current = true;
      setIsAnswerLoading(true);
      setError(null);
      setLastFailedAnswer(null);
      addToHistory('user', answer);

      try {
        const res = await axiosInstance.post('/session/answer', {
          sessionId: sessionIdRef.current,
          questionText: currentQuestion,
          userAnswer: answer,
        });

        const data = res.data;

        if (data.type === 'evaluation') {
          setStatus(SESSION_STATUS.EVALUATING);
          setEvaluation(data.data);
          try {
            sessionStorage.removeItem(ACTIVE_SESSION_KEY);
          } catch {
            // ignore
          }
          addToHistory(
            'ai',
            "Great job completing the interview. I've prepared your detailed evaluation."
          );
          setStatus(SESSION_STATUS.COMPLETED);
          return { type: 'evaluation', evaluation: data.data, sessionId: data.sessionId || sessionIdRef.current };
        }

        const nextQuestion = data.content;
        setCurrentQuestion(nextQuestion);
        setQuestionNumber(data.questionNumber || ((n) => n + 1));
        if (data.targetQuestions) setTargetQuestions(data.targetQuestions);
        addToHistory('ai', nextQuestion);
        return { type: 'question', question: nextQuestion };
      } catch (err) {
        const message =
          err.response?.data?.message || 'Failed to submit answer. Please try again.';
        setError(message);
        setLastFailedAnswer(answer);
        setConversationHistory((prev) => prev.slice(0, -1));
        throw err;
      } finally {
        submittingRef.current = false;
        setIsAnswerLoading(false);
      }
    },
    [status, isAnswerLoading, currentQuestion, addToHistory]
  );

  const resetSession = useCallback(() => {
    setStatus(SESSION_STATUS.IDLE);
    setSessionId(null);
    sessionIdRef.current = null;
    submittingRef.current = false;
    try {
      sessionStorage.removeItem(ACTIVE_SESSION_KEY);
    } catch {
      // ignore
    }
    setCurrentQuestion('');
    setQuestionNumber(0);
    setEvaluation(null);
    setError(null);
    setConversationHistory([]);
    setSessionTopic('');
    setSessionSubject('');
    setStartTime(null);
    setElapsedBaseSeconds(0);
    setLastFailedAnswer(null);
    setIsAnswerLoading(false);
  }, []);

  const pauseSession = useCallback(
    async (durationSeconds = 0) => {
      const activeId = sessionIdRef.current;
      if (!activeId) {
        resetSession();
        return;
      }
      try {
        await axiosInstance.post('/session/end', {
          sessionId: activeId,
          pause: true,
          durationSeconds: Math.max(0, Math.floor(Number(durationSeconds) || 0)),
        });
      } catch (e) {
        console.error('Pause session error:', e);
      }
      resetSession();
    },
    [resetSession]
  );

  const abandonSession = useCallback(async (durationSeconds = 0) => {
    const activeId = sessionIdRef.current;
    if (!activeId) return;
    try {
      await axiosInstance.post('/session/end', {
        sessionId: activeId,
        abandoned: true,
        durationSeconds: Math.max(0, Math.floor(Number(durationSeconds) || 0)),
      });
    } catch (e) {
      console.error('Abandon session error:', e);
    }
    resetSession();
  }, [resetSession]);

  return {
    status,
    sessionId,
    currentQuestion,
    questionNumber,
    targetQuestions,
    evaluation,
    error,
    isAnswerLoading,
    conversationHistory,
    sessionTopic,
    sessionSubject,
    sessionMeta,
    startTime,
    elapsedBaseSeconds,
    lastFailedAnswer,
    startSession,
    resumeActiveSession,
    submitAnswer,
    pauseSession,
    abandonSession,
    resetSession,
  };
};

export default useInterview;
