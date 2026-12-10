export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type PlanetId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'moon'
  | 'sun';

export type GameView =
  | 'SETUP'
  | 'LEVEL'
  | 'PLAYING'
  | 'ARRIVAL'
  | 'MAP'
  | 'COLLECTION'
  | 'AWARDS';

export interface PlanetData {
  id: PlanetId;
  order: number;
  name: string;
  subtitle: string;
  imageUrl: string;
  accentHex: string;
  glowClass: string;
  distanceFromSun: string;
  diameter: string;
  yearLength: string;
  moonsCount: string;
  temperature: string;
  description: string;
  facts: string[];
  badgeTitle: string;
  badgeSummary: string;
  certificateTitle: string;
}

export type QuestionVisual =
  | {
      type: 'shape';
      shape: 'triangle' | 'square' | 'rectangle' | 'circle' | 'pentagon' | 'hexagon';
      color: string;
    }
  | {
      type: 'fraction_bar';
      numerator: number;
      denominator: number;
      accentColor: string;
    }
  | {
      type: 'rectangle_dimensions';
      width: number;
      height: number;
      unit: string;
      highlight: 'perimeter' | 'area';
    }
  | {
      type: 'clock';
      hours: number;
      minutes: number;
    }
  | {
      type: 'angle';
      degrees: number;
      label: string;
    }
  | {
      type: 'star_groups';
      groups: number;
      perGroup: number;
    };

export type QuestionDifficulty = 'easy' | 'medium' | 'hard' | 'impossible';
export type QuestionLevel = 'mix' | QuestionDifficulty;

export const STANDARD_QUESTION_SECONDS = 20;
export const MEDIUM_QUESTION_SECONDS = 30;
export const HARD_QUESTION_SECONDS = 40;
export const IMPOSSIBLE_QUESTION_SECONDS = 50;

export interface MathQuestion {
  id: string;
  fingerprint: string;
  grade: GradeLevel;
  topic: string;
  difficulty: QuestionDifficulty;
  timeLimitSeconds: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  correctAnswer: string;
  explanation: string;
  visual?: QuestionVisual;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  tier: 'bronze' | 'silver' | 'gold' | 'cosmic';
}

export interface MissionCertificate {
  id: string;
  planetId: PlanetId;
  planetName: string;
  certificateTitle: string;
  studentName: string;
  grade: GradeLevel;
  scoreAtCompletion: number;
  accuracyPercent: number;
  placeRank?: number;
  placeLabel?: string;
  congratulationMessage?: string;
  completedAt: string;
}

export const TOTAL_ROUTE_STEPS = 5;
export const STEP_PERCENT = 100 / TOTAL_ROUTE_STEPS;

export interface PlayerProfile {
  id: string;
  name: string;
  grade: GradeLevel;
  score: number;
  stars: number;
  correctCount: number;
  answeredCount: number;
  color: string;
  shipVariant: number; // 0..5 unique rocket/starship design per player
  // Individual player route & Solar System progression
  currentPlanetId: PlanetId;
  currentStep: number; // 0 to 5 (each correct answer moves +1 step = +20%)
  unlockedPlanets: PlanetId[];
  completedMissions: PlanetId[];
  currentStreak: number;
  bestStreak: number;
  wrongStreak: number;
  earnedAchievements: string[];
  certificates: MissionCertificate[];
}

export interface StudentProgress {
  studentName: string;
  grade: GradeLevel;
  players: PlayerProfile[];
  activePlayerIndex: number;
  score: number;
  stars: number;
  completedMissions: PlanetId[];
  unlockedPlanets: PlanetId[];
  currentPlanetId: PlanetId;
  currentStep: number;
  totalCorrect: number;
  totalAnswered: number;
  currentStreak: number;
  bestStreak: number;
  earnedAchievements: string[];
  certificates: MissionCertificate[];
  musicEnabled: boolean;
  sfxEnabled: boolean;
  hasStarted: boolean;
  playerCount?: number;
  rosterPlayers?: PlayerProfile[];
  turnOrder?: number[];
  currentTurnSlot?: number;
  questionLevel?: QuestionLevel;
}
