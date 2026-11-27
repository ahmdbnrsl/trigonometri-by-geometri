import React from 'react';
import { TrigState } from '../math/trigMath';
import { computeConversionSteps } from '../math/radianMath';
import { MathFraction, PiFraction, RadianExpr } from './MathDisplay';

interface DegreeRadianConverterProps {
  state: TrigState;
}

export function DegreeRadianConverter({ state }: DegreeRadianConverterProps) {
  const conv = computeConversionSteps(state.angleDeg);

  return (
    <section
      aria-label="Konversi Dinamis Derajat dan Radian"
      data-testid="degree-radian-converter"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Konversi Dinamis Derajat ↔ Radian
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Tersinkron langsung dengan lingkaran satuan
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Derajat -> Radian */}
        <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Derajat → Radian
            </span>
            <span className="inline-flex items-center gap-1 font-math text-xs text-slate-500 dark:text-slate-400">
              <span>θ(rad) = θ(°) ×</span>
              <MathFraction numerator="π" denominator="180" size="xs" />
            </span>
          </div>

          <div className="min-h-[88px] sm:min-h-[56px] flex flex-wrap items-center gap-x-2 gap-y-2 font-math text-sm sm:text-base text-slate-900 dark:text-slate-100">
            <span className="font-mono-tabular font-semibold text-violet-700 dark:text-violet-400">
              {conv.angleDegFormatted}°
            </span>
            <span>×</span>
            <MathFraction numerator="π" denominator="180" size="sm" />
            <span>{conv.hasExactRationalPi || conv.radSymbolic.isExact ? '=' : '≈'}</span>

            {conv.hasExactRationalPi && conv.reducedPiNum !== undefined && conv.reducedPiDen !== undefined ? (
              <>
                {conv.rawDegNum !== undefined &&
                  conv.rawDegNum > 0 &&
                  conv.gcdFactor !== undefined &&
                  conv.gcdFactor > 1 && (
                    <>
                      <PiFraction
                        num={conv.rawDegNum}
                        den={conv.rawDegDen ?? 180}
                        size="sm"
                        className="text-slate-600 dark:text-slate-300"
                      />
                      <span>=</span>
                    </>
                  )}
                <PiFraction
                  num={conv.reducedPiNum}
                  den={conv.reducedPiDen}
                  size="sm"
                  className="font-semibold text-teal-700 dark:text-teal-300"
                />
                <span className="font-sans text-xs font-medium text-teal-700 dark:text-teal-300">
                  rad
                </span>
                {conv.angleDeg > 0 && (
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                    (≈ {conv.angleRad.toFixed(4)})
                  </span>
                )}
              </>
            ) : (
              <>
                <RadianExpr
                  value={conv.radSymbolic}
                  size="sm"
                  showRadUnit
                  showApproxPrefix={false}
                  className="font-semibold text-teal-700 dark:text-teal-300"
                />
              </>
            )}
          </div>

          <p className="min-h-[34px] sm:min-h-[18px] lg:min-h-[34px] xl:min-h-[18px] text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            {conv.hasExactRationalPi &&
            conv.rawDegNum !== undefined &&
            conv.rawDegNum > 0 &&
            conv.gcdFactor !== undefined &&
            conv.gcdFactor > 1
              ? `Sederhanakan pembilang dan penyebut dengan membagi FPB = ${conv.gcdFactor}.`
              : conv.angleDeg === 0
                ? 'Sudut 0° sama dengan 0 radian.'
                : state.isOneRadian
                  ? '1 radian tepat sama dengan 180/π ≈ 57.2958°.'
                  : 'Pecahan sudah dalam bentuk paling sederhana.'}
          </p>
        </div>

        {/* Radian -> Derajat */}
        <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Radian → Derajat
            </span>
            <span className="inline-flex items-center gap-1 font-math text-xs text-slate-500 dark:text-slate-400">
              <span>θ(°) = θ(rad) ×</span>
              <MathFraction numerator="180" denominator="π" size="xs" />
            </span>
          </div>

          <div className="min-h-[56px] flex flex-wrap items-center gap-x-2 gap-y-2 font-math text-sm sm:text-base text-slate-900 dark:text-slate-100">
            {conv.hasExactRationalPi && conv.reducedPiNum !== undefined && conv.reducedPiDen !== undefined ? (
              <PiFraction
                num={conv.reducedPiNum}
                den={conv.reducedPiDen}
                size="sm"
                className="font-semibold text-teal-700 dark:text-teal-300"
              />
            ) : (
              <RadianExpr
                value={conv.radSymbolic}
                size="sm"
                className="font-semibold text-teal-700 dark:text-teal-300"
              />
            )}
            <span>×</span>
            <MathFraction numerator="180" denominator="π" size="sm" />
            <span>{conv.hasExactRationalPi ? '=' : '≈'}</span>
            <span className="font-mono-tabular font-semibold text-violet-700 dark:text-violet-400">
              {conv.angleDegFormatted}°
            </span>
          </div>

          <p className="min-h-[34px] sm:min-h-[18px] lg:min-h-[34px] xl:min-h-[18px] text-[11px] leading-snug text-slate-500 dark:text-slate-400">
            {conv.hasExactRationalPi && conv.reducedPiNum !== undefined && conv.reducedPiNum > 0
              ? 'Faktor π saling meniadakan (π / π = 1), menyisakan perhitungan derajat yang eksak.'
              : state.isOneRadian
                ? '1 × 180/π = 180/π ≈ 57.2958° (tidak dibulatkan menjadi 57°).'
                : conv.angleDeg === 0
                  ? '0 radian menghasilkan tepat 0°.'
                  : 'Kalikan nilai radian dengan 180/π untuk kembali ke satuan derajat.'}
          </p>
        </div>
      </div>
    </section>
  );
}
