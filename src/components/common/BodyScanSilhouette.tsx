import React from 'react';
import { BodyCompositionRecord } from '../../types';
import { calculateBMI, getBMICategory, getRenphoVisceralFatInfo } from '../../utils/fitnessCalculations';
import { Scale, Dumbbell, Flame, Activity, Clock, ChevronRight } from 'lucide-react';

interface BodyScanSilhouetteProps {
  gender?: 'male' | 'female';
  heightCm?: number;
  latestRecord?: BodyCompositionRecord | null;
  weightDiffKg?: number;
  weightPct?: number;
  hasWeightComparison?: boolean;
  daysSinceWeighIn?: number | null;
  onAction?: () => void;
  actionLabel?: string;
}

export const BodyScanSilhouette: React.FC<BodyScanSilhouetteProps> = ({
  gender = 'male',
  heightCm = 170,
  latestRecord,
  weightDiffKg = 0,
  weightPct = 0,
  hasWeightComparison = false,
  daysSinceWeighIn = null,
  onAction,
  actionLabel = 'Actualizar',
}) => {
  const hasData = Boolean(latestRecord);
  const weightKg = latestRecord?.weightKg ?? 0;
  const musclePct = latestRecord?.muscleMassPercent ?? 0;
  const muscleKg = latestRecord
    ? latestRecord.muscleMassKg || Number(((latestRecord.weightKg * latestRecord.muscleMassPercent) / 100).toFixed(1))
    : 0;
  const bodyFatPct = latestRecord?.bodyFatPercent ?? 0;
  const bodyFatKg = latestRecord
    ? latestRecord.bodyFatKg || Number(((latestRecord.weightKg * latestRecord.bodyFatPercent) / 100).toFixed(1))
    : 0;
  const visceral = latestRecord?.visceralFatLevel ?? 0;
  const bmi = latestRecord ? latestRecord.bmi || calculateBMI(latestRecord.weightKg, heightCm) : 0;
  const bmiCategory = latestRecord ? latestRecord.bmiCategory || getBMICategory(bmi) : 'Sin registro';
  const visceralInfo = visceral > 0 ? getRenphoVisceralFatInfo(visceral) : null;

  const isDue = daysSinceWeighIn !== null && daysSinceWeighIn >= 25;

  return (
    <div className="rounded-3xl bg-gradient-to-b from-slate-900/95 via-neutral-950 to-neutral-950 border border-neutral-800 p-4 sm:p-5 space-y-4">
      {/* Header limpio con indicador visual de constancia */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white font-brand truncate">Radiografía Corporal</h3>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              {daysSinceWeighIn !== null ? (
                <span className={`inline-flex items-center gap-1 font-medium ${isDue ? 'text-amber-300' : 'text-emerald-400'}`}>
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {daysSinceWeighIn === 0
                      ? 'Pesaje de hoy'
                      : isDue
                      ? `Hace ${daysSinceWeighIn}d · Toca revisarte`
                      : `Hace ${daysSinceWeighIn}d · Al día`}
                  </span>
                </span>
              ) : (
                <span>Báscula Renpho · {heightCm} cm</span>
              )}
            </div>
          </div>
        </div>

        {onAction && (
          <button
            type="button"
            onClick={onAction}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors active:scale-95 whitespace-nowrap"
          >
            <span>{actionLabel}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Zona Visual: Radiografía / Escáner Anatómico + 4 Nodos Legibles */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        {/* Columna Izquierda: Peso & Músculo */}
        <div className="sm:col-span-4 grid grid-cols-2 sm:grid-cols-1 gap-2.5">
          {/* Peso */}
          <div className="p-3 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
            <div className="flex items-center justify-between gap-1 text-xs text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-blue-300">
                <Scale className="w-3.5 h-3.5 shrink-0" />
                <span>Peso</span>
              </span>
              {hasWeightComparison && (
                <span
                  className={`text-xs font-mono font-bold tabular-nums ${
                    weightPct < 0 ? 'text-emerald-400' : weightPct > 0 ? 'text-amber-300' : 'text-neutral-400'
                  }`}
                >
                  {weightPct > 0 ? `+${weightPct}%` : `${weightPct}%`}
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between gap-1">
              <span className="text-2xl font-extrabold text-white font-mono tabular-nums">
                {hasData ? `${weightKg}` : '--'}
                <span className="text-xs text-neutral-400 font-normal ml-1">kg</span>
              </span>
              {hasWeightComparison && (
                <span className="text-xs font-mono text-neutral-400 tabular-nums">
                  {weightDiffKg > 0 ? `+${weightDiffKg}` : weightDiffKg} kg
                </span>
              )}
            </div>
          </div>

          {/* Masa Muscular */}
          <div className="p-3 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
            <div className="flex items-center justify-between gap-1 text-xs text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
                <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                <span>Músculo</span>
              </span>
              {hasData && (
                <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                  {musclePct}%
                </span>
              )}
            </div>
            <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
              {hasData ? `${muscleKg}` : '--'}
              <span className="text-xs text-neutral-400 font-normal ml-1">kg</span>
            </div>
          </div>
        </div>

        {/* Centro: Silueta Tipo Radiografía / Escáner Corporal */}
        <div className="sm:col-span-4 flex flex-col items-center justify-center py-2 relative">
          <div className="relative w-36 h-48 flex items-center justify-center">
            {/* Scan grid background */}
            <svg
              viewBox="0 0 180 230"
              className="w-full h-full drop-shadow-[0_0_14px_rgba(37,99,235,0.22)]"
              role="img"
              aria-label="Radiografía visual de composición corporal"
            >
              <defs>
                <linearGradient id="xrayBodyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
                  <stop offset="48%" stopColor="#2563eb" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.18" />
                </linearGradient>
                <linearGradient id="xrayStroke" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.95" />
                  <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#34d399" stopOpacity="0.9" />
                </linearGradient>
                <radialGradient id="coreVisceralGlow" cx="50%" cy="50%" r="50%">
                  <stop
                    offset="0%"
                    stopColor={
                      visceral >= 15 ? '#f43f5e' : visceral >= 10 ? '#f59e0b' : '#10b981'
                    }
                    stopOpacity="0.55"
                  />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Subtle scanner rings */}
              <ellipse cx="90" cy="212" rx="54" ry="8" fill="none" stroke="#1e40af" strokeOpacity="0.45" strokeWidth="1.2" />
              <ellipse cx="90" cy="212" rx="34" ry="4.5" fill="none" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1" />
              <line x1="22" y1="78" x2="158" y2="78" stroke="#38bdf8" strokeOpacity="0.18" strokeDasharray="3 3" />
              <line x1="26" y1="126" x2="154" y2="126" stroke="#34d399" strokeOpacity="0.18" strokeDasharray="3 3" />

              {/* Human X-Ray Silhouette (adapts shoulder/hip contour) */}
              {gender === 'female' ? (
                <g>
                  <circle cx="90" cy="30" r="14" fill="url(#xrayBodyFill)" stroke="url(#xrayStroke)" strokeWidth="1.8" />
                  <path
                    d="M78 48 C65 50 56 60 53 78 L46 116 C45 121 52 123 55 117 L64 80 L67 98 C65 112 60 124 62 138 L66 198 C66 205 76 205 77 198 L83 142 L90 142 L97 142 L103 198 C104 205 114 205 114 198 L118 138 C120 124 115 112 113 98 L116 80 L125 117 C128 123 135 121 134 116 L127 78 C124 60 115 50 102 48 L96 46 L84 46 Z"
                    fill="url(#xrayBodyFill)"
                    stroke="url(#xrayStroke)"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </g>
              ) : (
                <g>
                  <circle cx="90" cy="30" r="14.5" fill="url(#xrayBodyFill)" stroke="url(#xrayStroke)" strokeWidth="1.8" />
                  <path
                    d="M76 47 C58 50 48 61 45 80 L38 119 C37 125 45 127 48 120 L58 81 L63 114 L63 142 L67 199 C67 206 77 206 78 199 L85 140 L90 140 L95 140 L102 199 C103 206 113 206 113 199 L117 142 L117 114 L122 81 L132 120 C135 127 143 125 142 120 L135 80 C132 61 122 50 104 47 L96 45 L84 45 Z"
                    fill="url(#xrayBodyFill)"
                    stroke="url(#xrayStroke)"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </g>
              )}

              {/* Internal skeletal/spine line & Visceral core glow */}
              <line x1="90" y1="50" x2="90" y2="132" stroke="#93c5fd" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="2 3" />
              <ellipse cx="90" cy="106" rx="22" ry="18" fill="url(#coreVisceralGlow)" />

              {/* Callout pointers to key zones */}
              {/* Shoulder -> Muscle */}
              <circle cx="64" cy="70" r="3" fill="#34d399" />
              {/* Core -> Visceral */}
              <circle cx="90" cy="105" r="3.5" fill={visceral >= 15 ? '#f43f5e' : visceral >= 10 ? '#f59e0b' : '#10b981'} />
              {/* Hip/Thigh -> Fat */}
              <circle cx="110" cy="132" r="3" fill="#c084fc" />
            </svg>

            {/* Central IMC readout badge cleanly integrated on base */}
            <div className="absolute -bottom-1 px-2.5 py-0.5 rounded-lg bg-neutral-950/90 border border-neutral-800 text-xs font-mono text-neutral-200 whitespace-nowrap">
              {hasData ? `IMC ${bmi} · ${bmiCategory}` : 'Sin escaneo'}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Grasa Corporal & Visceral */}
        <div className="sm:col-span-4 grid grid-cols-2 sm:grid-cols-1 gap-2.5">
          {/* Grasa Corporal */}
          <div className="p-3 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
            <div className="flex items-center justify-between gap-1 text-xs text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-purple-300">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>Grasa</span>
              </span>
              {hasData && (
                <span className="text-xs font-mono text-neutral-400 tabular-nums">
                  {bodyFatKg} kg
                </span>
              )}
            </div>
            <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
              {hasData ? `${bodyFatPct}` : '--'}
              <span className="text-xs text-purple-300 font-normal ml-1">%</span>
            </div>
          </div>

          {/* Grasa Visceral */}
          <div className="p-3 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-1">
            <div className="flex items-center justify-between gap-1 text-xs text-neutral-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-300">
                <Activity className="w-3.5 h-3.5 shrink-0" />
                <span>Visceral</span>
              </span>
              {visceralInfo && (
                <span className="text-xs font-semibold truncate" style={{ color: visceralInfo.colorHex }}>
                  {visceral <= 9 ? 'Normal' : visceral <= 14 ? 'Alto' : 'Crítico'}
                </span>
              )}
            </div>
            <div className="text-2xl font-extrabold text-white font-mono tabular-nums">
              {hasData ? `Nv. ${visceral}` : '--'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
