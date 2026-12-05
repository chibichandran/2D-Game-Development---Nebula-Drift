import { ArrowLeft } from 'lucide-react';
import { SoundEffectType } from '../game/audio';

interface HowToPlayScreenProps {
  onBack: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

const PLANNED_CONTROLS = [
  { keys: 'W A S D  /  Arrows', action: 'Steer and apply directional thrust' },
  { keys: 'Space', action: 'Stabilize ship and dampen drift' },
  { keys: 'R', action: 'Restart the current level' },
  { keys: 'Esc', action: 'Pause or return to main menu' },
] as const;

export function HowToPlayScreen({ onBack, onPlaySfx }: HowToPlayScreenProps) {
  return (
    <main className="relative z-10 flex h-full w-full items-center justify-center p-4 sm:p-8 overflow-y-auto animate-panel-enter">
      <section
        aria-labelledby="how-to-play-heading"
        className="w-full max-w-3xl rounded-2xl border border-sky-200/14 bg-[#081024]/86 p-6 sm:p-9 shadow-[0_24px_64px_rgba(2,6,18,0.72)] backdrop-blur-xl my-auto"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="how-to-play-heading"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-[0.02em] text-[#F2F7FF]"
            >
              How to Play
            </h2>
            <p className="mt-1 text-sm text-[#95A9C8]">
              Learn the fundamentals of piloting through invisible nebula currents.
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

        {/* Core Mechanics + Visual Diagram */}
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-12 md:items-center">
          <ol className="space-y-5 md:col-span-7">
            <li>
              <h3 className="text-[15px] font-semibold text-[#EEF4FF]">
                01. Pilot your spaceship
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#A3B5D1]">
                You command a nimble single-screen exploration vessel crossing dense regions of a
                deep-space nebula.
              </p>
            </li>

            <li>
              <h3 className="text-[15px] font-semibold text-[#EEF4FF]">
                02. Read the invisible currents
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#A3B5D1]">
                Hidden streams of charged gas sweep through the nebula. Though invisible on their
                own, these currents gently push, curve, and accelerate your ship as you pass through
                them.
              </p>
            </li>

            <li>
              <h3 className="text-[15px] font-semibold text-[#EEF4FF]">
                03. Adjust and navigate safely
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#A3B5D1]">
                Anticipate how each current shifts your momentum. Counter-steer smoothly to avoid
                hazards and reach the exit cleanly across two escalating levels.
              </p>
            </li>
          </ol>

          {/* Clean schematic SVG diagram */}
          <figure className="md:col-span-5">
            <div className="overflow-hidden rounded-xl bg-[#050A18]/80 p-4">
              <svg
                viewBox="0 0 280 210"
                className="h-auto w-full"
                role="img"
                aria-label="Diagram showing a spaceship curving gently through an invisible nebula current toward a goal beacon"
              >
                <defs>
                  <linearGradient id="htp-field" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.06" />
                    <stop offset="50%" stopColor="#6366F1" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.04" />
                  </linearGradient>
                  <linearGradient id="htp-path" x1="36" y1="158" x2="238" y2="54" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.25" />
                    <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.95" />
                  </linearGradient>
                </defs>

                {/* Subtle invisible current zone band */}
                <path
                  d="M72 18C124 44 136 112 198 142L166 196C106 164 90 98 38 68Z"
                  fill="url(#htp-field)"
                />

                {/* Dashed current flow arrows */}
                <g stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.25" fill="none">
                  <path d="M90 36C124 62 138 110 176 138" strokeDasharray="4 4" />
                  <path d="M68 56C104 84 118 132 158 162" strokeDasharray="4 4" />
                  <path d="M108 122L116 127L112 118" strokeOpacity="0.7" />
                  <path d="M136 102L144 108L140 98" strokeOpacity="0.7" />
                </g>

                {/* Safe curved ship trajectory */}
                <path
                  d="M44 160C92 152 108 114 148 92C182 74 206 64 234 54"
                  stroke="url(#htp-path)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* Goal beacon */}
                <circle cx="236" cy="53" r="14" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1" fill="none" />
                <circle cx="236" cy="53" r="8" stroke="#BAE6FD" strokeOpacity="0.75" strokeWidth="1.25" fill="#0B1B3A" />
                <circle cx="236" cy="53" r="3" fill="#38BDF8" />

                {/* Spaceship vector at start */}
                <g transform="translate(46 158) rotate(-24)">
                  <path
                    d="M14 0L-9 -8L-6 0L-9 8Z"
                    fill="#EEF4FF"
                    stroke="#38BDF8"
                    strokeWidth="1"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Labels */}
                <text x="26" y="188" fill="#A8BCD8" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
                  Ship
                </text>
                <text x="88" y="28" fill="#7DD3FC" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
                  Current drift
                </text>
                <text x="218" y="82" fill="#A8BCD8" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
                  Exit
                </text>
              </svg>
            </div>
            <figcaption className="mt-2.5 text-center text-xs text-[#7F95B6]">
              Currents gently bend your flight path across open space.
            </figcaption>
          </figure>
        </div>

        {/* Planned Controls Reference */}
        <div className="mt-8 border-t border-sky-200/10 pt-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
            <h3 className="text-sm font-semibold text-[#EEF4FF]">
              Planned Controls
            </h3>
            <span className="text-xs text-[#8096B8]">
              Flight input activates in Phase 2 · Esc works now
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {PLANNED_CONTROLS.map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between gap-4 py-1 text-sm"
              >
                <dt className="font-mono text-xs font-medium text-sky-200 whitespace-nowrap">
                  {item.keys}
                </dt>
                <dd className="text-right text-xs text-[#A3B5D1]">{item.action}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
