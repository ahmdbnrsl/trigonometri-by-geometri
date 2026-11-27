import React from 'react';
import { getConceptualSummary, TrigMode, TrigState } from '../math/trigMath';
import { AngleUnit, formatAnglePlain } from '../math/radianMath';
import { MathCoordPair } from './MathDisplay';

interface ConceptualExplanationProps {
  state: TrigState;
  mode: TrigMode;
  angleUnit: AngleUnit;
  showExactValues: boolean;
}

export function ConceptualExplanation({
  state,
  mode,
  angleUnit,
  showExactValues,
}: ConceptualExplanationProps) {
  const summary = getConceptualSummary(state, mode, angleUnit);
  const showReflectionBlock = !state.isAxisAngle && state.quadrant !== 'I';
  const mainAngleText = formatAnglePlain(state.angleDeg, angleUnit, { compactBoth: true });
  const refAngleText = formatAnglePlain(state.referenceAngleDeg, angleUnit, { compactBoth: true });

  const sinSignPrefix = state.sin.sign < 0 ? '−' : '';
  const cosSignPrefix = state.cos.sign < 0 ? '−' : '';
  const tanSignPrefix = state.tan.sign < 0 ? '−' : '';

  return (
    <section
      aria-label="Mengapa Bisa Begitu?"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4"
    >
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Mengapa Bisa Begitu?
        </h2>
        <p className="text-sm font-medium text-violet-700 dark:text-violet-400">
          {summary.headline}
        </p>
      </div>

      <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        {summary.paragraphs.map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
      </div>

      {/* Live reflection comparison between P₁ (Quadrant I reference) and P₂ (current point) */}
      {showReflectionBlock && (
        <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Perbandingan Pencerminan Segitiga Acuan
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              Kuadran I ↔ {state.locationLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
            <div className="min-h-[46px] flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              <span className="text-xs text-amber-700 dark:text-amber-400 font-medium whitespace-nowrap">
                Acuan ({refAngleText})
              </span>
              <MathCoordPair
                label="P₁"
                xVal={state.refCos}
                yVal={state.refSin}
                showExact={showExactValues}
                size="xs"
              />
            </div>

            <div className="min-h-[46px] flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
              <span className="text-xs text-violet-700 dark:text-violet-400 font-medium whitespace-nowrap">
                Utama ({mainAngleText})
              </span>
              <MathCoordPair
                label="P₂"
                xVal={state.cos}
                yVal={state.sin}
                showExact={showExactValues}
                size="xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-math text-sm text-slate-800 dark:text-slate-200 pt-1">
            <span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                sin({mainAngleText})
              </span>{' '}
              = {sinSignPrefix}sin({refAngleText})
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
            <span>
              <span className="text-orange-700 dark:text-orange-400 font-semibold">
                cos({mainAngleText})
              </span>{' '}
              = {cosSignPrefix}cos({refAngleText})
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
            <span>
              <span className="text-violet-700 dark:text-violet-400 font-semibold">
                tan({mainAngleText})
              </span>{' '}
              = {tanSignPrefix}tan({refAngleText})
            </span>
          </div>
        </div>
      )}

      {/* Key intuition takeaway */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
        <span className="font-semibold text-slate-800 dark:text-slate-200">Inti konsep: </span>
        {summary.keyTakeaway}
      </div>
    </section>
  );
}
