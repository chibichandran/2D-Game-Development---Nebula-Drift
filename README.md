# Nebula Drift

**Nebula Drift** (`G0189`) is a 2D HTML5 Canvas space game where you pilot a spacecraft through invisible nebula currents to reach the exit beacon safely.

## Features

- **Invisible Nebula Currents:** Hidden drift zones gently push or pull your spacecraft. Read their direction through subtle aura, chevron, and slipstream cues around the ship plus the HUD drift indicator.
- **Two Playable Levels:**
  - **Level 1 — Drift Basin:** An untimed introductory sector with low-hazard asteroids and gentle currents.
  - **Level 2 — Shifting Corridor:** Adds moving orbital bulkheads with telegraph warnings, volatile crimson plasma anomalies, stronger currents, and a 30-second countdown timer.
- **Scoring:** Earn `+500` points for clearing Level 1 and `+1,000` points plus `+25` points per whole second remaining for clearing Level 2 (awarded once per run).
- **Pause, Resume & Reliable Restart:** Freeze active flight, hazards, shifting bulkheads, and the Level 2 timer at any time, or cleanly restart the current level.
- **Synthesized Audio & Settings:** Procedural Web Audio ambient music and event sound effects with independent Master, Music, and Sound Effects toggles and volume sliders saved to `localStorage` (with session-memory fallback).
- **Responsive Canvas & Startup Safeguards:** Device-pixel-ratio-aware HTML5 Canvas rendering, legacy Canvas/media-query fallbacks, React error boundary, and a `<noscript>` fallback notice.

## Controls

| Key | Action |
| --- | --- |
| `W A S D` / `Arrow Keys` | Steer and apply directional thrust |
| `Space` | Hold to stabilize and brake drift |
| `Esc` / `P` | Pause or resume active gameplay |
| `R` | Restart or retry the current level |

On-screen **Pause**, **Restart**, and **Menu** buttons are also available in the top-right gameplay HUD.

## Getting Started

### Prerequisites

- Node.js (v18 or newer recommended) and `npm`

### Install and Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port `3000` |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove generated build output (`dist/`) |

## Tech Stack

- **HTML5 Canvas** (2D rendering & custom game loop)
- **Web Audio API** (synthesized ambient music & sound effects)
- **React 19** + **TypeScript**
- **Vite 8** + **Tailwind CSS v4**
- **Lucide React** (interface icons)

## Project Structure

```text
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                 # Top-level screen routing and canvas mount
    ├── main.tsx                # Entry point and React error boundary
    ├── index.css               # Theme tokens and utility styles
    ├── components/             # Main menu, sector briefing, HUD, pause, outcome, settings, and How to Play UI
    └── game/                   # Engine loop, renderer, player physics, invisible currents, level definitions, input, audio, and storage
```
