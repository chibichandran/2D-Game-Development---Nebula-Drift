import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
} from 'lucide-react';
import { SoundEffectType } from '../game/audio';
import { LEVEL_2 } from '../game/levels';
import { FailureCause, SCORING_RULES, ScoreBreakdown } from '../game/types';

interface LevelOutcomeOverlayProps {
  variant: 'complete' | 'failed';
  levelNumber: 1 | 2;
  levelTitle: string;
  score: number;
  scoreAward?: ScoreBreakdown | null;
  allLevelsCleared?: boolean;
  failureCause?: FailureCause;
  timeRemaining?: number | null;
  onRetry: () => void;
  onContinueToLevel2: () => void;
  onStartNewGame: () => void;
  onExitToMenu: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

/**
 * Clean modal overlay shown when a level is completed or failed (hazard/barrier/timeout).
 * Gameplay movement, shifting geometry, and countdown are halted while active.
 */
export function LevelOutcomeOverlay({
  variant,
  levelNumber,
  levelTitle,
  score,
  scoreAward = null,
  allLevelsCleared = true,
  failureCause = null,
  timeRemaining = null,
  onRetry,
  onContinueToLevel2,
  onStartNewGame,
  onExitToMenu,
  onPlaySfx,
}: LevelOutcomeOverlayProps) {
  const isComplete = variant === 'complete';
  const isLevel1Complete = isComplete && levelNumber === 1;
  const isGameComplete = isComplete && levelNumber === 2;
  const isFullRunComplete = isGameComplete && allLevelsCleared;
  const isPlasmaFail = !isComplete && failureCause === 'plasma';
  const isTimeoutFail = !isComplete && failureCause === 'timeout';

  const heading = isFullRunComplete
    ? 'Nebula Drift Complete'
    : isGameComplete
      ? 'Level 2 Complete'
      : isLevel1Complete
        ? 'Level 1 Complete'
        : isTimeoutFail
          ? "Time's Up"
          : failureCause === 'plasma'
            ? 'Plasma Anomaly Contact'
            : failureCause === 'barrier'
              ? 'Bulkhead Collision'
              : 'Hull Collision';

  const description = isFullRunComplete
    ? 'You cleared both Drift Basin and Shifting Corridor, guiding your ship safely through every current, hazard, and shifting bulkhead.'
    : isGameComplete
      ? 'You cleared Shifting Corridor, guiding your ship safely through every current, hazard, and shifting bulkhead. Select Play Again for a full run starting at Level 1.'
      : isLevel1Complete
        ? 'You navigated the invisible currents of Drift Basin and reached the exit beacon safely.'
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
      className="fixed inset-0 z-20 flex items-center justify-center overflow-y-auto p-4 sm:p-8 animate-panel-enter"
    >
      <section className="my-auto w-full max-w-md rounded-2xl border border-sky-200/16 bg-[#081024]/92 p-6 sm:p-8 shadow-[0_28px_72px_rgba(2,6,18,0.82)] backdrop-blur-xl">
        <div className="flex items-center gap-2.5 text-xs font-medium tracking-[0.04em]">
          {isGameComplete ? (
            <>
              <Award className="h-4 w-4 text-teal-300 shrink-0" aria-hidden="true" />
              <span className="text-teal-200">
                {isFullRunComplete ? 'All Levels Cleared' : 'Final Sector Cleared'} · {levelTitle}
              </span>
            </>
          ) : isLevel1Complete ? (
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

        {/* Score summary */}
        {isComplete && scoreAward && (
          <dl className="mt-5 space-y-1.5 border-t border-sky-200/10 pt-4 text-xs">
            {scoreAward.alreadyAwarded ? (
              <div className="flex items-center justify-between text-[#8EA3C4]">
                <dt>Level {levelNumber} points</dt>
                <dd className="font-mono tabular-nums text-[#9BB0CE]">Already awarded</dd>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between text-[#9BB0CE]">
                  <dt>Level {levelNumber} clear</dt>
                  <dd className="font-mono tabular-nums text-teal-200">
                    +{scoreAward.basePoints.toLocaleString()}
                  </dd>
                </div>
                {levelNumber === 2 && (
                  <div className="flex items-center justify-between text-[#9BB0CE]">
                    <dt>
                      Time bonus ({scoreAward.bonusSeconds}s × {SCORING_RULES.timeBonusPerSecond})
                    </dt>
                    <dd className="font-mono tabular-nums text-teal-200">
                      +{scoreAward.timeBonusPoints.toLocaleString()}
                    </dd>
                  </div>
                )}
              </>
            )}
            <div className="flex items-center justify-between border-t border-sky-200/10 pt-2 text-sm font-semibold text-[#F2F7FF]">
              <dt>{isGameComplete ? 'Final score' : 'Total score'}</dt>
              <dd className="font-mono tabular-nums">{score.toLocaleString()}</dd>
            </div>
          </dl>
        )}

        {!isComplete && (
          <dl className="mt-5 space-y-1.5 border-t border-sky-200/10 pt-3.5 text-xs text-[#9BB0CE]">
            {isTimeoutFail && (
              <div className="flex items-center justify-between">
                <dt>Countdown remaining</dt>
                <dd className="font-mono font-medium tabular-nums text-rose-200">0.0s</dd>
              </div>
            )}
            <div className="flex items-center justify-between">
              <dt>{score > 0 ? 'Preserved score' : 'Current score'}</dt>
              <dd className="font-mono font-medium tabular-nums text-[#DCE8FA]">
                {score.toLocaleString()}
              </dd>
            </div>
          </dl>
        )}

        {isLevel1Complete && (
          <p className="mt-4 border-t border-sky-200/10 pt-3.5 text-xs leading-relaxed text-[#8EA3C4]">
            <span className="font-semibold text-[#DCE8FA]">Next: Level 2 — Shifting Corridor</span>
            <br />
            Features shifting bulkheads, plasma anomalies, and a {LEVEL_2.timeLimitSeconds}-second
            countdown. Your score carries forward and the timer starts only when you continue.
          </p>
        )}

        {isGameComplete && timeRemaining !== null && (
          <p className="mt-3 text-xs text-[#8EA3C4]">
            Countdown stopped with{' '}
            <span className="font-mono font-medium tabular-nums text-teal-200">
              {timeRemaining > 0 && timeRemaining < 0.1
                ? '< 0.1s'
                : `${Math.max(0, timeRemaining).toFixed(1)}s`}
            </span>{' '}
            remaining.
          </p>
        )}

        {isComplete ? (
          <div className="mt-7 flex flex-col gap-2.5">
            {isLevel1Complete && (
              <button
                type="button"
                onClick={() => {
                  onPlaySfx('click');
                  onContinueToLevel2();
                }}
                onMouseEnter={() => onPlaySfx('hover')}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
              >
                <span>Continue to Level 2</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {isGameComplete && (
              <button
                type="button"
                onClick={() => {
                  onPlaySfx('click');
                  onStartNewGame();
                }}
                onMouseEnter={() => onPlaySfx('hover')}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Play Again</span>
              </button>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={onRetry}
                onMouseEnter={() => onPlaySfx('hover')}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-sky-200/16 bg-[#0E1A36]/85 px-4 py-2 text-sm font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#15264C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Replay Level {levelNumber}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onPlaySfx('back');
                  onExitToMenu();
                }}
                onMouseEnter={() => onPlaySfx('hover')}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-sky-200/16 bg-[#0E1A36]/85 px-4 py-2 text-sm font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#15264C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              onMouseEnter={() => onPlaySfx('hover')}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Retry Level {levelNumber}</span>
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
        )}

        <p className="mt-4 text-center text-[11px] text-[#788EB0]">
          Press <span className="font-mono text-[#AFC2DF]">R</span> to{' '}
          {isComplete ? `replay Level ${levelNumber}` : `retry Level ${levelNumber}`} ·{' '}
          <span className="font-mono text-[#AFC2DF]">Esc</span> for main menu
        </p>
      </section>
    </div>
  );
}
