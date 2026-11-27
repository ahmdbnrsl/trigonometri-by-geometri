import React, { useMemo, useRef } from 'react';
import { SymbolicValue, TrigMode, TrigState } from '../math/trigMath';
import { AngleUnit, formatAnglePlain } from '../math/radianMath';
import {
  AnnotationSpec,
  estimateSvgTextWidth,
  ObstacleSpec,
  solveAnnotationLayout,
} from '../math/annotationLayout';
import { VisualizationSettingsState } from '../types';
import {
  MathFraction,
  measureSvgSymbolicBadge,
  SvgSymbolicBadge,
  SymbolicExpr,
} from './MathDisplay';

interface SideRatioExplorerProps {
  state: TrigState;
  mode: TrigMode;
  angleUnit: AngleUnit;
  settings: VisualizationSettingsState;
  isDark: boolean;
}

export function SideRatioExplorer({
  state,
  mode,
  angleUnit,
  settings,
  isDark,
}: SideRatioExplorerProps) {
  const prevPlacementsRef = useRef<Map<string, string>>(new Map());
  const refAngleLabel = formatAnglePlain(state.referenceAngleDeg, angleUnit, { compactBoth: true });
  const mainAngleLabel = formatAnglePlain(state.angleDeg, angleUnit, { compactBoth: true });
  const sinHighlighted = mode === 'sin' || mode === 'tan';
  const cosHighlighted = mode === 'cos' || mode === 'tan';
  const hypHighlighted = mode === 'sin' || mode === 'cos';

  const colors = isDark
    ? {
        cos: '#FB923C',
        sin: '#4ADE80',
        hyp: '#60A5FA',
        alpha: '#FBBF24',
        muted: '#64748B',
        fill: 'rgba(96, 165, 250, 0.08)',
        badgeBg: 'rgba(15, 23, 42, 0.92)',
        badgeStroke: '#334155',
      }
    : {
        cos: '#EA580C',
        sin: '#16A34A',
        hyp: '#2563EB',
        alpha: '#D97706',
        muted: '#64748B',
        fill: 'rgba(37, 99, 235, 0.06)',
        badgeBg: 'rgba(248, 250, 252, 0.94)',
        badgeStroke: '#CBD5E1',
      };

  // Compute proportional right triangle geometry matching the reference triangle's real proportions
  const svgW = 360;
  const svgH = 228;
  const maxTriW = 148;
  const maxTriH = 128;

  // Real ratios from reference angle α: cos(α) = sideX, sin(α) = sideY
  const scale = Math.min(
    state.sideX > 0.001 ? maxTriW / state.sideX : maxTriW,
    state.sideY > 0.001 ? maxTriH / state.sideY : maxTriH,
    158
  );
  const drawW = Math.max(22, state.sideX * scale);
  const drawH = Math.max(22, state.sideY * scale);

  // Center the triangle inside the SVG viewport leaving room for symbolic labels on all sides
  const baseLeftX = (svgW - drawW) / 2 - 10;
  const baseY = (svgH + drawH) / 2 - 8;
  const rightX = baseLeftX + drawW;
  const topY = baseY - drawH;

  // Right angle marker at (rightX, baseY)
  const ra = Math.min(13, drawW * 0.25, drawH * 0.25);

  // Reference angle arc at (baseLeftX, baseY)
  const alphaArcR = Math.min(26, drawW * 0.42, Math.hypot(drawW, drawH) * 0.3);
  const alphaRad = Math.atan2(drawH, drawW);
  const arcEndX = baseLeftX + alphaArcR * Math.cos(alphaRad);
  const arcEndY = baseY - alphaArcR * Math.sin(alphaRad);

  const alphaFontSize = angleUnit === 'both' ? 10.5 : 12.5;
  const alphaFullText = refAngleLabel.startsWith('≈')
    ? `α ${refAngleLabel}`
    : `α = ${refAngleLabel}`;
  const alphaW = estimateSvgTextWidth(alphaFullText, alphaFontSize, false) + 12;
  const alphaH = alphaFontSize + 8;

  const miringText = 'Miring (r = 1)';
  const miringW = estimateSvgTextWidth(miringText, 11.5, false) + 10;
  const miringH = 20;

  const sampingMetrics = useMemo(
    () => measureSvgSymbolicBadge(state.absX, 11.5, settings.showExactValues, 'Samping = '),
    [state.absX, settings.showExactValues]
  );
  const depanMetrics = useMemo(
    () => measureSvgSymbolicBadge(state.absY, 11.5, settings.showExactValues, 'Depan = '),
    [state.absY, settings.showExactValues]
  );

  // Dynamic collision-aware layout for the 4 labels inside the 360×228 triangle SVG
  const placedLabels = useMemo(() => {
    const bounds = { x: 0, y: 0, width: svgW, height: svgH };
    const obstacles: ObstacleSpec[] = [
      // Triangle sides
      { kind: 'segment', segment: { x1: baseLeftX, y1: baseY, x2: rightX, y2: baseY }, weight: 420, margin: 3 },
      { kind: 'segment', segment: { x1: rightX, y1: baseY, x2: rightX, y2: topY }, weight: 420, margin: 3 },
      { kind: 'segment', segment: { x1: baseLeftX, y1: baseY, x2: rightX, y2: topY }, weight: 420, margin: 3 },
      // Vertices & right-angle square
      { kind: 'circle', cx: baseLeftX, cy: baseY, r: 6, weight: 2800, margin: 3 },
      { kind: 'circle', cx: rightX, cy: baseY, r: 6, weight: 2800, margin: 3 },
      { kind: 'circle', cx: rightX, cy: topY, r: 6, weight: 2800, margin: 3 },
      {
        kind: 'rect',
        rect: { x: rightX - ra, y: baseY - ra, width: ra, height: ra },
        weight: 1800,
        padding: 2,
      },
      // Reference angle arc
      {
        kind: 'circle',
        cx: baseLeftX + alphaArcR * Math.cos(alphaRad / 2),
        cy: baseY - alphaArcR * Math.sin(alphaRad / 2),
        r: 5,
        weight: 1400,
        margin: 2,
      },
    ];

    const midBaseX = (baseLeftX + rightX) / 2;
    const midVertY = (baseY + topY) / 2;
    const midHypX = (baseLeftX + rightX) / 2;
    const midHypY = (baseY + topY) / 2;
    const hypLen = Math.hypot(drawW, drawH);
    // Outward normal to hypotenuse (pointing upper-left)
    const hypNx = -drawH / hypLen;
    const hypNy = -drawW / hypLen;

    const specs: AnnotationSpec[] = [
      {
        id: 'depan',
        priority: sinHighlighted ? 96 : 82,
        width: depanMetrics.width,
        height: depanMetrics.height,
        anchor: { x: rightX, y: midVertY },
        candidates: [
          { key: 'right-mid', cx: rightX + depanMetrics.width / 2 + 12, cy: midVertY, preferredPenalty: 0 },
          { key: 'right-up', cx: rightX + depanMetrics.width / 2 + 12, cy: midVertY - 22, preferredPenalty: 7 },
          { key: 'right-down', cx: rightX + depanMetrics.width / 2 + 12, cy: midVertY + 22, preferredPenalty: 7 },
          { key: 'above-top', cx: rightX + 18, cy: topY - depanMetrics.height / 2 - 12, preferredPenalty: 14, needsLeader: true },
        ],
        allowLeaderLine: true,
        leaderThreshold: 22,
      },
      {
        id: 'samping',
        priority: cosHighlighted ? 94 : 80,
        width: sampingMetrics.width,
        height: sampingMetrics.height,
        anchor: { x: midBaseX, y: baseY },
        candidates: [
          { key: 'below-mid', cx: midBaseX + 10, cy: baseY + sampingMetrics.height / 2 + 14, preferredPenalty: 0 },
          { key: 'below-right', cx: rightX + 10, cy: baseY + sampingMetrics.height / 2 + 16, preferredPenalty: 6 },
          { key: 'below-far-right', cx: rightX + 26, cy: baseY + sampingMetrics.height / 2 + 22, preferredPenalty: 12, needsLeader: drawW < 42 },
          { key: 'below-left', cx: baseLeftX + 14, cy: baseY + sampingMetrics.height / 2 + 18, preferredPenalty: 12 },
        ],
        allowLeaderLine: true,
        leaderThreshold: 24,
      },
      {
        id: 'alpha',
        priority: 88,
        width: alphaW,
        height: alphaH,
        anchor: { x: baseLeftX, y: baseY },
        candidates: [
          { key: 'left-below', cx: baseLeftX - alphaW / 2 - 10, cy: baseY + 12, preferredPenalty: 0 },
          { key: 'left-mid', cx: baseLeftX - alphaW / 2 - 12, cy: baseY - 2, preferredPenalty: 3 },
          { key: 'left-above', cx: baseLeftX - alphaW / 2 - 12, cy: baseY - 18, preferredPenalty: 6 },
          { key: 'far-left', cx: baseLeftX - alphaW / 2 - 18, cy: baseY - 28, preferredPenalty: 12, needsLeader: true },
          { key: 'below-vertex', cx: baseLeftX - 18, cy: baseY + alphaH / 2 + 20, preferredPenalty: 16, needsLeader: true },
        ],
        allowLeaderLine: true,
        leaderThreshold: 24,
      },
      {
        id: 'miring',
        priority: hypHighlighted ? 86 : 74,
        width: miringW,
        height: miringH,
        anchor: { x: midHypX, y: midHypY },
        candidates: [
          {
            key: 'perp-ul',
            cx: midHypX + hypNx * (miringW * 0.44 + 10),
            cy: midHypY + hypNy * (miringH * 0.5 + 14),
            preferredPenalty: 0,
          },
          {
            key: 'left-upper',
            cx: midHypX - miringW / 2 - 14,
            cy: midHypY - 14,
            preferredPenalty: 4,
          },
          {
            key: 'above-hyp',
            cx: midHypX - 12,
            cy: topY - 16,
            preferredPenalty: 10,
            needsLeader: true,
          },
          {
            key: 'left-mid',
            cx: baseLeftX - miringW / 2 - 8,
            cy: midVertY - 10,
            preferredPenalty: 14,
            needsLeader: true,
          },
        ],
        allowLeaderLine: true,
        leaderThreshold: 26,
      },
    ];

    const solved = solveAnnotationLayout(specs, obstacles, bounds, {
      padding: 5,
      prevPlacements: prevPlacementsRef.current,
      hysteresisBonus: 14,
      boundMargin: 6,
      enableFallbackSearch: true,
    });
    const nextPrev = new Map<string, string>();
    solved.forEach((v, k) => nextPrev.set(k, v.candidateKey));
    prevPlacementsRef.current = nextPrev;
    return solved;
  }, [
    baseLeftX,
    baseY,
    rightX,
    topY,
    drawW,
    drawH,
    ra,
    alphaArcR,
    alphaRad,
    alphaW,
    alphaH,
    miringW,
    miringH,
    depanMetrics,
    sampingMetrics,
    sinHighlighted,
    cosHighlighted,
    hypHighlighted,
  ]);

  const placedDepan = placedLabels.get('depan');
  const placedSamping = placedLabels.get('samping');
  const placedAlpha = placedLabels.get('alpha');
  const placedMiring = placedLabels.get('miring');

  const isDisplayedExact = (val: SymbolicValue) =>
    val.isUndefined || (settings.showExactValues && val.isExact) || val.isDecimalExact;

  const renderVal = (val: SymbolicValue, includeApproxPrefix = true) =>
    settings.showExactValues && val.isExact ? (
      <SymbolicExpr value={val} size="sm" />
    ) : (
      <span className="font-mono-tabular text-xs">
        {includeApproxPrefix && !val.isDecimalExact ? '≈' : ''}
        {val.decimalText}
      </span>
    );

  return (
    <section
      aria-label="Eksplorasi Perbandingan Sisi Segitiga"
      data-testid="side-ratio-section"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
    >
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Perbandingan Sisi Segitiga Siku-Siku
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 min-h-[36px] sm:min-h-[40px]">
          {mode === 'sin' &&
            'Sinus membandingkan sisi tegak (Depan) terhadap sisi miring (jari-jari r).'}
          {mode === 'cos' &&
            'Cosinus membandingkan sisi mendatar (Samping) terhadap sisi miring (jari-jari r).'}
          {mode === 'tan' &&
            'Tangen membandingkan sisi tegak (Depan) terhadap sisi mendatar (Samping).'}
        </p>
      </div>

      {/* Dynamic Secondary Proportional Right Triangle — locked container height across quadrant & axis angles */}
      <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800/80 p-3 flex items-center justify-center h-[238px] sm:h-[246px]">
        {state.isAxisAngle ? (
          <div className="px-3 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Tidak terbentuk segitiga siku-siku pada {mainAngleLabel}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Karena titik <span className="font-math italic">P</span> berada tepat di{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">{state.axisLabel}</span>, salah
              satu sisi bernilai 0 (<span className="font-math italic">|x|</span> = {state.absX.plainText},{' '}
              <span className="font-math italic">|y|</span> = {state.absY.plainText}). Nilai trigonometri dibaca
              langsung dari koordinat <span className="font-math italic">x</span> dan{' '}
              <span className="font-math italic">y</span> pada lingkaran satuan.
            </p>
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full max-w-[360px] h-auto max-h-[216px] mx-auto block"
            role="img"
            aria-label={`Segitiga siku-siku acuan dengan sudut ${state.referenceAngleDeg} derajat, Depan ${state.absY.plainText}, Samping ${state.absX.plainText}, Miring 1`}
          >
            {/* Triangle interior */}
            <polygon
              points={`${baseLeftX},${baseY} ${rightX},${baseY} ${rightX},${topY}`}
              fill={colors.fill}
            />

            {/* Right angle square at bottom-right */}
            <path
              d={`M ${rightX - ra} ${baseY} L ${rightX - ra} ${baseY - ra} L ${rightX} ${baseY - ra}`}
              fill="none"
              stroke={colors.muted}
              strokeWidth={1.3}
            />

            {/* Reference angle α arc at bottom-left */}
            <path
              d={`M ${baseLeftX + alphaArcR} ${baseY} A ${alphaArcR} ${alphaArcR} 0 0 0 ${arcEndX} ${arcEndY}`}
              fill="none"
              stroke={colors.alpha}
              strokeWidth={2.2}
            />
            {placedAlpha && (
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
                <g data-annotation-id="sr-alpha">
                  <text
                    x={placedAlpha.cx}
                    y={placedAlpha.cy}
                    fontFamily="var(--font-math)"
                    fontStyle="italic"
                    fontWeight={700}
                    fontSize={alphaFontSize}
                    fill={colors.alpha}
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {alphaFullText}
                  </text>
                </g>
              </g>
            )}

            {/* Samping (Adjacent / Horizontal) — Orange */}
            <line
              x1={baseLeftX}
              y1={baseY}
              x2={rightX}
              y2={baseY}
              stroke={colors.cos}
              strokeWidth={cosHighlighted ? 3.5 : 2}
              strokeLinecap="round"
              opacity={cosHighlighted ? 1 : 0.3}
            />
            {placedSamping && (
              <>
                {placedSamping.needsLeader && (
                  <line
                    x1={placedSamping.leaderFrom.x}
                    y1={placedSamping.leaderFrom.y}
                    x2={placedSamping.leaderTo.x}
                    y2={placedSamping.leaderTo.y}
                    stroke={colors.cos}
                    strokeWidth={1}
                    strokeDasharray="2 2"
                    opacity={cosHighlighted ? 0.85 : 0.45}
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                <SvgSymbolicBadge
                  value={state.absX}
                  cx={placedSamping.cx}
                  cy={placedSamping.cy}
                  fill={colors.cos}
                  prefix="Samping = "
                  fontSize={11.5}
                  showExact={settings.showExactValues}
                  bgFill={colors.badgeBg}
                  bgStroke={cosHighlighted ? colors.cos : colors.badgeStroke}
                  opacity={cosHighlighted ? 1 : 0.55}
                  dataAnnotationId="sr-samping"
                />
              </>
            )}

            {/* Depan (Opposite / Vertical) — Green */}
            <line
              x1={rightX}
              y1={baseY}
              x2={rightX}
              y2={topY}
              stroke={colors.sin}
              strokeWidth={sinHighlighted ? 3.5 : 2}
              strokeLinecap="round"
              opacity={sinHighlighted ? 1 : 0.3}
            />
            {placedDepan && (
              <>
                {placedDepan.needsLeader && (
                  <line
                    x1={placedDepan.leaderFrom.x}
                    y1={placedDepan.leaderFrom.y}
                    x2={placedDepan.leaderTo.x}
                    y2={placedDepan.leaderTo.y}
                    stroke={colors.sin}
                    strokeWidth={1}
                    strokeDasharray="2 2"
                    opacity={sinHighlighted ? 0.85 : 0.45}
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                <SvgSymbolicBadge
                  value={state.absY}
                  cx={placedDepan.cx}
                  cy={placedDepan.cy}
                  fill={colors.sin}
                  prefix="Depan = "
                  fontSize={11.5}
                  showExact={settings.showExactValues}
                  bgFill={colors.badgeBg}
                  bgStroke={sinHighlighted ? colors.sin : colors.badgeStroke}
                  opacity={sinHighlighted ? 1 : 0.55}
                  dataAnnotationId="sr-depan"
                />
              </>
            )}

            {/* Miring (Hypotenuse / r = 1) — Blue */}
            <line
              x1={baseLeftX}
              y1={baseY}
              x2={rightX}
              y2={topY}
              stroke={colors.hyp}
              strokeWidth={hypHighlighted ? 3.5 : 2}
              strokeLinecap="round"
              opacity={hypHighlighted ? 1 : 0.3}
            />
            {placedMiring && (
              <g style={{ pointerEvents: 'none' }}>
                {placedMiring.needsLeader && (
                  <line
                    x1={placedMiring.leaderFrom.x}
                    y1={placedMiring.leaderFrom.y}
                    x2={placedMiring.leaderTo.x}
                    y2={placedMiring.leaderTo.y}
                    stroke={colors.hyp}
                    strokeWidth={1}
                    strokeDasharray="2 2"
                    opacity={hypHighlighted ? 0.8 : 0.45}
                  />
                )}
                <g data-annotation-id="sr-miring">
                  <text
                    x={placedMiring.cx}
                    y={placedMiring.cy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={11.5}
                    fontWeight={600}
                    fill={colors.hyp}
                    opacity={hypHighlighted ? 1 : 0.55}
                  >
                    {miringText}
                  </text>
                </g>
              </g>
            )}
          </svg>
        )}
      </div>

      {/* Color-Coded Trigonometric Ratio Formulas — reserved row heights eliminate vertical jitter */}
      <div className="space-y-3">
        {mode === 'sin' && (
          <div className="space-y-2 text-sm">
            <div className="min-h-[84px] flex flex-wrap items-center gap-x-2 gap-y-1.5 text-slate-800 dark:text-slate-200">
              {!state.isAxisAngle ? (
                <>
                  <span className="font-math font-semibold">
                    sin <span className="italic text-amber-600 dark:text-amber-400">α</span> =
                  </span>
                  <MathFraction
                    numerator={<span className="font-sans text-xs font-semibold text-emerald-600 dark:text-emerald-400">Depan</span>}
                    denominator={<span className="font-sans text-xs font-semibold text-blue-600 dark:text-blue-400">Miring</span>}
                    size="sm"
                  />
                  <span className="font-math">=</span>
                  <MathFraction
                    numerator={<span className="text-emerald-600 dark:text-emerald-400">|y|</span>}
                    denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                    size="sm"
                  />
                  <span className="font-math">{isDisplayedExact(state.absY) ? '=' : '≈'}</span>
                  <MathFraction
                    numerator={<span className="text-emerald-600 dark:text-emerald-400">{renderVal(state.absY, false)}</span>}
                    denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                    size="sm"
                  />
                  <span className="font-math">{isDisplayedExact(state.refSin) ? '=' : '≈'}</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {renderVal(state.refSin, false)}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Berada pada sumbu koordinat — nilai dibaca langsung dari definisi lingkaran satuan di bawah.
                </span>
              )}
            </div>

            <div className="min-h-[92px] flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white">
              <span className="font-math font-semibold">
                sin <span className="italic text-violet-600 dark:text-violet-400">θ</span> =
              </span>
              <MathFraction
                numerator={<span className="italic text-emerald-600 dark:text-emerald-400">y</span>}
                denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                size="sm"
              />
              <span className="font-math">{isDisplayedExact(state.sin) ? '=' : '≈'}</span>
              <MathFraction
                numerator={<span className="text-emerald-600 dark:text-emerald-400">{renderVal(state.sin, false)}</span>}
                denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                size="sm"
              />
              <span className="font-math">{isDisplayedExact(state.sin) ? '=' : '≈'}</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {renderVal(state.sin, false)}
              </span>
            </div>

            <p className="min-h-[84px] sm:min-h-[60px] lg:min-h-[78px] xl:min-h-[60px] text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Sinus menyatakan posisi vertikal (<span className="font-math italic text-emerald-600 dark:text-emerald-400 font-semibold">y</span>) terhadap jari-jari (<span className="font-math italic text-blue-600 dark:text-blue-400 font-semibold">r</span>). Titik di atas sumbu horizontal menghasilkan sinus positif, sedangkan titik di bawah menghasilkan sinus negatif.
            </p>
          </div>
        )}

        {mode === 'cos' && (
          <div className="space-y-2 text-sm">
            <div className="min-h-[84px] flex flex-wrap items-center gap-x-2 gap-y-1.5 text-slate-800 dark:text-slate-200">
              {!state.isAxisAngle ? (
                <>
                  <span className="font-math font-semibold">
                    cos <span className="italic text-amber-600 dark:text-amber-400">α</span> =
                  </span>
                  <MathFraction
                    numerator={<span className="font-sans text-xs font-semibold text-orange-600 dark:text-orange-400">Samping</span>}
                    denominator={<span className="font-sans text-xs font-semibold text-blue-600 dark:text-blue-400">Miring</span>}
                    size="sm"
                  />
                  <span className="font-math">=</span>
                  <MathFraction
                    numerator={<span className="text-orange-600 dark:text-orange-400">|x|</span>}
                    denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                    size="sm"
                  />
                  <span className="font-math">{isDisplayedExact(state.absX) ? '=' : '≈'}</span>
                  <MathFraction
                    numerator={<span className="text-orange-600 dark:text-orange-400">{renderVal(state.absX, false)}</span>}
                    denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                    size="sm"
                  />
                  <span className="font-math">{isDisplayedExact(state.refCos) ? '=' : '≈'}</span>
                  <span className="font-semibold text-orange-700 dark:text-orange-400">
                    {renderVal(state.refCos, false)}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Berada pada sumbu koordinat — nilai dibaca langsung dari definisi lingkaran satuan di bawah.
                </span>
              )}
            </div>

            <div className="min-h-[92px] flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white">
              <span className="font-math font-semibold">
                cos <span className="italic text-violet-600 dark:text-violet-400">θ</span> =
              </span>
              <MathFraction
                numerator={<span className="italic text-orange-600 dark:text-orange-400">x</span>}
                denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                size="sm"
              />
              <span className="font-math">{isDisplayedExact(state.cos) ? '=' : '≈'}</span>
              <MathFraction
                numerator={<span className="text-orange-600 dark:text-orange-400">{renderVal(state.cos, false)}</span>}
                denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                size="sm"
              />
              <span className="font-math">{isDisplayedExact(state.cos) ? '=' : '≈'}</span>
              <span className="font-semibold text-orange-700 dark:text-orange-400">
                {renderVal(state.cos, false)}
              </span>
            </div>

            <p className="min-h-[84px] sm:min-h-[60px] lg:min-h-[78px] xl:min-h-[60px] text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Cosinus menyatakan posisi horizontal (<span className="font-math italic text-orange-600 dark:text-orange-400 font-semibold">x</span>) terhadap jari-jari (<span className="font-math italic text-blue-600 dark:text-blue-400 font-semibold">r</span>). Titik di sebelah kanan sumbu vertikal menghasilkan cosinus positif, sedangkan titik di sebelah kiri menghasilkan cosinus negatif.
            </p>
          </div>
        )}

        {mode === 'tan' && (
          <div className="space-y-2 text-sm">
            <div className="min-h-[84px] flex flex-wrap items-center gap-x-2 gap-y-1.5 text-slate-800 dark:text-slate-200">
              {!state.isAxisAngle ? (
                <>
                  <span className="font-math font-semibold">
                    tan <span className="italic text-amber-600 dark:text-amber-400">α</span> =
                  </span>
                  <MathFraction
                    numerator={<span className="font-sans text-xs font-semibold text-emerald-600 dark:text-emerald-400">Depan</span>}
                    denominator={<span className="font-sans text-xs font-semibold text-orange-600 dark:text-orange-400">Samping</span>}
                    size="sm"
                  />
                  <span className="font-math">=</span>
                  <MathFraction
                    numerator={<span className="text-emerald-600 dark:text-emerald-400">|y|</span>}
                    denominator={<span className="text-orange-600 dark:text-orange-400">|x|</span>}
                    size="sm"
                  />
                  <span className="font-math">{isDisplayedExact(state.refTan) ? '=' : '≈'}</span>
                  <span className="font-semibold text-violet-700 dark:text-violet-400">
                    {renderVal(state.refTan, false)}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Berada pada sumbu koordinat — nilai dibaca langsung dari rasio y / x di bawah.
                </span>
              )}
            </div>

            <div className="min-h-[92px] flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white">
              <span className="font-math font-semibold">
                tan <span className="italic text-violet-600 dark:text-violet-400">θ</span> =
              </span>
              <MathFraction
                numerator={<span className="italic text-emerald-600 dark:text-emerald-400">y</span>}
                denominator={<span className="italic text-orange-600 dark:text-orange-400">x</span>}
                size="sm"
              />
              <span className="font-math">=</span>
              <MathFraction
                numerator={<span className="text-emerald-600 dark:text-emerald-400">sin θ</span>}
                denominator={<span className="text-orange-600 dark:text-orange-400">cos θ</span>}
                size="sm"
              />
              <span className="font-math">{isDisplayedExact(state.tan) ? '=' : '≈'}</span>
              {state.tan.isUndefined ? (
                <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  Tidak Terdefinisi (x = 0)
                </span>
              ) : (
                <span className="font-semibold text-violet-700 dark:text-violet-400">
                  {renderVal(state.tan, false)}
                </span>
              )}
            </div>

            <p className="min-h-[84px] sm:min-h-[60px] lg:min-h-[78px] xl:min-h-[60px] text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Tangen adalah rasio perpindahan vertikal (<span className="font-math italic text-emerald-600 dark:text-emerald-400 font-semibold">y</span>) terhadap horizontal (<span className="font-math italic text-orange-600 dark:text-orange-400 font-semibold">x</span>). Nilainya positif saat <span className="font-math italic">x</span> dan <span className="font-math italic">y</span> bertanda sama, negatif saat berlawanan tanda, dan tidak terdefinisi saat <span className="font-math italic">x</span> = 0.
            </p>
          </div>
        )}
      </div>

      {/* Explicit contrast: Geometric Side Lengths (>= 0) vs Signed Cartesian Coordinates — fixed 42px rows */}
      <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="space-y-1">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            Panjang Sisi Geometris (Selalu ≥ 0)
          </p>
          <ul className="divide-y divide-slate-100/80 dark:divide-slate-800/60 text-slate-600 dark:text-slate-400">
            <li className="h-[42px] flex items-center justify-between gap-2">
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">Depan = |y|</span>
              <span className="min-w-[64px] h-full flex items-center justify-end font-semibold text-slate-900 dark:text-slate-100">
                {renderVal(state.absY)}
              </span>
            </li>
            <li className="h-[42px] flex items-center justify-between gap-2">
              <span className="text-orange-700 dark:text-orange-400 font-medium">Samping = |x|</span>
              <span className="min-w-[64px] h-full flex items-center justify-end font-semibold text-slate-900 dark:text-slate-100">
                {renderVal(state.absX)}
              </span>
            </li>
            <li className="h-[42px] flex items-center justify-between gap-2">
              <span className="text-blue-700 dark:text-blue-400 font-medium">Miring = r</span>
              <span className="min-w-[64px] h-full flex items-center justify-end font-math font-semibold text-slate-900 dark:text-slate-100">
                1
              </span>
            </li>
          </ul>
        </div>

        <div className="space-y-1 sm:border-l sm:border-slate-200/80 dark:sm:border-slate-800 sm:pl-3">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            Koordinat Kartesius (Bertanda +/−)
          </p>
          <ul className="divide-y divide-slate-100/80 dark:divide-slate-800/60 text-slate-600 dark:text-slate-400">
            <li className="h-[42px] flex items-center justify-between gap-2">
              <span className="text-orange-700 dark:text-orange-400 font-medium">Koordinat x</span>
              <span className="min-w-[64px] h-full flex items-center justify-end font-semibold text-slate-900 dark:text-slate-100">
                {renderVal(state.cos)}
              </span>
            </li>
            <li className="h-[42px] flex items-center justify-between gap-2">
              <span className="text-emerald-700 dark:text-emerald-400 font-medium">Koordinat y</span>
              <span className="min-w-[64px] h-full flex items-center justify-end font-semibold text-slate-900 dark:text-slate-100">
                {renderVal(state.sin)}
              </span>
            </li>
            <li className="h-[42px] flex items-center justify-between gap-2">
              <span className="text-slate-500 dark:text-slate-400">Posisi</span>
              <span className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                {state.locationLabel}
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
