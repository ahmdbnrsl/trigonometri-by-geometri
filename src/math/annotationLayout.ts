export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface CandidateSpec {
  /** Stable semantic key for hysteresis (e.g. "below-mid", "outside-right", "leader-ne") */
  key: string;
  cx: number;
  cy: number;
  /** Lower is better when there are no collisions */
  preferredPenalty: number;
  /** Force a subtle leader line if this candidate is chosen */
  needsLeader?: boolean;
  /** Optional custom anchor point for the leader line origin */
  leaderAnchor?: Point;
}

export interface AnnotationSpec {
  id: string;
  /** Higher priority annotations are placed first and keep their preferred slots */
  priority: number;
  width: number;
  height: number;
  anchor: Point;
  candidates: CandidateSpec[];
  /** Allow automatic leader line when displaced beyond leaderThreshold from anchor */
  allowLeaderLine?: boolean;
  /** Distance from anchor to placed rect edge above which a leader line is shown */
  leaderThreshold?: number;
}

export type ObstacleSpec =
  | {
      kind: 'rect';
      rect: Rect;
      weight: number;
      padding?: number;
    }
  | {
      kind: 'segment';
      segment: Segment;
      weight: number;
      margin?: number;
    }
  | {
      kind: 'circle';
      cx: number;
      cy: number;
      r: number;
      weight: number;
      margin?: number;
    };

export interface PlacedAnnotation {
  id: string;
  cx: number;
  cy: number;
  rect: Rect;
  candidateKey: string;
  needsLeader: boolean;
  leaderFrom: Point;
  leaderTo: Point;
  /** Number of hard label-label overlaps remaining (0 in collision-free layouts) */
  overlapCount: number;
}

export interface SolveLayoutOptions {
  /** Minimum clearance in SVG units between placed annotation boxes */
  padding?: number;
  /** Map of annotation id -> previous candidate key for smooth drag/scrub stability */
  prevPlacements?: ReadonlyMap<string, string>;
  /** Score bonus for retaining previous collision-free candidate key */
  hysteresisBonus?: number;
  /** Margin from outer bounds edge */
  boundMargin?: number;
  /** Automatically search fallback offsets if all supplied candidates collide */
  enableFallbackSearch?: boolean;
}

export function rectFromCenter(cx: number, cy: number, width: number, height: number): Rect {
  return {
    x: cx - width / 2,
    y: cy - height / 2,
    width,
    height,
  };
}

export function clampCenterToBounds(
  cx: number,
  cy: number,
  width: number,
  height: number,
  bounds: Rect,
  margin = 4
): Point {
  const minX = bounds.x + margin + width / 2;
  const maxX = bounds.x + bounds.width - margin - width / 2;
  const minY = bounds.y + margin + height / 2;
  const maxY = bounds.y + bounds.height - margin - height / 2;

  const clampedX = minX <= maxX ? Math.max(minX, Math.min(maxX, cx)) : bounds.x + bounds.width / 2;
  const clampedY = minY <= maxY ? Math.max(minY, Math.min(maxY, cy)) : bounds.y + bounds.height / 2;
  return { x: clampedX, y: clampedY };
}

export function rectsOverlap(a: Rect, b: Rect, padding = 0): boolean {
  return (
    a.x - padding < b.x + b.width &&
    a.x + a.width + padding > b.x &&
    a.y - padding < b.y + b.height &&
    a.y + a.height + padding > b.y
  );
}

export function rectOverlapArea(a: Rect, b: Rect, padding = 0): number {
  const xOverlap =
    Math.min(a.x + a.width + padding / 2, b.x + b.width + padding / 2) -
    Math.max(a.x - padding / 2, b.x - padding / 2);
  if (xOverlap <= 0) return 0;

  const yOverlap =
    Math.min(a.y + a.height + padding / 2, b.y + b.height + padding / 2) -
    Math.max(a.y - padding / 2, b.y - padding / 2);
  if (yOverlap <= 0) return 0;

  return xOverlap * yOverlap;
}

/** Exact Liang-Barsky segment vs expanded AABB intersection test */
export function rectIntersectsSegment(rect: Rect, seg: Segment, margin = 0): boolean {
  const minX = rect.x - margin;
  const maxX = rect.x + rect.width + margin;
  const minY = rect.y - margin;
  const maxY = rect.y + rect.height + margin;

  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;

  let t0 = 0;
  let t1 = 1;

  const p = [-dx, dx, -dy, dy];
  const q = [seg.x1 - minX, maxX - seg.x1, seg.y1 - minY, maxY - seg.y1];

  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-9) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }

  return t0 <= t1;
}

export function rectIntersectsCircle(
  rect: Rect,
  cx: number,
  cy: number,
  r: number,
  margin = 0
): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const effectiveR = r + margin;
  return dx * dx + dy * dy < effectiveR * effectiveR;
}

/** Shortest Euclidean distance from a point to an axis-aligned rectangle (0 if inside) */
export function distancePointToRect(p: Point, rect: Rect): number {
  const dx = Math.max(rect.x - p.x, 0, p.x - (rect.x + rect.width));
  const dy = Math.max(rect.y - p.y, 0, p.y - (rect.y + rect.height));
  return Math.hypot(dx, dy);
}

/**
 * Computes the cleanest attachment point on the perimeter of `rect` facing `from`,
 * so leader lines terminate neatly at the badge edge rather than entering the text.
 */
export function closestPointOnRectPerimeter(from: Point, rect: Rect): Point {
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  const dx = from.x - cx;
  const dy = from.y - cy;

  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) {
    return { x: cx, y: rect.y };
  }

  const hw = rect.width / 2;
  const hh = rect.height / 2;
  const scaleX = Math.abs(dx) > 1e-6 ? hw / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 1e-6 ? hh / Math.abs(dy) : Infinity;
  const scale = Math.min(scaleX, scaleY);

  return {
    x: cx + dx * scale,
    y: cy + dy * scale,
  };
}

/**
 * Accurate character-class SVG text width estimator so collision bounding boxes
 * closely match rendered glyph metrics across math serif and monospace fonts.
 */
export function estimateSvgTextWidth(text: string, fontSize: number, isMono = false): number {
  if (!text) return 0;
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (isMono) {
      if (ch === ' ') total += 0.4;
      else if (ch === '.' || ch === ',') total += 0.45;
      else total += 0.63;
    } else {
      if (ch === ' ') {
        total += 0.26;
      } else if (ch === '.' || ch === ',' || ch === 'i' || ch === 'l' || ch === '1' || ch === '₁') {
        total += 0.36;
      } else if (
        ch === 'm' ||
        ch === 'w' ||
        ch === 'M' ||
        ch === 'W' ||
        ch === 'S' ||
        ch === 'D' ||
        ch === 'P' ||
        ch === 'Q' ||
        ch === 'K' ||
        ch === 'π' ||
        ch === '√' ||
        ch === 'θ' ||
        ch === 'α'
      ) {
        total += 0.68;
      } else if (ch === '=' || ch === '≈' || ch === '−' || ch === '+') {
        total += 0.62;
      } else {
        total += 0.56;
      }
    }
  }
  return total * fontSize;
}

/**
 * Pure, deterministic collision-aware placement solver for mathematical SVG annotations.
 * Evaluates candidate positions in descending priority order against already-placed labels,
 * protected geometric obstacles (points, ticks, axis labels, segments, arcs), and SVG bounds.
 */
export function solveAnnotationLayout(
  annotations: readonly AnnotationSpec[],
  obstacles: readonly ObstacleSpec[],
  bounds: Rect,
  options: SolveLayoutOptions = {}
): Map<string, PlacedAnnotation> {
  const padding = options.padding ?? 5;
  const prevPlacements = options.prevPlacements;
  const hysteresisBonus = options.hysteresisBonus ?? 18;
  const boundMargin = options.boundMargin ?? 4;
  const enableFallbackSearch = options.enableFallbackSearch ?? true;

  const sorted = [...annotations].sort((a, b) => b.priority - a.priority);
  const placedRects: Rect[] = [];
  const result = new Map<string, PlacedAnnotation>();

  const scoreCandidate = (
    spec: AnnotationSpec,
    cand: CandidateSpec
  ): {
    score: number;
    cx: number;
    cy: number;
    rect: Rect;
    hardOverlapCount: number;
    obstacleHits: number;
  } => {
    const clamped = clampCenterToBounds(
      cand.cx,
      cand.cy,
      spec.width,
      spec.height,
      bounds,
      boundMargin
    );
    const clampDist = Math.hypot(clamped.x - cand.cx, clamped.y - cand.cy);
    const rect = rectFromCenter(clamped.x, clamped.y, spec.width, spec.height);

    let score = cand.preferredPenalty + clampDist * 2.5;
    let hardOverlapCount = 0;
    let obstacleHits = 0;

    // 1. Strict penalty against already-placed higher-priority annotations
    for (let i = 0; i < placedRects.length; i++) {
      const other = placedRects[i];
      if (rectsOverlap(rect, other, padding)) {
        hardOverlapCount++;
        const area = rectOverlapArea(rect, other, padding);
        score += 1_000_000 + area * 2000;
      }
    }

    // 2. Penalties against protected geometric obstacles
    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      if (obs.kind === 'rect') {
        const obsPad = obs.padding ?? 3;
        if (rectsOverlap(rect, obs.rect, obsPad)) {
          const area = rectOverlapArea(rect, obs.rect, obsPad);
          score += obs.weight * (1 + area * 0.08);
          if (obs.weight >= 1000) obstacleHits++;
        }
      } else if (obs.kind === 'circle') {
        if (rectIntersectsCircle(rect, obs.cx, obs.cy, obs.r, obs.margin ?? 3)) {
          score += obs.weight;
          if (obs.weight >= 1000) obstacleHits++;
        }
      } else if (obs.kind === 'segment') {
        if (rectIntersectsSegment(rect, obs.segment, obs.margin ?? 2)) {
          score += obs.weight;
        }
      }
    }

    // 3. Hysteresis bonus to keep previous valid placement stable during dragging/scrubbing
    if (
      prevPlacements &&
      hardOverlapCount === 0 &&
      obstacleHits === 0 &&
      prevPlacements.get(spec.id) === cand.key
    ) {
      score -= hysteresisBonus;
    }

    return {
      score,
      cx: clamped.x,
      cy: clamped.y,
      rect,
      hardOverlapCount,
      obstacleHits,
    };
  };

  for (const spec of sorted) {
    let bestCand: CandidateSpec | null = null;
    let bestEval: ReturnType<typeof scoreCandidate> | null = null;

    const candidates =
      spec.candidates.length > 0
        ? spec.candidates
        : [{ key: 'anchor', cx: spec.anchor.x, cy: spec.anchor.y, preferredPenalty: 0 }];

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const evaluated = scoreCandidate(spec, cand);
      if (!bestEval || evaluated.score < bestEval.score) {
        bestEval = evaluated;
        bestCand = cand;
      }
    }

    // If all authored candidates collided with a higher-priority label or critical obstacle,
    // search concentric rings around the anchor for a guaranteed clean slot with leader line.
    if (
      enableFallbackSearch &&
      bestEval &&
      (bestEval.hardOverlapCount > 0 || bestEval.obstacleHits > 0)
    ) {
      const radii = [36, 56, 78, 102, 128];
      const angleSteps = 16;
      for (let rIdx = 0; rIdx < radii.length; rIdx++) {
        const radius = radii[rIdx];
        for (let aIdx = 0; aIdx < angleSteps; aIdx++) {
          const theta = (aIdx / angleSteps) * Math.PI * 2;
          const fbCand: CandidateSpec = {
            key: `fb-${rIdx}-${aIdx}`,
            cx: spec.anchor.x + Math.cos(theta) * radius,
            cy: spec.anchor.y + Math.sin(theta) * radius,
            preferredPenalty: 60 + radius * 0.45,
            needsLeader: true,
          };
          const evaluated = scoreCandidate(spec, fbCand);
          if (evaluated.score < bestEval.score) {
            bestEval = evaluated;
            bestCand = fbCand;
          }
        }
        if (bestEval.hardOverlapCount === 0 && bestEval.obstacleHits === 0) {
          break;
        }
      }
    }

    const chosenCand = bestCand ?? candidates[0];
    const chosenEval = bestEval ?? scoreCandidate(spec, chosenCand);

    placedRects.push(chosenEval.rect);

    const leaderFrom = chosenCand.leaderAnchor ?? spec.anchor;
    const distToEdge = distancePointToRect(leaderFrom, chosenEval.rect);
    const threshold = spec.leaderThreshold ?? 18;
    const needsLeader = Boolean(
      spec.allowLeaderLine && (chosenCand.needsLeader || distToEdge > threshold)
    );
    const leaderTo = closestPointOnRectPerimeter(leaderFrom, chosenEval.rect);

    result.set(spec.id, {
      id: spec.id,
      cx: chosenEval.cx,
      cy: chosenEval.cy,
      rect: chosenEval.rect,
      candidateKey: chosenCand.key,
      needsLeader,
      leaderFrom,
      leaderTo,
      overlapCount: chosenEval.hardOverlapCount,
    });
  }

  return result;
}
