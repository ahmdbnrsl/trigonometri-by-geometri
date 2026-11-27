import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, UnfoldHorizontal } from 'lucide-react';
import { TrigState } from '../math/trigMath';
import {
  computeCircleGeometry,
  formatCleanNumber,
  ONE_RADIAN_DEG,
} from '../math/radianMath';
import {
  AnnotationSpec,
  estimateSvgTextWidth,
  ObstacleSpec,
  solveAnnotationLayout,
} from '../math/annotationLayout';
import { MathFraction, RadianExpr, SymbolicExpr } from './MathDisplay';

/* ============================================================================
 * 1. Adjustable-Radius Circle Exploration (r, d, K, π = K/d, Radius Independence)
 * ============================================================================ */

interface PiRatioExplorerProps {
  radius: number;
  onRadiusChange: (r: number) => void;
  trigState: TrigState;
  isDark: boolean;
}

export function PiRatioExplorer({
  radius,
  onRadiusChange,
  trigState,
  isDark,
}: PiRatioExplorerProps) {
  const geo = computeCircleGeometry(radius, trigState.angleRad);
  const rText = formatCleanNumber(geo.radius);
  const dText = formatCleanNumber(geo.diameter);
  const kCoeffText = formatCleanNumber(geo.circumferencePiCoeff);
  const kSymbolicText = geo.circumferencePiCoeff === 1 ? 'π' : `${kCoeffText}π`;

  // Scale circle cleanly inside fixed 280x260 viewBox for r ∈ [0.5, 5] with guaranteed top/bottom headroom
  const svgW = 280;
  const svgH = 260;
  const cx = svgW / 2;
  const cy = 122;
  const drawR = 26 + ((radius - 0.5) / 4.5) * 62; // 26px at r=0.5 up to 88px at r=5

  const px = cx + drawR * Math.cos(trigState.angleRad);
  const py = cy - drawR * Math.sin(trigState.angleRad);
  const qx = px;
  const qy = cy;

  const colors = isDark
    ? {
        bg: '#0F172A',
        axis: '#334155',
        k: '#2DD4BF', // teal circumference
        d: '#FB7185', // rose diameter
        r: '#60A5FA', // blue radius
        sin: '#4ADE80',
        cos: '#FB923C',
        text: '#CBD5E1',
        badgeBg: 'rgba(15, 23, 42, 0.92)',
      }
    : {
        bg: '#F8FAFC',
        axis: '#CBD5E1',
        k: '#0D9488',
        d: '#E11D48',
        r: '#2563EB',
        sin: '#16A34A',
        cos: '#EA580C',
        text: '#334155',
        badgeBg: 'rgba(255, 255, 255, 0.94)',
      };

  // Arc along scaled circle for current angle
  const arcPath = (() => {
    if (trigState.angleDeg <= 0) return '';
    if (trigState.angleDeg >= 360 - 1e-6) {
      return `M ${cx + drawR} ${cy} A ${drawR} ${drawR} 0 1 0 ${cx - drawR} ${cy} A ${drawR} ${drawR} 0 1 0 ${cx + drawR} ${cy}`;
    }
    const largeArc = trigState.angleDeg > 180 ? 1 : 0;
    return `M ${cx + drawR} ${cy} A ${drawR} ${drawR} 0 ${largeArc} 0 ${px} ${py}`;
  })();

  const hasTri = !trigState.isAxisAngle && Math.abs(px - cx) > 6 && Math.abs(py - cy) > 6;
  const diamBarY = cy + drawR + 15;

  const kLabelText = `K = ${kSymbolicText}`;
  const dLabelText = `d = ${dText}`;
  const rLabelText = `r = ${rText}`;
  const rBadgeW = Math.max(40, estimateSvgTextWidth(rLabelText, 10.5, false) + 12);
  const rBadgeH = 19;

  // Collision-aware placement for K, d, and r badges inside PiRatioExplorer
  const placedPiLabels = useMemo(() => {
    const bounds = { x: 0, y: 0, width: svgW, height: svgH };
    const obstacles: ObstacleSpec[] = [
      { kind: 'circle', cx: px, cy: py, r: 7, weight: 6000, margin: 3 },
      { kind: 'circle', cx, cy, r: 5, weight: 4000, margin: 3 },
      { kind: 'segment', segment: { x1: cx, y1: cy, x2: px, y2: py }, weight: 320, margin: 2.5 },
      {
        kind: 'segment',
        segment: { x1: cx - drawR, y1: diamBarY, x2: cx + drawR, y2: diamBarY },
        weight: 1600,
        margin: 3,
      },
    ];
    if (hasTri) {
      obstacles.push(
        { kind: 'segment', segment: { x1: cx, y1: cy, x2: qx, y2: qy }, weight: 300, margin: 2 },
        { kind: 'segment', segment: { x1: qx, y1: qy, x2: px, y2: py }, weight: 300, margin: 2 }
      );
    }

    const ux = Math.cos(trigState.angleRad);
    const uy = -Math.sin(trigState.angleRad);
    const nx = -uy;
    const ny = ux;
    const midX = (cx + px) / 2;
    const midY = (cy + py) / 2;
    const kW = estimateSvgTextWidth(kLabelText, 12, false) + 10;
    const dW = estimateSvgTextWidth(dLabelText, 11.5, false) + 10;

    const specs: AnnotationSpec[] = [
      {
        id: 'pi-K',
        priority: 95,
        width: kW,
        height: 18,
        anchor: { x: cx, y: cy - drawR },
        candidates: [
          { key: 'top-center', cx, cy: Math.max(15, cy - drawR - 14), preferredPenalty: 0 },
          { key: 'top-left', cx: cx - Math.min(54, drawR * 0.55 + 18), cy: Math.max(15, cy - drawR - 12), preferredPenalty: 6 },
          { key: 'top-right', cx: cx + Math.min(54, drawR * 0.55 + 18), cy: Math.max(15, cy - drawR - 12), preferredPenalty: 6 },
        ],
        allowLeaderLine: false,
      },
      {
        id: 'pi-d',
        priority: 92,
        width: dW,
        height: 18,
        anchor: { x: cx, y: diamBarY },
        candidates: [
          { key: 'below-bar', cx, cy: diamBarY + 15, preferredPenalty: 0 },
          { key: 'below-bar-tight', cx, cy: diamBarY + 13, preferredPenalty: 4 },
        ],
        allowLeaderLine: false,
      },
      {
        id: 'pi-r',
        priority: 80,
        width: rBadgeW,
        height: rBadgeH,
        anchor: { x: midX, y: midY },
        candidates: [
          { key: 'perp-pos', cx: midX + nx * 18, cy: midY + ny * 18, preferredPenalty: 0 },
          { key: 'perp-neg', cx: midX - nx * 18, cy: midY - ny * 18, preferredPenalty: 2 },
          { key: 'perp-pos-far', cx: midX + nx * 26, cy: midY + ny * 26, preferredPenalty: 6 },
          { key: 'perp-neg-far', cx: midX - nx * 26, cy: midY - ny * 26, preferredPenalty: 6 },
          { key: 'out-radial', cx: cx + (drawR + 24) * ux, cy: cy + (drawR + 24) * uy, preferredPenalty: 14, needsLeader: true },
          { key: 'corner-tl', cx: 36, cy: 36, preferredPenalty: 22, needsLeader: true },
        ],
        allowLeaderLine: true,
        leaderThreshold: 24,
      },
    ];

    return solveAnnotationLayout(specs, obstacles, bounds, {
      padding: 4,
      boundMargin: 6,
      enableFallbackSearch: true,
    });
  }, [cx, cy, drawR, px, py, qx, qy, hasTri, diamBarY, trigState.angleRad, kLabelText, dLabelText, rBadgeW, rBadgeH]);

  const placedK = placedPiLabels.get('pi-K');
  const placedD = placedPiLabels.get('pi-d');
  const placedR = placedPiLabels.get('pi-r');

  return (
    <div className="space-y-4">
      {/* Radius slider (completely independent of primary unit circle r = 1) */}
      <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="pi-lab-radius-slider"
            className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            Jari-jari Lingkaran Eksplorasi (<span className="font-math italic text-blue-600 dark:text-blue-400">r</span>)
          </label>
          <span
            data-testid="pi-lab-radius-value"
            className="font-mono-tabular text-sm font-bold text-blue-700 dark:text-blue-400"
          >
            r = {rText}
          </span>
        </div>

        <input
          id="pi-lab-radius-slider"
          type="range"
          min={0.5}
          max={5}
          step={0.5}
          value={radius}
          onChange={(e) => onRadiusChange(Number(e.target.value))}
          aria-valuetext={`Jari-jari ${rText}`}
          className="trig-slider w-full h-6"
        />

        <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500">
          <span>0.5</span>
          <span>2</span>
          <span>3.5</span>
          <span>5</span>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Slider ini hanya mengubah lingkaran eksplorasi di bawah — lingkaran satuan utama di atas tetap berjari-jari{' '}
          <span className="font-math italic font-semibold">r</span> = 1.
        </p>
      </div>

      {/* Interactive Circle + Exact Symbolic Measurements */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-2">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full max-w-[280px] h-auto mx-auto block"
            role="img"
            aria-label={`Lingkaran berjari-jari ${rText}, diameter ${dText}, keliling ${kSymbolicText}`}
            data-testid="pi-explorer-svg"
          >
            <rect x={0} y={0} width={svgW} height={svgH} rx={8} fill={colors.bg} />

            {/* Subtle axes */}
            <line x1={18} y1={cy} x2={svgW - 18} y2={cy} stroke={colors.axis} strokeWidth={1} strokeDasharray="3 3" />
            <line x1={cx} y1={18} x2={cx} y2={svgH - 18} stroke={colors.axis} strokeWidth={1} strokeDasharray="3 3" />

            {/* Full circumference K (Teal) */}
            <circle
              cx={cx}
              cy={cy}
              r={drawR}
              fill="none"
              stroke={colors.k}
              strokeWidth={3}
              opacity={0.4}
            />

            {/* Highlighted traveled arc s = rθ */}
            {arcPath && (
              <path
                d={arcPath}
                fill="none"
                stroke={colors.k}
                strokeWidth={4}
                strokeLinecap="round"
              />
            )}

            {/* Diameter d (Rose) across horizontal axis cleanly below circle */}
            <line
              x1={cx - drawR}
              y1={diamBarY}
              x2={cx + drawR}
              y2={diamBarY}
              stroke={colors.d}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <line x1={cx - drawR} y1={diamBarY - 5} x2={cx - drawR} y2={diamBarY + 5} stroke={colors.d} strokeWidth={1.6} />
            <line x1={cx + drawR} y1={diamBarY - 5} x2={cx + drawR} y2={diamBarY + 5} stroke={colors.d} strokeWidth={1.6} />
            {placedD && (
              <g data-annotation-id="pi-d" style={{ pointerEvents: 'none' }}>
                <text
                  x={placedD.cx}
                  y={placedD.cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily="var(--font-math)"
                  fontWeight={600}
                  fontSize={11.5}
                  fill={colors.d}
                >
                  {dLabelText}
                </text>
              </g>
            )}

            {/* Right triangle scaled by r */}
            {hasTri && (
              <g>
                <line x1={cx} y1={cy} x2={qx} y2={qy} stroke={colors.cos} strokeWidth={2.2} />
                <line x1={qx} y1={qy} x2={px} y2={py} stroke={colors.sin} strokeWidth={2.2} />
              </g>
            )}

            {/* Radius r (Blue) to P */}
            <line x1={cx} y1={cy} x2={px} y2={py} stroke={colors.r} strokeWidth={2.8} strokeLinecap="round" />
            <circle cx={cx} cy={cy} r={3} fill={colors.text} />
            <circle cx={px} cy={py} r={4.5} fill={colors.r} />

            {/* Top label K (collision-aware) */}
            {placedK && (
              <g data-annotation-id="pi-K" style={{ pointerEvents: 'none' }}>
                <text
                  x={placedK.cx}
                  y={placedK.cy}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily="var(--font-math)"
                  fontWeight={600}
                  fontSize={12}
                  fill={colors.k}
                >
                  {kLabelText}
                </text>
              </g>
            )}

            {/* Radius badge (collision-aware with optional leader line) */}
            {placedR && (
              <g style={{ pointerEvents: 'none' }}>
                {placedR.needsLeader && (
                  <line
                    x1={placedR.leaderFrom.x}
                    y1={placedR.leaderFrom.y}
                    x2={placedR.leaderTo.x}
                    y2={placedR.leaderTo.y}
                    stroke={colors.r}
                    strokeWidth={0.9}
                    strokeDasharray="2 2"
                    opacity={0.75}
                  />
                )}
                <g data-annotation-id="pi-r">
                  <rect
                    x={placedR.cx - rBadgeW / 2}
                    y={placedR.cy - rBadgeH / 2}
                    width={rBadgeW}
                    height={rBadgeH}
                    rx={4}
                    fill={colors.badgeBg}
                    stroke={colors.r}
                    strokeWidth={0.9}
                  />
                  <text
                    x={placedR.cx}
                    y={placedR.cy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily="var(--font-math)"
                    fontWeight={600}
                    fontSize={10.5}
                    fill={colors.r}
                  >
                    {rLabelText}
                  </text>
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Exact symbolic quantities & constant ratio π = K / d */}
        <div className="md:col-span-7 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-blue-200/80 dark:border-blue-900/70 bg-blue-50/40 dark:bg-blue-950/20 p-3 space-y-1">
              <p className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                Jari-jari (<span className="font-math italic">r</span>)
              </p>
              <p className="font-math text-lg font-bold text-slate-900 dark:text-white">
                {rText}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Pusat ke keliling
              </p>
            </div>

            <div className="rounded-lg border border-rose-200/80 dark:border-rose-900/70 bg-rose-50/40 dark:bg-rose-950/20 p-3 space-y-1">
              <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                Diameter (<span className="font-math italic">d = 2r</span>)
              </p>
              <p className="font-math text-lg font-bold text-slate-900 dark:text-white" data-testid="pi-lab-diameter">
                {dText}
              </p>
              <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                2 × {rText} = {dText}
              </p>
            </div>

            <div className="rounded-lg border border-teal-200/80 dark:border-teal-900/70 bg-teal-50/40 dark:bg-teal-950/20 p-3 space-y-1">
              <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                Keliling (<span className="font-math italic">K = 2πr</span>)
              </p>
              <p className="font-math text-lg font-bold text-slate-900 dark:text-white" data-testid="pi-lab-circumference">
                {kSymbolicText}
              </p>
              <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                ≈ {geo.circumference.toFixed(4)}
              </p>
            </div>
          </div>

          {/* Constant Ratio Formula K / d = π */}
          <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2">
            <div className="min-h-[48px] flex flex-wrap items-center gap-x-2 gap-y-1.5 font-math text-base text-slate-900 dark:text-white">
              <MathFraction
                numerator={<span className="italic font-semibold text-teal-700 dark:text-teal-400">K</span>}
                denominator={<span className="italic font-semibold text-rose-600 dark:text-rose-400">d</span>}
                size="sm"
              />
              <span>=</span>
              <MathFraction
                numerator={<span className="text-teal-700 dark:text-teal-400">{kSymbolicText}</span>}
                denominator={<span className="text-rose-600 dark:text-rose-400">{dText}</span>}
                size="sm"
              />
              <span>=</span>
              <span className="text-lg font-bold text-violet-700 dark:text-violet-400" data-testid="pi-lab-ratio">
                π
              </span>
              <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                (≈ 3.14159265)
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <span className="font-math font-semibold">π</span> adalah konstanta yang menyatakan berapa kali panjang
              diameter terkandung dalam keliling sebuah lingkaran. Berapa pun nilai{' '}
              <span className="font-math italic">r</span>, rasio{' '}
              <span className="font-math italic">K / d</span> selalu tepat sama dengan{' '}
              <span className="font-math font-semibold">π</span>.
            </p>
          </div>
        </div>
      </div>

      {/* Radius Independence Comparison Table (General Circle Geometry) */}
      <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-2.5">
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Mengapa Mengubah Jari-Jari (<span className="font-math italic">r = {rText}</span>) Tidak Mengubah Nilai Trigonometri?
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3 space-y-1.5">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              Berubah saat <span className="font-math italic">r</span> diubah:
            </p>
            <ul className="space-y-1 text-slate-600 dark:text-slate-400 font-mono-tabular">
              <li>
                Diameter <span className="font-math italic">d = 2r</span> = <strong className="text-slate-900 dark:text-slate-100">{dText}</strong>
              </li>
              <li>
                Keliling <span className="font-math italic">K = 2πr</span> = <strong className="text-slate-900 dark:text-slate-100">{kSymbolicText}</strong> (≈ {geo.circumference.toFixed(4)})
              </li>
              <li>
                Panjang busur <span className="font-math italic">s = rθ</span> ≈ <strong className="text-teal-700 dark:text-teal-400">{geo.arcLength.toFixed(4)}</strong>
              </li>
              <li>
                Koordinat (<span className="font-math italic">x, y</span>) ≈ (
                <span className="text-orange-600 dark:text-orange-400">{geo.x.toFixed(3)}</span>,{' '}
                <span className="text-emerald-600 dark:text-emerald-400">{geo.y.toFixed(3)}</span>)
              </li>
            </ul>
          </div>

          <div className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3 space-y-1.5">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              Tetap konstan (tidak bergantung pada <span className="font-math italic">r</span>):
            </p>
            <ul className="divide-y divide-slate-100/80 dark:divide-slate-800/60 text-slate-600 dark:text-slate-400">
              <li className="h-[36px] flex items-center justify-between gap-2">
                <span>Rasio <span className="font-math italic">K / d</span></span>
                <span className="font-math font-semibold text-violet-700 dark:text-violet-400">π ≈ 3.1416</span>
              </li>
              <li className="h-[36px] flex items-center justify-between gap-2">
                <span>Sudut <span className="font-math italic">θ = s / r</span></span>
                <RadianExpr value={trigState.angleRadSymbolic} size="xs" inline showRadUnit className="font-semibold text-teal-700 dark:text-teal-300" />
              </li>
              <li className="h-[36px] flex items-center justify-between gap-2">
                <span><span className="font-math">sin θ = y / r</span></span>
                <SymbolicExpr value={trigState.sin} size="xs" className="font-semibold text-emerald-700 dark:text-emerald-400" />
              </li>
              <li className="h-[36px] flex items-center justify-between gap-2">
                <span><span className="font-math">cos θ = x / r</span></span>
                <SymbolicExpr value={trigState.cos} size="xs" className="font-semibold text-orange-700 dark:text-orange-400" />
              </li>
              <li className="h-[36px] flex items-center justify-between gap-2">
                <span><span className="font-math">tan θ = y / x</span></span>
                {trigState.tan.isUndefined ? (
                  <span className="font-semibold text-rose-600 dark:text-rose-400">Tidak Terdefinisi</span>
                ) : (
                  <SymbolicExpr value={trigState.tan} size="xs" className="font-semibold text-violet-700 dark:text-violet-400" />
                )}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. Circumference Unrolling Visualization (K = πd = 3d + 0.14159... d)
 * ============================================================================ */

interface CircumferenceUnrollVisualProps {
  radius: number;
  isDark: boolean;
}

export function CircumferenceUnrollVisual({ radius, isDark }: CircumferenceUnrollVisualProps) {
  const [isUnrolled, setIsUnrolled] = useState(false);
  const [progress, setProgress] = useState(0); // 0 = circle, 1 = completely unrolled
  const progressRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const target = isUnrolled ? 1 : 0;
    const startVal = progressRef.current;
    if (Math.abs(target - startVal) < 1e-4) {
      return;
    }
    const duration = 680;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / duration);
      // Smooth cubic ease-in-out
      const eased = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
      const next = rawT < 1 ? startVal + (target - startVal) * eased : target;
      progressRef.current = next;
      setProgress(next);
      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isUnrolled]);

  // Fixed SVG coordinate geometry preserving exact π : 1 scale (K = π · d) with full margins on both sides
  const svgW = 560;
  const svgH = 210;
  const startX = 72;
  const baseLineY = 128;
  const dPx = 128; // 1 diameter = 128px
  const rPx = dPx / 2; // radius = 64px -> left edge 8px, right ghost circle edge 72 + 128π + 64 ≈ 538.1px < 560px
  const kPx = Math.PI * dPx;

  const rolledDist = progress * kPx;
  const circleCx = startX + rolledDist;
  const circleCy = baseLineY - rPx;

  // Remaining curled portion of the circumference on the rolling circle:
  // As the circle rolls right by rolledDist, angle rolled = rolledDist / rPx = 2π * progress
  const remainingFraction = Math.max(0, 1 - progress);
  const remainingSweepRad = remainingFraction * 2 * Math.PI;

  const curledArcPath = (() => {
    if (remainingFraction < 0.005) return '';
    if (remainingFraction > 0.995) {
      return `M ${circleCx} ${baseLineY} A ${rPx} ${rPx} 0 1 1 ${circleCx} ${circleCy - rPx} A ${rPx} ${rPx} 0 1 1 ${circleCx} ${baseLineY}`;
    }
    // Bottom contact point is at math angle -π/2 (SVG y = +rPx below center)
    // Remaining arc starts at bottom contact point and goes clockwise/counter-clockwise around circle
    const startAngle = Math.PI / 2; // SVG angle pointing straight down
    const endAngle = startAngle - remainingSweepRad;
    const x1 = circleCx + rPx * Math.cos(startAngle);
    const y1 = circleCy + rPx * Math.sin(startAngle);
    const x2 = circleCx + rPx * Math.cos(endAngle);
    const y2 = circleCy + rPx * Math.sin(endAngle);
    const largeArc = remainingSweepRad > Math.PI ? 1 : 0;
    return `M ${x1} ${y1} A ${rPx} ${rPx} 0 ${largeArc} 0 ${x2} ${y2}`;
  })();

  const colors = isDark
    ? {
        bg: '#0F172A',
        ghost: '#334155',
        k: '#2DD4BF',
        d1: '#FB7185',
        d2: '#F43F5E',
        rem: '#FBBF24',
        text: '#CBD5E1',
        muted: '#94A3B8',
      }
    : {
        bg: '#F8FAFC',
        ghost: '#CBD5E1',
        k: '#0D9488',
        d1: '#E11D48',
        d2: '#BE123C',
        rem: '#D97706',
        text: '#1E293B',
        muted: '#64748B',
      };

  const dValText = formatCleanNumber(2 * radius);
  const kCoeffText = formatCleanNumber(2 * radius);
  const kSym = 2 * radius === 1 ? 'π' : `${kCoeffText}π`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Membentangkan Keliling Lingkaran (<span className="font-math italic">K = πd</span>)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Lihat berapa kali panjang diameter (<span className="font-math italic">d = {dValText}</span>) mengisi keliling penuh (<span className="font-math italic">K = {kSym}</span>).
          </p>
        </div>

        <button
          type="button"
          data-testid="unroll-circumference-btn"
          onClick={() => setIsUnrolled((prev) => !prev)}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
        >
          {isUnrolled ? (
            <>
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembalikan Lingkaran</span>
            </>
          ) : (
            <>
              <UnfoldHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bentangkan Keliling</span>
            </>
          )}
        </button>
      </div>

      {/* Fixed-aspect SVG so unrolling never causes surrounding layout shift */}
      <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto block"
          role="img"
          aria-label="Visualisasi membentangkan keliling lingkaran menjadi garis lurus sepanjang 3,14159 kali diameter"
          data-testid="unroll-svg"
        >
          <rect x={0} y={0} width={svgW} height={svgH} rx={8} fill={colors.bg} />

          {/* Ghost reference outline of the rolling circle */}
          <circle
            cx={circleCx}
            cy={circleCy}
            r={rPx}
            fill="none"
            stroke={colors.ghost}
            strokeWidth={1.25}
            strokeDasharray="4 4"
            opacity={1 - progress * 0.65}
          />

          {/* Diameter line drawn inside the rolling circle */}
          <line
            x1={circleCx - rPx}
            y1={circleCy}
            x2={circleCx + rPx}
            y2={circleCy}
            stroke={colors.d1}
            strokeWidth={2}
            opacity={1 - progress * 0.55}
          />
          {progress < 0.45 && (
            <text
              x={circleCx}
              y={circleCy - 8}
              textAnchor="middle"
              fontFamily="var(--font-math)"
              fontWeight={600}
              fontSize={11}
              fill={colors.d1}
              opacity={1 - progress * 2}
            >
              d = {dValText}
            </text>
          )}

          {/* Remaining curled circumference */}
          {curledArcPath && (
            <path
              d={curledArcPath}
              fill="none"
              stroke={colors.k}
              strokeWidth={4}
              strokeLinecap="round"
            />
          )}

          {/* Unrolled horizontal circumference segment (Teal) */}
          <line
            x1={startX}
            y1={baseLineY}
            x2={startX + rolledDist}
            y2={baseLineY}
            stroke={colors.k}
            strokeWidth={4.5}
            strokeLinecap="round"
          />

          {/* Contact point dot */}
          <circle cx={circleCx} cy={baseLineY} r={4.5} fill={colors.k} />

          {/* Unrolled K label */}
          {progress > 0.2 && (
            <text
              x={startX + rolledDist / 2}
              y={baseLineY - 12}
              textAnchor="middle"
              fontFamily="var(--font-math)"
              fontWeight={700}
              fontSize={12.5}
              fill={colors.k}
              opacity={Math.min(1, (progress - 0.15) * 1.6)}
            >
              {progress > 0.92 ? `Keliling K = πd ≈ 3.14159 d` : `Membentang...`}
            </text>
          )}

          {/* 3 Full Diameter Segments + 0.14159... d Remainder directly underneath */}
          <g transform={`translate(0, ${baseLineY + 26})`}>
            {[0, 1, 2].map((idx) => {
              const segX = startX + idx * dPx;
              const segFill = idx % 2 === 0 ? colors.d1 : colors.d2;
              return (
                <g key={idx}>
                  <line
                    x1={segX + 1.5}
                    y1={0}
                    x2={segX + dPx - 1.5}
                    y2={0}
                    stroke={segFill}
                    strokeWidth={6}
                    strokeLinecap="butt"
                  />
                  <line x1={segX} y1={-6} x2={segX} y2={6} stroke={colors.text} strokeWidth={1.2} />
                  <text
                    x={segX + dPx / 2}
                    y={20}
                    textAnchor="middle"
                    fontFamily="var(--font-math)"
                    fontWeight={600}
                    fontSize={11.5}
                    fill={segFill}
                  >
                    {idx + 1}d
                  </text>
                </g>
              );
            })}

            {/* Divider at 3d */}
            <line x1={startX + 3 * dPx} y1={-6} x2={startX + 3 * dPx} y2={6} stroke={colors.text} strokeWidth={1.2} />

            {/* Remaining 0.14159265 d segment */}
            <line
              x1={startX + 3 * dPx + 1}
              y1={0}
              x2={startX + kPx}
              y2={0}
              stroke={colors.rem}
              strokeWidth={6}
              strokeLinecap="butt"
            />
            <line x1={startX + kPx} y1={-7} x2={startX + kPx} y2={7} stroke={colors.k} strokeWidth={1.6} />

            {/* Callout for remainder */}
            <text
              x={startX + 3 * dPx + (kPx - 3 * dPx) / 2 + 12}
              y={20}
              textAnchor="middle"
              fontFamily="var(--font-mono)"
              fontWeight={600}
              fontSize={10.5}
              fill={colors.rem}
            >
              +0.1416d
            </text>

            {/* Caption underneath */}
            <text
              x={startX + kPx / 2}
              y={42}
              textAnchor="middle"
              fontFamily="var(--font-sans)"
              fontSize={11}
              fill={colors.muted}
            >
              3 diameter penuh + sisa ≈ 0.14159265 diameter = πd
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. Understanding One Radian ("Apa Itu 1 Radian?")
 * ============================================================================ */

interface OneRadianDemoProps {
  onApplyOneRadian: () => void;
  isDark: boolean;
}

export function OneRadianDemo({ onApplyOneRadian, isDark }: OneRadianDemoProps) {
  const svgW = 360;
  const svgH = 220;
  const cx = 112;
  const cy = 114;
  const rPx = 74;
  // Exact 1 radian arc = 1 * rPx pixels along circumference!
  const endX = cx + rPx * Math.cos(1);
  const endY = cy - rPx * Math.sin(1);

  const colors = isDark
    ? {
        bg: '#0F172A',
        circle: '#334155',
        r: '#60A5FA',
        s: '#2DD4BF',
        theta: '#A78BFA',
        text: '#E2E8F0',
        muted: '#94A3B8',
      }
    : {
        bg: '#F8FAFC',
        circle: '#CBD5E1',
        r: '#2563EB',
        s: '#0D9488',
        theta: '#7C3AED',
        text: '#0F172A',
        muted: '#64748B',
      };

  const arcR = 26;
  const arcEndX = cx + arcR * Math.cos(1);
  const arcEndY = cy - arcR * Math.sin(1);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
      <div className="md:col-span-6 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-auto block"
          role="img"
          aria-label="Visualisasi 1 radian: busur s sama panjang dengan jari-jari r, membentuk sudut sekitar 57,2958 derajat"
          data-testid="one-radian-svg"
        >
          <rect x={0} y={0} width={svgW} height={svgH} rx={8} fill={colors.bg} />

          {/* Base circle */}
          <circle cx={cx} cy={cy} r={rPx} fill="none" stroke={colors.circle} strokeWidth={1.6} />

          {/* Sector fill */}
          <path
            d={`M ${cx} ${cy} L ${cx + rPx} ${cy} A ${rPx} ${rPx} 0 0 0 ${endX} ${endY} Z`}
            fill={colors.s}
            opacity={0.11}
          />

          {/* Initial & terminal radii (Blue) */}
          <line x1={cx} y1={cy} x2={cx + rPx} y2={cy} stroke={colors.r} strokeWidth={3} strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={endX} y2={endY} stroke={colors.r} strokeWidth={2.5} strokeLinecap="round" />

          {/* Highlighted arc s = r (Teal) */}
          <path
            d={`M ${cx + rPx} ${cy} A ${rPx} ${rPx} 0 0 0 ${endX} ${endY}`}
            fill="none"
            stroke={colors.s}
            strokeWidth={4.5}
            strokeLinecap="round"
          />

          {/* Angle arc θ = 1 rad (Violet) */}
          <path
            d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${arcEndX} ${arcEndY}`}
            fill="none"
            stroke={colors.theta}
            strokeWidth={2.2}
          />

          <circle cx={cx} cy={cy} r={3} fill={colors.text} />
          <circle cx={cx + rPx} cy={cy} r={3.5} fill={colors.s} />
          <circle cx={endX} cy={endY} r={4} fill={colors.theta} />

          {/* Labels on circle */}
          <text x={cx + rPx / 2} y={cy + 16} textAnchor="middle" fontFamily="var(--font-math)" fontWeight={700} fontSize={12} fill={colors.r}>
            r
          </text>
          <text
            x={cx + (rPx + 18) * Math.cos(0.5)}
            y={cy - (rPx + 18) * Math.sin(0.5)}
            textAnchor="start"
            fontFamily="var(--font-math)"
            fontWeight={700}
            fontSize={12}
            fill={colors.s}
          >
            s = r
          </text>
          <text
            x={cx + (arcR + 17) * Math.cos(0.48)}
            y={cy - (arcR + 17) * Math.sin(0.48)}
            textAnchor="middle"
            fontFamily="var(--font-math)"
            fontWeight={700}
            fontSize={11}
            fill={colors.theta}
          >
            1 rad
          </text>

          {/* Direct Visual Length Comparison Bars on the right (exact identical length = rPx = 74px!) */}
          <g transform="translate(226, 62)">
            <text x={0} y={0} fontFamily="var(--font-sans)" fontWeight={600} fontSize={11} fill={colors.text}>
              Perbandingan Panjang
            </text>

            <text x={0} y={28} fontFamily="var(--font-sans)" fontSize={10.5} fill={colors.r} fontWeight={600}>
              Jari-jari (r)
            </text>
            <line x1={0} y1={38} x2={rPx} y2={38} stroke={colors.r} strokeWidth={5} strokeLinecap="round" />

            <text x={0} y={66} fontFamily="var(--font-sans)" fontSize={10.5} fill={colors.s} fontWeight={600}>
              Busur diluruskan (s)
            </text>
            <line x1={0} y1={76} x2={rPx} y2={76} stroke={colors.s} strokeWidth={5} strokeLinecap="round" />

            {/* Equal length bracket guide */}
            <line x1={rPx} y1={34} x2={rPx} y2={82} stroke={colors.muted} strokeWidth={1} strokeDasharray="3 2" />
            <text x={0} y={102} fontFamily="var(--font-math)" fontSize={11} fontWeight={600} fill={colors.text}>
              Panjang sama persis: s = r
            </text>
          </g>
        </svg>
      </div>

      <div className="md:col-span-6 space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
        <p className="leading-relaxed">
          <strong className="text-slate-900 dark:text-white">1 radian</strong> adalah besar sudut pusat yang terbentuk
          ketika panjang busur lingkaran (<span className="font-math italic text-teal-700 dark:text-teal-400 font-semibold">s</span>)
          tepat sama dengan panjang jari-jarinya (<span className="font-math italic text-blue-600 dark:text-blue-400 font-semibold">r</span>).
        </p>

        <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3 space-y-1.5 font-math text-sm sm:text-base text-slate-900 dark:text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              <span className="italic text-teal-700 dark:text-teal-400">s</span> ={' '}
              <span className="italic text-blue-600 dark:text-blue-400">r</span>
            </span>
            <span className="text-slate-400">→</span>
            <span className="italic text-violet-600 dark:text-violet-400">θ</span>
            <span>=</span>
            <MathFraction
              numerator={<span className="italic text-teal-700 dark:text-teal-400">s</span>}
              denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
              size="sm"
            />
            <span>=</span>
            <MathFraction
              numerator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
              denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
              size="sm"
            />
            <span>=</span>
            <span className="font-semibold text-teal-700 dark:text-teal-300">1 radian</span>
          </div>
          <p className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            1 rad = 180° / π ≈ {ONE_RADIAN_DEG.toFixed(4)}°
          </p>
        </div>

        <button
          type="button"
          data-testid="demo-apply-one-radian-btn"
          onClick={onApplyOneRadian}
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-700 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
        >
          <span>Tampilkan 1 Radian di Lingkaran Utama</span>
        </button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. Why 180° = π Radians? (Semicircle = 3r + 0.14159... r + Straighten Toggle)
 * ============================================================================ */

interface SemicirclePiDemoProps {
  isDark: boolean;
}

export function SemicirclePiDemo({ isDark }: SemicirclePiDemoProps) {
  const [straightened, setStraightened] = useState(false);

  const svgW = 460;
  const svgH = 225;
  const cx = 230;
  const cy = 152;
  const rPx = 112; // 3 full radii = 336px, π * rPx ≈ 351.86px (fits cleanly inside 460px!)

  const colors = isDark
    ? {
        bg: '#0F172A',
        circle: '#334155',
        r: '#60A5FA',
        seg1: '#2DD4BF',
        seg2: '#38BDF8',
        seg3: '#818CF8',
        rem: '#FBBF24',
        text: '#E2E8F0',
        muted: '#94A3B8',
      }
    : {
        bg: '#F8FAFC',
        circle: '#CBD5E1',
        r: '#2563EB',
        seg1: '#0D9488',
        seg2: '#0284C7',
        seg3: '#6366F1',
        rem: '#D97706',
        text: '#0F172A',
        muted: '#64748B',
      };

  const arcSegment = (startRad: number, endRad: number) => {
    const x1 = cx + rPx * Math.cos(startRad);
    const y1 = cy - rPx * Math.sin(startRad);
    const x2 = cx + rPx * Math.cos(endRad);
    const y2 = cy - rPx * Math.sin(endRad);
    return `M ${x1} ${y1} A ${rPx} ${rPx} 0 0 0 ${x2} ${y2}`;
  };

  const intervals: Array<{ start: number; end: number; color: string; label: string }> = [
    { start: 0, end: 1, color: colors.seg1, label: '1 rad (r)' },
    { start: 1, end: 2, color: colors.seg2, label: '2 rad (r)' },
    { start: 2, end: 3, color: colors.seg3, label: '3 rad (r)' },
    { start: 3, end: Math.PI, color: colors.rem, label: '+0.1416r' },
  ];

  // Straightened bar geometry (exact same scale: 1 rad = rPx = 112px -> total = π * 112 ≈ 351.86px)
  const barStartX = (svgW - Math.PI * rPx) / 2;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Busur setengah lingkaran (<span className="font-math italic">s = πr</span>) memuat tepat 3 segmen jari-jari penuh ditambah sisa{' '}
          <span className="font-mono-tabular font-semibold">≈ 0.14159r</span>.
        </p>

        <button
          type="button"
          data-testid="straighten-semicircle-btn"
          onClick={() => setStraightened((prev) => !prev)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          {straightened ? 'Lihat Busur Setengah Lingkaran' : 'Luruskan Busur Setengah Lingkaran'}
        </button>
      </div>

      {/* Fixed viewBox SVG for both curved semicircle and straightened comparison */}
      <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-2">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full max-w-[480px] h-auto mx-auto block"
          role="img"
          aria-label="Busur setengah lingkaran sama dengan 3,14159 kali panjang jari-jari sehingga 180 derajat sama dengan pi radian"
          data-testid="semicircle-pi-svg"
        >
          <rect x={0} y={0} width={svgW} height={svgH} rx={8} fill={colors.bg} />

          {!straightened ? (
            <g>
              {/* Faint bottom half of circle */}
              <path
                d={`M ${cx - rPx} ${cy} A ${rPx} ${rPx} 0 0 0 ${cx + rPx} ${cy}`}
                fill="none"
                stroke={colors.circle}
                strokeWidth={1.2}
                strokeDasharray="4 4"
                opacity={0.55}
              />

              {/* Horizontal diameter baseline (180°) */}
              <line x1={cx - rPx} y1={cy} x2={cx + rPx} y2={cy} stroke={colors.circle} strokeWidth={1.6} />

              {/* Reference radius r (Blue) on right */}
              <line x1={cx} y1={cy} x2={cx + rPx} y2={cy} stroke={colors.r} strokeWidth={3} strokeLinecap="round" />
              <text x={cx + rPx / 2} y={cy + 18} textAnchor="middle" fontFamily="var(--font-math)" fontWeight={700} fontSize={12} fill={colors.r}>
                r
              </text>

              {/* Radial divider spokes at 1 rad, 2 rad, 3 rad */}
              {[1, 2, 3].map((radVal) => {
                const tx = cx + rPx * Math.cos(radVal);
                const ty = cy - rPx * Math.sin(radVal);
                return (
                  <g key={radVal}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={tx}
                      y2={ty}
                      stroke={colors.circle}
                      strokeWidth={1}
                      strokeDasharray="3 3"
                    />
                    <circle cx={tx} cy={ty} r={3.5} fill={colors.text} />
                  </g>
                );
              })}

              {/* 3 full radius-length arc intervals + 0.14159r remainder */}
              {intervals.map((seg, i) => {
                const mid = (seg.start + seg.end) / 2;
                const lx = cx + (rPx + 22) * Math.cos(mid);
                const ly = cy - (rPx + 22) * Math.sin(mid);
                return (
                  <g key={i}>
                    <path
                      d={arcSegment(seg.start, seg.end)}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={5.5}
                      strokeLinecap="butt"
                    />
                    <text
                      x={i === 3 ? lx - 14 : lx}
                      y={i === 3 ? ly - 6 : ly}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontFamily="var(--font-math)"
                      fontWeight={700}
                      fontSize={i === 3 ? 10.5 : 11}
                      fill={seg.color}
                    >
                      {seg.label}
                    </text>
                  </g>
                );
              })}

              <circle cx={cx} cy={cy} r={3.5} fill={colors.text} />
              <circle cx={cx + rPx} cy={cy} r={4} fill={colors.seg1} />
              <circle cx={cx - rPx} cy={cy} r={4} fill={colors.rem} />

              <text x={cx} y={cy + 40} textAnchor="middle" fontFamily="var(--font-math)" fontWeight={700} fontSize={12.5} fill={colors.text}>
                Setengah Lingkaran (180°) → s = πr ≈ 3.14159 r → θ = π radian
              </text>
            </g>
          ) : (
            <g>
              <text x={svgW / 2} y={36} textAnchor="middle" fontFamily="var(--font-sans)" fontWeight={600} fontSize={12} fill={colors.text}>
                Busur Setengah Lingkaran Diluruskan (s = πr)
              </text>

              {/* Straightened semicircular arc */}
              <line
                x1={barStartX}
                y1={76}
                x2={barStartX + Math.PI * rPx}
                y2={76}
                stroke={colors.seg1}
                strokeWidth={6}
                strokeLinecap="round"
              />
              <text x={svgW / 2} y={62} textAnchor="middle" fontFamily="var(--font-math)" fontWeight={700} fontSize={12} fill={colors.seg1}>
                s = K / 2 = πr ≈ 3.14159 r
              </text>

              {/* 3 full radius bars + 0.14159r remainder directly below */}
              {[0, 1, 2].map((idx) => {
                const sx = barStartX + idx * rPx;
                const col = intervals[idx].color;
                return (
                  <g key={idx}>
                    <line x1={sx + 1.5} y1={122} x2={sx + rPx - 1.5} y2={122} stroke={col} strokeWidth={7} />
                    <line x1={sx} y1={114} x2={sx} y2={130} stroke={colors.text} strokeWidth={1.2} />
                    <text x={sx + rPx / 2} y={145} textAnchor="middle" fontFamily="var(--font-math)" fontWeight={700} fontSize={12} fill={col}>
                      {idx + 1}r ({idx + 1} rad)
                    </text>
                  </g>
                );
              })}
              <line x1={barStartX + 3 * rPx} y1={114} x2={barStartX + 3 * rPx} y2={130} stroke={colors.text} strokeWidth={1.2} />
              <line
                x1={barStartX + 3 * rPx + 1}
                y1={122}
                x2={barStartX + Math.PI * rPx}
                y2={122}
                stroke={colors.rem}
                strokeWidth={7}
              />
              <line x1={barStartX + Math.PI * rPx} y1={113} x2={barStartX + Math.PI * rPx} y2={131} stroke={colors.seg1} strokeWidth={1.5} />

              <text
                x={barStartX + 3 * rPx + ((Math.PI - 3) * rPx) / 2 + 12}
                y={145}
                textAnchor="middle"
                fontFamily="var(--font-mono)"
                fontWeight={700}
                fontSize={10.5}
                fill={colors.rem}
              >
                +0.1416r
              </text>

              <text x={svgW / 2} y={185} textAnchor="middle" fontFamily="var(--font-sans)" fontSize={11.5} fill={colors.muted}>
                Tepat 3 jari-jari penuh + 0.14159... jari-jari = π jari-jari → θ = s/r = π rad
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
