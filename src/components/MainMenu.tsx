import { BookOpen, Play, Settings } from 'lucide-react';
import { GAME_SPEC, GameState } from '../game/types';
import { SoundEffectType } from '../game/audio';
import { NebulaLogo } from './NebulaLogo';

interface MainMenuProps {
  onNavigate: (next: GameState) => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

export function MainMenu({ onNavigate, onPlaySfx }: MainMenuProps) {
  const handleSelect = (next: GameState) => {
    onPlaySfx('click');
    onNavigate(next);
  };

  return (
    <main className="relative z-10 flex h-full w-full flex-col justify-between px-6 py-8 sm:px-12 sm:py-10 md:px-16 lg:px-24 animate-panel-enter overflow-y-auto">
      {/* Top quiet specification bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between text-xs tracking-[0.04em] text-[#8EA3C4]">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[#BFD0EA]">{GAME_SPEC.id}</span>
          <span aria-hidden="true">·</span>
          <span>{GAME_SPEC.genre}</span>
          <span aria-hidden="true">·</span>
          <span>{GAME_SPEC.difficulty}</span>
        </div>
      </header>

      {/* Primary Hero / Menu Stack */}
      <section className="mx-auto my-auto flex w-full max-w-6xl flex-col items-center md:items-start py-10">
        <NebulaLogo />

        {/* Action Navigation */}
        <nav
          aria-label="Main Menu"
          className="mt-10 flex w-full max-w-[290px] flex-col gap-3"
        >
          <button
            type="button"
            onClick={() => handleSelect('GAME_INTRO')}
            onMouseEnter={() => onPlaySfx('hover')}
            className="group inline-flex min-h-[52px] w-full items-center justify-between rounded-xl bg-sky-400 px-6 py-3.5 text-[15px] font-semibold tracking-[0.04em] text-[#041022] shadow-[0_10px_30px_rgba(56,189,248,0.22)] transition-all duration-150 ease-out hover:bg-sky-300 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(56,189,248,0.3)] active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <span>Play</span>
            <Play
              className="h-4 w-4 fill-current transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => handleSelect('HOW_TO_PLAY')}
            onMouseEnter={() => onPlaySfx('hover')}
            className="group inline-flex min-h-[48px] w-full items-center justify-between rounded-xl border border-sky-200/14 bg-[#0B152E]/72 px-6 py-3 text-[15px] font-medium tracking-[0.02em] text-[#E6EFFC] backdrop-blur-md transition-all duration-150 ease-out hover:border-sky-300/35 hover:bg-[#112042]/82 hover:text-white hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <span>How to Play</span>
            <BookOpen
              className="h-4 w-4 text-[#93ABC9] transition-colors duration-150 group-hover:text-sky-300"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => handleSelect('SETTINGS')}
            onMouseEnter={() => onPlaySfx('hover')}
            className="group inline-flex min-h-[48px] w-full items-center justify-between rounded-xl border border-sky-200/14 bg-[#0B152E]/72 px-6 py-3 text-[15px] font-medium tracking-[0.02em] text-[#E6EFFC] backdrop-blur-md transition-all duration-150 ease-out hover:border-sky-300/35 hover:bg-[#112042]/82 hover:text-white hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 cursor-pointer whitespace-nowrap"
          >
            <span>Settings</span>
            <Settings
              className="h-4 w-4 text-[#93ABC9] transition-transform duration-200 group-hover:rotate-45 group-hover:text-sky-300"
              aria-hidden="true"
            />
          </button>
        </nav>

        <div className="mt-6 max-w-md space-y-1.5 text-center md:text-left text-xs leading-relaxed text-[#94A9C9]">
          <p>
            Select <span className="font-medium text-[#DCE8FA]">Play</span> to choose a level.
            Reach the teal <span className="text-teal-200">exit beacon</span> while avoiding
            hazards—invisible currents push your ship off course.
          </p>
          <p className="text-[#8399BA]">
            <span className="font-mono text-[#BFD0EA]">WASD / Arrows</span> move ·{' '}
            <span className="font-mono text-[#BFD0EA]">Space</span> stabilize ·{' '}
            <span className="font-mono text-[#BFD0EA]">Esc / P</span> pause
          </p>
        </div>
      </section>

      {/* Quiet footer caption */}
      <footer className="mx-auto flex w-full max-w-6xl items-center justify-center md:justify-between text-xs text-[#7B91B2]">
        <span>Two playable sectors</span>
        <span className="hidden md:inline">Drift Basin · Shifting Corridor</span>
      </footer>
    </main>
  );
}
