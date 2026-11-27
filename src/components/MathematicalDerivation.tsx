import React from 'react';
import { getQuadrantSignInfo, TrigMode, TrigState } from '../math/trigMath';
import { AngleUnit, formatAnglePlain, getRadianReferenceIdentity } from '../math/radianMath';
import { MathFraction, RadianExpr, SymbolicExpr } from './MathDisplay';

interface MathematicalDerivationProps {
  state: TrigState;
  mode: TrigMode;
  angleUnit: AngleUnit;
  onAngleUnitChange?: (unit: AngleUnit) => void;
}

export function MathematicalDerivation({
  state,
  mode,
  angleUnit,
  onAngleUnitChange,
}: MathematicalDerivationProps) {
  const { angleDegFormatted, refAngleDegFormatted, quadrant, isAxisAngle } = state;
  const qInfo = getQuadrantSignInfo(quadrant);
  const useRad = angleUnit === 'rad';

  const funcLabel = mode === 'sin' ? 'sin' : mode === 'cos' ? 'cos' : 'tan';
  const targetVal = mode === 'sin' ? state.sin : mode === 'cos' ? state.cos : state.tan;
  const refVal = mode === 'sin' ? state.refSin : mode === 'cos' ? state.refCos : state.refTan;
  const isNegative = targetVal.sign < 0;

  const funcColor =
    mode === 'sin'
      ? 'text-emerald-700 dark:text-emerald-400'
      : mode === 'cos'
        ? 'text-orange-700 dark:text-orange-400'
        : 'text-violet-700 dark:text-violet-400';

  const thetaRadText = state.angleRadSymbolic.isExactOneRad
    ? '1 rad'
    : state.angleRadSymbolic.isExactPiMultiple
      ? state.angleRadSymbolic.plainText
      : `${state.angleRadSymbolic.decimalText} rad`;

  const refRadText = state.refRadSymbolic.isExactOneRad
    ? '1 rad'
    : state.refRadSymbolic.isExactPiMultiple
      ? state.refRadSymbolic.plainText
      : `${state.refRadSymbolic.decimalText} rad`;

  const activeThetaText = useRad ? thetaRadText : `${angleDegFormatted}°`;
  const activeRefText = useRad ? refRadText : `${refAngleDegFormatted}°`;
  const headerAngleText = formatAnglePlain(state.angleDeg, angleUnit, { compactBoth: true });

  const getRelationFormula = () => {
    if (quadrant === 'axis') return 'θ';
    if (useRad) return getRadianReferenceIdentity(quadrant);
    if (quadrant === 'I') return 'α';
    if (quadrant === 'II') return '180° − α';
    if (quadrant === 'III') return '180° + α';
    return '360° − α';
  };

  const getSubstitutedAngle = () => {
    if (useRad) {
      if (quadrant === 'I') return refRadText;
      if (quadrant === 'II') return `π − ${refRadText}`;
      if (quadrant === 'III') return `π + ${refRadText}`;
      return `2π − ${refRadText}`;
    }
    if (quadrant === 'I') return `${refAngleDegFormatted}°`;
    if (quadrant === 'II') return `180° − ${refAngleDegFormatted}°`;
    if (quadrant === 'III') return `180° + ${refAngleDegFormatted}°`;
    return `360° − ${refAngleDegFormatted}°`;
  };

  const getWhyRelationText = () => {
    if (useRad) {
      if (quadrant === 'I') {
        return `Di Kuadran I, sisi terminal berada langsung di atas sumbu x positif, sehingga θ = α.`;
      }
      if (quadrant === 'II') {
        return `Di Kuadran II, sisi terminal kurang α dari setengah lingkaran π (180°), sehingga digunakan pengurangan: π − ${thetaRadText} = ${refRadText}.`;
      }
      if (quadrant === 'III') {
        return `Di Kuadran III, sisi terminal melewati setengah lingkaran π (180°) sebesar α, sehingga digunakan penjumlahan: ${thetaRadText} = π + ${refRadText}.`;
      }
      return `Di Kuadran IV, sisi terminal kurang α dari satu putaran penuh 2π (360°), sehingga digunakan pengurangan: 2π − ${thetaRadText} = ${refRadText}.`;
    }
    if (quadrant === 'I') {
      return `Di Kuadran I, sisi terminal berada langsung di atas sumbu x positif, sehingga θ = α.`;
    }
    if (quadrant === 'II') {
      return `Di Kuadran II, sisi terminal kurang α dari garis mendatar 180°, sehingga digunakan pengurangan: 180° − ${angleDegFormatted}° = ${refAngleDegFormatted}°.`;
    }
    if (quadrant === 'III') {
      return `Di Kuadran III, sisi terminal melewati garis mendatar 180° sebesar α, sehingga digunakan penjumlahan: ${angleDegFormatted}° = 180° + ${refAngleDegFormatted}°.`;
    }
    return `Di Kuadran IV, sisi terminal kurang α dari satu putaran penuh 360°, sehingga digunakan pengurangan: 360° − ${angleDegFormatted}° = ${refAngleDegFormatted}°.`;
  };

  const getInterpretationText = () => {
    if (isAxisAngle) {
      if (mode === 'tan' && state.tan.isUndefined) {
        return `Karena titik P terletak pada ${state.axisLabel}, koordinat horizontal x = 0. Pembagian y / 0 tidak terdefinisi.`;
      }
      if (mode === 'sin') {
        return `Titik P berada tepat pada ${state.axisLabel} dengan koordinat y = ${state.sin.plainText}, sehingga sin(${activeThetaText}) = ${state.sin.plainText}.`;
      }
      if (mode === 'cos') {
        return `Titik P berada tepat pada ${state.axisLabel} dengan koordinat x = ${state.cos.plainText}, sehingga cos(${activeThetaText}) = ${state.cos.plainText}.`;
      }
      return `Karena titik P terletak pada ${state.axisLabel}, koordinat y = 0 dan x = ${state.cos.plainText}, sehingga tan(${activeThetaText}) = 0.`;
    }

    if (mode === 'sin') {
      return `Koordinat vertikal berada ${qInfo.yDirection}, sehingga nilai sinus ${state.sin.sign > 0 ? 'positif' : 'negatif'}.`;
    }
    if (mode === 'cos') {
      return `Koordinat horizontal berada ${qInfo.xDirection}, sehingga nilai cosinus ${state.cos.sign > 0 ? 'positif' : 'negatif'}.`;
    }
    return state.tan.sign > 0
      ? `Koordinat x (${state.cos.plainText}) dan y (${state.sin.plainText}) memiliki tanda yang sama di ${state.locationLabel}, sehingga nilai tangen positif.`
      : `Koordinat x (${state.cos.plainText}) dan y (${state.sin.plainText}) memiliki tanda yang berlawanan di ${state.locationLabel}, sehingga nilai tangen negatif.`;
  };

  const renderHeaderToggle = () =>
    onAngleUnitChange ? (
      <div
        role="group"
        aria-label="Notasi penurunan matematis"
        className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 p-0.5 text-[11px] shrink-0"
      >
        <button
          type="button"
          onClick={() => onAngleUnitChange('deg')}
          aria-pressed={!useRad}
          className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
            !useRad
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Derajat
        </button>
        <button
          type="button"
          onClick={() => onAngleUnitChange('rad')}
          aria-pressed={useRad}
          className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
            useRad
              ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-2xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Radian
        </button>
      </div>
    ) : null;

  const renderEquivalenceLine = () => (
    <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 px-3 py-2 text-xs space-y-1">
      <div className="min-h-[34px] flex flex-wrap items-center gap-x-1.5 gap-y-1 font-math text-sm text-slate-900 dark:text-slate-100">
        <span>{funcLabel}({angleDegFormatted}°) =</span>
        <span className="inline-flex items-baseline">
          <span>{funcLabel}(</span>
          <RadianExpr value={state.angleRadSymbolic} size="xs" inline />
          <span>)</span>
        </span>
        <span>{targetVal.isUndefined || targetVal.isExact ? '=' : '≈'}</span>
        {targetVal.isUndefined ? (
          <span className="font-sans text-xs font-semibold text-rose-600 dark:text-rose-400">
            Tidak Terdefinisi
          </span>
        ) : (
          <SymbolicExpr value={targetVal} size="sm" className={`font-semibold ${funcColor}`} />
        )}
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
        Derajat dan radian hanyalah sistem pengukuran berbeda untuk sudut geometris yang sama — nilai trigonometrinya tidak pernah berubah.
      </p>
    </div>
  );

  // Axis angle derivation
  if (isAxisAngle) {
    return (
      <section
        aria-label="Penurunan Matematis Langkah demi Langkah"
        data-testid="math-derivation-section"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Penurunan Matematis
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Langkah menentukan {funcLabel}({headerAngleText}) pada sumbu koordinat
            </p>
          </div>
          {renderHeaderToggle()}
        </div>

        <ol className="space-y-3 text-sm">
          <li className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Langkah 1 — Menentukan posisi sudut
            </p>
            <p className="text-slate-800 dark:text-slate-200">
              <span className="font-mono-tabular font-semibold">{activeThetaText}</span> terletak tepat pada{' '}
              <span className="font-semibold text-slate-900 dark:text-white">{state.axisLabel}</span> (sudut pembatas kuadran, bukan di dalam salah satu kuadran).
            </p>
          </li>

          <li className="space-y-1 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Langkah 2 — Membaca koordinat titik P pada lingkaran satuan
            </p>
            <div className="font-math text-base text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-x-2">
              <span>
                <span className="italic font-semibold">P</span>(
                <span className="text-orange-600 dark:text-orange-400">{state.cos.plainText}</span>,{' '}
                <span className="text-emerald-600 dark:text-emerald-400">{state.sin.plainText}</span>)
              </span>
              <span className="text-slate-400">→</span>
              <span>
                <span className="italic text-orange-600 dark:text-orange-400">x</span> = {state.cos.plainText},{' '}
                <span className="italic text-emerald-600 dark:text-emerald-400">y</span> = {state.sin.plainText},{' '}
                <span className="italic text-blue-600 dark:text-blue-400">r</span> = 1
              </span>
            </div>
          </li>

          <li className="space-y-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Langkah 3 — Substitusi ke definisi lingkaran satuan
            </p>
            <div className="min-h-[52px] flex flex-wrap items-center gap-2 font-math text-base text-slate-900 dark:text-white">
              {mode === 'sin' && (
                <>
                  <span>sin({activeThetaText}) =</span>
                  <MathFraction
                    numerator={<span className="italic text-emerald-600 dark:text-emerald-400">y</span>}
                    denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                    size="sm"
                  />
                  <span>=</span>
                  <MathFraction
                    numerator={<span className="text-emerald-600 dark:text-emerald-400">{state.sin.plainText}</span>}
                    denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                    size="sm"
                  />
                  <span>=</span>
                  <SymbolicExpr value={state.sin} size="md" className={`font-semibold ${funcColor}`} />
                </>
              )}
              {mode === 'cos' && (
                <>
                  <span>cos({activeThetaText}) =</span>
                  <MathFraction
                    numerator={<span className="italic text-orange-600 dark:text-orange-400">x</span>}
                    denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                    size="sm"
                  />
                  <span>=</span>
                  <MathFraction
                    numerator={<span className="text-orange-600 dark:text-orange-400">{state.cos.plainText}</span>}
                    denominator={<span className="text-blue-600 dark:text-blue-400">1</span>}
                    size="sm"
                  />
                  <span>=</span>
                  <SymbolicExpr value={state.cos} size="md" className={`font-semibold ${funcColor}`} />
                </>
              )}
              {mode === 'tan' && (
                <>
                  <span>tan({activeThetaText}) =</span>
                  <MathFraction
                    numerator={<span className="italic text-emerald-600 dark:text-emerald-400">y</span>}
                    denominator={<span className="italic text-orange-600 dark:text-orange-400">x</span>}
                    size="sm"
                  />
                  <span>=</span>
                  <MathFraction
                    numerator={<span className="text-emerald-600 dark:text-emerald-400">{state.sin.plainText}</span>}
                    denominator={<span className="text-orange-600 dark:text-orange-400">{state.cos.plainText}</span>}
                    size="sm"
                  />
                  <span>=</span>
                  {state.tan.isUndefined ? (
                    <span className="font-sans text-sm font-semibold text-rose-600 dark:text-rose-400">
                      Tidak Terdefinisi
                    </span>
                  ) : (
                    <SymbolicExpr value={state.tan} size="md" className={`font-semibold ${funcColor}`} />
                  )}
                </>
              )}
            </div>
          </li>

          <li className="space-y-1 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Langkah 4 — Interpretasi geometris
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              {getInterpretationText()}
            </p>
          </li>
        </ol>

        {renderEquivalenceLine()}
      </section>
    );
  }

  // Standard 5-step quadrant derivation (supports both Degree and Radian identities)
  return (
    <section
      aria-label="Penurunan Matematis Langkah demi Langkah"
      data-testid="math-derivation-section"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Penurunan Matematis
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Langkah demi langkah menemukan nilai {funcLabel}({headerAngleText})
          </p>
        </div>
        {renderHeaderToggle()}
      </div>

      <ol className="space-y-3 text-sm">
        {/* Step 1 — Quadrant */}
        <li className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Langkah 1 — Menentukan kuadran
          </p>
          <p className="text-slate-800 dark:text-slate-200">
            <span className="font-mono-tabular font-semibold text-violet-600 dark:text-violet-400">
              {activeThetaText}
            </span>{' '}
            berada di <span className="font-semibold text-slate-900 dark:text-white">{state.locationLabel}</span>.
          </p>
        </li>

        {/* Step 2 — Reference Angle */}
        <li className="space-y-1 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Langkah 2 — Menentukan sudut acuan (<span className="font-math italic">α</span>)
          </p>
          <div className="font-math text-base text-slate-900 dark:text-slate-100 space-y-0.5">
            <p>{useRad ? state.radReferenceFormulaExpr : state.referenceFormulaExpr}</p>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {getWhyRelationText()}
          </p>
        </li>

        {/* Step 3 — Geometric Identity */}
        <li className="space-y-1 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Langkah 3 — Menentukan hubungan geometris
          </p>
          <div className="font-math text-base text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              {funcLabel}({getRelationFormula()}) ={' '}
              <span className={`font-semibold ${funcColor}`}>
                {isNegative ? '−' : ''}
                {funcLabel} <span className="italic">α</span>
              </span>
            </span>
          </div>
        </li>

        {/* Step 4 — Substitution */}
        <li className="space-y-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Langkah 4 — Substitusi
          </p>

          {mode === 'tan' ? (
            <div className="space-y-2">
              <div className="min-h-[60px] flex flex-wrap items-center gap-x-2 gap-y-1.5 font-math text-base text-slate-900 dark:text-slate-100">
                <span>tan({activeThetaText}) =</span>
                <MathFraction
                  numerator={<span className="text-emerald-600 dark:text-emerald-400">sin({activeThetaText})</span>}
                  denominator={<span className="text-orange-600 dark:text-orange-400">cos({activeThetaText})</span>}
                  size="sm"
                />
                <span>=</span>
                <MathFraction
                  numerator={
                    <SymbolicExpr
                      value={state.sin}
                      size="xs"
                      className="text-emerald-600 dark:text-emerald-400"
                    />
                  }
                  denominator={
                    <SymbolicExpr
                      value={state.cos}
                      size="xs"
                      parenthesizeNegative
                      className="text-orange-600 dark:text-orange-400"
                    />
                  }
                  size="sm"
                />
              </div>

              <div className="min-h-[44px] flex flex-wrap items-center gap-x-2 gap-y-1 font-math text-base text-slate-900 dark:text-white pl-2">
                {quadrant !== 'I' && (
                  <span>
                    = {isNegative ? '−' : ''}tan({activeRefText})
                  </span>
                )}
                <span>{targetVal.isExact ? '=' : '≈'}</span>
                <SymbolicExpr value={targetVal} size="md" className={`font-semibold ${funcColor}`} />
                {targetVal.isExact && !targetVal.isDecimalExact && (
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                    (≈ {targetVal.decimalText})
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5 font-math text-base text-slate-900 dark:text-slate-100">
              {quadrant !== 'I' && (
                <p className="min-h-[24px] flex items-center">
                  {funcLabel}({activeThetaText}) = {funcLabel}({getSubstitutedAngle()})
                </p>
              )}
              <div className="min-h-[46px] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  {quadrant === 'I'
                    ? `${funcLabel}(${activeThetaText})`
                    : `= ${isNegative ? '−' : ''}${funcLabel}(${activeRefText})`}
                </span>
                <span>{targetVal.isExact ? '=' : '≈'}</span>
                <SymbolicExpr value={targetVal} size="md" className={`font-semibold ${funcColor}`} />
                {targetVal.isExact && !targetVal.isDecimalExact && (
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                    (≈ {targetVal.decimalText})
                  </span>
                )}
                {!targetVal.isExact && (
                  <span className="font-sans text-xs text-slate-500 dark:text-slate-400">
                    (pendekatan desimal; {funcLabel}({activeRefText}) ≈ {refVal.decimalText})
                  </span>
                )}
              </div>
            </div>
          )}
        </li>

        {/* Step 5 — Interpretation */}
        <li className="space-y-1 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Langkah 5 — Interpretasi
          </p>
          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
            {getInterpretationText()}
          </p>
        </li>
      </ol>

      {renderEquivalenceLine()}
    </section>
  );
}
