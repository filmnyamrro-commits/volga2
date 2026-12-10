import { CheckCircle2, Lock, Rocket } from 'lucide-react';
import { PLANETS } from '../data/planets';
import {
  PlanetData,
  PlayerProfile,
  STEP_PERCENT,
  StudentProgress,
  TOTAL_ROUTE_STEPS,
} from '../types/game';
import { PlanetImage } from './PlanetImage';

interface SolarMapScreenProps {
  progress: StudentProgress;
  onSelectPlayer: (index: number) => void;
  onSelectPlanet: (planet: PlanetData) => void;
}

export function SolarMapScreen({
  progress,
  onSelectPlayer,
  onSelectPlanet,
}: SolarMapScreenProps) {
  const activePlayer: PlayerProfile =
    progress.players[progress.activePlayerIndex] ?? progress.players[0];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-sky-300">
            Personal Solar System Route <span aria-hidden="true">·</span> Mercury to Uranus, The Moon
            & The Sun
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
            {activePlayer.name}’s Solar System Map
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Each player flies their own route! Complete {TOTAL_ROUTE_STEPS} math steps at each
            destination to unlock the next—after Uranus, fly to The Moon and then The Sun.
          </p>
        </div>
        <div className="font-mono-tabular text-sm text-slate-300">
          {activePlayer.name} Discovered:{' '}
          <strong className="text-amber-300">{activePlayer.completedMissions.length}</strong> /{' '}
          {PLANETS.length}
        </div>
      </div>

      {/* Multi-Player Route Switcher */}
      {progress.players.length > 1 && (
        <div
          className={`grid grid-cols-2 gap-2.5 ${
            progress.players.length === 2
              ? 'sm:grid-cols-2'
              : progress.players.length === 3
                ? 'sm:grid-cols-3'
                : progress.players.length === 4
                  ? 'sm:grid-cols-4'
                  : progress.players.length === 5
                    ? 'sm:grid-cols-3 lg:grid-cols-5'
                    : 'sm:grid-cols-3 lg:grid-cols-6'
          }`}
        >
          {progress.players.map((player, idx) => {
            const selected = idx === progress.activePlayerIndex;
            const pPlanet = PLANETS.find((p) => p.id === player.currentPlanetId) ?? PLANETS[0];
            return (
              <button
                key={player.id}
                type="button"
                onClick={() => onSelectPlayer(idx)}
                className={`flex flex-col rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  selected
                    ? 'border-amber-400 bg-[#121A36]'
                    : 'border-slate-800 bg-[#0B1020] hover:border-slate-600'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white truncate">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: player.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{player.name}</span>
                </span>
                <span className="mt-1 text-[11px] text-slate-400 truncate">
                  {pPlanet.name} · {Math.min(100, player.currentStep * STEP_PERCENT)}%
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLANETS.map((planet, index) => {
          const isUnlocked = activePlayer.unlockedPlanets.includes(planet.id);
          const isCompleted = activePlayer.completedMissions.includes(planet.id);
          const isCurrent = activePlayer.currentPlanetId === planet.id;
          const prevPlanet = index > 0 ? PLANETS[index - 1] : null;
          const playersOnPlanet = progress.players.filter((p) => p.currentPlanetId === planet.id);

          return (
            <div
              key={planet.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
                isCurrent
                  ? 'border-amber-400/70 bg-[#101831]'
                  : isUnlocked
                    ? 'border-slate-800 bg-[#0D1326]'
                    : 'border-slate-800/60 bg-[#090D1A]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono-tabular font-semibold">
                    Mission 0{planet.order}
                  </span>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Completed
                    </span>
                  ) : isCurrent ? (
                    <span className="font-semibold text-amber-300">
                      Active ({Math.min(100, activePlayer.currentStep * STEP_PERCENT)}%)
                    </span>
                  ) : isUnlocked ? (
                    <span className="font-semibold text-sky-300">Unlocked</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Locked
                    </span>
                  )}
                </div>

                <div className="my-5 flex justify-center">
                  <PlanetImage
                    planet={planet}
                    sizeClass="h-32 w-32"
                    locked={!isUnlocked}
                  />
                </div>

                <h2 className="font-display text-xl font-bold text-white">{planet.name}</h2>
                <p className="mt-1 text-xs text-slate-400">{planet.subtitle}</p>

                {playersOnPlanet.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {playersOnPlanet.map((p) => (
                      <span
                        key={p.id}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-300"
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: p.color }}
                          aria-hidden="true"
                        />
                        <span>{p.name}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-800/80">
                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectPlanet(planet)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors whitespace-nowrap ${
                      isCurrent
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'bg-sky-500/15 text-sky-200 border border-sky-400/35 hover:bg-sky-500/25'
                    }`}
                  >
                    <Rocket className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isCurrent
                        ? 'Continue Route'
                        : isCompleted
                          ? 'Replay Mission'
                          : 'Fly Here'}
                    </span>
                  </button>
                ) : (
                  <p className="text-center text-xs text-slate-500 py-2">
                    Complete {prevPlanet?.name ?? 'previous planet'} first
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
