import { CurrentSample, PlayBounds } from './types';

/**
 * Invisible nebula current zone defined in normalized arena coordinates (0..1)
 * so layouts adapt seamlessly across any browser window size.
 */
export interface CurrentZone {
  id: string;
  /** Center X inside PlayBounds (0..1) */
  nx: number;
  /** Center Y inside PlayBounds (0..1) */
  ny: number;
  /** Horizontal half-radius as a fraction of arena width */
  rx: number;
  /** Vertical half-radius as a fraction of arena height */
  ry: number;
  /** Orientation of the ellipse in radians */
  rotation: number;
  /** Direction the current pushes the ship (radians, 0 = +X right, PI/2 = +Y down) */
  flowAngle: number;
  /** Peak acceleration applied to the ship in px/s² */
  strength: number;
  /** Optional subtle visual tint when the ship interacts with this zone */
  tint: 'cyan' | 'violet' | 'blue';
}

/**
 * Curated Phase 2 invisible current layout.
 * Leaves the starting spawn area (left-center: nx ~0.16, ny ~0.50) calm
 * so new players can feel normal controls before gliding into a current.
 */
const DEFAULT_CURRENT_ZONES: readonly CurrentZone[] = [
  {
    id: 'upper-updraft',
    nx: 0.36,
    ny: 0.3,
    rx: 0.14,
    ry: 0.17,
    rotation: -0.25,
    flowAngle: -0.45, // Gently sweeps up-right
    strength: 215,
    tint: 'cyan',
  },
  {
    id: 'central-crosswind',
    nx: 0.56,
    ny: 0.52,
    rx: 0.16,
    ry: 0.18,
    rotation: 0.3,
    flowAngle: 1.25, // Gently pulls downward and slightly right
    strength: 245,
    tint: 'violet',
  },
  {
    id: 'lower-slipstream',
    nx: 0.37,
    ny: 0.74,
    rx: 0.16,
    ry: 0.14,
    rotation: 0.1,
    flowAngle: 0.08, // Sweeps steadily rightward
    strength: 210,
    tint: 'blue',
  },
  {
    id: 'outer-undertow',
    nx: 0.8,
    ny: 0.36,
    rx: 0.13,
    ry: 0.21,
    rotation: -0.15,
    flowAngle: Math.PI - 0.35, // Gently pushes back up-left
    strength: 230,
    tint: 'cyan',
  },
  {
    id: 'far-eddy',
    nx: 0.79,
    ny: 0.74,
    rx: 0.13,
    ry: 0.15,
    rotation: 0.2,
    flowAngle: -Math.PI * 0.62, // Curves inward up-left
    strength: 205,
    tint: 'violet',
  },
];

/**
 * Smoothstep easing for gradual, organic entry and exit at zone boundaries.
 */
function smoothFalloff(normalizedDistSq: number): number {
  if (normalizedDistSq >= 1) return 0;
  const t = 1 - Math.sqrt(normalizedDistSq);
  // Smooth cubic curve: gentle outer edge, steady inner core
  const clamped = Math.min(1, Math.max(0, t * 1.45));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Manages invisible nebula current zones for active gameplay.
 * Zones are intentionally never drawn directly; players discover them
 * through physical drift and subtle ship-reactive visual/audio feedback.
 */
export class CurrentField {
  private zones: CurrentZone[];

  constructor(zones: readonly CurrentZone[] = DEFAULT_CURRENT_ZONES) {
    this.zones = zones.map((z) => ({ ...z }));
  }

  public setZones(zones: readonly CurrentZone[]): void {
    this.zones = zones.map((z) => ({ ...z }));
  }

  /**
   * Computes the combined current acceleration acting on a world-space point (x, y).
   */
  public sample(x: number, y: number, bounds: PlayBounds, elapsed: number): CurrentSample {
    let ax = 0;
    let ay = 0;
    let maxIntensity = 0;
    let dominantTint: 'cyan' | 'violet' | 'blue' = 'cyan';
    let dominantZoneId: string | null = null;

    for (const zone of this.zones) {
      const cx = bounds.left + zone.nx * bounds.width;
      const cy = bounds.top + zone.ny * bounds.height;
      const rx = Math.max(48, zone.rx * bounds.width);
      const ry = Math.max(48, zone.ry * bounds.height);

      // Transform point into the ellipse's local coordinates
      const dx = x - cx;
      const dy = y - cy;
      const cosR = Math.cos(-zone.rotation);
      const sinR = Math.sin(-zone.rotation);
      const localX = dx * cosR - dy * sinR;
      const localY = dx * sinR + dy * cosR;

      const distSq = (localX * localX) / (rx * rx) + (localY * localY) / (ry * ry);
      if (distSq >= 1) continue;

      const weight = smoothFalloff(distSq);
      // Gentle living undulation so the current feels like fluid gas, not a rigid conveyor
      const angleWave = Math.sin(elapsed * 0.9 + zone.nx * 7.0) * 0.09;
      const forceAngle = zone.flowAngle + angleWave;
      const mag = zone.strength * weight;

      ax += Math.cos(forceAngle) * mag;
      ay += Math.sin(forceAngle) * mag;

      if (weight > maxIntensity) {
        maxIntensity = weight;
        dominantTint = zone.tint;
        dominantZoneId = zone.id;
      }
    }

    const magnitude = Math.hypot(ax, ay);
    const active = maxIntensity > 0.04 && magnitude > 10;

    return {
      ax,
      ay,
      magnitude,
      angle: active ? Math.atan2(ay, ax) : 0,
      intensity: Math.min(1, maxIntensity),
      active,
      tint: dominantTint,
      zoneId: active ? dominantZoneId : null,
    };
  }
}
