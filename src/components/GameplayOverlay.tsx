import { ArrowLeft, Clock, Pause, RotateCcw, Wind } from 'lucide-react';
import { SoundEffectType } from '../game/audio';
import { GameplayStatus } from '../game/types';
import { NebulaLogo } from './NebulaLogo';

interface GameplayOverlayProps {
  status: GameplayStatus;
  onPause: () => void;
  onRestart: () => void;
  onExitToMenu: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

/**
 * Formats remaining countdown seconds clearly:
 * - "0:28" when 10 seconds or more remain
 * - "9.4s" (one decimal place) during the final 10 seconds
 */
export function formatCountdown(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const tenths = Math.ceil(clamped * 10);
  if (tenths < 100) {
    return `${(tenths / 10).toFixed(1)}s`;
  }
  const whole = Math.ceil(clamped);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Unobtrusive, responsive HUD framing active gameplay strictly outside PlayBounds
 * (top margin 64–70px, bottom margin 44–48px) so it never covers the ship, hazards,
 * shifting geometry, or exit beacon.
 *
 * Mounted only in active PLAYING state; Level 2 countdown appears only in Level 2.
 */
export function GameplayOverlay({
  status,
  onPause,
  onRestart,
  onExitToMenu,
  onPlaySfx,
}: GameplayOverlayProps) {
  const hasTimer = status.levelNumber === 2 && status.timeRemaining !== null;
  const remaining = status.timeRemaining ?? 0;
  const limit = status.timeLimitSeconds ?? 0;
  const progressPct =
    hasTimer && limit > 0 ? Math.min(100, Math.max(0, (remaining / limit) * 100)) : 0;
  const isCritical = hasTimer && remaining <= 5;
  const isLow = hasTimer && !isCritical && remaining <= 10;

  return (
    <div className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-between">
      {/* Subtle full-width top scrim strip for WCAG AA legibility over stars & nebula */}
      <header className="flex h-[56px] sm:h-[60px] w-full items-center justify-between gap-2 sm:gap-4 bg-gradient-to-b from-[#040817]/90 via-[#040817]/65 to-transparent px-2.5 sm:px-5 lg:px-7">
        {/* Left zone: Emblem + Current Level (always visible at every viewport width) */}
        <div className="pointer-events-auto flex min-w-0 items-center gap-2 sm:gap-3 shrink-0">
          <NebulaLogo compact hideWordmarkOnMobile />
          <span
            aria-hidden="true"
            className="hidden lg:inline-block h-4 w-px bg-sky-200/16 shrink-0"
          />
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-xs font-semibold tracking-[0.03em] text-[#E6F0FF] sm:hidden">
              L{status.levelNumber}
            </span>
            <span className="hidden sm:inline text-xs font-semibold tracking-[0.02em] text-[#E6F0FF]">
              Level {status.levelNumber}
            </span>
            <span aria-hidden="true" className="hidden xl:inline text-xs text-[#647B9F]">
              ·
            </span>
            <span className="hidden xl:inline text-xs font-normal text-[#9FB3D1]">
              {status.levelTitle}
            </span>
          </div>
        </div>

        {/* Center zone: Authoritative Score + Level 2 Countdown (Level 2 only) */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3 whitespace-nowrap">
          <div
            aria-label={`Score ${status.score}`}
            className="inline-flex h-[34px] items-center gap-1.5 sm:gap-2 rounded-lg border border-sky-200/12 bg-[#081128]/78 px-2 sm:px-3.5 backdrop-blur-md"
          >
            <span className="hidden min-[400px]:inline text-[11px] font-medium text-[#8FA4C6]">
              Score
            </span>
            <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-[#F2F7FF]">
              {status.score.toLocaleString()}
            </span>
          </div>

          {hasTimer && (
            <div
              role="timer"
              aria-label={`Time remaining ${formatCountdown(remaining)}`}
              className={`relative inline-flex h-[34px] items-center gap-1.5 sm:gap-2 overflow-hidden rounded-lg border px-2 sm:px-3.5 backdrop-blur-md transition-colors duration-200 ${
                isCritical
                  ? 'border-rose-400/50 bg-rose-950/60 text-rose-100'
                  : isLow
                    ? 'border-amber-300/45 bg-amber-950/45 text-amber-100'
                    : 'border-sky-200/14 bg-[#081128]/78 text-[#F2F7FF]'
              }`}
            >
              <Clock
                className={`h-3.5 w-3.5 shrink-0 ${
                  isCritical
                    ? 'text-rose-300'
                    : isLow
                      ? 'text-amber-300'
                      : 'text-sky-300'
                }`}
                aria-hidden="true"
              />
              <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums tracking-[0.02em]">
                {formatCountdown(remaining)}
              </span>
              {(isLow || isCritical) && (
                <span
                  className={`hidden md:inline text-[11px] font-medium ${
                    isCritical ? 'text-rose-200' : 'text-amber-200'
                  }`}
                >
                  Low time
                </span>
              )}
              {/* Restrained peripheral progress indicator along bottom edge */}
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-0 h-[2px] transition-colors duration-200 ${
                  isCritical
                    ? 'bg-rose-400/85'
                    : isLow
                      ? 'bg-amber-300/85'
                      : 'bg-sky-400/70'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}

          {/* Current drift indicator in top bar on wide desktop screens */}
          <div
            aria-live="polite"
            className="hidden xl:flex items-center gap-1.5 text-xs font-medium tracking-[0.02em] transition-colors duration-200"
          >
            <Wind
              className={`h-3.5 w-3.5 shrink-0 transition-colors duration-200 ${
                status.inCurrent ? 'text-sky-300' : 'text-[#62789B]'
              }`}
              aria-hidden="true"
            />
            <span className={status.inCurrent ? 'text-sky-200' : 'text-[#89A0C2]'}>
              {status.inCurrent ? 'Current drift' : 'Calm space'}
            </span>
          </div>
        </div>

        {/* Right zone: Pause, Restart & Menu actions (compact icons on very narrow mobile) */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            aria-label="Pause game"
            title="Pause (Esc or P)"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg border border-sky-200/14 bg-[#0A132B]/80 px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-[#E2ECFC] backdrop-blur-md transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#132245] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Pause</span>
          </button>

          <button
            type="button"
            aria-label="Restart level"
            title="Restart level (R)"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg border border-sky-200/14 bg-[#0A132B]/80 px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-[#E2ECFC] backdrop-blur-md transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#132245] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Restart</span>
          </button>

          <button
            type="button"
            aria-label="Return to main menu"
            title="Main Menu"
            onClick={() => {
              onPlaySfx('back');
              onExitToMenu();
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-lg border border-sky-200/14 bg-[#0A132B]/80 px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-[#E2ECFC] backdrop-blur-md transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#132245] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Menu</span>
          </button>
        </div>
      </header>

      {/* Brief, non-blocking objective cue shown near top of arena at level start */}
      <div
        aria-live="polite"
        className={`pointer-events-none mx-auto mt-3 mb-auto max-w-md rounded-xl border border-sky-200/14 bg-[#060E22]/82 px-4 py-2 text-center text-xs sm:text-[13px] text-[#DCE8FA] shadow-[0_8px_24px_rgba(2,6,18,0.45)] backdrop-blur-md transition-opacity duration-500 ${
          status.showObjective ? 'opacity-100' : 'opacity-0 invisible'
        }`}
      >
        <span className="font-semibold text-teal-200">Objective:</span> {status.objective}
      </div>

      {/* Subtle bottom scrim strip with controls and compact current status */}
      <footer className="flex h-[38px] sm:h-[42px] w-full items-center justify-between gap-4 bg-gradient-to-t from-[#040817]/86 via-[#040817]/50 to-transparent px-4 sm:px-7 text-[11px] sm:text-xs text-[#899FC0]">
        <div className="flex min-w-0 items-center gap-2 truncate">
          <span className="font-mono text-[#C2D3EB]">WASD / Arrows</span>
          <span>move</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[#C2D3EB]">Space</span>
          <span>stabilize</span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline font-mono text-[#C2D3EB]">R</span>
          <span className="hidden sm:inline">restart</span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline font-mono text-[#C2D3EB]">Esc / P</span>
          <span className="hidden sm:inline">pause</span>
        </div>

        {/* Shown on viewports below xl so top bar stays uncrowded */}
        <div
          aria-live="polite"
          className="flex xl:hidden shrink-0 items-center gap-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap"
        >
          <Wind
            className={`h-3.5 w-3.5 shrink-0 transition-colors duration-200 ${
              status.inCurrent ? 'text-sky-300' : 'text-[#62789B]'
            }`}
            aria-hidden="true"
          />
          <span className={status.inCurrent ? 'text-sky-200' : 'text-[#89A0C2]'}>
            {status.inCurrent ? 'Current drift' : 'Calm space'}
          </span>
        </div>
      </footer>
    </div>
  );
}
