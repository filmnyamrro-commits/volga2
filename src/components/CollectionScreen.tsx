import { useState } from 'react';
import { Award, Lock } from 'lucide-react';
import { PLANETS } from '../data/planets';
import { PlanetData, PlayerProfile, StudentProgress } from '../types/game';
import { PlanetImage } from './PlanetImage';

interface CollectionScreenProps {
  progress: StudentProgress;
  onSelectPlayer: (index: number) => void;
}

export function CollectionScreen({ progress, onSelectPlayer }: CollectionScreenProps) {
  const activePlayer: PlayerProfile =
    progress.players[progress.activePlayerIndex] ?? progress.players[0];

  const discoveredPlanets = PLANETS.filter((p) =>
    activePlayer.completedMissions.includes(p.id)
  );
  const [selectedPlanet, setSelectedPlanet] = useState<PlanetData>(
    discoveredPlanets[discoveredPlanets.length - 1] ?? PLANETS[0]
  );

  const isSelectedDiscovered = activePlayer.completedMissions.includes(selectedPlanet.id);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-sky-300">
            Astronomical Discovery Log <span aria-hidden="true">·</span> Real Space Imagery
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
            {activePlayer.name}’s Discovered Planets
          </h1>
        </div>
        <div className="font-mono-tabular text-sm text-slate-300">
          Collected: <strong className="text-amber-300">{discoveredPlanets.length}</strong> /{' '}
          {PLANETS.length}
        </div>
      </div>

      {/* Multi-Player Collection Switcher */}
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
                <span className="mt-1 font-mono-tabular text-[11px] text-slate-400">
                  {player.completedMissions.length} / {PLANETS.length} worlds
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Selector Strip of All 9 Destinations */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
        {PLANETS.map((planet) => {
          const discovered = activePlayer.completedMissions.includes(planet.id);
          const active = selectedPlanet.id === planet.id;
          return (
            <button
              key={planet.id}
              type="button"
              onClick={() => setSelectedPlanet(planet)}
              className={`flex flex-col items-center rounded-xl border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                active
                  ? 'border-amber-400 bg-[#121A36]'
                  : 'border-slate-800 bg-[#0B1020] hover:border-slate-600'
              }`}
            >
              <PlanetImage
                planet={planet}
                sizeClass="h-14 w-14"
                locked={!discovered}
              />
              <span className="mt-2 text-xs font-semibold text-white truncate max-w-full">
                {discovered ? planet.name : `Stage ${planet.order}`}
              </span>
              <span className="text-[11px] text-slate-400">
                {discovered ? 'Discovered' : 'Locked'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Detailed Planet Showcase */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1326] p-6 sm:p-8">
        {isSelectedDiscovered ? (
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex flex-col items-center lg:col-span-4">
              <PlanetImage planet={selectedPlanet} sizeClass="h-52 w-52 sm:h-60 sm:w-60" />
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-amber-300">
                <Award className="h-4 w-4" aria-hidden="true" />
                <span>{selectedPlanet.badgeTitle}</span>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-8">
              <div>
                <p className="text-xs font-medium text-sky-300">
                  Destination {selectedPlanet.order} of {PLANETS.length}{' '}
                  <span aria-hidden="true">·</span> {selectedPlanet.subtitle}
                </p>
                <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                  {selectedPlanet.name}
                </h2>
                <p className="mt-2 text-base leading-relaxed text-slate-300">
                  {selectedPlanet.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-y border-slate-800 py-4 sm:grid-cols-4 text-sm">
                <div>
                  <p className="text-xs text-slate-400">Distance from Sun</p>
                  <p className="mt-0.5 font-mono-tabular font-semibold text-white">
                    {selectedPlanet.distanceFromSun}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Diameter</p>
                  <p className="mt-0.5 font-mono-tabular font-semibold text-white">
                    {selectedPlanet.diameter}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Year Length</p>
                  <p className="mt-0.5 font-mono-tabular font-semibold text-white">
                    {selectedPlanet.yearLength}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Moons</p>
                  <p className="mt-0.5 font-mono-tabular font-semibold text-white">
                    {selectedPlanet.moonsCount}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-display text-base font-bold text-white">Key Science Facts</h3>
                <ul className="mt-2 space-y-2 text-sm text-slate-300">
                  {selectedPlanet.facts.map((fact, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono-tabular text-xs font-bold text-amber-300 mt-1">
                        0{idx + 1}.
                      </span>
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-10 text-center">
            <PlanetImage planet={selectedPlanet} sizeClass="h-36 w-36" locked />
            <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Uncharted Destination {selectedPlanet.order}</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">
              {activePlayer.name} Has Not Reached {selectedPlanet.name} Yet
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              Complete {activePlayer.name}’s earlier Solar System missions to unlock{' '}
              {selectedPlanet.name}’s real photograph and discovery facts!
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
