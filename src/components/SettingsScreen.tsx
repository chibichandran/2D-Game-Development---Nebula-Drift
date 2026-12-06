import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw, Volume2 } from 'lucide-react';
import { AudioSettings } from '../game/types';
import { SoundEffectType } from '../game/audio';

interface SettingsScreenProps {
  settings: AudioSettings;
  persisted: boolean;
  onUpdateSettings: (patch: Partial<AudioSettings>) => void;
  onResetSettings: () => void;
  onBack: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

interface ToggleSwitchProps {
  id: string;
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (next: boolean) => void;
}

function ToggleSwitch({ id, checked, disabled = false, label, onChange }: ToggleSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
        disabled
          ? 'cursor-not-allowed border-slate-600/30 bg-slate-800/40 opacity-45'
          : checked
            ? 'cursor-pointer border-sky-300/60 bg-sky-400'
            : 'cursor-pointer border-sky-200/20 bg-[#111C38]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

function buildSliderBackground(value: number, active: boolean): string {
  const pct = Math.round(value * 100);
  const fill = active ? '#38bdf8' : '#475569';
  const track = 'rgba(148, 197, 255, 0.16)';
  return `linear-gradient(to right, ${fill} 0%, ${fill} ${pct}%, ${track} ${pct}%, ${track} 100%)`;
}

export function SettingsScreen({
  settings,
  persisted,
  onUpdateSettings,
  onResetSettings,
  onBack,
  onPlaySfx,
}: SettingsScreenProps) {
  const musicActive = settings.masterEnabled && settings.musicEnabled;
  const sfxActive = settings.masterEnabled && settings.sfxEnabled;
  const canPlayTestSound = sfxActive && settings.masterVolume > 0 && settings.sfxVolume > 0;

  const [feedback, setFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const flashFeedback = (message: string) => {
    setFeedback(message);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, 1800);
  };

  const handleToggle = (key: 'masterEnabled' | 'musicEnabled' | 'sfxEnabled', value: boolean) => {
    onUpdateSettings({ [key]: value });
    if (value && (key === 'masterEnabled' || key === 'sfxEnabled')) {
      onPlaySfx('toggle');
    } else if (key === 'musicEnabled') {
      onPlaySfx('toggle');
    }
  };

  const masterSubtitle = !settings.masterEnabled
    ? 'All audio muted'
    : settings.masterVolume <= 0
      ? 'Volume at 0% — audio muted'
      : 'Enabled for all channels';

  const musicSubtitle = !settings.masterEnabled
    ? 'Muted by Master Sound'
    : !settings.musicEnabled
      ? 'Music muted'
      : settings.masterVolume <= 0
        ? 'Muted by Master volume (0%)'
        : settings.musicVolume <= 0
          ? 'Volume at 0% — music muted'
          : 'Ambient deep-space harmonic drift';

  const sfxSubtitle = !settings.masterEnabled
    ? 'Muted by Master Sound'
    : !settings.sfxEnabled
      ? 'Sound effects muted'
      : settings.masterVolume <= 0
        ? 'Muted by Master volume (0%)'
        : settings.sfxVolume <= 0
          ? 'Volume at 0% — effects muted'
          : 'Button feedback, drift cues, and level outcomes';

  return (
    <main className="relative z-10 flex h-full w-full items-center justify-center p-4 sm:p-8 overflow-y-auto animate-panel-enter">
      <section
        aria-labelledby="settings-heading"
        className="my-auto w-full max-w-xl rounded-2xl border border-sky-200/16 bg-[#081024]/90 p-6 sm:p-9 shadow-[0_28px_72px_rgba(2,6,18,0.78)] backdrop-blur-xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="settings-heading"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.02em] text-[#F2F7FF]"
            >
              Settings
            </h2>
            <p className="mt-1 text-sm text-[#95A9C8]">
              Adjust audio preferences for ambient sound and interface cues.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onPlaySfx('back');
              onBack();
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-sky-200/15 bg-[#0F1B38]/80 px-4 py-2 text-sm font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#16274E] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>

        {/* Audio Controls */}
        <div className="mt-8 divide-y divide-sky-200/10">
          {/* Master Sound */}
          <div className="pb-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="toggle-master"
                  className="text-[15px] font-semibold text-[#EEF4FF] cursor-pointer"
                >
                  Master Sound
                </label>
                <p className="mt-0.5 text-xs text-[#8CA1C2]">{masterSubtitle}</p>
              </div>
              <ToggleSwitch
                id="toggle-master"
                checked={settings.masterEnabled}
                label="Toggle master sound"
                onChange={(next) => handleToggle('masterEnabled', next)}
              />
            </div>

            <div className="mt-4 flex items-center gap-4">
              <label htmlFor="slider-master" className="w-24 shrink-0 text-xs text-[#9BB0CE]">
                Volume
              </label>
              <input
                id="slider-master"
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(settings.masterVolume * 100)}
                disabled={!settings.masterEnabled}
                onChange={(e) =>
                  onUpdateSettings({ masterVolume: Number(e.target.value) / 100 })
                }
                onPointerUp={() => onPlaySfx('hover')}
                onKeyUp={(e) => {
                  if (e.key.startsWith('Arrow')) onPlaySfx('hover');
                }}
                style={{
                  background: buildSliderBackground(
                    settings.masterVolume,
                    settings.masterEnabled
                  ),
                }}
                className="nebula-slider w-full"
              />
              <span className="w-11 shrink-0 text-right font-mono text-xs tabular-nums text-[#DCE8FA]">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Music */}
          <div className="py-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="toggle-music"
                  className="text-[15px] font-semibold text-[#EEF4FF] cursor-pointer"
                >
                  Music
                </label>
                <p className="mt-0.5 text-xs text-[#8CA1C2]">{musicSubtitle}</p>
              </div>
              <ToggleSwitch
                id="toggle-music"
                checked={settings.musicEnabled}
                disabled={!settings.masterEnabled}
                label="Toggle music"
                onChange={(next) => handleToggle('musicEnabled', next)}
              />
            </div>

            <div className="mt-4 flex items-center gap-4">
              <label htmlFor="slider-music" className="w-24 shrink-0 text-xs text-[#9BB0CE]">
                Volume
              </label>
              <input
                id="slider-music"
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(settings.musicVolume * 100)}
                disabled={!musicActive}
                onChange={(e) =>
                  onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })
                }
                style={{
                  background: buildSliderBackground(settings.musicVolume, musicActive),
                }}
                className="nebula-slider w-full"
              />
              <span className="w-11 shrink-0 text-right font-mono text-xs tabular-nums text-[#DCE8FA]">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Sound Effects */}
          <div className="pt-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="toggle-sfx"
                  className="text-[15px] font-semibold text-[#EEF4FF] cursor-pointer"
                >
                  Sound Effects
                </label>
                <p className="mt-0.5 text-xs text-[#8CA1C2]">{sfxSubtitle}</p>
              </div>
              <ToggleSwitch
                id="toggle-sfx"
                checked={settings.sfxEnabled}
                disabled={!settings.masterEnabled}
                label="Toggle sound effects"
                onChange={(next) => handleToggle('sfxEnabled', next)}
              />
            </div>

            <div className="mt-4 flex items-center gap-4">
              <label htmlFor="slider-sfx" className="w-24 shrink-0 text-xs text-[#9BB0CE]">
                Volume
              </label>
              <input
                id="slider-sfx"
                type="range"
                min={0}
                max={100}
                step={1}
                value={Math.round(settings.sfxVolume * 100)}
                disabled={!sfxActive}
                onChange={(e) =>
                  onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })
                }
                onPointerUp={() => onPlaySfx('toggle')}
                onKeyUp={(e) => {
                  if (e.key.startsWith('Arrow')) onPlaySfx('toggle');
                }}
                style={{
                  background: buildSliderBackground(settings.sfxVolume, sfxActive),
                }}
                className="nebula-slider w-full"
              />
              <span className="w-11 shrink-0 text-right font-mono text-xs tabular-nums text-[#DCE8FA]">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions & Persistence Notice */}
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-sky-200/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className="text-xs text-[#8096B8]">
            {feedback ? (
              <span className="text-sky-200">{feedback}</span>
            ) : persisted ? (
              'Changes save automatically to this browser.'
            ) : (
              'Browser storage unavailable — using session memory.'
            )}
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!canPlayTestSound}
              onClick={() => {
                onPlaySfx('test');
                flashFeedback('Playing test sound…');
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-200/14 bg-[#0F1B38]/75 px-3.5 py-2 text-xs font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#16274E] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
              <span>Test Sound</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetSettings();
                flashFeedback('Audio settings restored to defaults.');
              }}
              onMouseEnter={() => onPlaySfx('hover')}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-200/14 bg-transparent px-3.5 py-2 text-xs font-medium text-[#A8BCD8] transition-colors duration-150 hover:border-sky-200/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
