import { ArrowLeft, BookOpen, Play } from 'lucide-react';
import { GAME_SPEC, GameState } from '../game/types';
import { SoundEffectType } from '../game/audio';
import { NebulaLogo } from './NebulaLogo';

interface GameIntroScreenProps {
  onNavigate: (next: GameState) => void;
  onStartLevel: (levelNumber: 1 | 2) => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

/**
 * Sector briefing & launch screen allowing entry into Level 1 or Level 2.
 */
export function GameIntroScreen({
  onNavigate,
  onStartLevel,
  onPlaySfx,
}: GameIntroScreenProps) {
  return (
    <main className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-8 sm:px-12 sm:py-10 overflow-y-auto animate-panel-enter">
      {/* Compact top navigation bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <NebulaLogo compact />
        <button
          type="button"
          onClick={() => {
            onPlaySfx('back');
            onNavigate('MAIN_MENU');
          }}
          onMouseEnter={() => onPlaySfx('hover')}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-sky-200/15 bg-[#0A132B]/78 px-4 py-2 text-sm font-medium text-[#E2ECFC] backdrop-blur-md transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#132245] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Main Menu</span>
        </button>
      </header>

      {/* Center Briefing Panel */}
      <section
        aria-labelledby="intro-heading"
        className="mx-auto my-8 w-full max-w-2xl rounded-2xl border border-sky-200/14 bg-[#081024]/84 p-6 sm:p-9 shadow-[0_24px_64px_rgba(2,6,18,0.7)] backdrop-blur-xl"
      >
        <p className="text-xs font-medium tracking-[0.04em] text-sky-300/90">
          Phase {GAME_SPEC.phase} of {GAME_SPEC.totalPhases} · Select Sector
        </p>
        <h2
          id="intro-heading"
          className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-[0.01em] text-[#F2F7FF] text-balance"
        >
          Choose a level to launch
        </h2>
        <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#A5B7D4]">
          Guide your spacecraft from <span className="font-mono text-xs text-sky-200">START</span>{' '}
          to the glowing <span className="font-mono text-xs text-teal-200">EXIT</span> beacon using{' '}
          <span className="font-mono text-xs text-sky-200">WASD</span> or{' '}
          <span className="font-mono text-xs text-sky-200">Arrow Keys</span>. Hold{' '}
          <span className="font-mono text-xs text-sky-200">Space</span> to stabilize drift.
        </p>

        {/* Playable Levels Overview */}
        <div className="mt-7 divide-y divide-sky-200/10 border-t border-sky-200/10">
          {GAME_SPEC.levels.map((level) => {
            const levelNum = level.number as 1 | 2;
            const isPrimary = levelNum === 1;
            return (
              <div
                key={level.number}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
              >
                <div>
                  <h3 className="text-sm font-semibold text-[#EEF4FF]">
                    0{level.number}. Level {level.number}: {level.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#9BB0CE]">
                    {level.summary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onPlaySfx('click');
                    onStartLevel(levelNum);
                  }}
                  onMouseEnter={() => onPlaySfx('hover')}
                  className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap ${
                    isPrimary
                      ? 'bg-sky-400 text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] hover:bg-sky-300'
                      : 'border border-sky-300/35 bg-[#0F1E40]/90 text-[#E6F1FF] hover:border-sky-300/60 hover:bg-[#172B59] hover:text-white'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>{isPrimary ? 'Start Level 1' : 'Play Level 2'}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Secondary Navigation Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-sky-200/10 pt-5">
          <button
            type="button"
            onClick={() => {
              onPlaySfx('click');
              onNavigate('HOW_TO_PLAY');
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-200/16 bg-[#0E1A36]/80 px-4 py-2 text-xs font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#15264C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>How to Play</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onPlaySfx('back');
              onNavigate('MAIN_MENU');
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-200/12 bg-transparent px-4 py-2 text-xs font-medium text-[#A8BCD8] transition-colors duration-150 hover:border-sky-200/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>
      </section>

      {/* Bottom quiet reference */}
      <footer className="mx-auto flex w-full max-w-5xl items-center justify-between text-xs text-[#7B91B2]">
        <span>
          {GAME_SPEC.id} · {GAME_SPEC.name}
        </span>
        <span>Press Esc to return</span>
      </footer>
    </main>
  );
}
