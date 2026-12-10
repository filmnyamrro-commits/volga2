import { PLANET_ORDER } from '../data/planets';
import {
  GradeLevel,
  MissionCertificate,
  PlanetId,
  PlayerProfile,
  QuestionLevel,
  StudentProgress,
  TOTAL_ROUTE_STEPS,
} from '../types/game';

const STORAGE_KEY = 'math_galaxy_adventure_progress_v1';

export const PLAYER_COLORS = [
  '#D97706', // Amber
  '#0284C7', // Sky
  '#059669', // Emerald
  '#E11D48', // Rose
  '#0D9488', // Teal
  '#4F46E5', // Indigo
];

export function createDefaultPlayers(defaultGrade: GradeLevel = 1): PlayerProfile[] {
  return Array.from({ length: 6 }, (_, idx) => ({
    id: `player-${idx + 1}`,
    name: `Player ${idx + 1}`,
    grade: defaultGrade,
    score: 0,
    stars: 0,
    correctCount: 0,
    answeredCount: 0,
    color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
    shipVariant: idx % 6,
    currentPlanetId: 'mercury',
    currentStep: 0,
    unlockedPlanets: ['mercury'],
    completedMissions: [],
    currentStreak: 0,
    bestStreak: 0,
    wrongStreak: 0,
    earnedAchievements: [],
    certificates: [],
  }));
}

export function createInitialProgress(
  studentName = 'Player 1',
  grade: GradeLevel = 1
): StudentProgress {
  const players = createDefaultPlayers(grade);
  if (studentName.trim()) {
    players[0].name = studentName.trim();
  }
  return {
    studentName: players[0].name,
    grade,
    players,
    rosterPlayers: players,
    playerCount: 6,
    activePlayerIndex: 0,
    score: 0,
    stars: 0,
    completedMissions: [],
    unlockedPlanets: ['mercury'], // Rule: Always start with Mercury
    currentPlanetId: 'mercury',
    currentStep: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    currentStreak: 0,
    bestStreak: 0,
    earnedAchievements: [],
    certificates: [],
    musicEnabled: true,
    sfxEnabled: true,
    hasStarted: false,
    turnOrder: [],
    currentTurnSlot: 0,
    questionLevel: 'mix',
  };
}

function normalizePlanetId(raw: unknown): PlanetId | null {
  if (raw === 'neptune') return 'moon';
  return typeof raw === 'string' && PLANET_ORDER.includes(raw as PlanetId)
    ? (raw as PlanetId)
    : null;
}

function sanitizeUnlockedPlanets(raw: unknown): PlanetId[] {
  const mapped = Array.isArray(raw)
    ? raw.map(normalizePlanetId).filter((id): id is PlanetId => id !== null)
    : [];
  const set = new Set<PlanetId>(mapped.length > 0 ? mapped : ['mercury']);
  set.add('mercury');
  return PLANET_ORDER.filter((id) => set.has(id));
}

function sanitizeCompletedMissions(raw: unknown): PlanetId[] {
  if (!Array.isArray(raw)) return [];
  const mapped = raw.map(normalizePlanetId).filter((id): id is PlanetId => id !== null);
  return Array.from(new Set(mapped));
}

function sanitizeCertificates(raw: unknown): MissionCertificate[] {
  return Array.isArray(raw) ? (raw as MissionCertificate[]) : [];
}

export function loadProgress(): StudentProgress {
  if (typeof window === 'undefined') {
    return createInitialProgress();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createInitialProgress();
    }
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    const defaults = createInitialProgress();

    const validGrade: GradeLevel =
      parsed.grade && [1, 2, 3, 4, 5, 6].includes(parsed.grade) ? parsed.grade : 1;

    const legacyUnlocked = sanitizeUnlockedPlanets(parsed.unlockedPlanets);
    const legacyCompleted = sanitizeCompletedMissions(parsed.completedMissions);
    const normalizedLegacyPlanet = normalizePlanetId(parsed.currentPlanetId);
    const legacyPlanet: PlanetId =
      normalizedLegacyPlanet && legacyUnlocked.includes(normalizedLegacyPlanet)
        ? normalizedLegacyPlanet
        : 'mercury';
    const legacyStep =
      typeof parsed.currentStep === 'number' && parsed.currentStep >= 0
        ? Math.min(TOTAL_ROUTE_STEPS, parsed.currentStep)
        : 0;

    const rawCount =
      typeof parsed.playerCount === 'number' &&
      Number.isInteger(parsed.playerCount) &&
      parsed.playerCount >= 1 &&
      parsed.playerCount <= 6
        ? parsed.playerCount
        : Array.isArray(parsed.players) && parsed.players.length >= 1 && parsed.players.length <= 6
          ? parsed.players.length
          : 6;

    // Ensure 6 preserved roster player profiles, each with their own independent route
    const defaultPlayers = createDefaultPlayers(validGrade);
    const savedRosterSource = Array.isArray(parsed.rosterPlayers) ? parsed.rosterPlayers : [];
    const savedActiveSource = Array.isArray(parsed.players) ? parsed.players : [];

    const rosterPlayers: PlayerProfile[] = defaultPlayers.map((def, idx) => {
      const savedP = (savedActiveSource[idx] ?? savedRosterSource[idx]) as
        | Partial<PlayerProfile>
        | undefined;

      if (!savedP) {
        if (idx === 0 && parsed.studentName) {
          return {
            ...def,
            name: parsed.studentName,
            grade: validGrade,
            currentPlanetId: legacyPlanet,
            currentStep: legacyStep,
            unlockedPlanets: legacyUnlocked,
            completedMissions: legacyCompleted,
            bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
            earnedAchievements: Array.isArray(parsed.earnedAchievements)
              ? parsed.earnedAchievements
              : [],
            certificates: sanitizeCertificates(parsed.certificates),
          };
        }
        return def;
      }

      const pGrade: GradeLevel =
        savedP.grade && [1, 2, 3, 4, 5, 6].includes(savedP.grade) ? savedP.grade : validGrade;

      // Migrate player 0 from legacy top-level route if player has no route fields yet
      const hasOwnRoute = typeof savedP.currentPlanetId === 'string';
      const unlockedPlanets = hasOwnRoute
        ? sanitizeUnlockedPlanets(savedP.unlockedPlanets)
        : idx === 0
          ? legacyUnlocked
          : (['mercury'] as PlanetId[]);

      const completedMissions = hasOwnRoute
        ? sanitizeCompletedMissions(savedP.completedMissions)
        : idx === 0
          ? legacyCompleted
          : [];

      const rawPlanet = hasOwnRoute
        ? normalizePlanetId(savedP.currentPlanetId)
        : idx === 0
          ? legacyPlanet
          : 'mercury';
      const currentPlanetId: PlanetId =
        rawPlanet && unlockedPlanets.includes(rawPlanet) ? rawPlanet : 'mercury';

      const rawStep = hasOwnRoute ? savedP.currentStep : idx === 0 ? legacyStep : 0;
      const currentStep =
        typeof rawStep === 'number' && rawStep >= 0
          ? Math.min(TOTAL_ROUTE_STEPS, rawStep)
          : 0;

      return {
        id: savedP.id || def.id,
        name: (savedP.name || def.name).trim() || def.name,
        grade: pGrade,
        score: typeof savedP.score === 'number' ? savedP.score : 0,
        stars: typeof savedP.stars === 'number' ? savedP.stars : 0,
        correctCount: typeof savedP.correctCount === 'number' ? savedP.correctCount : 0,
        answeredCount: typeof savedP.answeredCount === 'number' ? savedP.answeredCount : 0,
        color: def.color,
        shipVariant:
          typeof savedP.shipVariant === 'number' && savedP.shipVariant >= 0 && savedP.shipVariant < 6
            ? savedP.shipVariant
            : idx % 6,
        currentPlanetId,
        currentStep,
        unlockedPlanets,
        completedMissions,
        currentStreak: typeof savedP.currentStreak === 'number' ? savedP.currentStreak : 0,
        bestStreak:
          typeof savedP.bestStreak === 'number'
            ? savedP.bestStreak
            : idx === 0 && typeof parsed.bestStreak === 'number'
              ? parsed.bestStreak
              : 0,
        wrongStreak: typeof savedP.wrongStreak === 'number' ? savedP.wrongStreak : 0,
        earnedAchievements: Array.isArray(savedP.earnedAchievements)
          ? savedP.earnedAchievements
          : idx === 0 && Array.isArray(parsed.earnedAchievements)
            ? parsed.earnedAchievements
            : [],
        certificates: Array.isArray(savedP.certificates)
          ? savedP.certificates
          : idx === 0
            ? sanitizeCertificates(parsed.certificates)
            : [],
      };
    });

    const players = rosterPlayers.slice(0, rawCount);

    const rawOrder = Array.isArray(parsed.turnOrder)
      ? parsed.turnOrder.filter(
          (n): n is number =>
            typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < rawCount
        )
      : [];
    const dedupedOrder = rawCount === 1 ? [0] : Array.from(new Set(rawOrder));
    let savedSlot =
      rawCount === 1
        ? 0
        : typeof parsed.currentTurnSlot === 'number' &&
            parsed.currentTurnSlot >= 0 &&
            parsed.currentTurnSlot < Math.max(1, dedupedOrder.length)
          ? parsed.currentTurnSlot
          : 0;

    const allReachedSun = players.every((p) => p.completedMissions.includes('sun'));
    if (rawCount > 1 && dedupedOrder.length === rawCount && !allReachedSun) {
      const slotPlayer = players[dedupedOrder[savedSlot]];
      if (slotPlayer && slotPlayer.completedMissions.includes('sun')) {
        for (let step = 1; step <= dedupedOrder.length; step++) {
          const candidateSlot = (savedSlot + step) % dedupedOrder.length;
          const candidate = players[dedupedOrder[candidateSlot]];
          if (candidate && !candidate.completedMissions.includes('sun')) {
            savedSlot = candidateSlot;
            break;
          }
        }
      }
    }

    const activePlayerIndex =
      rawCount === 1
        ? 0
        : dedupedOrder.length === rawCount
          ? dedupedOrder[savedSlot]
          : typeof parsed.activePlayerIndex === 'number' &&
              parsed.activePlayerIndex >= 0 &&
              parsed.activePlayerIndex < rawCount
            ? parsed.activePlayerIndex
            : 0;

    const activePlayer = players[activePlayerIndex];

    const validLevel: QuestionLevel =
      parsed.questionLevel &&
      ['mix', 'easy', 'medium', 'hard', 'impossible'].includes(parsed.questionLevel)
        ? parsed.questionLevel
        : 'mix';

    return {
      ...defaults,
      ...parsed,
      players,
      rosterPlayers,
      playerCount: rawCount,
      activePlayerIndex,
      studentName: activePlayer.name,
      grade: activePlayer.grade,
      unlockedPlanets: activePlayer.unlockedPlanets,
      completedMissions: activePlayer.completedMissions,
      currentPlanetId: activePlayer.currentPlanetId,
      currentStep: activePlayer.currentStep,
      earnedAchievements: activePlayer.earnedAchievements,
      certificates: activePlayer.certificates,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
      turnOrder: dedupedOrder,
      currentTurnSlot: savedSlot,
      questionLevel: validLevel,
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: StudentProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetProgressStorage(): StudentProgress {
  const fresh = createInitialProgress('Player 1', 1);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return fresh;
}
