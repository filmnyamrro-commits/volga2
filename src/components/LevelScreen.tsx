import { ArrowRight, Check, Clock, Gauge, Shuffle, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { GradeLevel, QuestionDifficulty, QuestionLevel } from '../types/game';

interface LevelScreenProps {
  questionLevel: QuestionLevel;
  activeGrade: GradeLevel;
  hasStarted: boolean;
  onSelectLevel: (level: QuestionLevel) => void;
  onStartMission: () => void;
}

interface LevelCardConfig {
  id: QuestionDifficulty;
  title: string;
  timerLabel: string;
  description: string;
  exampleByGrade: Record<GradeLevel, string>;
  borderClass: string;
  activeCardClass: string;
  badgeClass: string;
}

const LEVEL_CARDS: LevelCardConfig[] = [
  {
    id: 'easy',
    title: 'Easy',
    timerLabel: '20s Timer',
    description: 'Quick single-step warm-ups and friendly math facts to build speed.',
    exampleByGrade: {
      1: 'Example: What is 6 + 4?',
      2: 'Example: What is 35 - 10?',
      3: 'Example: What is 4 × 5?',
      4: 'Example: Which fraction equals 1/2?',
      5: 'Example: What is 50% of 80?',
      6: 'Example: Evaluate -3 + 8 = ?',
    },
    borderClass: 'border-emerald-400/40 hover:border-emerald-400',
    activeCardClass:
      'border-emerald-400 bg-emerald-950/35 ring-2 ring-emerald-400/35 shadow-[0_0_24px_rgba(52,211,153,0.18)]',
    badgeClass: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300',
  },
  {
    id: 'medium',
    title: 'Medium',
    timerLabel: '30s Timer',
    description: 'Core grade skills, patterns, place value, and visual math thinking.',
    exampleByGrade: {
      1: 'Example: Count by 5s: 15, 20, 25, ___',
      2: 'Example: 3 meters = ___ cm',
      3: 'Example: In 4,729 what is the value of 7?',
      4: 'Example: Which number is a factor of 24?',
      5: 'Example: Third angle if two are 50° & 60°?',
      6: 'Example: Area of a triangle (base 8 m, height 5 m)',
    },
    borderClass: 'border-sky-400/40 hover:border-sky-400',
    activeCardClass:
      'border-sky-400 bg-sky-950/35 ring-2 ring-sky-400/35 shadow-[0_0_24px_rgba(56,189,248,0.18)]',
    badgeClass: 'border-sky-400/50 bg-sky-500/20 text-sky-300',
  },
  {
    id: 'hard',
    title: 'Hard',
    timerLabel: '40s Timer',
    description: 'Multi-digit & multi-step challenges with extra 40-second thinking time.',
    exampleByGrade: {
      1: 'Example: Find the missing number: 8 + ___ = 15',
      2: 'Example: Rover A is 54 cm, Rover B is 27 cm. How much longer?',
      3: 'Example: Find the perimeter of a 9 m × 4 m rectangle',
      4: 'Example: Add and simplify: 3/8 + 3/8 = ?',
      5: 'Example: Compute and simplify: 1/2 + 1/6 = ?',
      6: 'Example: Solve for x: 3x + 7 = 25',
    },
    borderClass: 'border-orange-400/45 hover:border-orange-400',
    activeCardClass:
      'border-orange-400 bg-orange-950/35 ring-2 ring-orange-400/35 shadow-[0_0_24px_rgba(251,146,60,0.2)]',
    badgeClass: 'border-orange-400/50 bg-orange-500/20 text-orange-300',
  },
  {
    id: 'impossible',
    title: 'Impossible',
    timerLabel: '50s Timer',
    description: 'Cosmic boss puzzles combining multiple steps and brain-teasing logic.',
    exampleByGrade: {
      1: 'Example: Luna has 18 stars, Leo has 5 fewer. How many together?',
      2: 'Example: 4 pods × 7 rocks each, minus 9 given away = ?',
      3: 'Example: Walk around an 8 m × 5 m deck TWICE = ? m',
      4: 'Example: Area is 48 sq m, width is 6 m. What is PERIMETER?',
      5: 'Example: Evaluate: 9 + 4 × (11 - 5) ÷ 2 = ?',
      6: 'Example: Solve for x: 3(2x - 2) + 4 = 28',
    },
    borderClass: 'border-rose-400/50 hover:border-rose-400',
    activeCardClass:
      'border-rose-400 bg-rose-950/40 ring-2 ring-rose-400/40 shadow-[0_0_24px_rgba(244,63,94,0.22)]',
    badgeClass: 'border-rose-400/50 bg-rose-500/20 text-rose-200',
  },
];

export function LevelScreen({
  questionLevel,
  activeGrade,
  hasStarted,
  onSelectLevel,
  onStartMission,
}: LevelScreenProps) {
  const isMixed = questionLevel === 'mix';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section className="cosmic-panel relative overflow-hidden rounded-2xl border border-slate-700/75 p-6 sm:p-8 space-y-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/45 to-transparent"
        />

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-300">
              <Gauge className="h-4 w-4" aria-hidden="true" />
              <span>Math Only · Grade {activeGrade} Difficulty Level</span>
            </p>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold text-white sm:text-4xl text-balance">
              Choose Your Math Level
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              All questions are <strong className="text-white">100% pure math</strong>. Pick{' '}
              <strong className="text-emerald-300">Easy</strong>,{' '}
              <strong className="text-sky-300">Medium</strong>,{' '}
              <strong className="text-orange-300">Hard</strong>, or{' '}
              <strong className="text-rose-300">Impossible</strong>—or leave them unpicked to{' '}
              <strong className="text-amber-300">mix all four math levels automatically</strong>!
            </p>
          </div>

          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 ${
              isMixed
                ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                : 'border-slate-700 bg-[#080E1E] text-slate-300'
            }`}
          >
            <Shuffle className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
            <div className="text-xs">
              <p className="font-bold text-white">
                {isMixed
                  ? 'Active: All Math Levels (Auto-Mix)'
                  : `Selected: ${questionLevel.charAt(0).toUpperCase() + questionLevel.slice(1)}`}
              </p>
              <p className="text-[11px] text-slate-400">
                {isMixed
                  ? 'No level picked — shuffling Easy, Medium, Hard & Impossible math'
                  : 'Click the card again or use Unpick Level to switch back'}
              </p>
            </div>
          </div>
        </div>

        {/* Four Selectable Level Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {LEVEL_CARDS.map((card) => {
            const isSelected = questionLevel === card.id;
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  soundEngine.playClick();
                  onSelectLevel(isSelected ? 'mix' : card.id);
                }}
                className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all ${
                  isSelected
                    ? card.activeCardClass
                    : `bg-[#080E1E]/95 ${card.borderClass}`
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-display text-xl font-extrabold text-white">
                        {card.title}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono-tabular text-xs font-bold ${card.badgeClass}`}
                      >
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {card.timerLabel}
                      </span>
                    </div>

                    {isSelected ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 font-display text-xs font-extrabold text-slate-950">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Picked
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400 group-hover:text-white">
                        Click to pick
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {card.description}
                  </p>
                </div>

                <div className="mt-4 rounded-xl border border-slate-800/90 bg-[#050914]/90 px-3.5 py-2.5 text-xs font-semibold text-amber-200">
                  {card.exampleByGrade[activeGrade]}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
          {!isMixed ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onSelectLevel('mix');
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-400/60 bg-sky-500/15 px-4 py-2.5 font-display text-sm font-bold text-sky-200 hover:bg-sky-500/25"
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
              <span>Unpick Level (Mix All)</span>
            </button>
          ) : (
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>All 4 levels will appear in a balanced mix until you pick one.</span>
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onStartMission();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-300 shadow-[0_6px_22px_rgba(251,191,36,0.25)]"
          >
            <span>{hasStarted ? 'Back to Mission' : 'Go to Crew Setup'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
