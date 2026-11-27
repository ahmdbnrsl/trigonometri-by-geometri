import React, { useState } from 'react';
import { ChevronDown, Compass } from 'lucide-react';
import { TrigState } from '../math/trigMath';
import { ONE_RADIAN_DEG } from '../math/radianMath';
import { MathFraction, RadianExpr, SymbolicExpr } from './MathDisplay';
import {
  CircumferenceUnrollVisual,
  OneRadianDemo,
  PiRatioExplorer,
  SemicirclePiDemo,
} from './PiVisualizations';

interface PiRadianLabProps {
  trigState: TrigState;
  isDark: boolean;
  onSelectAngle: (deg: number) => void;
  onEnableArcLength: () => void;
}

type LessonTab = 'pi' | 'unroll' | 'one-rad' | 'semicircle' | 'trig-link';

const LESSON_TABS: Array<{ id: LessonTab; step: string; shortLabel: string }> = [
  { id: 'pi', step: '1–3', shortLabel: 'r, d, K & π' },
  { id: 'unroll', step: '3b', shortLabel: 'Bentangkan K' },
  { id: 'one-rad', step: '4–5', shortLabel: '1 Radian' },
  { id: 'semicircle', step: '6–7', shortLabel: '180° = π rad' },
  { id: 'trig-link', step: '8–9', shortLabel: 'Trigonometri' },
];

export function PiRadianLab({
  trigState,
  isDark,
  onSelectAngle,
  onEnableArcLength,
}: PiRadianLabProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<LessonTab>('pi');
  // Independent exploration radius (default r = 2 so d = 4, K = 4π ≈ 12.5664, K/d = 4π/4 = π)
  const [exploreRadius, setExploreRadius] = useState<number>(2);

  const handleApplyOneRadian = () => {
    onSelectAngle(ONE_RADIAN_DEG);
    onEnableArcLength();
  };

  return (
    <section
      aria-label="Memahami π dan Radian"
      data-testid="pi-radian-lab"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      {/* Collapsible Header */}
      <button
        type="button"
        data-testid="pi-radian-lab-toggle"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-500"
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <Compass className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              Memahami π dan Radian
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Eksplorasi interaktif jari-jari, diameter, keliling, panjang busur, 1 radian, dan mengapa 180° = π radian
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className="border-t border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-5">
          {/* Progressive 9-Step Learning Sequence Navigation (compact segmented bar — zero horizontal scroll) */}
          <div
            role="tablist"
            aria-label="Urutan Belajar π dan Radian"
            className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 rounded-xl bg-slate-100/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800"
          >
            {LESSON_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  data-testid={`pi-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-medium flex flex-col items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                    selected
                      ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 font-semibold shadow-2xs border border-teal-200/80 dark:border-teal-800/80'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="text-[10px] font-mono-tabular opacity-75">Langkah {tab.step}</span>
                  <span className="whitespace-nowrap">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* MODULE 1 (Steps 1–3): Radius, Diameter, Circumference, π = K/d & Radius Independence */}
          {activeTab === 'pi' && (
            <div role="tabpanel" className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  1–3. Jari-Jari, Diameter, Keliling, dan Definisi <span className="font-math">π</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Ubah jari-jari <span className="font-math italic">r</span> pada lingkaran eksplorasi di bawah dan amati bahwa
                  perbandingan keliling terhadap diameter (<span className="font-math italic">K / d</span>) selalu tetap sama dengan{' '}
                  <span className="font-math font-semibold">π</span>.
                </p>
              </div>

              <PiRatioExplorer
                radius={exploreRadius}
                onRadiusChange={setExploreRadius}
                trigState={trigState}
                isDark={isDark}
              />
            </div>
          )}

          {/* MODULE 2 (Step 3b): Interactive Circumference Unrolling (K = πd) */}
          {activeTab === 'unroll' && (
            <div role="tabpanel" className="space-y-4">
              <CircumferenceUnrollVisual radius={exploreRadius} isDark={isDark} />
              <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <strong className="text-slate-900 dark:text-white">Inti pengamatan:</strong> Saat keliling lingkaran
                dibentangkan menjadi garis lurus, panjangnya selalu memuat <strong>3 diameter penuh</strong> ditambah sisa
                sekitar <span className="font-mono-tabular font-semibold">0.14159265</span> diameter. Itulah alasan geometris
                mengapa <span className="font-math font-semibold">K = πd = 2πr</span>.
              </div>
            </div>
          )}

          {/* MODULE 3 (Steps 4–5): Arc Length & "Apa Itu 1 Radian?" */}
          {activeTab === 'one-rad' && (
            <div role="tabpanel" className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  4–5. Panjang Busur &amp; Apa Itu 1 Radian?
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Radian muncul langsung dari geometri lingkaran: kita mengukur sudut dengan membandingkan panjang busur{' '}
                  <span className="font-math italic">s</span> terhadap panjang jari-jari <span className="font-math italic">r</span>.
                </p>
              </div>

              <OneRadianDemo onApplyOneRadian={handleApplyOneRadian} isDark={isDark} />

              <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex flex-wrap items-center gap-2 font-math text-sm text-slate-900 dark:text-white">
                  <span>Rumus umum panjang busur:</span>
                  <span className="font-semibold text-teal-700 dark:text-teal-300">s = rθ</span>
                  <span className="text-slate-400">↔</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="italic text-violet-600 dark:text-violet-400">θ</span> =
                    <MathFraction
                      numerator={<span className="italic text-teal-700 dark:text-teal-300">s</span>}
                      denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                      size="xs"
                    />
                  </span>
                </div>
                <p className="leading-relaxed">
                  Rumus ini berlaku tepat ketika <span className="font-math italic">θ</span> dinyatakan dalam{' '}
                  <strong>radian</strong>. Pada lingkaran satuan (<span className="font-math italic">r</span> = 1), panjang
                  busur <span className="font-math italic">s</span> langsung sama dengan nilai sudut{' '}
                  <span className="font-math italic">θ</span> dalam radian.
                </p>
              </div>
            </div>
          )}

          {/* MODULE 4 (Steps 6–7): Why 180° = π Radians & 360° = 2π Radians */}
          {activeTab === 'semicircle' && (
            <div role="tabpanel" className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  6–7. Mengapa 180° = π Radian? (dan 360° = 2π Radian)
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Ikuti penurunan geometris berikut untuk melihat mengapa setengah putaran selalu bernilai tepat{' '}
                  <span className="font-math font-semibold">π</span> radian.
                </p>
              </div>

              {/* Step-by-step algebraic-geometric chain */}
              <ol className="space-y-2.5 text-xs sm:text-sm">
                <li className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">1.</span>
                  <span className="text-slate-700 dark:text-slate-300">Mulai dari definisi π:</span>
                  <span className="inline-flex items-center gap-1.5 font-math text-base text-slate-900 dark:text-white">
                    <span className="font-semibold">π</span> =
                    <MathFraction
                      numerator={<span className="italic text-teal-700 dark:text-teal-400">K</span>}
                      denominator={<span className="italic text-rose-600 dark:text-rose-400">d</span>}
                      size="sm"
                    />
                  </span>
                </li>

                <li className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">2.</span>
                  <span className="text-slate-700 dark:text-slate-300">Karena diameter <span className="font-math italic">d = 2r</span>:</span>
                  <span className="inline-flex items-center gap-1.5 font-math text-base text-slate-900 dark:text-white">
                    <span className="font-semibold">π</span> =
                    <MathFraction
                      numerator={<span className="italic text-teal-700 dark:text-teal-400">K</span>}
                      denominator={<span className="text-blue-600 dark:text-blue-400">2<span className="italic">r</span></span>}
                      size="sm"
                    />
                    <span>=</span>
                    <MathFraction
                      numerator={<span className="text-teal-700 dark:text-teal-400">K / 2</span>}
                      denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                      size="sm"
                    />
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    (dengan <span className="font-math">K / 2</span> adalah panjang busur setengah lingkaran!)
                  </span>
                </li>

                <li className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">3.</span>
                  <span className="text-slate-700 dark:text-slate-300">Hubungkan ke definisi radian <span className="font-math">θ = s / r</span> dengan <span className="font-math">s = K/2 = πr</span>:</span>
                  <span className="inline-flex items-center gap-1.5 font-math text-base text-slate-900 dark:text-white">
                    <span className="italic text-violet-600 dark:text-violet-400">θ</span> =
                    <MathFraction
                      numerator={<span className="text-teal-700 dark:text-teal-400">π<span className="italic">r</span></span>}
                      denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                      size="sm"
                    />
                    <span>=</span>
                    <span className="font-bold text-teal-700 dark:text-teal-300">π</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-bold text-slate-900 dark:text-white">180° = π radian</span>
                  </span>
                </li>

                <li className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">4.</span>
                  <span className="text-slate-700 dark:text-slate-300">Untuk satu lingkaran penuh (<span className="font-math">s = K = 2πr</span>):</span>
                  <span className="inline-flex items-center gap-1.5 font-math text-base text-slate-900 dark:text-white">
                    <span className="italic text-violet-600 dark:text-violet-400">θ</span> =
                    <MathFraction
                      numerator={<span className="text-teal-700 dark:text-teal-400">2π<span className="italic">r</span></span>}
                      denominator={<span className="italic text-blue-600 dark:text-blue-400">r</span>}
                      size="sm"
                    />
                    <span>=</span>
                    <span className="font-bold text-teal-700 dark:text-teal-300">2π</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-bold text-slate-900 dark:text-white">360° = 2π radian</span>
                  </span>
                </li>
              </ol>

              {/* Interactive Semicircle Visualization */}
              <SemicirclePiDemo isDark={isDark} />

              {/* Explicit Distinction: π (ratio K/d) vs π radians (semicircular arc / r) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 p-3 space-y-1">
                  <p className="font-semibold text-rose-700 dark:text-rose-400">
                    π sebagai rasio keliling penuh terhadap diameter
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    <span className="font-math font-semibold">π = K / d</span> menyatakan bahwa keliling penuh lingkaran
                    panjangnya 3.14159... kali diameter.
                  </p>
                </div>

                <div className="rounded-lg border border-teal-200/80 dark:border-teal-900/60 bg-teal-50/40 dark:bg-teal-950/20 p-3 space-y-1">
                  <p className="font-semibold text-teal-700 dark:text-teal-400">
                    π radian sebagai rasio busur setengah lingkaran terhadap jari-jari
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    <span className="font-math font-semibold">π rad = (K/2) / r</span> menyatakan bahwa busur setengah
                    lingkaran panjangnya 3.14159... kali jari-jari. Keduanya bernilai sama karena pembilang dan penyebut
                    sama-sama dibagi 2.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* MODULE 5 (Steps 8–9): Relationship between Radians and Trigonometric Functions */}
          {activeTab === 'trig-link' && (
            <div role="tabpanel" className="space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  8–9. Hubungan Radian dengan Fungsi Trigonometri
                </h3>
                <p className="min-h-[120px] sm:min-h-[60px] text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Derajat dan radian hanyalah dua bahasa berbeda untuk sudut geometris yang sama. Pada sudut aktif saat ini (
                  <span className="font-mono-tabular font-semibold">{trigState.angleDegFormatted}°</span>{' '}
                  {trigState.angleRadSymbolic.isExact ? '=' : '≈'}{' '}
                  <RadianExpr value={trigState.angleRadSymbolic} size="xs" inline showRadUnit showApproxPrefix={false} />), titik{' '}
                  <span className="font-math italic">P</span> pada lingkaran satuan tidak berpindah sedikit pun sehingga nilai
                  sinus, cosinus, dan tangen selalu sama persis:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 p-3 space-y-1.5">
                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">Sinus</p>
                  <div className="min-h-[68px] sm:min-h-[58px] flex flex-wrap items-center gap-1.5 font-math text-sm text-slate-900 dark:text-white">
                    <span>sin({trigState.angleDegFormatted}°) =</span>
                    <span className="inline-flex items-baseline">
                      <span>sin(</span>
                      <RadianExpr value={trigState.angleRadSymbolic} size="xs" inline />
                      <span>)</span>
                    </span>
                    <span>{trigState.sin.isExact ? '=' : '≈'}</span>
                    <SymbolicExpr value={trigState.sin} size="sm" className="font-semibold text-emerald-700 dark:text-emerald-400" />
                  </div>
                </div>

                <div className="rounded-lg bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200/80 dark:border-orange-900/60 p-3 space-y-1.5">
                  <p className="text-[11px] font-semibold text-orange-700 dark:text-orange-400">Cosinus</p>
                  <div className="min-h-[68px] sm:min-h-[58px] flex flex-wrap items-center gap-1.5 font-math text-sm text-slate-900 dark:text-white">
                    <span>cos({trigState.angleDegFormatted}°) =</span>
                    <span className="inline-flex items-baseline">
                      <span>cos(</span>
                      <RadianExpr value={trigState.angleRadSymbolic} size="xs" inline />
                      <span>)</span>
                    </span>
                    <span>{trigState.cos.isExact ? '=' : '≈'}</span>
                    <SymbolicExpr value={trigState.cos} size="sm" className="font-semibold text-orange-700 dark:text-orange-400" />
                  </div>
                </div>

                <div className="rounded-lg bg-violet-50/50 dark:bg-violet-950/20 border border-violet-200/80 dark:border-violet-900/60 p-3 space-y-1.5">
                  <p className="text-[11px] font-semibold text-violet-700 dark:text-violet-400">Tangen</p>
                  <div className="min-h-[68px] sm:min-h-[58px] flex flex-wrap items-center gap-1.5 font-math text-sm text-slate-900 dark:text-white">
                    <span>tan({trigState.angleDegFormatted}°) =</span>
                    <span className="inline-flex items-baseline">
                      <span>tan(</span>
                      <RadianExpr value={trigState.angleRadSymbolic} size="xs" inline />
                      <span>)</span>
                    </span>
                    <span>{trigState.tan.isUndefined || trigState.tan.isExact ? '=' : '≈'}</span>
                    {trigState.tan.isUndefined ? (
                      <span className="font-sans text-xs font-semibold text-rose-600 dark:text-rose-400">
                        Tidak Terdefinisi
                      </span>
                    ) : (
                      <SymbolicExpr value={trigState.tan} size="sm" className="font-semibold text-violet-700 dark:text-violet-400" />
                    )}
                  </div>
                </div>
              </div>

              {/* Quick reference angle identities in radians */}
              <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-2">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Identitas Sudut Acuan dalam Radian
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-math text-slate-800 dark:text-slate-200">
                  <div className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2 text-center">
                    <span className="block font-sans text-[10px] text-slate-500">Kuadran I</span>
                    <span className="font-semibold">θ = α</span>
                  </div>
                  <div className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2 text-center">
                    <span className="block font-sans text-[10px] text-slate-500">Kuadran II</span>
                    <span className="font-semibold">θ = π − α</span>
                  </div>
                  <div className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2 text-center">
                    <span className="block font-sans text-[10px] text-slate-500">Kuadran III</span>
                    <span className="font-semibold">θ = π + α</span>
                  </div>
                  <div className="rounded-md bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2 text-center">
                    <span className="block font-sans text-[10px] text-slate-500">Kuadran IV</span>
                    <span className="font-semibold">θ = 2π − α</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sequential Next/Prev lesson footer inside the collapsible lab */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
            <button
              type="button"
              disabled={activeTab === LESSON_TABS[0].id}
              onClick={() => {
                const idx = LESSON_TABS.findIndex((t) => t.id === activeTab);
                if (idx > 0) setActiveTab(LESSON_TABS[idx - 1].id);
              }}
              className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              ← Sebelumnya
            </button>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Bagian {LESSON_TABS.findIndex((t) => t.id === activeTab) + 1} dari {LESSON_TABS.length}
            </span>
            <button
              type="button"
              disabled={activeTab === LESSON_TABS[LESSON_TABS.length - 1].id}
              onClick={() => {
                const idx = LESSON_TABS.findIndex((t) => t.id === activeTab);
                if (idx < LESSON_TABS.length - 1) setActiveTab(LESSON_TABS[idx + 1].id);
              }}
              className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Selanjutnya →
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
