import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { squareSymbolic, TrigState } from '../math/trigMath';
import { AngleUnit, formatAnglePlain } from '../math/radianMath';
import { MathFraction, SymbolicExpr } from './MathDisplay';

interface IdentityInspectorProps {
  state: TrigState;
  angleUnit: AngleUnit;
}

export function IdentityInspector({ state, angleUnit }: IdentityInspectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const sinSq = squareSymbolic(state.sin);
  const cosSq = squareSymbolic(state.cos);
  const angleLabel = formatAnglePlain(state.angleDeg, angleUnit, { compactBoth: true });

  return (
    <section
      aria-label="Identitas Trigonometri"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500"
      >
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
            Identitas Trigonometri
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hubungan Pythagoras <span className="font-math">sin² θ + cos² θ = 1</span> dan rasio tangen
          </p>
        </div>
        <ChevronDown
          className={`w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-5 text-sm">
          {/* 1. Pythagorean Identity */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                1. Identitas Pythagoras pada Lingkaran Satuan
              </h3>
              <span className="font-math text-xs text-slate-500 dark:text-slate-400">
                x² + y² = r² → x² + y² = 1
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Karena setiap titik <span className="font-math italic">P</span>(<span className="font-math italic">x</span>,{' '}
              <span className="font-math italic">y</span>) berada pada lingkaran berjari-jari{' '}
              <span className="font-math italic">r</span> = 1 dengan{' '}
              <span className="font-math">x = cos θ</span> dan <span className="font-math">y = sin θ</span>, teorema
              Pythagoras menghasilkan:
            </p>

            <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3 space-y-2 font-math text-base text-slate-900 dark:text-slate-100">
              <div>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  sin²({angleLabel})
                </span>{' '}
                +{' '}
                <span className="text-orange-700 dark:text-orange-400 font-semibold">
                  cos²({angleLabel})
                </span>{' '}
                = 1
              </div>

              <div className="min-h-[44px] flex flex-wrap items-center gap-x-1.5 gap-y-2">
                <span>=</span>
                <span className="inline-flex items-center">
                  <span className="text-slate-500">(</span>
                  <SymbolicExpr
                    value={state.sin}
                    size="sm"
                    className="text-emerald-700 dark:text-emerald-400"
                  />
                  <span className="text-slate-500">)</span>
                  <sup className="text-xs ml-0.5">2</sup>
                </span>
                <span>+</span>
                <span className="inline-flex items-center">
                  <span className="text-slate-500">(</span>
                  <SymbolicExpr
                    value={state.cos}
                    size="sm"
                    className="text-orange-700 dark:text-orange-400"
                  />
                  <span className="text-slate-500">)</span>
                  <sup className="text-xs ml-0.5">2</sup>
                </span>
              </div>

              <div className="min-h-[40px] flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <span>{state.isSpecialAngle ? '=' : '≈'}</span>
                <SymbolicExpr
                  value={sinSq}
                  size="sm"
                  className="text-emerald-700 dark:text-emerald-400 font-semibold"
                />
                <span>+</span>
                <SymbolicExpr
                  value={cosSq}
                  size="sm"
                  className="text-orange-700 dark:text-orange-400 font-semibold"
                />
                <span>=</span>
                <span className="font-semibold text-blue-700 dark:text-blue-400">1</span>
              </div>
            </div>
          </div>

          {/* 2. Quotient Identity tan θ = sin θ / cos θ */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              2. Identitas Rasio Tangen
            </h3>

            <div className="min-h-[72px] flex items-center rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3 font-math text-base text-slate-900 dark:text-slate-100">
              {state.tan.isUndefined ? (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-violet-700 dark:text-violet-400 font-semibold">
                      tan({angleLabel})
                    </span>
                    <span>=</span>
                    <MathFraction
                      numerator={<span className="text-emerald-700 dark:text-emerald-400">sin({angleLabel})</span>}
                      denominator={<span className="text-orange-700 dark:text-orange-400">cos({angleLabel})</span>}
                      size="sm"
                    />
                    <span>=</span>
                    <MathFraction
                      numerator={<span className="text-emerald-700 dark:text-emerald-400">{state.sin.plainText}</span>}
                      denominator={<span className="text-orange-700 dark:text-orange-400">0</span>}
                      size="sm"
                    />
                  </div>
                  <p className="font-sans text-xs text-rose-600 dark:text-rose-400">
                    Tidak terdefinisi karena penyebut cos({angleLabel}) = 0.
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
                  <span className="text-violet-700 dark:text-violet-400 font-semibold">
                    tan({angleLabel})
                  </span>
                  <span>=</span>
                  <MathFraction
                    numerator={<span className="text-emerald-700 dark:text-emerald-400">sin({angleLabel})</span>}
                    denominator={<span className="text-orange-700 dark:text-orange-400">cos({angleLabel})</span>}
                    size="sm"
                  />
                  <span>=</span>
                  <MathFraction
                    numerator={
                      <SymbolicExpr
                        value={state.sin}
                        size="xs"
                        className="text-emerald-700 dark:text-emerald-400"
                      />
                    }
                    denominator={
                      <SymbolicExpr
                        value={state.cos}
                        size="xs"
                        parenthesizeNegative
                        className="text-orange-700 dark:text-orange-400"
                      />
                    }
                    size="sm"
                  />
                  <span>{state.tan.isExact ? '=' : '≈'}</span>
                  <SymbolicExpr
                    value={state.tan}
                    size="md"
                    className="font-semibold text-violet-700 dark:text-violet-400"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
