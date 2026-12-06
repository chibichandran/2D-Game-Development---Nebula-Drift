import { ArrowLeft, Pause, Play } from 'lucide-react';
import { SoundEffectType } from '../game/audio';
import { formatCountdown } from './GameplayOverlay';

interface PauseOverlayProps {
  levelNumber: 1 | 2;
  levelTitle: string;
  score: number;
  timeRemaining: number | null;
  onResume: () => void;
  onExitToMenu: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

/**
 * Clean modal overlay displayed when gameplay is paused.
 * Ship movement, hazards, shifting geometry, and the Level 2 countdown are frozen
 * without resetting until the player resumes or exits to the Main Menu.
 */
export function PauseOverlay({
  levelNumber,
  levelTitle,
  score,
  timeRemaining,
  onResume,
  onExitToMenu,
  onPlaySfx,
}: PauseOverlayProps) {
  const hasTimer = levelNumber === 2 && timeRemaining !== null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
      className="fixed inset-0 z-20 flex items-center justify-center overflow-y-auto p-4 sm:p-8 animate-panel-enter"
    >
      <section className="my-auto w-full max-w-md rounded-2xl border border-sky-200/16 bg-[#081024]/92 p-6 sm:p-8 shadow-[0_28px_72px_rgba(2,6,18,0.82)] backdrop-blur-xl">
        <div className="flex items-center gap-2.5 text-xs font-medium tracking-[0.04em] text-sky-200">
          <Pause className="h-4 w-4 text-sky-300 shrink-0" aria-hidden="true" />
          <span>
            Level {levelNumber} · {levelTitle}
          </span>
        </div>

        <h2
          id="pause-heading"
          className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-[0.01em] text-[#F2F7FF]"
        >
          Paused
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[#A4B6D3]">
          {hasTimer
            ? 'Flight systems, hazards, shifting bulkheads, and the countdown timer are on hold.'
            : 'Flight systems, hazards, and nebula drift are on hold.'}
        </p>

        <dl className="mt-5 space-y-1.5 border-t border-sky-200/10 pt-3.5 text-xs text-[#9BB0CE]">
          <div className="flex items-center justify-between">
            <dt>Current score</dt>
            <dd className="font-mono font-medium tabular-nums text-[#DCE8FA]">
              {score.toLocaleString()}
            </dd>
          </div>
          {hasTimer && (
            <div className="flex items-center justify-between">
              <dt>Time remaining</dt>
              <dd className="font-mono font-medium tabular-nums text-sky-200">
                {formatCountdown(timeRemaining)}
              </dd>
            </div>
          )}
        </dl>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onResume}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onPlaySfx('back');
              onExitToMenu();
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-200/16 bg-[#0E1A36]/85 px-4 py-2.5 text-sm font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#15264C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Main Menu</span>
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#788EB0]">
          Press <span className="font-mono text-[#AFC2DF]">Esc</span> or{' '}
          <span className="font-mono text-[#AFC2DF]">P</span> to resume
        </p>
      </section>
    </div>
  );
}
