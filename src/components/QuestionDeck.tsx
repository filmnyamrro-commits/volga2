import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  RotateCw,
  Volume2,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { MathQuestion } from '../types/game';
import { QuestionVisual } from './QuestionVisual';

interface QuestionDeckProps {
  question: MathQuestion;
  selectedIndex: number | null;
  feedbackMode: 'idle' | 'correct' | 'wrong';
  needsSpin: boolean;
  planetName: string;
  activePlayerName: string;
  currentStep: number;
  currentStreak: number;
  wrongStreak: number;
  timeLeft: number;
  totalSeconds: number;
  timedOut: boolean;
  didStepBack: boolean;
  onSelectAnswer: (index: number) => void;
  onNextQuestion: () => void;
  onRetryAfterWrong: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

function getCheerPhrase(streak: number): string {
  if (streak >= 5) return 'Wonderfullllll!';
  if (streak === 4) return 'Amazing!';
  if (streak === 3) return 'Great!';
  if (streak === 2) return 'Nicee!';
  return 'Wowww!';
}

function getWrongPhrase(wrongStreak: number): string {
  return wrongStreak >= 2 ? 'Try again or study more!' : 'Tetotttttt!';
}

export function QuestionDeck({
  question,
  selectedIndex,
  feedbackMode,
  needsSpin,
  planetName,
  activePlayerName,
  currentStep,
  currentStreak,
  wrongStreak,
  timeLeft,
  totalSeconds,
  timedOut,
  didStepBack,
  onSelectAnswer,
  onNextQuestion,
  onRetryAfterWrong,
}: QuestionDeckProps) {
  const [showExplainPanel, setShowExplainPanel] = useState(false);
  const [studentNote, setStudentNote] = useState('');
  const [submittedExplain, setSubmittedExplain] = useState(false);

  useEffect(() => {
    setShowExplainPanel(false);
    setStudentNote('');
    setSubmittedExplain(false);
  }, [question.id]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (needsSpin) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (feedbackMode === 'idle') {
        const key = e.key.toUpperCase();
        if (key === '1' || key === 'A') onSelectAnswer(0);
        else if (key === '2' || key === 'B') onSelectAnswer(1);
        else if (key === '3' || key === 'C') onSelectAnswer(2);
        else if (key === '4' || key === 'D') onSelectAnswer(3);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (feedbackMode === 'correct') onNextQuestion();
        else onRetryAfterWrong();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [needsSpin, feedbackMode, onSelectAnswer, onNextQuestion, onRetryAfterWrong]);

  const isLocked = feedbackMode !== 'idle';
  const timerPct = Math.max(0, Math.min(100, (timeLeft / totalSeconds) * 100));
  const timerColor =
    timeLeft <= 5
      ? 'text-rose-300'
      : timeLeft <= 10
        ? 'text-amber-300'
        : 'text-sky-300';
  const timerBarColor =
    timeLeft <= 5
      ? 'bg-rose-500'
      : timeLeft <= 10
        ? 'bg-amber-400'
        : 'bg-sky-400';

  if (needsSpin) {
    return (
      <section
        aria-label="Spin the Wheel for Next Question"
        className="cosmic-panel relative flex h-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-amber-400/50 p-6 text-center sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent"
        />
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-amber-400/60 bg-amber-400/15 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.2)]">
          <RotateCw className="h-8 w-8" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl text-balance">
          Spin the Wheel for the Next Turn!
        </h3>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
          Click <strong className="text-amber-300">Spin for Player</strong> on the wheel beside
          this panel to choose who answers next. The 20-second timer starts right away!
        </p>
        <button
          type="button"
          onClick={() => {
            const btn = document.getElementById('spin-for-player-btn');
            btn?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            btn?.focus();
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-amber-400/55 bg-amber-400/15 px-5 py-2.5 font-display text-sm font-bold text-amber-200 hover:bg-amber-400/25 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Focus Spinwheel</span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Math Mission Question"
      className="cosmic-panel relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-700/75 p-5 sm:p-7"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/45 to-transparent"
      />
      <div>
        {/* Question Header Metadata + 20s Timer */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-amber-300">{activePlayerName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-sky-300">Grade {question.grade}</span>
            <span aria-hidden="true">·</span>
            <span>{question.topic}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className={`inline-flex items-center gap-1.5 font-mono-tabular text-sm font-bold ${timerColor}`}>
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{timeLeft}s</span>
            </span>
            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-900 border border-slate-800" aria-hidden="true">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-linear ${timerBarColor}`}
                style={{ width: `${timerPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Main Question Prompt + Optional Visual Math Diagram */}
        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-display text-2xl font-bold leading-snug text-white sm:text-3xl max-w-xl text-balance">
            {question.prompt}
          </h3>
          {question.visual && (
            <div className="shrink-0">
              <QuestionVisual visual={question.visual} />
            </div>
          )}
        </div>

        {/* Four Multiple-Choice Answer Buttons */}
        <div className="mt-7 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {question.options.map((opt, idx) => {
            const isSelected = selectedIndex === idx;
            const isCorrectChoice = idx === question.correctIndex;

            let buttonStyle =
              'border-slate-700/85 bg-[#101830] text-slate-100 hover:border-sky-400 hover:bg-[#162347] hover:shadow-[0_0_24px_rgba(56,189,248,0.14)]';
            let badgeStyle = 'border-slate-600 bg-slate-800/90 text-slate-200 group-hover:border-sky-400/70';

            if (feedbackMode === 'correct') {
              if (isCorrectChoice) {
                buttonStyle =
                  'border-emerald-400 bg-emerald-950/75 text-emerald-50 ring-2 ring-emerald-400/35 shadow-[0_0_24px_rgba(16,185,129,0.2)]';
                badgeStyle = 'border-emerald-400 bg-emerald-500 text-slate-950';
              } else {
                buttonStyle = 'border-slate-800 bg-slate-900/50 text-slate-500 opacity-60';
                badgeStyle = 'border-slate-700 bg-slate-900 text-slate-500';
              }
            } else if (feedbackMode === 'wrong') {
              if (isSelected) {
                buttonStyle = 'border-rose-400 bg-rose-950/65 text-rose-100 shadow-[0_0_20px_rgba(244,63,94,0.18)]';
                badgeStyle = 'border-rose-400 bg-rose-500 text-white';
              } else if (isCorrectChoice) {
                buttonStyle = 'border-emerald-400/80 bg-emerald-950/45 text-emerald-100';
                badgeStyle = 'border-emerald-400 bg-emerald-500 text-slate-950';
              } else {
                buttonStyle = 'border-slate-800 bg-slate-900/50 text-slate-500 opacity-60';
                badgeStyle = 'border-slate-700 bg-slate-900 text-slate-500';
              }
            }

            return (
              <button
                key={`${question.id}-opt-${idx}`}
                type="button"
                disabled={isLocked}
                onClick={() => onSelectAnswer(idx)}
                className={`group flex min-h-[64px] items-center gap-4 rounded-xl border px-5 py-3.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 active:scale-[0.99] disabled:cursor-default ${buttonStyle}`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono-tabular text-sm font-bold transition-colors ${badgeStyle}`}
                >
                  {OPTION_LABELS[idx]}
                </span>
                <span className="font-mono-tabular text-xl font-bold tracking-tight sm:text-2xl">
                  {opt}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback Area */}
      <div className="mt-6">
        {feedbackMode === 'idle' && (
          <p className="text-xs text-slate-500">
            Pick an answer or press keys A–D (or 1–4) to fire your thrusters toward {planetName}.
          </p>
        )}

        {feedbackMode === 'correct' && (
          <div className="space-y-3">
            <div
              role="status"
              className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-500/40 bg-emerald-950/45 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-display text-lg font-bold text-emerald-200">
                    {getCheerPhrase(currentStreak)} Starship climbed 1 step closer (+10%)
                  </p>
                  <p className="mt-0.5 text-sm text-emerald-100/85">{question.explanation}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExplainPanel((prev) => !prev)}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 font-display text-sm font-bold transition-colors whitespace-nowrap ${
                    showExplainPanel
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-600 bg-[#0B1124] text-slate-200 hover:border-sky-400 hover:text-sky-200'
                  }`}
                >
                  <Lightbulb className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>Explain Your Answer</span>
                </button>

                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
                >
                  <span>{currentStep >= 10 ? `Land on ${planetName}` : 'Next Question'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {feedbackMode === 'wrong' && (
          <div className="space-y-3">
            <div
              role="status"
              className="flex flex-col justify-between gap-4 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <HelpCircle className="mt-0.5 h-6 w-6 shrink-0 text-amber-300" aria-hidden="true" />
                <div>
                  <p className="font-display text-lg font-bold text-amber-200">
                    {timedOut ? "Time's up! " : ''}
                    {getWrongPhrase(wrongStreak)}{' '}
                    <span className="text-base font-semibold text-rose-200">
                      {didStepBack
                        ? `Drifted 1 step farther from ${planetName} (-10%)`
                        : `Back at Launch Pad (0%)`}
                      {' · '}Answer: {question.correctAnswer}
                    </span>
                  </p>
                  <p className="mt-0.5 text-sm text-slate-200">{question.explanation}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExplainPanel((prev) => !prev)}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 font-display text-sm font-bold transition-colors whitespace-nowrap ${
                    showExplainPanel
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-600 bg-[#0B1124] text-slate-200 hover:border-sky-400 hover:text-sky-200'
                  }`}
                >
                  <Lightbulb className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>Explain Your Answer</span>
                </button>

                <button
                  type="button"
                  onClick={onRetryAfterWrong}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-3 font-display text-base font-bold text-slate-950 transition-colors hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Try Again</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive "Explain Your Answer" Drawer (Right or Wrong) */}
        {feedbackMode !== 'idle' && showExplainPanel && (
          <div className="mt-3 rounded-xl border border-sky-400/35 bg-[#091024] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 font-display text-sm font-bold text-sky-200">
                <Lightbulb className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>Explain Your Answer, {activePlayerName}</span>
              </p>
              <button
                type="button"
                onClick={() => soundEngine.speakText(question.explanation)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-sky-200 hover:border-sky-400 whitespace-nowrap"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hear Step-by-Step</span>
              </button>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#0D1631] p-3 text-sm text-slate-200">
              <p className="text-xs font-semibold text-amber-300">
                Solution Guide (Answer: {question.correctAnswer})
              </p>
              <p className="mt-1 leading-relaxed">{question.explanation}</p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="student-explain-input"
                className="block text-xs font-medium text-slate-300"
              >
                Write in your own words how you solved it (or what step tricked you):
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="student-explain-input"
                  type="text"
                  value={studentNote}
                  onChange={(e) => {
                    setStudentNote(e.target.value);
                    if (submittedExplain) setSubmittedExplain(false);
                  }}
                  placeholder="Example: I added the numbers step by step..."
                  className="flex-1 rounded-lg border border-slate-700 bg-[#060B18] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (studentNote.trim()) {
                      soundEngine.playClick();
                      setSubmittedExplain(true);
                    }
                  }}
                  disabled={!studentNote.trim()}
                  className="rounded-lg bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  Save My Explanation
                </button>
              </div>
              {submittedExplain && (
                <p className="text-xs font-semibold text-emerald-300">
                  Great reasoning, {activePlayerName}! Explaining your math thinking helps it stick!
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
