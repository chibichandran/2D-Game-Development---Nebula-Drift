interface NebulaLogoProps {
  compact?: boolean;
  hideWordmarkOnMobile?: boolean;
}

/**
 * Custom geometric emblem and wordmark treatment for Nebula Drift.
 */
export function NebulaLogo({ compact = false, hideWordmarkOnMobile = false }: NebulaLogoProps) {
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2.5 select-none">
        <svg
          width="26"
          height="26"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <circle
            cx="32"
            cy="32"
            r="26"
            stroke="rgba(186, 230, 253, 0.28)"
            strokeWidth="1.75"
          />
          <path
            d="M10 38C20 26 32 38 54 20"
            stroke="#38BDF8"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          <path
            d="M14 46C26 36 38 44 52 30"
            stroke="#818CF8"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          <path
            d="M42 22L24 27.5L29.5 32.5L28 40L42 22Z"
            fill="#EEF4FF"
          />
        </svg>
        <span
          className={`font-display text-base sm:text-lg font-semibold tracking-[0.14em] text-[#EEF4FF] whitespace-nowrap ${
            hideWordmarkOnMobile ? 'hidden md:inline' : ''
          }`}
        >
          NEBULA DRIFT
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center md:items-start gap-5 select-none">
      {/* Emblem */}
      <div className="relative flex items-center justify-center">
        <svg
          width="68"
          height="68"
          viewBox="0 0 80 80"
          fill="none"
          aria-hidden="true"
          className="drop-shadow-[0_0_24px_rgba(56,189,248,0.22)]"
        >
          <defs>
            <linearGradient id="nd-ring" x1="12" y1="12" x2="68" y2="68" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#818CF8" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient id="nd-stream-a" x1="8" y1="52" x2="72" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="45%" stopColor="#38BDF8" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="nd-stream-b" x1="14" y1="62" x2="68" y2="36" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818CF8" stopOpacity="0" />
              <stop offset="55%" stopColor="#A78BFA" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Outer compass orbit */}
          <circle cx="40" cy="40" r="34" stroke="url(#nd-ring)" strokeWidth="1.25" />
          <circle
            cx="40"
            cy="40"
            r="26"
            stroke="rgba(186, 230, 253, 0.14)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />

          {/* Flowing invisible current arcs */}
          <path
            d="M8 49C22 33 38 48 68 23"
            stroke="url(#nd-stream-a)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M14 58C29 45 45 55 68 36"
            stroke="url(#nd-stream-b)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Sleek delta vessel */}
          <path
            d="M53 26L28 33.5L36.2 40L34.5 50.5L53 26Z"
            fill="#EEF4FF"
            stroke="#38BDF8"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <path
            d="M53 26L36.2 40L39.8 42.2L53 26Z"
            fill="#38BDF8"
            fillOpacity="0.75"
          />
        </svg>
      </div>

      {/* Title Wordmark */}
      <div className="space-y-2.5 text-center md:text-left">
        <h1 className="font-display text-[clamp(2.6rem,6vw,4.6rem)] font-semibold leading-[0.98] tracking-[0.12em] text-[#F2F7FF] text-balance">
          NEBULA{' '}
          <span className="font-normal text-sky-300/95">DRIFT</span>
        </h1>
        <p className="text-[15px] sm:text-base font-normal tracking-[0.02em] text-[#A8BAD6] max-w-md mx-auto md:mx-0">
          Navigate unseen currents through deep space
        </p>
      </div>
    </div>
  );
}
