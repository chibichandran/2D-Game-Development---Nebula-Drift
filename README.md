# Nebula Drift

**Nebula Drift** (`G0189`) is a 2D HTML5 Canvas space game (**Genre:** Space · **Difficulty:** Easy) where you pilot a spacecraft through invisible nebula currents to reach the exit beacon safely.

## Objective

Launch from the `START` pad and guide your spacecraft to the glowing teal `EXIT` beacon without colliding with hazards or shifting barriers. Hidden nebula current zones gently push or pull your ship—use subtle thrust adjustments and braking to navigate them.

Contact with an asteroid, shifting bulkhead, or crimson plasma anomaly (or letting Level 2's countdown reach zero) ends the current attempt immediately. You can retry the current level at any time while keeping points already earned earlier in the run.

## Features

- **Invisible Nebula Currents:** Hidden elliptical drift zones remain unseen until you enter them. Read current direction through the ship's aura, directional chevron(s), slipstream streaks, and the HUD `Current drift` / `Calm space` indicator.
- **Two Playable Levels** (select either sector from **Play**, or clear Level 1 to continue into Level 2):
  - **Level 1 — Drift Basin:** An untimed introductory sector with low-hazard asteroids and gentle currents.
  - **Level 2 — Shifting Corridor:** Adds moving orbital bulkheads (with guide rails and pulsing amber telegraph warnings), crimson plasma anomalies, stronger currents, and a **30-second** countdown timer.
- **Scoring:** Earn `+500` points for clearing Level 1 and `+1,000` points plus `+25` points per whole remaining second for clearing Level 2 (awarded once per run; starting **Play Again** or returning to **Main Menu** resets the run score to `0`).
- **Pause, Resume & Restart:** Freeze flight physics, hazards, shifting bulkheads, and the Level 2 countdown without losing progress, or cleanly restart the active level from its initial state.
- **In-Game How to Play & Synthesized Audio Settings:** Built-in instructions screen and procedural Web Audio ambient music and sound effects with independent **Master Sound**, **Music**, and **Sound Effects** toggles, volume sliders, a **Test Sound** button, and **Reset** to defaults. Preferences save automatically to `localStorage` (with an in-memory session fallback if storage is unavailable).
- **Responsive Canvas & Browser Safeguards:** Device-pixel-ratio-aware 2D Canvas rendering, rounded-rectangle (`arcTo`) and legacy `matchMedia` fallbacks, a React error boundary, and a `<noscript>` fallback notice.

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / `Arrow Keys` | Steer and apply directional thrust (active gameplay) |
| `Space` | Hold to stabilize and brake drift (active gameplay) |
| `Esc` / `P` | Pause or resume active gameplay |
| `Esc` | Return from Settings, Sector Select, or win/lose overlays to the Main Menu (and from How to Play back to the screen that opened it) |
| `R` | Restart during gameplay, replay on a completion screen, or retry on a failure screen |

On-screen **Pause**, **Restart**, and **Menu** buttons are also available in the top-right gameplay HUD. Browser/OS shortcuts using `Ctrl`, `Cmd`, or `Alt` are ignored during gameplay, and arrow/space keys are only captured while actively flying so menus, instructions, and overlays scroll normally.

## Getting Started

### Requirements

- **Node.js** `20.19+` or `22.12+` (required by Vite 8) and **npm**
- A modern desktop or mobile web browser with **JavaScript** and **HTML5 Canvas** enabled (Web Audio API is optional; audio degrades silently if unavailable or blocked before first interaction)
- No backend server or API key is required to play (the game runs completely client-side; Google Fonts are loaded in `index.html` with system font fallbacks if offline)

### Install and Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port `3000` (`--host=0.0.0.0`) |
| `npm run build` | Build the production bundle into `dist/` (and copy `src/assets/` into `dist/src/assets/`) |
| `npm run preview` | Preview the built production bundle locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove generated build output (`dist/` and `server.js`, if present) |

## Tech Stack

- **HTML5 Canvas** (2D rendering & custom `requestAnimationFrame` loop)
- **Web Audio API** (synthesized ambient music & event sound effects)
- **React 19** + **TypeScript**
- **Vite 8** + **Tailwind CSS v4**
- **Lucide React** (interface icons)

## Project Structure

```text
├── index.html                  # HTML entry point, fonts, meta tags, and <noscript> notice
├── package.json                # Dependencies and npm scripts
├── TESTING.md                  # Manual end-to-end testing checklist
├── tsconfig.json               # TypeScript configuration
├── vite.config.ts              # Vite config with asset-copy plugin for production builds
└── src/
    ├── App.tsx                 # Top-level screen routing and canvas mount
    ├── main.tsx                # React entry point and startup error boundary
    ├── index.css               # Theme tokens, slider styling, and panel animations
    ├── assets/                 # Static image asset(s) copied into dist/ on build
    ├── components/             # Main menu, sector briefing, HUD, pause, outcome, settings, logo, and How to Play UI
    └── game/                   # Engine loop, renderer, player physics, invisible currents, level definitions, input, audio, storage, and types
```
