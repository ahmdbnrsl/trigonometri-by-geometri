import React, { useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { SPECIAL_ANGLES } from '../math/trigMath';
import {
  AngleUnit,
  computeRadianSymbolic,
  formatDegreeNumber,
  isOneRadianAngle,
  ONE_RADIAN_DEG,
  parseAngleInput,
  radToDeg,
  TWO_PI,
} from '../math/radianMath';
import { PiFraction } from './MathDisplay';

interface AngleControlsProps {
  angleDeg: number;
  angleUnit: AngleUnit;
  onAngleChange: (newDeg: number) => void;
}

interface InputDraft {
  text: string;
  baseDeg: number;
  baseUnit: AngleUnit;
  error: string | null;
}

function getDisplayInputValue(angleDeg: number, angleUnit: AngleUnit): string {
  if (angleUnit === 'rad') {
    const sym = computeRadianSymbolic(angleDeg);
    return sym.isExact ? sym.plainText : sym.decimalText;
  }
  return formatDegreeNumber(angleDeg);
}

export function AngleControls({ angleDeg, angleUnit, onAngleChange }: AngleControlsProps) {
  const [draft, setDraft] = useState<InputDraft | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const skipNextBlurRef = useRef(false);

  // Derive displayed value & error directly without useEffect setState cascades
  const activeDraft =
    draft && (isFocused || (draft.baseDeg === angleDeg && draft.baseUnit === angleUnit))
      ? draft
      : null;
  const inputValue = activeDraft ? activeDraft.text : getDisplayInputValue(angleDeg, angleUnit);
  const inputError = activeDraft?.error ?? null;

  const commitRawInput = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '') {
      setDraft(null);
      return;
    }
    const res = parseAngleInput(trimmed, angleUnit);
    if (res.ok) {
      onAngleChange(res.angleDeg);
      setDraft(null);
    } else {
      setDraft({
        text: raw,
        baseDeg: angleDeg,
        baseUnit: angleUnit,
        error: res.error,
      });
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw.trim() === '') {
      setDraft({ text: raw, baseDeg: angleDeg, baseUnit: angleUnit, error: null });
      return;
    }
    const res = parseAngleInput(raw, angleUnit);
    if (res.ok) {
      onAngleChange(res.angleDeg);
      setDraft({ text: raw, baseDeg: res.angleDeg, baseUnit: angleUnit, error: null });
    } else {
      setDraft({ text: raw, baseDeg: angleDeg, baseUnit: angleUnit, error: null });
    }
  };

  const handleInputFocus = () => {
    setIsFocused(true);
    if (!activeDraft) {
      setDraft({
        text: getDisplayInputValue(angleDeg, angleUnit),
        baseDeg: angleDeg,
        baseUnit: angleUnit,
        error: null,
      });
    }
  };

  const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    if (skipNextBlurRef.current) {
      skipNextBlurRef.current = false;
      return;
    }
    commitRawInput(e.currentTarget.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitRawInput(e.currentTarget.value);
      skipNextBlurRef.current = true;
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setDraft(null);
      skipNextBlurRef.current = true;
      e.currentTarget.blur();
    }
  };

  const handleStep = (direction: -1 | 1) => {
    setDraft(null);
    if (angleUnit === 'rad') {
      const currentRad = (angleDeg * Math.PI) / 180;
      const nextRad = Math.max(0, Math.min(TWO_PI, Math.round((currentRad + direction * 0.1) * 100) / 100));
      onAngleChange(nextRad >= TWO_PI - 1e-4 ? 360 : radToDeg(nextRad));
    } else {
      const base = Math.round(angleDeg);
      const next = Math.max(0, Math.min(360, base + direction));
      onAngleChange(next);
    }
  };

  const isOneRadActive = isOneRadianAngle(angleDeg);
  const sliderDegValue = Math.max(0, Math.min(360, angleDeg));

  const sliderTicks =
    angleUnit === 'deg'
      ? ['0°', '90°', '180°', '270°', '360°']
      : angleUnit === 'rad'
        ? ['0', 'π/2', 'π', '3π/2', '2π']
        : ['0° · 0', '90° · π/2', '180° · π', '270° · 3π/2', '360° · 2π'];

  return (
    <div className="space-y-4">
      {/* Section 5: Angle slider, symbolic/numeric input, and increment/decrement buttons */}
      <section
        aria-label="Kontrol Sudut"
        data-testid="angle-controls-section"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="angle-slider"
            className="text-sm font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap"
          >
            Atur Sudut (<span className="font-math italic text-violet-600 dark:text-violet-400">θ</span>)
          </label>

          {/* Symbolic / numeric angle input + step buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              disabled={angleDeg <= 0}
              aria-label={angleUnit === 'rad' ? 'Kurangi sudut 0,1 radian' : 'Kurangi sudut 1 derajat'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div className="relative flex items-center">
              <label htmlFor="angle-number-input" className="sr-only">
                {angleUnit === 'rad'
                  ? 'Nilai sudut dalam radian (contoh: π/3, 2π/3, 1.5π, atau 1)'
                  : 'Nilai sudut dalam derajat atau ekspresi π (contoh: 120 atau 2π/3)'}
              </label>
              <input
                id="angle-number-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={inputValue}
                onFocus={handleInputFocus}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                onKeyDown={handleKeyDown}
                aria-invalid={inputError ? true : undefined}
                placeholder={angleUnit === 'rad' ? '2π/3' : '120'}
                className={`w-[104px] h-10 pl-2.5 pr-7 text-center font-mono-tabular text-sm font-semibold rounded-lg border bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 ${
                  inputError
                    ? 'border-rose-500 focus:ring-rose-500/40 focus:border-rose-500'
                    : 'border-slate-300 dark:border-slate-700 focus:ring-violet-500/50 focus:border-violet-500'
                }`}
              />
              <span
                className="pointer-events-none absolute right-2 text-[11px] font-semibold text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              >
                {angleUnit === 'rad' ? 'rad' : '°'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleStep(1)}
              disabled={angleDeg >= 360}
              aria-label={angleUnit === 'rad' ? 'Tambah sudut 0,1 radian' : 'Tambah sudut 1 derajat'}
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Fixed-height helper / validation slot so validation feedback never shifts layout */}
        <div className="h-4 flex items-center justify-between text-[11px] overflow-hidden">
          {inputError ? (
            <span role="alert" className="text-rose-600 dark:text-rose-400 truncate">
              {inputError}
            </span>
          ) : (
            <span className="text-slate-400 dark:text-slate-500 truncate">
              Dukung simbol π: contoh <span className="font-math text-slate-600 dark:text-slate-300">π/3</span>,{' '}
              <span className="font-math text-slate-600 dark:text-slate-300">2π/3</span>,{' '}
              <span className="font-math text-slate-600 dark:text-slate-300">1.5π</span>
            </span>
          )}
        </div>

        {/* Range Slider 0° – 360° (0 – 2π) */}
        <div className="pt-0.5">
          <input
            id="angle-slider"
            type="range"
            min={0}
            max={360}
            step={1}
            value={sliderDegValue}
            onChange={(e) => {
              setDraft(null);
              onAngleChange(Number(e.target.value));
            }}
            aria-valuetext={`${formatDegreeNumber(angleDeg)} derajat (${computeRadianSymbolic(angleDeg).plainText} radian)`}
            className="trig-slider w-full h-6"
          />
          {angleUnit === 'both' ? (
            <>
              <div className="h-4 flex sm:hidden items-center justify-between text-[10px] font-mono-tabular text-slate-400 dark:text-slate-500 px-0.5 mt-0.5 overflow-hidden">
                {['0°/0', 'π/2', '180°/π', '3π/2', '360°/2π'].map((tick, idx) => (
                  <span key={idx} className="whitespace-nowrap">
                    {tick}
                  </span>
                ))}
              </div>
              <div className="h-4 hidden sm:flex items-center justify-between text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500 px-0.5 mt-0.5 overflow-hidden">
                {sliderTicks.map((tick, idx) => (
                  <span key={idx} className="whitespace-nowrap">
                    {tick}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="h-4 flex items-center justify-between text-[10px] sm:text-[11px] font-mono-tabular text-slate-400 dark:text-slate-500 px-0.5 mt-0.5 overflow-hidden">
              {sliderTicks.map((tick, idx) => (
                <span key={idx} className="whitespace-nowrap">
                  {tick}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 6: Special Angle Preset Buttons + 1 Radian Preset (18 uniform fixed-height buttons) */}
      <section
        aria-label="Sudut Istimewa"
        data-testid="presets-section"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5"
      >
        <div className="h-5 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Sudut Istimewa
          </h2>
          <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {angleUnit === 'deg' ? '0° – 360°' : angleUnit === 'rad' ? '0 – 2π rad' : '0°–360° · 0–2π'}
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
          {SPECIAL_ANGLES.map((preset) => {
            const isActive = Math.abs(angleDeg - preset) < 1e-6;
            const radSym = computeRadianSymbolic(preset);

            return (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setDraft(null);
                  onAngleChange(preset);
                }}
                aria-pressed={isActive}
                aria-label={`Sudut ${preset} derajat (${radSym.plainText} radian)`}
                className={`h-11 px-1 rounded-lg flex flex-col items-center justify-center leading-none transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  isActive
                    ? 'bg-violet-600 text-white dark:bg-violet-500 dark:text-slate-950 font-semibold'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {angleUnit === 'deg' && (
                  <span className="font-mono-tabular text-xs sm:text-sm font-medium">
                    {preset}°
                  </span>
                )}
                {angleUnit === 'rad' && (
                  <PiFraction
                    num={radSym.piNum}
                    den={radSym.piDen}
                    size="xs"
                    className="font-semibold"
                  />
                )}
                {angleUnit === 'both' && (
                  <>
                    <span className="font-mono-tabular text-[11px] font-semibold">
                      {preset}°
                    </span>
                    <span
                      className={`font-math text-[10px] mt-0.5 ${
                        isActive ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {radSym.plainText}
                    </span>
                  </>
                )}
              </button>
            );
          })}

          {/* 1 Radian Preset Button (exact 1 rad ≈ 57.2958°) */}
          <button
            type="button"
            data-testid="preset-one-radian"
            onClick={() => {
              setDraft(null);
              onAngleChange(ONE_RADIAN_DEG);
            }}
            aria-pressed={isOneRadActive}
            aria-label="Pilih sudut 1 Radian (sekitar 57,2958 derajat)"
            className={`col-span-2 sm:col-span-1 h-11 px-1 rounded-lg flex flex-col items-center justify-center leading-tight transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
              isOneRadActive
                ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950 font-semibold'
                : 'bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800/80 hover:bg-teal-100/70 dark:hover:bg-teal-950/60'
            }`}
          >
            <span className="text-[11px] font-semibold">1 Radian</span>
            <span
              className={`font-mono-tabular text-[9px] ${
                isOneRadActive ? 'opacity-90' : 'text-teal-600 dark:text-teal-400'
              }`}
            >
              ≈57.3°
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
