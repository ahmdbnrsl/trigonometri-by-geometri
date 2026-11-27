import React from 'react';
import { SignStatus, SymbolicValue, TrigMode, TrigState } from '../math/trigMath';
import { AngleUnit, formatAnglePlain } from '../math/radianMath';
import { VisualizationSettingsState } from '../types';
import { SymbolicExpr } from './MathDisplay';

interface ResultCardsProps {
  state: TrigState;
  mode: TrigMode;
  angleUnit: AngleUnit;
  settings: VisualizationSettingsState;
  onModeChange: (mode: TrigMode) => void;
}

interface CardSpec {
  id: TrigMode;
  title: string;
  funcSymbol: string;
  value: SymbolicValue;
  signStatus: SignStatus;
  accentText: string;
  activeBorder: string;
  activeBg: string;
  formulaHint: string;
}

export function ResultCards({
  state,
  mode,
  angleUnit,
  settings,
  onModeChange,
}: ResultCardsProps) {
  const angleArgText =
    angleUnit === 'deg'
      ? `${state.angleDegFormatted}°`
      : angleUnit === 'rad'
        ? state.angleRadSymbolic.isExactOneRad
          ? '1 rad'
          : state.angleRadSymbolic.isExactPiMultiple
            ? state.angleRadSymbolic.plainText
            : state.angleRadSymbolic.decimalText
        : formatAnglePlain(state.angleDeg, 'both', { compactBoth: false });
  const cards: CardSpec[] = [
    {
      id: 'sin',
      title: 'Sinus',
      funcSymbol: 'sin',
      value: state.sin,
      signStatus: state.sinSign,
      accentText: 'text-emerald-700 dark:text-emerald-400',
      activeBorder: 'border-emerald-500 dark:border-emerald-400 ring-1 ring-emerald-500/30',
      activeBg: 'bg-emerald-50/60 dark:bg-emerald-950/30',
      formulaHint: 'y / r',
    },
    {
      id: 'cos',
      title: 'Cosinus',
      funcSymbol: 'cos',
      value: state.cos,
      signStatus: state.cosSign,
      accentText: 'text-orange-700 dark:text-orange-400',
      activeBorder: 'border-orange-500 dark:border-orange-400 ring-1 ring-orange-500/30',
      activeBg: 'bg-orange-50/60 dark:bg-orange-950/30',
      formulaHint: 'x / r',
    },
    {
      id: 'tan',
      title: 'Tangen',
      funcSymbol: 'tan',
      value: state.tan,
      signStatus: state.tanSign,
      accentText: 'text-violet-700 dark:text-violet-400',
      activeBorder: 'border-violet-500 dark:border-violet-400 ring-1 ring-violet-500/30',
      activeBg: 'bg-violet-50/60 dark:bg-violet-950/30',
      formulaHint: 'y / x',
    },
  ];

  return (
    <section
      aria-label="Hasil Nilai Trigonometri"
      data-testid="result-cards-section"
      className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-stretch"
    >
      {cards.map((card) => {
        const isActive = mode === card.id;
        const showSymbolicPrimary = settings.showExactValues && card.value.isExact;
        const showSecondaryDecimal =
          settings.showDecimalApprox && !card.value.isUndefined && showSymbolicPrimary;
        const isDecimalOnly = !showSymbolicPrimary && !card.value.isUndefined;

        return (
          <button
            key={card.id}
            type="button"
            onClick={() => onModeChange(card.id)}
            aria-pressed={isActive}
            data-testid={`result-card-${card.id}`}
            className={`w-full flex flex-col justify-between text-left rounded-xl border p-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
              isActive
                ? `${card.activeBorder} ${card.activeBg}`
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {/* Card header: fixed single-line height */}
            <div className="h-5 flex items-center justify-between gap-2">
              <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${card.accentText}`}>
                {card.title}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                {card.funcSymbol}({angleArgText})
              </span>
            </div>

            {/* Primary mathematical value: reserved 60px vertical/horizontal centered container */}
            <div className="mt-2 h-[60px] flex items-center justify-center overflow-hidden">
              {card.value.isUndefined ? (
                <span className="text-sm sm:text-base font-semibold text-rose-600 dark:text-rose-400 text-center whitespace-nowrap">
                  Tidak Terdefinisi
                </span>
              ) : showSymbolicPrimary ? (
                <SymbolicExpr
                  value={card.value}
                  size="xl"
                  className="font-semibold text-slate-900 dark:text-white"
                />
              ) : isDecimalOnly ? (
                <span className="font-mono-tabular text-lg sm:text-xl font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                  {card.value.isDecimalExact ? '' : '≈ '}
                  {card.value.decimalText}
                </span>
              ) : null}
            </div>

            {/* Secondary decimal approximation & clean unboxed sign status: fixed single-line footer */}
            <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 h-6 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
              <span className="font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                {card.value.isUndefined
                  ? 'x = 0'
                  : showSecondaryDecimal
                    ? `${card.value.isDecimalExact ? '=' : '≈'} ${card.value.decimalText}`
                    : settings.showDecimalApprox
                      ? `(${card.formulaHint})`
                      : card.formulaHint}
              </span>

              <span
                className={`font-medium whitespace-nowrap shrink-0 ${
                  card.signStatus === 'Positif'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : card.signStatus === 'Negatif'
                      ? 'text-orange-700 dark:text-orange-400'
                      : card.signStatus === 'Tidak Terdefinisi'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {card.signStatus}
              </span>
            </div>
          </button>
        );
      })}
    </section>
  );
}
