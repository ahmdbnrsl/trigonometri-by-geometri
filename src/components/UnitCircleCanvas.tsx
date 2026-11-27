import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TrigMode, TrigState } from '../math/trigMath';
import { AngleUnit, formatAnglePlain } from '../math/radianMath';
import { VisualizationSettingsState } from '../types';
import { MathCoordPair, MathFraction, RadianExpr, SvgRadianBadge, SvgSymbolicBadge } from './MathDisplay';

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
  const mainLabelR = mainArcR + 16;
  const mainLabelX = CENTER + mainLabelR * Math.cos((mainMidDeg * Math.PI) / 180);
  const mainLabelY = CENTER - mainLabelR * Math.sin((mainMidDeg * Math.PI) / 180);

  // Reference angle arc α (between terminal side and nearest horizontal axis)
  const refArcR = 52;
  let refArcPath = '';
  let refMidDeg = 0;
  if (settings.showReferenceAngleArc && !state.isAxisAngle) {
    if (state.quadrant === 'I') {
      // In Q1, θ = α; draw α slightly outside main arc so both remain legible
      refArcPath = describeAngleArc(refArcR, 0, state.angleDeg, true);
      refMidDeg = state.angleDeg / 2;
    } else if (state.quadrant === 'II') {
      refArcPath = describeAngleArc(refArcR, state.angleDeg, 180, true);
      refMidDeg = (state.angleDeg + 180) / 2;
    } else if (state.quadrant === 'III') {
      refArcPath = describeAngleArc(refArcR, 180, state.angleDeg, true);
      refMidDeg = (180 + state.angleDeg) / 2;
    } else if (state.quadrant === 'IV') {
      refArcPath = describeAngleArc(refArcR, state.angleDeg, 360, true);
      refMidDeg = (state.angleDeg + 360) / 2;
    }
  }
  const refLabelR = refArcR + 16;
  const refLabelX = CENTER + refLabelR * Math.cos((refMidDeg * Math.PI) / 180);
  const refLabelY = CENTER - refLabelR * Math.sin((refMidDeg * Math.PI) / 180);

  // Adaptive side label positions (with leader lines when side is very short)
  const sideXPx = state.sideX * UNIT_R;
  const sideYPx = state.sideY * UNIT_R;

  // Horizontal side (cos / x) label position — positioned cleanly away from axis tick labels
  const xLabelMidX = (CENTER + qx) / 2;
  const xLabelNeedsLeader = hasTriangle && sideXPx < 56;
  const xLabelY = state.y >= 0 ? CENTER + 38 : CENTER - 30;
  const xLabelTargetX = xLabelNeedsLeader
    ? CENTER + (state.x >= 0 ? 64 : -64)
    : xLabelMidX;
  const xLabelTargetY = xLabelNeedsLeader
    ? state.y >= 0
      ? CENTER + 50
      : CENTER - 44
    : xLabelY;

  // Vertical side (sin / y) label position
  const yLabelMidY = (CENTER + py) / 2;
  const yLabelNeedsLeader = hasTriangle && sideYPx < 48;
  const yLabelOutDir = state.x >= 0 ? 1 : -1;
  const yLabelTargetX = Math.max(
    54,
    Math.min(VIEW_SIZE - 54, qx + yLabelOutDir * (yLabelNeedsLeader ? 54 : 38))
  );
  const yLabelTargetY = yLabelNeedsLeader
    ? CENTER + (state.y >= 0 ? -44 : 44)
    : yLabelMidY;

  // Hypotenuse (r = 1) label position — offset perpendicular to radius toward inside of quadrant
  const hypMidX = (CENTER + px) / 2;
  const hypMidY = (CENTER + py) / 2;
  const perpDir =
    state.quadrant === 'I' || state.quadrant === 'III' ? -1 : 1;
  const normAngle = state.angleRad;
  const hypOffsetX = -Math.sin(normAngle) * 20 * perpDir;
  const hypOffsetY = -Math.cos(normAngle) * 20 * perpDir;
  const rLabelX = hypMidX + hypOffsetX;
  const rLabelY = hypMidY + hypOffsetY;

  // Point P external label placement along outward radial vector
  const pOutR = UNIT_R + 26;
  const pLabelRawX = CENTER + pOutR * Math.cos(state.angleRad);
  const pLabelRawY = CENTER - pOutR * Math.sin(state.angleRad);
  const pLabelX = Math.max(32, Math.min(VIEW_SIZE - 32, pLabelRawX));
  const pLabelY = Math.max(22, Math.min(VIEW_SIZE - 22, pLabelRawY));

  // Highlighted arc length s along the unit circle (r = 1 -> s = θ rad)
  const arcLengthPath =
    settings.showArcLength && state.angleDeg > 0
      ? describeAngleArc(UNIT_R, 0, state.angleDeg, true)
      : '';
  // Choose a clean non-overlapping angle for the s badge outside the circle
  const arcMidDeg =
    state.angleDeg === 0
      ? 18
      : state.angleDeg === 360
        ? 45
        : state.angleDeg / 2;
  // Slightly dodge axis arrows at 90°, 180°, 270°
  const safeArcMidDeg =
    Math.abs(arcMidDeg - 90) < 12
      ? 68
      : Math.abs(arcMidDeg - 180) < 12
        ? 156
        : arcMidDeg;
  const arcBadgeR = UNIT_R + 30;
  const arcBadgeX = Math.max(
    46,
    Math.min(VIEW_SIZE - 46, CENTER + arcBadgeR * Math.cos((safeArcMidDeg * Math.PI) / 180))
  );
  const arcBadgeY = Math.max(
    28,
    Math.min(VIEW_SIZE - 28, CENTER - arcBadgeR * Math.sin((safeArcMidDeg * Math.PI) / 180))
  );

  const axisExtent = UNIT_R + 38;
  const angleAriaText = formatAnglePlain(state.angleDeg, angleUnit, { includeRadUnit: true });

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
              {/* Arc length label s */}
              <SvgRadianBadge
                value={state.angleRadSymbolic}
                cx={arcBadgeX}
                cy={arcBadgeY}
                fill={colors.arc}
                prefix="s = "
                fontSize={11.5}
                bgFill={colors.badgeBg}
                bgStroke={colors.arc}
              />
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
              <text
                x={Math.min(VIEW_SIZE - 26, refX + 14)}
                y={Math.max(20, refY - 11)}
                textAnchor="start"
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

          {/* Angle Arcs: Main Angle θ (Purple) & Reference Angle α (Amber) */}
          {mainArcPath && (
            <g>
              <path
                d={mainArcPath}
                fill="none"
                stroke={colors.theta}
                strokeWidth={2.2}
                strokeLinecap="round"
              />
              {state.angleDeg >= 12 && (
                <text
                  x={mainLabelX}
                  y={mainLabelY}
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
              )}
            </g>
          )}

          {refArcPath && (
            <g>
              <path
                d={refArcPath}
                fill="none"
                stroke={colors.alpha}
                strokeWidth={2}
                strokeDasharray={state.quadrant === 'I' ? '4 2.5' : undefined}
                strokeLinecap="round"
              />
              {state.referenceAngleDeg >= 12 && (
                <text
                  x={refLabelX}
                  y={refLabelY}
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
              )}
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

              {/* Point Q marker — label placed above x-axis outside vertical leg so it never collides with x-axis tick labels */}
              <circle cx={qx} cy={qy} r={3.4} fill={colors.cos} opacity={Math.max(0.5, cosOpacity)} />
              <text
                x={qx + (state.x >= 0 ? 11 : -11)}
                y={qy - 11}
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

              {/* Side Labels with Adaptive Leader Lines */}
              {settings.showSideNames && (
                <>
                  {/* Horizontal side label (x = cos θ) */}
                  {xLabelNeedsLeader && (
                    <line
                      x1={xLabelMidX}
                      y1={CENTER + (state.y >= 0 ? 4 : -4)}
                      x2={xLabelTargetX}
                      y2={xLabelTargetY + (state.y >= 0 ? -15 : 15)}
                      stroke={colors.cos}
                      strokeWidth={1}
                      strokeDasharray="2 2"
                      opacity={cosOpacity * 0.85}
                    />
                  )}
                  <SvgSymbolicBadge
                    value={state.cos}
                    cx={xLabelTargetX}
                    cy={xLabelTargetY}
                    fill={colors.cos}
                    prefix="x = "
                    fontSize={11.5}
                    showExact={settings.showExactValues}
                    bgFill={colors.badgeBg}
                    bgStroke={cosHighlighted ? colors.cos : colors.badgeStroke}
                    opacity={Math.max(0.45, cosOpacity)}
                  />

                  {/* Vertical side label (y = sin θ) */}
                  {yLabelNeedsLeader && (
                    <line
                      x1={qx + yLabelOutDir * 3}
                      y1={yLabelMidY}
                      x2={yLabelTargetX - yLabelOutDir * 26}
                      y2={yLabelTargetY}
                      stroke={colors.sin}
                      strokeWidth={1}
                      strokeDasharray="2 2"
                      opacity={sinOpacity * 0.85}
                    />
                  )}
                  <SvgSymbolicBadge
                    value={state.sin}
                    cx={yLabelTargetX}
                    cy={yLabelTargetY}
                    fill={colors.sin}
                    prefix="y = "
                    fontSize={11.5}
                    showExact={settings.showExactValues}
                    bgFill={colors.badgeBg}
                    bgStroke={sinHighlighted ? colors.sin : colors.badgeStroke}
                    opacity={Math.max(0.45, sinOpacity)}
                  />

                  {/* Radius label (r = 1) */}
                  <g opacity={Math.max(0.45, hypOpacity)} style={{ pointerEvents: 'none' }}>
                    <rect
                      x={rLabelX - 20}
                      y={rLabelY - 10}
                      width={40}
                      height={20}
                      rx={5}
                      fill={colors.badgeBg}
                      stroke={hypHighlighted ? colors.hyp : colors.badgeStroke}
                      strokeWidth={0.9}
                    />
                    <text
                      x={rLabelX}
                      y={rLabelY}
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
              {settings.showSideNames && (
                <g style={{ pointerEvents: 'none' }}>
                  <rect
                    x={(CENTER + px) / 2 - 22 + (state.x === 0 ? 30 : 0)}
                    y={(CENTER + py) / 2 - 10 + (state.y === 0 ? -20 : 0)}
                    width={44}
                    height={20}
                    rx={5}
                    fill={colors.badgeBg}
                    stroke={colors.hyp}
                    strokeWidth={0.9}
                  />
                  <text
                    x={(CENTER + px) / 2 + (state.x === 0 ? 30 : 0)}
                    y={(CENTER + py) / 2 + (state.y === 0 ? -20 : 0)}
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
            {/* Label P near the point */}
            <text
              x={pLabelX}
              y={pLabelY}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily="var(--font-math)"
              fontStyle="italic"
              fontWeight={700}
              fontSize={14}
              fill={colors.theta}
              style={{ pointerEvents: 'none' }}
            >
              P
            </text>
          </g>
        </svg>
      </div>

      {/* Optional Arc Length Formula Readout when "Tampilkan Panjang Busur" is enabled (fixed internal height across angles) */}
      {settings.showArcLength && (
        <div
          data-testid="unit-circle-arc-info"
          className="px-3.5 py-2.5 border-t border-teal-200/70 dark:border-teal-800/60 bg-teal-50/50 dark:bg-teal-950/25 space-y-1.5 text-xs"
        >
          <div className="min-h-[38px] flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-math text-sm text-slate-900 dark:text-slate-100">
              <span className="font-semibold text-teal-700 dark:text-teal-300">
                <span className="italic">s</span> = <span className="italic text-blue-600 dark:text-blue-400">r</span>
                <span className="italic text-violet-600 dark:text-violet-400">θ</span>
              </span>
              <span className="text-slate-400">=</span>
              <span>
                1 · <RadianExpr value={state.angleRadSymbolic} size="xs" className="text-violet-700 dark:text-violet-300" />
              </span>
              <span className="text-slate-400">=</span>
              <RadianExpr
                value={state.angleRadSymbolic}
                size="xs"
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

          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
            Pada lingkaran satuan (<span className="font-math italic">r</span> = 1), panjang busur{' '}
            <span className="font-math italic font-semibold text-teal-700 dark:text-teal-300">s</span> sama persis
            dengan besar sudut <span className="font-math italic">θ</span> dalam radian (
            <span className="font-math italic">s = θ</span>).
            {state.angleDeg === 360
              ? ' Pada 2π (360°), busur telah menempuh satu keliling penuh 2π ≈ 6.2832.'
              : state.angleDeg === 0
                ? ' Pada 0 rad (0°), belum ada busur yang ditempuh (s = 0).'
                : ''}
          </p>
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
