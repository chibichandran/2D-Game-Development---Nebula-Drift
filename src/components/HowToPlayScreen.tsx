import { ArrowLeft } from 'lucide-react';
import { SoundEffectType } from '../game/audio';
import { LEVEL_2 } from '../game/levels';
import { SCORING_RULES } from '../game/types';

interface HowToPlayScreenProps {
  onBack: () => void;
  onPlaySfx: (type: SoundEffectType) => void;
}

const FLIGHT_CONTROLS = [
  { keys: 'W A S D / Arrows', action: 'Steer and apply directional thrust' },
  { keys: 'Space', action: 'Hold to stabilize and brake drift' },
  { keys: 'Esc / P', action: 'Pause or resume active gameplay' },
  { keys: 'R', action: 'Restart or retry the current level' },
] as const;

export function HowToPlayScreen({ onBack, onPlaySfx }: HowToPlayScreenProps) {
  const l2TimeLimit = LEVEL_2.timeLimitSeconds ?? 28;

  return (
    <main className="relative z-10 flex h-full w-full items-center justify-center overflow-y-auto p-3.5 sm:p-6 animate-panel-enter">
      <section
        aria-labelledby="how-to-play-heading"
        className="my-auto w-full max-w-3xl rounded-2xl border border-sky-200/14 bg-[#081024]/88 p-5 sm:p-8 shadow-[0_24px_64px_rgba(2,6,18,0.74)] backdrop-blur-xl"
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
            <p className="mt-1 text-xs sm:text-sm text-[#95A9C8]">
              Guide your spacecraft cleanly through invisible nebula currents to reach the exit
              beacon.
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

        {/* 1. Objective, Nebula Drift Mechanic & Schematic Diagram */}
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
          <ol className="space-y-4 md:col-span-7">
            <li>
              <h3 className="text-sm font-semibold text-[#EEF4FF]">
                01. Objective — Reach the exit beacon
              </h3>
              <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#A3B5D1]">
                Launch from the <span className="font-mono text-[#DCE8FA]">START</span> pad and
                pilot your ship to the glowing teal{' '}
                <span className="font-mono text-teal-200">EXIT</span> beacon without touching any
                hazards or shifting barriers.
              </p>
            </li>

            <li>
              <h3 className="text-sm font-semibold text-[#EEF4FF]">
                02. Nebula Drift — Invisible currents
              </h3>
              <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#A3B5D1]">
                Hidden current zones sweep through each sector and gently push or pull your ship.
                They stay invisible until you enter—watch the glowing aura, ripple chevron,
                slipstream streaks, and the HUD{' '}
                <span className="text-sky-200">Current drift</span> cue to read their direction.
              </p>
            </li>

            <li>
              <h3 className="text-sm font-semibold text-[#EEF4FF]">
                03. Navigate with careful movement
              </h3>
              <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-[#A3B5D1]">
                Use short, steady thrust corrections rather than over-steering. Ride helpful
                tailwinds, counter-steer smoothly against crosswinds, and hold{' '}
                <span className="font-mono text-[#DCE8FA]">Space</span> to dampen drift around tight
                gaps.
              </p>
            </li>
          </ol>

          {/* Existing schematic SVG diagram, synced with in-game teal exit beacon */}
          <figure className="md:col-span-5">
            <div className="overflow-hidden rounded-xl border border-sky-200/10 bg-[#050A18]/85 p-3.5">
              <svg
                viewBox="0 0 280 205"
                className="h-auto w-full"
                role="img"
                aria-label="Diagram showing a spaceship curving gently through an invisible nebula current toward the teal exit beacon"
              >
                <defs>
                  <linearGradient id="htp-field" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.06" />
                    <stop offset="50%" stopColor="#6366F1" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.04" />
                  </linearGradient>
                  <linearGradient
                    id="htp-path"
                    x1="36"
                    y1="158"
                    x2="238"
                    y2="54"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.25" />
                    <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.85" />
                    <stop offset="100%" stopColor="#5EEAD4" stopOpacity="0.95" />
                  </linearGradient>
                </defs>

                {/* Subtle invisible current zone band */}
                <path
                  d="M72 18C124 44 136 112 198 142L166 192C106 160 90 98 38 68Z"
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
                  d="M44 158C92 150 108 112 148 90C182 72 206 62 234 52"
                  stroke="url(#htp-path)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* Teal exit beacon matching gameplay */}
                <circle
                  cx="236"
                  cy="51"
                  r="14"
                  stroke="#2DD4BF"
                  strokeOpacity="0.35"
                  strokeWidth="1.2"
                  fill="none"
                />
                <circle
                  cx="236"
                  cy="51"
                  r="8"
                  stroke="#99F6E4"
                  strokeOpacity="0.82"
                  strokeWidth="1.25"
                  fill="#06202A"
                />
                <circle cx="236" cy="51" r="3" fill="#5EEAD4" />

                {/* Spaceship vector at start */}
                <g transform="translate(46 156) rotate(-24)">
                  <path
                    d="M14 0L-9 -8L-6 0L-9 8Z"
                    fill="#EEF4FF"
                    stroke="#38BDF8"
                    strokeWidth="1"
                    strokeLinejoin="round"
                  />
                </g>

                {/* Labels */}
                <text
                  x="26"
                  y="184"
                  fill="#A8BCD8"
                  fontSize="10"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  Start
                </text>
                <text
                  x="86"
                  y="27"
                  fill="#7DD3FC"
                  fontSize="10"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  Invisible current
                </text>
                <text
                  x="222"
                  y="79"
                  fill="#99F6E4"
                  fontSize="10"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  Exit
                </text>
              </svg>
            </div>
            <figcaption className="mt-2 text-center text-[11px] text-[#7F95B6]">
              Unseen currents gently bend your flight path across open space.
            </figcaption>
          </figure>
        </div>

        {/* 2. Levels Overview */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-sky-200/10 pt-5 sm:grid-cols-2">
          <div className="rounded-xl border border-sky-200/10 bg-[#050B1C]/65 p-3.5">
            <h3 className="text-xs font-semibold tracking-[0.02em] text-[#EEF4FF]">
              Level 1 · Drift Basin{' '}
              <span className="font-normal text-[#8CA1C2]">(Introductory · No timer)</span>
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9BB0CE]">
              Low-hazard sector with static amber-rimmed asteroids and gentle currents. Take your
              time learning thrust, braking, and how unseen drift shifts your path.
            </p>
          </div>

          <div className="rounded-xl border border-sky-200/10 bg-[#050B1C]/65 p-3.5">
            <h3 className="text-xs font-semibold tracking-[0.02em] text-[#EEF4FF]">
              Level 2 · Shifting Corridor{' '}
              <span className="font-normal text-sky-200">({l2TimeLimit}s countdown)</span>
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9BB0CE]">
              Adds moving orbital bulkheads (watch guide rails and pulsing amber warnings before
              they slide), crimson plasma anomalies with dashed danger rings, stronger currents, and
              a {l2TimeLimit}-second time limit.
            </p>
          </div>
        </div>

        {/* 3. Outcomes, Scoring & Retrying */}
        <div className="mt-5 grid grid-cols-1 gap-3.5 border-t border-sky-200/10 pt-5 sm:grid-cols-3 text-xs leading-relaxed">
          <div>
            <h3 className="font-semibold text-teal-200">Reaching the Exit</h3>
            <p className="mt-1 text-[#9BB0CE]">
              Completes the level and freezes the timer. Awards{' '}
              <span className="font-mono text-[#DCE8FA]">+{SCORING_RULES.level1ClearPoints}</span>{' '}
              for Level 1 and{' '}
              <span className="font-mono text-[#DCE8FA]">
                +{SCORING_RULES.level2ClearPoints.toLocaleString()}
              </span>{' '}
              plus{' '}
              <span className="font-mono text-[#DCE8FA]">+{SCORING_RULES.timeBonusPerSecond}/s</span>{' '}
              remaining for Level 2.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-amber-200">Hitting a Hazard</h3>
            <p className="mt-1 text-[#9BB0CE]">
              Contact with an asteroid, shifting bulkhead, or crimson plasma field ends the attempt
              immediately. Choose <span className="text-[#DCE8FA]">Retry</span> to restart that
              level while keeping earlier points.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-rose-200">Time&apos;s Up (Level 2)</h3>
            <p className="mt-1 text-[#9BB0CE]">
              If the {l2TimeLimit}-second countdown reaches zero before docking, the attempt ends.
              Retry resets the ship, bulkheads, and full {l2TimeLimit}-second timer.
            </p>
          </div>
        </div>

        {/* 4. Controls Reference */}
        <div className="mt-5 border-t border-sky-200/10 pt-5">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
            <h3 className="text-sm font-semibold text-[#EEF4FF]">Controls</h3>
            <span className="text-[11px] text-[#8096B8]">
              Pause &amp; Restart buttons are also in the top-right HUD · Esc leaves this screen
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
            {FLIGHT_CONTROLS.map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between gap-4 py-1 text-xs"
              >
                <dt className="font-mono font-medium text-sky-200 whitespace-nowrap">
                  {item.keys}
                </dt>
                <dd className="text-right text-[#A3B5D1]">{item.action}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
