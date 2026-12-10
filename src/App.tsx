import { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Star, Users, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { ArrivalScreen } from './components/ArrivalScreen';
import { AwardsScreen } from './components/AwardsScreen';
import { CollectionScreen } from './components/CollectionScreen';
import { formatTurnOrdinal, PlayerSpinWheel } from './components/PlayerSpinWheel';
import { QuestionDeck } from './components/QuestionDeck';
import { SetupScreen } from './components/SetupScreen';
import { SolarMapScreen } from './components/SolarMapScreen';
import { SpaceTravelStage } from './components/SpaceTravelStage';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { getNextPlanet, getPlanetById, PLANET_ORDER } from './data/planets';
import { generateMathQuestion } from './engine/mathGenerator';
import {
  createInitialProgress,
  loadProgress,
  resetProgressStorage,
  saveProgress,
} from './storage/progressStorage';
import {
  GameView,
  GradeLevel,
  MathQuestion,
  MissionCertificate,
  PlanetData,
  PlayerProfile,
  STEP_PERCENT,
  StudentProgress,
  TOTAL_ROUTE_STEPS,
} from './types/game';

function evaluatePlayerAchievements(player: PlayerProfile): string[] {
  const earned = new Set(player.earnedAchievements);
  if (player.correctCount >= 1) earned.add('first_step');
  if (player.bestStreak >= 5) earned.add('streak_5');
  if (player.bestStreak >= 10) earned.add('streak_10');
  if (player.completedMissions.includes('mercury')) earned.add('mercury_unlocked');
  if (
    ['mercury', 'venus', 'earth', 'mars'].every((id) =>
      player.completedMissions.includes(id as PlayerProfile['currentPlanetId'])
    )
  ) {
    earned.add('inner_planets');
  }
  if (player.stars >= 25) earned.add('stars_25');
  if (player.stars >= 50) earned.add('stars_50');
  if (player.completedMissions.length >= PLANET_ORDER.length) earned.add('galaxy_master');
  return Array.from(earned);
}

function formatOrdinalPlace(rank: number): string {
  if (rank === 1) return '1st Place';
  if (rank === 2) return '2nd Place';
  if (rank === 3) return '3rd Place';
  return `${rank}th Place`;
}

function computePlayerPlace(players: PlayerProfile[], targetId: string): number {
  const sorted = [...players].sort((a, b) => {
    if (b.completedMissions.length !== a.completedMissions.length) {
      return b.completedMissions.length - a.completedMissions.length;
    }
    const orderA = PLANET_ORDER.indexOf(a.currentPlanetId);
    const orderB = PLANET_ORDER.indexOf(b.currentPlanetId);
    if (orderB !== orderA) return orderB - orderA;
    if (b.currentStep !== a.currentStep) return b.currentStep - a.currentStep;
    if (b.score !== a.score) return b.score - a.score;
    return b.stars - a.stars;
  });
  const idx = sorted.findIndex((p) => p.id === targetId);
  return idx >= 0 ? idx + 1 : 1;
}

function buildCongratulationMessage(
  name: string,
  placeLabel: string,
  planetName: string,
  isFinalWorld: boolean
): string {
  if (isFinalWorld) {
    return `Congratulations, ${name}! You championed the entire Solar System, finished in ${placeLabel}, and conquered ${planetName}—we are the champions!`;
  }
  if (placeLabel === '1st Place') {
    return `Congratulations, ${name}! You soared to 1st Place and landed triumphantly on ${planetName} with outstanding math skills!`;
  }
  return `Congratulations, ${name}! You proudly earned ${placeLabel} and completed your mission to ${planetName}—keep shining among the stars!`;
}

function syncActivePlayerTopLevel(
  prev: StudentProgress,
  players: PlayerProfile[],
  activeIndex: number
): StudentProgress {
  const active = players[activeIndex] ?? players[0];
  return {
    ...prev,
    players,
    activePlayerIndex: activeIndex,
    studentName: active.name,
    grade: active.grade,
    currentPlanetId: active.currentPlanetId,
    currentStep: active.currentStep,
    unlockedPlanets: active.unlockedPlanets,
    completedMissions: active.completedMissions,
    currentStreak: active.currentStreak,
    bestStreak: active.bestStreak,
    earnedAchievements: active.earnedAchievements,
    certificates: active.certificates,
  };
}

export default function App() {
  const [progress, setProgress] = useState<StudentProgress>(() => loadProgress());
  const [view, setView] = useState<GameView>(() =>
    loadProgress().hasStarted ? 'PLAYING' : 'SETUP'
  );

  const activePlayer = progress.players[progress.activePlayerIndex] ?? progress.players[0];

  const recentFingerprintsRef = useRef<string[]>([]);
  const [question, setQuestion] = useState<MathQuestion>(() => {
    const initial = loadProgress();
    const initialPlayer = initial.players[initial.activePlayerIndex] ?? initial.players[0];
    const q = generateMathQuestion(initialPlayer.grade, []);
    recentFingerprintsRef.current = [q.fingerprint];
    return q;
  });

  const QUESTION_SECONDS = 20;
  const [turnOrder, setTurnOrder] = useState<number[]>(() => progress.turnOrder ?? []);
  const [currentTurnSlot, setCurrentTurnSlot] = useState<number>(
    () => progress.currentTurnSlot ?? 0
  );
  const [needsSpin, setNeedsSpin] = useState<boolean>(
    () => (progress.turnOrder?.length ?? 0) < progress.players.length
  );
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [feedbackMode, setFeedbackMode] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [stepMotion, setStepMotion] = useState<'idle' | 'up' | 'down'>('idle');
  const [didStepBack, setDidStepBack] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(QUESTION_SECONDS);
  const [timedOut, setTimedOut] = useState(false);
  const [latestCertificate, setLatestCertificate] = useState<MissionCertificate | null>(null);

  // Per-player mission accuracy tracking for certificates
  const missionStatsByPlayerRef = useRef<Record<string, { correct: number; answered: number }>>({});

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    if (progress.hasStarted) {
      soundEngine.configure(progress.musicEnabled, progress.sfxEnabled);
    } else {
      soundEngine.configure(false, progress.sfxEnabled);
    }
    return () => {
      soundEngine.stopMusic();
    };
  }, [progress.musicEnabled, progress.sfxEnabled, progress.hasStarted]);

  const loadFreshQuestion = useCallback((grade: GradeLevel) => {
    const nextQ = generateMathQuestion(grade, recentFingerprintsRef.current);
    recentFingerprintsRef.current = [...recentFingerprintsRef.current.slice(-29), nextQ.fingerprint];
    setQuestion(nextQ);
    setSelectedIndex(null);
    setFeedbackMode('idle');
    setStepMotion('idle');
    setDidStepBack(false);
    setTimeLeft(QUESTION_SECONDS);
    setTimedOut(false);
  }, []);

  const currentPlanet = getPlanetById(activePlayer.currentPlanetId);

  const handleSavePlayersAndStart = (updatedPlayers: PlayerProfile[]) => {
    soundEngine.playLaunch();
    const allReachedSun = updatedPlayers.every((p) => p.completedMissions.includes('sun'));
    const keepLockedOrder = turnOrder.length >= updatedPlayers.length && !allReachedSun;
    const currentIdx = keepLockedOrder
      ? (turnOrder[currentTurnSlot] ?? progress.activePlayerIndex)
      : progress.activePlayerIndex;
    const chosenPlayer = updatedPlayers[currentIdx] ?? updatedPlayers[0];

    const nextOrder = keepLockedOrder ? turnOrder : [];
    const nextSlot = keepLockedOrder ? currentTurnSlot : 0;

    setProgress((prev) =>
      syncActivePlayerTopLevel(
        {
          ...prev,
          hasStarted: true,
          turnOrder: nextOrder,
          currentTurnSlot: nextSlot,
        },
        updatedPlayers,
        currentIdx
      )
    );
    if (progress.musicEnabled) {
      soundEngine.configure(true, progress.sfxEnabled);
    }
    loadFreshQuestion(chosenPlayer.grade);
    setTurnOrder(nextOrder);
    setCurrentTurnSlot(nextSlot);
    setNeedsSpin(!keepLockedOrder);
    setView('PLAYING');
  };

  const handleResetAdventure = () => {
    soundEngine.playClick();
    const fresh = resetProgressStorage();
    const resetState = createInitialProgress('Player 1', 1);
    setProgress(resetState);
    missionStatsByPlayerRef.current = {};
    recentFingerprintsRef.current = [];
    loadFreshQuestion(fresh.grade);
    setTurnOrder([]);
    setCurrentTurnSlot(0);
    setNeedsSpin(true);
    setView('SETUP');
  };

  const handlePlayerSelected = (playerIndex: number) => {
    if (feedbackMode !== 'idle') return;
    soundEngine.playWheelLand();
    const updatedOrder = turnOrder.includes(playerIndex)
      ? turnOrder
      : [...turnOrder, playerIndex];
    setTurnOrder(updatedOrder);
    setProgress((prev) =>
      syncActivePlayerTopLevel(
        { ...prev, turnOrder: updatedOrder, currentTurnSlot: 0 },
        prev.players,
        playerIndex
      )
    );
    setNeedsSpin(true);
  };

  const handleStartRound = () => {
    if (turnOrder.length < progress.players.length) return;
    const firstPlayerIdx = turnOrder[0];
    const firstPlayer = progress.players[firstPlayerIdx] ?? progress.players[0];
    setCurrentTurnSlot(0);
    setProgress((prev) =>
      syncActivePlayerTopLevel(
        { ...prev, turnOrder, currentTurnSlot: 0 },
        prev.players,
        firstPlayerIdx
      )
    );
    loadFreshQuestion(firstPlayer.grade);
    setNeedsSpin(false);
  };

  const handleResetTurns = () => {
    soundEngine.playClick();
    setTurnOrder([]);
    setCurrentTurnSlot(0);
    setNeedsSpin(true);
    setSelectedIndex(null);
    setFeedbackMode('idle');
    setStepMotion('idle');
    setDidStepBack(false);
    setTimeLeft(QUESTION_SECONDS);
    setTimedOut(false);
    setProgress((prev) => ({
      ...prev,
      turnOrder: [],
      currentTurnSlot: 0,
    }));
  };

  const handleSwitchPlayerInView = (playerIndex: number) => {
    soundEngine.playClick();
    const selected = progress.players[playerIndex] ?? progress.players[0];
    setProgress((prev) => syncActivePlayerTopLevel(prev, prev.players, playerIndex));
    if (view === 'PLAYING') {
      loadFreshQuestion(selected.grade);
    }
  };

  const applyWrongPenalty = useCallback(
    (isTimeout: boolean) => {
      const nextWrongStreak = (activePlayer.wrongStreak ?? 0) + 1;
      soundEngine.playWrong(nextWrongStreak);
      setFeedbackMode('wrong');
      setStepMotion('down');
      setDidStepBack(activePlayer.currentStep > 0);
      setTimedOut(isTimeout);

      setProgress((prev) => {
        const current = prev.players[prev.activePlayerIndex] ?? prev.players[0];
        const nextStep = Math.max(0, current.currentStep - 1);

        const updatedPlayer: PlayerProfile = {
          ...current,
          currentStep: nextStep,
          answeredCount: current.answeredCount + 1,
          currentStreak: 0,
          wrongStreak: (current.wrongStreak ?? 0) + 1,
        };
        updatedPlayer.earnedAchievements = evaluatePlayerAchievements(updatedPlayer);

        const updatedPlayers = prev.players.map((p, idx) =>
          idx === prev.activePlayerIndex ? updatedPlayer : p
        );

        return syncActivePlayerTopLevel(
          {
            ...prev,
            totalAnswered: prev.totalAnswered + 1,
          },
          updatedPlayers,
          prev.activePlayerIndex
        );
      });
    },
    [activePlayer.currentStep, activePlayer.wrongStreak]
  );

  useEffect(() => {
    if (view !== 'PLAYING' || needsSpin || feedbackMode !== 'idle') return;
    const intervalId = window.setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [view, needsSpin, feedbackMode, question.id]);

  useEffect(() => {
    if (view !== 'PLAYING' || needsSpin || feedbackMode !== 'idle' || timeLeft > 0) return;
    const playerId = activePlayer.id;
    const prevMissionStats = missionStatsByPlayerRef.current[playerId] ?? {
      correct: 0,
      answered: 0,
    };
    missionStatsByPlayerRef.current[playerId] = {
      correct: prevMissionStats.correct,
      answered: prevMissionStats.answered + 1,
    };
    applyWrongPenalty(true);
  }, [view, needsSpin, feedbackMode, timeLeft, activePlayer.id, applyWrongPenalty]);

  const handleSelectAnswer = (index: number) => {
    if (needsSpin || feedbackMode !== 'idle') return;
    setSelectedIndex(index);

    const isCorrect = index === question.correctIndex;
    const playerId = activePlayer.id;
    const prevMissionStats = missionStatsByPlayerRef.current[playerId] ?? {
      correct: 0,
      answered: 0,
    };
    missionStatsByPlayerRef.current[playerId] = {
      correct: prevMissionStats.correct + (isCorrect ? 1 : 0),
      answered: prevMissionStats.answered + 1,
    };

    if (isCorrect) {
      const nextStreak = activePlayer.currentStreak + 1;
      soundEngine.playCorrect(nextStreak);
      setFeedbackMode('correct');
      setStepMotion('up');
      setDidStepBack(false);
      setTimedOut(false);

      setProgress((prev) => {
        const current = prev.players[prev.activePlayerIndex] ?? prev.players[0];
        const nextStep = Math.min(TOTAL_ROUTE_STEPS, current.currentStep + 1);
        const nextStreakVal = current.currentStreak + 1;
        const streakBonus = nextStreakVal >= 3 ? 25 : 0;
        const earnedPts = 100 + streakBonus;

        const updatedPlayer: PlayerProfile = {
          ...current,
          currentStep: nextStep,
          score: current.score + earnedPts,
          stars: current.stars + 1,
          correctCount: current.correctCount + 1,
          answeredCount: current.answeredCount + 1,
          currentStreak: nextStreakVal,
          bestStreak: Math.max(current.bestStreak, nextStreakVal),
          wrongStreak: 0,
        };
        updatedPlayer.earnedAchievements = evaluatePlayerAchievements(updatedPlayer);

        const updatedPlayers = prev.players.map((p, idx) =>
          idx === prev.activePlayerIndex ? updatedPlayer : p
        );

        return syncActivePlayerTopLevel(
          {
            ...prev,
            score: prev.score + earnedPts,
            stars: prev.stars + 1,
            totalCorrect: prev.totalCorrect + 1,
            totalAnswered: prev.totalAnswered + 1,
          },
          updatedPlayers,
          prev.activePlayerIndex
        );
      });
    } else {
      // Incorrect answer: active player's Starship moves 1 step farther away from the planet (clamped at 0)
      applyWrongPenalty(false);
    }
  };

  const handleNextQuestion = () => {
    if (activePlayer.currentStep >= TOTAL_ROUTE_STEPS) {
      soundEngine.playArrival();
      const arrivedPlanet = getPlanetById(activePlayer.currentPlanetId);
      const nextPlanet = getNextPlanet(arrivedPlanet.id);
      const stats = missionStatsByPlayerRef.current[activePlayer.id] ?? {
        correct: TOTAL_ROUTE_STEPS,
        answered: TOTAL_ROUTE_STEPS,
      };
      const missionAccuracy =
        stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 100;

      const completedPreview = activePlayer.completedMissions.includes(arrivedPlanet.id)
        ? activePlayer.completedMissions
        : [...activePlayer.completedMissions, arrivedPlanet.id];
      const previewPlayers = progress.players.map((p, idx) =>
        idx === progress.activePlayerIndex
          ? { ...p, completedMissions: completedPreview, score: p.score + 250 }
          : p
      );
      const placeRank = computePlayerPlace(previewPlayers, activePlayer.id);
      const placeLabel = formatOrdinalPlace(placeRank);
      const congratulationMessage = buildCongratulationMessage(
        activePlayer.name,
        placeLabel,
        arrivedPlanet.name,
        arrivedPlanet.id === 'sun'
      );

      const newCert: MissionCertificate = {
        id: `cert-${activePlayer.id}-${arrivedPlanet.id}-${Date.now()}`,
        planetId: arrivedPlanet.id,
        planetName: arrivedPlanet.name,
        certificateTitle: arrivedPlanet.certificateTitle,
        studentName: activePlayer.name,
        grade: activePlayer.grade,
        scoreAtCompletion: activePlayer.score + 250,
        accuracyPercent: missionAccuracy,
        placeRank,
        placeLabel,
        congratulationMessage,
        completedAt: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
      };

      setLatestCertificate(newCert);

      setProgress((prev) => {
        const current = prev.players[prev.activePlayerIndex] ?? prev.players[0];
        const completed = current.completedMissions.includes(arrivedPlanet.id)
          ? current.completedMissions
          : [...current.completedMissions, arrivedPlanet.id];

        const unlocked =
          nextPlanet && !current.unlockedPlanets.includes(nextPlanet.id)
            ? [...current.unlockedPlanets, nextPlanet.id]
            : current.unlockedPlanets;

        const existingIndex = current.certificates.findIndex((c) => c.planetId === arrivedPlanet.id);
        const certificates =
          existingIndex >= 0
            ? current.certificates.map((c, i) => (i === existingIndex ? newCert : c))
            : [...current.certificates, newCert];

        const updatedPlayer: PlayerProfile = {
          ...current,
          completedMissions: completed,
          unlockedPlanets: unlocked,
          certificates,
          score: current.score + 250,
        };
        updatedPlayer.earnedAchievements = evaluatePlayerAchievements(updatedPlayer);

        const updatedPlayers = prev.players.map((p, idx) =>
          idx === prev.activePlayerIndex ? updatedPlayer : p
        );

        return syncActivePlayerTopLevel(
          {
            ...prev,
            score: prev.score + 250,
          },
          updatedPlayers,
          prev.activePlayerIndex
        );
      });

      setView('ARRIVAL');
      return;
    }

    advanceTurnOrNewRound();
  };

  const advanceTurnOrNewRound = () => {
    setSelectedIndex(null);
    setFeedbackMode('idle');
    setStepMotion('idle');
    setDidStepBack(false);
    setTimeLeft(QUESTION_SECONDS);
    setTimedOut(false);

    const allReachedSun = progress.players.every((p) => p.completedMissions.includes('sun'));
    if (turnOrder.length >= progress.players.length && !allReachedSun) {
      const nextSlot = (currentTurnSlot + 1) % turnOrder.length;
      const nextPlayerIdx = turnOrder[nextSlot];
      const nextPlayer = progress.players[nextPlayerIdx] ?? progress.players[0];
      setCurrentTurnSlot(nextSlot);
      setProgress((prev) =>
        syncActivePlayerTopLevel(
          { ...prev, turnOrder, currentTurnSlot: nextSlot },
          prev.players,
          nextPlayerIdx
        )
      );
      loadFreshQuestion(nextPlayer.grade);
      setNeedsSpin(false);
    } else {
      setTurnOrder([]);
      setCurrentTurnSlot(0);
      setProgress((prev) => ({ ...prev, turnOrder: [], currentTurnSlot: 0 }));
      setNeedsSpin(true);
    }
  };

  const handleRetryAfterWrong = () => {
    soundEngine.playClick();
    advanceTurnOrNewRound();
  };

  const handleContinueNextPlanet = (nextPlanet: PlanetData) => {
    soundEngine.stopChampionsSong();
    soundEngine.playLaunch();
    missionStatsByPlayerRef.current[activePlayer.id] = { correct: 0, answered: 0 };
    setProgress((prev) => {
      const updatedPlayers = prev.players.map((p, idx) =>
        idx === prev.activePlayerIndex
          ? { ...p, currentPlanetId: nextPlanet.id, currentStep: 0 }
          : p
      );
      return syncActivePlayerTopLevel(prev, updatedPlayers, prev.activePlayerIndex);
    });
    advanceTurnOrNewRound();
    setView('PLAYING');
  };

  const handleReplayCurrentPlanet = () => {
    soundEngine.stopChampionsSong();
    soundEngine.playLaunch();
    missionStatsByPlayerRef.current[activePlayer.id] = { correct: 0, answered: 0 };
    setProgress((prev) => {
      const updatedPlayers = prev.players.map((p, idx) =>
        idx === prev.activePlayerIndex ? { ...p, currentStep: 0 } : p
      );
      return syncActivePlayerTopLevel(prev, updatedPlayers, prev.activePlayerIndex);
    });
    advanceTurnOrNewRound();
    setView('PLAYING');
  };

  const handleSelectPlanetFromMap = (planet: PlanetData) => {
    if (!activePlayer.unlockedPlanets.includes(planet.id)) return;
    soundEngine.playLaunch();
    missionStatsByPlayerRef.current[activePlayer.id] = { correct: 0, answered: 0 };
    setProgress((prev) => {
      const updatedPlayers = prev.players.map((p, idx) => {
        if (idx !== prev.activePlayerIndex) return p;
        const keepStep =
          p.currentPlanetId === planet.id && p.currentStep < TOTAL_ROUTE_STEPS
            ? p.currentStep
            : 0;
        return { ...p, currentPlanetId: planet.id, currentStep: keepStep };
      });
      return syncActivePlayerTopLevel(
        { ...prev, hasStarted: true },
        updatedPlayers,
        prev.activePlayerIndex
      );
    });
    loadFreshQuestion(activePlayer.grade);
    if (turnOrder.length < progress.players.length) {
      setNeedsSpin(true);
    }
    setView('PLAYING');
  };

  const toggleMusic = () => {
    setProgress((prev) => {
      const nextVal = !prev.musicEnabled;
      soundEngine.configure(nextVal, prev.sfxEnabled);
      return { ...prev, musicEnabled: nextVal };
    });
  };

  const toggleSfx = () => {
    setProgress((prev) => {
      const nextVal = !prev.sfxEnabled;
      soundEngine.configure(prev.musicEnabled, nextVal);
      return { ...prev, sfxEnabled: nextVal };
    });
  };

  const navItems: Array<{ id: GameView; label: string }> = [
    { id: 'PLAYING', label: 'Mission' },
    { id: 'MAP', label: 'Solar Map' },
    { id: 'COLLECTION', label: 'Collection' },
    { id: 'AWARDS', label: 'Awards' },
  ];

  const handleNavigate = (targetView: GameView) => {
    soundEngine.playClick();
    if (targetView === 'PLAYING' && !progress.hasStarted) {
      setView('SETUP');
      return;
    }
    if (
      targetView === 'PLAYING' &&
      !needsSpin &&
      turnOrder.length >= progress.players.length
    ) {
      const turnPlayerIdx = turnOrder[currentTurnSlot];
      if (turnPlayerIdx !== undefined && turnPlayerIdx !== progress.activePlayerIndex) {
        setProgress((prev) => syncActivePlayerTopLevel(prev, prev.players, turnPlayerIdx));
      }
    }
    setView(targetView);
  };

  return (
    <div className="relative min-h-screen bg-[#050811] text-slate-100">
      <StarfieldCanvas celebrate={view === 'ARRIVAL'} />

      {/* Top Navigation Bar — Clean 3-Zone Contract */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-800/80 bg-[#050811]/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => handleNavigate(progress.hasStarted ? 'PLAYING' : 'SETUP')}
            className="font-display text-base font-extrabold tracking-tight text-white hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 sm:text-lg"
          >
            VolgaMathFrienZ
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {navItems.map((item) => {
              const active =
                view === item.id || (view === 'ARRIVAL' && item.id === 'PLAYING');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-amber-400 text-white'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setView('SETUP');
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700/90 bg-[#0D152C] px-3.5 py-2 text-xs font-semibold text-slate-100 hover:border-amber-400 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Users className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>6 Players & Grades</span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Row */}
        <div className="flex md:hidden items-center justify-around border-t border-slate-800/70 px-2 py-1.5 text-xs font-semibold">
          {navItems.map((item) => {
            const active =
              view === item.id || (view === 'ARRIVAL' && item.id === 'PLAYING');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`px-2.5 py-1 rounded-md whitespace-nowrap ${
                  active ? 'text-amber-300 bg-amber-400/10' : 'text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Mission Telemetry & Audio Control Bar */}
      <div className="no-print relative z-20 border-b border-slate-800/70 bg-[#080D1D]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 text-xs sm:text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activePlayer.color }}
                aria-hidden="true"
              />
              Turn:{' '}
              <strong className="text-amber-300">
                {!needsSpin
                  ? `${formatTurnOrdinal(currentTurnSlot + 1)} · ${activePlayer.name}`
                  : turnOrder.length >= progress.players.length
                    ? `Ready (${progress.players[turnOrder[0]]?.name ?? activePlayer.name} 1st)`
                    : `Spinning (${turnOrder.length}/${progress.players.length})`}
              </strong>
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>
              <strong className="text-sky-300">Grade {activePlayer.grade}</strong>
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span>
              Route: <strong className="text-white">{currentPlanet.name}</strong> (
              {Math.min(100, activePlayer.currentStep * STEP_PERCENT)}%)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <div className="flex items-center gap-3 font-mono-tabular text-xs sm:text-sm">
              <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
                <Star className="h-3.5 w-3.5 fill-amber-300" aria-hidden="true" />
                {activePlayer.stars}
              </span>
              <span className="text-slate-300">
                Score: <strong className="text-white">{activePlayer.score.toLocaleString()}</strong>
              </span>
              <span className="hidden sm:inline text-slate-400">
                Correct:{' '}
                <strong className="text-emerald-300">
                  {activePlayer.correctCount}/{activePlayer.answeredCount}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMusic}
                aria-pressed={progress.musicEnabled}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  progress.musicEnabled
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                <Music className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Music: {progress.musicEnabled ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={toggleSfx}
                aria-pressed={progress.sfxEnabled}
                aria-label={progress.sfxEnabled ? 'Turn sound effects off' : 'Turn sound effects on'}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  progress.sfxEnabled
                    ? 'border-amber-400/40 bg-amber-500/10 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                }`}
              >
                {progress.sfxEnabled ? (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">SFX</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Stage */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5">
        {view === 'SETUP' && (
          <SetupScreen
            progress={progress}
            onSavePlayersAndStart={handleSavePlayersAndStart}
            onResetAdventure={handleResetAdventure}
            onResetTurns={handleResetTurns}
          />
        )}

        {view === 'PLAYING' && (
          <div className="mx-auto max-w-7xl space-y-4">
            <h1 className="text-center font-display text-2xl font-extrabold tracking-tight bg-gradient-to-b from-white via-slate-100 to-sky-200 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(56,189,248,0.2)] sm:text-3xl text-balance">
              Welcome to VolgaMathFrienZ
            </h1>

            {/* Row 1: 6-Player Spinwheel Above Question & Rocket Route Panels */}
            <PlayerSpinWheel
              players={progress.players}
              activePlayerIndex={progress.activePlayerIndex}
              turnOrder={turnOrder}
              currentTurnSlot={currentTurnSlot}
              needsSpin={needsSpin}
              disabled={
                !needsSpin ||
                feedbackMode !== 'idle' ||
                turnOrder.length >= progress.players.length
              }
              onPlayerSelected={handlePlayerSelected}
              onStartRound={handleStartRound}
              onResetTurns={handleResetTurns}
            />

            {/* Row 2: Question Panel Beside Rocket Route Panel */}
            <div className="grid grid-cols-1 items-stretch gap-3 min-[540px]:grid-cols-12 sm:gap-4">
              <div className="min-w-0 min-[540px]:col-span-6">
                <QuestionDeck
                  question={question}
                  players={progress.players}
                  turnOrder={turnOrder}
                  currentTurnSlot={currentTurnSlot}
                  selectedIndex={selectedIndex}
                  feedbackMode={feedbackMode}
                  needsSpin={needsSpin}
                  planetName={currentPlanet.name}
                  activePlayerName={activePlayer.name}
                  currentStep={activePlayer.currentStep}
                  currentStreak={activePlayer.currentStreak}
                  wrongStreak={activePlayer.wrongStreak ?? 0}
                  timeLeft={timeLeft}
                  totalSeconds={QUESTION_SECONDS}
                  timedOut={timedOut}
                  didStepBack={didStepBack}
                  onSelectAnswer={handleSelectAnswer}
                  onNextQuestion={handleNextQuestion}
                  onRetryAfterWrong={handleRetryAfterWrong}
                  onStartRound={handleStartRound}
                  onResetTurns={handleResetTurns}
                />
              </div>

              <div className="min-w-0 min-[540px]:col-span-6">
                <SpaceTravelStage
                  planet={currentPlanet}
                  players={progress.players}
                  activePlayerIndex={progress.activePlayerIndex}
                  stepMotion={stepMotion}
                  feedbackMode={feedbackMode}
                  disableSwitch={true}
                />
              </div>
            </div>
          </div>
        )}

        {view === 'ARRIVAL' && (
          <ArrivalScreen
            planet={currentPlanet}
            progress={progress}
            latestCertificate={
              latestCertificate ??
              activePlayer.certificates.find((c) => c.planetId === currentPlanet.id) ??
              null
            }
            onContinueNextPlanet={handleContinueNextPlanet}
            onReplayPlanet={handleReplayCurrentPlanet}
            onOpenCollection={() => setView('COLLECTION')}
            onOpenAwards={() => setView('AWARDS')}
          />
        )}

        {view === 'MAP' && (
          <SolarMapScreen
            progress={progress}
            onSelectPlayer={handleSwitchPlayerInView}
            onSelectPlanet={handleSelectPlanetFromMap}
          />
        )}

        {view === 'COLLECTION' && (
          <CollectionScreen
            progress={progress}
            onSelectPlayer={handleSwitchPlayerInView}
          />
        )}

        {view === 'AWARDS' && (
          <AwardsScreen
            progress={progress}
            onSelectPlayer={handleSwitchPlayerInView}
          />
        )}
      </main>
    </div>
  );
}
