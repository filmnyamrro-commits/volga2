import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  RotateCw,
  Volume2,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { MathQuestion, PlayerProfile, STEP_PERCENT, TOTAL_ROUTE_STEPS } from '../types/game';
import { formatTurnOrdinal } from './PlayerSpinWheel';
import { QuestionVisual } from './QuestionVisual';

interface QuestionDeckProps {
  question: MathQuestion;
  players: PlayerProfile[];
  turnOrder: number[];
  currentTurnSlot: number;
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
  onStartRound: () => void;
  onResetTurns: () => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

function getCheerPhrase(streak: number): string {
  if (streak >= 5) return 'Wonderful!!!!!!!';
  if (streak === 4) return 'Amazingggggg!!!';
  if (streak === 3) return 'Good!';
  if (streak === 2) return 'Great!';
  return 'Wowwww!';
}

function getWrongPhrase(wrongStreak: number): string {
  if (wrongStreak >= 5) return 'Oh whattt? Please study more!';
  if (wrongStreak === 4) return 'Study more!!!!!!!!!!';
  if (wrongStreak === 3) return 'Study more!';
  if (wrongStreak === 2) return 'Try again!';
  return 'Tetotttttt!';
}

export function QuestionDeck({
  question,
  players,
  turnOrder,
  currentTurnSlot,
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
  onStartRound,
  onResetTurns,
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

  const isSolo = players.length === 1;
  const allReachedSun = players.every((p) => p.completedMissions.includes('sun'));
  const hasLockedOrder = turnOrder.length >= players.length && !allReachedSun;
  let nextSlot = turnOrder.length > 0 ? (currentTurnSlot + 1) % turnOrder.length : 0;
  if (hasLockedOrder && turnOrder.length > 0) {
    for (let step = 1; step <= turnOrder.length; step++) {
      const candidateSlot = (currentTurnSlot + step) % turnOrder.length;
      const candidatePlayer = players[turnOrder[candidateSlot]];
      if (candidatePlayer && !candidatePlayer.completedMissions.includes('sun')) {
        nextSlot = candidateSlot;
        break;
      }
    }
  }
  const shouldContinueSameOrder =
    turnOrder.length > 0 && (hasLockedOrder || currentTurnSlot + 1 < turnOrder.length);
  const nextPlayer = shouldContinueSameOrder ? players[turnOrder[nextSlot]] : null;
  const nextTurnButtonLabel = isSolo
    ? 'Next Question'
    : nextPlayer
      ? `Next: ${nextPlayer.name} (${formatTurnOrdinal(nextSlot + 1)} Turn)`
      : 'New Journey · Spin Wheel';

  if (needsSpin) {
    const allTurnsAssigned = turnOrder.length >= players.length;
    const nextTurnNumber = turnOrder.length + 1;
    const lastSpunPlayer =
      turnOrder.length > 0 ? players[turnOrder[turnOrder.length - 1]] : null;
    const firstPlayer = turnOrder.length > 0 ? players[turnOrder[0]] : players[0];

    return (
      <section
        aria-label="Spin the Wheel for Turn Order"
        className="cosmic-panel relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-amber-400/50 p-4 sm:p-5 lg:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent"
        />

        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/60 bg-amber-400/15 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.2)]">
            <RotateCw className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-3 font-display text-lg font-extrabold text-white lg:text-2xl text-balance">
            {allTurnsAssigned
              ? `All ${players.length} Turns Ready! Launch 1st Turn`
              : `Spin the Wheel for ${formatTurnOrdinal(nextTurnNumber)} Turn`}
          </h3>
          <p className="mt-1.5 max-w-lg text-xs sm:text-sm leading-relaxed text-slate-300">
            {allTurnsAssigned ? (
              <>
                Every astronaut has a turn!{' '}
                <strong className="text-amber-300">{firstPlayer.name}</strong> goes 1st. Start
                when ready—the timer begins right away (20s Easy, 30s Medium, 40s Hard, 50s Impossible).
              </>
            ) : lastSpunPlayer ? (
              <>
                <strong className="text-emerald-300">{lastSpunPlayer.name}</strong> got{' '}
                <strong className="text-amber-300">
                  {formatTurnOrdinal(turnOrder.length)} turn
                </strong>
                ! Keep spinning until all {players.length} players have their turn.
              </>
            ) : (
              <>
                Spin the wheel above for each player until all {players.length} astronauts
                receive their 1st through {formatTurnOrdinal(players.length)} turn!
              </>
            )}
          </p>
        </div>

        {/* Live Turn Order Board */}
        <div
          className={`my-4 grid gap-2 ${
            players.length <= 4 ? 'grid-cols-2' : 'grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {players.map((_, slotIdx) => {
            const assignedPlayerIdx = turnOrder[slotIdx];
            const assignedPlayer =
              assignedPlayerIdx !== undefined ? players[assignedPlayerIdx] : null;
            const isNextSlot = !allTurnsAssigned && slotIdx === turnOrder.length;

            return (
              <div
                key={`turn-slot-${slotIdx}`}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-all ${
                  assignedPlayer
                    ? 'border-sky-400/50 bg-[#101C3B]'
                    : isNextSlot
                      ? 'border-amber-400/70 bg-amber-400/10'
                      : 'border-slate-800/80 bg-[#080E1E]/85'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`font-mono-tabular text-[11px] font-bold uppercase tracking-wider ${
                      assignedPlayer
                        ? 'text-amber-300'
                        : isNextSlot
                          ? 'text-amber-200'
                          : 'text-slate-500'
                    }`}
                  >
                    {formatTurnOrdinal(slotIdx + 1)} Turn
                  </p>
                  {assignedPlayer ? (
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-bold text-white">
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: assignedPlayer.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{assignedPlayer.name}</span>
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs font-medium text-slate-400">
                      {isNextSlot ? 'Spinning next...' : 'Waiting...'}
                    </p>
                  )}
                </div>

                {assignedPlayer && (
                  <span className="shrink-0 rounded-md bg-slate-900/90 px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-sky-300">
                    G{assignedPlayer.grade}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {allTurnsAssigned ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onStartRound();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-2.5 font-display text-sm sm:text-base font-bold text-slate-950 transition-colors hover:bg-emerald-300 shadow-[0_6px_22px_rgba(52,211,153,0.28)] text-center"
            >
              <span>Start 1st Turn: {firstPlayer.name}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                const btn = document.getElementById('spin-for-player-btn');
                btn?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                btn?.focus();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/55 bg-amber-400/15 px-4 py-2.5 font-display text-sm font-bold text-amber-200 hover:bg-amber-400/25 text-center"
            >
              <ArrowUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Spin for {formatTurnOrdinal(nextTurnNumber)} Turn</span>
            </button>
          )}

          {turnOrder.length > 0 && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onResetTurns();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-600/90 bg-[#0B1226] px-4 py-2.5 font-display text-sm font-bold text-slate-200 transition-colors hover:border-rose-400/80 hover:bg-rose-950/40 hover:text-rose-200 text-center"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Reset Turns</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Math Mission Question"
      className="cosmic-panel relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-700/75 p-4 sm:p-5 lg:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/45 to-transparent"
      />
      <div>
        {/* Question Header Metadata + 20s Timer */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            {!isSolo && (
              <span className="rounded-md bg-amber-400/15 px-2 py-0.5 font-mono-tabular text-xs font-bold text-amber-300">
                {formatTurnOrdinal(currentTurnSlot + 1)} Turn
              </span>
            )}
            <span className="font-semibold text-amber-300">{activePlayerName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-sky-300">Grade {question.grade}</span>
            <span aria-hidden="true">·</span>
            <span>{question.topic}</span>
          </div>

          <div className="flex items-center gap-2.5">
            {(() => {
              const badgeMap: Record<
                MathQuestion['difficulty'],
                { label: string; cls: string }
              > = {
                easy: {
                  label: 'Easy',
                  cls: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300',
                },
                medium: {
                  label: `Medium · ${totalSeconds}s`,
                  cls: 'border-sky-400/45 bg-sky-500/15 text-sky-300',
                },
                hard: {
                  label: `Hard · ${totalSeconds}s`,
                  cls: 'border-orange-400/50 bg-orange-500/15 text-orange-300',
                },
                impossible: {
                  label: `Impossible · ${totalSeconds}s`,
                  cls: 'border-rose-400/60 bg-rose-500/20 text-rose-200',
                },
              };
              const badge = badgeMap[question.difficulty];
              return (
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono-tabular text-[11px] font-bold ${badge.cls}`}
                >
                  {badge.label}
                </span>
              );
            })()}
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
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h3 className="font-display text-xl font-bold leading-snug text-white lg:text-2xl xl:text-3xl max-w-xl text-balance">
            {question.prompt}
          </h3>
          {question.visual && (
            <div className="shrink-0">
              <QuestionVisual visual={question.visual} />
            </div>
          )}
        </div>

        {/* Four Multiple-Choice Answer Buttons */}
        <div className="mt-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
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
                className={`group flex min-h-[56px] lg:min-h-[64px] min-w-0 items-center gap-3.5 rounded-xl border px-4 py-3 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 active:scale-[0.99] disabled:cursor-default ${buttonStyle}`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono-tabular text-sm font-bold transition-colors ${badgeStyle}`}
                >
                  {OPTION_LABELS[idx]}
                </span>
                <span className="min-w-0 break-words font-mono-tabular text-lg font-bold tracking-tight lg:text-xl xl:text-2xl">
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
              className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/45 p-4 xl:flex-row xl:items-center"
            >
              <div className="flex min-w-0 items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="font-display text-base lg:text-lg font-bold text-emerald-200">
                    {getCheerPhrase(currentStreak)} Starship climbed 1 step closer (+{STEP_PERCENT}%)
                  </p>
                  <p className="mt-0.5 text-sm text-emerald-100/85">{question.explanation}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExplainPanel((prev) => !prev)}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 font-display text-sm font-bold transition-colors ${
                    showExplainPanel
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-600 bg-[#0B1124] text-slate-200 hover:border-sky-400 hover:text-sky-200'
                  }`}
                >
                  <Lightbulb className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <span>Explain Your Answer</span>
                </button>

                <button
                  type="button"
                  onClick={onNextQuestion}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 font-display text-sm lg:text-base font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 text-center"
                >
                  <span>
                    {currentStep >= TOTAL_ROUTE_STEPS
                      ? `Land on ${planetName}`
                      : nextTurnButtonLabel}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}

        {feedbackMode === 'wrong' && (
          <div className="space-y-3">
            <div
              role="status"
              className="flex flex-col justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 xl:flex-row xl:items-center"
            >
              <div className="flex min-w-0 items-start gap-3">
                <HelpCircle className="mt-0.5 h-6 w-6 shrink-0 text-amber-300" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-display text-base lg:text-lg font-bold text-amber-200">
                    {timedOut ? "Time's up! " : ''}
                    {getWrongPhrase(wrongStreak)}{' '}
                    <span className="text-sm lg:text-base font-semibold text-rose-200">
                      {didStepBack
                        ? `Drifted 1 step farther from ${planetName} (-${STEP_PERCENT}%)`
                        : `Back at Launch Pad (0%)`}
                      {' · '}Answer: {question.correctAnswer}
                    </span>
                  </p>
                  <p className="mt-0.5 text-sm text-slate-200">{question.explanation}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExplainPanel((prev) => !prev)}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 font-display text-sm font-bold transition-colors ${
                    showExplainPanel
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-600 bg-[#0B1124] text-slate-200 hover:border-sky-400 hover:text-sky-200'
                  }`}
                >
                  <Lightbulb className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                  <span>Explain Your Answer</span>
                </button>

                <button
                  type="button"
                  onClick={onRetryAfterWrong}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-2.5 font-display text-sm lg:text-base font-bold text-slate-950 transition-colors hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 text-center"
                >
                  {shouldContinueSameOrder ? (
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{nextTurnButtonLabel}</span>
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
