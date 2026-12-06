import { AlertTriangle, ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react';
import { SoundEffectType } from '../game/audio';

interface LevelOutcomeOverlayProps {
  variant: 'complete' | 'failed';
  levelNumber: number;
  levelTitle: string;
  onRetry: () => void;
  onExitToMenu: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

/**
 * Clean modal overlay shown when Level 1 is completed or the ship hits a hazard.
 * Gameplay movement is halted in the engine while this overlay is active.
 */
export function LevelOutcomeOverlay({
  variant,
  levelNumber,
  levelTitle,
  onRetry,
  onExitToMenu,
  onPlaySfx,
}: LevelOutcomeOverlayProps) {
  const isComplete = variant === 'complete';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-heading"
      className="fixed inset-0 z-20 flex items-center justify-center p-4 sm:p-8 animate-panel-enter"
    >
      <section className="w-full max-w-md rounded-2xl border border-sky-200/16 bg-[#081024]/92 p-6 sm:p-8 shadow-[0_28px_72px_rgba(2,6,18,0.82)] backdrop-blur-xl">
        <div className="flex items-center gap-2.5 text-xs font-medium tracking-[0.04em]">
          {isComplete ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-teal-300 shrink-0" aria-hidden="true" />
              <span className="text-teal-200">
                Level {levelNumber} · {levelTitle}
              </span>
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0" aria-hidden="true" />
              <span className="text-amber-200">
                Level {levelNumber} · {levelTitle}
              </span>
            </>
          )}
        </div>

        <h2
          id="outcome-heading"
          className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-[0.01em] text-[#F2F7FF]"
        >
          {isComplete ? 'Level 1 Complete' : 'Hull Collision'}
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[#A4B6D3]">
          {isComplete
            ? 'You guided the ship cleanly through the invisible nebula currents and reached the exit beacon.'
            : 'Your ship struck a nebula hazard. Counter-steer gently against hidden currents and try another approach.'}
        </p>

        {isComplete && (
          <div className="mt-5 border-t border-sky-200/10 pt-4 text-xs leading-relaxed text-[#8EA3C4]">
            <span className="font-semibold text-[#D6E4FA]">Level 2 coming next</span> — Shifting
            Corridor will be implemented in an upcoming phase.
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isComplete ? 'Replay Level 1' : 'Retry Level 1'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onPlaySfx('back');
              onExitToMenu();
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-200/16 bg-[#0E1A36]/85 px-5 py-2.5 text-sm font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#15264C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Main Menu</span>
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#788EB0]">
          Press <span className="font-mono text-[#AFC2DF]">R</span> to{' '}
          {isComplete ? 'replay' : 'retry'} · <span className="font-mono text-[#AFC2DF]">Esc</span>{' '}
          for main menu
        </p>
      </section>
    </div>
  );
}
