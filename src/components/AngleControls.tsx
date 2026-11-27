import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { SPECIAL_ANGLES } from '../math/trigMath';

interface AngleControlsProps {
  angleDeg: number;
  onAngleChange: (newDeg: number) => void;
}

export function AngleControls({ angleDeg, onAngleChange }: AngleControlsProps) {
  const [inputValue, setInputValue] = useState<string>(String(angleDeg));

  useEffect(() => {
    setInputValue(String(angleDeg));
  }, [angleDeg]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setInputValue(raw);
    if (raw.trim() === '') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 360) {
      onAngleChange(Math.round(parsed));
    }
  };

  const handleInputBlur = () => {
    const parsed = Number(inputValue);
    if (!Number.isFinite(parsed) || inputValue.trim() === '') {
      setInputValue(String(angleDeg));
      return;
    }
    const clamped = Math.max(0, Math.min(360, Math.round(parsed)));
    onAngleChange(clamped);
    setInputValue(String(clamped));
  };

  const handleStep = (delta: number) => {
    const next = Math.max(0, Math.min(360, angleDeg + delta));
    onAngleChange(next);
  };

  return (
    <div className="space-y-4">
      {/* Section 5: Angle slider, numerical input, and increment/decrement buttons */}
      <section
        aria-label="Kontrol Sudut"
        data-testid="angle-controls-section"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="angle-slider"
            className="text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            Atur Sudut Utama (<span className="font-math italic text-violet-600 dark:text-violet-400">θ</span>)
          </label>

          {/* Numeric angle input + step buttons */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              disabled={angleDeg <= 0}
              aria-label="Kurangi sudut 1 derajat"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div className="relative flex items-center">
              <label htmlFor="angle-number-input" className="sr-only">
                Nilai sudut dalam derajat
              </label>
              <input
                id="angle-number-input"
                type="number"
                min={0}
                max={360}
                step={1}
                value={inputValue}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                className="w-[78px] h-10 pl-2.5 pr-6 text-center font-mono-tabular text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500"
              />
              <span
                className="pointer-events-none absolute right-2.5 text-sm font-semibold text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              >
                °
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleStep(1)}
              disabled={angleDeg >= 360}
              aria-label="Tambah sudut 1 derajat"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Range Slider 0° – 360° */}
        <div className="pt-1">
          <input
            id="angle-slider"
            type="range"
            min={0}
            max={360}
            step={1}
            value={angleDeg}
            onChange={(e) => onAngleChange(Number(e.target.value))}
            aria-valuetext={`${angleDeg} derajat`}
            className="trig-slider w-full h-6"
          />
          <div className="flex justify-between text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500 px-0.5 mt-0.5">
            <span>0°</span>
            <span>90°</span>
            <span>180°</span>
            <span>270°</span>
            <span>360°</span>
          </div>
        </div>
      </section>

      {/* Section 6: Special Angle Preset Buttons */}
      <section
        aria-label="Sudut Istimewa"
        data-testid="presets-section"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Sudut Istimewa
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            0° – 360°
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
          {SPECIAL_ANGLES.map((preset) => {
            const isActive = angleDeg === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onAngleChange(preset)}
                aria-pressed={isActive}
                className={`h-10 rounded-lg font-mono-tabular text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  isActive
                    ? 'bg-violet-600 text-white dark:bg-violet-500 dark:text-slate-950 font-semibold'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {preset}°
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
