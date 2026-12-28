import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Volume2,
  VolumeX,
  ChevronLeft,
  AlertCircle,
  MessageSquare,
  Clock,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import useInterview, { SESSION_STATUS } from '@/hooks/useInterview';
import useSpeech from '@/hooks/useSpeech';
import PageWrapper from '@/components/layout/PageWrapper';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import AIThinkingStatus from '@/components/interview/AIThinkingStatus';
import {
  Badge,
  Card,
  IconButton,
  ProgressBar,
} from '@/components/ui/primitives';
import ThinkingModePromptBox from '@/components/ui/thinking-mode-prompt-box';
import SlitRiseText from '@/components/ui/slit-rise-text';
import SlitRiseCard from '@/components/ui/slit-rise-card';
import { cn } from '@/lib/utils';

const SessionTimer = ({ baseSeconds = 0, sessionStartTime, onTick }) => {
  const [elapsed, setElapsed] = useState(baseSeconds);

  useEffect(() => {
    if (!sessionStartTime) return undefined;
    const update = () => {
      const next =
        Math.max(0, Number(baseSeconds) || 0) +
        Math.max(0, Math.floor((Date.now() - sessionStartTime.getTime()) / 1000));
      setElapsed(next);
      onTick?.(next);
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [baseSeconds, sessionStartTime, onTick]);

  const hours = Math.floor(elapsed / 3600);
  const mins = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const secs = String(elapsed % 60).padStart(2, '0');

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted font-mono tabular-nums">
      <Clock size={13} className="text-subtle" />
      {hours > 0 ? `${hours}:${mins}:${secs}` : `${mins}:${secs}`}
    </span>
  );
};

/**
 * Separates an AI turn's lead-in/feedback commentary from its actual question so
 * students can spot the exact question immediately on a highlighted new line.
 */
function splitAiMessage(raw = '') {
  const text = String(raw || '').trim();
  if (!text) return { commentary: '', question: '' };

  // Split by line breaks first when the question sits on its own paragraph
  const qIndex = text.lastIndexOf('?');
  if (qIndex === -1) return { commentary: text, question: '' };

  const beforeQ = text.slice(0, qIndex + 1);
  // Find start of the final question sentence
  const boundaryMatch = Math.max(
    beforeQ.lastIndexOf('\n'),
    beforeQ.lastIndexOf('. '),
    beforeQ.lastIndexOf('! ')
  );

  if (boundaryMatch <= 0) {
    return { commentary: '', question: text };
  }

  const sepLen = beforeQ[boundaryMatch] === '\n' ? 1 : 2;
  const commentary = beforeQ.slice(0, boundaryMatch + (sepLen === 1 ? 0 : 1)).trim();
  const question = text.slice(boundaryMatch + sepLen).trim();

  return { commentary, question };
}

const ChatBubble = ({ role, text }) => {
  const isAI = role === 'ai';
  const parsed = isAI ? splitAiMessage(text) : { commentary: '', question: '' };

  return (
    <SlitRiseCard
      trigger="mount"
      y={12}
      className={cn('flex items-start gap-3 mb-4', !isAI && 'flex-row-reverse')}
    >
      <div
        className={cn(
          'w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 text-xs font-semibold',
          isAI
            ? 'bg-primary text-primary-foreground shadow-[0_6px_14px_-4px_rgb(var(--nh-primary)/0.45)]'
            : 'neu-raised-sm text-foreground'
        )}
      >
        {isAI ? <Sparkles size={14} /> : 'You'}
      </div>

      <div
        className={cn(
          'px-5 py-3.5 rounded-2xl max-w-[88%] text-sm leading-relaxed whitespace-pre-wrap',
          isAI
            ? 'neu-raised rounded-tl-sm text-foreground'
            : 'bg-primary text-primary-foreground rounded-tr-sm shadow-[0_8px_18px_-6px_rgb(var(--nh-primary)/0.45)]'
        )}
      >
        {isAI && parsed.question ? (
          <div className="space-y-3">
            {parsed.commentary && (
              <p className="text-sm leading-relaxed text-muted">
                <SlitRiseText
                  as="span"
                  text={parsed.commentary}
                  splitBy="words"
                  staggerDuration={0.012}
                  trigger="mount"
                />
              </p>
            )}
            <div className="rounded-xl border-l-2 border-primary bg-primary-soft/60 px-3.5 py-2.5">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-primary mb-1">
                Question
              </span>
              <p className="text-[13.5px] font-semibold leading-snug text-foreground">
                <SlitRiseText
                  as="span"
                  text={parsed.question}
                  splitBy="words"
                  staggerDuration={0.014}
                  trigger="mount"
                />
              </p>
            </div>
          </div>
        ) : (
          <SlitRiseText
            as="span"
            text={text}
            splitBy="words"
            staggerDuration={isAI ? 0.014 : 0.006}
            trigger="mount"
            className="leading-relaxed"
          />
        )}
      </div>
    </SlitRiseCard>
  );
};

const InterviewPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    topic = '',
    subject = 'DSA',
    config = {},
    resumeSessionId = null,
  } = location.state || {};

  const interview = useInterview();
  const speech = useSpeech();

  const [textInput, setTextInput] = useState('');
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  const chatScrollRef = useRef(null);
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);
  const elapsedSecondsRef = useRef(0);

  const handleTimerTick = useCallback((secs) => {
    elapsedSecondsRef.current = secs;
  }, []);

  // Scroll ONLY the internal chat container — never pull the outer page down
  useEffect(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [interview.conversationHistory, interview.isAnswerLoading]);

  useEffect(() => {
    if (hasStarted) return;
    setHasStarted(true);

    if (resumeSessionId) {
      interview.resumeActiveSession(resumeSessionId);
    } else if (topic) {
      interview
        .startSession(topic, subject, config)
        .then((firstQuestion) => {
          if (firstQuestion && ttsEnabled) {
            speech.speak(firstQuestion);
          }
        })
        .catch(() => {
          // surfaced via hook error state
        });
    } else {
      // Returned to /interview directly — restore active in-progress session instead of abandoning it
      interview.resumeActiveSession();
    }
    // Intentionally do NOT abandon the session on unmount so switching pages preserves full Q&A
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (interview.status === SESSION_STATUS.COMPLETED && interview.evaluation) {
      const t = setTimeout(() => {
        const target = interview.sessionId ? `/feedback/${interview.sessionId}` : '/feedback';
        navigate(target, {
          state: {
            evaluation: interview.evaluation,
            sessionId: interview.sessionId,
            topic: interview.sessionTopic,
            subject: interview.sessionSubject,
            role: interview.sessionMeta.role,
            interviewType: interview.sessionMeta.interviewType,
            difficulty: interview.sessionMeta.difficulty,
          },
        });
      }, 1200);
      return () => clearTimeout(t);
    }
  }, [interview.status, interview.evaluation, navigate, interview]);

  useEffect(() => {
    if (speech.isListening) {
      setTextInput(speech.transcript);
    }
  }, [speech.transcript, speech.isListening]);

  const handleMicToggle = useCallback(() => {
    if (speech.isListening) {
      speech.stopListening();
    } else {
      speech.stopSpeaking();
      setTextInput('');
      speech.resetTranscript();
      speech.startListening();
    }
  }, [speech]);

  const handleSubmit = useCallback(async () => {
    const answer = textInput.trim() || speech.transcript.trim();
    if (!answer || interview.isAnswerLoading || interview.status !== SESSION_STATUS.IN_PROGRESS) {
      return;
    }

    if (speech.isListening) speech.stopListening();
    if (speech.isSpeaking) speech.stopSpeaking();
    speech.resetTranscript();
    setTextInput('');

    try {
      const result = await interview.submitAnswer(answer);
      if (result?.type === 'question' && ttsEnabled) {
        speech.speak(result.question);
      }
    } catch {
      // error shown inside hook banner
    }
  }, [textInput, speech, interview, ttsEnabled]);

  const handleTextChange = (e) => {
    if (speech.isListening) speech.stopListening();
    setTextInput(e.target.value);
  };

  const handleConfirmExit = async () => {
    setConfirmExitOpen(false);
    if (speech.isListening) speech.stopListening();
    if (speech.isSpeaking) speech.stopSpeaking();
    await interview.pauseSession(elapsedSecondsRef.current);
    navigate('/history');
  };

  const isLoading =
    interview.status === SESSION_STATUS.STARTING || interview.isAnswerLoading;
  const isCompleting =
    interview.status === SESSION_STATUS.EVALUATING ||
    interview.status === SESSION_STATUS.COMPLETED;

  const displayTopic = interview.sessionTopic || topic || 'AI Interview';
  const displaySubject = interview.sessionSubject || subject || 'DSA';
  const targetCount = interview.targetQuestions || config.questionCount || 5;
  const activeRole = interview.sessionMeta.role || config.role || 'Software Engineer';
  const activeType = interview.sessionMeta.interviewType || config.interviewType || 'technical';
  const activeTopics =
    Array.isArray(interview.sessionMeta.topics) && interview.sessionMeta.topics.length > 0
      ? interview.sessionMeta.topics
      : Array.isArray(config.topics) && config.topics.length > 0
      ? config.topics
      : [displayTopic];
  const headerTitle =
    activeTopics.length > 1 ? `${activeTopics[0]} +${activeTopics.length - 1} more` : displayTopic;

  const isExpectingEvaluation =
    interview.isAnswerLoading && interview.questionNumber >= targetCount;
  const thinkingPhase =
    interview.status === SESSION_STATUS.STARTING
      ? 'question'
      : isCompleting || isExpectingEvaluation
      ? 'evaluation'
      : 'followup';

  const handleRetryStart = () => {
    interview
      .startSession(topic, subject, config)
      .then((firstQuestion) => {
        if (firstQuestion && ttsEnabled) speech.speak(firstQuestion);
      })
      .catch(() => {});
  };

  const handleRetryAnswer = () => {
    if (!interview.lastFailedAnswer || interview.isAnswerLoading) return;
    interview
      .submitAnswer(interview.lastFailedAnswer)
      .then((result) => {
        if (result?.type === 'question' && ttsEnabled) speech.speak(result.question);
      })
      .catch(() => {});
  };

  return (
    <PageWrapper fullWidth>
      <Card className="flex flex-col h-[calc(100vh-7.5rem)] overflow-hidden bg-surface">
        {/* Session Header */}
        <div className="border-b border-border bg-surface">
          <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <IconButton
                size="sm"
                variant="secondary"
                onClick={() =>
                  interview.status === SESSION_STATUS.IN_PROGRESS
                    ? setConfirmExitOpen(true)
                    : navigate('/topics')
                }
                title="Leave interview"
                aria-label="Leave interview"
              >
                <ChevronLeft size={16} />
              </IconButton>
              <div className="min-w-0">
                <SlitRiseText
                  as="h1"
                  text={headerTitle}
                  trigger="mount"
                  className="font-display font-semibold text-foreground text-sm truncate"
                />
                <p className="text-xs text-subtle truncate">
                  {activeRole} · <span className="capitalize">{activeType}</span> · {displaySubject}
                  {activeTopics.length > 1 ? ` · ${activeTopics.length} topics` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <Badge variant="primary" className="tabular-nums">
                Q{Math.min(interview.questionNumber || 1, targetCount)}/{targetCount}
              </Badge>
              {interview.startTime && (
                <SessionTimer
                  baseSeconds={interview.elapsedBaseSeconds}
                  sessionStartTime={interview.startTime}
                  onTick={handleTimerTick}
                />
              )}
              <IconButton
                size="sm"
                onClick={() => {
                  setTtsEnabled((v) => !v);
                  if (speech.isSpeaking) speech.stopSpeaking();
                }}
                title={ttsEnabled ? 'Mute AI voice' : 'Enable AI voice'}
                aria-label={ttsEnabled ? 'Mute AI voice' : 'Enable AI voice'}
                className={ttsEnabled ? 'text-primary bg-primary-soft' : ''}
              >
                {ttsEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </IconButton>
            </div>
          </div>

          <ProgressBar
            value={Math.max(0, interview.questionNumber)}
            max={targetCount}
            className="h-1 rounded-none"
          />
        </div>

        {/* Chat Area (isolated scroll so mouse wheel scrolls chat smoothly and page stays fixed) */}
        <div
          ref={chatScrollRef}
          data-lenis-prevent
          className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 bg-background/60"
        >
          {interview.status === SESSION_STATUS.IDLE && (
            <div className="flex flex-col items-center justify-center text-center py-16 px-4 space-y-3">
              <p className="text-base font-semibold text-foreground">No active interview session</p>
              <p className="text-sm text-muted max-w-md">
                Start a new tailored interview from the Studio, or resume a previous session from Interview History.
              </p>
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/topics')}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Start New Interview
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/history')}
                  className="px-4 py-2 rounded-xl border border-border bg-surface text-foreground text-sm font-medium hover:bg-surface-muted transition-colors"
                >
                  Interview History
                </button>
              </div>
            </div>
          )}

          {interview.status === SESSION_STATUS.STARTING && (
            <AIThinkingStatus phase="question" />
          )}

          {interview.status === SESSION_STATUS.ERROR && (
            <div className="flex items-start gap-3 p-4 bg-destructive-soft border border-destructive/20 rounded-2xl text-destructive">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold">Failed to start session</p>
                <p className="text-xs mt-0.5 opacity-90">{interview.error}</p>
                <div className="flex items-center gap-4 mt-2.5">
                  <button
                    type="button"
                    onClick={handleRetryStart}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold underline"
                  >
                    <RotateCcw size={12} />
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/settings')}
                    className="text-xs font-medium underline"
                  >
                    Check your API key in Settings →
                  </button>
                </div>
              </div>
            </div>
          )}

          {interview.conversationHistory.map((msg, idx) => (
            <ChatBubble key={idx} role={msg.role} text={msg.text} />
          ))}

          {interview.isAnswerLoading && (
            <AIThinkingStatus phase={thinkingPhase} />
          )}

          {interview.error && interview.status === SESSION_STATUS.IN_PROGRESS && (
            <div className="mb-3 flex items-center justify-between gap-3 px-3.5 py-2.5 bg-destructive-soft border border-destructive/20 rounded-xl text-xs text-destructive">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle size={14} className="shrink-0" />
                <span className="truncate">{interview.error}</span>
              </div>
              {interview.lastFailedAnswer && (
                <button
                  type="button"
                  onClick={handleRetryAnswer}
                  disabled={interview.isAnswerLoading}
                  className="inline-flex items-center gap-1 font-semibold underline shrink-0"
                >
                  <RotateCcw size={12} />
                  Retry
                </button>
              )}
            </div>
          )}

          {isCompleting && !interview.isAnswerLoading && (
            <AIThinkingStatus phase="evaluation" />
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Composer */}
        {interview.status === SESSION_STATUS.IN_PROGRESS && (
          <div className="border-t border-border bg-surface px-4 sm:px-5 py-3.5 space-y-2.5">
            {speech.isListening && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-primary-soft border border-primary/20 rounded-xl">
                <span className="w-2 h-2 bg-destructive rounded-full animate-pulse shrink-0" />
                <span className="text-xs text-primary truncate">
                  {speech.transcript || 'Listening… speak your answer'}
                </span>
              </div>
            )}

            {speech.error && (
              <div className="flex items-center gap-2 text-xs text-warning px-1">
                <AlertCircle size={13} />
                <span>{speech.error} — use the text box below instead.</span>
              </div>
            )}

            {!speech.isSTTSupported && (
              <div className="flex items-center gap-2 px-3 py-2 bg-warning-soft border border-warning/20 rounded-xl">
                <MessageSquare size={14} className="text-warning shrink-0" />
                <p className="text-xs text-muted">
                  Speech recognition isn&apos;t available in this browser. Type your answer below (Chrome or Edge recommended for voice).
                </p>
              </div>
            )}

            <ThinkingModePromptBox
              textareaRef={textareaRef}
              value={textInput}
              onChange={handleTextChange}
              onSubmit={handleSubmit}
              disabled={isLoading}
              loading={isLoading}
              isListening={speech.isListening}
              isSTTSupported={speech.isSTTSupported}
              onMicToggle={handleMicToggle}
              statusLabel={
                speech.isListening
                  ? 'Voice active — click mic to stop'
                  : speech.isSpeaking
                  ? 'AI interviewer speaking…'
                  : 'Text & voice ready'
              }
            />
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={confirmExitOpen}
        title="Save & exit interview?"
        description="Your progress and all questions & answers will be saved as In Progress so you can resume anytime from Interview History."
        confirmLabel="Save & Exit"
        cancelLabel="Stay"
        onConfirm={handleConfirmExit}
        onCancel={() => setConfirmExitOpen(false)}
      />
    </PageWrapper>
  );
};

export default InterviewPage;
