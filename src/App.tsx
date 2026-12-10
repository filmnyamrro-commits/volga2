import { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Star, Users, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { ArrivalScreen } from './components/ArrivalScreen';
import { AwardsScreen } from './components/AwardsScreen';
import { CollectionScreen } from './components/CollectionScreen';
import { LevelScreen } from './components/LevelScreen';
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
  HARD_QUESTION_SECONDS,
  IMPOSSIBLE_QUESTION_SECONDS,
  MathQuestion,
  MEDIUM_QUESTION_SECONDS,
  MissionCertificate,
  PlanetData,
  PlayerProfile,
  QuestionLevel,
  STANDARD_QUESTION_SECONDS,
  STEP_PERCENT,
  StudentProgress,
  TOTAL_ROUTE_STEPS,
} from './types/game';

function getQuestionDuration(q: MathQuestion): number {
  return (
    q.timeLimitSeconds ??
    (q.difficulty === 'impossible'
      ? IMPOSSIBLE_QUESTION_SECONDS
      : q.difficulty === 'hard'
        ? HARD_QUESTION_SECONDS
        : q.difficulty === 'medium'
          ? MEDIUM_QUESTION_SECONDS
          : STANDARD_QUESTION_SECONDS)
  );
}

const MISSION_LEVEL_TABS: Array<{
  id: Exclude<QuestionLevel, 'mix'>;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'easy',
    label: 'Easy (20s)',
    activeClass: 'border-emerald-400 bg-emerald-400 text-slate-950',
  },
  {
    id: 'medium',
    label: 'Medium (30s)',
    activeClass: 'border-amber-400 bg-amber-400 text-slate-950',
  },
  {
    id: 'hard',
    label: 'Hard (40s)',
    activeClass: 'border-orange-400 bg-orange-400 text-slate-950',
  },
  {
    id: 'impossible',
    label: 'Impossible (50s)',
    activeClass: 'border-rose-400 bg-rose-500 text-white',
  },
];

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
  const safeIndex = Math.max(0, Math.min(players.length - 1, activeIndex));
  const active = players[safeIndex] ?? players[0];
  const baseRoster = prev.rosterPlayers ?? players;
  const updatedRoster = Array.from({ length: Math.max(6, baseRoster.length, players.length) }, (_, idx) =>
    players[idx] ?? baseRoster[idx]
  ).filter((p): p is PlayerProfile => Boolean(p));

  return {
    ...prev,
    players,
    rosterPlayers: updatedRoster,
    playerCount: players.length,
    activePlayerIndex: safeIndex,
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
    const q = generateMathQuestion(
      initialPlayer.grade,
      [],
      initial.questionLevel ?? 'mix'
    );
    recentFingerprintsRef.current = [q.fingerprint];
    return q;
  });

  const activeQuestionLevel: QuestionLevel = progress.questionLevel ?? 'mix';
  const questionLevelRef = useRef<QuestionLevel>(activeQuestionLevel);
  questionLevelRef.current = activeQuestionLevel;

  const [turnOrder, setTurnOrder] = useState<number[]>(() => progress.turnOrder ?? []);
  const [currentTurnSlot, setCurrentTurnSlot] = useState<number>(
    () => progress.currentTurnSlot ?? 0
  );
  const turnOrderRef = useRef<number[]>(turnOrder);
  const currentTurnSlotRef = useRef<number>(currentTurnSlot);
  turnOrderRef.current = turnOrder;
  currentTurnSlotRef.current = currentTurnSlot;

  const [needsSpin, setNeedsSpin] = useState<boolean>(
    () =>
      progress.players.length > 1 &&
      (progress.turnOrder?.length ?? 0) < progress.players.length
  );
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [feedbackMode, setFeedbackMode] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [stepMotion, setStepMotion] = useState<'idle' | 'up' | 'down'>('idle');
  const [didStepBack, setDidStepBack] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(() => getQuestionDuration(question));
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

  const loadFreshQuestion = useCallback(
    (grade: GradeLevel, overrideLevel?: QuestionLevel) => {
      const level = overrideLevel ?? questionLevelRef.current;
      const nextQ = generateMathQuestion(grade, recentFingerprintsRef.current, level);
      recentFingerprintsRef.current = [
        ...recentFingerprintsRef.current.slice(-29),
        nextQ.fingerprint,
      ];
      setQuestion(nextQ);
      setSelectedIndex(null);
      setFeedbackMode('idle');
      setStepMotion('idle');
      setDidStepBack(false);
      setTimeLeft(getQuestionDuration(nextQ));
      setTimedOut(false);
    },
    []
  );

  const currentPlanet = getPlanetById(activePlayer.currentPlanetId);

  const handleSavePlayersAndStart = (
    updatedPlayers: PlayerProfile[],
    fullRoster: PlayerProfile[],
    selectedLevel: QuestionLevel
  ) => {
    soundEngine.playLaunch();
    const isSolo = updatedPlayers.length <= 1;
    const allReachedSun = updatedPlayers.every((p) => p.completedMissions.includes('sun'));
    const hadFullOrder =
      !isSolo &&
      turnOrderRef.current.length >= progress.players.length &&
      updatedPlayers.length <= progress.players.length &&
      !allReachedSun;
    const filteredOrder = turnOrderRef.current.filter(
      (idx) => idx >= 0 && idx < updatedPlayers.length
    );
    const validExistingOrder =
      hadFullOrder && filteredOrder.length === updatedPlayers.length;

    const nextOrder = isSolo ? [0] : validExistingOrder ? filteredOrder : [];
    const nextSlot = isSolo
      ? 0
      : validExistingOrder
        ? Math.min(currentTurnSlotRef.current, Math.max(0, nextOrder.length - 1))
        : 0;
    const currentIdx = isSolo
      ? 0
      : validExistingOrder
        ? (nextOrder[nextSlot] ?? 0)
        : 0;
    const chosenPlayer = updatedPlayers[currentIdx] ?? updatedPlayers[0];

    questionLevelRef.current = selectedLevel;
    turnOrderRef.current = nextOrder;
    currentTurnSlotRef.current = nextSlot;
    setProgress((prev) =>
      syncActivePlayerTopLevel(
        {
          ...prev,
          hasStarted: true,
          playerCount: updatedPlayers.length,
          rosterPlayers: fullRoster,
          turnOrder: nextOrder,
          currentTurnSlot: nextSlot,
          questionLevel: selectedLevel,
        },
        updatedPlayers,
        currentIdx
      )
    );
    if (progress.musicEnabled) {
      soundEngine.configure(true, progress.sfxEnabled);
    }
    loadFreshQuestion(chosenPlayer.grade, selectedLevel);
    setTurnOrder(nextOrder);
    setCurrentTurnSlot(nextSlot);
    setNeedsSpin(!isSolo && !validExistingOrder);
    setView('PLAYING');
  };

  const handleSelectQuestionLevel = (clickedLevel: QuestionLevel) => {
    soundEngine.playClick();
    const nextLevel: QuestionLevel =
      clickedLevel !== 'mix' && activeQuestionLevel === clickedLevel ? 'mix' : clickedLevel;
    questionLevelRef.current = nextLevel;
    setProgress((prev) => ({ ...prev, questionLevel: nextLevel }));
    if (feedbackMode === 'idle') {
      loadFreshQuestion(activePlayer.grade, nextLevel);
    }
  };

  const handleResetAdventure = () => {
    soundEngine.playClick();
    const fresh = resetProgressStorage();
    const resetState = createInitialProgress('Player 1', 1);
    questionLevelRef.current = 'mix';
    turnOrderRef.current = [];
    currentTurnSlotRef.current = 0;
    setProgress(resetState);
    missionStatsByPlayerRef.current = {};
    recentFingerprintsRef.current = [];
    loadFreshQuestion(fresh.grade, 'mix');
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
    if (progress.players.length <= 1) {
      setTurnOrder([0]);
      setCurrentTurnSlot(0);
      setNeedsSpin(false);
      return;
    }
    turnOrderRef.current = [];
    currentTurnSlotRef.current = 0;
    setTurnOrder([]);
    setCurrentTurnSlot(0);
    setNeedsSpin(true);
    setSelectedIndex(null);
    setFeedbackMode('idle');
    setStepMotion('idle');
    setDidStepBack(false);
    setTimeLeft(getQuestionDuration(question));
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

  const advanceTurnOrNewRound = (playersSnapshot?: PlayerProfile[]) => {
    setSelectedIndex(null);
    setFeedbackMode('idle');
    setStepMotion('idle');
    setDidStepBack(false);
    setTimeLeft(getQuestionDuration(question));
    setTimedOut(false);

    const activeList = playersSnapshot ?? progress.players;
    const latestOrder = turnOrderRef.current;
    const latestSlot = currentTurnSlotRef.current;

    if (activeList.length <= 1) {
      const soloPlayer = activeList[0];
      turnOrderRef.current = [0];
      currentTurnSlotRef.current = 0;
      setTurnOrder([0]);
      setCurrentTurnSlot(0);
      setProgress((prev) =>
        syncActivePlayerTopLevel(
          { ...prev, turnOrder: [0], currentTurnSlot: 0 },
          playersSnapshot ?? prev.players,
          0
        )
      );
      loadFreshQuestion(soloPlayer.grade);
      setNeedsSpin(false);
      return;
    }

    const allReachedSun = activeList.every((p) => p.completedMissions.includes('sun'));
    if (latestOrder.length >= activeList.length && !allReachedSun) {
      let nextSlot = (latestSlot + 1) % latestOrder.length;
      for (let step = 1; step <= latestOrder.length; step++) {
        const candidateSlot = (latestSlot + step) % latestOrder.length;
        const candidatePlayer = activeList[latestOrder[candidateSlot]];
        if (candidatePlayer && !candidatePlayer.completedMissions.includes('sun')) {
          nextSlot = candidateSlot;
          break;
        }
      }
      const nextPlayerIdx = latestOrder[nextSlot];
      const nextPlayer = activeList[nextPlayerIdx] ?? activeList[0];
      currentTurnSlotRef.current = nextSlot;
      setCurrentTurnSlot(nextSlot);
      setProgress((prev) =>
        syncActivePlayerTopLevel(
          { ...prev, turnOrder: latestOrder, currentTurnSlot: nextSlot },
          playersSnapshot ?? prev.players,
          nextPlayerIdx
        )
      );
      loadFreshQuestion(nextPlayer.grade);
      setNeedsSpin(false);
    } else {
      turnOrderRef.current = [];
      currentTurnSlotRef.current = 0;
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
    const updatedPlayers = progress.players.map((p, idx) =>
      idx === progress.activePlayerIndex
        ? { ...p, currentPlanetId: nextPlanet.id, currentStep: 0 }
        : p
    );
    advanceTurnOrNewRound(updatedPlayers);
    setView('PLAYING');
  };

  const handleReplayCurrentPlanet = () => {
    soundEngine.stopChampionsSong();
    soundEngine.playLaunch();
    missionStatsByPlayerRef.current[activePlayer.id] = { correct: 0, answered: 0 };
    const updatedPlayers = progress.players.map((p, idx) =>
      idx === progress.activePlayerIndex ? { ...p, currentStep: 0 } : p
    );
    advanceTurnOrNewRound(updatedPlayers);
    setView('PLAYING');
  };

  const handleSelectPlanetFromMap = (planet: PlanetData) => {
    if (!activePlayer.unlockedPlanets.includes(planet.id)) return;
    soundEngine.playLaunch();
    missionStatsByPlayerRef.current[activePlayer.id] = { correct: 0, answered: 0 };
    const mappedSlot = turnOrder.indexOf(progress.activePlayerIndex);
    const nextSlot = mappedSlot >= 0 ? mappedSlot : currentTurnSlot;
    if (mappedSlot >= 0) {
      setCurrentTurnSlot(nextSlot);
    }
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
        { ...prev, hasStarted: true, currentTurnSlot: nextSlot },
        updatedPlayers,
        prev.activePlayerIndex
      );
    });
    loadFreshQuestion(activePlayer.grade);
    if (progress.players.length > 1 && turnOrder.length < progress.players.length) {
      setNeedsSpin(true);
    } else {
      setNeedsSpin(false);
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
    { id: 'LEVEL', label: 'Level' },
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
      progress.players.length > 1 &&
      !needsSpin &&
      turnOrder.length >= progress.players.length
    ) {
      const currentTurnPlayer = progress.players[turnOrder[currentTurnSlot]];
      const allReachedSun = progress.players.every((p) => p.completedMissions.includes('sun'));
      if (currentTurnPlayer?.completedMissions.includes('sun') && !allReachedSun) {
        advanceTurnOrNewRound();
      } else {
        const turnPlayerIdx = turnOrder[currentTurnSlot];
        if (turnPlayerIdx !== undefined && turnPlayerIdx !== progress.activePlayerIndex) {
          const turnPlayer = progress.players[turnPlayerIdx] ?? progress.players[0];
          setProgress((prev) => syncActivePlayerTopLevel(prev, prev.players, turnPlayerIdx));
          if (feedbackMode === 'idle') {
            loadFreshQuestion(turnPlayer.grade);
          }
        }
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
              <span>Players & Grades</span>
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
              {progress.players.length === 1 ? 'Solo:' : 'Turn:'}{' '}
              <strong className="text-amber-300">
                {progress.players.length === 1
                  ? activePlayer.name
                  : !needsSpin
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

        {view === 'LEVEL' && (
          <LevelScreen
            questionLevel={activeQuestionLevel}
            activeGrade={activePlayer.grade}
            hasStarted={progress.hasStarted}
            onSelectLevel={handleSelectQuestionLevel}
            onStartMission={() => handleNavigate(progress.hasStarted ? 'PLAYING' : 'SETUP')}
          />
        )}

        {view === 'PLAYING' && (
          <div className="mx-auto max-w-7xl space-y-4">
            <div className="flex flex-col items-center justify-between gap-2.5 sm:flex-row">
              <h1 className="text-center font-display text-2xl font-extrabold tracking-tight bg-gradient-to-b from-white via-slate-100 to-sky-200 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(56,189,248,0.2)] sm:text-left sm:text-3xl text-balance">
                Welcome to VolgaMathFrienZ
              </h1>

              {/* Level Tab Strip: Easy, Medium, Hard, Impossible, or Mix if unpicked */}
              <div
                className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-slate-800/90 bg-[#080E1F]/90 px-2.5 py-1.5"
                role="group"
                aria-label="Question level"
              >
                <span className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Level:
                </span>
                {activeQuestionLevel === 'mix' ? (
                  <span className="rounded-md border border-sky-400/50 bg-sky-500/15 px-2 py-1 font-display text-xs font-bold text-sky-200 whitespace-nowrap">
                    Auto-Mix Levels
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSelectQuestionLevel('mix')}
                    className="rounded-lg border border-sky-400/50 bg-sky-500/10 px-2 py-1 font-display text-xs font-bold text-sky-200 hover:bg-sky-500/20 whitespace-nowrap"
                  >
                    Mix Levels
                  </button>
                )}
                {MISSION_LEVEL_TABS.map((tab) => {
                  const selected = activeQuestionLevel === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectQuestionLevel(tab.id)}
                      className={`rounded-lg border px-2.5 py-1 font-display text-xs font-bold transition-colors whitespace-nowrap ${
                        selected
                          ? tab.activeClass
                          : 'border-slate-700/80 bg-[#0D152B] text-slate-300 hover:border-sky-400/70 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 1: Turn Spinwheel (only shown when 2+ players are playing) */}
            {progress.players.length > 1 && (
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
            )}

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
                  totalSeconds={getQuestionDuration(question)}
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

        {view === 'ARRIVAL' && (() => {
          const allReachedSun = progress.players.every((p) => p.completedMissions.includes('sun'));
          let arrivalNextTurnLabel: string | null = null;
          if (progress.players.length > 1 && !allReachedSun && turnOrder.length >= progress.players.length) {
            for (let step = 1; step <= turnOrder.length; step++) {
              const candidateSlot = (currentTurnSlot + step) % turnOrder.length;
              const candidatePlayer = progress.players[turnOrder[candidateSlot]];
              if (candidatePlayer && !candidatePlayer.completedMissions.includes('sun')) {
                arrivalNextTurnLabel = `Next Turn: ${candidatePlayer.name} (${formatTurnOrdinal(candidateSlot + 1)} Turn)`;
                break;
              }
            }
          }
          return (
            <ArrivalScreen
              planet={currentPlanet}
              progress={progress}
              latestCertificate={
                latestCertificate ??
                activePlayer.certificates.find((c) => c.planetId === currentPlanet.id) ??
                null
              }
              nextTurnLabel={arrivalNextTurnLabel}
              onContinueNextTurn={() => {
                soundEngine.stopChampionsSong();
                soundEngine.playClick();
                advanceTurnOrNewRound();
                setView('PLAYING');
              }}
              onContinueNextPlanet={handleContinueNextPlanet}
              onReplayPlanet={handleReplayCurrentPlanet}
              onOpenCollection={() => setView('COLLECTION')}
              onOpenAwards={() => setView('AWARDS')}
            />
          );
        })()}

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
