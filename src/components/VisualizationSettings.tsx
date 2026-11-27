import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { VisualizationSettingsState } from '../types';

interface VisualizationSettingsProps {
  settings: VisualizationSettingsState;
  onToggle: (key: keyof VisualizationSettingsState) => void;
}

const SETTING_ITEMS: Array<{
  key: keyof VisualizationSettingsState;
  label: string;
}> = [
  { key: 'showReferenceTriangle', label: 'Tampilkan segitiga acuan' },
  { key: 'showGrid', label: 'Tampilkan grid koordinat' },
  { key: 'showAxisNumbers', label: 'Tampilkan angka koordinat' },
  { key: 'showSideNames', label: 'Tampilkan nama rusuk' },
  { key: 'showExactValues', label: 'Tampilkan nilai eksak' },
  { key: 'showDecimalApprox', label: 'Tampilkan pendekatan desimal' },
  { key: 'showMainAngleArc', label: 'Tampilkan busur sudut utama' },
  { key: 'showReferenceAngleArc', label: 'Tampilkan busur sudut acuan' },
  { key: 'showArcLength', label: 'Tampilkan Panjang Busur' },
];

export function VisualizationSettings({ settings, onToggle }: VisualizationSettingsProps) {
  return (
    <section
      aria-label="Pengaturan Visualisasi"
      data-testid="vis-settings-section"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
    >
      <div className="flex items-center gap-2">
        <SlidersHorizontal className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Pengaturan Visualisasi
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5">
        {SETTING_ITEMS.map(({ key, label }) => {
          const checked = settings[key];
          return (
            <label
              key={key}
              className="flex items-center justify-between gap-2 min-h-[36px] py-0.5 cursor-pointer select-none group"
            >
              <span className="text-xs text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors leading-tight">
                {label}
              </span>
              <span className="relative inline-flex items-center shrink-0">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(key)}
                  className="peer sr-only"
                />
                <span className="w-9 h-5 rounded-full bg-slate-200 dark:bg-slate-700 peer-checked:bg-violet-600 dark:peer-checked:bg-violet-500 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-violet-500 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-slate-900" />
                <span className="absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-4" />
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
