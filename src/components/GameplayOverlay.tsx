import { ArrowLeft, RotateCcw, Wind } from 'lucide-react';
import { SoundEffectType } from '../game/audio';
import { GameplayStatus } from '../game/types';
import { NebulaLogo } from './NebulaLogo';

interface GameplayOverlayProps {
  status: GameplayStatus;
  onRestart: () => void;
  onExitToMenu: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

/**
 * Minimal, unobtrusive HUD framing active Level 1 gameplay.
 * Positioned outside PlayBounds so it never blocks flight lanes.
 * Score and countdown timer are intentionally deferred to later phases.
 */
export function GameplayOverlay({
  status,
  onRestart,
  onExitToMenu,
  onPlaySfx,
}: GameplayOverlayProps) {
  return (
    <div className="pointer-events-none relative z-10 flex h-full w-full flex-col justify-between px-4 py-3 sm:px-7">
      {/* Slim 3-zone top bar */}
      <header className="flex h-[42px] items-center justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          <NebulaLogo compact />
          <span
            aria-hidden="true"
            className="hidden md:inline text-xs text-[#546A8E]"
          >
            ·
          </span>
          <span className="hidden md:inline text-xs font-medium text-[#A8BCD8] whitespace-nowrap">
            Level {status.levelNumber}: {status.levelTitle}
          </span>
        </div>

        {/* Non-hue-only text feedback when passing through an invisible current */}
        <div
          aria-live="polite"
          className="hidden sm:flex items-center gap-2 text-xs font-medium tracking-[0.03em] transition-colors duration-200 whitespace-nowrap"
        >
          <Wind
            className={`h-3.5 w-3.5 transition-colors duration-200 ${
              status.inCurrent ? 'text-sky-300' : 'text-[#62789B]'
            }`}
            aria-hidden="true"
          />
          <span className={status.inCurrent ? 'text-sky-200' : 'text-[#7F95B6]'}>
            {status.inCurrent ? 'Current drift active' : 'Calm space'}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-200/14 bg-[#0A132B]/78 px-3.5 py-1.5 text-xs font-medium text-[#DCE8FA] backdrop-blur-md transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#132245] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onPlaySfx('back');
              onExitToMenu();
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-200/14 bg-[#0A132B]/78 px-3.5 py-1.5 text-xs font-medium text-[#DCE8FA] backdrop-blur-md transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#132245] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>
      </header>

      {/* Brief, non-blocking objective cue shown at level start */}
      <div
        aria-live="polite"
        className={`pointer-events-none mx-auto mt-3 mb-auto max-w-lg rounded-xl border border-sky-200/14 bg-[#071024]/78 px-4 py-2 text-center text-xs sm:text-[13px] text-[#DCE8FA] backdrop-blur-md transition-opacity duration-500 ${
          status.showObjective ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <span className="font-semibold text-teal-200">Objective:</span> {status.objective}
      </div>

      {/* Quiet bottom control reference */}
      <footer className="flex h-[24px] items-center justify-between gap-4 text-[11px] sm:text-xs text-[#7E94B6]">
        <div className="flex items-center gap-2 truncate">
          <span className="font-mono text-[#B7C9E4]">WASD / Arrows</span>
          <span>move</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[#B7C9E4]">Space</span>
          <span>stabilize</span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline font-mono text-[#B7C9E4]">R</span>
          <span className="hidden sm:inline">restart</span>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline font-mono text-[#B7C9E4]">Esc</span>
          <span className="hidden sm:inline">menu</span>
        </div>

        <span className="sm:hidden shrink-0 font-medium text-sky-200/90">
          {status.inCurrent ? 'Drift' : 'Calm'}
        </span>
      </footer>
    </div>
  );
}
