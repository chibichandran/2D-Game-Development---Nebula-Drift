import { GAME_SPEC, GameState, InputSnapshot, PlayBounds, ViewportSize } from './types';
import { ResolvedLevelGeometry, ResolvedShiftingBarrier } from './levels';
import { PlayerShip } from './player';

interface Star {
  /** Normalized 0..1 coordinates so resizing redistributes cleanly without clustering */
  nx: number;
  ny: number;
  radius: number;
  depth: number; // 0.15 (far) to 1.0 (near)
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
}

interface NebulaCloud {
  nx: number;
  ny: number;
  radiusRatio: number;
  vx: number;
  vy: number;
  colorInner: string;
  colorOuter: string;
  alpha: number;
}

interface CurrentMote {
  x: number;
  y: number;
  speed: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: 'cyan' | 'indigo' | 'ice';
  history: Array<{ x: number; y: number }>;
}

const STAR_COLORS = ['#EEF4FF', '#CFE8FF', '#BAE6FD', '#DDD6FE', '#F8FAFC'];

/**
 * Cross-browser rounded-rectangle path helper.
 * Uses native CanvasRenderingContext2D.roundRect when supported and falls back to arcTo
 * for older Safari, Firefox, and embedded WebViews.
 */
function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, width * 0.5, height * 0.5));
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

/**
 * HTML5 2D Canvas renderer for Nebula Drift.
 * Handles the deep-space backdrop, parallax starfields, atmospheric nebula clouds,
 * subtle invisible-current flow wisps, and the standby ship preview.
 */
export class NebulaRenderer {
  private stars: Star[] = [];
  private clouds: NebulaCloud[] = [];
  private motes: CurrentMote[] = [];
  private backdropImage: HTMLImageElement | null = null;
  private backdropReady = false;

  private elapsed = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;
  private reducedMotion = false;
  private motionQuery: MediaQueryList | null = null;
  private transitionAlpha = 0;

  private width = 1280;
  private height = 720;

  constructor() {
    this.initMotionPreference();
    this.loadBackdrop();
    this.seedScene();
  }

  public resize(viewport: ViewportSize): void {
    const prevW = this.width || viewport.width;
    const prevH = this.height || viewport.height;
    this.width = Math.max(1, viewport.width);
    this.height = Math.max(1, viewport.height);

    // Scale active current motes proportionally on resize
    const scaleX = this.width / prevW;
    const scaleY = this.height / prevH;
    for (const mote of this.motes) {
      mote.x *= scaleX;
      mote.y *= scaleY;
      for (const pt of mote.history) {
        pt.x *= scaleX;
        pt.y *= scaleY;
      }
    }

    this.adjustStarCount();
  }

  /**
   * Triggers a brief, restrained dark fade-in veil on level start, progression, or retry.
   * Respects prefers-reduced-motion by remaining a no-op when reduced motion is enabled.
   */
  public triggerTransition(strength = 0.42): void {
    if (this.reducedMotion) return;
    this.transitionAlpha = Math.max(this.transitionAlpha, Math.min(0.65, strength));
  }

  public update(dt: number, input: InputSnapshot): void {
    const motionScale = this.reducedMotion ? 0.12 : 1;
    this.elapsed += dt * motionScale;

    if (this.transitionAlpha > 0) {
      this.transitionAlpha = Math.max(0, this.transitionAlpha - dt * 1.9);
    }

    const targetX = input.pointerActive ? input.pointerX : Math.sin(this.elapsed * 0.14) * 0.18;
    const targetY = input.pointerActive ? input.pointerY : Math.cos(this.elapsed * 0.11) * 0.12;
    const lerpRate = 1 - Math.exp(-dt * 2.5);
    this.smoothPointerX += (targetX - this.smoothPointerX) * lerpRate;
    this.smoothPointerY += (targetY - this.smoothPointerY) * lerpRate;

    // Drift nebula clouds softly
    for (const cloud of this.clouds) {
      cloud.nx += cloud.vx * dt * motionScale;
      cloud.ny += cloud.vy * dt * motionScale;
      if (cloud.nx < -0.25) cloud.nx = 1.25;
      if (cloud.nx > 1.25) cloud.nx = -0.25;
      if (cloud.ny < -0.25) cloud.ny = 1.25;
      if (cloud.ny > 1.25) cloud.ny = -0.25;
    }

    // Advance subtle invisible-current dust motes along a smooth curl-like flow field
    const w = this.width;
    const h = this.height;
    for (const mote of this.motes) {
      mote.life += dt * motionScale;
      if (
        mote.life >= mote.maxLife ||
        mote.x < -80 ||
        mote.x > w + 80 ||
        mote.y < -80 ||
        mote.y > h + 80
      ) {
        this.respawnMote(mote, false);
        continue;
      }

      const flow = this.sampleCurrentField(mote.x, mote.y, this.elapsed);
      mote.x += flow.vx * mote.speed * dt * motionScale;
      mote.y += flow.vy * mote.speed * dt * motionScale;

      mote.history.push({ x: mote.x, y: mote.y });
      if (mote.history.length > 14) {
        mote.history.shift();
      }
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    playBounds?: PlayBounds,
    player?: PlayerShip,
    levelGeometry?: ResolvedLevelGeometry,
    levelTime?: number
  ): void {
    const w = this.width;
    const h = this.height;
    const isLevelView =
      state === 'PLAYING' ||
      state === 'PAUSED' ||
      state === 'LEVEL_COMPLETE' ||
      state === 'GAME_OVER';

    // 1. Deep space void base
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, w, h);

    // 2. Blended high-res nebula backdrop image (with procedural fallback always active)
    this.drawBackdrop(ctx, w, h);

    // 3. Soft procedural nebula clouds for continuous depth and motion
    this.drawNebulaClouds(ctx, w, h);

    // 4. Multi-layer parallax twinkling stars
    this.drawStars(ctx, w, h);

    // 5. Subtle animated streamlines hinting at invisible nebula currents
    this.drawCurrentStreamlines(ctx, w, h, state);
    this.drawCurrentMotes(ctx, state);

    // 6. Subtle standby navigation grid in GAME_INTRO staging mode
    if (state === 'GAME_INTRO') {
      this.drawStagingGrid(ctx, w, h);
    }

    // 7. Sleek drifting ship silhouette preview on menu & intro only
    if (state === 'MAIN_MENU' || state === 'GAME_INTRO') {
      this.drawPreviewShip(ctx, w, h, state);
    }

    // 8. Measured vignette scrim for crisp foreground legibility
    this.drawVignetteScrim(ctx, w, h, state);

    // 9. Active gameplay arena boundary, level layout & playable ship
    if (isLevelView && playBounds && player) {
      const isShiftingSector = Boolean(levelGeometry && levelGeometry.barriers.length > 0);
      this.drawPlayArenaFrame(ctx, playBounds, player.getBoundaryPulse(), isShiftingSector);
      if (levelGeometry) {
        this.drawLevelElements(ctx, levelGeometry, state, levelTime);
      }
      player.render(ctx);

      // Soft scrim behind pause / completion / failure modals so text stays WCAG AA crisp
      if (state === 'PAUSED' || state === 'LEVEL_COMPLETE' || state === 'GAME_OVER') {
        ctx.fillStyle = 'rgba(4, 7, 18, 0.5)';
        ctx.fillRect(0, 0, w, h);
      }
    }

    // 10. Subtle non-flashing dark veil that fades out smoothly on level entry / retry
    if (this.transitionAlpha > 0.005) {
      ctx.fillStyle = `rgba(4, 7, 18, ${this.transitionAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  public destroy(): void {
    if (this.motionQuery && this.handleMotionChange) {
      if (typeof this.motionQuery.removeEventListener === 'function') {
        this.motionQuery.removeEventListener('change', this.handleMotionChange);
      } else if (typeof this.motionQuery.removeListener === 'function') {
        this.motionQuery.removeListener(this.handleMotionChange);
      }
    }
    this.backdropImage = null;
    this.stars = [];
    this.clouds = [];
    this.motes = [];
  }

  private initMotionPreference(): void {
    try {
      if (typeof window.matchMedia !== 'function') {
        this.reducedMotion = false;
        return;
      }
      this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = this.motionQuery.matches;
      if (typeof this.motionQuery.addEventListener === 'function') {
        this.motionQuery.addEventListener('change', this.handleMotionChange);
      } else if (typeof this.motionQuery.addListener === 'function') {
        this.motionQuery.addListener(this.handleMotionChange);
      }
    } catch {
      this.reducedMotion = false;
    }
  }

  private handleMotionChange = (event: MediaQueryListEvent): void => {
    this.reducedMotion = event.matches;
  };

  private loadBackdrop(): void {
    try {
      const img = new Image();
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        this.backdropImage = img;
        this.backdropReady = true;
      };
      img.onerror = () => {
        this.backdropReady = false;
      };
      img.src = GAME_SPEC.backdropAssetPath;
    } catch {
      this.backdropReady = false;
    }
  }

  private seedScene(): void {
    this.clouds = [
      {
        nx: 0.22,
        ny: 0.34,
        radiusRatio: 0.52,
        vx: 0.0028,
        vy: -0.0011,
        colorInner: 'rgba(30, 58, 138, 0.32)',
        colorOuter: 'rgba(13, 27, 62, 0)',
        alpha: 0.9,
      },
      {
        nx: 0.78,
        ny: 0.62,
        radiusRatio: 0.56,
        vx: -0.0022,
        vy: -0.0015,
        colorInner: 'rgba(76, 29, 149, 0.24)',
        colorOuter: 'rgba(26, 29, 78, 0)',
        alpha: 0.85,
      },
      {
        nx: 0.52,
        ny: 0.48,
        radiusRatio: 0.45,
        vx: 0.0014,
        vy: 0.0009,
        colorInner: 'rgba(14, 116, 144, 0.16)',
        colorOuter: 'rgba(5, 8, 20, 0)',
        alpha: 0.75,
      },
    ];

    this.adjustStarCount();

    this.motes = [];
    const moteCount = 46;
    for (let i = 0; i < moteCount; i++) {
      const mote: CurrentMote = {
        x: 0,
        y: 0,
        speed: 1,
        size: 1.5,
        alpha: 0.4,
        life: 0,
        maxLife: 8,
        hue: 'cyan',
        history: [],
      };
      this.respawnMote(mote, true);
      this.motes.push(mote);
    }
  }

  private adjustStarCount(): void {
    const area = this.width * this.height;
    const target = Math.min(200, Math.max(85, Math.round(area / 8800)));

    while (this.stars.length < target) {
      const depth = 0.18 + Math.random() * 0.82;
      this.stars.push({
        nx: Math.random(),
        ny: Math.random(),
        radius: 0.45 + depth * 1.15,
        depth,
        baseAlpha: 0.22 + depth * 0.58,
        twinkleSpeed: 0.5 + Math.random() * 1.4,
        twinklePhase: Math.random() * Math.PI * 2,
        color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
      });
    }

    if (this.stars.length > target) {
      this.stars.length = target;
    }
  }

  private respawnMote(mote: CurrentMote, randomProgress: boolean): void {
    mote.x = Math.random() * (this.width + 80) - 40;
    mote.y = Math.random() * (this.height + 80) - 40;
    mote.speed = 24 + Math.random() * 34;
    mote.size = 1.0 + Math.random() * 1.4;
    mote.alpha = 0.18 + Math.random() * 0.34;
    mote.maxLife = 5.5 + Math.random() * 6.5;
    mote.life = randomProgress ? Math.random() * mote.maxLife : 0;
    const roll = Math.random();
    mote.hue = roll < 0.55 ? 'cyan' : roll < 0.85 ? 'ice' : 'indigo';
    mote.history = [{ x: mote.x, y: mote.y }];
  }

  /**
   * Smooth diagonal nebula current field (sweeps gently bottom-left to top-right).
   * In future phases, invisible current zones will share a similar vector-field model.
   */
  private sampleCurrentField(x: number, y: number, t: number): { vx: number; vy: number } {
    const nx = x / Math.max(1, this.width);
    const ny = y / Math.max(1, this.height);
    const wave =
      Math.sin(nx * 4.2 + ny * 2.1 - t * 0.42) * 0.42 +
      Math.cos(ny * 5.0 - nx * 1.8 + t * 0.28) * 0.22;
    const baseAngle = -0.34 + wave * 0.48;
    return {
      vx: Math.cos(baseAngle),
      vy: Math.sin(baseAngle),
    };
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    if (!this.backdropReady || !this.backdropImage) {
      // Rich procedural fallback gradient
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#050814');
      bg.addColorStop(0.45, '#0b1228');
      bg.addColorStop(0.78, '#131636');
      bg.addColorStop(1, '#060918');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      return;
    }

    const img = this.backdropImage;
    const overscan = 1.045;
    const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
    const viewRatio = w / Math.max(1, h);

    let drawW: number;
    let drawH: number;
    if (viewRatio > imgRatio) {
      drawW = w * overscan;
      drawH = drawW / imgRatio;
    } else {
      drawH = h * overscan;
      drawW = drawH * imgRatio;
    }

    const offsetX = (w - drawW) * 0.5 - this.smoothPointerX * 14;
    const offsetY = (h - drawH) * 0.5 - this.smoothPointerY * 10;

    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    ctx.restore();
  }

  private drawNebulaClouds(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const dim = Math.max(w, h);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (const cloud of this.clouds) {
      const cx = cloud.nx * w - this.smoothPointerX * 22;
      const cy = cloud.ny * h - this.smoothPointerY * 16;
      const radius = dim * cloud.radiusRatio;
      const grad = ctx.createRadialGradient(cx, cy, radius * 0.04, cx, cy, radius);
      grad.addColorStop(0, cloud.colorInner);
      grad.addColorStop(1, cloud.colorOuter);

      ctx.globalAlpha = cloud.alpha * (this.backdropReady ? 0.55 : 0.95);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawStars(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const t = this.elapsed;
    ctx.save();
    for (const star of this.stars) {
      const px = ((star.nx * w - this.smoothPointerX * 26 * star.depth) % w + w) % w;
      const py = ((star.ny * h - this.smoothPointerY * 18 * star.depth) % h + h) % h;
      const twinkle = 0.7 + 0.3 * Math.sin(t * star.twinkleSpeed + star.twinklePhase);
      ctx.globalAlpha = star.baseAlpha * twinkle;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(px, py, star.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCurrentStreamlines(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: GameState
  ): void {
    const isLevelView =
      state === 'PLAYING' ||
      state === 'PAUSED' ||
      state === 'LEVEL_COMPLETE' ||
      state === 'GAME_OVER';
    const visibility =
      state === 'GAME_INTRO'
        ? 0.14
        : state === 'MAIN_MENU'
          ? 0.095
          : isLevelView
            ? 0.024
            : 0.055;
    const ribbonCount = 5;
    ctx.save();
    ctx.lineCap = 'round';

    for (let r = 0; r < ribbonCount; r++) {
      const baseY = h * (0.18 + r * 0.17);
      const phase = this.elapsed * (0.28 + r * 0.04) + r * 1.3;
      const grad = ctx.createLinearGradient(0, baseY + h * 0.12, w, baseY - h * 0.18);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      grad.addColorStop(0.28, `rgba(96, 165, 250, ${visibility * 0.85})`);
      grad.addColorStop(0.58, `rgba(56, 189, 248, ${visibility})`);
      grad.addColorStop(0.85, `rgba(167, 139, 250, ${visibility * 0.5})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

      ctx.strokeStyle = grad;
      ctx.lineWidth = r % 2 === 0 ? 1.25 : 0.85;
      ctx.beginPath();

      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = u * w;
        const slope = (0.5 - u) * h * 0.24;
        const undulation =
          Math.sin(u * Math.PI * 2.4 - phase) * (18 + r * 4) +
          Math.cos(u * Math.PI * 4.2 + phase * 0.6) * 6;
        const y = baseY + slope + undulation - this.smoothPointerY * 12;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawCurrentMotes(ctx: CanvasRenderingContext2D, state: GameState): void {
    const isLevelView =
      state === 'PLAYING' ||
      state === 'PAUSED' ||
      state === 'LEVEL_COMPLETE' ||
      state === 'GAME_OVER';
    const dimFactor = isLevelView
      ? 0.4
      : state === 'SETTINGS' || state === 'HOW_TO_PLAY'
        ? 0.55
        : 1;
    ctx.save();
    ctx.lineCap = 'round';

    for (const mote of this.motes) {
      const progress = mote.life / mote.maxLife;
      const fade = Math.sin(progress * Math.PI);
      const alpha = mote.alpha * fade * dimFactor;
      if (alpha <= 0.01) continue;

      const rgb =
        mote.hue === 'cyan'
          ? '56, 189, 248'
          : mote.hue === 'indigo'
            ? '167, 139, 250'
            : '224, 242, 254';

      if (mote.history.length > 2) {
        const start = mote.history[0];
        const grad = ctx.createLinearGradient(start.x, start.y, mote.x, mote.y);
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(1, `rgba(${rgb}, ${alpha * 0.72})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = mote.size * 0.9;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        for (let i = 1; i < mote.history.length; i++) {
          ctx.lineTo(mote.history[i].x, mote.history[i].y);
        }
        ctx.stroke();
      }

      ctx.fillStyle = `rgba(${rgb}, ${Math.min(1, alpha * 1.15)})`;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawStagingGrid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.045)';
    ctx.lineWidth = 1;

    const spacing = 72;
    const ox = (w % spacing) * 0.5;
    const oy = (h % spacing) * 0.5;

    ctx.beginPath();
    for (let x = ox; x < w; x += spacing) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = oy; y < h; y += spacing) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Subtle concentric navigation rings in upper-right quadrant
    const cx = w * 0.78;
    const cy = h * 0.28;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    for (const r of [56, 112, 168]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Renders a restrained, sleek vector spacecraft silhouette gently riding a nebula current.
   * Purely atmospheric in Phase 1; controllable physics ship arrives in Phase 2.
   */
  private drawPreviewShip(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: GameState
  ): void {
    // Keep out of center text region on narrow viewports
    if (w < 640) return;

    const anchorX = state === 'MAIN_MENU' ? w * 0.8 : w * 0.78;
    const anchorY = state === 'MAIN_MENU' ? h * 0.27 : h * 0.28;
    const bobX = Math.sin(this.elapsed * 0.7) * 10 - this.smoothPointerX * 18;
    const bobY = Math.cos(this.elapsed * 0.95) * 8 - this.smoothPointerY * 14;
    const x = anchorX + bobX;
    const y = anchorY + bobY;
    const angle = -0.36 + Math.sin(this.elapsed * 0.65) * 0.07;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Subtle ion wake trail
    const wakeGrad = ctx.createLinearGradient(-16, 0, -96, 0);
    wakeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
    wakeGrad.addColorStop(0.45, 'rgba(59, 130, 246, 0.12)');
    wakeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = wakeGrad;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-96, -1);
    ctx.lineTo(-96, 1);
    ctx.lineTo(-14, 4);
    ctx.closePath();
    ctx.fill();

    // Hull outer wings
    ctx.fillStyle = 'rgba(15, 25, 52, 0.92)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-12, -13);
    ctx.lineTo(-18, -8);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-18, 8);
    ctx.lineTo(-12, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central fuselage spine
    ctx.fillStyle = 'rgba(226, 238, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(2, -3.5);
    ctx.lineTo(-10, 0);
    ctx.lineTo(2, 3.5);
    ctx.closePath();
    ctx.fill();

    // Canopy highlight
    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.beginPath();
    ctx.ellipse(5, 0, 4.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle engine glow core
    ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
    ctx.beginPath();
    ctx.arc(-13, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawVignetteScrim(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: GameState
  ): void {
    // Soft radial vignette framing the edges
    const outerRadius = Math.hypot(w, h) * 0.62;
    const vignette = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      outerRadius * 0.25,
      w * 0.5,
      h * 0.5,
      outerRadius
    );
    vignette.addColorStop(0, 'rgba(5, 8, 20, 0.08)');
    vignette.addColorStop(1, 'rgba(3, 5, 14, 0.72)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);

    // Subtle extra dimming on modal overlay screens for WCAG AA legibility
    if (state === 'SETTINGS' || state === 'HOW_TO_PLAY') {
      ctx.fillStyle = 'rgba(4, 7, 18, 0.34)';
      ctx.fillRect(0, 0, w, h);
    }
  }

  /**
   * Renders a restrained, low-glare perimeter frame marking the playable flight area.
   * Brightens slightly when the ship cushions against an edge.
   */
  private drawPlayArenaFrame(
    ctx: CanvasRenderingContext2D,
    bounds: PlayBounds,
    pulse: number,
    isShiftingSector = false
  ): void {
    const r = 14;
    const { left, top, width, height } = bounds;
    const strokeAlpha = 0.16 + pulse * 0.3;

    ctx.save();
    // Subtle dark interior backdrop sharpens figure-ground contrast for ship, hazards, and exit
    ctx.fillStyle = isShiftingSector ? 'rgba(10, 6, 22, 0.26)' : 'rgba(4, 8, 22, 0.22)';
    ctx.beginPath();
    traceRoundedRect(ctx, left, top, width, height, r);
    ctx.fill();

    ctx.strokeStyle = isShiftingSector
      ? `rgba(196, 181, 253, ${strokeAlpha})`
      : `rgba(148, 197, 255, ${strokeAlpha})`;
    ctx.lineWidth = pulse > 0.05 ? 1.5 : 1;
    ctx.beginPath();
    traceRoundedRect(ctx, left, top, width, height, r);
    ctx.stroke();

    // Subtle corner registration ticks
    const tick = 12;
    ctx.strokeStyle = isShiftingSector
      ? `rgba(251, 191, 36, ${0.26 + pulse * 0.34})`
      : `rgba(56, 189, 248, ${0.3 + pulse * 0.35})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    // Top-left
    ctx.moveTo(left + r, top);
    ctx.lineTo(left + r + tick, top);
    ctx.moveTo(left, top + r);
    ctx.lineTo(left, top + r + tick);
    // Top-right
    ctx.moveTo(left + width - r, top);
    ctx.lineTo(left + width - r - tick, top);
    ctx.moveTo(left + width, top + r);
    ctx.lineTo(left + width, top + r + tick);
    // Bottom-left
    ctx.moveTo(left + r, top + height);
    ctx.lineTo(left + r + tick, top + height);
    ctx.moveTo(left, top + height - r);
    ctx.lineTo(left, top + height - r - tick);
    // Bottom-right
    ctx.moveTo(left + width - r, top + height);
    ctx.lineTo(left + width - r - tick, top + height);
    ctx.moveTo(left + width, top + height - r);
    ctx.lineTo(left + width, top + height - r - tick);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Renders Level 1 start pad, multi-faceted asteroid hazards, and glowing exit beacon.
   * Invisible current zones remain intentionally hidden.
   */
  private drawLevelElements(
    ctx: CanvasRenderingContext2D,
    geom: ResolvedLevelGeometry,
    state: GameState,
    levelTime?: number
  ): void {
    const motionScale = this.reducedMotion ? 0.12 : 1;
    const t = levelTime !== undefined ? levelTime * motionScale : this.elapsed;

    // 1. Subtle Launch / Starting Position Pad
    const { spawn, goal, hazards } = geom;
    ctx.save();
    ctx.translate(spawn.x, spawn.y);
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, spawn.padRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(148, 197, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, spawn.padRadius * 0.52, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(168, 188, 216, 0.58)';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('START', 0, spawn.padRadius + 15);
    ctx.restore();

    // 2. Recognizable Destination / Exit Beacon (cool teal-cyan glow)
    const pulse = 0.9 + 0.1 * Math.sin(t * 2.8);
    const goalGlowScale = state === 'LEVEL_COMPLETE' ? 1.4 : 1;
    ctx.save();
    ctx.translate(goal.x, goal.y);

    // Outer ambient beacon halo
    const haloRadius = goal.radius * 2.15 * goalGlowScale;
    const halo = ctx.createRadialGradient(0, 0, goal.radius * 0.2, 0, 0, haloRadius);
    halo.addColorStop(0, `rgba(45, 212, 191, ${0.32 * pulse})`);
    halo.addColorStop(0.45, `rgba(56, 189, 248, ${0.14 * pulse})`);
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Soft expanding sonar guide ring so destination reads effortlessly across the arena
    const wave = (t * 0.55) % 1;
    ctx.strokeStyle = `rgba(94, 234, 212, ${(1 - wave) * 0.24})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, goal.radius * (1.02 + wave * 0.52), 0, Math.PI * 2);
    ctx.stroke();

    // Soft rotating outer segmented ring
    ctx.save();
    ctx.rotate(t * 0.45);
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.72)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 4; i++) {
      const a0 = i * (Math.PI * 0.5) + 0.18;
      const a1 = a0 + Math.PI * 0.32;
      ctx.beginPath();
      ctx.arc(0, 0, goal.radius, a0, a1);
      ctx.stroke();
    }
    ctx.restore();

    // Counter-rotating inner ring
    ctx.save();
    ctx.rotate(-t * 0.72);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, goal.radius * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Luminous docking core
    const coreGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, goal.radius * 0.42);
    coreGrad.addColorStop(0, '#F0FDFA');
    coreGrad.addColorStop(0.5, 'rgba(94, 234, 212, 0.85)');
    coreGrad.addColorStop(1, 'rgba(56, 189, 248, 0.1)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, goal.radius * 0.42 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(153, 246, 228, 0.88)';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', 0, goal.radius + 16);
    ctx.restore();

    // 3. Static Hazards (asteroids with amber rim & Level 2 crimson plasma anomalies)
    for (const h of hazards) {
      if (h.kind === 'plasma') {
        this.drawPlasmaHazard(ctx, h.x, h.y, h.radius, h.rotationSpeed, h.seed, t);
        continue;
      }

      ctx.save();
      ctx.translate(h.x, h.y);

      // Subtle warm warning halo separating hazard from deep space
      const warnGlow = ctx.createRadialGradient(0, 0, h.radius * 0.55, 0, 0, h.radius * 1.48);
      warnGlow.addColorStop(0, 'rgba(249, 115, 22, 0.14)');
      warnGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = warnGlow;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius * 1.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(t * h.rotationSpeed);

      // Rock body gradient
      const bodyGrad = ctx.createLinearGradient(-h.radius, -h.radius, h.radius, h.radius);
      bodyGrad.addColorStop(0, '#23243F');
      bodyGrad.addColorStop(0.55, '#13162B');
      bodyGrad.addColorStop(1, '#090C1A');

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.62)';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      h.vertices.forEach((v, idx) => {
        const vx = v.x * h.radius;
        const vy = v.y * h.radius;
        if (idx === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner facet contour for stylized 2D depth
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      h.innerVertices.forEach((v, idx) => {
        const vx = v.x * h.radius - h.radius * 0.08;
        const vy = v.y * h.radius - h.radius * 0.08;
        if (idx === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    // 4. Shifting Stage Geometry (Level 2 orbital bulkheads with visible guide rails & motion cues)
    for (const barrier of geom.barriers) {
      this.drawShiftingBarrier(ctx, barrier);
    }
  }

  /**
   * Renders a volatile crimson-rose plasma anomaly with a clear dashed danger perimeter
   * and rotating containment fins — visually distinct from asteroids and amber shifting gates.
   */
  private drawPlasmaHazard(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    rotationSpeed: number,
    seed: number,
    t: number
  ): void {
    const pulse = 0.86 + 0.14 * Math.sin(t * 3.8 + seed * 2.1);

    ctx.save();
    ctx.translate(x, y);

    // Outer crimson danger field glow
    const haloRadius = radius * 1.95;
    const halo = ctx.createRadialGradient(0, 0, radius * 0.18, 0, 0, haloRadius);
    halo.addColorStop(0, `rgba(244, 63, 94, ${0.34 * pulse})`);
    halo.addColorStop(0.5, `rgba(225, 29, 72, ${0.14 * pulse})`);
    halo.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Dashed warning perimeter ring indicating exact hazard zone
    ctx.save();
    ctx.rotate(-t * rotationSpeed * 0.6);
    ctx.strokeStyle = `rgba(251, 113, 133, ${0.62 * pulse})`;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Rotating 4-prong dark containment fins around the volatile core
    ctx.save();
    ctx.rotate(t * rotationSpeed);
    ctx.fillStyle = '#241022';
    ctx.strokeStyle = 'rgba(253, 164, 175, 0.78)';
    ctx.lineWidth = 1.15;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(radius * 0.36, -radius * 0.14);
      ctx.lineTo(radius * 0.86, 0);
      ctx.lineTo(radius * 0.36, radius * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Pulsing incandescent plasma core
    const coreRadius = radius * 0.44 * pulse;
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, coreRadius);
    core.addColorStop(0, '#FFF1F2');
    core.addColorStop(0.45, '#FB7185');
    core.addColorStop(1, 'rgba(225, 29, 72, 0.2)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, coreRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawShiftingBarrier(
    ctx: CanvasRenderingContext2D,
    barrier: ResolvedShiftingBarrier
  ): void {
    const isTelegraph = barrier.phase === 'telegraph';
    const isMoving = barrier.phase === 'moving';
    const pulse = barrier.motionIntensity;

    // 1. Subtle guide rail track showing the full sweep path between endpoints A and B
    const railExtend =
      barrier.orientation === 'vertical' ? barrier.height * 0.5 : barrier.width * 0.5;
    const dx = barrier.bx - barrier.ax;
    const dy = barrier.by - barrier.ay;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = dx / dist;
    const uy = dy / dist;

    const rStartX = barrier.ax - ux * railExtend;
    const rStartY = barrier.ay - uy * railExtend;
    const rEndX = barrier.bx + ux * railExtend;
    const rEndY = barrier.by + uy * railExtend;

    ctx.save();
    const railAlpha = isMoving ? 0.3 : isTelegraph ? 0.22 + pulse * 0.16 : 0.14;
    ctx.strokeStyle =
      isTelegraph || isMoving
        ? `rgba(251, 191, 36, ${railAlpha})`
        : `rgba(148, 197, 255, ${railAlpha})`;
    ctx.lineWidth = isMoving ? 1.5 : 1.1;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(rStartX, rStartY);
    ctx.lineTo(rEndX, rEndY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Endpoint anchor ticks
    const px = -uy * 5;
    const py = ux * 5;
    ctx.strokeStyle = 'rgba(148, 197, 255, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rStartX - px, rStartY - py);
    ctx.lineTo(rStartX + px, rStartY + py);
    ctx.moveTo(rEndX - px, rEndY - py);
    ctx.lineTo(rEndX + px, rEndY + py);
    ctx.stroke();

    // 2. Directional motion cue chevron ahead of the bulkhead when telegraphing or moving
    if (isTelegraph || isMoving) {
      const leadDist = railExtend + 11 + (isTelegraph ? pulse * 3 : 2);
      const cx = barrier.x + barrier.dirX * leadDist;
      const cy = barrier.y + barrier.dirY * leadDist;
      const chevronAngle = Math.atan2(barrier.dirY, barrier.dirX);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(chevronAngle);
      ctx.strokeStyle = isTelegraph
        ? `rgba(253, 224, 71, ${0.45 + pulse * 0.5})`
        : `rgba(251, 146, 60, ${0.5 + pulse * 0.35})`;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(2, 0);
      ctx.lineTo(-4, 5);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Soft warning glow around the bulkhead when about to move or sliding
    const left = barrier.x - barrier.width * 0.5;
    const top = barrier.y - barrier.height * 0.5;
    const cornerR = Math.min(6, barrier.width * 0.35, barrier.height * 0.35);

    if (isTelegraph || isMoving) {
      ctx.shadowColor = isTelegraph
        ? `rgba(251, 191, 36, ${0.32 + pulse * 0.3})`
        : `rgba(249, 115, 22, ${0.28 + pulse * 0.24})`;
      ctx.shadowBlur = isTelegraph ? 14 : 12;
    }

    // Bulkhead metallic body
    const bodyGrad = ctx.createLinearGradient(
      left,
      top,
      left + barrier.width,
      top + barrier.height
    );
    bodyGrad.addColorStop(0, '#242A4A');
    bodyGrad.addColorStop(0.5, '#131830');
    bodyGrad.addColorStop(1, '#0B0F21');

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = isTelegraph
      ? `rgba(253, 224, 71, ${0.58 + pulse * 0.38})`
      : isMoving
        ? `rgba(251, 146, 60, ${0.72 + pulse * 0.24})`
        : 'rgba(251, 146, 60, 0.5)';
    ctx.lineWidth = isTelegraph || isMoving ? 1.8 : 1.4;
    ctx.beginPath();
    traceRoundedRect(ctx, left, top, barrier.width, barrier.height, cornerR);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Inner structural rib ticks for sleek sci-fi readability
    ctx.strokeStyle = isTelegraph
      ? `rgba(254, 240, 138, ${0.18 + pulse * 0.18})`
      : 'rgba(186, 230, 253, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (barrier.orientation === 'vertical') {
      const step = 18;
      for (let y = top + 14; y < top + barrier.height - 10; y += step) {
        ctx.moveTo(left + 4, y);
        ctx.lineTo(left + barrier.width - 4, y);
      }
    } else {
      const step = 18;
      for (let x = left + 14; x < left + barrier.width - 10; x += step) {
        ctx.moveTo(x, top + 4);
        ctx.lineTo(x, top + barrier.height - 4);
      }
    }
    ctx.stroke();

    // Small leading-edge beacon dot indicating shift readiness
    const capColor = isTelegraph
      ? `rgba(254, 240, 138, ${0.6 + pulse * 0.4})`
      : isMoving
        ? 'rgba(253, 186, 116, 0.92)'
        : 'rgba(148, 197, 255, 0.38)';
    ctx.fillStyle = capColor;
    const capOffset = Math.max(0, railExtend - 6);
    ctx.beginPath();
    ctx.arc(
      barrier.x + barrier.dirX * capOffset,
      barrier.y + barrier.dirY * capOffset,
      2.3,
      0,
      Math.PI * 2
    );
    ctx.fill();

    ctx.restore();
  }
}
