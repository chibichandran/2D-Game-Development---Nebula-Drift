# Nebula Drift — Final Testing Checklist

Use this checklist to manually verify **Nebula Drift** (`G0189`) in a web browser before releasing or sharing changes.

- **Status key:** `[ ]` Not yet tested · `[x]` Verified manually
- Every item below is intentionally marked **`[ ]` (not yet tested)** until verified in your target browser(s).

---

## Automated Pre-Flight Commands

Run from the project root (`Node.js 20.19+` or `22.12+` required):

- [ ] `npm run lint` — completes with zero TypeScript errors (`tsc --noEmit`).
- [ ] `npm run build` — builds `dist/` cleanly and copies `src/assets/` into `dist/src/assets/`.
- [ ] `npm run dev` — starts the local server on `http://localhost:3000` and loads without blank screen or console errors.
- [ ] `npm run preview` — serves the built production bundle cleanly (backdrop image and styles load properly).

---

## 1. Game Launch & Start Screen

- [ ] Opening `http://localhost:3000` displays the animated nebula backdrop, geometric emblem, **NEBULA DRIFT** title, and subtitle.
- [ ] Primary **Play**, **How to Play**, and **Settings** buttons are clearly visible, clickable, and keyboard-focusable (`Tab` + `Enter` / `Space`).
- [ ] Quick-start instructions below the menu buttons are readable and do not overlap the buttons.
- [ ] No development progress label (such as `"Phase X of 20"`) appears on the start screen or sector-select screen.
- [ ] Clicking **Play** opens the **Select Sector** screen showing **Level 1: Drift Basin** and **Level 2: Shifting Corridor**.
- [ ] Opening **How to Play** from the Main Menu and pressing **Back** or `Esc` returns to the Main Menu.
- [ ] Opening **How to Play** from **Select Sector** and pressing **Back** or `Esc` returns to **Select Sector**.
- [ ] With JavaScript disabled in browser settings, the `<noscript>` fallback notice appears instead of a blank page.

---

## 2. Player Movement & Invisible Nebula Currents

- [ ] `W A S D` and `Arrow Keys` smoothly steer and apply directional thrust with visible engine plume and exhaust particles.
- [ ] Holding `Space` applies stronger braking/damping and displays the dashed cyan stabilizer ring around the spacecraft.
- [ ] Releasing all keys lets the ship glide smoothly to a stop in calm space with no stuck thrust.
- [ ] Reaching the arena edges applies a soft cushion bounce without leaving the playable area.
- [ ] Nebula current zones remain **invisible** (no painted zone boxes) until the ship enters them.
- [ ] Entering a current visibly shifts the ship's flight path and triggers subtle aura, directional chevron(s), slipstream streaks, and the HUD **Current drift** indicator (returning to **Calm space** when exiting).
- [ ] Pressing browser/OS modifier shortcuts (`Ctrl+R`, `Cmd+R`, `Ctrl+P`, `Alt+ArrowLeft`, `Cmd+D`) does not trigger unintended restarts, pauses, or stuck movement keys.
- [ ] Switching browser tabs or clicking outside the browser window releases any held movement keys cleanly.
- [ ] Outside active gameplay (Main Menu, How to Play, Settings, Select Sector, Pause, Win/Lose overlays), `Arrow` keys and `Space` scroll normally instead of being blocked.

---

## 3. Level 1 & Level 2 Progression

- [ ] **Level 1 — Drift Basin:** Starts untimed (no countdown timer in the HUD) with low-hazard asteroids and gentle currents.
- [ ] Reaching the glowing teal **EXIT** beacon in Level 1 stops flight and opens the completion overlay with **Continue to Level 2**.
- [ ] Clicking **Continue to Level 2** launches **Level 2 — Shifting Corridor**, carries the Level 1 score forward, and starts the 30-second timer only once Level 2 begins.
- [ ] **Level 2 — Shifting Corridor:** Displays moving orbital bulkheads along subtle guide rails with pulsing amber telegraph warnings before sliding, crimson plasma anomalies with dashed danger rings, stronger currents, and the 30-second countdown.
- [ ] Launching **Play Level 2** directly from **Select Sector** works cleanly with a fresh score of `0`.

---

## 4. Score & Timer Behavior

- [ ] Completing Level 1 awards **`+500`** points (shown in the outcome breakdown and HUD).
- [ ] Completing Level 2 awards **`+1,000`** base points plus **`+25` per whole remaining second** (e.g., `12.4s` remaining → `12 × 25 = +300`).
- [ ] Replaying an already-cleared level in the same run displays **Already awarded** and does not add duplicate points.
- [ ] Level 2 countdown displays `0:30` down to `0:10` (whole seconds), switches to tenths (`9.9s` down to `0.0s`) below 10 seconds, and shows amber (`<= 10s`) and rose (`<= 5s`) warning styling plus the bottom progress bar.
- [ ] Selecting **Play Again** or exiting to **Main Menu** resets the run score to `0` and clears prior level-completion awards.

---

## 5. Pause & Resume

- [ ] Pressing `Esc`, `P`, or clicking the top-right HUD **Pause** button during active gameplay opens the **Paused** overlay.
- [ ] While paused, ship movement, hazards, shifting bulkheads, nebula drift, and the Level 2 countdown remain completely frozen.
- [ ] Clicking **Resume** or pressing `Esc` / `P` closes the overlay and resumes from the exact same ship position, bulkhead position, score, and remaining Level 2 time (with no sudden timer jump).
- [ ] Clicking **Main Menu** from the Pause overlay returns to the start screen, resets to Level 1 with score `0`, and restores normal ambient music volume.

---

## 6. Win & Lose States

- [ ] **Level 1 win:** Shows **Level 1 Complete** with **Continue to Level 2**, **Replay Level 1**, and **Main Menu**.
- [ ] **Full two-level win** (Level 1 → Level 2): Shows **All Levels Cleared** and **Nebula Drift Complete** with final score breakdown, remaining countdown readout, **Play Again**, **Replay Level 2**, and **Main Menu**.
- [ ] **Direct Level 2 win** (launched from Select Sector): Shows **Final Sector Cleared** and **Level 2 Complete** without claiming Level 1 was cleared.
- [ ] **Asteroid collision:** Immediately halts the ship with an impact halo and shows **Hull Collision**.
- [ ] **Crimson plasma contact (Level 2):** Immediately halts the ship with a rose plasma halo and shows **Plasma Anomaly Contact**.
- [ ] **Shifting bulkhead collision (Level 2):** Immediately halts the ship and shows **Bulkhead Collision**.
- [ ] **Level 2 timeout:** When countdown hits `0`, halts gameplay, shows **Time's Up** and **Countdown remaining: 0.0s**, and preserves any Level 1 score.
- [ ] Pressing `P` on a win or lose overlay is ignored; pressing `Esc` returns to the Main Menu.

---

## 7. Restart & Retry

- [ ] Pressing `R` or clicking **Restart** (in HUD), **Retry Level X** (on lose screen), or **Replay Level X** (on win screen) returns the ship to that level's starting pad with zero velocity and clears any outcome halo.
- [ ] Retrying Level 2 resets shifting bulkheads to their initial positions and restores the full **30-second** countdown.
- [ ] Retrying clears any old win/lose overlay and immediately resumes active flight while preserving earlier run score.
- [ ] Rapidly double-clicking **Retry** or tapping `R` twice does not break state or spawn duplicate loops.

---

## 8. Audio & Settings

- [ ] First click or keypress unlocks Web Audio without blocking gameplay (if browser supports Web Audio).
- [ ] **Master Sound**, **Music**, and **Sound Effects** toggles enable and disable the corresponding audio immediately.
- [ ] Volume sliders smoothly adjust loudness; dragging **Master Sound** to `0%` shows **Volume at 0% — audio muted**, marks both Music and Sound Effects as **Muted by Master volume (0%)**, and disables **Test Sound**.
- [ ] Toggling **Master Sound** off marks both channels as **Muted by Master Sound** and silences all audio.
- [ ] **Test Sound** plays a preview chime when sound effects are audible and displays inline confirmation text.
- [ ] **Reset** restores default audio settings (`Master 75%`, `Music 45%`, `SFX 65%`, all enabled).
- [ ] Distinct audio cues play for hazard collision, timeout, level completion, full game victory, pause, resume, restart, and entering currents.
- [ ] Ambient music softens gently while paused and returns to normal level on resume or exit to Main Menu.
- [ ] Quickly retrying after a crash or timeout stops the lingering failure sound before playing the reset cue.
- [ ] Audio settings persist across screen transitions and browser page reloads (`localStorage`), or display the session-memory notice if storage is blocked.

---

## 9. Layout & Browser Window Sizes

Check the start screen, **How to Play**, **Settings**, **Select Sector**, active **Level 2 HUD** (including low-time state `<= 10s`), **Paused**, and **Win/Lose** overlays at:

- [ ] Narrow mobile (`360×640` / `390×700`) — Level 2 HUD `Score`, timer, `Pause`, `Restart`, and `Menu` icons all remain visible without horizontal clipping.
- [ ] Compact window (`640×480`) — HUD elements stay readable and modal overlays scroll cleanly without clipping top headers or bottom buttons.
- [ ] Tablet (`768×640`) — Level 2 HUD with `Low time` and button labels fits without clipping `Menu`.
- [ ] Short landscape (`844×390`) — scrollable overlays remain reachable and canvas arena remains playable.
- [ ] Laptop / standard desktop (`1024×768` and `1280×720`) — full HUD displays cleanly outside the playable arena bounds.
- [ ] Widescreen desktop (`1920×1080`) — canvas fills viewport sharply (DPR-scaled) and ship stays inside arena bounds when resizing between sizes.

---

## Target Browsers (Optional Manual Pass)

- [ ] Chrome (desktop)
- [ ] Firefox (desktop)
- [ ] Safari (desktop / iOS)
- [ ] Edge (desktop)
- [ ] Mobile browser touch / dynamic viewport height (`dvh`) check
