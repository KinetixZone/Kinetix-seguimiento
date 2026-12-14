import React, { useState, useRef } from 'react';
import { BodyCompositionRecord } from '../../types';
import { calculateBMI, getBMICategory, getRenphoVisceralFatInfo } from '../../utils/fitnessCalculations';
import { Scale, Dumbbell, Flame, Activity, Clock, ChevronRight, RotateCw, Pause } from 'lucide-react';
import maleXrayImg from '../../assets/images/body_xray_male_1797271825795.jpg';
import femaleXrayImg from '../../assets/images/body_xray_female_1797271826526.jpg';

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
  const xraySrc = gender === 'female' ? femaleXrayImg : maleXrayImg;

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

  const focusSummary = (() => {
    if (!hasData) return 'Sin escaneo registrado aún';
    switch (focusZone) {
      case 'weight':
        return `Peso: ${weightKg} kg · IMC ${bmi} (${bmiCategory})`;
      case 'muscle':
        return `Masa Muscular: ${muscleKg} kg (${musclePct}%)`;
      case 'fat':
        return `Grasa Corporal: ${bodyFatPct}% (${bodyFatKg} kg)`;
      case 'visceral':
        return `Visceral: Nv. ${visceral} · ${visceral <= 9 ? 'Normal' : visceral <= 14 ? 'Alto' : 'Crítico'}`;
      default:
        return `IMC ${bmi} · ${bmiCategory}`;
    }
  })();

  const ambientHaloColor =
    focusZone === 'muscle'
      ? 'rgba(16, 185, 129, 0.24)'
      : focusZone === 'fat'
      ? 'rgba(192, 132, 252, 0.24)'
      : focusZone === 'visceral'
      ? `${visceralColor}40`
      : 'rgba(56, 189, 248, 0.22)';

  return (
    <div className="rounded-3xl bg-gradient-to-b from-slate-950 via-black to-neutral-950 border border-neutral-800 p-4 sm:p-5 space-y-4">
      {/* Header limpio con indicador visual de constancia (sin cortes en móvil) */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4 text-blue-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white font-brand leading-tight">Escáner Corporal 360°</h3>
            <div className="flex items-center gap-1.5 text-xs text-neutral-400">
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
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold inline-flex items-center gap-1 transition-colors active:scale-95 whitespace-nowrap shrink-0"
          >
            <span>{actionLabel}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Zona Visual: Escáner Holográfico 3D + 4 Nodos Táctiles */}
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

        {/* Centro: Escáner Holográfico 360° Alta Definición */}
        <div className="sm:col-span-4 flex flex-col items-center justify-center py-1 relative select-none">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="kinetix-3d-stage relative w-44 h-60 flex items-center justify-center cursor-grab active:cursor-grabbing touch-pan-y overflow-hidden rounded-2xl bg-black"
            title="Arrastra hacia los lados para girar el escáner 360°"
          >
            {/* Botón discreto 360° / Pausar dentro del visor */}
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); toggleSpin(); }}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-2 right-2 z-30 w-8 h-8 rounded-lg bg-neutral-900/85 hover:bg-neutral-800 border border-neutral-700/80 text-cyan-300 flex items-center justify-center transition-colors active:scale-95"
              title={autoRotate ? 'Pausar movimiento' : 'Activar movimiento'}
            >
              {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <RotateCw className="w-3.5 h-3.5" />}
            </button>
            {/* Resplandor ambiental dinámico según métrica seleccionada */}
            <div
              className="absolute inset-4 rounded-full blur-2xl pointer-events-none transition-colors duration-300"
              style={{ background: `radial-gradient(circle, ${ambientHaloColor} 0%, transparent 72%)` }}
            />

            {/* Plataforma de escaneo DEXA + haz láser vertical */}
            <svg viewBox="0 0 180 240" className="absolute inset-0 w-full h-full pointer-events-none z-20">
              <ellipse cx="90" cy="226" rx="64" ry="8" fill="none" stroke="#1d4ed8" strokeOpacity="0.55" strokeWidth="1.2" />
              <ellipse cx="90" cy="226" rx="38" ry="4.5" fill="none" stroke="#38bdf8" strokeOpacity="0.65" strokeWidth="1" />
              <g className="kinetix-scan-beam">
                <line x1="20" y1="0" x2="160" y2="0" stroke="#38bdf8" strokeWidth="1.8" strokeOpacity="0.85" />
                <line x1="36" y1="0" x2="144" y2="0" stroke="#e0f2fe" strokeWidth="0.8" strokeOpacity="0.95" />
              </g>
            </svg>

            {/* Contenedor 3D giratorio con imagen holográfica DEXA */}
            <div
              className={`relative w-full h-full flex items-center justify-center ${autoRotate ? 'kinetix-3d-spin' : ''}`}
              style={{
                transformStyle: 'preserve-3d',
                transform: !autoRotate ? `rotateY(${manualAngle ?? 0}deg)` : undefined,
                transition: dragStartX.current === null ? 'transform 0.2s ease-out' : 'none',
              }}
            >
              {/* Render holográfico principal (fondo negro puro fusionado con mix-blend-screen) */}
              <img
                src={xraySrc}
                alt="Radiografía holográfica de composición corporal"
                draggable={false}
                className="w-full h-full object-contain mix-blend-screen pointer-events-none select-none scale-[1.06]"
                style={{
                  filter:
                    focusZone === 'muscle'
                      ? 'drop-shadow(0 0 12px rgba(16,185,129,0.55)) contrast(1.08)'
                      : focusZone === 'fat'
                      ? 'drop-shadow(0 0 12px rgba(192,132,252,0.55)) hue-rotate(25deg)'
                      : 'drop-shadow(0 0 12px rgba(56,189,248,0.45))',
                }}
              />

              {/* Nodos anatómicos interactivos sobre el cuerpo */}
              <div
                className={`absolute rounded-full pointer-events-none transition-all duration-300 ${
                  focusZone === 'visceral' ? 'w-11 h-9 opacity-90' : 'w-7 h-6 opacity-60'
                }`}
                style={{
                  top: '42%',
                  left: '50%',
                  transform: 'translate(-50%, -50%) translateZ(8px)',
                  background: `radial-gradient(circle, ${visceralColor}cc 0%, transparent 72%)`,
                }}
              />
              {focusZone === 'muscle' && (
                <>
                  <span
                    className="absolute w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399] animate-ping pointer-events-none"
                    style={{ top: '26%', left: '30%', transform: 'translateZ(10px)' }}
                  />
                  <span
                    className="absolute w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399] animate-ping pointer-events-none"
                    style={{ top: '26%', right: '30%', transform: 'translateZ(10px)' }}
                  />
                </>
              )}
              {focusZone === 'fat' && (
                <span
                  className="absolute w-14 h-12 rounded-full border border-purple-400/70 bg-purple-500/20 animate-pulse pointer-events-none"
                  style={{ top: '48%', left: '50%', transform: 'translate(-50%, -50%) translateZ(10px)' }}
                />
              )}
            </div>
          </div>

          {/* Central IMC / zona readout limpio debajo del escáner (sin recortes en móvil) */}
          <div className="mt-1.5 px-3 py-1 rounded-xl bg-neutral-950/95 border border-neutral-800 text-xs font-mono text-neutral-100 text-center max-w-full">
            {focusSummary}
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
