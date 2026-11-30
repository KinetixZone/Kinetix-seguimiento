import React from 'react';
import { UserProfile, BodyCompositionRecord, PhysicalEvaluationRecord } from '../../types';
import { getPaymentGroup } from '../../utils/paymentColorCodes';
import { 
  TrendingUp, 
  Activity, 
  Dumbbell, 
  Heart, 
  Calendar, 
  AlertCircle, 
  ChevronRight, 
  Award, 
  ShieldCheck, 
  Scale,
  Share2,
  Instagram,
  CreditCard,
  Flame,
  ShieldAlert,
  TrendingDown,
  Zap,
  FileSpreadsheet,
  Clock,
  Calculator
} from 'lucide-react';

interface AthleteDashboardProps {
  currentUser: UserProfile;
  latestBodyComp?: BodyCompositionRecord | null;
  latestEval?: PhysicalEvaluationRecord;
  bodyCompRecords?: BodyCompositionRecord[];
  evaluations?: PhysicalEvaluationRecord[];
  onNavigateTab: (tab: 'dashboard' | 'body' | 'tests' | 'membership' | 'staff' | 'privacy') => void;
  onOpenReport: () => void;
  onOpenShareStory?: () => void;
  onOpenExcelExport?: () => void;
}

import { calculateDaysUntilExpiry } from '../../utils/fitnessCalculations';
import { formatRelativeEvalTime, resolveLatestStrengthPillars, getEffectiveStrength1RMKg } from '../../utils/evaluationHelpers';

export const AthleteDashboard: React.FC<AthleteDashboardProps> = ({
  currentUser,
  latestBodyComp,
  latestEval,
  bodyCompRecords = [],
  evaluations = [],
  onNavigateTab,
  onOpenReport,
  onOpenShareStory,
  onOpenExcelExport,
}) => {
  const daysRemaining = currentUser.membership?.expiryDate && currentUser.membership.expiryDate !== 'Permanente'
    ? calculateDaysUntilExpiry(currentUser.membership.expiryDate)
    : 999;

  // Quick Stats: Progreso porcentual del último mes en Peso y Carga Levantada
  const sortedBodyComps = React.useMemo(() => {
    const list = bodyCompRecords.length > 0
      ? [...bodyCompRecords]
      : latestBodyComp
      ? [latestBodyComp]
      : [];
    return list.sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  }, [bodyCompRecords, latestBodyComp]);

  const weightQuickStat = React.useMemo(() => {
    if (sortedBodyComps.length === 0) {
      return { hasData: false, hasComparison: false, currentKg: 0, diffKg: 0, pct: 0, prevDate: '' };
    }
    const latest = sortedBodyComps[sortedBodyComps.length - 1];
    if (sortedBodyComps.length < 2) {
      return { hasData: true, hasComparison: false, currentKg: latest.weightKg, diffKg: 0, pct: 0, prevDate: latest.recordedAt };
    }
    const latestTs = new Date(latest.recordedAt).getTime();
    const thirtyDaysAgoTs = latestTs - 30 * 24 * 60 * 60 * 1000;
    // Pick record inside 30-day window (earliest in window) or fallback to immediate previous record
    const inMonthWindow = sortedBodyComps.slice(0, -1).filter(r => new Date(r.recordedAt).getTime() >= thirtyDaysAgoTs);
    const baseline = inMonthWindow.length > 0 ? inMonthWindow[0] : sortedBodyComps[sortedBodyComps.length - 2];
    const diffKg = Number((latest.weightKg - baseline.weightKg).toFixed(1));
    const pct = baseline.weightKg > 0 ? Number((((latest.weightKg - baseline.weightKg) / baseline.weightKg) * 100).toFixed(1)) : 0;
    return {
      hasData: true,
      hasComparison: true,
      currentKg: latest.weightKg,
      diffKg,
      pct,
      prevDate: baseline.recordedAt,
    };
  }, [sortedBodyComps]);

  const sortedEvals = React.useMemo(() => {
    const list = evaluations.length > 0
      ? [...evaluations]
      : latestEval
      ? [latestEval]
      : [];
    return list.sort((a, b) => a.evaluationDate.localeCompare(b.evaluationDate));
  }, [evaluations, latestEval]);

  const resolvedStrengthPillars = React.useMemo(() => {
    return resolveLatestStrengthPillars(sortedEvals);
  }, [sortedEvals]);

  const latestStrengthDate = React.useMemo(() => {
    if (resolvedStrengthPillars.length > 0) {
      return resolvedStrengthPillars.reduce((maxD, p) => (p.evaluationDate > maxD ? p.evaluationDate : maxD), resolvedStrengthPillars[0].evaluationDate);
    }
    const fallback = [...sortedEvals].reverse().find(ev => (ev.strengthRecords?.length || 0) > 0);
    return fallback?.evaluationDate || null;
  }, [resolvedStrengthPillars, sortedEvals]);

  const latestAerobicEval = React.useMemo(() => {
    return [...sortedEvals].reverse().find(ev => !(ev.cooperTest?.sessionOmitted || ev.cooperTest?.statusReason === 'Jornada Solo Fuerza 1RM')) || null;
  }, [sortedEvals]);

  const loadQuickStat = React.useMemo(() => {
    const getTotalLoad = (ev?: PhysicalEvaluationRecord) => {
      if (!ev || !ev.strengthRecords) return 0;
      return ev.strengthRecords.reduce((acc, rec) => {
        if (rec.status === 'na' || rec.status === 'np') return acc;
        const val = rec.estimated1RMKg > 0 ? rec.estimated1RMKg : (rec.weightKg || 0);
        return acc + val;
      }, 0);
    };

    const evalsWithLoad = sortedEvals.filter(ev => getTotalLoad(ev) > 0);
    if (evalsWithLoad.length === 0) {
      return { hasData: false, hasComparison: false, currentLoad: 0, diffKg: 0, pct: 0, prevDate: '' };
    }
    const latest = evalsWithLoad[evalsWithLoad.length - 1];
    const currentLoad = Number(getTotalLoad(latest).toFixed(1));
    if (evalsWithLoad.length < 2) {
      return { hasData: true, hasComparison: false, currentLoad, diffKg: 0, pct: 0, prevDate: latest.evaluationDate };
    }
    const latestTs = new Date(latest.evaluationDate).getTime();
    const thirtyDaysAgoTs = latestTs - 35 * 24 * 60 * 60 * 1000;
    const inMonthWindow = evalsWithLoad.slice(0, -1).filter(ev => new Date(ev.evaluationDate).getTime() >= thirtyDaysAgoTs);
    const baseline = inMonthWindow.length > 0 ? inMonthWindow[0] : evalsWithLoad[evalsWithLoad.length - 2];
    const prevLoad = getTotalLoad(baseline);
    const diffKg = Number((currentLoad - prevLoad).toFixed(1));
    const pct = prevLoad > 0 ? Number((((currentLoad - prevLoad) / prevLoad) * 100).toFixed(1)) : 0;
    return {
      hasData: true,
      hasComparison: true,
      currentLoad,
      diffKg,
      pct,
      prevDate: baseline.evaluationDate,
    };
  }, [sortedEvals]);

  // The warning banner ONLY triggers when 15 days or less remain (15 to 0 days)
  const isExpiringSoon = currentUser.role !== 'staff' && 
    currentUser.membership.status !== 'suspended' &&
    (currentUser.membership.status === 'expiring_soon' || (daysRemaining <= 15 && daysRemaining >= 0));

  const isSuspended = currentUser.membership.status === 'suspended';

  const currentMonthFormatted = new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  const displayMonth = currentMonthFormatted.charAt(0).toUpperCase() + currentMonthFormatted.slice(1);

  const daysSince = (dateStr?: string | null): number | null => {
    if (!dateStr) return null;
    const parsed = new Date(`${dateStr}T12:00:00`);
    if (Number.isNaN(parsed.getTime())) return null;
    return Math.max(0, Math.floor((Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24)));
  };

  // 1. Passive Consistency Reminder (0 Supabase cost)
  const latestBodyDate = sortedBodyComps.length > 0 ? sortedBodyComps[sortedBodyComps.length - 1].recordedAt : null;
  const daysSinceWeighIn = React.useMemo(() => daysSince(latestBodyDate), [latestBodyDate]);

  // 2. Measurement Recency Semaphore (Tracks freshness ONLY — never contradicts Coach evaluation grades)
  const trackingSemaphore = React.useMemo(() => {
    const buildStatus = (label: string, dateStr?: string | null, tab: 'body' | 'tests' = 'tests') => {
      const d = daysSince(dateStr);
      if (d === null) {
        return { label, days: null as number | null, state: 'pending' as const, note: 'Pendiente con tu Coach', pct: 18, tab };
      }
      if (d <= 35) {
        return { label, days: d, state: 'fresh' as const, note: d === 0 ? 'Hoy' : `Hace ${d} días`, pct: 100, tab };
      }
      if (d <= 60) {
        return { label, days: d, state: 'due' as const, note: `Hace ${d} días`, pct: 62, tab };
      }
      return { label, days: d, state: 'overdue' as const, note: `Hace ${d} días`, pct: 34, tab };
    };
    return [
      buildStatus('Composición', latestBodyDate, 'body'),
      buildStatus('Fuerza 1RM', latestStrengthDate, 'tests'),
      buildStatus('Cardio / Cooper', latestAerobicEval?.evaluationDate || null, 'tests'),
    ];
  }, [latestBodyDate, latestStrengthDate, latestAerobicEval]);

  // 3. Total Transformation (First record ever vs Latest)
  const totalTransformation = React.useMemo(() => {
    const hasBodyCompHistory = sortedBodyComps.length >= 2;
    const firstBody = sortedBodyComps[0];
    const lastBody = sortedBodyComps[sortedBodyComps.length - 1];

    const bodyFatDelta = hasBodyCompHistory
      ? Number((lastBody.bodyFatPercent - firstBody.bodyFatPercent).toFixed(1))
      : null;
    const firstMuscleKg = firstBody
      ? (firstBody.muscleMassKg || Number(((firstBody.weightKg * firstBody.muscleMassPercent) / 100).toFixed(1)))
      : 0;
    const lastMuscleKg = lastBody
      ? (lastBody.muscleMassKg || Number(((lastBody.weightKg * lastBody.muscleMassPercent) / 100).toFixed(1)))
      : 0;
    const muscleKgDelta = hasBodyCompHistory ? Number((lastMuscleKg - firstMuscleKg).toFixed(1)) : null;

    // Strength delta comparing earliest valid appearance of each exercise vs latest resolved pillar
    let strengthDeltaKg: number | null = null;
    let strengthImprovedCount = 0;
    if (sortedEvals.length >= 2 && resolvedStrengthPillars.length > 0) {
      const earliestByExercise = new Map<string, { val: number; date: string }>();
      sortedEvals.forEach(ev => {
        (ev.strengthRecords || []).forEach(r => {
          if (r.status === 'na' || r.status === 'np') return;
          const v = getEffectiveStrength1RMKg(r);
          if (v > 0 && !earliestByExercise.has(r.exerciseId)) {
            earliestByExercise.set(r.exerciseId, { val: v, date: ev.evaluationDate });
          }
        });
      });
      let deltaSum = 0;
      let compared = 0;
      resolvedStrengthPillars.forEach(({ record, evaluationDate }) => {
        const first = earliestByExercise.get(record.exerciseId);
        const currentVal = getEffectiveStrength1RMKg(record);
        if (first && currentVal > 0 && first.date !== evaluationDate) {
          deltaSum += currentVal - first.val;
          compared += 1;
          if (currentVal > first.val) strengthImprovedCount += 1;
        }
      });
      if (compared > 0) {
        strengthDeltaKg = Number(deltaSum.toFixed(1));
      }
    }

    const hasAny = hasBodyCompHistory || strengthDeltaKg !== null;
    return {
      hasAny,
      sinceDate: firstBody?.recordedAt || sortedEvals[0]?.evaluationDate || '',
      bodyFatDelta,
      muscleKgDelta,
      strengthDeltaKg,
      strengthImprovedCount,
    };
  }, [sortedBodyComps, sortedEvals, resolvedStrengthPillars]);

  // 4. Interactive WOD 1RM % Calculator (100% client-side)
  const validWodExercises = React.useMemo(() => {
    return resolvedStrengthPillars
      .map(p => ({
        exerciseId: p.record.exerciseId,
        exerciseName: p.record.exerciseName,
        oneRmKg: Number(getEffectiveStrength1RMKg(p.record).toFixed(1)),
      }))
      .filter(ex => ex.oneRmKg > 0);
  }, [resolvedStrengthPillars]);

  const [selectedWodExerciseId, setSelectedWodExerciseId] = React.useState<string>('');
  const activeWodExercise = React.useMemo(() => {
    if (validWodExercises.length === 0) return null;
    return validWodExercises.find(e => e.exerciseId === selectedWodExerciseId) || validWodExercises[0];
  }, [validWodExercises, selectedWodExerciseId]);

  return (
    <div className="space-y-4 pb-20 px-4 pt-2">
      {/* Top Welcome & Month Kicker */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-medium text-blue-400 uppercase tracking-wider">
            Mes Actual · {displayMonth}
          </span>
          <h2 className="text-xl font-bold text-white font-brand">
            {currentUser.name}
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          {onOpenShareStory && (
            <button
              onClick={onOpenShareStory}
              className="text-[11px] font-medium text-white bg-gradient-to-r from-blue-600 to-red-600 hover:opacity-90 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all shadow-sm shadow-blue-500/20 active:scale-95"
              title="Crear historia para Instagram o WhatsApp"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Compartir</span>
            </button>
          )}
          {onOpenExcelExport && (
            <button
              onClick={onOpenExcelExport}
              className="text-[11px] font-medium text-emerald-300 bg-emerald-950/70 border border-emerald-700/60 hover:border-emerald-500 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors active:scale-95"
              title="Descargar mi progreso mensual o anual en Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Excel</span>
            </button>
          )}
          <button
            onClick={onOpenReport}
            className="text-[11px] font-medium text-neutral-300 bg-neutral-900 border border-neutral-800 hover:border-red-500/50 px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <Award className="w-3.5 h-3.5 text-red-500" />
            <span>Ficha</span>
          </button>
        </div>
      </div>

      {/* Year-End / Prior-Year Athlete Backup Reminder */}
      {onOpenExcelExport && currentUser.role !== 'staff' && (() => {
        const now = new Date();
        const curYear = String(now.getFullYear());
        const isYearEndWindow = now.getMonth() === 11 || now.getMonth() === 0;
        const hasPriorYearData =
          sortedBodyComps.some(b => b.recordedAt && b.recordedAt.slice(0, 4) < curYear) ||
          sortedEvals.some(e => e.evaluationDate && e.evaluationDate.slice(0, 4) < curYear);
        if (!isYearEndWindow && !hasPriorYearData) return null;
        return (
          <div className="p-3 rounded-2xl bg-emerald-950/40 border border-emerald-700/50 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-[11px] text-emerald-100 leading-snug">
                <strong>Respalda tu año:</strong> Descarga tu historial completo de pesajes y 1RM en Excel antes del cierre anual.
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenExcelExport}
              className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0 active:scale-95"
            >
              Descargar
            </button>
          </div>
        );
      })()}

      {/* Paused Access Alert Banner */}
      {isSuspended && (
        <div className="p-3.5 rounded-2xl bg-red-950/90 border border-red-800 flex items-center justify-between text-xs text-red-200 shadow-xl shadow-red-950/50">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
            <div>
              <strong className="block text-white font-bold">ACCESO PAUSADO POR EL STAFF</strong>
              <span className="text-[11px] text-red-300/90">Tu membresía se encuentra pausada. Contacta a Coach Jorge para reactivar tu acceso y reservas.</span>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('membership')}
            className="px-2.5 py-1 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs whitespace-nowrap active:scale-95 transition-all"
          >
            Ver Detalle
          </button>
        </div>
      )}

      {/* PERMANENT PAYMENT DUE DATE WIDGET (Solo para atletas; Staff/Coaches cuentan con Acceso Permanente Ilimitado sin fecha de corte) */}
      {currentUser.role === 'staff' ? (
        <div className="p-3.5 rounded-2xl border bg-gradient-to-r from-neutral-900 via-neutral-900 to-red-950/40 border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <span>Acceso Maestro Staff & Coach</span>
                <span className="text-[10px] bg-red-950 text-red-400 border border-red-800 px-2 py-0.5 rounded-full font-mono font-semibold">
                  Ilimitado
                </span>
              </div>
              <div className="text-[10px] text-neutral-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                <span className="text-emerald-400 font-medium">✓ Sin fecha de corte ni cobros</span>
                <span>·</span>
                <span className="text-neutral-300">Cuenta Permanente Kinetix</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('staff')}
            className="text-[10px] font-bold text-red-400 hover:text-red-300 bg-red-950/80 border border-red-800/80 px-2.5 py-1.5 rounded-xl transition-colors shrink-0 shadow"
          >
            Panel Staff &rarr;
          </button>
        </div>
      ) : (
        <div className={`p-3.5 rounded-2xl border transition-all ${
          isSuspended
            ? 'bg-red-950/60 border-red-800/80'
            : isExpiringSoon
            ? 'bg-amber-950/60 border-amber-800/70'
            : 'bg-neutral-900/90 border-neutral-800 hover:border-blue-500/40'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isSuspended
                  ? 'bg-red-500/20 text-red-400'
                  : isExpiringSoon
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-blue-500/20 text-blue-400'
              }`}>
                <CreditCard className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <span>Tu Próxima Fecha de Pago:</span>
                  <span className={`font-mono ${
                    isSuspended ? 'text-red-400' : isExpiringSoon ? 'text-amber-400' : 'text-blue-400 font-extrabold'
                  }`}>
                    {currentUser.membership.expiryDate}
                  </span>
                </div>
                <div className="text-[10px] text-neutral-400 flex items-center gap-1.5 flex-wrap mt-0.5">
                  <span>Plan: <strong className="text-neutral-200">{currentUser.membership.planName}</strong></span>
                  <span>·</span>
                  {(() => {
                    const pg = getPaymentGroup(currentUser.membership.billingDayOfMonth);
                    return (
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${pg.badgeBg} ${pg.badgeBorder} ${pg.badgeText}`}>
                        <span>{pg.dotEmoji}</span>
                        <span>{pg.label}</span>
                      </span>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  {currentUser.membership.hasNutritionPlan && (
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded font-medium">
                      🥗 Plan Nutricional
                    </span>
                  )}
                  {currentUser.membership.personalCoach && (
                    <span className="text-[9px] bg-red-500/20 text-red-400 border border-red-500/30 px-1.5 py-0.2 rounded font-medium">
                      🏋️ {currentUser.membership.personalCoach}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className={`text-xs font-mono font-bold ${
                isSuspended 
                  ? 'text-red-400' 
                  : isExpiringSoon 
                  ? 'text-amber-400' 
                  : 'text-emerald-400'
              }`}>
                {isSuspended
                  ? 'SUSPENDIDA'
                  : currentUser.membership.daysUntilExpiry > 0
                  ? `${currentUser.membership.daysUntilExpiry} días restantes`
                  : 'En período de gracia'}
              </div>
              <button
                onClick={() => onNavigateTab('membership')}
                className="text-[10px] text-blue-400 hover:text-blue-300 font-medium block"
              >
                Ver estado &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Banner when user has no body composition records yet */}
      {!latestBodyComp && (
        <div className="p-4 rounded-2xl bg-blue-950/40 border border-blue-500/30 flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/40 flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <strong className="text-xs text-white block">Inicia tu primer registro</strong>
              <span className="text-[11px] text-neutral-400 block">Registra tu peso y grasa visceral (Báscula Renpho) para activar tus métricas</span>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('body')}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shrink-0 shadow-md transition-all active:scale-95"
          >
            Registrar
          </button>
        </div>
      )}

      {/* Passive Consistency Reminder (0 Supabase write cost) */}
      {daysSinceWeighIn !== null && (
        <div
          onClick={() => onNavigateTab('body')}
          className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 cursor-pointer transition-all active:scale-[0.99] ${
            daysSinceWeighIn >= 25
              ? 'bg-amber-950/35 border-amber-500/35 hover:border-amber-400/60'
              : 'bg-neutral-900/70 border-neutral-800 hover:border-blue-500/40'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
              daysSinceWeighIn >= 25
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-400'
                : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
            }`}>
              <Clock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-white block truncate">
                {daysSinceWeighIn === 0
                  ? '¡Pesaje registrado hoy!'
                  : daysSinceWeighIn >= 25
                  ? `Último pesaje hace ${daysSinceWeighIn} días — ¡toca revisarte esta semana!`
                  : `Constancia al día · Último pesaje hace ${daysSinceWeighIn} ${daysSinceWeighIn === 1 ? 'día' : 'días'}`}
              </span>
              <span className="text-[10px] text-neutral-400 block truncate">
                {daysSinceWeighIn >= 25
                  ? 'Mantén tu control mensual Renpho sin perder el ritmo'
                  : 'Registro mensual de bioimpedancia activo'}
              </span>
            </div>
          </div>
          <span className={`text-[10px] font-bold shrink-0 ${daysSinceWeighIn >= 25 ? 'text-amber-300' : 'text-blue-400'}`}>
            {daysSinceWeighIn >= 25 ? 'Pesarme →' : 'Historial →'}
          </span>
        </div>
      )}

      {/* Dynamic Quick Stats: Progreso % del Último Mes (Peso & Carga Levantada) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
            <Zap className="w-3 h-3 text-amber-400" />
            <span>Quick Stats · Progreso Último Mes</span>
          </span>
          <span className="text-[10px] text-neutral-500 font-mono">Variación %</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {/* Quick Stat 1: Progreso de Peso */}
          <button
            type="button"
            onClick={() => onNavigateTab('body')}
            className="text-left p-3.5 rounded-2xl bg-gradient-to-br from-blue-950/60 via-neutral-900/95 to-cyan-950/35 border border-blue-500/25 hover:border-blue-400/50 transition-all shadow-md active:scale-[0.98] space-y-2 relative overflow-hidden"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-blue-200 flex items-center gap-1">
                <Scale className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>Peso (30d)</span>
              </span>
              {weightQuickStat.hasComparison ? (
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold flex items-center gap-0.5 ${
                  weightQuickStat.pct < 0
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : weightQuickStat.pct > 0
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-neutral-800 text-neutral-300 border border-neutral-700'
                }`}>
                  {weightQuickStat.pct < 0 ? (
                    <TrendingDown className="w-2.5 h-2.5" />
                  ) : weightQuickStat.pct > 0 ? (
                    <TrendingUp className="w-2.5 h-2.5" />
                  ) : null}
                  <span>{weightQuickStat.pct > 0 ? `+${weightQuickStat.pct}%` : `${weightQuickStat.pct}%`}</span>
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono bg-blue-500/15 text-blue-300 border border-blue-500/25">
                  {weightQuickStat.hasData ? 'Base' : 'Nuevo'}
                </span>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-white font-mono tabular-nums">
                {weightQuickStat.hasData ? `${weightQuickStat.currentKg} kg` : '--'}
              </span>
              {weightQuickStat.hasComparison && (
                <span className="text-[10px] font-mono text-neutral-300">
                  {weightQuickStat.diffKg > 0 ? `+${weightQuickStat.diffKg}` : weightQuickStat.diffKg} kg
                </span>
              )}
            </div>

            {/* Subtle visual bar */}
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-neutral-950/80 overflow-hidden border border-neutral-800/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500"
                  style={{
                    width: weightQuickStat.hasComparison
                      ? `${Math.min(100, Math.max(18, 50 + Math.abs(weightQuickStat.pct) * 6))}%`
                      : weightQuickStat.hasData
                      ? '45%'
                      : '12%',
                  }}
                />
              </div>
              <span className="text-[9px] text-neutral-400 block truncate">
                {weightQuickStat.hasComparison
                  ? `vs ${weightQuickStat.prevDate}`
                  : weightQuickStat.hasData
                  ? '1 pesaje registrado'
                  : 'Registra tu peso'}
              </span>
            </div>
          </button>

          {/* Quick Stat 2: Progreso de Carga Levantada (1RM) */}
          <button
            type="button"
            onClick={() => onNavigateTab('tests')}
            className="text-left p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/55 via-neutral-900/95 to-amber-950/30 border border-emerald-500/25 hover:border-emerald-400/50 transition-all shadow-md active:scale-[0.98] space-y-2 relative overflow-hidden"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-emerald-200 flex items-center gap-1">
                <Dumbbell className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Carga 1RM</span>
              </span>
              {loadQuickStat.hasComparison ? (
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold flex items-center gap-0.5 ${
                  loadQuickStat.pct >= 0
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-red-500/20 text-red-300 border border-red-500/30'
                }`}>
                  {loadQuickStat.pct >= 0 ? (
                    <TrendingUp className="w-2.5 h-2.5" />
                  ) : (
                    <TrendingDown className="w-2.5 h-2.5" />
                  )}
                  <span>{loadQuickStat.pct > 0 ? `+${loadQuickStat.pct}%` : `${loadQuickStat.pct}%`}</span>
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                  {loadQuickStat.hasData ? 'Base' : 'Pend.'}
                </span>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-1">
              <span className="text-xl font-extrabold text-white font-mono tabular-nums">
                {loadQuickStat.hasData ? `${loadQuickStat.currentLoad} kg` : '--'}
              </span>
              {loadQuickStat.hasComparison && (
                <span className="text-[10px] font-mono text-emerald-300">
                  {loadQuickStat.diffKg > 0 ? `+${loadQuickStat.diffKg}` : loadQuickStat.diffKg} kg
                </span>
              )}
            </div>

            {/* Subtle visual bar */}
            <div className="space-y-1">
              <div className="h-1.5 w-full rounded-full bg-neutral-950/80 overflow-hidden border border-neutral-800/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-500"
                  style={{
                    width: loadQuickStat.hasComparison
                      ? `${Math.min(100, Math.max(22, 55 + Math.abs(loadQuickStat.pct) * 3))}%`
                      : loadQuickStat.hasData
                      ? '50%'
                      : '12%',
                  }}
                />
              </div>
              <span className="text-[9px] text-neutral-400 block truncate">
                {loadQuickStat.hasComparison
                  ? `vs ${loadQuickStat.prevDate}`
                  : loadQuickStat.hasData
                  ? 'Total 1RM acumulado'
                  : 'Pendiente de evaluar'}
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Monthly Highlight Stat Cards (2x2 Grid) */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Weight & BMI Card */}
        {/* Weight & BMI Card */}
        <div 
          onClick={() => onNavigateTab('body')}
          className="p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800 hover:border-blue-500/50 transition-all cursor-pointer space-y-1 relative group shadow-sm"
        >
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span className="flex items-center gap-1.5 font-medium">
              <Scale className="w-3.5 h-3.5 text-blue-400" />
              Peso Corporal
            </span>
            <span className="text-[10px] text-blue-400 group-hover:text-blue-300 transition-colors font-semibold">
              Editar &rarr;
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-white tracking-tight tabular-nums font-mono">
              {latestBodyComp ? latestBodyComp.weightKg : '--'}
            </span>
            {latestBodyComp && <span className="text-xs text-neutral-400 font-mono">kg</span>}
          </div>
          <div className="text-[11px] text-neutral-400 flex items-center gap-1.5 pt-1">
            {latestBodyComp ? (
              <>
                <span>IMC {latestBodyComp.bmi}</span>
                <span>·</span>
                <span className="text-blue-400 font-medium">{latestBodyComp.bmiCategory}</span>
              </>
            ) : (
              <span className="text-neutral-500">Toca para registrar</span>
            )}
          </div>
        </div>

        {/* Muscle Mass Card */}
        <div 
          onClick={() => onNavigateTab('body')}
          className="p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800 hover:border-emerald-500/50 transition-all cursor-pointer space-y-1 group shadow-sm"
        >
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span className="flex items-center gap-1.5 font-medium">
              <Dumbbell className="w-3.5 h-3.5 text-emerald-400" />
              Masa Muscular
            </span>
            <span className="text-[10px] text-emerald-400 group-hover:text-emerald-300 transition-colors font-semibold">
              Renpho &rarr;
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-white tracking-tight tabular-nums font-mono">
              {latestBodyComp ? (latestBodyComp.muscleMassKg ? `${latestBodyComp.muscleMassKg}kg` : `${((latestBodyComp.weightKg * latestBodyComp.muscleMassPercent) / 100).toFixed(1)}kg`) : '--'}
            </span>
            {latestBodyComp && (
              <span className="text-xs text-emerald-400 font-mono font-bold">
                {latestBodyComp.muscleMassPercent}%
              </span>
            )}
          </div>
          <div className="text-[11px] text-neutral-400 pt-1 flex items-center justify-between">
            <span>Visceral: {latestBodyComp ? `Nivel ${latestBodyComp.visceralFatLevel}` : '--'}</span>
            <span className="text-[10px] text-neutral-500 font-mono">Báscula</span>
          </div>
        </div>

        {/* Body Fat Card */}
        <div 
          onClick={() => onNavigateTab('body')}
          className="p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800 hover:border-neutral-700 transition-all cursor-pointer space-y-1 group"
        >
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-purple-400" />
              Grasa Corporal
            </span>
            <span className="text-[10px] text-neutral-500 group-hover:text-purple-400 transition-colors">
              Báscula &rarr;
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-white tracking-tight tabular-nums font-mono">
              {latestBodyComp ? `${latestBodyComp.bodyFatPercent}%` : '--'}
            </span>
          </div>
          <div className="text-[11px] text-neutral-400 pt-1">
            <span>{latestBodyComp ? 'Medición oficial Renpho' : 'Sin registro de bioimpedancia'}</span>
          </div>
        </div>

        {/* Cooper / Course Navette Aerobic Capacity Card */}
        {(() => {
          const isCooper2 = !!(latestAerobicEval?.cooperTest && (
            latestAerobicEval.cooperTest.variant === 'laps' ||
            (typeof latestAerobicEval.cooperTest.lapsCount === 'number' && latestAerobicEval.cooperTest.lapsCount > 0) ||
            latestAerobicEval.cooperTest.level?.toLowerCase().includes('cooper 2') ||
            latestAerobicEval.cooperTest.notes?.toLowerCase().includes('cooper 2') ||
            latestAerobicEval.cooperTest.notes?.toLowerCase().includes('vueltas')
          ));

          const isNavette = !isCooper2 && !!(latestAerobicEval?.cooperTest && (
            latestAerobicEval.cooperTest.variant === 'navette' ||
            (latestAerobicEval.cooperTest.levelNumber > 0 && (!latestAerobicEval.cooperTest.distanceMeters || latestAerobicEval.cooperTest.notes?.toLowerCase().includes('navette')))
          ));

          const isNA = latestAerobicEval?.cooperTest.status === 'na';
          const isNP = latestAerobicEval?.cooperTest.status === 'np';
          const coachLabel = latestAerobicEval?.coachName ? `Evaluación ${latestAerobicEval.coachName}` : 'Evaluación Staff Kinetix';

          return (
            <div 
              onClick={() => onNavigateTab('tests')}
              className="p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800 hover:border-blue-500/40 transition-all cursor-pointer space-y-1 group"
            >
              <div className="flex items-center justify-between text-neutral-400 text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <Heart className="w-3.5 h-3.5 text-red-500" />
                  {isCooper2 ? 'Cooper por Vueltas' : isNavette ? 'Course Navette' : 'Test de Cooper'}
                </span>
                <span className="text-[10px] text-amber-400 font-bold uppercase">
                  {isNA ? 'No Aplica (NA)' : isNP ? 'No Presentada (NP)' : isCooper2 ? `${latestAerobicEval?.cooperTest.lapsCount || 0} Vueltas` : isNavette ? `Nivel ${latestAerobicEval?.cooperTest.levelNumber || 1} / 20` : (latestAerobicEval?.cooperTest.level ? `Nivel ${latestAerobicEval?.cooperTest.levelNumber || 1} / 20` : 'Sin evaluar')}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-extrabold text-white tracking-tight tabular-nums font-brand">
                  {isNA ? 'NA' : isNP ? 'NP' : isCooper2 ? `${latestAerobicEval?.cooperTest.lapsCount || 0} VUELTAS` : (latestAerobicEval?.cooperTest ? `NIVEL ${latestAerobicEval?.cooperTest.levelNumber || 1}` : '--')}
                </span>
                {isCooper2 && latestAerobicEval?.cooperTest.distanceMeters ? (
                  <span className="text-xs font-mono text-emerald-400 font-bold">
                    (~{latestAerobicEval.cooperTest.distanceMeters}m)
                  </span>
                ) : !isCooper2 && latestAerobicEval?.cooperTest.distanceMeters ? (
                  <span className="text-xs font-mono text-blue-400 font-bold">
                    ({latestAerobicEval.cooperTest.distanceMeters}m)
                  </span>
                ) : null}
              </div>
              <div className="text-[11px] text-neutral-400 pt-1 flex items-center justify-between gap-1">
                <span className="text-blue-400 font-medium truncate">
                  {latestAerobicEval
                    ? `${latestAerobicEval.evaluationDate} (${formatRelativeEvalTime(latestAerobicEval.evaluationDate)})`
                    : 'Pendiente de evaluar'}
                </span>
                <span className="text-[10px] text-neutral-500 group-hover:text-blue-400 transition-colors shrink-0">Detalle &rarr;</span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Test de Resistencia (Por Tiempo) Highlight Card */}
      {latestAerobicEval?.enduranceTest && (
        <div 
          onClick={() => onNavigateTab('tests')}
          className="p-3.5 rounded-2xl bg-neutral-900/80 border border-neutral-800 hover:border-emerald-500/40 transition-all cursor-pointer space-y-1.5 group shadow-sm"
        >
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span className="flex items-center gap-1.5 font-bold text-white">
              <Flame className="w-3.5 h-3.5 text-red-500" />
              <span>Test de Resistencia Funcional (Por Tiempo)</span>
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold group-hover:text-emerald-300">
              Ver Progreso &rarr;
            </span>
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <div>
              <span className="text-[10px] text-neutral-400 block">
                Último registro ({latestAerobicEval.evaluationDate} · <strong className="text-amber-300">{formatRelativeEvalTime(latestAerobicEval.evaluationDate)}</strong>):
              </span>
              <strong className="text-white text-xs">{latestAerobicEval.enduranceTest.name}</strong>
            </div>

            <div className="text-right">
              <span className="text-[10px] text-neutral-400 uppercase block">Tiempo Logrado</span>
              <div className="text-xl font-extrabold text-emerald-400 font-mono tracking-tight">
                {latestAerobicEval.enduranceTest.result}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Progress Achievement Banner (Only show real achievements if evaluations exist) */}
      {latestEval ? (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-950/50 via-neutral-900 to-red-950/40 border border-blue-500/30 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <span>Evaluación Técnica Oficial</span>
                <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.2 rounded font-mono font-bold">KINETIX</span>
              </div>
              <div className="text-[11px] text-blue-400 font-medium">
                {(() => {
                  const isStrengthOnlyLatest = Boolean(latestEval?.cooperTest?.sessionOmitted || latestEval?.cooperTest?.statusReason === 'Jornada Solo Fuerza 1RM');
                  if (isStrengthOnlyLatest) {
                    return `Última visita: Solo Fuerza 1RM (${latestEval.evaluationDate})${latestAerobicEval ? ` · Últ. Cooper: ${formatRelativeEvalTime(latestAerobicEval.evaluationDate)}` : ''}`;
                  }
                  const aeroRef = latestAerobicEval || latestEval;
                  const isCooper2 = !!(aeroRef?.cooperTest && (
                    aeroRef.cooperTest.variant === 'laps' ||
                    (typeof aeroRef.cooperTest.lapsCount === 'number' && aeroRef.cooperTest.lapsCount > 0) ||
                    aeroRef.cooperTest.level?.toLowerCase().includes('cooper 2') ||
                    aeroRef.cooperTest.notes?.toLowerCase().includes('cooper 2') ||
                    aeroRef.cooperTest.notes?.toLowerCase().includes('vueltas')
                  ));
                  if (isCooper2) {
                    return `Cooper por Vueltas: ${aeroRef.cooperTest.lapsCount || 0} vueltas (~${aeroRef.cooperTest.distanceMeters || 0}m) · ${aeroRef.evaluationDate}`;
                  }
                  const isNavette = aeroRef?.cooperTest?.variant === 'navette' || aeroRef?.cooperTest?.notes?.toLowerCase().includes('navette');
                  return `${isNavette ? 'Course Navette' : 'Test de Cooper'}: Nivel ${aeroRef.cooperTest?.levelNumber || 1} · ${aeroRef.evaluationDate}`;
                })()}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenShareStory && (
              <button
                onClick={onOpenShareStory}
                className="text-[10px] font-bold text-white bg-blue-600/80 hover:bg-blue-600 px-2 py-1 rounded-lg flex items-center gap-1 transition-colors"
              >
                <Share2 className="w-3 h-3" />
                <span>Historia</span>
              </button>
            )}
            <button
              onClick={() => onNavigateTab('tests')}
              className="text-xs text-neutral-400 hover:text-white p-1"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-2xl bg-neutral-900/60 border border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700/60 flex items-center justify-center text-neutral-400">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-neutral-300">
                Progreso Físico Pendiente
              </div>
              <div className="text-[11px] text-neutral-500">
                Inicia tu primera valoración técnica de pista con el Coach
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('tests')}
            className="text-xs text-neutral-400 hover:text-white p-1"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Recent Physical Tests Summary (From Reference) */}
      <div className="rounded-2xl bg-neutral-900/60 border border-neutral-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider flex items-center gap-2">
            <Dumbbell className="w-3.5 h-3.5 text-cyan-400" />
            Pruebas Recientes de Fuerza Máxima
          </h3>
          <span className="text-[11px] font-mono text-neutral-400">
            {latestStrengthDate ? `${latestStrengthDate} · ${formatRelativeEvalTime(latestStrengthDate)}` : displayMonth}
          </span>
        </div>

        {resolvedStrengthPillars.length === 0 ? (
          <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800 text-center text-xs text-neutral-400">
            {latestEval
              ? 'Tu evaluación más reciente fue enfocada solo en resistencia. Cuando realices pruebas 1RM aparecerán aquí.'
              : 'Aún no se han capturado pruebas de fuerza ni test de Cooper. Tu coach registrará tu primera evaluación en pista.'}
          </div>
        ) : (
          <div className="space-y-2">
            {resolvedStrengthPillars.slice(0, 4).map(({ record: rec, evaluationDate }) => (
              <div 
                key={rec.exerciseId}
                className="flex items-center justify-between py-2 border-b border-neutral-800/60 last:border-0 text-xs"
              >
                <div>
                  <span className="text-neutral-300 font-medium block">{rec.exerciseName}</span>
                  {latestStrengthDate && evaluationDate !== latestStrengthDate && (
                    <span className="text-[9px] text-neutral-500 font-mono">Del {evaluationDate}</span>
                  )}
                </div>
                {rec.status === 'na' || rec.status === 'np' ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">
                    {rec.status === 'na' ? 'NA' : 'NP'}
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono font-bold tabular-nums">
                      {rec.weightKg} {rec.weightUnit}
                    </span>
                    <span className="text-[10px] text-neutral-500 font-mono">
                      (1RM {rec.estimated1RMKg}kg)
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => onNavigateTab('tests')}
          className="w-full text-center text-xs text-neutral-400 hover:text-blue-400 pt-2 transition-colors font-medium flex items-center justify-center gap-1"
        >
          <span>Ver todas las 5 pruebas de fuerza y resistencia</span>
          <ChevronRight className="w-3 h-3" />
        </button>
      </div>

      {/* WOD 1RM % Quick Calculator (kg & lb, 0 Supabase writes) */}
      {validWodExercises.length > 0 && activeWodExercise && (
        <div className="rounded-2xl bg-neutral-900/75 border border-neutral-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
                <Calculator className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-white truncate">Calculadora Rápida de % de 1RM (Entreno)</h3>
                <span className="text-[10px] text-neutral-400 block truncate">
                  Referencia práctica · Confirma el peso de tu sesión con tu Coach
                </span>
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold text-cyan-300 bg-cyan-950/70 border border-cyan-500/30 px-2 py-0.5 rounded-lg shrink-0">
              100%: {activeWodExercise.oneRmKg} kg
            </span>
          </div>

          {/* Exercise Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {validWodExercises.map((ex) => {
              const isSelected = ex.exerciseId === activeWodExercise.exerciseId;
              return (
                <button
                  key={ex.exerciseId}
                  type="button"
                  onClick={() => setSelectedWodExerciseId(ex.exerciseId)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold transition-all border ${
                    isSelected
                      ? 'bg-cyan-600/25 border-cyan-400/60 text-cyan-200 shadow-sm'
                      : 'bg-neutral-950/70 border-neutral-800 text-neutral-400 hover:text-white hover:border-neutral-700'
                  }`}
                >
                  {ex.exerciseName}
                </button>
              );
            })}
          </div>

          {/* 60% - 90% Grid with kg & lb */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[60, 70, 75, 80, 85, 90].map((pct) => {
              const kgVal = Math.round((activeWodExercise.oneRmKg * pct) / 100);
              const lbVal = Math.round(kgVal * 2.20462);
              return (
                <div
                  key={pct}
                  className="p-2 rounded-xl bg-neutral-950/85 border border-neutral-800/90 text-center space-y-0.5"
                >
                  <span className="text-[10px] font-mono font-bold text-cyan-400 block">{pct}%</span>
                  <span className="text-sm font-extrabold font-mono text-white tabular-nums block">
                    {kgVal} kg
                  </span>
                  <span className="text-[10px] font-mono text-neutral-400 block">
                    {lbVal} lb
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Total Transformation Summary (Inicio vs Hoy) */}
      {totalTransformation.hasAny && (
        <div className="rounded-2xl bg-gradient-to-br from-neutral-900/95 via-neutral-900 to-blue-950/35 border border-blue-500/25 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Tu Transformación Total (Inicio vs. Hoy)</span>
            </span>
            {totalTransformation.sinceDate && (
              <span className="text-[10px] font-mono text-neutral-400 shrink-0">
                Desde {totalTransformation.sinceDate}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 rounded-xl bg-neutral-950/75 border border-neutral-800 text-center">
              <span className="text-[10px] text-neutral-400 block">Grasa Corp.</span>
              <span className={`text-sm font-extrabold font-mono block mt-0.5 ${
                totalTransformation.bodyFatDelta === null
                  ? 'text-neutral-500'
                  : totalTransformation.bodyFatDelta <= 0
                  ? 'text-emerald-400'
                  : 'text-amber-300'
              }`}>
                {totalTransformation.bodyFatDelta === null
                  ? '--'
                  : `${totalTransformation.bodyFatDelta > 0 ? '+' : ''}${totalTransformation.bodyFatDelta}%`}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-neutral-950/75 border border-neutral-800 text-center">
              <span className="text-[10px] text-neutral-400 block">Músculo</span>
              <span className={`text-sm font-extrabold font-mono block mt-0.5 ${
                totalTransformation.muscleKgDelta === null
                  ? 'text-neutral-500'
                  : totalTransformation.muscleKgDelta >= 0
                  ? 'text-emerald-400'
                  : 'text-amber-300'
              }`}>
                {totalTransformation.muscleKgDelta === null
                  ? '--'
                  : `${totalTransformation.muscleKgDelta > 0 ? '+' : ''}${totalTransformation.muscleKgDelta} kg`}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-neutral-950/75 border border-neutral-800 text-center">
              <span className="text-[10px] text-neutral-400 block">Fuerza 1RM</span>
              <span className={`text-sm font-extrabold font-mono block mt-0.5 ${
                totalTransformation.strengthDeltaKg === null
                  ? 'text-neutral-500'
                  : totalTransformation.strengthDeltaKg >= 0
                  ? 'text-cyan-400'
                  : 'text-amber-300'
              }`}>
                {totalTransformation.strengthDeltaKg === null
                  ? '--'
                  : `${totalTransformation.strengthDeltaKg > 0 ? '+' : ''}${totalTransformation.strengthDeltaKg} kg`}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Personal Tracking Semaphore (Recency only — Coach defines evaluations & levels) */}
      <div className="rounded-2xl bg-neutral-900/60 border border-neutral-800 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span>Semáforo de Seguimiento Kinetix</span>
          </span>
          <span className="text-[9px] text-neutral-500 font-mono">Vigencia de mediciones</span>
        </div>

        <div className="space-y-2">
          {trackingSemaphore.map((item) => {
            const barColor =
              item.state === 'fresh'
                ? 'bg-emerald-500'
                : item.state === 'due'
                ? 'bg-amber-400'
                : item.state === 'overdue'
                ? 'bg-red-500'
                : 'bg-neutral-700';
            const textColor =
              item.state === 'fresh'
                ? 'text-emerald-400'
                : item.state === 'due'
                ? 'text-amber-300'
                : item.state === 'overdue'
                ? 'text-red-400'
                : 'text-neutral-400';

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigateTab(item.tab)}
                className="w-full text-left space-y-1 group"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-300 font-medium group-hover:text-white transition-colors">
                    {item.label}
                  </span>
                  <span className={`font-mono font-semibold ${textColor}`}>
                    {item.state === 'fresh' ? 'Al día' : item.state === 'due' ? 'Próximo chequeo' : item.state === 'overdue' ? 'Requiere actualización' : 'Sin registro'} · {item.note}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-neutral-950 border border-neutral-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-[10px] text-neutral-500 pt-0.5">
          Control visual de fechas únicamente: tu Coach determina tus marcas, niveles y fechas oficiales de valoración.
        </p>
      </div>

      {/* Quick Action Button to Register Monthly Data */}
      <div className="pt-2">
        <button
          onClick={() => onNavigateTab('body')}
          className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-500/20 active:scale-98"
        >
          <Scale className="w-4 h-4 text-white" />
          <span>Registrar Medición Antropométrica Mensual</span>
        </button>
      </div>
    </div>
  );
};
