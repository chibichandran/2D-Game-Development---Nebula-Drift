import { CurrentZone } from './currents';
import { HazardKind, PlayBounds, SCORING_RULES } from './types';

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
  /** Deterministic seed for asteroid polygon facets or pulse phase */
  seed: number;
  /** Slow ambient tumble/spin speed (rad/s) */
  rotationSpeed: number;
  /** Visual hazard type; defaults to 'asteroid' */
  kind?: HazardKind;
}

export interface ShiftingBarrierSpec {
  id: string;
  /** Endpoint A center in normalized PlayBounds (0..1) */
  ax: number;
  ay: number;
  /** Endpoint B center in normalized PlayBounds (0..1) */
  bx: number;
  by: number;
  /** Width as fraction of arena width (clamped by min/max) */
  widthRatio: number;
  minWidth: number;
  maxWidth: number;
  /** Height as fraction of arena height (clamped by min/max) */
  heightRatio: number;
  minHeight: number;
  maxHeight: number;
  /** Full round-trip cycle duration (A -> B -> A) in seconds */
  cycleDuration: number;
  /** Starting time offset in seconds for readable counter-phasing */
  phaseOffset: number;
  /** Axis orientation purely for inner panel rib styling */
  orientation: 'vertical' | 'horizontal';
}

export type BarrierPhase = 'hold' | 'telegraph' | 'moving';

export interface ResolvedShiftingBarrier {
  id: string;
  /** Current center position in CSS pixels */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Endpoint coordinates for rendering the subtle guide rail track */
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** Normalized direction vector pointing toward the next endpoint */
  dirX: number;
  dirY: number;
  phase: BarrierPhase;
  /** 0..1 intensity pulse during telegraph or active slide */
  motionIntensity: number;
  orientation: 'vertical' | 'horizontal';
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
  number: 1 | 2;
  title: string;
  objective: string;
  /** Countdown time limit in seconds, or null when the level is untimed */
  timeLimitSeconds: number | null;
  /** Base points awarded once upon completing the level */
  baseScore: number;
  spawn: PointSpec;
  goal: GoalSpec;
  hazards: readonly HazardSpec[];
  shiftingBarriers: readonly ShiftingBarrierSpec[];
  currents: readonly CurrentZone[];
}

export interface ResolvedHazard {
  id: string;
  kind: HazardKind;
  x: number;
  y: number;
  radius: number;
  hitRadius: number;
  rotationSpeed: number;
  seed: number;
  /** Unit-radius polygon vertices for crisp, consistent rock silhouettes */
  vertices: ReadonlyArray<{ x: number; y: number }>;
  /** Inner facet highlight vertices */
  innerVertices: ReadonlyArray<{ x: number; y: number }>;
}

export interface ResolvedLevelGeometry {
  spawn: { x: number; y: number; padRadius: number };
  goal: { x: number; y: number; radius: number; hitRadius: number };
  hazards: ResolvedHazard[];
  barriers: ResolvedShiftingBarrier[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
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
 * Computes deterministic hold -> telegraph -> smooth slide progress for a shifting barrier.
 * Guarantees predictable, learnable timing with clear advance warning before motion starts.
 */
function evaluateBarrierCycle(
  elapsed: number,
  cycleDuration: number,
  phaseOffset: number
): {
  /** 0 = at endpoint A, 1 = at endpoint B */
  t: number;
  /** +1 when next movement is A->B, -1 when B->A */
  direction: 1 | -1;
  phase: BarrierPhase;
  motionIntensity: number;
} {
  const safeDuration = Math.max(1, cycleDuration);
  const half = safeDuration * 0.5;
  const wrapped = (((elapsed + phaseOffset) % safeDuration) + safeDuration) % safeDuration;
  const forward = wrapped < half;
  const localU = (forward ? wrapped : wrapped - half) / half; // 0..1 within one leg

  const holdEnd = 0.3;
  const telegraphEnd = 0.5;

  let legProgress = 0;
  let phase: BarrierPhase = 'hold';
  let motionIntensity = 0;

  if (localU < holdEnd) {
    legProgress = 0;
    phase = 'hold';
    motionIntensity = 0;
  } else if (localU < telegraphEnd) {
    legProgress = 0;
    phase = 'telegraph';
    const warnU = (localU - holdEnd) / (telegraphEnd - holdEnd);
    motionIntensity = 0.35 + 0.65 * Math.abs(Math.sin(warnU * Math.PI * 3));
  } else {
    const moveU = (localU - telegraphEnd) / (1 - telegraphEnd);
    legProgress = smoothstep(moveU);
    phase = 'moving';
    // Brightest at peak sliding speed in middle of transition
    motionIntensity = 0.45 + 0.55 * Math.sin(moveU * Math.PI);
  }

  return {
    t: forward ? legProgress : 1 - legProgress,
    direction: forward ? 1 : -1,
    phase,
    motionIntensity,
  };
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
  timeLimitSeconds: null,
  baseScore: SCORING_RULES.level1ClearPoints,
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
  shiftingBarriers: [],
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
 * Official Level 2 — Shifting Corridor.
 * Introduces predictable shifting orbital bulkheads along visible guide rails,
 * paired with stronger (yet fair) invisible nebula currents.
 */
export const LEVEL_2: LevelDefinition = {
  number: 2,
  title: 'Shifting Corridor',
  objective: 'Reach the exit beacon before the countdown expires.',
  timeLimitSeconds: 30,
  baseScore: SCORING_RULES.level2ClearPoints,
  spawn: { nx: 0.09, ny: 0.5 },
  goal: {
    nx: 0.91,
    ny: 0.5,
    radiusRatio: 0.054,
    minRadius: 25,
    maxRadius: 36,
  },
  hazards: [
    {
      id: 'l2-rock-entry-low',
      nx: 0.21,
      ny: 0.81,
      radiusRatio: 0.048,
      minRadius: 17,
      maxRadius: 30,
      seed: 3.1,
      rotationSpeed: -0.08,
    },
    {
      id: 'l2-rock-mid-top',
      nx: 0.52,
      ny: 0.16,
      radiusRatio: 0.046,
      minRadius: 17,
      maxRadius: 28,
      seed: 5.2,
      rotationSpeed: 0.09,
    },
    {
      id: 'l2-rock-exit-low',
      nx: 0.83,
      ny: 0.84,
      radiusRatio: 0.046,
      minRadius: 16,
      maxRadius: 28,
      seed: 7.4,
      rotationSpeed: -0.07,
    },
    // Volatile crimson plasma anomalies (distinct from slate asteroids & amber shifting gates)
    {
      id: 'l2-plasma-entry-high',
      nx: 0.21,
      ny: 0.22,
      radiusRatio: 0.04,
      minRadius: 16,
      maxRadius: 24,
      seed: 1.9,
      rotationSpeed: 0.55,
      kind: 'plasma',
    },
    {
      id: 'l2-plasma-mid-low',
      nx: 0.52,
      ny: 0.84,
      radiusRatio: 0.04,
      minRadius: 16,
      maxRadius: 24,
      seed: 3.7,
      rotationSpeed: -0.62,
      kind: 'plasma',
    },
    {
      id: 'l2-plasma-exit-high',
      nx: 0.82,
      ny: 0.23,
      radiusRatio: 0.04,
      minRadius: 16,
      maxRadius: 24,
      seed: 5.9,
      rotationSpeed: 0.58,
      kind: 'plasma',
    },
  ],
  shiftingBarriers: [
    {
      id: 'l2-gate-alpha',
      ax: 0.31,
      ay: 0.25,
      bx: 0.31,
      by: 0.74,
      widthRatio: 0.018,
      minWidth: 14,
      maxWidth: 20,
      heightRatio: 0.32,
      minHeight: 74,
      maxHeight: 200,
      cycleDuration: 6.4,
      phaseOffset: 0,
      orientation: 'vertical',
    },
    {
      id: 'l2-baffle-beta',
      ax: 0.45,
      ay: 0.52,
      bx: 0.57,
      by: 0.52,
      widthRatio: 0.13,
      minWidth: 52,
      maxWidth: 165,
      heightRatio: 0.03,
      minHeight: 14,
      maxHeight: 20,
      cycleDuration: 7.2,
      phaseOffset: 1.8,
      orientation: 'horizontal',
    },
    {
      id: 'l2-gate-gamma',
      ax: 0.715,
      ay: 0.73,
      bx: 0.715,
      by: 0.26,
      widthRatio: 0.018,
      minWidth: 14,
      maxWidth: 20,
      heightRatio: 0.32,
      minHeight: 74,
      maxHeight: 200,
      cycleDuration: 6.4,
      phaseOffset: 1.5,
      orientation: 'vertical',
    },
  ],
  currents: [
    {
      id: 'l2-entry-push',
      nx: 0.22,
      ny: 0.42,
      rx: 0.085,
      ry: 0.18,
      rotation: 0.12,
      flowAngle: 0.42, // Drifts down-right approaching Gate Alpha
      strength: 210,
      tint: 'cyan',
    },
    {
      id: 'l2-mid-shear-up',
      nx: 0.48,
      ny: 0.35,
      rx: 0.11,
      ry: 0.13,
      rotation: -0.15,
      flowAngle: -0.62, // Upward cross-current above central baffle
      strength: 225,
      tint: 'violet',
    },
    {
      id: 'l2-mid-shear-down',
      nx: 0.56,
      ny: 0.74,
      rx: 0.12,
      ry: 0.13,
      rotation: 0.08,
      flowAngle: 0.14, // Fast rightward slipstream under central baffle
      strength: 220,
      tint: 'blue',
    },
    {
      id: 'l2-exit-eddy',
      nx: 0.82,
      ny: 0.48,
      rx: 0.075,
      ry: 0.2,
      rotation: -0.1,
      flowAngle: -0.88, // Diagonal upward cross-drift before the exit beacon (fair clearance from plasma)
      strength: 205,
      tint: 'violet',
    },
  ],
};

export const LEVELS: Record<1 | 2, LevelDefinition> = {
  1: LEVEL_1,
  2: LEVEL_2,
};

export function getLevelByNumber(levelNumber: 1 | 2): LevelDefinition {
  return LEVELS[levelNumber];
}

/**
 * Resolves a normalized LevelDefinition into CSS-pixel coordinates for the active PlayBounds
 * at a given gameplayElapsed timestamp.
 */
export function resolveLevelGeometry(
  level: LevelDefinition,
  bounds: PlayBounds,
  elapsed = 0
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
    const kind: HazardKind = h.kind ?? 'asteroid';
    const radius = clamp(minDim * h.radiusRatio, h.minRadius, h.maxRadius);
    return {
      id: h.id,
      kind,
      x: bounds.left + h.nx * bounds.width,
      y: bounds.top + h.ny * bounds.height,
      radius,
      // Slightly forgiving hitbox inside the outer visual rim
      hitRadius: radius * (kind === 'plasma' ? 0.82 : 0.84),
      rotationSpeed: h.rotationSpeed,
      seed: h.seed,
      vertices: createRockVertices(h.seed, 10, 1, 0.16),
      innerVertices: createRockVertices(h.seed + 0.7, 7, 0.56, 0.18),
    };
  });

  const barriers: ResolvedShiftingBarrier[] = level.shiftingBarriers.map((b) => {
    const width = clamp(bounds.width * b.widthRatio, b.minWidth, b.maxWidth);
    const height = clamp(bounds.height * b.heightRatio, b.minHeight, b.maxHeight);
    const ax = bounds.left + b.ax * bounds.width;
    const ay = bounds.top + b.ay * bounds.height;
    const bx = bounds.left + b.bx * bounds.width;
    const by = bounds.top + b.by * bounds.height;
    const state = evaluateBarrierCycle(elapsed, b.cycleDuration, b.phaseOffset);

    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.hypot(dx, dy) || 1;

    return {
      id: b.id,
      x: ax + dx * state.t,
      y: ay + dy * state.t,
      width,
      height,
      ax,
      ay,
      bx,
      by,
      dirX: (dx / dist) * state.direction,
      dirY: (dy / dist) * state.direction,
      phase: state.phase,
      motionIntensity: state.motionIntensity,
      orientation: b.orientation,
    };
  });

  return { spawn, goal, hazards, barriers };
}

/**
 * Updates only the dynamic positions/phases of shifting barriers in place each frame
 * without reallocating static asteroid vertex arrays.
 */
export function updateShiftingBarriers(
  level: LevelDefinition,
  geometry: ResolvedLevelGeometry,
  elapsed: number
): void {
  for (let i = 0; i < level.shiftingBarriers.length; i++) {
    const spec = level.shiftingBarriers[i];
    const resolved = geometry.barriers[i];
    if (!resolved) continue;

    const state = evaluateBarrierCycle(elapsed, spec.cycleDuration, spec.phaseOffset);
    const dx = resolved.bx - resolved.ax;
    const dy = resolved.by - resolved.ay;
    const dist = Math.hypot(dx, dy) || 1;

    resolved.x = resolved.ax + dx * state.t;
    resolved.y = resolved.ay + dy * state.t;
    resolved.dirX = (dx / dist) * state.direction;
    resolved.dirY = (dy / dist) * state.direction;
    resolved.phase = state.phase;
    resolved.motionIntensity = state.motionIntensity;
  }
}
