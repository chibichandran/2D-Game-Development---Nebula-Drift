import { AudioManager, SoundEffectType } from './audio';
import { CurrentField } from './currents';
import { InputManager } from './input';
import {
  LEVEL_1,
  LevelDefinition,
  ResolvedLevelGeometry,
  getLevelByNumber,
  resolveLevelGeometry,
  updateShiftingBarriers,
} from './levels';
import { PlayerShip } from './player';
import { NebulaRenderer } from './renderer';
import { loadAudioSettings, sanitizeSettings, saveAudioSettings } from './storage';
import {
  AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
  FailureCause,
  GameState,
  GameplayStatus,
  PlayBounds,
  SCORING_RULES,
  ScoreBreakdown,
  ViewportSize,
} from './types';

type StateListener = (state: GameState) => void;
type SettingsListener = (settings: AudioSettings, persisted: boolean) => void;
type GameplayListener = (status: GameplayStatus) => void;

const MAX_DELTA_SECONDS = 0.05; // Clamp to 50ms to prevent spikes after tab switches
const MAX_DPR = 2;
const OBJECTIVE_DISPLAY_SECONDS = 5.0;

/**
 * Quantizes remaining seconds into a display change key:
 * - Whole seconds (1 Hz) when >= 10s
 * - Tenths of a second (10 Hz) when < 10s
 * Prevents 60–144 Hz React re-renders while keeping the readout crisp.
 */
function computeTimerEmitKey(timeRemaining: number | null): number | null {
  if (timeRemaining === null) return null;
  if (timeRemaining <= 0) return 0;
  if (timeRemaining < 10) return Math.ceil(timeRemaining * 10);
  return 1000 + Math.ceil(timeRemaining);
}

function computePlayBounds(viewport: ViewportSize): PlayBounds {
  const padX = Math.max(14, Math.min(28, Math.floor(viewport.width * 0.025)));
  const top = viewport.width < 640 ? 64 : 70;
  const bottomPad = viewport.width < 640 ? 44 : 48;
  const right = Math.max(padX + 120, viewport.width - padX);
  const bottom = Math.max(top + 120, viewport.height - bottomPad);
  return {
    left: padX,
    top,
    right,
    bottom,
    width: right - padX,
    height: bottom - top,
  };
}

/**
 * Core GameEngine coordinating the HTML5 Canvas animation loop, DPR-aware resizing,
 * state machine, input manager, audio system, active level geometry, collisions,
 * player ship, and invisible nebula currents.
 */
export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private renderer: NebulaRenderer;
  private input: InputManager;
  private audio: AudioManager;
  private currents: CurrentField;
  private player: PlayerShip;

  private activeLevel: LevelDefinition = LEVEL_1;
  private state: GameState = 'MAIN_MENU';
  private howToPlayReturnState: 'MAIN_MENU' | 'GAME_INTRO' = 'MAIN_MENU';
  private settings: AudioSettings;
  private settingsPersisted: boolean;

  private stateListeners = new Set<StateListener>();
  private settingsListeners = new Set<SettingsListener>();
  private gameplayListeners = new Set<GameplayListener>();

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private gameplayElapsed = 0;
  /** Single authoritative countdown value in seconds (null on untimed levels like Level 1). */
  private timeRemaining: number | null = null;
  private lastEmittedTimerKey: number | null = null;
  /** Single authoritative score value for the current run. */
  private score = 0;
  /** Tracks which levels have already awarded completion points in this run. */
  private awardedLevels = new Set<1 | 2>();
  private lastScoreAward: ScoreBreakdown | null = null;
  private wasInCurrent = false;
  private showObjective = true;
  private failureCause: FailureCause = null;
  /** Re-entrancy lock ensuring at most one win/lose outcome can fire per level attempt. */
  private outcomeLocked = false;
  private restarting = false;
  private lastRestartAt = -Infinity;
  private lastZoneId: string | null = null;
  private running = false;
  private resizeObserver: ResizeObserver | null = null;
  private detachInputAction: (() => void) | null = null;

  private viewport: ViewportSize = {
    width: 1280,
    height: 720,
    dpr: 1,
  };
  private playBounds: PlayBounds = computePlayBounds(this.viewport);
  private levelGeometry: ResolvedLevelGeometry = resolveLevelGeometry(
    this.activeLevel,
    this.playBounds
  );

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false }) ?? canvas.getContext('2d');

    const loaded = loadAudioSettings();
    this.settings = loaded.settings;
    this.settingsPersisted = loaded.persisted;

    this.renderer = new NebulaRenderer();
    this.input = new InputManager();
    this.audio = new AudioManager(this.settings);
    this.currents = new CurrentField(this.activeLevel.currents);
    this.player = new PlayerShip();
  }

  public start(): void {
    if (this.running) return;
    this.running = true;

    this.input.attach();
    this.input.setFlightControlsActive(this.state === 'PLAYING');
    this.detachInputAction = this.input.onActionPressed((action, code) => {
      if (action === 'pause') {
        if (this.state === 'PLAYING') {
          this.pauseGame();
        } else if (this.state === 'PAUSED') {
          this.resumeGame();
        } else if (code === 'Escape' && this.state === 'HOW_TO_PLAY') {
          this.playSfx('back');
          this.returnFromHowToPlay();
        } else if (code === 'Escape' && this.state !== 'MAIN_MENU') {
          this.playSfx('back');
          this.setState('MAIN_MENU');
        }
      } else if (
        action === 'restart' &&
        (this.state === 'PLAYING' ||
          this.state === 'GAME_OVER' ||
          this.state === 'LEVEL_COMPLETE')
      ) {
        this.restartLevel();
      }
    });

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointerdown', this.handleFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', this.handleFirstGesture, { once: true, passive: true });

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.handleResize);
      this.resizeObserver.observe(this.canvas.parentElement);
    }

    this.handleResize();
    this.resetLevelState();
    this.lastTimestamp = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    this.running = false;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('keydown', this.handleFirstGesture);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.detachInputAction) {
      this.detachInputAction();
      this.detachInputAction = null;
    }

    this.input.detach();
    this.renderer.destroy();
    this.audio.destroy();
    this.stateListeners.clear();
    this.settingsListeners.clear();
    this.gameplayListeners.clear();
  }

  public hasRenderContext(): boolean {
    return this.ctx !== null;
  }

  public getState(): GameState {
    return this.state;
  }

  public setState(next: GameState): void {
    if (next === 'PAUSED') {
      this.pauseGame();
      return;
    }
    if (this.state === next) return;
    const prev = this.state;
    if (next === 'HOW_TO_PLAY' && (prev === 'MAIN_MENU' || prev === 'GAME_INTRO')) {
      this.howToPlayReturnState = prev;
    }
    this.state = next;

    // Flush held keyboard inputs on every state transition so movement never sticks
    // or runs while a menu, pause, completion, or failure screen is active.
    this.input.clear();

    if (next === 'PLAYING') {
      this.audio.setMusicDucked(false);
      this.resetRunScore();
      this.loadLevel(this.activeLevel);
    } else if (
      next === 'MAIN_MENU' &&
      (prev === 'PLAYING' ||
        prev === 'PAUSED' ||
        prev === 'LEVEL_COMPLETE' ||
        prev === 'GAME_OVER')
    ) {
      // Stop lingering gameplay SFX tails, restore ambient music level, and reset to Level 1
      this.audio.stopActiveSfx();
      this.audio.setMusicDucked(false);
      this.resetRunScore();
      this.loadLevel(LEVEL_1);
    }

    this.notifyStateListeners();
  }

  /**
   * Returns from How to Play to whichever screen opened it (MAIN_MENU or GAME_INTRO).
   */
  public returnFromHowToPlay(): void {
    if (this.state !== 'HOW_TO_PLAY') return;
    this.setState(this.howToPlayReturnState);
  }

  /**
   * Pauses active gameplay without altering ship velocity, position, hazards,
   * shifting geometry, score, or Level 2 countdown. Ignored outside active PLAYING.
   */
  public pauseGame(): void {
    if (!this.canTriggerOutcome()) return;
    this.state = 'PAUSED';
    this.input.clear();
    this.audio.setMusicDucked(true);
    this.notifyStateListeners();
    this.audio.playSfx('pause');
  }

  /**
   * Resumes a paused level from its exact saved state without spawning a new loop
   * or applying a large delta-time jump to movement or the Level 2 countdown.
   */
  public resumeGame(): void {
    if (this.state !== 'PAUSED') return;
    this.input.clear();
    this.lastTimestamp = performance.now();
    this.state = 'PLAYING';
    this.audio.setMusicDucked(false);
    this.notifyStateListeners();
    this.audio.playSfx('resume');
  }

  /**
   * Starts a fresh game cleanly from Level 1 with score reset to zero.
   */
  public startNewGame(): void {
    this.startLevel(1, false);
  }

  /**
   * Advances from Level 1 completion into Level 2 while preserving the current run's score.
   * Guarded so repeated clicks or invalid states cannot trigger duplicate transitions.
   */
  public continueToNextLevel(): void {
    if (this.state !== 'LEVEL_COMPLETE' || this.activeLevel.number !== 1) return;
    this.startLevel(2, true);
  }

  /**
   * Launches a specific level (1 or 2) cleanly from its starting position.
   * Resets score by default (fresh session); preserves score when progressing from Level 1.
   */
  public startLevel(levelNumber: 1 | 2, preserveScore = false): void {
    this.audio.unlock();
    this.audio.setMusicDucked(false);
    this.input.clear();
    if (!preserveScore) {
      this.resetRunScore();
    }
    this.loadLevel(getLevelByNumber(levelNumber));
    this.renderer.triggerTransition(0.42);
    if (this.state !== 'PLAYING') {
      this.state = 'PLAYING';
      this.notifyStateListeners();
    }
    if (this.ctx) {
      this.renderer.render(
        this.ctx,
        this.state,
        this.playBounds,
        this.player,
        this.levelGeometry,
        this.gameplayElapsed
      );
    }
  }

  /**
   * Restarts the currently active level cleanly from its initial state.
   * Guarded against inactive menu states, synchronous re-entrancy, and accidental
   * rapid double-triggers (e.g., double-clicking Retry or pressing R + Retry together).
   * Preserves existing run score and cleared-level progression guards.
   */
  public restartLevel(): void {
    if (this.restarting) return;
    if (
      this.state !== 'PLAYING' &&
      this.state !== 'PAUSED' &&
      this.state !== 'GAME_OVER' &&
      this.state !== 'LEVEL_COMPLETE'
    ) {
      return;
    }

    const now = performance.now();
    if (
      this.state === 'PLAYING' &&
      this.gameplayElapsed < 0.15 &&
      now - this.lastRestartAt < 150
    ) {
      return;
    }

    this.restarting = true;
    this.lastRestartAt = now;
    try {
      this.audio.unlock();
      this.audio.stopActiveSfx();
      this.audio.setMusicDucked(false);
      this.input.clear();
      this.loadLevel(this.activeLevel);
      this.renderer.triggerTransition(0.28);
      if (this.state !== 'PLAYING') {
        this.state = 'PLAYING';
        this.notifyStateListeners();
      }
      if (this.ctx) {
        this.renderer.render(
          this.ctx,
          this.state,
          this.playBounds,
          this.player,
          this.levelGeometry,
          this.gameplayElapsed
        );
      }
      this.audio.playSfx('reset');
    } finally {
      this.restarting = false;
    }
  }

  public subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    listener(this.state);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public subscribeGameplay(listener: GameplayListener): () => void {
    this.gameplayListeners.add(listener);
    listener(this.buildGameplayStatus());
    return () => {
      this.gameplayListeners.delete(listener);
    };
  }

  public getSettings(): { settings: AudioSettings; persisted: boolean } {
    return {
      settings: { ...this.settings },
      persisted: this.settingsPersisted,
    };
  }

  public updateSettings(patch: Partial<AudioSettings>): void {
    this.audio.unlock();
    this.settings = sanitizeSettings({ ...this.settings, ...patch });
    this.settingsPersisted = saveAudioSettings(this.settings);
    this.audio.updateSettings(this.settings);
    for (const listener of this.settingsListeners) {
      listener({ ...this.settings }, this.settingsPersisted);
    }
  }

  public resetSettings(): void {
    this.updateSettings({ ...DEFAULT_AUDIO_SETTINGS });
    this.audio.playSfx('toggle');
  }

  public subscribeSettings(listener: SettingsListener): () => void {
    this.settingsListeners.add(listener);
    listener({ ...this.settings }, this.settingsPersisted);
    return () => {
      this.settingsListeners.delete(listener);
    };
  }

  public playSfx(type: SoundEffectType): void {
    this.audio.playSfx(type);
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  private loadLevel(level: LevelDefinition): void {
    this.activeLevel = level;
    this.currents.setZones(level.currents);
    this.levelGeometry = resolveLevelGeometry(level, this.playBounds);
    this.resetLevelState();
  }

  private resetRunScore(): void {
    this.score = 0;
    this.awardedLevels.clear();
    this.lastScoreAward = null;
  }

  private resetLevelState(): void {
    this.gameplayElapsed = 0;
    this.lastTimestamp = performance.now();
    this.timeRemaining = this.activeLevel.timeLimitSeconds;
    this.lastEmittedTimerKey = computeTimerEmitKey(this.timeRemaining);
    this.lastZoneId = null;
    this.wasInCurrent = false;
    this.showObjective = true;
    this.failureCause = null;
    this.lastScoreAward = null;
    updateShiftingBarriers(this.activeLevel, this.levelGeometry, 0);
    this.player.reset(this.playBounds, this.levelGeometry.spawn);
    this.outcomeLocked = false;
    this.emitGameplayStatus();
  }

  private canTriggerOutcome(): boolean {
    return this.state === 'PLAYING' && !this.outcomeLocked;
  }

  private notifyStateListeners(): void {
    this.input.setFlightControlsActive(this.state === 'PLAYING');
    for (const listener of this.stateListeners) {
      listener(this.state);
    }
  }

  private buildGameplayStatus(): GameplayStatus {
    return {
      levelNumber: this.activeLevel.number,
      levelTitle: this.activeLevel.title,
      objective: this.activeLevel.objective,
      showObjective: this.showObjective,
      inCurrent: this.wasInCurrent,
      failureCause: this.failureCause,
      timeRemaining: this.timeRemaining,
      timeLimitSeconds: this.activeLevel.timeLimitSeconds,
      score: this.score,
      lastScoreAward: this.lastScoreAward ? { ...this.lastScoreAward } : null,
      allLevelsCleared: this.awardedLevels.has(1) && this.awardedLevels.has(2),
    };
  }

  private emitGameplayStatus(): void {
    const status = this.buildGameplayStatus();
    for (const listener of this.gameplayListeners) {
      listener(status);
    }
  }

  /**
   * Evaluates same-frame contact outcomes in strict, deterministic priority order:
   * 1. Static hazards (asteroid / plasma anomaly) -> failure
   * 2. Shifting bulkhead barriers -> failure
   * 3. Destination exit beacon -> completion
   * (Countdown timeout runs only if none of the above triggered this frame.)
   */
  private checkLevelCollisions(): void {
    if (!this.canTriggerOutcome()) return;
    const shipHitRadius = this.player.getHitRadius();

    // 1. Check static asteroid & plasma anomaly hazard collisions
    for (const hazard of this.levelGeometry.hazards) {
      const dist = Math.hypot(this.player.x - hazard.x, this.player.y - hazard.y);
      if (dist < shipHitRadius + hazard.hitRadius) {
        this.triggerCollision(hazard.kind);
        return;
      }
    }

    // 2. Check shifting barrier collisions (circle vs slightly inset AABB for fairness)
    const inset = 2;
    for (const b of this.levelGeometry.barriers) {
      const halfW = Math.max(2, b.width * 0.5 - inset);
      const halfH = Math.max(2, b.height * 0.5 - inset);
      const closestX = Math.max(b.x - halfW, Math.min(this.player.x, b.x + halfW));
      const closestY = Math.max(b.y - halfH, Math.min(this.player.y, b.y + halfH));
      const dist = Math.hypot(this.player.x - closestX, this.player.y - closestY);
      if (dist < shipHitRadius) {
        this.triggerCollision('barrier');
        return;
      }
    }

    // 3. Check destination / exit beacon arrival
    const { goal } = this.levelGeometry;
    const goalDist = Math.hypot(this.player.x - goal.x, this.player.y - goal.y);
    if (goalDist < shipHitRadius + goal.hitRadius) {
      this.triggerCompletion();
    }
  }

  private triggerCompletion(): void {
    if (!this.canTriggerOutcome()) return;
    // Lock and transition state atomically before emitting to prevent any re-entrant outcomes.
    this.outcomeLocked = true;
    this.state = 'LEVEL_COMPLETE';
    this.failureCause = null;

    const levelNum = this.activeLevel.number;
    if (this.awardedLevels.has(levelNum)) {
      this.lastScoreAward = {
        basePoints: 0,
        timeBonusPoints: 0,
        bonusSeconds: 0,
        totalAwarded: 0,
        alreadyAwarded: true,
      };
    } else {
      const basePoints = this.activeLevel.baseScore;
      const bonusSeconds =
        this.timeRemaining !== null ? Math.floor(Math.max(0, this.timeRemaining)) : 0;
      const timeBonusPoints = bonusSeconds * SCORING_RULES.timeBonusPerSecond;
      const totalAwarded = basePoints + timeBonusPoints;

      this.score += totalAwarded;
      this.awardedLevels.add(levelNum);
      this.lastScoreAward = {
        basePoints,
        timeBonusPoints,
        bonusSeconds,
        totalAwarded,
        alreadyAwarded: false,
      };
    }

    this.player.halt(false, 'complete');
    this.input.clear();
    this.emitGameplayStatus();
    this.notifyStateListeners();
    this.audio.playSfx(levelNum === 2 ? 'gameVictory' : 'victory');
  }

  private triggerCollision(cause: Exclude<FailureCause, null | 'timeout'>): void {
    if (!this.canTriggerOutcome()) return;
    this.outcomeLocked = true;
    this.state = 'GAME_OVER';
    this.failureCause = cause;
    this.lastScoreAward = null;

    this.player.halt(true, cause === 'plasma' ? 'plasma' : 'impact');
    this.input.clear();
    this.emitGameplayStatus();
    this.notifyStateListeners();
    this.audio.playSfx('collision');
  }

  private triggerTimeout(): void {
    if (!this.canTriggerOutcome()) return;
    this.outcomeLocked = true;
    this.state = 'GAME_OVER';
    this.timeRemaining = 0;
    this.lastEmittedTimerKey = 0;
    this.failureCause = 'timeout';
    this.lastScoreAward = null;

    this.player.halt(false, 'timeout');
    this.input.clear();
    this.emitGameplayStatus();
    this.notifyStateListeners();
    this.audio.playSfx('timeout');
  }

  private handleFirstGesture = (): void => {
    this.audio.unlock();
  };

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const cssWidth = Math.max(1, Math.floor(parent ? parent.clientWidth : window.innerWidth));
    const cssHeight = Math.max(1, Math.floor(parent ? parent.clientHeight : window.innerHeight));
    const dpr = Math.min(MAX_DPR, Math.max(1, window.devicePixelRatio || 1));

    const pixelWidth = Math.floor(cssWidth * dpr);
    const pixelHeight = Math.floor(cssHeight * dpr);

    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }

    const prevBounds = this.playBounds;
    this.viewport = { width: cssWidth, height: cssHeight, dpr };
    this.playBounds = computePlayBounds(this.viewport);
    this.levelGeometry = resolveLevelGeometry(
      this.activeLevel,
      this.playBounds,
      this.gameplayElapsed
    );

    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    this.renderer.resize(this.viewport);
    this.player.handleResize(prevBounds, this.playBounds);

    // Immediately re-render on resize to eliminate blank frame flicker
    if (this.ctx) {
      this.renderer.render(
        this.ctx,
        this.state,
        this.playBounds,
        this.player,
        this.levelGeometry,
        this.gameplayElapsed
      );
    }
  };

  private loop = (timestamp: number): void => {
    if (!this.running) return;

    const safeTimestamp = Number.isFinite(timestamp) ? timestamp : this.lastTimestamp;
    const rawDt = (safeTimestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = safeTimestamp;
    const dt = Math.min(MAX_DELTA_SECONDS, Math.max(0, Number.isFinite(rawDt) ? rawDt : 0));

    const inputSnapshot = this.input.getSnapshot();
    this.renderer.update(dt, inputSnapshot);

    // Gate ship movement, shifting geometry, current physics, collisions, and timer strictly to unlocked PLAYING
    if (this.canTriggerOutcome()) {
      if (this.timeRemaining !== null && this.timeRemaining <= 0) {
        this.triggerTimeout();
      } else {
        this.gameplayElapsed += dt;
        updateShiftingBarriers(this.activeLevel, this.levelGeometry, this.gameplayElapsed);

        let statusChanged = false;
        if (this.showObjective && this.gameplayElapsed >= OBJECTIVE_DISPLAY_SECONDS) {
          this.showObjective = false;
          statusChanged = true;
        }

        const current = this.currents.sample(
          this.player.x,
          this.player.y,
          this.playBounds,
          this.gameplayElapsed
        );

        if (current.active && (!this.wasInCurrent || current.zoneId !== this.lastZoneId)) {
          this.audio.playSfx('driftEnter');
        }
        this.lastZoneId = current.zoneId;

        if (this.wasInCurrent !== current.active) {
          this.wasInCurrent = current.active;
          statusChanged = true;
        }

        this.player.update(dt, inputSnapshot, current, this.playBounds);
        this.checkLevelCollisions();

        // Advance countdown only if still actively PLAYING (priority: hazard > goal > timeout)
        if (this.canTriggerOutcome() && this.timeRemaining !== null) {
          this.timeRemaining = Math.max(0, this.timeRemaining - dt);
          if (this.timeRemaining <= 0) {
            this.triggerTimeout();
            statusChanged = false; // triggerTimeout already emitted
          } else {
            const nextKey = computeTimerEmitKey(this.timeRemaining);
            if (nextKey !== this.lastEmittedTimerKey) {
              this.lastEmittedTimerKey = nextKey;
              statusChanged = true;
            }
          }
        }

        if (statusChanged && this.canTriggerOutcome()) {
          this.emitGameplayStatus();
        }
      }
    }

    if (this.ctx) {
      this.renderer.render(
        this.ctx,
        this.state,
        this.playBounds,
        this.player,
        this.levelGeometry,
        this.gameplayElapsed
      );
    }

    this.rafId = window.requestAnimationFrame(this.loop);
  };
}
