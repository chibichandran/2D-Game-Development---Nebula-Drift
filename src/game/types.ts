/**
 * Core types and official specification constants for Nebula Drift (G0189).
 * Designed to expand cleanly across development phases 1 through 20.
 */

/**
 * Active screen / game states for Phase 1.
 * Future phases will extend this union with 'PLAYING', 'PAUSED', 'LEVEL_COMPLETE', and 'GAME_OVER'.
 */
export type GameState =
  | 'MAIN_MENU'
  | 'SETTINGS'
  | 'HOW_TO_PLAY'
  | 'GAME_INTRO';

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
 * Official specification metadata preserved across all phases.
 */
export const GAME_SPEC = {
  id: 'G0189',
  name: 'Nebula Drift',
  genre: 'Space',
  difficulty: 'Easy',
  phase: 1,
  totalPhases: 20,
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
