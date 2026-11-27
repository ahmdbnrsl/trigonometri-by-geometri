import React from 'react';
import { SignStatus, SymbolicValue, TrigMode, TrigState } from '../math/trigMath';
import { VisualizationSettingsState } from '../types';
import { SymbolicExpr } from './MathDisplay';

interface ResultCardsProps {
  state: TrigState;
  mode: TrigMode;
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

export function ResultCards({ state, mode, settings, onModeChange }: ResultCardsProps) {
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
    <section aria-label="Hasil Nilai Trigonometri" className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
            className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
              isActive
                ? `${card.activeBorder} ${card.activeBg}`
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {/* Card header: function name + active text indicator (zero pills!) */}
            <div className="flex items-baseline justify-between gap-2">
              <span className={`text-xs font-semibold ${card.accentText}`}>
                {card.title}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular whitespace-nowrap">
                {card.funcSymbol}({state.angleDeg}°)
              </span>
            </div>

            {/* Primary mathematical value */}
            <div className="mt-2.5 min-h-[44px] flex items-center">
              {card.value.isUndefined ? (
                <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                  Tidak Terdefinisi
                </span>
              ) : showSymbolicPrimary ? (
                <SymbolicExpr
                  value={card.value}
                  size="xl"
                  className="font-semibold text-slate-900 dark:text-white"
                />
              ) : isDecimalOnly ? (
                <span className="font-mono-tabular text-lg font-semibold text-slate-900 dark:text-white">
                  {card.value.isDecimalExact ? '' : '≈ '}
                  {card.value.decimalText}
                </span>
              ) : null}
            </div>

            {/* Secondary decimal approximation & clean unboxed sign status */}
            <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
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
                className={`font-medium whitespace-nowrap ${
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
