import React, { useState, useRef } from 'react';
import { BodyCompositionRecord } from '../../types';
import { calculateBMI, getBMICategory, getRenphoVisceralFatInfo } from '../../utils/fitnessCalculations';
import { Scale, Dumbbell, Flame, Activity, Clock, ChevronRight, RotateCw, Pause } from 'lucide-react';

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

type FocusZone = 'all' | 'weight' | 'muscle' | 'fat' | 'visceral';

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
  const [autoRotate, setAutoRotate] = useState(true);
  const [manualAngle, setManualAngle] = useState<number | null>(null);
  const [focusZone, setFocusZone] = useState<FocusZone>('all');
  const dragStartX = useRef<number | null>(null);
  const dragStartAngle = useRef<number>(0);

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

  const visceralColor = visceral >= 15 ? '#f43f5e' : visceral >= 10 ? '#f59e0b' : '#10b981';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
    dragStartAngle.current = manualAngle ?? 0;
    setAutoRotate(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    setManualAngle(dragStartAngle.current + delta * 1.1);
  };

  const handlePointerUp = () => {
    dragStartX.current = null;
  };

  const toggleSpin = () => {
    if (autoRotate) {
      setAutoRotate(false);
      if (manualAngle === null) setManualAngle(22);
    } else {
      setManualAngle(null);
      setAutoRotate(true);
    }
  };

  const toggleZone = (zone: FocusZone) => {
    setFocusZone(prev => (prev === zone ? 'all' : zone));
  };

  const bodyPath =
    gender === 'female'
      ? 'M84.5 35 L83 45 C72 47 60 51 56 59 C52 67 49 85 45 104 L42 126 C41.5 130 46 131 48 127 L54 102 L62 74 C64 84 68 95 71 104 C71 112 65 119 65 129 C64 148 65 174 68 202 L70 222 C70.5 225 76.5 225 77 221 L80 184 L85 142 C86.5 134 88 131 90 131 C92 131 93.5 134 95 142 L100 184 L103 221 C103.5 225 109.5 225 110 222 L112 202 C115 174 116 148 115 129 C115 119 109 112 109 104 C112 95 116 84 118 74 L126 102 L132 127 C134 131 138.5 130 138 126 L135 104 C131 85 128 67 124 59 C120 51 108 47 97 45 L95.5 35 Z'
      : 'M83.5 35 L81.5 45 C68 47 54 51 50 60 C46 69 43 87 39 107 L35 129 C34.5 133 40 134 42 130 L49 104 L59 73 C61 84 64 96 68 107 C68 115 66 122 66 131 C65 151 65 176 68 203 L70 222 C70.5 225 77 225 77.5 221 L81 183 L86 141 C87.5 134 88.5 131 90 131 C91.5 131 92.5 134 94 141 L99 183 L102.5 221 C103 225 109.5 225 110 222 L112 203 C115 176 115 151 114 131 C114 122 112 115 112 107 C116 96 119 84 121 73 L131 104 L138 130 C140 134 145.5 133 145 129 L141 107 C137 87 134 69 130 60 C126 51 112 47 98.5 45 L96.5 35 Z';

  return (
    <div className="rounded-3xl bg-gradient-to-b from-slate-900/95 via-neutral-950 to-neutral-950 border border-neutral-800 p-4 sm:p-5 space-y-4">
      {/* Header limpio con indicador visual de constancia */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4 text-blue-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white font-brand truncate">Escáner Corporal 360°</h3>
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

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleSpin}
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-cyan-300 text-xs font-semibold inline-flex items-center gap-1 transition-colors active:scale-95"
            title={autoRotate ? 'Pausar giro 360°' : 'Activar giro 360°'}
          >
            {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <RotateCw className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{autoRotate ? 'Pausar' : '360°'}</span>
          </button>

          {onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold inline-flex items-center gap-1 transition-colors active:scale-95 whitespace-nowrap"
            >
              <span>{actionLabel}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Zona Visual: Escáner Holográfico 360° + 4 Nodos Táctiles */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
        {/* Columna Izquierda: Peso & Músculo */}
        <div className="sm:col-span-4 grid grid-cols-2 sm:grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => toggleZone('weight')}
            className={`text-left p-3 rounded-2xl border transition-colors space-y-1 ${
              focusZone === 'weight'
                ? 'bg-blue-950/50 border-blue-500/60'
                : 'bg-neutral-900/90 border-neutral-800 hover:border-blue-500/30'
            }`}
          >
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
          </button>

          <button
            type="button"
            onClick={() => toggleZone('muscle')}
            className={`text-left p-3 rounded-2xl border transition-colors space-y-1 ${
              focusZone === 'muscle'
                ? 'bg-emerald-950/50 border-emerald-500/60'
                : 'bg-neutral-900/90 border-neutral-800 hover:border-emerald-500/30'
            }`}
          >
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
          </button>
        </div>

        {/* Centro: Escáner DEXA 3D Giratorio 360° (arrastrable con el dedo) */}
        <div className="sm:col-span-4 flex flex-col items-center justify-center py-1 relative select-none">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="kinetix-3d-stage relative w-40 h-52 flex items-center justify-center cursor-grab active:cursor-grabbing touch-pan-y"
            title="Arrastra hacia los lados para girar la silueta"
          >
            {/* Base scanner rings (fijas en el suelo) */}
            <svg viewBox="0 0 180 240" className="absolute inset-0 w-full h-full pointer-events-none">
              <ellipse cx="90" cy="226" rx="58" ry="8" fill="none" stroke="#1e40af" strokeOpacity="0.5" strokeWidth="1.2" />
              <ellipse cx="90" cy="226" rx="34" ry="4.5" fill="none" stroke="#38bdf8" strokeOpacity="0.55" strokeWidth="1" />
              {/* Láser DEXA vertical animado */}
              <g className="kinetix-scan-beam">
                <line x1="22" y1="0" x2="158" y2="0" stroke="#38bdf8" strokeWidth="1.6" strokeOpacity="0.75" />
                <line x1="34" y1="0" x2="146" y2="0" stroke="#e0f2fe" strokeWidth="0.7" strokeOpacity="0.9" />
              </g>
            </svg>

            {/* Contenedor 3D giratorio con capas paralelas de profundidad */}
            <div
              className={`relative w-full h-full ${autoRotate ? 'kinetix-3d-spin' : ''}`}
              style={{
                transformStyle: 'preserve-3d',
                transform: !autoRotate ? `rotateY(${manualAngle ?? 0}deg)` : undefined,
                transition: dragStartX.current === null ? 'transform 0.2s ease-out' : 'none',
              }}
            >
              {/* Capa trasera sutil (da volumen real al girar 360°) */}
              <svg
                viewBox="0 0 180 240"
                className="absolute inset-0 w-full h-full pointer-events-none opacity-35"
                style={{ transform: 'translateZ(-7px)' }}
                aria-hidden="true"
              >
                <ellipse cx="90" cy="23" rx={gender === 'female' ? 10.5 : 11} ry={gender === 'female' ? 12.5 : 13} fill="none" stroke="#0284c7" strokeWidth="1.2" />
                <path d={bodyPath} fill="none" stroke="#0284c7" strokeWidth="1.2" strokeLinejoin="round" />
              </svg>

              {/* Capa principal DEXA X-Ray */}
              <svg
                viewBox="0 0 180 240"
                className="w-full h-full drop-shadow-[0_0_16px_rgba(56,189,248,0.25)]"
                style={{ transform: 'translateZ(4px)' }}
                role="img"
                aria-label="Radiografía visual 360 de composición corporal"
              >
                <defs>
                  <linearGradient id="xrayBodyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={focusZone === 'weight' ? '0.28' : '0.16'} />
                    <stop offset="50%" stopColor="#0284c7" stopOpacity="0.10" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={focusZone === 'muscle' ? '0.24' : '0.14'} />
                  </linearGradient>
                  <linearGradient id="xrayStroke" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.95" />
                    <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#34d399" stopOpacity="0.92" />
                  </linearGradient>
                  <radialGradient id="coreVisceralGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={visceralColor} stopOpacity={focusZone === 'visceral' ? '0.85' : '0.55'} />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Head & Athletic Lean Body */}
                <ellipse
                  cx="90"
                  cy="23"
                  rx={gender === 'female' ? 10.5 : 11}
                  ry={gender === 'female' ? 12.5 : 13}
                  fill="url(#xrayBodyFill)"
                  stroke="url(#xrayStroke)"
                  strokeWidth="1.5"
                />
                <path
                  d={bodyPath}
                  fill="url(#xrayBodyFill)"
                  stroke={focusZone === 'fat' ? '#c084fc' : 'url(#xrayStroke)'}
                  strokeWidth={focusZone === 'fat' ? '2.1' : '1.5'}
                  strokeLinejoin="round"
                />

                {/* Muscle Focus Highlight (Hombros / Brazos / Piernas) */}
                {focusZone === 'muscle' && (
                  <g fill="none" stroke="#34d399" strokeWidth="2.4" strokeOpacity="0.85" strokeLinecap="round">
                    <path d="M 55 60 Q 62 72 60 88" />
                    <path d="M 125 60 Q 118 72 120 88" />
                    <path d="M 73 145 L 75 186" />
                    <path d="M 107 145 L 105 186" />
                  </g>
                )}

                {/* Internal X-Ray Skeletal Wireframe */}
                <path d="M 65 55 Q 90 60 115 55" fill="none" stroke="#bae6fd" strokeOpacity="0.48" strokeWidth="1.2" strokeLinecap="round" />
                <line x1="90" y1="42" x2="90" y2="122" stroke="#bae6fd" strokeOpacity="0.44" strokeWidth="1.4" strokeDasharray="2 3" />
                <path d="M 73 66 Q 90 69 107 66" fill="none" stroke="#7dd3fc" strokeOpacity="0.34" strokeWidth="1" strokeLinecap="round" />
                <path d="M 72 74 Q 90 77 108 74" fill="none" stroke="#7dd3fc" strokeOpacity="0.34" strokeWidth="1" strokeLinecap="round" />
                <path d="M 74 82 Q 90 85 106 82" fill="none" stroke="#7dd3fc" strokeOpacity="0.28" strokeWidth="1" strokeLinecap="round" />
                <path d="M 77 90 Q 90 92 103 90" fill="none" stroke="#7dd3fc" strokeOpacity="0.24" strokeWidth="1" strokeLinecap="round" />

                {/* Visceral Core Glow */}
                <ellipse cx="90" cy="107" rx={focusZone === 'visceral' ? 22 : 17} ry={focusZone === 'visceral' ? 16 : 12} fill="url(#coreVisceralGlow)" />

                {/* Telemetry Callout Nodes */}
                <circle cx="60" cy="65" r={focusZone === 'muscle' ? 4 : 2.8} fill="#34d399" />
                <circle cx="90" cy="107" r={focusZone === 'visceral' ? 4.5 : 3.2} fill={visceralColor} />
                <circle cx="107" cy="126" r={focusZone === 'fat' ? 4 : 2.8} fill="#c084fc" />
              </svg>
            </div>

            {/* Central IMC readout cleanly integrated on scanner base */}
            <div className="absolute -bottom-1 px-2.5 py-0.5 rounded-lg bg-neutral-950/90 border border-neutral-800 text-xs font-mono text-neutral-200 whitespace-nowrap pointer-events-none">
              {hasData ? `IMC ${bmi} · ${bmiCategory}` : 'Sin escaneo'}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Grasa Corporal & Visceral */}
        <div className="sm:col-span-4 grid grid-cols-2 sm:grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => toggleZone('fat')}
            className={`text-left p-3 rounded-2xl border transition-colors space-y-1 ${
              focusZone === 'fat'
                ? 'bg-purple-950/50 border-purple-500/60'
                : 'bg-neutral-900/90 border-neutral-800 hover:border-purple-500/30'
            }`}
          >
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
          </button>

          <button
            type="button"
            onClick={() => toggleZone('visceral')}
            className={`text-left p-3 rounded-2xl border transition-colors space-y-1 ${
              focusZone === 'visceral'
                ? 'bg-amber-950/40 border-amber-500/60'
                : 'bg-neutral-900/90 border-neutral-800 hover:border-amber-500/30'
            }`}
          >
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
          </button>
        </div>
      </div>
    </div>
  );
};
