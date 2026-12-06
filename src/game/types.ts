/**
 * Core types and official specification constants for Nebula Drift (G0189).
 * Designed to expand cleanly across development phases 1 through 20.
 */

/**
 * Active screen / game states.
 */
export type GameState =
  | 'MAIN_MENU'
  | 'SETTINGS'
  | 'HOW_TO_PLAY'
  | 'GAME_INTRO'
  | 'PLAYING'
  | 'PAUSED'
  | 'LEVEL_COMPLETE'
  | 'GAME_OVER';

/**
 * Persistent audio configuration stored in localStorage with safe in-memory fallback.
 */
export interface AudioSettings {
  masterEnabled: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  /** Range: 0 to 1 */
  masterVolume: number;
  /** Range: 0 to 1 */
  musicVolume: number;
  /** Range: 0 to 1 */
  sfxVolume: number;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterEnabled: true,
  musicEnabled: true,
  sfxEnabled: true,
  masterVolume: 0.75,
  musicVolume: 0.45,
  sfxVolume: 0.65,
};

/**
 * Logical input actions prepared for Phase 2+ spaceship controls.
 */
export type InputAction =
  | 'thrustUp'
  | 'thrustDown'
  | 'thrustLeft'
  | 'thrustRight'
  | 'stabilize'
  | 'restart'
  | 'pause';

/**
 * Snapshot of current keyboard and pointer input states.
 */
export interface InputSnapshot {
  actions: Record<InputAction, boolean>;
  /** Normalized pointer position (-1 to 1 from viewport center) for subtle parallax or aiming. */
  pointerX: number;
  pointerY: number;
  pointerActive: boolean;
}

/**
 * DPR-aware canvas dimensions in CSS pixels.
 */
export interface ViewportSize {
  width: number;
  height: number;
  dpr: number;
}

/**
 * Playable arena rectangle inside the canvas (in CSS pixels).
 */
export interface PlayBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

/**
 * Combined invisible nebula current force sampled at the ship's position.
 */
export interface CurrentSample {
  ax: number;
  ay: number;
  magnitude: number;
  angle: number;
  /** Normalized strength 0..1 */
  intensity: number;
  active: boolean;
  tint: 'cyan' | 'violet' | 'blue';
  zoneId: string | null;
}

export type HazardKind = 'asteroid' | 'plasma';

export type FailureCause = 'asteroid' | 'plasma' | 'barrier' | 'timeout' | null;

/**
 * Details of the points awarded upon completing a level (computed once per run).
 */
export interface ScoreBreakdown {
  basePoints: number;
  timeBonusPoints: number;
  bonusSeconds: number;
  totalAwarded: number;
  alreadyAwarded: boolean;
}

export const SCORING_RULES = {
  level1ClearPoints: 500,
  level2ClearPoints: 1000,
  /** Awarded per whole remaining second when Level 2 is cleared */
  timeBonusPerSecond: 25,
} as const;

/**
 * Lightweight UI feedback snapshot for active gameplay.
 * Timer fields are null on Level 1 (no countdown constraint).
 */
export interface GameplayStatus {
  levelNumber: 1 | 2;
  levelTitle: string;
  objective: string;
  showObjective: boolean;
  inCurrent: boolean;
  failureCause: FailureCause;
  /** Remaining countdown seconds, or null if the active level has no timer */
  timeRemaining: number | null;
  /** Initial countdown seconds, or null if the active level has no timer */
  timeLimitSeconds: number | null;
  /** Single authoritative game score for the current run */
  score: number;
  /** Breakdown of the most recent level completion award (null outside completion) */
  lastScoreAward: ScoreBreakdown | null;
  /** True when both Level 1 and Level 2 have been completed in the current run */
  allLevelsCleared: boolean;
}

/**
 * Official specification metadata preserved across all phases.
 */
export const GAME_SPEC = {
  id: 'G0189',
  name: 'Nebula Drift',
  genre: 'Space',
  difficulty: 'Easy',
  subtitle: 'Navigate unseen currents through deep space',
  description: 'Navigate a ship through invisible currents in a nebula.',
  objective: 'Cleanly navigate a ship through invisible currents in a nebula.',
  levels: [
    {
      number: 1,
      title: 'Drift Basin',
      summary:
        'A low-hazard sector designed to familiarize you with Nebula Drift controls while navigating through invisible currents.',
    },
    {
      number: 2,
      title: 'Shifting Corridor',
      summary:
        'Introduces shifting stage geometry and a countdown constraint that test full mastery of reading and riding invisible currents.',
    },
  ],
  backdropAssetPath: '/src/assets/images/nebula_backdrop_1796493051449.jpg',
} as const;
