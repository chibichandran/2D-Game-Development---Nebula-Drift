import { CurrentZone } from './currents';
import { PlayBounds } from './types';

export interface HazardSpec {
  id: string;
  /** Center X inside PlayBounds (0..1) */
  nx: number;
  /** Center Y inside PlayBounds (0..1) */
  ny: number;
  /** Radius relative to min(bounds.width, bounds.height) */
  radiusRatio: number;
  minRadius: number;
  maxRadius: number;
  /** Deterministic seed for asteroid polygon facets */
  seed: number;
  /** Slow ambient tumble speed (rad/s) */
  rotationSpeed: number;
}

export interface PointSpec {
  nx: number;
  ny: number;
}

export interface GoalSpec extends PointSpec {
  radiusRatio: number;
  minRadius: number;
  maxRadius: number;
}

export interface LevelDefinition {
  number: number;
  title: string;
  objective: string;
  spawn: PointSpec;
  goal: GoalSpec;
  hazards: readonly HazardSpec[];
  currents: readonly CurrentZone[];
}

export interface ResolvedHazard {
  id: string;
  x: number;
  y: number;
  radius: number;
  hitRadius: number;
  rotationSpeed: number;
  /** Unit-radius polygon vertices for crisp, consistent rock silhouettes */
  vertices: ReadonlyArray<{ x: number; y: number }>;
  /** Inner facet highlight vertices */
  innerVertices: ReadonlyArray<{ x: number; y: number }>;
}

export interface ResolvedLevelGeometry {
  spawn: { x: number; y: number; padRadius: number };
  goal: { x: number; y: number; radius: number; hitRadius: number };
  hazards: ResolvedHazard[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function createRockVertices(
  seed: number,
  pointCount: number,
  scale: number,
  irregularity: number
): Array<{ x: number; y: number }> {
  const verts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < pointCount; i++) {
    const angle = (i / pointCount) * Math.PI * 2;
    const wave =
      Math.sin(seed * 13.7 + i * 2.9) * 0.55 +
      Math.cos(seed * 7.3 - i * 4.1) * 0.45;
    const r = scale * (1 + wave * irregularity);
    verts.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
    });
  }
  return verts;
}

/**
 * Official Level 1 — Drift Basin.
 * Low-hazard introductory room teaching responsive flight and gentle invisible nebula currents.
 * Spawn area (left) is completely calm; hazards leave wide upper, central, and lower paths.
 */
export const LEVEL_1: LevelDefinition = {
  number: 1,
  title: 'Drift Basin',
  objective: 'Navigate through the invisible currents to reach the exit beacon.',
  spawn: { nx: 0.11, ny: 0.52 },
  goal: {
    nx: 0.89,
    ny: 0.48,
    radiusRatio: 0.056,
    minRadius: 26,
    maxRadius: 38,
  },
  hazards: [
    {
      id: 'rock-entry-top',
      nx: 0.34,
      ny: 0.23,
      radiusRatio: 0.068,
      minRadius: 22,
      maxRadius: 42,
      seed: 1.4,
      rotationSpeed: 0.09,
    },
    {
      id: 'rock-entry-bottom',
      nx: 0.36,
      ny: 0.79,
      radiusRatio: 0.064,
      minRadius: 20,
      maxRadius: 38,
      seed: 2.8,
      rotationSpeed: -0.07,
    },
    {
      id: 'rock-center-island',
      nx: 0.61,
      ny: 0.54,
      radiusRatio: 0.074,
      minRadius: 24,
      maxRadius: 44,
      seed: 4.3,
      rotationSpeed: 0.06,
    },
    {
      id: 'rock-exit-flank',
      nx: 0.79,
      ny: 0.2,
      radiusRatio: 0.052,
      minRadius: 18,
      maxRadius: 32,
      seed: 6.1,
      rotationSpeed: -0.1,
    },
  ],
  currents: [
    {
      id: 'l1-basin-entry',
      nx: 0.34,
      ny: 0.51,
      rx: 0.12,
      ry: 0.16,
      rotation: -0.2,
      flowAngle: -0.42, // Gently nudges up-right through the wide entry lane
      strength: 175,
      tint: 'cyan',
    },
    {
      id: 'l1-upper-arc',
      nx: 0.58,
      ny: 0.26,
      rx: 0.14,
      ry: 0.14,
      rotation: 0.18,
      flowAngle: 0.22, // Forgiving tailwind curving around central island toward exit
      strength: 185,
      tint: 'blue',
    },
    {
      id: 'l1-lower-sweep',
      nx: 0.62,
      ny: 0.8,
      rx: 0.15,
      ry: 0.13,
      rotation: -0.15,
      flowAngle: -0.34, // Gently lifts ships taking the lower route back toward exit
      strength: 190,
      tint: 'violet',
    },
  ],
};

/**
 * Resolves a normalized LevelDefinition into CSS-pixel coordinates for the active PlayBounds.
 */
export function resolveLevelGeometry(
  level: LevelDefinition,
  bounds: PlayBounds
): ResolvedLevelGeometry {
  const minDim = Math.max(180, Math.min(bounds.width, bounds.height));

  const spawn = {
    x: bounds.left + level.spawn.nx * bounds.width,
    y: bounds.top + level.spawn.ny * bounds.height,
    padRadius: clamp(minDim * 0.048, 22, 32),
  };

  const goalRadius = clamp(
    minDim * level.goal.radiusRatio,
    level.goal.minRadius,
    level.goal.maxRadius
  );
  const goal = {
    x: bounds.left + level.goal.nx * bounds.width,
    y: bounds.top + level.goal.ny * bounds.height,
    radius: goalRadius,
    hitRadius: goalRadius * 0.85,
  };

  const hazards: ResolvedHazard[] = level.hazards.map((h) => {
    const radius = clamp(minDim * h.radiusRatio, h.minRadius, h.maxRadius);
    return {
      id: h.id,
      x: bounds.left + h.nx * bounds.width,
      y: bounds.top + h.ny * bounds.height,
      radius,
      // Slightly forgiving hitbox inside the jagged polygon tips
      hitRadius: radius * 0.84,
      rotationSpeed: h.rotationSpeed,
      vertices: createRockVertices(h.seed, 10, 1, 0.16),
      innerVertices: createRockVertices(h.seed + 0.7, 7, 0.56, 0.18),
    };
  });

  return { spawn, goal, hazards };
}
