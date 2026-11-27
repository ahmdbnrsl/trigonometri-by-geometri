import React from 'react';
import { TrigMode, TrigState } from '../math/trigMath';
import { AngleUnit, formatAnglePlain } from '../math/radianMath';
import { VisualizationSettingsState } from '../types';
import { MathFraction, SvgSymbolicBadge, SymbolicExpr } from './MathDisplay';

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
      }
    : {
        cos: '#EA580C',
        sin: '#16A34A',
        hyp: '#2563EB',
        alpha: '#D97706',
        muted: '#64748B',
        fill: 'rgba(37, 99, 235, 0.06)',
        badgeBg: 'rgba(248, 250, 252, 0.94)',
      };

  // Compute proportional right triangle geometry matching the reference triangle's real proportions
  const svgW = 360;
  const svgH = 228;
  const maxTriW = 160;
  const maxTriH = 136;

  // Real ratios from reference angle α: cos(α) = sideX, sin(α) = sideY
  const scale = Math.min(
    state.sideX > 0.001 ? maxTriW / state.sideX : maxTriW,
    state.sideY > 0.001 ? maxTriH / state.sideY : maxTriH,
    166
  );
  const drawW = Math.max(22, state.sideX * scale);
  const drawH = Math.max(22, state.sideY * scale);

  // Center the triangle inside the SVG viewport leaving room for symbolic fraction labels
  const baseLeftX = (svgW - drawW) / 2 - 14;
  const baseY = (svgH + drawH) / 2 - 4;
  const rightX = baseLeftX + drawW;
  const topY = baseY - drawH;

  // Right angle marker at (rightX, baseY)
  const ra = Math.min(13, drawW * 0.25, drawH * 0.25);

  // Reference angle arc at (baseLeftX, baseY)
  const alphaArcR = Math.min(26, drawW * 0.42, Math.hypot(drawW, drawH) * 0.3);
  const alphaRad = Math.atan2(drawH, drawW);
  const arcEndX = baseLeftX + alphaArcR * Math.cos(alphaRad);
  const arcEndY = baseY - alphaArcR * Math.sin(alphaRad);

  // Position α label cleanly outside bottom-left vertex so it never overlaps hypotenuse or right angle
  const alphaTextX = baseLeftX - 10;
  const alphaTextY = baseY + 18;

  const renderVal = (val: typeof state.absX) =>
    settings.showExactValues && val.isExact ? (
      <SymbolicExpr value={val} size="sm" />
    ) : (
      <span className="font-mono-tabular text-xs">
        {val.isDecimalExact ? '' : '≈'}
        {val.decimalText}
      </span>
    );

  return (
    <section
      aria-label="Eksplorasi Perbandingan Sisi Segitiga"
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

      {/* Dynamic Secondary Proportional Right Triangle — locked responsive container height across quadrant & axis angles */}
      <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800/80 p-3 flex items-center justify-center min-h-[212px] sm:min-h-[240px]">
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
            <text
              x={alphaTextX}
              y={alphaTextY}
              fontFamily="var(--font-math)"
              fontStyle="italic"
              fontWeight={700}
              fontSize={angleUnit === 'both' ? 11 : 13}
              fill={colors.alpha}
              textAnchor="end"
              dominantBaseline="central"
            >
              α = {refAngleLabel}
            </text>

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
            <SvgSymbolicBadge
              value={state.absX}
              cx={(baseLeftX + rightX) / 2 + 12}
              cy={baseY + 26}
              fill={colors.cos}
              prefix="Samping = "
              fontSize={11.5}
              showExact={settings.showExactValues}
              opacity={cosHighlighted ? 1 : 0.45}
            />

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
            <SvgSymbolicBadge
              value={state.absY}
              cx={Math.min(svgW - 44, rightX + 46)}
              cy={(baseY + topY) / 2}
              fill={colors.sin}
              prefix="Depan = "
              fontSize={11.5}
              showExact={settings.showExactValues}
              opacity={sinHighlighted ? 1 : 0.45}
            />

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
            <text
              x={(baseLeftX + rightX) / 2 - 14}
              y={(baseY + topY) / 2 - 14}
              textAnchor="end"
              dominantBaseline="central"
              fontSize={11.5}
              fontWeight={600}
              fill={colors.hyp}
              opacity={hypHighlighted ? 1 : 0.45}
            >
              Miring (r = 1)
            </text>
          </svg>
        )}
      </div>

      {/* Color-Coded Trigonometric Ratio Formulas — reserved row heights eliminate vertical jitter */}
      <div className="space-y-3">
        {mode === 'sin' && (
          <div className="space-y-2 text-sm">
            <div className="min-h-[60px] flex flex-wrap items-center gap-x-2 gap-y-1.5 text-slate-800 dark:text-slate-200">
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
                  <span className="font-math">=</span>
                  <MathFraction
                    numerator={<span className="text-emerald-600 dark:text-emerald-400">{renderVal(state.absY)}</span>}
                    denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                    size="sm"
                  />
                  <span className="font-math">{state.refSin.isExact ? '=' : '≈'}</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {renderVal(state.refSin)}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Berada pada sumbu koordinat — nilai dibaca langsung dari definisi lingkaran satuan di bawah.
                </span>
              )}
            </div>

            <div className="min-h-[60px] flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white">
              <span className="font-math font-semibold">
                sin <span className="italic text-violet-600 dark:text-violet-400">θ</span> =
              </span>
              <MathFraction
                numerator={<span className="italic text-emerald-600 dark:text-emerald-400">y</span>}
                denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                size="sm"
              />
              <span className="font-math">=</span>
              <MathFraction
                numerator={<span className="text-emerald-600 dark:text-emerald-400">{renderVal(state.sin)}</span>}
                denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                size="sm"
              />
              <span className="font-math">{state.sin.isExact ? '=' : '≈'}</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                {renderVal(state.sin)}
              </span>
            </div>

            <p className="min-h-[54px] text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Sinus menyatakan posisi vertikal (<span className="font-math italic text-emerald-600 dark:text-emerald-400 font-semibold">y</span>) terhadap jari-jari (<span className="font-math italic text-blue-600 dark:text-blue-400 font-semibold">r</span>). Titik di atas sumbu horizontal menghasilkan sinus positif, sedangkan titik di bawah menghasilkan sinus negatif.
            </p>
          </div>
        )}

        {mode === 'cos' && (
          <div className="space-y-2 text-sm">
            <div className="min-h-[60px] flex flex-wrap items-center gap-x-2 gap-y-1.5 text-slate-800 dark:text-slate-200">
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
                  <span className="font-math">=</span>
                  <MathFraction
                    numerator={<span className="text-orange-600 dark:text-orange-400">{renderVal(state.absX)}</span>}
                    denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                    size="sm"
                  />
                  <span className="font-math">{state.refCos.isExact ? '=' : '≈'}</span>
                  <span className="font-semibold text-orange-700 dark:text-orange-400">
                    {renderVal(state.refCos)}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Berada pada sumbu koordinat — nilai dibaca langsung dari definisi lingkaran satuan di bawah.
                </span>
              )}
            </div>

            <div className="min-h-[60px] flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white">
              <span className="font-math font-semibold">
                cos <span className="italic text-violet-600 dark:text-violet-400">θ</span> =
              </span>
              <MathFraction
                numerator={<span className="italic text-orange-600 dark:text-orange-400">x</span>}
                denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                size="sm"
              />
              <span className="font-math">=</span>
              <MathFraction
                numerator={<span className="text-orange-600 dark:text-orange-400">{renderVal(state.cos)}</span>}
                denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                size="sm"
              />
              <span className="font-math">{state.cos.isExact ? '=' : '≈'}</span>
              <span className="font-semibold text-orange-700 dark:text-orange-400">
                {renderVal(state.cos)}
              </span>
            </div>

            <p className="min-h-[54px] text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Cosinus menyatakan posisi horizontal (<span className="font-math italic text-orange-600 dark:text-orange-400 font-semibold">x</span>) terhadap jari-jari (<span className="font-math italic text-blue-600 dark:text-blue-400 font-semibold">r</span>). Titik di sebelah kanan sumbu vertikal menghasilkan cosinus positif, sedangkan titik di sebelah kiri menghasilkan cosinus negatif.
            </p>
          </div>
        )}

        {mode === 'tan' && (
          <div className="space-y-2 text-sm">
            <div className="min-h-[60px] flex flex-wrap items-center gap-x-2 gap-y-1.5 text-slate-800 dark:text-slate-200">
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
                  <span className="font-math">{state.refTan.isExact ? '=' : '≈'}</span>
                  <span className="font-semibold text-violet-700 dark:text-violet-400">
                    {renderVal(state.refTan)}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Berada pada sumbu koordinat — nilai dibaca langsung dari rasio y / x di bawah.
                </span>
              )}
            </div>

            <div className="min-h-[60px] flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white">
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
              <span className="font-math">{state.tan.isUndefined || state.tan.isExact ? '=' : '≈'}</span>
              {state.tan.isUndefined ? (
                <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  Tidak Terdefinisi (x = 0)
                </span>
              ) : (
                <span className="font-semibold text-violet-700 dark:text-violet-400">
                  {renderVal(state.tan)}
                </span>
              )}
            </div>

            <p className="min-h-[54px] text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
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
