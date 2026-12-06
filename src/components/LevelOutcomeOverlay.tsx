import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { SoundEffectType } from '../game/audio';
import { FailureCause } from '../game/types';

interface LevelOutcomeOverlayProps {
  variant: 'complete' | 'failed';
  levelNumber: 1 | 2;
  levelTitle: string;
  failureCause?: FailureCause;
  timeRemaining?: number | null;
  onRetry: () => void;
  onSelectLevel: (levelNumber: 1 | 2) => void;
  onExitToMenu: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

/**
 * Clean modal overlay shown when a level is completed or the ship hits a hazard/barrier.
 * Gameplay movement is halted in the engine while this overlay is active.
 */
export function LevelOutcomeOverlay({
  variant,
  levelNumber,
  levelTitle,
  failureCause = null,
  timeRemaining = null,
  onRetry,
  onSelectLevel,
  onExitToMenu,
  onPlaySfx,
}: LevelOutcomeOverlayProps) {
  const isComplete = variant === 'complete';
  const hasNextLevel = isComplete && levelNumber === 1;
  const isPlasmaFail = !isComplete && failureCause === 'plasma';
  const isTimeoutFail = !isComplete && failureCause === 'timeout';

  const heading = isComplete
    ? `Level ${levelNumber} Complete`
    : isTimeoutFail
      ? "Time's Up"
      : failureCause === 'plasma'
        ? 'Plasma Anomaly Contact'
        : failureCause === 'barrier'
          ? 'Bulkhead Collision'
          : 'Hull Collision';

  const description = isComplete
    ? levelNumber === 1
      ? 'You guided the ship cleanly through the invisible nebula currents and reached the exit beacon.'
      : 'You navigated the shifting bulkheads, plasma hazards, and nebula currents before the countdown expired.'
    : isTimeoutFail
      ? 'The countdown expired before you reached the exit beacon. Use helpful currents and watch the bulkhead motion cues to save time.'
      : failureCause === 'plasma'
        ? 'Your ship entered a volatile crimson plasma field. Stay clear of the dashed danger rings and counter-steer against hidden currents.'
        : failureCause === 'barrier'
          ? 'Your ship struck a shifting bulkhead. Watch the guide rails and pulsing amber motion cues before crossing.'
          : 'Your ship struck a nebula hazard. Counter-steer gently against hidden currents and try another approach.';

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
          ) : isTimeoutFail ? (
            <>
              <Clock className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
              <span className="text-rose-200">
                Level {levelNumber} · {levelTitle}
              </span>
            </>
          ) : (
            <>
              <AlertTriangle
                className={`h-4 w-4 shrink-0 ${isPlasmaFail ? 'text-rose-400' : 'text-amber-300'}`}
                aria-hidden="true"
              />
              <span className={isPlasmaFail ? 'text-rose-200' : 'text-amber-200'}>
                Level {levelNumber} · {levelTitle}
              </span>
            </>
          )}
        </div>

        <h2
          id="outcome-heading"
          className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-[0.01em] text-[#F2F7FF]"
        >
          {heading}
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-[#A4B6D3]">{description}</p>

        {isComplete && timeRemaining !== null && (
          <p className="mt-4 border-t border-sky-200/10 pt-3.5 text-xs text-[#9BB0CE]">
            Timer stopped with{' '}
            <span className="font-mono font-medium tabular-nums text-teal-200">
              {Math.max(0, timeRemaining).toFixed(1)}s
            </span>{' '}
            remaining.
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          {hasNextLevel ? (
            <button
              type="button"
              onClick={() => {
                onPlaySfx('click');
                onSelectLevel(2);
              }}
              onMouseEnter={() => onPlaySfx('hover')}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
            >
              <span>Play Level 2</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onRetry}
              onMouseEnter={() => onPlaySfx('hover')}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isComplete ? `Replay Level ${levelNumber}` : `Retry Level ${levelNumber}`}</span>
            </button>
          )}

          {hasNextLevel && (
            <button
              type="button"
              onClick={onRetry}
              onMouseEnter={() => onPlaySfx('hover')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-200/16 bg-[#0E1A36]/85 px-4 py-2.5 text-sm font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#15264C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Replay</span>
            </button>
          )}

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
            <span>Menu</span>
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
