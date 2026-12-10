import { useEffect, useState } from 'react';
import { Award, CheckCircle2, FileCheck2, Printer, Star, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, PLANETS } from '../data/planets';
import { MissionCertificate, PlayerProfile, StudentProgress } from '../types/game';
import { PlanetImage } from './PlanetImage';

interface AwardsScreenProps {
  progress: StudentProgress;
  onSelectPlayer: (index: number) => void;
}

export function AwardsScreen({ progress, onSelectPlayer }: AwardsScreenProps) {
  const activePlayer: PlayerProfile =
    progress.players[progress.activePlayerIndex] ?? progress.players[0];

  const [activeCertificate, setActiveCertificate] = useState<MissionCertificate | null>(
    activePlayer.certificates[activePlayer.certificates.length - 1] ?? null
  );

  useEffect(() => {
    setActiveCertificate(
      activePlayer.certificates[activePlayer.certificates.length - 1] ?? null
    );
  }, [activePlayer.id, activePlayer.certificates]);

  const accuracy =
    activePlayer.answeredCount > 0
      ? Math.round((activePlayer.correctCount / activePlayer.answeredCount) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Multi-Player Awards Switcher */}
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
                  {player.stars} ★ · {player.score} pts
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Header & Player Lifetime Stats */}
      <section className="rounded-2xl border border-slate-800 bg-[#0B1020] p-6 sm:p-8">
        <p className="text-sm font-medium text-amber-300">
          Astronaut Honors <span aria-hidden="true">·</span> {activePlayer.name} (Grade{' '}
          {activePlayer.grade})
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
          {activePlayer.name}’s Badges, Achievements & Certificates
        </h1>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-800 pt-5 sm:grid-cols-4">
          <div>
            <p className="text-xs text-slate-400">Player Score</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-white">
              {activePlayer.score.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Mission Stars</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-amber-300">
              {activePlayer.stars}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Best Answer Streak</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-sky-300">
              {activePlayer.bestStreak}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Player Accuracy</p>
            <p className="mt-1 font-mono-tabular text-2xl font-bold text-emerald-300">
              {accuracy}%
            </p>
          </div>
        </div>
      </section>

      {/* Planet & Space Badges */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-300" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold text-white">Planet & Space Badges</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLANETS.map((planet) => {
            const earned = activePlayer.completedMissions.includes(planet.id);
            return (
              <div
                key={planet.id}
                className={`flex items-center gap-4 rounded-xl border p-4 ${
                  earned
                    ? 'border-amber-400/45 bg-[#0E162D]'
                    : 'border-slate-800/80 bg-[#090D1A] opacity-65'
                }`}
              >
                <PlanetImage planet={planet} sizeClass="h-16 w-16 shrink-0" locked={!earned} />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-400">
                    {earned ? 'Earned' : 'Locked'}
                  </p>
                  <p className="font-display text-base font-bold text-white truncate">
                    {planet.badgeTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400 line-clamp-2">
                    {earned ? planet.badgeSummary : `Complete ${planet.name} mission`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievement Awards */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-sky-300" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold text-white">Achievement Awards</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ACHIEVEMENTS.map((ach) => {
            const earned = activePlayer.earnedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-5 ${
                  earned
                    ? 'border-emerald-500/45 bg-[#0D1729]'
                    : 'border-slate-800 bg-[#090D1A] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Star
                    className={`h-5 w-5 ${earned ? 'text-amber-300 fill-amber-300' : 'text-slate-600'}`}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-xs font-semibold ${
                      earned ? 'text-emerald-300' : 'text-slate-500'
                    }`}
                  >
                    {earned ? 'Unlocked' : ach.requirementLabel}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-white">{ach.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mission Completion Certificates */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-5 w-5 text-emerald-300" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold text-white">
            Mission Completion Certificates
          </h2>
        </div>

        {activePlayer.certificates.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0B1020] p-6 text-sm text-slate-400">
            {activePlayer.name} hasn’t completed Mercury yet. Reach 100% on Mercury to earn their
            first Mission Completion Certificate!
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {activePlayer.certificates.map((cert) => {
                const selected = activeCertificate?.id === cert.id;
                return (
                  <button
                    key={cert.id}
                    type="button"
                    onClick={() => setActiveCertificate(cert)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-slate-800 bg-[#0B1020] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>{cert.planetName}</span>
                  </button>
                );
              })}
            </div>

            {activeCertificate && (
              <div className="print-certificate rounded-2xl border-2 border-amber-400/55 bg-[#0A1022] p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      VolgaMathFrienZ <span aria-hidden="true">·</span> Official Winner Certificate
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
                      {activeCertificate.certificateTitle}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-400/15 px-3.5 py-2 font-display text-sm font-extrabold text-amber-200">
                      <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                      <span>{activeCertificate.placeLabel ?? '1st Place'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="no-print inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
                    >
                      <Printer className="h-4 w-4" aria-hidden="true" />
                      <span>Print Certificate</span>
                    </button>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-amber-400/25 bg-[#0D1530] p-5 text-center">
                  <p className="font-display text-xs font-bold uppercase tracking-widest text-amber-300">
                    Congratulations!
                  </p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {activeCertificate.studentName}
                  </p>
                  <p className="mt-1 text-sm font-bold text-sky-300">
                    {activeCertificate.placeLabel ?? '1st Place'} · Grade {activeCertificate.grade}
                  </p>
                  <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
                    {activeCertificate.congratulationMessage ??
                      `Congratulations, ${activeCertificate.studentName}! You proudly achieved ${activeCertificate.placeLabel ?? '1st Place'} and landed on ${activeCertificate.planetName}!`}
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
                  <div>
                    <p className="text-slate-400">Mission Accuracy</p>
                    <p className="mt-0.5 font-mono-tabular text-lg font-bold text-emerald-300">
                      {activeCertificate.accuracyPercent}%
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Player Score</p>
                    <p className="mt-0.5 font-mono-tabular text-lg font-bold text-sky-300">
                      {activeCertificate.scoreAtCompletion.toLocaleString()} pts
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Date Earned</p>
                    <p className="mt-0.5 font-mono-tabular text-base font-semibold text-slate-200">
                      {activeCertificate.completedAt}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
