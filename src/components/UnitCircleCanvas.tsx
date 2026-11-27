import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TrigMode, TrigState } from '../math/trigMath';
import { AngleUnit, formatAnglePlain } from '../math/radianMath';
import {
  AnnotationSpec,
  CandidateSpec,
  estimateSvgTextWidth,
  ObstacleSpec,
  rectFromCenter,
  solveAnnotationLayout,
} from '../math/annotationLayout';
import { VisualizationSettingsState } from '../types';
import {
  MathCoordPair,
  MathFraction,
  measureSvgRadianBadge,
  measureSvgSymbolicBadge,
  RadianExpr,
  SvgRadianBadge,
  SvgSymbolicBadge,
} from './MathDisplay';

interface UnitCircleCanvasProps {
  state: TrigState;
  mode: TrigMode;
  angleUnit: AngleUnit;
  settings: VisualizationSettingsState;
  isDark: boolean;
  onAngleChange: (newDeg: number) => void;
}

const VIEW_SIZE = 520;
const CENTER = VIEW_SIZE / 2;
const UNIT_R = 190; // Maximized unit circle radius inside 520×520 viewBox for crisp mobile legibility

const ALL_TICKS = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1] as const;
const COMPACT_TICKS = new Set([-1, -0.5, 0, 0.5, 1]);

function toSvgX(mathX: number): number {
  return CENTER + mathX * UNIT_R;
}

function toSvgY(mathY: number): number {
  return CENTER - mathY * UNIT_R;
}

/** Creates an SVG arc path centered at CENTER, starting at startDeg and sweeping counterclockwise to endDeg */
function describeAngleArc(
  radius: number,
  startDeg: number,
  endDeg: number,
  counterClockwise = true
): string {
  // Full 360° (2π) circle arc needs two 180° arcs — checked before modulo so 360° ≠ 0°
  if (Math.abs(endDeg - startDeg) >= 360 - 1e-6) {
    const x1 = CENTER + radius;
    const y1 = CENTER;
    const x2 = CENTER - radius;
    const y2 = CENTER;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 1 0 ${x2} ${y2} A ${radius} ${radius} 0 1 0 ${x1} ${y1}`;
  }

  const sweep = counterClockwise
    ? ((endDeg - startDeg) % 360 + 360) % 360
    : ((startDeg - endDeg) % 360 + 360) % 360;

  if (sweep < 1e-6) return '';

  const startRad = (startDeg * Math.PI) / 180;
  const endRad = (endDeg * Math.PI) / 180;

  const x1 = CENTER + radius * Math.cos(startRad);
  const y1 = CENTER - radius * Math.sin(startRad);
  const x2 = CENTER + radius * Math.cos(endRad);
  const y2 = CENTER - radius * Math.sin(endRad);
  const largeArcFlag = sweep > 180 ? 1 : 0;
  const sweepFlag = counterClockwise ? 0 : 1; // SVG y points down, so CCW math = sweepFlag 0

  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} ${sweepFlag} ${x2} ${y2}`;
}

function formatTickLabel(val: number): string {
  if (val === 0) return '0';
  const absStr = String(Math.abs(val));
  return val < 0 ? `−${absStr}` : absStr;
}

export function UnitCircleCanvas({
  state,
  mode,
  angleUnit,
  settings,
  isDark,
  onAngleChange,
}: UnitCircleCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prevPlacementsRef = useRef<Map<string, string>>(new Map());
  const [isDragging, setIsDragging] = useState(false);
  const [isCompact, setIsCompact] = useState<boolean>(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let frameId: number | null = null;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (!w || w <= 0) return;
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        frameId = null;
        setIsCompact((prev) => {
          if (prev && w > 416) return false;
          if (!prev && w < 404) return true;
          return prev;
        });
      });
    });
    observer.observe(el);
    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId);
      observer.disconnect();
    };
  }, []);

  // Consistent color tokens tuned for WCAG AA contrast in both Light and Dark modes
  const colors = isDark
    ? {
        bg: '#0F172A',
        grid: '#1E293B',
        gridMajor: '#334155',
        axis: '#64748B',
        axisText: '#94A3B8',
        quadrantText: '#334155',
        circle: '#475569',
        cos: '#FB923C', // orange
        sin: '#4ADE80', // green
        hyp: '#60A5FA', // blue
        theta: '#A78BFA', // purple
        alpha: '#FBBF24', // amber
        arc: '#2DD4BF', // teal (distinct arc length color)
        refFill: 'rgba(251, 191, 36, 0.08)',
        refStroke: 'rgba(251, 191, 36, 0.55)',
        guideLine: 'rgba(148, 163, 184, 0.45)',
        triFill: 'rgba(96, 165, 250, 0.10)',
        pointRing: '#0F172A',
        badgeBg: 'rgba(15, 23, 42, 0.92)',
        badgeStroke: '#334155',
        rightAngle: '#94A3B8',
      }
    : {
        bg: '#FFFFFF',
        grid: '#F1F5F9',
        gridMajor: '#E2E8F0',
        axis: '#64748B',
        axisText: '#475569',
        quadrantText: '#CBD5E1',
        circle: '#94A3B8',
        cos: '#EA580C', // orange
        sin: '#16A34A', // green
        hyp: '#2563EB', // blue
        theta: '#7C3AED', // purple
        alpha: '#D97706', // amber
        arc: '#0D9488', // teal (distinct arc length color)
        refFill: 'rgba(217, 119, 6, 0.07)',
        refStroke: 'rgba(217, 119, 6, 0.55)',
        guideLine: 'rgba(100, 116, 139, 0.48)',
        triFill: 'rgba(37, 99, 235, 0.07)',
        pointRing: '#FFFFFF',
        badgeBg: 'rgba(255, 255, 255, 0.94)',
        badgeStroke: '#CBD5E1',
        rightAngle: '#64748B',
      };

  const updateAngleFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const svgX = ((clientX - rect.left) / rect.width) * VIEW_SIZE;
      const svgY = ((clientY - rect.top) / rect.height) * VIEW_SIZE;
      const dx = svgX - CENTER;
      const dy = CENTER - svgY; // Math y points up

      if (Math.hypot(dx, dy) < 8) return;

      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      const rounded = Math.round(deg) % 360;
      onAngleChange(rounded);
    },
    [onAngleChange]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    updateAngleFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  const px = toSvgX(state.x);
  const py = toSvgY(state.y);
  const qx = toSvgX(state.x);
  const qy = toSvgY(0);

  // Reference triangle coordinates in Quadrant I
  const refX = toSvgX(state.sideX);
  const refY = toSvgY(state.sideY);
  const showRefTri =
    settings.showReferenceTriangle && !state.isAxisAngle && state.quadrant !== 'I';

  // Side emphasis based on selected mode (Sinus, Cosinus, Tangen)
  const sinHighlighted = mode === 'sin' || mode === 'tan';
  const cosHighlighted = mode === 'cos' || mode === 'tan';
  const hypHighlighted = mode === 'sin' || mode === 'cos';

  const sinOpacity = sinHighlighted ? 1 : 0.28;
  const cosOpacity = cosHighlighted ? 1 : 0.28;
  const hypOpacity = hypHighlighted ? 1 : 0.28;

  const sinStrokeW = sinHighlighted ? 3.5 : 2;
  const cosStrokeW = cosHighlighted ? 3.5 : 2;
  const hypStrokeW = hypHighlighted ? 3.2 : 2;

  // Non-degenerate triangle check
  const hasTriangle = !state.isAxisAngle && state.sideX > 0.015 && state.sideY > 0.015;
  const canShowRightAngle = hasTriangle && state.sideX * UNIT_R >= 16 && state.sideY * UNIT_R >= 16;

  // Right angle marker path at Q(qx, qy)
  const raSize = Math.min(13, state.sideX * UNIT_R * 0.35, state.sideY * UNIT_R * 0.35);
  const raDirX = state.x >= 0 ? -1 : 1; // Towards origin O
  const raDirY = state.y >= 0 ? -1 : 1; // Towards P (SVG y up is -1)
  const rightAnglePath = canShowRightAngle
    ? `M ${qx + raDirX * raSize} ${qy} L ${qx + raDirX * raSize} ${qy + raDirY * raSize} L ${qx} ${qy + raDirY * raSize}`
    : '';

  // Main angle arc θ (counterclockwise from 0°)
  const mainArcR = 34;
  const mainArcPath =
    settings.showMainAngleArc && state.angleDeg > 0
      ? describeAngleArc(mainArcR, 0, state.angleDeg, true)
      : '';
  const mainMidDeg = state.angleDeg === 360 ? 45 : state.angleDeg / 2;

  // Reference angle arc α (between terminal side and nearest horizontal axis)
  const refArcR = 52;
  let refArcPath = '';
  let refMidDeg = 0;
  let refStartDeg = 0;
  let refEndDeg = 0;
  if (settings.showReferenceAngleArc && !state.isAxisAngle) {
    if (state.quadrant === 'I') {
      // In Q1, θ = α; draw α slightly outside main arc so both arcs stay legible
      refStartDeg = 0;
      refEndDeg = state.angleDeg;
      refArcPath = describeAngleArc(refArcR, 0, state.angleDeg, true);
      refMidDeg = state.angleDeg / 2;
    } else if (state.quadrant === 'II') {
      refStartDeg = state.angleDeg;
      refEndDeg = 180;
      refArcPath = describeAngleArc(refArcR, state.angleDeg, 180, true);
      refMidDeg = (state.angleDeg + 180) / 2;
    } else if (state.quadrant === 'III') {
      refStartDeg = 180;
      refEndDeg = state.angleDeg;
      refArcPath = describeAngleArc(refArcR, 180, state.angleDeg, true);
      refMidDeg = (180 + state.angleDeg) / 2;
    } else if (state.quadrant === 'IV') {
      refStartDeg = state.angleDeg;
      refEndDeg = 360;
      refArcPath = describeAngleArc(refArcR, state.angleDeg, 360, true);
      refMidDeg = (state.angleDeg + 360) / 2;
    }
  }

  // Combine overlapping θ and α labels into a single "θ = α" annotation in Quadrant I
  const combineQ1AngleLabel =
    state.quadrant === 'I' && !state.isAxisAngle && Boolean(mainArcPath) && Boolean(refArcPath);

  // Highlighted arc length s along the unit circle (r = 1 -> s = θ rad)
  const arcLengthPath =
    settings.showArcLength && state.angleDeg > 0
      ? describeAngleArc(UNIT_R, 0, state.angleDeg, true)
      : '';

  const axisExtent = UNIT_R + 38;
  const angleAriaText = formatAnglePlain(state.angleDeg, angleUnit, { includeRadUnit: true });

  // Measure dynamic SVG badges accurately so collision bounds match rendered boxes
  const xBadgeMetrics = useMemo(
    () => measureSvgSymbolicBadge(state.cos, 11.5, settings.showExactValues, 'x = '),
    [state.cos, settings.showExactValues]
  );
  const yBadgeMetrics = useMemo(
    () => measureSvgSymbolicBadge(state.sin, 11.5, settings.showExactValues, 'y = '),
    [state.sin, settings.showExactValues]
  );
  const sBadgeMetrics = useMemo(
    () => measureSvgRadianBadge(state.angleRadSymbolic, 11.5, 's = '),
    [state.angleRadSymbolic]
  );

  // Dynamic collision-aware layout for all annotations inside the 520×520 unit circle
  const placedAnnotations = useMemo(() => {
    const bounds = { x: 0, y: 0, width: VIEW_SIZE, height: VIEW_SIZE };
    const obstacles: ObstacleSpec[] = [];

    // 1. Protected point markers (high weight — never covered by labels)
    obstacles.push({ kind: 'circle', cx: px, cy: py, r: 10.5, weight: 9000, margin: 4 });
    obstacles.push({ kind: 'circle', cx: CENTER, cy: CENTER, r: 5.5, weight: 5000, margin: 3 });
    if (hasTriangle) {
      obstacles.push({ kind: 'circle', cx: qx, cy: qy, r: 5, weight: 4500, margin: 3 });
    }
    if (showRefTri) {
      obstacles.push({ kind: 'circle', cx: refX, cy: refY, r: 6.5, weight: 4500, margin: 3 });
    }
    if (settings.showArcLength) {
      obstacles.push({ kind: 'circle', cx: CENTER + UNIT_R, cy: CENTER, r: 6, weight: 4500, margin: 3 });
    }

    // 2. Axis arrowheads & variable labels (x, -x, y, -y)
    obstacles.push(
      {
        kind: 'rect',
        rect: { x: CENTER + axisExtent - 10, y: CENTER - 11, width: 34, height: 22 },
        weight: 6500,
        padding: 3,
      },
      {
        kind: 'rect',
        rect: { x: CENTER - axisExtent - 28, y: CENTER - 11, width: 38, height: 22 },
        weight: 6500,
        padding: 3,
      },
      {
        kind: 'rect',
        rect: { x: CENTER - 12, y: CENTER - axisExtent - 25, width: 24, height: 35 },
        weight: 6500,
        padding: 3,
      },
      {
        kind: 'rect',
        rect: { x: CENTER - 14, y: CENTER + axisExtent - 10, width: 28, height: 36 },
        weight: 6500,
        padding: 3,
      }
    );

    // 3. Visible coordinate tick numeric labels & origin 0
    if (settings.showAxisNumbers) {
      for (const t of ALL_TICKS) {
        if (t === 0) continue;
        const isMajor = COMPACT_TICKS.has(t);
        if (isCompact && !isMajor) continue;
        const label = formatTickLabel(t);
        const fs = isMajor ? 11.5 : 9;
        const w = estimateSvgTextWidth(label, fs, true) + 4;
        const h = isMajor ? 14 : 11;
        const tx = toSvgX(t);
        const ty = toSvgY(t);
        const xTextY = CENTER + (isMajor ? 15 : 13.5);
        const yTextX = CENTER - (isMajor ? 11 : 10);
        const weight = isMajor ? 2400 : 1200;

        obstacles.push({
          kind: 'rect',
          rect: rectFromCenter(tx, xTextY, w, h),
          weight,
          padding: 2.5,
        });
        obstacles.push({
          kind: 'rect',
          rect: { x: yTextX - w, y: ty - h / 2, width: w, height: h },
          weight,
          padding: 2.5,
        });
      }
      // Origin "0"
      obstacles.push({
        kind: 'rect',
        rect: { x: CENTER - 20, y: CENTER + 6, width: 14, height: 14 },
        weight: 2200,
        padding: 2.5,
      });
    }

    // 4. Right angle square at Q
    if (canShowRightAngle) {
      const rx1 = Math.min(qx, qx + raDirX * raSize);
      const ry1 = Math.min(qy, qy + raDirY * raSize);
      obstacles.push({
        kind: 'rect',
        rect: { x: rx1, y: ry1, width: raSize, height: raSize },
        weight: 2000,
        padding: 2,
      });
    }

    // 5. Geometric segments (triangle sides / radius) — strong enough that badges step clear of legs
    if (hasTriangle) {
      obstacles.push(
        { kind: 'segment', segment: { x1: CENTER, y1: CENTER, x2: qx, y2: qy }, weight: 950, margin: 4 },
        { kind: 'segment', segment: { x1: qx, y1: qy, x2: px, y2: py }, weight: 950, margin: 4 },
        { kind: 'segment', segment: { x1: CENTER, y1: CENTER, x2: px, y2: py }, weight: 900, margin: 4 }
      );
    } else {
      obstacles.push({
        kind: 'segment',
        segment: { x1: CENTER, y1: CENTER, x2: px, y2: py },
        weight: 900,
        margin: 4,
      });
    }

    if (showRefTri) {
      obstacles.push(
        { kind: 'segment', segment: { x1: CENTER, y1: CENTER, x2: refX, y2: refY }, weight: 180, margin: 2 },
        { kind: 'segment', segment: { x1: refX, y1: CENTER, x2: refX, y2: refY }, weight: 180, margin: 2 }
      );
    }

    // 6. Arc stroke sample points so labels avoid sitting right on angle arcs or highlighted teal arc
    const pushArcSamples = (
      radius: number,
      startD: number,
      endD: number,
      stepD: number,
      weight: number,
      sampleR = 2.5
    ) => {
      const span = Math.max(0, endD - startD);
      if (span <= 0) return;
      const steps = Math.max(2, Math.ceil(span / stepD));
      for (let i = 1; i < steps; i++) {
        const d = startD + (span * i) / steps;
        const rRad = (d * Math.PI) / 180;
        obstacles.push({
          kind: 'circle',
          cx: CENTER + radius * Math.cos(rRad),
          cy: CENTER - radius * Math.sin(rRad),
          r: sampleR,
          weight,
          margin: 2.5,
        });
      }
    };

    if (mainArcPath && state.angleDeg > 0) {
      pushArcSamples(mainArcR, 0, Math.min(360, state.angleDeg), 15, 320, 2.5);
    }
    if (refArcPath && refEndDeg > refStartDeg) {
      pushArcSamples(refArcR, refStartDeg, refEndDeg, 14, 320, 2.5);
    }
    if (settings.showArcLength && state.angleDeg > 0) {
      pushArcSamples(UNIT_R, 0, Math.min(360, state.angleDeg), 8, 1250, 3.8);
    }

    // Build prioritized annotation specifications
    const specs: AnnotationSpec[] = [];
    const signX = state.x >= 0 ? 1 : -1;
    const signY = state.y >= 0 ? 1 : -1; // Math y sign (+1 = upper half / SVG y < CENTER)
    const oppSvgY = state.y >= 0 ? 1 : -1; // SVG y direction AWAY from triangle interior

    // --- Annotation 1: Point P label (Highest priority: 100) ---
    {
      const pCandidates: CandidateSpec[] = [
        {
          key: 'out-radial',
          cx: CENTER + (UNIT_R + 22) * Math.cos(state.angleRad),
          cy: CENTER - (UNIT_R + 22) * Math.sin(state.angleRad),
          preferredPenalty: 0,
        },
        {
          key: 'out-ccw-10',
          cx: CENTER + (UNIT_R + 22) * Math.cos(state.angleRad + 0.17),
          cy: CENTER - (UNIT_R + 22) * Math.sin(state.angleRad + 0.17),
          preferredPenalty: 5,
        },
        {
          key: 'out-cw-10',
          cx: CENTER + (UNIT_R + 22) * Math.cos(state.angleRad - 0.17),
          cy: CENTER - (UNIT_R + 22) * Math.sin(state.angleRad - 0.17),
          preferredPenalty: 5,
        },
        {
          key: 'out-ccw-18',
          cx: CENTER + (UNIT_R + 24) * Math.cos(state.angleRad + 0.31),
          cy: CENTER - (UNIT_R + 24) * Math.sin(state.angleRad + 0.31),
          preferredPenalty: 10,
        },
        {
          key: 'out-cw-18',
          cx: CENTER + (UNIT_R + 24) * Math.cos(state.angleRad - 0.31),
          cy: CENTER - (UNIT_R + 24) * Math.sin(state.angleRad - 0.31),
          preferredPenalty: 10,
        },
        {
          key: 'in-ccw',
          cx: CENTER + (UNIT_R - 20) * Math.cos(state.angleRad + 0.16),
          cy: CENTER - (UNIT_R - 20) * Math.sin(state.angleRad + 0.16),
          preferredPenalty: 16,
        },
        {
          key: 'in-cw',
          cx: CENTER + (UNIT_R - 20) * Math.cos(state.angleRad - 0.16),
          cy: CENTER - (UNIT_R - 20) * Math.sin(state.angleRad - 0.16),
          preferredPenalty: 16,
        },
      ];
      specs.push({
        id: 'P',
        priority: 100,
        width: 18,
        height: 18,
        anchor: { x: px, y: py },
        candidates: pCandidates,
        allowLeaderLine: false,
      });
    }

    // --- Annotation 2: Active & secondary side badges (y = sin θ, x = cos θ) ---
    if (hasTriangle && settings.showSideNames) {
      const yMid = (CENTER + py) / 2;
      const xMid = (CENTER + qx) / 2;
      const sideXPx = state.sideX * UNIT_R;
      const sideYPx = state.sideY * UNIT_R;
      const yHalfW = yBadgeMetrics.width / 2;
      const yHalfH = yBadgeMetrics.height / 2;
      const xHalfW = xBadgeMetrics.width / 2;
      const xHalfH = xBadgeMetrics.height / 2;

      const yPriority = mode === 'sin' || mode === 'tan' ? 94 : 76;
      const xPriority = mode === 'cos' || mode === 'tan' ? 94 : 76;

      const yCandidates: CandidateSpec[] = [
        {
          key: 'outside-mid',
          cx: qx + signX * (yHalfW + 14),
          cy: yMid,
          preferredPenalty: sideYPx < 34 ? 12 : 0,
        },
        {
          key: 'outside-shift-up',
          cx: qx + signX * (yHalfW + 14),
          cy: yMid - 20,
          preferredPenalty: 6,
        },
        {
          key: 'outside-shift-down',
          cx: qx + signX * (yHalfW + 14),
          cy: yMid + 20,
          preferredPenalty: 6,
        },
        {
          key: 'inside-mid',
          cx: qx - signX * (yHalfW + 14),
          cy: yMid,
          preferredPenalty: sideXPx > yBadgeMetrics.width + 26 ? 9 : 26,
        },
        {
          key: 'outside-away-axis',
          cx: qx + signX * (yHalfW + 16),
          cy: CENTER - signY * Math.max(40, sideYPx * 0.5 + yHalfH + 14),
          preferredPenalty: 14,
          needsLeader: sideYPx < 44,
        },
        {
          key: 'inward-above-p',
          cx: qx - signX * (yHalfW + 10),
          cy: py - signY * (yHalfH + 22),
          preferredPenalty: 16,
          needsLeader: true,
        },
        {
          key: 'opposite-axis-side',
          cx: qx - signX * 14,
          cy: CENTER + oppSvgY * (yHalfH + 34),
          preferredPenalty: 22,
          needsLeader: true,
        },
        {
          key: 'far-out-away',
          cx: qx + signX * (yHalfW + 26),
          cy: CENTER - signY * Math.max(58, sideYPx + 22),
          preferredPenalty: 24,
          needsLeader: true,
        },
      ];

      specs.push({
        id: 'side-y',
        priority: yPriority,
        width: yBadgeMetrics.width,
        height: yBadgeMetrics.height,
        anchor: { x: qx, y: yMid },
        candidates: yCandidates,
        allowLeaderLine: true,
        leaderThreshold: 22,
      });

      const xCandidates: CandidateSpec[] = [
        // When y >= 0, oppSvgY = +1 (below x-axis); place below tick numbers (CENTER + 15) at CENTER + 37
        // When y < 0, oppSvgY = -1 (above x-axis); no x-tick numbers above axis so CENTER - 24 is clean
        {
          key: 'opp-mid',
          cx: xMid,
          cy: CENTER + oppSvgY * (oppSvgY > 0 ? xHalfH + 26 : xHalfH + 14),
          preferredPenalty: sideXPx < 48 ? 10 : 0,
        },
        {
          key: 'opp-mid-far',
          cx: xMid,
          cy: CENTER + oppSvgY * (xHalfH + 38),
          preferredPenalty: 7,
        },
        {
          key: 'opp-shift-out',
          cx: CENTER + signX * Math.max(xHalfW + 28, sideXPx * 0.65),
          cy: CENTER + oppSvgY * (oppSvgY > 0 ? xHalfH + 28 : xHalfH + 16),
          preferredPenalty: 11,
          needsLeader: sideXPx < 46,
        },
        {
          key: 'opp-shift-far-out',
          cx: CENTER + signX * Math.max(xHalfW + 46, sideXPx + 18),
          cy: CENTER + oppSvgY * (xHalfH + 38),
          preferredPenalty: 16,
          needsLeader: true,
        },
        {
          key: 'opp-other-half',
          cx: CENTER - signX * (xHalfW + 30),
          cy: CENTER + oppSvgY * (oppSvgY > 0 ? xHalfH + 28 : xHalfH + 16),
          preferredPenalty: 20,
          needsLeader: true,
        },
        {
          key: 'same-side-mid',
          cx: xMid,
          cy: CENTER - oppSvgY * (xHalfH + 18),
          preferredPenalty: sideYPx > 76 ? 12 : 34,
        },
      ];

      specs.push({
        id: 'side-x',
        priority: xPriority,
        width: xBadgeMetrics.width,
        height: xBadgeMetrics.height,
        anchor: { x: xMid, y: CENTER },
        candidates: xCandidates,
        allowLeaderLine: true,
        leaderThreshold: 28,
      });
    }

    // --- Annotation 3: Angle labels (combined θ = α in Q1, or separate θ and α) ---
    if (combineQ1AngleLabel) {
      const midRad = (mainMidDeg * Math.PI) / 180;
      const smallWedge = state.angleDeg < 22;
      const anchorPt = {
        x: CENTER + refArcR * Math.cos(midRad),
        y: CENTER - refArcR * Math.sin(midRad),
      };
      const combW = 48;
      const combH = 21;
      const combCandidates: CandidateSpec[] = [
        {
          key: 'bisector-out',
          cx: CENTER + (refArcR + 26) * Math.cos(midRad),
          cy: CENTER - (refArcR + 26) * Math.sin(midRad),
          preferredPenalty: smallWedge ? 16 : 0,
        },
        {
          key: 'bisector-far',
          cx: CENTER + (refArcR + 46) * Math.cos(midRad),
          cy: CENTER - (refArcR + 46) * Math.sin(midRad),
          preferredPenalty: smallWedge ? 10 : 8,
          needsLeader: smallWedge,
        },
        {
          key: 'above-wedge',
          cx: CENTER + 76,
          cy: CENTER - Math.max(40, 76 * Math.sin(state.angleRad) + 22),
          preferredPenalty: smallWedge ? 4 : 18,
          needsLeader: true,
        },
        {
          key: 'below-axis',
          cx: CENTER + 74,
          cy: CENTER + 44,
          preferredPenalty: 22,
          needsLeader: true,
        },
      ];
      specs.push({
        id: 'angle-theta-alpha',
        priority: 88,
        width: combW,
        height: combH,
        anchor: anchorPt,
        candidates: combCandidates,
        allowLeaderLine: true,
        leaderThreshold: 26,
      });
    } else {
      if (mainArcPath && state.angleDeg >= 4) {
        const midRad = (mainMidDeg * Math.PI) / 180;
        const smallAngle = state.angleDeg < 18;
        const anchorPt = {
          x: CENTER + mainArcR * Math.cos(midRad),
          y: CENTER - mainArcR * Math.sin(midRad),
        };
        const thetaCandidates: CandidateSpec[] = [
          {
            key: 'mid-near',
            cx: CENTER + (mainArcR + 15) * Math.cos(midRad),
            cy: CENTER - (mainArcR + 15) * Math.sin(midRad),
            preferredPenalty: smallAngle ? 14 : 0,
          },
          {
            key: 'mid-far',
            cx: CENTER + (mainArcR + 28) * Math.cos(midRad),
            cy: CENTER - (mainArcR + 28) * Math.sin(midRad),
            preferredPenalty: 7,
          },
          {
            key: 'shift-ccw',
            cx: CENTER + (mainArcR + 18) * Math.cos(midRad + 0.34),
            cy: CENTER - (mainArcR + 18) * Math.sin(midRad + 0.34),
            preferredPenalty: 9,
          },
          {
            key: 'shift-cw',
            cx: CENTER + (mainArcR + 18) * Math.cos(midRad - 0.34),
            cy: CENTER - (mainArcR + 18) * Math.sin(midRad - 0.34),
            preferredPenalty: 9,
          },
          {
            key: 'above-wedge',
            cx: CENTER + 58,
            cy: CENTER - 34,
            preferredPenalty: smallAngle ? 4 : 20,
            needsLeader: true,
          },
          {
            key: 'in-q2',
            cx: CENTER - 44,
            cy: CENTER - 42,
            preferredPenalty: 24,
            needsLeader: true,
          },
        ];
        specs.push({
          id: 'angle-theta',
          priority: 88,
          width: 22,
          height: 20,
          anchor: anchorPt,
          candidates: thetaCandidates,
          allowLeaderLine: true,
          leaderThreshold: 22,
        });
      }

      if (refArcPath && state.referenceAngleDeg >= 4) {
        const refRad = (refMidDeg * Math.PI) / 180;
        const smallRef = state.referenceAngleDeg < 18;
        const anchorPt = {
          x: CENTER + refArcR * Math.cos(refRad),
          y: CENTER - refArcR * Math.sin(refRad),
        };
        const alphaCandidates: CandidateSpec[] = [
          {
            key: 'mid-near',
            cx: CENTER + (refArcR + 15) * Math.cos(refRad),
            cy: CENTER - (refArcR + 15) * Math.sin(refRad),
            preferredPenalty: smallRef ? 14 : 0,
          },
          {
            key: 'mid-far',
            cx: CENTER + (refArcR + 28) * Math.cos(refRad),
            cy: CENTER - (refArcR + 28) * Math.sin(refRad),
            preferredPenalty: 7,
          },
          {
            key: 'shift-ccw',
            cx: CENTER + (refArcR + 18) * Math.cos(refRad + 0.25),
            cy: CENTER - (refArcR + 18) * Math.sin(refRad + 0.25),
            preferredPenalty: 10,
          },
          {
            key: 'shift-cw',
            cx: CENTER + (refArcR + 18) * Math.cos(refRad - 0.25),
            cy: CENTER - (refArcR + 18) * Math.sin(refRad - 0.25),
            preferredPenalty: 10,
          },
          {
            key: 'leader-out',
            cx: CENTER + signX * 82,
            cy: CENTER - signY * 36,
            preferredPenalty: smallRef ? 5 : 22,
            needsLeader: true,
          },
        ];
        specs.push({
          id: 'angle-alpha',
          priority: 84,
          width: 22,
          height: 20,
          anchor: anchorPt,
          candidates: alphaCandidates,
          allowLeaderLine: true,
          leaderThreshold: 22,
        });
      }
    }

    // --- Annotation 4: Arc length badge s (Priority 86) ---
    if (settings.showArcLength) {
      const arcAnchorDeg =
        state.angleDeg === 0 ? 14 : state.angleDeg === 360 ? 45 : state.angleDeg / 2;
      const arcAnchorRad = (arcAnchorDeg * Math.PI) / 180;
      const anchorPt = {
        x: CENTER + UNIT_R * Math.cos(arcAnchorRad),
        y: CENTER - UNIT_R * Math.sin(arcAnchorRad),
      };

      const offsetsDeg = [0, 14, -14, 28, -28, 44, -44, 62, -62];
      const sCandidates: CandidateSpec[] = [];

      for (const delta of offsetsDeg) {
        const candDeg = arcAnchorDeg + delta;
        const candRad = (candDeg * Math.PI) / 180;
        // True directional box clearance so wide badges float cleanly outside the teal arc without straddling it
        const dirHalf =
          Math.abs(Math.cos(candRad)) * (sBadgeMetrics.width / 2) +
          Math.abs(Math.sin(candRad)) * (sBadgeMetrics.height / 2);
        const candOutR = UNIT_R + dirHalf + 9;
        const clampedArcDeg =
          state.angleDeg > 4
            ? Math.max(2, Math.min(state.angleDeg - 2, candDeg))
            : 0;
        const leaderPt = {
          x: CENTER + UNIT_R * Math.cos((clampedArcDeg * Math.PI) / 180),
          y: CENTER - UNIT_R * Math.sin((clampedArcDeg * Math.PI) / 180),
        };
        sCandidates.push({
          key: `arc-out-${delta}`,
          cx: CENTER + candOutR * Math.cos(candRad),
          cy: CENTER - candOutR * Math.sin(candRad),
          preferredPenalty: Math.abs(delta) * 0.45,
          needsLeader: Math.abs(delta) > 20 || state.angleDeg < 24,
          leaderAnchor: leaderPt,
        });
      }

      // Add inside-circle arc candidates for crowded outer corners
      for (const delta of [0, 18, -18]) {
        const candDeg = arcAnchorDeg + delta;
        const candRad = (candDeg * Math.PI) / 180;
        const dirHalf =
          Math.abs(Math.cos(candRad)) * (sBadgeMetrics.width / 2) +
          Math.abs(Math.sin(candRad)) * (sBadgeMetrics.height / 2);
        const candInR = UNIT_R - dirHalf - 10;
        sCandidates.push({
          key: `arc-in-${delta}`,
          cx: CENTER + candInR * Math.cos(candRad),
          cy: CENTER - candInR * Math.sin(candRad),
          preferredPenalty: 28 + Math.abs(delta) * 0.5,
          needsLeader: state.angleDeg < 24,
          leaderAnchor: anchorPt,
        });
      }

      specs.push({
        id: 'arc-s',
        priority: 86,
        width: sBadgeMetrics.width,
        height: sBadgeMetrics.height,
        anchor: anchorPt,
        candidates: sCandidates,
        allowLeaderLine: true,
        leaderThreshold: 32,
      });
    }

    // --- Annotation 5: Radius badge r = 1 (Priority 68) ---
    if (settings.showSideNames) {
      const rW = 44;
      const rH = 20;
      const hypMid = { x: (CENTER + px) / 2, y: (CENTER + py) / 2 };
      const rCandidates: CandidateSpec[] = [];

      if (hasTriangle) {
        // Unit perpendicular to radius OP in SVG space
        const ux = Math.cos(state.angleRad);
        const uy = -Math.sin(state.angleRad);
        const nx = -uy;
        const ny = ux;
        // Choose outer side of hypotenuse (away from triangle interior) so r = 1 never crams into narrow wedges
        const outerSide = state.quadrant === 'I' || state.quadrant === 'III' ? -1 : 1;

        const fracs = [0.54, 0.42, 0.66, 0.30];
        const offsets = [
          22 * outerSide,
          34 * outerSide,
          46 * outerSide,
          -22 * outerSide,
          -34 * outerSide,
        ];

        for (let oi = 0; oi < offsets.length; oi++) {
          const off = offsets[oi];
          const isInner = oi >= 3;
          for (let fi = 0; fi < fracs.length; fi++) {
            const f = fracs[fi];
            const bx = CENTER + (px - CENTER) * f;
            const by = CENTER + (py - CENTER) * f;
            rCandidates.push({
              key: `r-f${fi}-o${oi}`,
              cx: bx + nx * off,
              cy: by + ny * off,
              preferredPenalty: (isInner ? 18 : 0) + oi * 4 + fi * 3,
              needsLeader: Math.abs(off) >= 34,
              leaderAnchor: { x: bx, y: by },
            });
          }
        }
      } else {
        // Degenerate axis state (0°, 90°, 180°, 270°, 360°)
        if (state.y === 0) {
          rCandidates.push(
            { key: 'axis-above', cx: hypMid.x, cy: CENTER - 22, preferredPenalty: 0 },
            { key: 'axis-below', cx: hypMid.x, cy: CENTER + 38, preferredPenalty: 8 },
            { key: 'axis-above-far', cx: CENTER + signX * 116, cy: CENTER - 24, preferredPenalty: 12 }
          );
        } else {
          rCandidates.push(
            { key: 'axis-right', cx: CENTER + 32, cy: hypMid.y, preferredPenalty: 0 },
            { key: 'axis-left', cx: CENTER - 44, cy: hypMid.y, preferredPenalty: 8 },
            { key: 'axis-right-far', cx: CENTER + 34, cy: CENTER - signY * 116, preferredPenalty: 12 }
          );
        }
      }

      specs.push({
        id: 'radius-r',
        priority: 68,
        width: rW,
        height: rH,
        anchor: hypMid,
        candidates: rCandidates,
        allowLeaderLine: true,
        leaderThreshold: 26,
      });
    }

    // --- Annotation 6: Point Q label (Priority 62) ---
    if (hasTriangle) {
      const qCandidates: CandidateSpec[] = [
        { key: 'out-above', cx: qx + signX * 12, cy: qy - 12, preferredPenalty: 0 },
        { key: 'out-below', cx: qx + signX * 12, cy: qy + 13, preferredPenalty: 3 },
        { key: 'in-opp', cx: qx - signX * 12, cy: qy + oppSvgY * 13, preferredPenalty: 6 },
        { key: 'in-same', cx: qx - signX * 14, cy: qy - oppSvgY * 14, preferredPenalty: 10 },
        { key: 'above-center', cx: qx, cy: qy - 16, preferredPenalty: 12 },
        { key: 'below-center', cx: qx, cy: qy + 16, preferredPenalty: 12 },
      ];
      specs.push({
        id: 'Q',
        priority: 62,
        width: 17,
        height: 17,
        anchor: { x: qx, y: qy },
        candidates: qCandidates,
        allowLeaderLine: false,
      });
    }

    // --- Annotation 7: Reference Point P₁ label (Priority 58) ---
    if (showRefTri) {
      const refRad = (state.referenceAngleDeg * Math.PI) / 180;
      const p1Candidates: CandidateSpec[] = [
        {
          key: 'p1-out',
          cx: CENTER + (UNIT_R + 20) * Math.cos(refRad),
          cy: CENTER - (UNIT_R + 20) * Math.sin(refRad),
          preferredPenalty: 0,
        },
        { key: 'p1-ur', cx: refX + 16, cy: refY - 12, preferredPenalty: 3 },
        { key: 'p1-lr', cx: refX + 16, cy: refY + 12, preferredPenalty: 5 },
        { key: 'p1-ul', cx: refX - 16, cy: refY - 12, preferredPenalty: 6 },
        {
          key: 'p1-in',
          cx: CENTER + (UNIT_R - 20) * Math.cos(refRad),
          cy: CENTER - (UNIT_R - 20) * Math.sin(refRad),
          preferredPenalty: 10,
        },
      ];
      specs.push({
        id: 'P1',
        priority: 58,
        width: 22,
        height: 18,
        anchor: { x: refX, y: refY },
        candidates: p1Candidates,
        allowLeaderLine: false,
      });
    }

    const solved = solveAnnotationLayout(specs, obstacles, bounds, {
      padding: 4.5,
      prevPlacements: prevPlacementsRef.current,
      hysteresisBonus: 16,
      boundMargin: 6,
      enableFallbackSearch: true,
    });

    const nextPrev = new Map<string, string>();
    solved.forEach((val, key) => nextPrev.set(key, val.candidateKey));
    prevPlacementsRef.current = nextPrev;

    return solved;
  }, [
    px,
    py,
    qx,
    qy,
    refX,
    refY,
    hasTriangle,
    canShowRightAngle,
    raDirX,
    raDirY,
    raSize,
    showRefTri,
    settings.showAxisNumbers,
    settings.showArcLength,
    settings.showSideNames,
    isCompact,
    mainArcPath,
    refArcPath,
    refStartDeg,
    refEndDeg,
    mainMidDeg,
    refMidDeg,
    combineQ1AngleLabel,
    state.angleDeg,
    state.angleRad,
    state.referenceAngleDeg,
    state.quadrant,
    state.x,
    state.y,
    state.sideX,
    state.sideY,
    mode,
    xBadgeMetrics,
    yBadgeMetrics,
    sBadgeMetrics,
    axisExtent,
  ]);

  const placedP = placedAnnotations.get('P');
  const placedX = placedAnnotations.get('side-x');
  const placedY = placedAnnotations.get('side-y');
  const placedR = placedAnnotations.get('radius-r');
  const placedS = placedAnnotations.get('arc-s');
  const placedQ = placedAnnotations.get('Q');
  const placedP1 = placedAnnotations.get('P1');
  const placedThetaAlpha = placedAnnotations.get('angle-theta-alpha');
  const placedTheta = placedAnnotations.get('angle-theta');
  const placedAlpha = placedAnnotations.get('angle-alpha');

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      {/* Top concise coordinate readout bar — fixed height prevents shifts between integers, vertical fractions, and decimals */}
      <div className="h-[52px] flex items-center justify-between gap-2 px-3.5 border-b border-slate-100 dark:border-slate-800/80 text-xs sm:text-sm">
        <div className="flex items-center gap-1.5 min-w-0 h-full overflow-hidden">
          <span className="text-slate-500 dark:text-slate-400 shrink-0">Titik</span>
          <div className="h-full flex items-center">
            <MathCoordPair
              label="P"
              xVal={state.cos}
              yVal={state.sin}
              showExact={settings.showExactValues}
              size="sm"
            />
          </div>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
          <span className="hidden sm:inline">
            Geser titik <span className="font-math italic font-semibold text-slate-700 dark:text-slate-200">P</span> pada lingkaran
          </span>
          <span className="sm:hidden">
            Geser <span className="font-math italic font-semibold text-slate-700 dark:text-slate-200">P</span>
          </span>
        </div>
      </div>

      {/* Interactive SVG coordinate plane — guaranteed 1:1 aspect ratio so circle is never elliptical */}
      <div className="p-1.5 sm:p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
          className="w-full h-auto aspect-square block select-none cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'none' }}
          role="img"
          aria-label={`Lingkaran satuan pada sudut ${angleAriaText}, titik P(${state.cos.plainText}, ${state.sin.plainText})`}
          data-testid="unit-circle-svg"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <defs>
            <marker
              id="axis-arrow-pos"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 10 5 L 0 8.5 z" fill={colors.axis} />
            </marker>
          </defs>

          {/* Background */}
          <rect x={0} y={0} width={VIEW_SIZE} height={VIEW_SIZE} fill={colors.bg} rx={8} />

          {/* Subtle coordinate grid at 0.25 intervals */}
          {settings.showGrid && (
            <g aria-hidden="true">
              {ALL_TICKS.map((t) => {
                if (t === 0) return null;
                const posX = toSvgX(t);
                const posY = toSvgY(t);
                const isMajor = t === -1 || t === -0.5 || t === 0.5 || t === 1;
                const stroke = isMajor ? colors.gridMajor : colors.grid;
                return (
                  <g key={`grid-${t}`}>
                    <line
                      x1={posX}
                      y1={CENTER - UNIT_R - 28}
                      x2={posX}
                      y2={CENTER + UNIT_R + 28}
                      stroke={stroke}
                      strokeWidth={isMajor ? 1 : 0.75}
                    />
                    <line
                      x1={CENTER - UNIT_R - 28}
                      y1={posY}
                      x2={CENTER + UNIT_R + 28}
                      y2={posY}
                      stroke={stroke}
                      strokeWidth={isMajor ? 1 : 0.75}
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Quadrant Labels I, II, III, IV */}
          <g aria-hidden="true" fontFamily="var(--font-math)" fontWeight={600} fontSize={18} fill={colors.quadrantText}>
            <text x={CENTER + UNIT_R * 0.94} y={CENTER - UNIT_R * 0.94} textAnchor="middle" dominantBaseline="central">
              I
            </text>
            <text x={CENTER - UNIT_R * 0.94} y={CENTER - UNIT_R * 0.94} textAnchor="middle" dominantBaseline="central">
              II
            </text>
            <text x={CENTER - UNIT_R * 0.94} y={CENTER + UNIT_R * 0.94} textAnchor="middle" dominantBaseline="central">
              III
            </text>
            <text x={CENTER + UNIT_R * 0.94} y={CENTER + UNIT_R * 0.94} textAnchor="middle" dominantBaseline="central">
              IV
            </text>
          </g>

          {/* X and Y Axes with arrowheads at both positive and negative ends */}
          <g>
            {/* X-axis */}
            <line
              x1={CENTER - axisExtent}
              y1={CENTER}
              x2={CENTER + axisExtent}
              y2={CENTER}
              stroke={colors.axis}
              strokeWidth={1.4}
              markerEnd="url(#axis-arrow-pos)"
              markerStart="url(#axis-arrow-pos)"
            />
            {/* Y-axis */}
            <line
              x1={CENTER}
              y1={CENTER + axisExtent}
              x2={CENTER}
              y2={CENTER - axisExtent}
              stroke={colors.axis}
              strokeWidth={1.4}
              markerEnd="url(#axis-arrow-pos)"
              markerStart="url(#axis-arrow-pos)"
            />

            {/* Axis variable names x, -x, y, -y */}
            <text
              x={CENTER + axisExtent + 14}
              y={CENTER}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-math)"
              fontStyle="italic"
              fontWeight={600}
              fontSize={15}
              fill={colors.axisText}
            >
              x
            </text>
            <text
              x={CENTER - axisExtent - 15}
              y={CENTER}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-math)"
              fontStyle="italic"
              fontWeight={500}
              fontSize={13}
              fill={colors.axisText}
            >
              −x
            </text>
            <text
              x={CENTER}
              y={CENTER - axisExtent - 14}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-math)"
              fontStyle="italic"
              fontWeight={600}
              fontSize={15}
              fill={colors.axisText}
            >
              y
            </text>
            <text
              x={CENTER}
              y={CENTER + axisExtent + 15}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-math)"
              fontStyle="italic"
              fontWeight={500}
              fontSize={13}
              fill={colors.axisText}
            >
              −y
            </text>
          </g>

          {/* Coordinate tick marks (0.25 intervals) and adaptive numeric labels */}
          <g>
            {ALL_TICKS.map((t) => {
              if (t === 0) return null;
              const tx = toSvgX(t);
              const ty = toSvgY(t);
              const isMajor = COMPACT_TICKS.has(t);
              const tickHalf = isMajor ? 5 : 3;
              const showNum = settings.showAxisNumbers && (!isCompact || isMajor);

              // Avoid colliding with the main triangle horizontal side label on x-axis
              const xTextY = CENTER + (isMajor ? 15 : 13.5);
              const yTextX = CENTER - (isMajor ? 11 : 10);

              return (
                <g key={`tick-${t}`}>
                  {/* X tick */}
                  <line
                    x1={tx}
                    y1={CENTER - tickHalf}
                    x2={tx}
                    y2={CENTER + tickHalf}
                    stroke={colors.axis}
                    strokeWidth={isMajor ? 1.3 : 0.9}
                  />
                  {/* Y tick */}
                  <line
                    x1={CENTER - tickHalf}
                    y1={ty}
                    x2={CENTER + tickHalf}
                    y2={ty}
                    stroke={colors.axis}
                    strokeWidth={isMajor ? 1.3 : 0.9}
                  />

                  {showNum && (
                    <>
                      <text
                        x={tx}
                        y={xTextY}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontFamily="var(--font-mono)"
                        fontSize={isMajor ? 11.5 : 9}
                        fontWeight={isMajor ? 500 : 400}
                        fill={colors.axisText}
                        opacity={isMajor ? 0.92 : 0.72}
                      >
                        {formatTickLabel(t)}
                      </text>
                      <text
                        x={yTextX}
                        y={ty}
                        textAnchor="end"
                        dominantBaseline="central"
                        fontFamily="var(--font-mono)"
                        fontSize={isMajor ? 11.5 : 9}
                        fontWeight={isMajor ? 500 : 400}
                        fill={colors.axisText}
                        opacity={isMajor ? 0.92 : 0.72}
                      >
                        {formatTickLabel(t)}
                      </text>
                    </>
                  )}
                </g>
              );
            })}

            {/* Origin O(0,0) label */}
            {settings.showAxisNumbers && (
              <text
                x={CENTER - 9}
                y={CENTER + 13}
                textAnchor="end"
                dominantBaseline="central"
                fontFamily="var(--font-math)"
                fontSize={11}
                fontWeight={600}
                fill={colors.axisText}
              >
                0
              </text>
            )}
          </g>

          {/* Unit Circle (r = 1) */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={UNIT_R}
            fill="none"
            stroke={colors.circle}
            strokeWidth={1.75}
          />

          {/* Optional Highlighted Arc Length s (Teal — distinct from triangle sides) */}
          {settings.showArcLength && (
            <g data-testid="unit-circle-arc-length">
              {arcLengthPath && (
                <path
                  d={arcLengthPath}
                  fill="none"
                  stroke={colors.arc}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  opacity={0.92}
                />
              )}
              {/* Starting point marker at (1, 0) on positive x-axis */}
              <circle
                cx={CENTER + UNIT_R}
                cy={CENTER}
                r={4.2}
                fill={colors.arc}
                stroke={colors.pointRing}
                strokeWidth={1.5}
              />
              {/* Arc length label s (collision-aware with optional leader line) */}
              {placedS && (
                <>
                  {placedS.needsLeader && (
                    <line
                      x1={placedS.leaderFrom.x}
                      y1={placedS.leaderFrom.y}
                      x2={placedS.leaderTo.x}
                      y2={placedS.leaderTo.y}
                      stroke={colors.arc}
                      strokeWidth={1}
                      strokeDasharray="2.5 2"
                      opacity={0.78}
                      style={{ pointerEvents: 'none' }}
                    />
                  )}
                  <SvgRadianBadge
                    value={state.angleRadSymbolic}
                    cx={placedS.cx}
                    cy={placedS.cy}
                    fill={colors.arc}
                    prefix="s = "
                    fontSize={11.5}
                    bgFill={colors.badgeBg}
                    bgStroke={colors.arc}
                    dataAnnotationId="uc-arc-s"
                  />
                </>
              )}
            </g>
          )}

          {/* Reference Triangle in Quadrant I + Reflection Guide Lines */}
          {showRefTri && (
            <g data-testid="reference-triangle">
              {/* Reflection guide lines between P and P₁ */}
              {state.quadrant === 'II' && (
                <line
                  x1={px}
                  y1={py}
                  x2={refX}
                  y2={refY}
                  stroke={colors.guideLine}
                  strokeWidth={1.25}
                  strokeDasharray="4 4"
                />
              )}
              {state.quadrant === 'IV' && (
                <line
                  x1={px}
                  y1={py}
                  x2={refX}
                  y2={refY}
                  stroke={colors.guideLine}
                  strokeWidth={1.25}
                  strokeDasharray="4 4"
                />
              )}
              {state.quadrant === 'III' && (
                <>
                  <line
                    x1={px}
                    y1={py}
                    x2={refX}
                    y2={refY}
                    stroke={colors.guideLine}
                    strokeWidth={1.15}
                    strokeDasharray="4 4"
                  />
                  {/* Symmetry vertical/horizontal projection guides */}
                  <line
                    x1={px}
                    y1={py}
                    x2={refX}
                    y2={py}
                    stroke={colors.guideLine}
                    strokeWidth={0.9}
                    strokeDasharray="2 4"
                    opacity={0.7}
                  />
                  <line
                    x1={refX}
                    y1={py}
                    x2={refX}
                    y2={refY}
                    stroke={colors.guideLine}
                    strokeWidth={0.9}
                    strokeDasharray="2 4"
                    opacity={0.7}
                  />
                </>
              )}

              {/* Translucent Reference Triangle Fill */}
              <polygon
                points={`${CENTER},${CENTER} ${refX},${CENTER} ${refX},${refY}`}
                fill={colors.refFill}
                stroke={colors.refStroke}
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />

              {/* Reference Angle Arc inside Q1 Reference Triangle */}
              <path
                d={describeAngleArc(26, 0, state.referenceAngleDeg, true)}
                fill="none"
                stroke={colors.alpha}
                strokeWidth={1.4}
                strokeDasharray="3 2"
                opacity={0.8}
              />

              {/* Point P₁ in Quadrant I */}
              <circle
                cx={refX}
                cy={refY}
                r={4.5}
                fill={colors.alpha}
                stroke={colors.pointRing}
                strokeWidth={1.5}
                opacity={0.9}
              />
              {placedP1 && (
                <g data-annotation-id="uc-P1" style={{ pointerEvents: 'none' }}>
                  <text
                    x={placedP1.cx}
                    y={placedP1.cy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="var(--font-math)"
                    fontStyle="italic"
                    fontWeight={600}
                    fontSize={12.5}
                    fill={colors.alpha}
                  >
                    P₁
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Angle Arcs: Main Angle θ (Purple) & Reference Angle α (Amber) */}
          {mainArcPath && (
            <path
              d={mainArcPath}
              fill="none"
              stroke={colors.theta}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          )}

          {refArcPath && (
            <path
              d={refArcPath}
              fill="none"
              stroke={colors.alpha}
              strokeWidth={2}
              strokeDasharray={state.quadrant === 'I' ? '4 2.5' : undefined}
              strokeLinecap="round"
            />
          )}

          {/* Combined Q1 Angle Label θ = α or Separate Collision-Aware θ / α Labels */}
          {placedThetaAlpha && (
            <g style={{ pointerEvents: 'none' }}>
              {placedThetaAlpha.needsLeader && (
                <line
                  x1={placedThetaAlpha.leaderFrom.x}
                  y1={placedThetaAlpha.leaderFrom.y}
                  x2={placedThetaAlpha.leaderTo.x}
                  y2={placedThetaAlpha.leaderTo.y}
                  stroke={colors.theta}
                  strokeWidth={1}
                  strokeDasharray="2 2"
                  opacity={0.75}
                />
              )}
              <g data-annotation-id="uc-theta-alpha">
                <rect
                  x={placedThetaAlpha.cx - 24}
                  y={placedThetaAlpha.cy - 10.5}
                  width={48}
                  height={21}
                  rx={5}
                  fill={colors.badgeBg}
                  stroke={colors.badgeStroke}
                  strokeWidth={0.85}
                />
                <text
                  x={placedThetaAlpha.cx}
                  y={placedThetaAlpha.cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily="var(--font-math)"
                  fontWeight={700}
                  fontSize={12.5}
                >
                  <tspan fontStyle="italic" fill={colors.theta}>
                    θ
                  </tspan>
                  <tspan fill={colors.axisText} fontWeight={500}>
                    {' = '}
                  </tspan>
                  <tspan fontStyle="italic" fill={colors.alpha}>
                    α
                  </tspan>
                </text>
              </g>
            </g>
          )}

          {!placedThetaAlpha && placedTheta && (
            <g style={{ pointerEvents: 'none' }}>
              {placedTheta.needsLeader && (
                <line
                  x1={placedTheta.leaderFrom.x}
                  y1={placedTheta.leaderFrom.y}
                  x2={placedTheta.leaderTo.x}
                  y2={placedTheta.leaderTo.y}
                  stroke={colors.theta}
                  strokeWidth={1}
                  strokeDasharray="2 2"
                  opacity={0.75}
                />
              )}
              <g data-annotation-id="uc-theta">
                <text
                  x={placedTheta.cx}
                  y={placedTheta.cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily="var(--font-math)"
                  fontStyle="italic"
                  fontWeight={700}
                  fontSize={13.5}
                  fill={colors.theta}
                >
                  θ
                </text>
              </g>
            </g>
          )}

          {!placedThetaAlpha && placedAlpha && (
            <g style={{ pointerEvents: 'none' }}>
              {placedAlpha.needsLeader && (
                <line
                  x1={placedAlpha.leaderFrom.x}
                  y1={placedAlpha.leaderFrom.y}
                  x2={placedAlpha.leaderTo.x}
                  y2={placedAlpha.leaderTo.y}
                  stroke={colors.alpha}
                  strokeWidth={1}
                  strokeDasharray="2 2"
                  opacity={0.75}
                />
              )}
              <g data-annotation-id="uc-alpha">
                <text
                  x={placedAlpha.cx}
                  y={placedAlpha.cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily="var(--font-math)"
                  fontStyle="italic"
                  fontWeight={700}
                  fontSize={13}
                  fill={colors.alpha}
                >
                  α
                </text>
              </g>
            </g>
          )}

          {/* Dynamic Right Triangle OR Degenerate Axis Segment */}
          {hasTriangle ? (
            <g data-testid="main-right-triangle">
              {/* Soft interior fill */}
              <polygon
                points={`${CENTER},${CENTER} ${qx},${qy} ${px},${py}`}
                fill={colors.triFill}
              />

              {/* Right-angle marker at Q */}
              {rightAnglePath && (
                <path
                  d={rightAnglePath}
                  fill="none"
                  stroke={colors.rightAngle}
                  strokeWidth={1.3}
                />
              )}

              {/* Horizontal side OQ (Orange — Cosine / x) */}
              <line
                x1={CENTER}
                y1={CENTER}
                x2={qx}
                y2={qy}
                stroke={colors.cos}
                strokeWidth={cosStrokeW}
                strokeLinecap="round"
                opacity={cosOpacity}
              />

              {/* Vertical side QP (Green — Sine / y) */}
              <line
                x1={qx}
                y1={qy}
                x2={px}
                y2={py}
                stroke={colors.sin}
                strokeWidth={sinStrokeW}
                strokeLinecap="round"
                opacity={sinOpacity}
              />

              {/* Hypotenuse OP (Blue — Radius r = 1) */}
              <line
                x1={CENTER}
                y1={CENTER}
                x2={px}
                y2={py}
                stroke={colors.hyp}
                strokeWidth={hypStrokeW}
                strokeLinecap="round"
                opacity={hypOpacity}
              />

              {/* Point Q marker — collision-aware placement */}
              <circle cx={qx} cy={qy} r={3.4} fill={colors.cos} opacity={Math.max(0.5, cosOpacity)} />
              {placedQ && (
                <g data-annotation-id="uc-Q" style={{ pointerEvents: 'none' }}>
                  <text
                    x={placedQ.cx}
                    y={placedQ.cy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="var(--font-math)"
                    fontStyle="italic"
                    fontWeight={600}
                    fontSize={12}
                    fill={colors.axisText}
                  >
                    Q
                  </text>
                </g>
              )}

              {/* Side Labels with Dynamic Collision-Aware Placement & Subtle Leader Lines */}
              {settings.showSideNames && (
                <>
                  {/* Horizontal side label (x = cos θ / x ≈ ...) */}
                  {placedX && (
                    <>
                      {placedX.needsLeader && (
                        <line
                          x1={placedX.leaderFrom.x}
                          y1={placedX.leaderFrom.y}
                          x2={placedX.leaderTo.x}
                          y2={placedX.leaderTo.y}
                          stroke={colors.cos}
                          strokeWidth={1}
                          strokeDasharray="2 2"
                          opacity={Math.max(0.5, cosOpacity * 0.85)}
                          style={{ pointerEvents: 'none' }}
                        />
                      )}
                      <SvgSymbolicBadge
                        value={state.cos}
                        cx={placedX.cx}
                        cy={placedX.cy}
                        fill={colors.cos}
                        prefix="x = "
                        fontSize={11.5}
                        showExact={settings.showExactValues}
                        bgFill={colors.badgeBg}
                        bgStroke={cosHighlighted ? colors.cos : colors.badgeStroke}
                        opacity={Math.max(0.45, cosOpacity)}
                        dataAnnotationId="uc-side-x"
                      />
                    </>
                  )}

                  {/* Vertical side label (y = sin θ / y ≈ ...) */}
                  {placedY && (
                    <>
                      {placedY.needsLeader && (
                        <line
                          x1={placedY.leaderFrom.x}
                          y1={placedY.leaderFrom.y}
                          x2={placedY.leaderTo.x}
                          y2={placedY.leaderTo.y}
                          stroke={colors.sin}
                          strokeWidth={1}
                          strokeDasharray="2 2"
                          opacity={Math.max(0.5, sinOpacity * 0.85)}
                          style={{ pointerEvents: 'none' }}
                        />
                      )}
                      <SvgSymbolicBadge
                        value={state.sin}
                        cx={placedY.cx}
                        cy={placedY.cy}
                        fill={colors.sin}
                        prefix="y = "
                        fontSize={11.5}
                        showExact={settings.showExactValues}
                        bgFill={colors.badgeBg}
                        bgStroke={sinHighlighted ? colors.sin : colors.badgeStroke}
                        opacity={Math.max(0.45, sinOpacity)}
                        dataAnnotationId="uc-side-y"
                      />
                    </>
                  )}

                  {/* Radius label (r = 1) */}
                  {placedR && (
                    <g style={{ pointerEvents: 'none' }}>
                      {placedR.needsLeader && (
                        <line
                          x1={placedR.leaderFrom.x}
                          y1={placedR.leaderFrom.y}
                          x2={placedR.leaderTo.x}
                          y2={placedR.leaderTo.y}
                          stroke={colors.hyp}
                          strokeWidth={1}
                          strokeDasharray="2 2"
                          opacity={Math.max(0.45, hypOpacity * 0.8)}
                        />
                      )}
                      <g opacity={Math.max(0.45, hypOpacity)} data-annotation-id="uc-radius-r">
                        <rect
                          x={placedR.cx - 22}
                          y={placedR.cy - 10}
                          width={44}
                          height={20}
                          rx={5}
                          fill={colors.badgeBg}
                          stroke={hypHighlighted ? colors.hyp : colors.badgeStroke}
                          strokeWidth={0.9}
                        />
                        <text
                          x={placedR.cx}
                          y={placedR.cy}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontFamily="var(--font-math)"
                          fontWeight={600}
                          fontSize={11}
                          fill={colors.hyp}
                        >
                          r = 1
                        </text>
                      </g>
                    </g>
                  )}
                </>
              )}
            </g>
          ) : (
            /* Degenerate axis state (0°, 90°, 180°, 270°, 360°) — no invalid right triangle */
            <g data-testid="degenerate-axis-segment">
              <line
                x1={CENTER}
                y1={CENTER}
                x2={px}
                y2={py}
                stroke={
                  state.axisPosition === 'positive-x' || state.axisPosition === 'negative-x'
                    ? mode === 'cos'
                      ? colors.cos
                      : colors.hyp
                    : mode === 'sin'
                      ? colors.sin
                      : colors.hyp
                }
                strokeWidth={4}
                strokeLinecap="round"
              />
              {settings.showSideNames && placedR && (
                <g style={{ pointerEvents: 'none' }} data-annotation-id="uc-radius-r">
                  <rect
                    x={placedR.cx - 22}
                    y={placedR.cy - 10}
                    width={44}
                    height={20}
                    rx={5}
                    fill={colors.badgeBg}
                    stroke={colors.hyp}
                    strokeWidth={0.9}
                  />
                  <text
                    x={placedR.cx}
                    y={placedR.cy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="var(--font-math)"
                    fontWeight={600}
                    fontSize={11}
                    fill={colors.hyp}
                  >
                    r = 1
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Origin O dot */}
          <circle cx={CENTER} cy={CENTER} r={3.5} fill={colors.axis} />

          {/* Draggable Point P on the circumference */}
          <g>
            {/* Large invisible touch hit-target for comfortable mobile dragging */}
            <circle cx={px} cy={py} r={24} fill="transparent" />
            {/* Subtle halo when dragging */}
            {isDragging && (
              <circle cx={px} cy={py} r={14} fill={colors.theta} opacity={0.22} />
            )}
            <circle
              cx={px}
              cy={py}
              r={7.5}
              fill={colors.theta}
              stroke={colors.pointRing}
              strokeWidth={2.5}
            />
            {/* Label P near the point (collision-aware) */}
            {placedP && (
              <g data-annotation-id="uc-P" style={{ pointerEvents: 'none' }}>
                <text
                  x={placedP.cx}
                  y={placedP.cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily="var(--font-math)"
                  fontStyle="italic"
                  fontWeight={700}
                  fontSize={14}
                  fill={colors.theta}
                >
                  P
                </text>
              </g>
            )}
          </g>
        </svg>
      </div>

      {/* Optional Arc Length Formula Readout when "Tampilkan Panjang Busur" is enabled (locked height across all angles) */}
      {settings.showArcLength && (
        <div
          data-testid="unit-circle-arc-info"
          className="px-3.5 py-2.5 border-t border-teal-200/70 dark:border-teal-800/60 bg-teal-50/50 dark:bg-teal-950/25 space-y-1.5 text-xs"
        >
          <div className="min-h-[78px] sm:min-h-[44px] flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-math text-sm text-slate-900 dark:text-slate-100">
              <span className="font-semibold text-teal-700 dark:text-teal-300">
                <span className="italic">s</span> = <span className="italic text-blue-600 dark:text-blue-400">r</span>
                <span className="italic text-violet-600 dark:text-violet-400">θ</span>
              </span>
              <span className="text-slate-400">
                {state.angleRadSymbolic.isExact ? '=' : '≈'}
              </span>
              <span className="inline-flex items-center gap-1">
                <span>1 ·</span>
                <RadianExpr
                  value={state.angleRadSymbolic}
                  size="xs"
                  showApproxPrefix={false}
                  className="text-violet-700 dark:text-violet-300"
                />
              </span>
              <span className="text-slate-400">
                {state.angleRadSymbolic.isExact ? '=' : '≈'}
              </span>
              <RadianExpr
                value={state.angleRadSymbolic}
                size="xs"
                showApproxPrefix={false}
                className="font-semibold text-teal-700 dark:text-teal-300"
              />
              {state.angleRadSymbolic.isExactPiMultiple && state.angleDeg > 0 && (
                <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                  (≈ {state.arcLength.toFixed(4)})
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 font-math text-xs text-slate-600 dark:text-slate-300 shrink-0">
              <span className="italic text-violet-600 dark:text-violet-400">θ</span>
              <span>=</span>
              <MathFraction
                numerator={<span className="italic text-teal-700 dark:text-teal-300">s</span>}
                denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                size="xs"
              />
              <span className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                (θ dalam radian)
              </span>
            </div>
          </div>

          <div className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            <p>
              Pada lingkaran satuan (<span className="font-math italic">r</span> = 1), panjang busur{' '}
              <span className="font-math italic font-semibold text-teal-700 dark:text-teal-300">s</span> sama persis
              dengan besar sudut <span className="font-math italic">θ</span> dalam radian (
              <span className="font-math italic">s = θ</span>).
            </p>
            <p className="min-h-[30px] sm:min-h-[16px] text-teal-800/90 dark:text-teal-300/90 font-medium">
              {state.angleDeg === 360
                ? 'Pada 2π (360°), busur telah menempuh satu keliling penuh 2π ≈ 6.2832.'
                : state.angleDeg === 0
                  ? 'Pada 0 rad (0°), belum ada busur yang ditempuh (s = 0).'
                  : state.isOneRadian
                    ? 'Pada 1 rad (≈ 57.2958°), panjang busur tepat sama dengan jari-jari (s = r = 1).'
                    : `Pada ${state.angleDegFormatted}°, panjang busur yang ditempuh adalah s ≈ ${state.arcLength.toFixed(4)} satuan.`}
            </p>
          </div>
        </div>
      )}

      {/* Permanently rendered fixed-height geometric status strip — prevents vertical jumping at 0°, 90°, 180°, 270°, 360° */}
      <div
        className={`h-[48px] sm:h-[42px] px-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center text-xs transition-colors ${
          state.isAxisAngle
            ? 'bg-amber-50/50 dark:bg-amber-950/20 text-slate-700 dark:text-slate-200'
            : 'bg-slate-50/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-300'
        }`}
      >
        {state.isAxisAngle ? (
          <p className="leading-snug line-clamp-2 sm:line-clamp-1">
            Titik <span className="font-math italic font-semibold">P</span> tepat pada{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-100">{state.axisLabel}</span> — segitiga
            menyusut menjadi jari-jari <span className="font-math italic">r</span> = 1.
          </p>
        ) : (
          <p className="leading-snug line-clamp-2 sm:line-clamp-1">
            Segitiga siku-siku <span className="font-math italic font-semibold">OPQ</span> di{' '}
            <span className="font-semibold text-slate-900 dark:text-slate-100">{state.locationLabel}</span> · siku-siku
            di <span className="font-math italic">Q</span> · jari-jari <span className="font-math italic">r</span> = 1.
          </p>
        )}
      </div>
    </div>
  );
}
