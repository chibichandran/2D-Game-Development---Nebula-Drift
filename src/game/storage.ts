import { AudioSettings, DEFAULT_AUDIO_SETTINGS } from './types';

const STORAGE_KEY = 'nebula_drift_settings_v1';

/** In-memory fallback used when localStorage is blocked or unavailable. */
let memoryFallback: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };

function clampUnit(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(1, Math.max(0, Math.round(value * 100) / 100));
}

function toBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function sanitizeSettings(raw: unknown): AudioSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    masterEnabled: toBoolean(obj.masterEnabled, DEFAULT_AUDIO_SETTINGS.masterEnabled),
    musicEnabled: toBoolean(obj.musicEnabled, DEFAULT_AUDIO_SETTINGS.musicEnabled),
    sfxEnabled: toBoolean(obj.sfxEnabled, DEFAULT_AUDIO_SETTINGS.sfxEnabled),
    masterVolume: clampUnit(obj.masterVolume, DEFAULT_AUDIO_SETTINGS.masterVolume),
    musicVolume: clampUnit(obj.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
    sfxVolume: clampUnit(obj.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
  };
}

export function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__nebula_drift_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadAudioSettings(): { settings: AudioSettings; persisted: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { settings: { ...memoryFallback }, persisted: isLocalStorageAvailable() };
    }
    const parsed = JSON.parse(raw) as unknown;
    const sanitized = sanitizeSettings(parsed);
    memoryFallback = { ...sanitized };
    return { settings: sanitized, persisted: true };
  } catch {
    return { settings: { ...memoryFallback }, persisted: false };
  }
}

export function saveAudioSettings(settings: AudioSettings): boolean {
  const sanitized = sanitizeSettings(settings);
  memoryFallback = { ...sanitized };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    return true;
  } catch {
    return false;
  }
}
