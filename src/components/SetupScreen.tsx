import { useState } from 'react';
import { Gauge, Rocket, RotateCcw, User, Users } from 'lucide-react';
import { GRADE_CURRICULA, getPlanetById, PLANET_ORDER } from '../data/planets';
import { createDefaultPlayers } from '../storage/progressStorage';
import {
  GradeLevel,
  PlayerProfile,
  QuestionLevel,
  STEP_PERCENT,
  StudentProgress,
  TOTAL_ROUTE_STEPS,
} from '../types/game';
import { PlanetImage } from './PlanetImage';
import { SHIP_NAMES } from './PlayerShipSvg';
import { Rocket3DThumb } from './Rocket3DThumb';

const LEVEL_OPTIONS: Array<{
  id: Exclude<QuestionLevel, 'mix'>;
  label: string;
  hint: string;
  activeClass: string;
}> = [
  {
    id: 'easy',
    label: 'Easy',
    hint: '20s',
    activeClass:
      'border-emerald-400 bg-emerald-400 text-slate-950 shadow-[0_0_16px_rgba(52,211,153,0.28)]',
  },
  {
    id: 'medium',
    label: 'Medium',
    hint: '30s',
    activeClass:
      'border-amber-400 bg-amber-400 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.28)]',
  },
  {
    id: 'hard',
    label: 'Hard',
    hint: '40s',
    activeClass:
      'border-orange-400 bg-orange-400 text-slate-950 shadow-[0_0_16px_rgba(251,146,60,0.28)]',
  },
  {
    id: 'impossible',
    label: 'Impossible',
    hint: '50s',
    activeClass:
      'border-rose-400 bg-rose-500 text-white shadow-[0_0_16px_rgba(244,63,94,0.32)]',
  },
];

interface SetupScreenProps {
  progress: StudentProgress;
  onSavePlayersAndStart: (
    players: PlayerProfile[],
    fullRoster: PlayerProfile[],
    questionLevel: QuestionLevel
  ) => void;
  onResetAdventure: () => void;
  onResetTurns: () => void;
}

export function SetupScreen({
  progress,
  onSavePlayersAndStart,
  onResetAdventure,
  onResetTurns,
}: SetupScreenProps) {
  const [playerCount, setPlayerCount] = useState<number>(() =>
    Math.max(1, Math.min(6, progress.playerCount ?? progress.players.length ?? 6))
  );
  const [rosterDraft, setRosterDraft] = useState<PlayerProfile[]>(() => {
    const defaults = createDefaultPlayers(progress.grade);
    const savedRoster = progress.rosterPlayers ?? [];
    return defaults.map((def, idx) => {
      const existing = progress.players[idx] ?? savedRoster[idx];
      return existing ? { ...existing } : def;
    });
  });
  const [previewGrade, setPreviewGrade] = useState<GradeLevel>(progress.grade);
  const [questionLevel, setQuestionLevel] = useState<QuestionLevel>(
    () => progress.questionLevel ?? 'mix'
  );
  const [confirmReset, setConfirmReset] = useState(false);
  const [turnsResetNotice, setTurnsResetNotice] = useState(false);

  const visiblePlayers = rosterDraft.slice(0, playerCount);
  const activeGradeInfo =
    GRADE_CURRICULA.find((g) => g.grade === previewGrade) ?? GRADE_CURRICULA[0];
  const currentPlanet = getPlanetById(progress.currentPlanetId);
  const mercury = getPlanetById('mercury');

  const updatePlayerName = (idx: number, name: string) => {
    setRosterDraft((prev) => prev.map((p, i) => (i === idx ? { ...p, name } : p)));
  };

  const updatePlayerGrade = (idx: number, grade: GradeLevel) => {
    setPreviewGrade(grade);
    setRosterDraft((prev) => prev.map((p, i) => (i === idx ? { ...p, grade } : p)));
  };

  const setAllGrades = (grade: GradeLevel) => {
    setPreviewGrade(grade);
    setRosterDraft((prev) => prev.map((p) => ({ ...p, grade })));
  };

  const cyclePlayerShip = (idx: number) => {
    setRosterDraft((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, shipVariant: (p.shipVariant + 1) % 6 } : p))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedRoster = rosterDraft.map((p, idx) => ({
      ...p,
      name: p.name.trim() || `Player ${idx + 1}`,
    }));
    onSavePlayersAndStart(cleanedRoster.slice(0, playerCount), cleanedRoster, questionLevel);
  };

  const playerCardsGridClass =
    playerCount === 1
      ? 'grid grid-cols-1 max-w-md'
      : playerCount === 2
        ? 'grid grid-cols-1 gap-4 sm:grid-cols-2'
        : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Hero Mission Briefing */}
      <section className="cosmic-panel relative grid grid-cols-1 items-stretch gap-6 overflow-hidden rounded-2xl border border-slate-700/75 p-6 sm:p-8 lg:grid-cols-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/45 to-transparent"
        />
        <div className="flex flex-col justify-center lg:col-span-7">
          <p className="text-sm font-medium text-sky-300">
            {playerCount === 1 ? 'Solo Space Math Explorer' : `${playerCount}-Player Space Math Crew`}{' '}
            <span aria-hidden="true">·</span> Grades 1 to 6
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
            Blast Off From Mercury to The Moon & The Sun
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
            {playerCount === 1
              ? `Fly solo from Mercury through Uranus, then to The Moon and The Sun! Answer math questions for your grade—every right answer boosts your rocket 1 step closer (+${STEP_PERCENT}%), and a wrong answer drifts 1 step farther away (-${STEP_PERCENT}%).`
              : `Every player flies their own Starship route from Mercury through Uranus, then to The Moon and The Sun! Spin the wheel above the stage to set all ${playerCount} turns, then answer math questions for that player’s grade (+${STEP_PERCENT}% forward, -${STEP_PERCENT}% back).`}
          </p>

          {progress.hasStarted && (
            <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-slate-800 pt-4 text-sm text-slate-300">
              <span>
                Active Explorer: <strong className="text-white">{progress.studentName}</strong> on{' '}
                {currentPlanet.name} ({Math.min(100, progress.currentStep * STEP_PERCENT)}%)
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {progress.studentName} Worlds:{' '}
                <strong className="font-mono-tabular text-amber-300">
                  {progress.completedMissions.length} / {PLANET_ORDER.length}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Team Stars:{' '}
                <strong className="font-mono-tabular text-amber-300">{progress.stars}</strong>
              </span>
            </div>
          )}
        </div>

        <div className="cosmic-stage-well flex flex-col items-center justify-center rounded-xl border border-slate-800/90 p-6 lg:col-span-5">
          <PlanetImage
            planet={progress.hasStarted ? currentPlanet : mercury}
            sizeClass="h-44 w-44 sm:h-52 sm:w-52"
          />
          <p className="mt-3 text-sm font-semibold text-slate-200">
            {progress.hasStarted
              ? `${progress.studentName}'s Destination: ${currentPlanet.name}`
              : 'First Mission: Planet Mercury'}
          </p>
          <p className="mt-1 text-xs text-slate-400 text-center">
            {progress.hasStarted
              ? `${currentPlanet.subtitle} · ${Math.max(0, TOTAL_ROUTE_STEPS - progress.currentStep)} steps to orbit`
              : 'Begin your personal route at Mercury'}
          </p>
        </div>
      </section>

      {/* Player Count, Crew & Grade Roster Form */}
      <form
        onSubmit={handleSubmit}
        className="cosmic-panel rounded-2xl border border-slate-700/75 p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-white">
              {playerCount === 1 ? (
                <User className="h-5 w-5 text-sky-400" aria-hidden="true" />
              ) : (
                <Users className="h-5 w-5 text-sky-400" aria-hidden="true" />
              )}
              <span>Player Crew Setup</span>
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Choose how many people are playing (1 for Solo, or 2–6 with the Turn Spinwheel).
            </p>
          </div>

          {/* Quick Set All Grades */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">
              {playerCount === 1 ? 'Quick grade:' : 'Set all players:'}
            </span>
            {GRADE_CURRICULA.map((g) => (
              <button
                key={g.grade}
                type="button"
                onClick={() => setAllGrades(g.grade)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  previewGrade === g.grade
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                    : 'border-slate-700 bg-[#080D1B] text-slate-300 hover:border-slate-500'
                }`}
              >
                G{g.grade}
              </button>
            ))}
          </div>
        </div>

        {/* How Many People Are Playing Selector (1–6) */}
        <div className="rounded-xl border border-slate-800 bg-[#080D1B]/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-sm font-bold text-white">
                How many people are playing?
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {playerCount === 1
                  ? 'Solo mode selected — the turn spinwheel is hidden so you can fly right away.'
                  : `${playerCount}-player mode selected — spin the wheel to set everyone’s turn order.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Number of players">
              {[1, 2, 3, 4, 5, 6].map((count) => {
                const selected = playerCount === count;
                return (
                  <button
                    key={count}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPlayerCount(count)}
                    className={`rounded-xl border px-3.5 py-2 font-display text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                      selected
                        ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                        : 'border-slate-700 bg-[#0D1326] text-slate-200 hover:border-sky-400/70 hover:text-white'
                    }`}
                  >
                    {count === 1 ? '1 (Alone)' : `${count} Players`}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Question Level Selector (Easy, Medium, Hard, Impossible, or Mix) */}
        <div className="rounded-xl border border-slate-800 bg-[#080D1B]/90 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <Gauge className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>Math Level (Math Questions Only)</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {questionLevel === 'mix'
                  ? 'No level picked — math questions automatically mix Easy (20s), Medium (30s), Hard (40s), and Impossible (50s).'
                  : `Locked to ${questionLevel.charAt(0).toUpperCase() + questionLevel.slice(1)} (${
                      questionLevel === 'impossible'
                        ? '50 seconds'
                        : questionLevel === 'hard'
                          ? '40 seconds'
                          : questionLevel === 'medium'
                            ? '30 seconds'
                            : '20 seconds'
                    }). Click again to unpick.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Question difficulty level">
              {questionLevel === 'mix' ? (
                <span className="rounded-lg border border-sky-400/50 bg-sky-500/15 px-3 py-2 font-display text-xs font-bold text-sky-200 whitespace-nowrap">
                  Mixed (Auto)
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setQuestionLevel('mix')}
                  className="rounded-xl border border-sky-400/50 bg-sky-500/10 px-3 py-2 font-display text-xs font-bold text-sky-200 hover:bg-sky-500/20 whitespace-nowrap"
                >
                  Clear (Mix)
                </button>
              )}
              {LEVEL_OPTIONS.map((opt) => {
                const selected = questionLevel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setQuestionLevel((prev) => (prev === opt.id ? 'mix' : opt.id))
                    }
                    className={`rounded-xl border px-3.5 py-2 font-display text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                      selected
                        ? opt.activeClass
                        : 'border-slate-700 bg-[#0D1326] text-slate-200 hover:border-sky-400/70 hover:text-white'
                    }`}
                  >
                    {opt.label}{' '}
                    <span className={`text-[11px] font-semibold ${selected ? 'opacity-85' : 'text-slate-400'}`}>
                      · {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Player Cards (1 to 6) */}
        <div className={playerCardsGridClass}>
          {visiblePlayers.map((player, idx) => {
            const pPlanet = getPlanetById(player.currentPlanetId);
            return (
              <div
                key={player.id}
                className="rounded-xl border border-slate-800 bg-[#080D1B] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
                    <span
                      className="inline-block h-3 w-3 rounded-full"
                      style={{ backgroundColor: player.color }}
                      aria-hidden="true"
                    />
                    {playerCount === 1 ? 'Solo Explorer' : `Crew Slot ${idx + 1}`}
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-400">
                    {pPlanet.name} · {Math.min(100, player.currentStep * STEP_PERCENT)}%
                  </span>
                </div>

                <div>
                  <label htmlFor={`player-name-${idx}`} className="sr-only">
                    Player {idx + 1} Name
                  </label>
                  <input
                    id={`player-name-${idx}`}
                    type="text"
                    maxLength={18}
                    value={player.name}
                    onChange={(e) => updatePlayerName(idx, e.target.value)}
                    placeholder={`Player ${idx + 1}`}
                    className="w-full rounded-lg border border-slate-700 bg-[#0D1326] px-3 py-2 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`player-grade-${idx}`}
                    className="text-xs font-medium text-slate-400"
                  >
                    Math Grade:
                  </label>
                  <select
                    id={`player-grade-${idx}`}
                    value={player.grade}
                    onChange={(e) => updatePlayerGrade(idx, Number(e.target.value) as GradeLevel)}
                    className="rounded-lg border border-slate-700 bg-[#0D1326] px-3 py-1.5 text-xs font-semibold text-sky-300 focus:border-amber-400 focus:outline-none"
                  >
                    {GRADE_CURRICULA.map((g) => (
                      <option key={g.grade} value={g.grade}>
                        {g.label} ({g.ageHint})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Rocket3DThumb
                      variant={player.shipVariant}
                      color={player.color}
                      sizeClass="h-9 w-6 shrink-0"
                      alt={`${SHIP_NAMES[player.shipVariant % 6]} 3D Preview`}
                    />
                    <span className="truncate text-xs font-medium text-slate-300">
                      {SHIP_NAMES[player.shipVariant % 6]}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => cyclePlayerShip(idx)}
                    className="shrink-0 rounded-md border border-slate-700 bg-[#0D1326] px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:border-amber-400 whitespace-nowrap"
                  >
                    Change Ship
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Grade Curriculum Preview */}
        <div className="rounded-xl border border-slate-800 bg-[#080D1B] p-4">
          <p className="text-sm font-semibold text-sky-300">
            {activeGradeInfo.label} Math Topics Preview
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-300">
            {activeGradeInfo.topics.map((topic, index) => (
              <span key={topic} className="inline-flex items-center gap-3">
                <span>{topic}</span>
                {index < activeGradeInfo.topics.length - 1 && (
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
          <button
            type="submit"
            className="inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-7 py-3.5 font-display text-lg font-bold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap"
          >
            <Rocket className="h-5 w-5" aria-hidden="true" />
            <span>
              {progress.hasStarted
                ? `Continue Mission to ${currentPlanet.name}`
                : 'Launch First Mission to Mercury'}
            </span>
          </button>

          {progress.hasStarted && (
            <div className="flex flex-wrap items-center gap-3">
              {playerCount > 1 && (progress.turnOrder?.length ?? 0) > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    onResetTurns();
                    setTurnsResetNotice(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-400/10 px-4 py-2 text-sm font-semibold text-amber-200 hover:border-amber-300 hover:bg-amber-400/20 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset Turns</span>
                </button>
              ) : (
                playerCount > 1 &&
                turnsResetNotice && (
                  <span className="text-xs font-semibold text-emerald-300">
                    Turns reset! Spin again on mission launch.
                  </span>
                )
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:border-slate-500 hover:text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset Progress</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-rose-300">Start back at Mercury?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetAdventure();
                    }}
                    className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-400 whitespace-nowrap"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
