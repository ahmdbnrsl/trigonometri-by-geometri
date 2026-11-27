import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { computeTrigState, TrigMode } from './math/trigMath';
import { DEFAULT_VIS_SETTINGS, VisualizationSettingsState } from './types';
import { UnitCircleCanvas } from './components/UnitCircleCanvas';
import { AngleControls } from './components/AngleControls';
import { VisualizationSettings } from './components/VisualizationSettings';
import { ResultCards } from './components/ResultCards';
import { SideRatioExplorer } from './components/SideRatioExplorer';
import { MathematicalDerivation } from './components/MathematicalDerivation';
import { ConceptualExplanation } from './components/ConceptualExplanation';
import { SpecialAngleTable } from './components/SpecialAngleTable';
import { IdentityInspector } from './components/IdentityInspector';

const MODE_OPTIONS: Array<{ id: TrigMode; label: string; activeCls: string }> = [
  {
    id: 'sin',
    label: 'Sinus',
    activeCls: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-xs',
  },
  {
    id: 'cos',
    label: 'Cosinus',
    activeCls: 'bg-orange-600 text-white dark:bg-orange-500 dark:text-slate-950 shadow-xs',
  },
  {
    id: 'tan',
    label: 'Tangen',
    activeCls: 'bg-violet-600 text-white dark:bg-violet-500 dark:text-slate-950 shadow-xs',
  },
];

export default function App() {
  // Initial application state per specification (Section 19):
  // θ = 120°, α = 60°, Cosinus mode, reference triangle & educational aids enabled
  const [angleDeg, setAngleDeg] = useState<number>(120);
  const [mode, setMode] = useState<TrigMode>('cos');
  const [settings, setSettings] = useState<VisualizationSettingsState>(DEFAULT_VIS_SETTINGS);
  const [isDark, setIsDark] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const trigState = useMemo(() => computeTrigState(angleDeg), [angleDeg]);

  const handleToggleSetting = (key: keyof VisualizationSettingsState) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors">
      {/* 1. Compact Application Title & Theme Toggle */}
      <header className="border-b border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-14 flex items-center justify-between gap-4">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
            Trigonometry Interactive Lab
          </h1>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            aria-pressed={isDark}
            className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            {isDark ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Terang</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-slate-600" aria-hidden="true" />
                <span>Gelap</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5">
        {/* 2 & 3. Current Angle / Reference Angle Indicators + Sinus/Cosinus/Tangen Mode Selector */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          {/* 2. Current angle θ, reference angle α, and quadrant/axis indicator */}
          <section
            aria-label="Indikator Sudut Saat Ini"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5"
          >
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs text-slate-500 dark:text-slate-400">Sudut utama</span>
              <span className="font-math italic font-semibold text-violet-600 dark:text-violet-400 text-base">
                θ
              </span>
              <span className="font-math text-slate-400">=</span>
              <span
                data-testid="main-angle-indicator"
                className="font-mono-tabular text-base sm:text-lg font-bold text-slate-900 dark:text-white"
              >
                {trigState.angleDeg}°
              </span>
            </div>

            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
              ·
            </span>

            {trigState.isAxisAngle ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Posisi</span>
                <span
                  data-testid="location-indicator"
                  className="text-sm font-semibold text-amber-700 dark:text-amber-400"
                >
                  {trigState.locationLabel}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Sudut acuan</span>
                  <span className="font-math italic font-semibold text-amber-600 dark:text-amber-400 text-base">
                    α
                  </span>
                  <span className="font-math text-slate-400">=</span>
                  <span
                    data-testid="ref-angle-indicator"
                    className="font-mono-tabular text-base sm:text-lg font-bold text-amber-700 dark:text-amber-400"
                  >
                    {trigState.referenceAngleDeg}°
                  </span>
                </div>

                <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
                  ·
                </span>

                <div className="flex items-baseline gap-1.5 text-xs sm:text-sm">
                  <span
                    data-testid="location-indicator"
                    className="font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {trigState.locationLabel}
                  </span>
                  <span className="text-slate-400 dark:text-slate-500 font-mono-tabular">
                    ({trigState.angleRelationExpr})
                  </span>
                </div>
              </>
            )}
          </section>

          {/* 3. Sinus, Cosinus, Tangen Segmented Control */}
          <div
            role="group"
            aria-label="Pilih Fungsi Trigonometri"
            className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900 lg:w-auto lg:min-w-[300px]"
          >
            {MODE_OPTIONS.map((opt) => {
              const isActive = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  aria-pressed={isActive}
                  className={`h-10 px-3 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                    isActive
                      ? opt.activeCls
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Interactive Laboratory Split:
            Mobile: single column strictly in order 4 -> 5 -> 6 -> 7 -> 8
            Desktop (lg): Unit Circle (left 7 cols) alongside Angle Controls + Presets + Settings (right 5 cols),
            followed directly by full-width Result Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* 4. Interactive Cartesian Coordinate System & Unit Circle */}
          <div className="lg:col-span-7">
            <UnitCircleCanvas
              state={trigState}
              mode={mode}
              settings={settings}
              isDark={isDark}
              onAngleChange={setAngleDeg}
            />
          </div>

          {/* 5, 6, 7. Angle Controls, Presets, and Visualization Settings */}
          <div className="lg:col-span-5 space-y-4">
            <AngleControls angleDeg={angleDeg} onAngleChange={setAngleDeg} />
            <VisualizationSettings settings={settings} onToggle={handleToggleSetting} />
          </div>
        </div>

        {/* 8. Interactive Trigonometric Result Cards */}
        <ResultCards
          state={trigState}
          mode={mode}
          settings={settings}
          onModeChange={setMode}
        />

        {/* 9 & 10. Side Ratio Visualization & Dynamic Mathematical Derivation (side-by-side on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-start">
          <SideRatioExplorer
            state={trigState}
            mode={mode}
            settings={settings}
            isDark={isDark}
          />
          <MathematicalDerivation state={trigState} mode={mode} />
        </div>

        {/* 11. Dynamic Conceptual Explanation ("Mengapa Bisa Begitu?") */}
        <ConceptualExplanation
          state={trigState}
          mode={mode}
          showExactValues={settings.showExactValues}
        />

        {/* 12. Collapsible Special Angle Table & Collapsible Mathematical Identity Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-start pb-6">
          <SpecialAngleTable
            currentAngleDeg={trigState.angleDeg}
            currentRefAngleDeg={trigState.referenceAngleDeg}
            isAxisAngle={trigState.isAxisAngle}
            onSelectAngle={setAngleDeg}
          />
          <IdentityInspector state={trigState} />
        </div>
      </main>
    </div>
  );
}
