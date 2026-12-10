import { Award, ArrowRight, BookOpen, CheckCircle2, Music, Printer, Star, Trophy } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getNextPlanet, PLANET_ORDER } from '../data/planets';
import { MissionCertificate, PlanetData, StudentProgress } from '../types/game';
import { PlanetImage } from './PlanetImage';

interface ArrivalScreenProps {
  planet: PlanetData;
  progress: StudentProgress;
  latestCertificate: MissionCertificate | null;
  nextTurnLabel?: string | null;
  onContinueNextTurn?: () => void;
  onContinueNextPlanet: (nextPlanet: PlanetData) => void;
  onReplayPlanet: () => void;
  onOpenCollection: () => void;
  onOpenAwards: () => void;
}

export function ArrivalScreen({
  planet,
  progress,
  latestCertificate,
  nextTurnLabel,
  onContinueNextTurn,
  onContinueNextPlanet,
  onReplayPlanet,
  onOpenCollection,
  onOpenAwards,
}: ArrivalScreenProps) {
  const nextPlanet = getNextPlanet(planet.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Celebratory Arrival Hero */}
      <section className="cosmic-panel relative overflow-hidden rounded-2xl border border-amber-400/45 p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background: `radial-gradient(circle at 22% 50%, ${planet.accentHex}33 0%, rgba(11,17,36,0) 60%)`,
          }}
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="flex flex-col items-center lg:col-span-5">
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-full border border-dashed border-amber-400/35 animate-orbit-slow"
              />
              <PlanetImage planet={planet} sizeClass="h-52 w-52 sm:h-64 sm:w-64" />
            </div>
            <p className="mt-4 font-mono-tabular text-sm font-bold text-emerald-300 inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>100% Orbit Reached</span>
            </p>
          </div>

          <div className="lg:col-span-7">
            <p className="text-sm font-semibold text-amber-300">
              Mission Accomplished <span aria-hidden="true">·</span> Destination {planet.order} of{' '}
              {PLANET_ORDER.length}
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold text-white sm:text-5xl text-balance">
              Welcome to {planet.name}, {progress.studentName}!
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-200">{planet.description}</p>

            {/* Discovery Badge Reward */}
            <div className="mt-5 flex items-start gap-3.5 rounded-xl border border-amber-400/35 bg-amber-950/25 p-4">
              <Award className="mt-0.5 h-7 w-7 shrink-0 text-amber-300" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-amber-300">Planet Discovery Reward Earned</p>
                <p className="font-display text-lg font-bold text-white">{planet.badgeTitle}</p>
                <p className="text-sm text-slate-300">{planet.badgeSummary}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {nextPlanet ? (
                <button
                  type="button"
                  onClick={() => onContinueNextPlanet(nextPlanet)}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
                >
                  <span>Next Mission: Fly to {nextPlanet.name}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <>
                  {onContinueNextTurn && nextTurnLabel && (
                    <button
                      type="button"
                      onClick={onContinueNextTurn}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 font-display text-base font-bold text-slate-950 transition-colors hover:bg-emerald-300 whitespace-nowrap"
                    >
                      <span>{nextTurnLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenAwards}
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap"
                  >
                    <Star className="h-4 w-4" aria-hidden="true" />
                    <span>View Grand Solar System Awards</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onOpenCollection}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3.5 text-sm font-semibold text-white hover:border-slate-500 whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Planet Collection</span>
              </button>

              <button
                type="button"
                onClick={onReplayPlanet}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 px-4 py-3.5 text-sm font-medium text-slate-300 hover:border-slate-600 hover:text-white whitespace-nowrap"
              >
                <span>Fly {planet.name} Again</span>
              </button>

              <button
                type="button"
                onClick={() => soundEngine.playArrival()}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3.5 text-sm font-semibold text-amber-200 hover:border-amber-400 hover:bg-amber-500/20 whitespace-nowrap"
              >
                <Music className="h-4 w-4" aria-hidden="true" />
                <span>Play Champions Song</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Real Astronomical Telemetry & Fun Facts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800 bg-[#0D1326] p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-white">Real Space Data</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Distance from Sun</dt>
              <dd className="font-mono-tabular font-semibold text-white">{planet.distanceFromSun}</dd>
            </div>
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Diameter</dt>
              <dd className="font-mono-tabular font-semibold text-white">{planet.diameter}</dd>
            </div>
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Year Length</dt>
              <dd className="font-mono-tabular font-semibold text-white">{planet.yearLength}</dd>
            </div>
            <div className="flex justify-between border-b border-slate-800/80 pb-2">
              <dt className="text-slate-400">Moons</dt>
              <dd className="font-mono-tabular font-semibold text-white">{planet.moonsCount}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Temperature</dt>
              <dd className="font-mono-tabular font-semibold text-white">{planet.temperature}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0D1326] p-6 lg:col-span-7">
          <h2 className="font-display text-lg font-bold text-white">
            Amazing Science Facts About {planet.name}
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-200">
            {planet.facts.map((fact, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="font-mono-tabular text-xs font-bold text-amber-300 mt-1">
                  0{idx + 1}.
                </span>
                <span>{fact}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Mission Completion Certificate Preview */}
      {latestCertificate && (
        <section className="print-certificate rounded-2xl border-2 border-amber-400/60 bg-[#090F22] p-6 sm:p-8 shadow-[0_0_40px_rgba(251,191,36,0.08)]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                VolgaMathFrienZ · Official Winner Certificate
              </p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
                {latestCertificate.certificateTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-400/15 px-4 py-2 font-display text-base font-extrabold text-amber-200">
                <Trophy className="h-5 w-5 text-amber-300" aria-hidden="true" />
                <span>{latestCertificate.placeLabel ?? '1st Place'}</span>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="no-print inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:border-amber-400 hover:text-amber-300 whitespace-nowrap"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>Print Certificate</span>
              </button>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-amber-400/25 bg-[#0D1530] p-5 text-center sm:p-6">
            <p className="font-display text-sm font-bold uppercase tracking-widest text-amber-300">
              Congratulations!
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
              {latestCertificate.studentName}
            </p>
            <p className="mt-1 text-sm font-bold text-sky-300">
              {latestCertificate.placeLabel ?? '1st Place'} · {latestCertificate.planetName} Champion
            </p>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-200">
              {latestCertificate.congratulationMessage ??
                `Congratulations, ${latestCertificate.studentName}! You proudly earned ${latestCertificate.placeLabel ?? '1st Place'} and completed your space math mission to ${latestCertificate.planetName}!`}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
            <div>
              <p className="text-slate-400">Player Name</p>
              <p className="mt-0.5 font-display text-lg font-bold text-white">
                {latestCertificate.studentName}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Place & Grade</p>
              <p className="mt-0.5 font-mono-tabular text-lg font-bold text-amber-300">
                {latestCertificate.placeLabel ?? '1st Place'} · G{latestCertificate.grade}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Mission Accuracy</p>
              <p className="mt-0.5 font-mono-tabular text-lg font-bold text-emerald-300">
                {latestCertificate.accuracyPercent}%
              </p>
            </div>
            <div>
              <p className="text-slate-400">Completed Date</p>
              <p className="mt-0.5 font-mono-tabular text-base font-semibold text-slate-200">
                {latestCertificate.completedAt}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
