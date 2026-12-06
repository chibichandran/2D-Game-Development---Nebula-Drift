import { CurrentSample, InputSnapshot, PlayBounds } from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'thrust' | 'drift' | 'brake';
}

interface TrailPoint {
  x: number;
  y: number;
  inCurrent: boolean;
}

/**
 * Beginner-friendly spacecraft tuning constants.
 * Player thrust cleanly overpowers every invisible current (~205–245 px/s²)
 * so the player always feels in control while learning to steer through drift.
 */
const SHIP_CONFIG = {
  radius: 17,
  hitRadius: 13.5, // Slightly inset from wingtips for fair, beginner-friendly collisions
  thrustAccel: 590, // px/s²
  maxSpeed: 340, // px/s
  maxCurrentBoostSpeed: 405, // Allows mild tailwind feel without runaway velocity
  baseDamping: 2.35, // Smooth nebula drag
  stabilizeDamping: 6.2, // Spacebar gentle brake / stabilizer
  turnSpeed: 10.5, // rad/s nose alignment responsiveness
  wallBounce: 0.22, // Soft cushion bounce against arena boundaries
  spawnNx: 0.16,
  spawnNy: 0.5,
} as const;

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function getTintRgb(tint: CurrentSample['tint']): string {
  switch (tint) {
    case 'violet':
      return '167, 139, 250';
    case 'blue':
      return '96, 165, 250';
    case 'cyan':
    default:
      return '56, 189, 248';
  }
}

/**
 * Playable 2D spacecraft entity with smooth inertial controls,
 * invisible nebula current interaction, boundary clamping, and procedural rendering.
 */
export class PlayerShip {
  public x = 0;
  public y = 0;
  public vx = 0;
  public vy = 0;
  public angle = 0;

  private initialized = false;
  private thrusting = false;
  private stabilizing = false;
  private thrustVisual = 0;
  private driftVisual = 0;
  private driftAngle = 0;
  private driftTint: CurrentSample['tint'] = 'cyan';
  private boundaryPulse = 0;
  private crashed = false;
  private outcomeVisual: 'none' | 'impact' | 'plasma' | 'timeout' | 'complete' = 'none';
  private elapsed = 0;

  private thrustSpawnAccum = 0;
  private driftSpawnAccum = 0;
  private particles: Particle[] = [];
  private trail: TrailPoint[] = [];

  public getHitRadius(): number {
    return SHIP_CONFIG.hitRadius;
  }

  public reset(bounds: PlayBounds, spawn?: { x: number; y: number }): void {
    this.x = spawn ? spawn.x : bounds.left + bounds.width * SHIP_CONFIG.spawnNx;
    this.y = spawn ? spawn.y : bounds.top + bounds.height * SHIP_CONFIG.spawnNy;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0; // Facing right toward open nebula space
    this.thrusting = false;
    this.stabilizing = false;
    this.thrustVisual = 0;
    this.driftVisual = 0;
    this.driftAngle = 0;
    this.driftTint = 'cyan';
    this.boundaryPulse = 0;
    this.crashed = false;
    this.outcomeVisual = 'none';
    this.elapsed = 0;
    this.thrustSpawnAccum = 0;
    this.driftSpawnAccum = 0;
    this.particles = [];
    this.trail = [];
    this.initialized = true;
  }

  /**
   * Immediately halts ship movement when entering completion or failure states
   * and records a subtle static halo matching the event type.
   */
  public halt(
    crashed = false,
    visual: 'none' | 'impact' | 'plasma' | 'timeout' | 'complete' = crashed ? 'impact' : 'none'
  ): void {
    this.vx = 0;
    this.vy = 0;
    this.thrusting = false;
    this.stabilizing = false;
    this.thrustVisual = 0;
    this.crashed = crashed;
    this.outcomeVisual = visual;
  }

  /**
   * Preserves the ship's relative position inside the arena when the window resizes.
   */
  public handleResize(prevBounds: PlayBounds, nextBounds: PlayBounds): void {
    if (!this.initialized || prevBounds.width <= 0 || prevBounds.height <= 0) {
      this.reset(nextBounds);
      return;
    }

    const nx = (this.x - prevBounds.left) / prevBounds.width;
    const ny = (this.y - prevBounds.top) / prevBounds.height;
    this.x = nextBounds.left + nx * nextBounds.width;
    this.y = nextBounds.top + ny * nextBounds.height;
    this.clampToBounds(nextBounds, false);
    this.trail = [];
  }

  public update(
    dt: number,
    input: InputSnapshot,
    current: CurrentSample,
    bounds: PlayBounds
  ): void {
    if (!this.initialized) {
      this.reset(bounds);
    }

    this.elapsed += dt;

    // 1. Read directional input (WASD + Arrow keys)
    let ix = 0;
    let iy = 0;
    if (input.actions.thrustLeft) ix -= 1;
    if (input.actions.thrustRight) ix += 1;
    if (input.actions.thrustUp) iy -= 1;
    if (input.actions.thrustDown) iy += 1;

    const inputLen = Math.hypot(ix, iy);
    if (inputLen > 0) {
      ix /= inputLen;
      iy /= inputLen;
    }

    this.thrusting = inputLen > 0;
    this.stabilizing = input.actions.stabilize;

    // 2. Apply player thrust acceleration
    if (this.thrusting) {
      this.vx += ix * SHIP_CONFIG.thrustAccel * dt;
      this.vy += iy * SHIP_CONFIG.thrustAccel * dt;
    }

    // 3. Apply invisible nebula current force
    if (current.active) {
      this.vx += current.ax * dt;
      this.vy += current.ay * dt;
      this.driftAngle = current.angle;
      this.driftTint = current.tint;
    }

    // 4. Smooth exponential drag (stronger when holding Space to stabilize)
    const damping = this.stabilizing ? SHIP_CONFIG.stabilizeDamping : SHIP_CONFIG.baseDamping;
    const dragFactor = Math.exp(-damping * dt);
    this.vx *= dragFactor;
    this.vy *= dragFactor;

    // Stop tiny floating-point creep when idle outside currents
    if (!this.thrusting && !current.active && Math.hypot(this.vx, this.vy) < 2) {
      this.vx = 0;
      this.vy = 0;
    }

    // 5. Clamp top speed gently
    const speed = Math.hypot(this.vx, this.vy);
    const speedCap = current.active ? SHIP_CONFIG.maxCurrentBoostSpeed : SHIP_CONFIG.maxSpeed;
    if (speed > speedCap) {
      const scale = speedCap / speed;
      this.vx *= scale;
      this.vy *= scale;
    }

    // 6. Integrate position and keep ship inside playable area
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const hitWall = this.clampToBounds(bounds, true);
    if (hitWall) {
      this.boundaryPulse = Math.min(1, this.boundaryPulse + 0.55);
    } else {
      this.boundaryPulse = Math.max(0, this.boundaryPulse - dt * 2.6);
    }

    // 7. Smoothly orient ship nose toward input direction (or velocity when coasting)
    let targetAngle: number | null = null;
    if (this.thrusting) {
      targetAngle = Math.atan2(iy, ix);
    } else if (speed > 28) {
      targetAngle = Math.atan2(this.vy, this.vx);
    }

    if (targetAngle !== null) {
      const diff = normalizeAngleDiff(targetAngle, this.angle);
      const turnLerp = 1 - Math.exp(-SHIP_CONFIG.turnSpeed * dt);
      this.angle += diff * turnLerp;
    }

    // 8. Smooth visual envelopes
    const targetThrust = this.thrusting ? 1 : 0;
    this.thrustVisual += (targetThrust - this.thrustVisual) * (1 - Math.exp(-14 * dt));

    const targetDrift = current.active ? current.intensity : 0;
    this.driftVisual += (targetDrift - this.driftVisual) * (1 - Math.exp(-7 * dt));

    // 9. Update motion trail & particles
    this.updateTrail(speed, current.active);
    this.spawnParticles(dt, current);
    this.updateParticles(dt);
  }

  public render(ctx: CanvasRenderingContext2D): void {
    if (!this.initialized) return;

    this.drawTrail(ctx);
    this.drawParticles(ctx);

    // Subtle visual response around the ship when affected by an invisible current
    if (this.driftVisual > 0.02) {
      this.drawCurrentInfluenceEffect(ctx);
    }

    // Subtle stabilizer ring when holding Space
    if (this.stabilizing) {
      this.drawStabilizerRing(ctx);
    }

    this.drawShipHull(ctx);

    if (this.outcomeVisual !== 'none') {
      ctx.save();
      ctx.translate(this.x, this.y);
      if (this.outcomeVisual === 'complete') {
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.8)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, SHIP_CONFIG.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
        halo.addColorStop(0, 'rgba(204, 251, 241, 0.36)');
        halo.addColorStop(0.55, 'rgba(45, 212, 191, 0.16)');
        halo.addColorStop(1, 'rgba(45, 212, 191, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.outcomeVisual === 'timeout') {
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, SHIP_CONFIG.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (this.outcomeVisual === 'plasma') {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(0, 0, SHIP_CONFIG.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        const burst = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
        burst.addColorStop(0, 'rgba(255, 228, 230, 0.44)');
        burst.addColorStop(0.5, 'rgba(244, 63, 94, 0.24)');
        burst.addColorStop(1, 'rgba(225, 29, 72, 0)');
        ctx.fillStyle = burst;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, SHIP_CONFIG.radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        const burst = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
        burst.addColorStop(0, 'rgba(254, 215, 170, 0.45)');
        burst.addColorStop(0.5, 'rgba(249, 115, 22, 0.2)');
        burst.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = burst;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public getBoundaryPulse(): number {
    return this.boundaryPulse;
  }

  private clampToBounds(bounds: PlayBounds, applyBounce: boolean): boolean {
    const pad = SHIP_CONFIG.radius + 4;
    const minX = bounds.left + pad;
    const maxX = Math.max(minX, bounds.right - pad);
    const minY = bounds.top + pad;
    const maxY = Math.max(minY, bounds.bottom - pad);
    let hit = false;

    if (this.x < minX) {
      this.x = minX;
      if (applyBounce && this.vx < 0) {
        this.vx = -this.vx * SHIP_CONFIG.wallBounce;
        hit = true;
      }
    } else if (this.x > maxX) {
      this.x = maxX;
      if (applyBounce && this.vx > 0) {
        this.vx = -this.vx * SHIP_CONFIG.wallBounce;
        hit = true;
      }
    }

    if (this.y < minY) {
      this.y = minY;
      if (applyBounce && this.vy < 0) {
        this.vy = -this.vy * SHIP_CONFIG.wallBounce;
        hit = true;
      }
    } else if (this.y > maxY) {
      this.y = maxY;
      if (applyBounce && this.vy > 0) {
        this.vy = -this.vy * SHIP_CONFIG.wallBounce;
        hit = true;
      }
    }

    return hit;
  }

  private updateTrail(speed: number, inCurrent: boolean): void {
    const tailX = this.x - Math.cos(this.angle) * 14;
    const tailY = this.y - Math.sin(this.angle) * 14;

    if (speed > 14 || inCurrent) {
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(tailX - last.x, tailY - last.y) > 4) {
        this.trail.push({ x: tailX, y: tailY, inCurrent });
        if (this.trail.length > 22) {
          this.trail.shift();
        }
      }
    } else if (this.trail.length > 0) {
      this.trail.shift();
    }
  }

  private spawnParticles(dt: number, current: CurrentSample): void {
    // Engine thruster particles
    if (this.thrusting) {
      this.thrustSpawnAccum += dt * 42;
      while (this.thrustSpawnAccum >= 1) {
        this.thrustSpawnAccum -= 1;
        const spread = (Math.random() - 0.5) * 0.42;
        const ejectAngle = this.angle + Math.PI + spread;
        const ejectSpeed = 70 + Math.random() * 85;
        const backX = this.x - Math.cos(this.angle) * 16 + (Math.random() - 0.5) * 4;
        const backY = this.y - Math.sin(this.angle) * 16 + (Math.random() - 0.5) * 4;

        this.particles.push({
          x: backX,
          y: backY,
          vx: Math.cos(ejectAngle) * ejectSpeed + this.vx * 0.25,
          vy: Math.sin(ejectAngle) * ejectSpeed + this.vy * 0.25,
          size: 1.5 + Math.random() * 1.8,
          life: 0,
          maxLife: 0.24 + Math.random() * 0.2,
          color: Math.random() < 0.55 ? '56, 189, 248' : '224, 242, 254',
          kind: 'thrust',
        });
      }
    } else {
      this.thrustSpawnAccum = 0;
    }

    // Invisible current feedback particles streaming past the ship in the current's direction
    if (current.active) {
      const rate = 18 + current.intensity * 30;
      this.driftSpawnAccum += dt * rate;
      const rgb = getTintRgb(current.tint);
      while (this.driftSpawnAccum >= 1) {
        this.driftSpawnAccum -= 1;
        const offsetAngle = Math.random() * Math.PI * 2;
        const offsetDist = 14 + Math.random() * 34;
        // Bias spawn slightly upwind so streaks flow across and past the ship hull
        const px =
          this.x +
          Math.cos(offsetAngle) * offsetDist -
          Math.cos(current.angle) * (12 + Math.random() * 16);
        const py =
          this.y +
          Math.sin(offsetAngle) * offsetDist -
          Math.sin(current.angle) * (12 + Math.random() * 16);
        const streakSpeed = 85 + current.intensity * 105 + Math.random() * 40;

        this.particles.push({
          x: px,
          y: py,
          vx: Math.cos(current.angle) * streakSpeed,
          vy: Math.sin(current.angle) * streakSpeed,
          size: 1.1 + Math.random() * 1.3,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.26,
          color: rgb,
          kind: 'drift',
        });
      }
    } else {
      this.driftSpawnAccum = 0;
    }

    // Cap particle buffer for steady performance
    if (this.particles.length > 140) {
      this.particles.splice(0, this.particles.length - 140);
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'thrust') {
        const drag = Math.exp(-3.5 * dt);
        p.vx *= drag;
        p.vy *= drag;
      }
    }
  }

  private drawTrail(ctx: CanvasRenderingContext2D): void {
    if (this.trail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 1; i < this.trail.length; i++) {
      const prev = this.trail[i - 1];
      const curr = this.trail[i];
      const ratio = i / this.trail.length;
      const rgb = curr.inCurrent ? getTintRgb(this.driftTint) : '56, 189, 248';
      ctx.strokeStyle = `rgba(${rgb}, ${ratio * (curr.inCurrent ? 0.38 : 0.24)})`;
      ctx.lineWidth = 1.1 + ratio * (curr.inCurrent ? 3.2 : 2.2);
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    if (this.particles.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';

    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      const alpha = (1 - progress) * (p.kind === 'drift' ? 0.62 : 0.72);
      if (alpha <= 0.01) continue;

      if (p.kind === 'drift') {
        // Short directional slipstream streak communicating current vector
        const tailLen = 0.065;
        ctx.strokeStyle = `rgba(${p.color}, ${alpha})`;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x - p.vx * tailLen, p.y - p.vy * tailLen);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - progress * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawCurrentInfluenceEffect(ctx: CanvasRenderingContext2D): void {
    const intensity = this.driftVisual;
    const rgb = getTintRgb(this.driftTint);
    const pulse = 0.88 + 0.12 * Math.sin(this.elapsed * 7.5);

    ctx.save();
    ctx.translate(this.x, this.y);

    // Soft atmospheric aura surrounding the ship hull
    const glowRadius = 38 + intensity * 18;
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, glowRadius);
    glow.addColorStop(0, `rgba(${rgb}, ${intensity * 0.24 * pulse})`);
    glow.addColorStop(0.55, `rgba(${rgb}, ${intensity * 0.1 * pulse})`);
    glow.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    // Faint directional pressure/distortion arcs oriented with the current's push
    ctx.rotate(this.driftAngle);
    ctx.strokeStyle = `rgba(${rgb}, ${intensity * 0.42})`;
    ctx.lineWidth = 1.25;

    // Leading ripple arc in flow direction
    const shift = ((this.elapsed * 26) % 14) - 4;
    ctx.beginPath();
    ctx.arc(shift * 0.4, 0, 26 + intensity * 4, -0.78, 0.78);
    ctx.stroke();

    // Subtle secondary trailing arc
    ctx.strokeStyle = `rgba(${rgb}, ${intensity * 0.24})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-6 + shift * 0.3, 0, 31 + intensity * 5, -0.58, 0.58);
    ctx.stroke();

    // Minimal chevron(s) pointing in the direction of the unseen drift
    const chevronX = 34 + intensity * 6;
    ctx.strokeStyle = `rgba(224, 242, 254, ${intensity * 0.62})`;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(chevronX - 4, -4);
    ctx.lineTo(chevronX, 0);
    ctx.lineTo(chevronX - 4, 4);
    if (intensity > 0.45) {
      const leadX = chevronX + 5.5;
      ctx.moveTo(leadX - 3.5, -3.2);
      ctx.lineTo(leadX, 0);
      ctx.lineTo(leadX - 3.5, 3.2);
    }
    ctx.stroke();

    ctx.restore();
  }

  private drawStabilizerRing(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.beginPath();
    ctx.arc(0, 0, SHIP_CONFIG.radius + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.58)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, SHIP_CONFIG.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawShipHull(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Subtle dark backing separates the bright spacecraft cleanly over nebula highlights
    const contrastBacking = ctx.createRadialGradient(0, 0, 6, 0, 0, 26);
    contrastBacking.addColorStop(0, 'rgba(3, 6, 18, 0.46)');
    contrastBacking.addColorStop(1, 'rgba(3, 6, 18, 0)');
    ctx.fillStyle = contrastBacking;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();

    // Thruster flame plume when accelerating
    if (this.thrustVisual > 0.03) {
      const flicker = 0.88 + Math.sin(this.elapsed * 48) * 0.12;
      const flameLen = (14 + this.thrustVisual * 20) * flicker;
      const flameGrad = ctx.createLinearGradient(-12, 0, -12 - flameLen, 0);
      flameGrad.addColorStop(0, `rgba(224, 242, 254, ${0.9 * this.thrustVisual})`);
      flameGrad.addColorStop(0.45, `rgba(56, 189, 248, ${0.68 * this.thrustVisual})`);
      flameGrad.addColorStop(1, 'rgba(59, 130, 246, 0)');

      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.moveTo(-12, -4.5);
      ctx.lineTo(-12 - flameLen, 0);
      ctx.lineTo(-12, 4.5);
      ctx.closePath();
      ctx.fill();
    }

    // Soft hull shadow/glow for crisp separation against stars & nebula
    ctx.shadowColor =
      this.driftVisual > 0.1
        ? `rgba(${getTintRgb(this.driftTint)}, 0.45)`
        : 'rgba(56, 189, 248, 0.25)';
    ctx.shadowBlur = 12;

    // Outer swept wings
    ctx.fillStyle = '#0F1B3A';
    ctx.strokeStyle =
      this.driftVisual > 0.15
        ? `rgba(${getTintRgb(this.driftTint)}, 0.92)`
        : 'rgba(186, 230, 253, 0.82)';
    ctx.lineWidth = 1.4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-10, -14.5);
    ctx.lineTo(-17, -9);
    ctx.lineTo(-12, 0);
    ctx.lineTo(-17, 9);
    ctx.lineTo(-10, 14.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;

    // Subtle wing accent inlays
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.moveTo(8, -2.5);
    ctx.lineTo(-8, -11);
    ctx.lineTo(-11, -7.5);
    ctx.lineTo(-4, -2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(8, 2.5);
    ctx.lineTo(-8, 11);
    ctx.lineTo(-11, 7.5);
    ctx.lineTo(-4, 2);
    ctx.closePath();
    ctx.fill();

    // Central fuselage spine
    ctx.fillStyle = '#E8F1FF';
    ctx.beginPath();
    ctx.moveTo(21, 0);
    ctx.lineTo(2, -4.2);
    ctx.lineTo(-11, 0);
    ctx.lineTo(2, 4.2);
    ctx.closePath();
    ctx.fill();

    // Canopy visor
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(5.5, 0, 4.8, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp canopy specular glint
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(7, -0.5, 1.8, 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    // Idle engine core
    ctx.fillStyle = this.thrusting ? '#FFFFFF' : 'rgba(186, 230, 253, 0.82)';
    ctx.beginPath();
    ctx.arc(-12.5, 0, this.thrusting ? 2.8 : 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
