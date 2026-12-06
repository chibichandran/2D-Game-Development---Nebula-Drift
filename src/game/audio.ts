import { AudioSettings } from './types';

export type SoundEffectType =
  | 'hover'
  | 'click'
  | 'back'
  | 'toggle'
  | 'test'
  | 'driftEnter'
  | 'reset'
  | 'pause'
  | 'resume'
  | 'victory'
  | 'gameVictory'
  | 'collision'
  | 'timeout';

/**
 * Lightweight Web Audio API synthesizer for Nebula Drift.
 * Powers real working Master, Music, and SFX toggles/sliders with zero external audio assets.
 * Gracefully degrades if Web Audio is unavailable or blocked until first user gesture.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientStarted = false;
  private ambientNodes: Array<OscillatorNode | AudioNode> = [];
  private activeSfxNodes = new Set<OscillatorNode>();
  private settings: AudioSettings;
  private musicDucked = false;
  private lastPlayedAt = new Map<SoundEffectType, number>();

  constructor(initialSettings: AudioSettings) {
    this.settings = { ...initialSettings };
  }

  /**
   * Unlocks/initializes the AudioContext inside a user interaction handler.
   */
  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.applyGains(true);
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {
          // Ignore autoplay rejection; next user gesture will retry.
        });
      }

      if (!this.ambientStarted && this.settings.masterEnabled && this.settings.musicEnabled) {
        this.startAmbientPad();
      }
    } catch {
      // Fail silently on restricted browser environments.
    }
  }

  public updateSettings(next: AudioSettings): void {
    this.settings = { ...next };
    if (this.ctx && !this.ambientStarted && next.masterEnabled && next.musicEnabled) {
      this.startAmbientPad();
    }
    this.applyGains(false);
  }

  /**
   * Gently softens ambient music while gameplay is paused without muting or stopping the pad.
   */
  public setMusicDucked(ducked: boolean): void {
    if (this.musicDucked === ducked) return;
    this.musicDucked = ducked;
    this.applyGains(false);
  }

  /**
   * Stops any in-flight one-shot gameplay sound effects (e.g. when exiting to Main Menu)
   * so lingering collision, timeout, or victory tails never bleed across screens.
   */
  public stopActiveSfx(): void {
    for (const osc of this.activeSfxNodes) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillators.
      }
    }
    this.activeSfxNodes.clear();
  }

  public playSfx(type: SoundEffectType): void {
    if (!this.settings.masterEnabled || !this.settings.sfxEnabled) return;
    if (this.settings.masterVolume <= 0 || this.settings.sfxVolume <= 0) return;

    const nowMs = performance.now();
    const cooldownMs =
      type === 'hover'
        ? 65
        : type === 'driftEnter'
          ? 450
          : type === 'collision' ||
              type === 'victory' ||
              type === 'gameVictory' ||
              type === 'timeout'
            ? 180
            : type === 'pause' || type === 'resume'
              ? 120
              : 0;
    const prevMs = this.lastPlayedAt.get(type) ?? -Infinity;
    if (cooldownMs > 0 && nowMs - prevMs < cooldownMs) return;
    this.lastPlayedAt.set(type, nowMs);

    this.unlock();
    if (!this.ctx || !this.sfxGain) return;

    if (this.ctx.state === 'running') {
      this.triggerSfxNow(type);
      return;
    }

    // Discrete user-initiated cues (e.g., Test Sound / toggle on first click) may fire while
    // AudioContext.resume() is still resolving asynchronously.
    if (this.ctx.state === 'suspended' && type !== 'hover' && type !== 'driftEnter') {
      void this.ctx
        .resume()
        .then(() => {
          if (
            this.ctx &&
            this.ctx.state === 'running' &&
            this.settings.masterEnabled &&
            this.settings.sfxEnabled &&
            this.settings.masterVolume > 0 &&
            this.settings.sfxVolume > 0
          ) {
            this.applyGains(true);
            this.triggerSfxNow(type);
          }
        })
        .catch(() => {
          // Ignore autoplay restriction errors silently.
        });
    }
  }

  private triggerSfxNow(type: SoundEffectType): void {
    if (!this.ctx || !this.sfxGain) return;
    try {
      const now = this.ctx.currentTime;
      switch (type) {
        case 'hover':
          this.playTone(540, 620, 0.045, 0.045, 'sine', now);
          break;
        case 'click':
          this.playTone(420, 660, 0.09, 0.11, 'triangle', now);
          this.playTone(840, 990, 0.07, 0.04, 'sine', now + 0.02);
          break;
        case 'back':
          this.playTone(520, 360, 0.085, 0.09, 'triangle', now);
          break;
        case 'toggle':
          this.playTone(480, 640, 0.065, 0.08, 'sine', now);
          break;
        case 'test':
          this.playTone(392, 523.25, 0.14, 0.12, 'sine', now);
          this.playTone(523.25, 783.99, 0.18, 0.09, 'triangle', now + 0.09);
          break;
        case 'driftEnter':
          this.playTone(220, 310, 0.22, 0.055, 'sine', now);
          this.playTone(330, 415, 0.24, 0.028, 'triangle', now + 0.03);
          break;
        case 'reset':
          this.playTone(440, 587.33, 0.1, 0.07, 'sine', now);
          break;
        case 'pause':
          this.playTone(523.25, 392, 0.095, 0.075, 'sine', now);
          break;
        case 'resume':
          this.playTone(392, 523.25, 0.095, 0.075, 'sine', now);
          break;
        case 'victory':
          this.playTone(440, 440, 0.14, 0.11, 'sine', now);
          this.playTone(554.37, 554.37, 0.16, 0.11, 'sine', now + 0.09);
          this.playTone(659.25, 880, 0.34, 0.12, 'triangle', now + 0.18);
          break;
        case 'gameVictory':
          this.playTone(440, 440, 0.14, 0.11, 'sine', now);
          this.playTone(554.37, 554.37, 0.15, 0.11, 'sine', now + 0.085);
          this.playTone(659.25, 659.25, 0.17, 0.11, 'sine', now + 0.17);
          this.playTone(880, 1046.5, 0.42, 0.12, 'triangle', now + 0.26);
          break;
        case 'collision':
          this.playTone(155, 52, 0.24, 0.16, 'sawtooth', now);
          this.playTone(110, 44, 0.28, 0.12, 'triangle', now + 0.02);
          break;
        case 'timeout':
          this.playTone(392, 311.13, 0.18, 0.11, 'triangle', now);
          this.playTone(311.13, 220, 0.28, 0.11, 'sine', now + 0.16);
          break;
      }
    } catch {
      // Never let audio glitches interrupt gameplay or UI.
    }
  }

  public destroy(): void {
    this.stopActiveSfx();
    for (const node of this.ambientNodes) {
      try {
        if ('stop' in node && typeof node.stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes.
      }
    }
    this.ambientNodes = [];
    this.ambientStarted = false;

    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
  }

  private applyGains(immediate: boolean): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;

    const clamp01 = (v: number) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
    const masterVol = clamp01(this.settings.masterVolume);
    const musicVol = clamp01(this.settings.musicVolume);
    const sfxVol = clamp01(this.settings.sfxVolume);

    const now = this.ctx.currentTime;
    const masterTarget = this.settings.masterEnabled ? masterVol : 0;
    // Ambient pad kept intentionally calm and atmospheric, gently ducked when paused.
    const duckScale = this.musicDucked ? 0.55 : 1;
    const musicTarget =
      this.settings.masterEnabled && this.settings.musicEnabled
        ? musicVol * 0.22 * duckScale
        : 0;
    const sfxTarget =
      this.settings.masterEnabled && this.settings.sfxEnabled ? sfxVol * 0.7 : 0;

    if (typeof this.masterGain.gain.cancelScheduledValues === 'function') {
      this.masterGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.cancelScheduledValues(now);
    }

    if (immediate) {
      this.masterGain.gain.setValueAtTime(masterTarget, now);
      this.musicGain.gain.setValueAtTime(musicTarget, now);
      this.sfxGain.gain.setValueAtTime(sfxTarget, now);
    } else {
      this.masterGain.gain.setTargetAtTime(masterTarget, now, 0.04);
      this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.08);
      this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.03);
    }
  }

  private startAmbientPad(): void {
    if (!this.ctx || !this.musicGain || this.ambientStarted) return;
    this.ambientStarted = true;

    try {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.8;
      filter.connect(this.musicGain);

      // Slow harmonic modulation for a breathing deep-space nebula drone
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07;
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      // Warm open-fifth space chord (D2, A2, E3)
      const voices: Array<{ freq: number; gain: number; type: OscillatorType; detune: number }> = [
        { freq: 73.42, gain: 0.42, type: 'sine', detune: -3 },
        { freq: 110.0, gain: 0.26, type: 'triangle', detune: 2 },
        { freq: 164.81, gain: 0.14, type: 'sine', detune: 5 },
      ];

      this.ambientNodes.push(filter, lfo, lfoGain);

      for (const voice of voices) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = voice.type;
        osc.frequency.value = voice.freq;
        osc.detune.value = voice.detune;
        gain.gain.value = voice.gain;
        osc.connect(gain);
        gain.connect(filter);
        osc.start();
        this.ambientNodes.push(osc, gain);
      }
    } catch {
      this.ambientStarted = false;
    }
  }

  private playTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    peakGain: number,
    type: OscillatorType,
    startTime: number
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(this.sfxGain);

    this.activeSfxNodes.add(osc);
    osc.onended = () => {
      this.activeSfxNodes.delete(osc);
      try {
        osc.disconnect();
        env.disconnect();
      } catch {
        // Ignore already-disconnected nodes.
      }
    };

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}
