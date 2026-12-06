import { ArrowLeft, BookOpen, Play } from 'lucide-react';
import { GAME_SPEC, GameState } from '../game/types';
import { SoundEffectType } from '../game/audio';
import { NebulaLogo } from './NebulaLogo';

interface GameIntroScreenProps {
  onNavigate: (next: GameState) => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

/**
 * Honest Phase 1 gameplay introduction / staging screen.
 * Clearly shows where Level 1 and Level 2 gameplay will be implemented in later phases
 * without faking unfinished gameplay.
 */
export function GameIntroScreen({ onNavigate, onPlaySfx }: GameIntroScreenProps) {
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
          Phase {GAME_SPEC.phase} of {GAME_SPEC.totalPhases} · Level 1 Ready
        </p>
        <h2
          id="intro-heading"
          className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-[0.01em] text-[#F2F7FF] text-balance"
        >
          Ready to launch into Drift Basin
        </h2>
        <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#A5B7D4]">
          Guide your spacecraft from the starting pad to the glowing exit beacon while steering
          around hazards and gentle invisible nebula currents. Use{' '}
          <span className="font-mono text-xs text-sky-200">WASD</span> or{' '}
          <span className="font-mono text-xs text-sky-200">Arrow Keys</span> to thrust and{' '}
          <span className="font-mono text-xs text-sky-200">Space</span> to stabilize.
        </p>

        {/* Planned Levels Overview */}
        <div className="mt-7 divide-y divide-sky-200/10 border-t border-sky-200/10">
          {GAME_SPEC.levels.map((level) => (
            <div key={level.number} className="py-4">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#EEF4FF]">
                  0{level.number}. Level {level.number}: {level.title}
                </h3>
                <span
                  className={`text-xs whitespace-nowrap ${
                    level.number === 1 ? 'text-teal-300 font-medium' : 'text-[#7F95B6]'
                  }`}
                >
                  {level.number === 1 ? 'Playable now' : 'Coming next'}
                </span>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#9BB0CE]">
                {level.summary}
              </p>
            </div>
          ))}
        </div>

        {/* Navigation Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              onPlaySfx('click');
              onNavigate('PLAYING');
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-[#041022] shadow-[0_8px_24px_rgba(56,189,248,0.22)] transition-colors duration-150 hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>Start Level 1</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onPlaySfx('click');
              onNavigate('HOW_TO_PLAY');
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-sky-200/16 bg-[#0E1A36]/80 px-5 py-2.5 text-sm font-medium text-[#E2ECFC] transition-colors duration-150 hover:border-sky-300/35 hover:bg-[#15264C] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="h-4 w-4 text-sky-300" aria-hidden="true" />
            <span>How to Play</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onPlaySfx('back');
              onNavigate('MAIN_MENU');
            }}
            onMouseEnter={() => onPlaySfx('hover')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-sky-200/12 bg-transparent px-4 py-2.5 text-sm font-medium text-[#A8BCD8] transition-colors duration-150 hover:border-sky-200/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>
      </section>

      {/* Bottom quiet reference */}
      <footer className="mx-auto flex w-full max-w-5xl items-center justify-between text-xs text-[#7B91B2]">
        <span>{GAME_SPEC.id} · {GAME_SPEC.name}</span>
        <span>Press Esc to return</span>
      </footer>
    </main>
  );
}
