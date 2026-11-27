import React from 'react';
import { getQuadrantSignInfo, TrigMode, TrigState } from '../math/trigMath';
import { MathFraction, SymbolicExpr } from './MathDisplay';

interface MathematicalDerivationProps {
  state: TrigState;
  mode: TrigMode;
}

export function MathematicalDerivation({ state, mode }: MathematicalDerivationProps) {
  const { angleDeg, referenceAngleDeg, quadrant, isAxisAngle } = state;
  const qInfo = getQuadrantSignInfo(quadrant);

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

  const getRelationFormula = () => {
    if (quadrant === 'I') return 'α';
    if (quadrant === 'II') return '180° − α';
    if (quadrant === 'III') return '180° + α';
    return '360° − α';
  };

  const getSubstitutedAngle = () => {
    if (quadrant === 'I') return `${referenceAngleDeg}°`;
    if (quadrant === 'II') return `180° − ${referenceAngleDeg}°`;
    if (quadrant === 'III') return `180° + ${referenceAngleDeg}°`;
    return `360° − ${referenceAngleDeg}°`;
  };

  const getWhyRelationText = () => {
    if (quadrant === 'I') {
      return `Di Kuadran I, sisi terminal berada langsung di atas sumbu x positif, sehingga θ = α.`;
    }
    if (quadrant === 'II') {
      return `Di Kuadran II, sisi terminal kurang α dari garis mendatar 180°, sehingga digunakan pengurangan: 180° − ${angleDeg}° = ${referenceAngleDeg}°.`;
    }
    if (quadrant === 'III') {
      return `Di Kuadran III, sisi terminal melewati garis mendatar 180° sebesar α, sehingga digunakan penjumlahan: ${angleDeg}° = 180° + ${referenceAngleDeg}°.`;
    }
    return `Di Kuadran IV, sisi terminal kurang α dari satu putaran penuh 360°, sehingga digunakan pengurangan: 360° − ${angleDeg}° = ${referenceAngleDeg}°.`;
  };

  const getInterpretationText = () => {
    if (isAxisAngle) {
      if (mode === 'tan' && state.tan.isUndefined) {
        return `Karena titik P terletak pada ${state.axisLabel}, koordinat horizontal x = 0. Pembagian y / 0 tidak terdefinisi.`;
      }
      if (mode === 'sin') {
        return `Titik P berada tepat pada ${state.axisLabel} dengan koordinat y = ${state.sin.plainText}, sehingga sin(${angleDeg}°) = ${state.sin.plainText}.`;
      }
      if (mode === 'cos') {
        return `Titik P berada tepat pada ${state.axisLabel} dengan koordinat x = ${state.cos.plainText}, sehingga cos(${angleDeg}°) = ${state.cos.plainText}.`;
      }
      return `Karena titik P terletak pada ${state.axisLabel}, koordinat y = 0 dan x = ${state.cos.plainText}, sehingga tan(${angleDeg}°) = 0.`;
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

  // Axis angle derivation (cleanly separate from Quadrant I-IV reference-angle flow)
  if (isAxisAngle) {
    return (
      <section
        aria-label="Penurunan Matematis Langkah demi Langkah"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
      >
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Penurunan Matematis
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Langkah menentukan {funcLabel}({angleDeg}°) pada sumbu koordinat
          </p>
        </div>

        <ol className="space-y-3 text-sm">
          <li className="space-y-1">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Langkah 1 — Menentukan posisi sudut
            </p>
            <p className="text-slate-800 dark:text-slate-200">
              <span className="font-mono-tabular font-semibold">{angleDeg}°</span> terletak tepat pada{' '}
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
            {mode === 'sin' && (
              <div className="flex flex-wrap items-center gap-2 font-math text-base text-slate-900 dark:text-white">
                <span>sin({angleDeg}°) =</span>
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
              </div>
            )}
            {mode === 'cos' && (
              <div className="flex flex-wrap items-center gap-2 font-math text-base text-slate-900 dark:text-white">
                <span>cos({angleDeg}°) =</span>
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
              </div>
            )}
            {mode === 'tan' && (
              <div className="flex flex-wrap items-center gap-2 font-math text-base text-slate-900 dark:text-white">
                <span>tan({angleDeg}°) =</span>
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
              </div>
            )}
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
      </section>
    );
  }

  // Standard 5-step quadrant derivation
  return (
    <section
      aria-label="Penurunan Matematis Langkah demi Langkah"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
    >
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Penurunan Matematis
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          Langkah demi langkah menemukan nilai {funcLabel}({angleDeg}°)
        </p>
      </div>

      <ol className="space-y-3 text-sm">
        {/* Step 1 — Quadrant */}
        <li className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Langkah 1 — Menentukan kuadran
          </p>
          <p className="text-slate-800 dark:text-slate-200">
            <span className="font-mono-tabular font-semibold text-violet-600 dark:text-violet-400">
              {angleDeg}°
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
            <p>{state.referenceFormulaExpr}</p>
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

        {/* Step 4 — Substitution (exact symbolic or honest decimal approximation) */}
        <li className="space-y-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Langkah 4 — Substitusi
          </p>

          {mode === 'tan' ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 font-math text-base text-slate-900 dark:text-slate-100">
                <span>tan({angleDeg}°) =</span>
                <MathFraction
                  numerator={<span className="text-emerald-600 dark:text-emerald-400">sin({angleDeg}°)</span>}
                  denominator={<span className="text-orange-600 dark:text-orange-400">cos({angleDeg}°)</span>}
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

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-math text-base text-slate-900 dark:text-white pl-2">
                {quadrant !== 'I' && (
                  <>
                    <span>
                      = {isNegative ? '−' : ''}tan({referenceAngleDeg}°)
                    </span>
                  </>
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
                <p>
                  {funcLabel}({angleDeg}°) = {funcLabel}({getSubstitutedAngle()})
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  {quadrant === 'I' ? `${funcLabel}(${angleDeg}°)` : `= ${isNegative ? '−' : ''}${funcLabel}(${referenceAngleDeg}°)`}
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
                    (pendekatan desimal; {funcLabel}({referenceAngleDeg}°) ≈ {refVal.decimalText})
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
    </section>
  );
}
