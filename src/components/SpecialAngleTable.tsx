import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { computeTrigState, TABLE_SPECIAL_ANGLES } from '../math/trigMath';
import { AngleUnit } from '../math/radianMath';
import { PiFraction, SymbolicExpr } from './MathDisplay';

interface SpecialAngleTableProps {
  currentAngleDeg: number;
  currentRefAngleDeg: number;
  isAxisAngle: boolean;
  angleUnit: AngleUnit;
  onSelectAngle: (deg: number) => void;
}

const TABLE_ROWS = TABLE_SPECIAL_ANGLES.map((deg) => computeTrigState(deg));

export function SpecialAngleTable({
  currentAngleDeg,
  currentRefAngleDeg,
  isAxisAngle,
  angleUnit,
  onSelectAngle,
}: SpecialAngleTableProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section
      aria-label="Tabel Sudut Istimewa"
      data-testid="special-angle-table"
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
            Tabel Sudut Istimewa
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Derajat &amp; Radian (0°–90° / 0–π/2) · ketuk baris untuk langsung mengubah visualisasi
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
        <div className="border-t border-slate-200 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <th
                    className={`py-2.5 pl-3 sm:pl-4 pr-1.5 sm:pr-2 whitespace-nowrap ${
                      angleUnit === 'deg' ? 'text-slate-900 dark:text-white' : ''
                    }`}
                  >
                    Derajat
                  </th>
                  <th
                    className={`py-2.5 px-1.5 sm:px-2 whitespace-nowrap ${
                      angleUnit === 'rad' || angleUnit === 'both'
                        ? 'text-teal-700 dark:text-teal-400'
                        : ''
                    }`}
                  >
                    Radian
                  </th>
                  <th className="py-2.5 px-1.5 sm:px-2 text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    Sinus
                  </th>
                  <th className="py-2.5 px-1.5 sm:px-2 text-orange-700 dark:text-orange-400 whitespace-nowrap">
                    Cosinus
                  </th>
                  <th className="py-2.5 pl-1.5 sm:pl-2 pr-3 sm:pr-4 text-violet-700 dark:text-violet-400 whitespace-nowrap">
                    Tangen
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
                {TABLE_ROWS.map((row) => {
                  const isExactMatch = Math.abs(currentAngleDeg - row.angleDeg) < 1e-6;
                  const isRefMatch =
                    !isExactMatch && !isAxisAngle && Math.abs(currentRefAngleDeg - row.angleDeg) < 1e-6;

                  return (
                    <tr
                      key={row.angleDeg}
                      onClick={() => onSelectAngle(row.angleDeg)}
                      className={`transition-colors cursor-pointer ${
                        isExactMatch
                          ? 'bg-violet-50/80 dark:bg-violet-950/40'
                          : isRefMatch
                            ? 'bg-amber-50/60 dark:bg-amber-950/25 hover:bg-amber-50 dark:hover:bg-amber-950/35'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <td className="py-2.5 pl-3 sm:pl-4 pr-1.5 sm:pr-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAngle(row.angleDeg);
                          }}
                          className="font-mono-tabular font-semibold text-slate-900 dark:text-white flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:underline"
                          aria-label={`Pilih sudut ${row.angleDeg} derajat (${row.angleRadSymbolic.plainText} radian)`}
                        >
                          <span>{row.angleDeg}°</span>
                          {isExactMatch && (
                            <span className="text-[10px] font-sans font-medium text-violet-700 dark:text-violet-300">
                              (Aktif)
                            </span>
                          )}
                          {isRefMatch && (
                            <span className="text-[10px] font-sans font-medium text-amber-700 dark:text-amber-300">
                              (α)
                            </span>
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-1.5 sm:px-2 text-teal-800 dark:text-teal-300 font-semibold whitespace-nowrap">
                        <PiFraction
                          num={row.angleRadSymbolic.piNum}
                          den={row.angleRadSymbolic.piDen}
                          size="xs"
                        />
                      </td>
                      <td className="py-2.5 px-1.5 sm:px-2 text-slate-800 dark:text-slate-100 whitespace-nowrap">
                        <SymbolicExpr value={row.sin} size="xs" />
                      </td>
                      <td className="py-2.5 px-1.5 sm:px-2 text-slate-800 dark:text-slate-100 whitespace-nowrap">
                        <SymbolicExpr value={row.cos} size="xs" />
                      </td>
                      <td className="py-2.5 pl-1.5 sm:pl-2 pr-3 sm:pr-4 text-slate-800 dark:text-slate-100">
                        {row.tan.isUndefined ? (
                          <span className="text-[11px] sm:text-xs font-medium text-rose-600 dark:text-rose-400 whitespace-nowrap">
                            Tidak terdefinisi
                          </span>
                        ) : (
                          <SymbolicExpr value={row.tan} size="xs" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
