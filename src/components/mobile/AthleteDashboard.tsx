import React from 'react';
import { UserProfile, BodyCompositionRecord, PhysicalEvaluationRecord } from '../../types';
import { getPaymentGroup } from '../../utils/paymentColorCodes';
import { BodyScanSilhouette } from '../common/BodyScanSilhouette';
import { PRConfettiBurst } from '../common/PRConfettiBurst';
import {
  TrendingUp,
  Activity,
  Dumbbell,
  Heart,
  ChevronRight,
  Award,
  ShieldCheck,
  Scale,
  Instagram,
  CreditCard,
  Flame,
  ShieldAlert,
  TrendingDown,
  FileSpreadsheet,
  Calculator,
  Timer,
  X,
} from 'lucide-react';

// Interruptor simple: cambiar a false si algún día desean desactivar el confeti de récords
const ENABLE_PR_CONFETTI = true;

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
        return { label, days: null as number | null, state: 'pending' as const, note: 'Pendiente', pct: 18, tab };
      }
      if (d <= 35) {
        return { label, days: d, state: 'fresh' as const, note: d === 0 ? 'Hoy' : `Hace ${d}d`, pct: 100, tab };
      }
      if (d <= 60) {
        return { label, days: d, state: 'due' as const, note: `Hace ${d}d`, pct: 62, tab };
      }
      return { label, days: d, state: 'overdue' as const, note: `Hace ${d}d`, pct: 34, tab };
    };
    return [
      buildStatus('Composición', latestBodyDate, 'body'),
      buildStatus('Fuerza 1RM', latestStrengthDate, 'tests'),
      buildStatus('Cardio', latestAerobicEval?.evaluationDate || null, 'tests'),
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

    let strengthDeltaKg: number | null = null;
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
    };
  }, [sortedBodyComps, sortedEvals, resolvedStrengthPillars]);

  // 4. Interactive Training 1RM % Calculator (100% client-side)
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
  const [showAllStrength, setShowAllStrength] = React.useState<boolean>(false);
  const activeWodExercise = React.useMemo(() => {
    if (validWodExercises.length === 0) return null;
    return validWodExercises.find(e => e.exerciseId === selectedWodExerciseId) || validWodExercises[0];
  }, [validWodExercises, selectedWodExerciseId]);

  const maxStrengthInList = React.useMemo(() => {
    const vals = resolvedStrengthPillars
      .filter(p => p.record.status !== 'na' && p.record.status !== 'np')
      .map(p => getEffectiveStrength1RMKg(p.record));
    return Math.max(...vals, 1);
  }, [resolvedStrengthPillars]);

  // 5. Celebración única de Nuevo PR (0 Supabase, protegida con try/catch)
  const [showPrConfetti, setShowPrConfetti] = React.useState(false);
  const [prBannerText, setPrBannerText] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!ENABLE_PR_CONFETTI || currentUser.role === 'staff') return;
    if (!loadQuickStat.hasComparison || loadQuickStat.diffKg <= 0) return;

    const sig = `pr_${latestStrengthDate || 'na'}_${loadQuickStat.currentLoad}`;
    const storageKey = `kinetix_pr_seen_${currentUser.id}`;
    try {
      const seen = window.localStorage.getItem(storageKey);
      if (seen === sig) return;
      window.localStorage.setItem(storageKey, sig);
      setShowPrConfetti(true);
      setPrBannerText(`¡Nuevo Récord Personal! +${loadQuickStat.diffKg} kg en fuerza total 1RM`);
    } catch {
      // Silencioso en modo incógnito / almacenamiento bloqueado
    }
  }, [currentUser.id, currentUser.role, loadQuickStat.hasComparison, loadQuickStat.diffKg, loadQuickStat.currentLoad, latestStrengthDate]);

  return (
    <div className="space-y-4 pb-24 px-4 pt-2 max-w-5xl mx-auto">
      <PRConfettiBurst active={showPrConfetti} onComplete={() => setShowPrConfetti(false)} />

      {prBannerText && (
        <div className="p-3 rounded-2xl bg-gradient-to-r from-blue-950/90 via-neutral-900 to-red-950/80 border border-blue-500/40 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs font-bold text-white leading-snug">{prBannerText}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenShareStory && (
              <button
                type="button"
                onClick={() => { setPrBannerText(null); setShowPrConfetti(false); onOpenShareStory(); }}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-red-600 text-white text-xs font-semibold active:scale-95"
              >
                Compartir PR
              </button>
            )}
            <button
              type="button"
              onClick={() => { setPrBannerText(null); setShowPrConfetti(false); }}
              className="w-7 h-7 rounded-lg bg-neutral-900/80 text-neutral-400 hover:text-white flex items-center justify-center"
              aria-label="Cerrar aviso de récord"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
      {/* Cabecera limpia con botones táctiles cómodos */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-medium text-blue-400 truncate">{displayMonth}</div>
          <h2 className="text-xl sm:text-2xl font-bold text-white font-brand truncate">{currentUser.name}</h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenShareStory && (
            <button
              type="button"
              onClick={onOpenShareStory}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-red-600 hover:opacity-90 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-opacity active:scale-95"
              title="Compartir historia"
            >
              <Instagram className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Historia</span>
            </button>
          )}
          {onOpenExcelExport && (
            <button
              type="button"
              onClick={onOpenExcelExport}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-950/80 border border-emerald-700/60 hover:border-emerald-500 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors active:scale-95"
              title="Descargar Excel"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">Excel</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenReport}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-red-500/50 text-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors active:scale-95"
            title="Ver ficha completa"
          >
            <Award className="w-4 h-4 text-red-500 shrink-0" />
            <span>Ficha</span>
          </button>
        </div>
      </div>

      {/* Respaldo anual compacto (solo si hay año previo o fin de año) */}
      {onOpenExcelExport && currentUser.role !== 'staff' && (() => {
        const now = new Date();
        const curYear = String(now.getFullYear());
        const isYearEndWindow = now.getMonth() === 11 || now.getMonth() === 0;
        const hasPriorYearData =
          sortedBodyComps.some(b => b.recordedAt && b.recordedAt.slice(0, 4) < curYear) ||
          sortedEvals.some(e => e.evaluationDate && e.evaluationDate.slice(0, 4) < curYear);
        if (!isYearEndWindow && !hasPriorYearData) return null;
        return (
          <div className="p-3 rounded-2xl bg-emerald-950/35 border border-emerald-700/50 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs text-emerald-100 truncate">Respaldo anual Excel disponible</span>
            </div>
            <button
              type="button"
              onClick={onOpenExcelExport}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 active:scale-95"
            >
              Descargar
            </button>
          </div>
        );
      })()}

      {/* Alerta de acceso pausado */}
      {isSuspended && (
        <div className="p-3.5 rounded-2xl bg-red-950/90 border border-red-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
            <div className="min-w-0">
              <strong className="block text-sm text-white">Acceso pausado</strong>
              <span className="text-xs text-red-200 block truncate">Contacta a Staff para reactivar</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('membership')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs shrink-0"
          >
            Ver
          </button>
        </div>
      )}

      {/* Membresía / Acceso en 1 fila clara */}
      {currentUser.role === 'staff' ? (
        <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">Acceso Staff & Coach</div>
              <div className="text-xs text-emerald-400 truncate">Cuenta permanente · Sin cobros</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('staff')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-red-950/80 border border-red-800/80 text-red-300 hover:text-white text-xs font-semibold shrink-0 whitespace-nowrap"
          >
            Panel Staff →
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onNavigateTab('membership')}
          className={`w-full text-left p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
            isSuspended
              ? 'bg-red-950/60 border-red-800/80'
              : isExpiringSoon
              ? 'bg-amber-950/60 border-amber-800/70'
              : 'bg-neutral-900/90 border-neutral-800 hover:border-blue-500/40'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isSuspended
                  ? 'bg-red-500/20 text-red-400'
                  : isExpiringSoon
                  ? 'bg-amber-500/20 text-amber-400'
                  : 'bg-blue-500/20 text-blue-400'
              }`}
            >
              <CreditCard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">
                Corte: <span className="font-mono text-blue-400">{currentUser.membership.expiryDate}</span>
              </div>
              <div className="text-xs text-neutral-400 truncate">
                {currentUser.membership.planName} · {getPaymentGroup(currentUser.membership.billingDayOfMonth).dotEmoji}{' '}
                {getPaymentGroup(currentUser.membership.billingDayOfMonth).label}
                {currentUser.membership.hasNutritionPlan ? ' · 🥗 Nutrición' : ''}
                {currentUser.membership.personalCoach ? ` · ${currentUser.membership.personalCoach}` : ''}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              className={`text-xs font-mono font-bold whitespace-nowrap ${
                isSuspended ? 'text-red-400' : isExpiringSoon ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {isSuspended
                ? 'Pausada'
                : currentUser.membership.daysUntilExpiry > 0
                ? `${currentUser.membership.daysUntilExpiry} días`
                : 'Gracia'}
            </div>
            <span className="text-xs text-blue-400 inline-flex items-center gap-0.5">
              <span>Estado</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </button>
      )}

      {/* 1. RADIOGRAFÍA CORPORAL VISUAL (Peso + Δ30d + Músculo + Grasa + Visceral + IMC + Constancia) */}
      <BodyScanSilhouette
        gender={currentUser.gender}
        heightCm={currentUser.heightCm}
        latestRecord={latestBodyComp}
        weightDiffKg={weightQuickStat.diffKg}
        weightPct={weightQuickStat.pct}
        hasWeightComparison={weightQuickStat.hasComparison}
        daysSinceWeighIn={daysSinceWeighIn}
        onAction={() => onNavigateTab('body')}
        actionLabel={latestBodyComp ? 'Pesar / Ver' : 'Registrar'}
      />

      {/* 2. CALCULADORA RÁPIDA DE % 1RM (ENTRENO) — Siempre visible y directo al llegar a clase */}
      {validWodExercises.length > 0 && activeWodExercise ? (
        <div className="rounded-3xl bg-neutral-900/90 border border-neutral-800 p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
                <Calculator className="w-4 h-4 text-cyan-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white leading-tight">% de 1RM para Entreno</h3>
                <span className="text-xs text-neutral-400 block">Confirma el peso con tu Coach</span>
              </div>
            </div>
            <span className="text-sm font-mono font-extrabold text-cyan-300 tabular-nums shrink-0">
              100%: {activeWodExercise.oneRmKg} kg
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {validWodExercises.map((ex) => {
              const isSelected = ex.exerciseId === activeWodExercise.exerciseId;
              return (
                <button
                  key={ex.exerciseId}
                  type="button"
                  onClick={() => setSelectedWodExerciseId(ex.exerciseId)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors border ${
                    isSelected
                      ? 'bg-cyan-600/25 border-cyan-400/60 text-cyan-200'
                      : 'bg-neutral-950/70 border-neutral-800 text-neutral-400 hover:text-white'
                  }`}
                >
                  {ex.exerciseName}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {[60, 70, 75, 80, 85, 90].map((pct) => {
              const kgVal = Math.round((activeWodExercise.oneRmKg * pct) / 100);
              const lbVal = Math.round(kgVal * 2.20462);
              const barColor =
                pct >= 85 ? 'bg-red-500' : pct >= 75 ? 'bg-cyan-400' : 'bg-emerald-400';
              return (
                <div
                  key={pct}
                  className="p-2.5 rounded-2xl bg-neutral-950 border border-neutral-800 text-center space-y-1"
                >
                  <span className="text-xs font-mono font-bold text-cyan-400 block">{pct}%</span>
                  <span className="text-base font-extrabold font-mono text-white tabular-nums block">
                    {kgVal} kg
                  </span>
                  <span className="text-xs font-mono text-neutral-400 tabular-nums block">
                    {lbVal} lb
                  </span>
                  <div className="h-1 w-full rounded-full bg-neutral-900 overflow-hidden pt-0">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onNavigateTab('tests')}
          className="w-full text-left p-4 rounded-2xl bg-neutral-900/80 border border-neutral-800 hover:border-cyan-500/40 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">% de 1RM para Entreno (60%–90%)</div>
              <div className="text-xs text-neutral-400">
                Aquí verás tus cargas en kg y lb al registrar tu primer 1RM con tu Coach
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-cyan-400 shrink-0" />
        </button>
      )}

      {/* 3. RESUMEN VISUAL DE FUERZA & CARDIO (2 tarjetas limpias con barra gráfica) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Carga 1RM Total */}
        <button
          type="button"
          onClick={() => onNavigateTab('tests')}
          className="text-left p-4 rounded-2xl bg-neutral-900/90 border border-neutral-800 hover:border-emerald-500/40 transition-colors space-y-2.5 active:scale-[0.99]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
              <Dumbbell className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Fuerza Total 1RM</span>
            </span>
            {loadQuickStat.hasComparison ? (
              <span
                className={`inline-flex items-center gap-1 text-xs font-mono font-bold tabular-nums ${
                  loadQuickStat.pct >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {loadQuickStat.pct >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                <span>{loadQuickStat.pct > 0 ? `+${loadQuickStat.pct}%` : `${loadQuickStat.pct}%`}</span>
              </span>
            ) : (
              <span className="text-xs font-mono text-neutral-400">
                {loadQuickStat.hasData ? 'Base' : 'Pendiente'}
              </span>
            )}
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold text-white font-mono tabular-nums">
              {loadQuickStat.hasData ? `${loadQuickStat.currentLoad} kg` : '--'}
            </span>
            {loadQuickStat.hasComparison && (
              <span className="text-xs font-mono text-emerald-400 tabular-nums">
                {loadQuickStat.diffKg > 0 ? `+${loadQuickStat.diffKg}` : loadQuickStat.diffKg} kg vs {loadQuickStat.prevDate.slice(5)}
              </span>
            )}
          </div>

          <div className="h-2 w-full rounded-full bg-neutral-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
              style={{
                width: loadQuickStat.hasComparison
                  ? `${Math.min(100, Math.max(25, 55 + Math.abs(loadQuickStat.pct) * 3))}%`
                  : loadQuickStat.hasData
                  ? '55%'
                  : '12%',
              }}
            />
          </div>
        </button>

        {/* Cardio: Cooper / Course Navette / Vueltas */}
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
          const levelNum = latestAerobicEval?.cooperTest?.levelNumber || 0;
          const distMeters = isNavette
            ? latestAerobicEval?.cooperTest.navetteDistanceMeters || latestAerobicEval?.cooperTest.distanceMeters
            : latestAerobicEval?.cooperTest.distanceMeters;

          return (
            <button
              type="button"
              onClick={() => onNavigateTab('tests')}
              className="text-left p-4 rounded-2xl bg-neutral-900/90 border border-neutral-800 hover:border-blue-500/40 transition-colors space-y-2.5 active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
                  <Heart className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{isCooper2 ? 'Cooper Vueltas' : isNavette ? 'Course Navette' : 'Test de Cooper'}</span>
                </span>
                <span className="text-xs font-mono text-neutral-400">
                  {latestAerobicEval ? formatRelativeEvalTime(latestAerobicEval.evaluationDate) : 'Sin evaluar'}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-extrabold text-white font-mono tabular-nums">
                  {isNA
                    ? 'NA'
                    : isNP
                    ? 'NP'
                    : isCooper2
                    ? `${latestAerobicEval?.cooperTest.lapsCount || 0} vueltas`
                    : latestAerobicEval?.cooperTest
                    ? `Nivel ${levelNum || 1}`
                    : '--'}
                </span>
                {distMeters ? (
                  <span className="text-xs font-mono font-bold text-blue-400 tabular-nums">
                    {isCooper2 ? `~${distMeters} m` : `${distMeters} m`}
                  </span>
                ) : null}
              </div>

              {/* Barra visual de nivel 1-20 */}
              <div
                className="grid gap-0.5 h-2 rounded-full overflow-hidden bg-neutral-950 p-0.5"
                style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}
              >
                {Array.from({ length: 20 }, (_, i) => i + 1).map((step) => (
                  <div
                    key={step}
                    className={`h-full rounded-xs ${
                      !isNA && !isNP && levelNum >= step ? 'bg-blue-500' : 'bg-neutral-800'
                    }`}
                  />
                ))}
              </div>
            </button>
          );
        })()}
      </div>

      {/* Resistencia Funcional (compacta y legible) */}
      {latestAerobicEval?.enduranceTest && (
        <button
          type="button"
          onClick={() => onNavigateTab('tests')}
          className="w-full text-left p-4 rounded-2xl bg-neutral-900/90 border border-neutral-800 hover:border-emerald-500/40 flex items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center shrink-0">
              <Timer className="w-4 h-4 text-red-400" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">{latestAerobicEval.enduranceTest.name}</div>
              <div className="text-xs text-neutral-400 truncate">
                {latestAerobicEval.evaluationDate} · {formatRelativeEvalTime(latestAerobicEval.evaluationDate)}
              </div>
            </div>
          </div>
          <div className="text-xl font-extrabold text-emerald-400 font-mono tabular-nums shrink-0">
            {latestAerobicEval.enduranceTest.result}
          </div>
        </button>
      )}

      {/* 4. PRUEBAS RECIENTES 1RM CON BARRAS VISUALES */}
      <div className="rounded-3xl bg-neutral-900/75 border border-neutral-800 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white inline-flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Marcas de Fuerza 1RM</span>
          </h3>
          <span className="text-xs font-mono text-neutral-400">
            {latestStrengthDate ? formatRelativeEvalTime(latestStrengthDate) : displayMonth}
          </span>
        </div>

        {resolvedStrengthPillars.length === 0 ? (
          <div className="p-4 rounded-2xl bg-neutral-950/60 border border-neutral-800 text-center text-xs text-neutral-400">
            Tu Coach registrará aquí tus marcas 1RM.
          </div>
        ) : (
          <div className="space-y-2.5">
            {(showAllStrength ? resolvedStrengthPillars : resolvedStrengthPillars.slice(0, 3)).map(({ record: rec }) => {
              const effective1RM = getEffectiveStrength1RMKg(rec);
              const barPct = rec.status === 'na' || rec.status === 'np' ? 0 : Math.max(12, Math.round((effective1RM / maxStrengthInList) * 100));
              return (
                <div key={rec.exerciseId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="text-neutral-200 font-medium truncate">{rec.exerciseName}</span>
                    {rec.status === 'na' || rec.status === 'np' ? (
                      <span className="text-xs font-mono font-bold text-neutral-400">
                        {rec.status === 'na' ? 'NA' : 'NP'}
                      </span>
                    ) : (
                      <span className="text-white font-mono font-bold tabular-nums shrink-0">
                        {rec.weightKg} {rec.weightUnit}
                        <span className="text-xs text-neutral-400 font-normal ml-1.5">
                          (1RM {rec.estimated1RMKg}kg)
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-950 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          {resolvedStrengthPillars.length > 3 ? (
            <button
              type="button"
              onClick={() => setShowAllStrength(prev => !prev)}
              className="min-h-[40px] px-3 text-xs font-semibold text-neutral-300 hover:text-white rounded-xl bg-neutral-950/70 border border-neutral-800"
            >
              {showAllStrength ? 'Ver menos' : `Ver las ${resolvedStrengthPillars.length} pruebas`}
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => onNavigateTab('tests')}
            className="min-h-[40px] text-xs font-semibold text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
          >
            <span>Detalle fuerza y cardio</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 5. TRANSFORMACIÓN TOTAL + SEMÁFORO VISUAL COMPACTO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {totalTransformation.hasAny && (
          <div className="rounded-3xl bg-neutral-900/75 border border-neutral-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-white inline-flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Tu Transformación</span>
              </span>
              {totalTransformation.sinceDate && (
                <span className="text-xs font-mono text-neutral-400">Desde {totalTransformation.sinceDate}</span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-2xl bg-neutral-950/80 border border-neutral-800">
                <Flame className="w-3.5 h-3.5 text-purple-400 mx-auto mb-1" />
                <span className="text-xs text-neutral-400 block">Grasa</span>
                <span
                  className={`text-sm font-extrabold font-mono tabular-nums ${
                    totalTransformation.bodyFatDelta === null
                      ? 'text-neutral-500'
                      : totalTransformation.bodyFatDelta <= 0
                      ? 'text-emerald-400'
                      : 'text-amber-300'
                  }`}
                >
                  {totalTransformation.bodyFatDelta === null
                    ? '--'
                    : `${totalTransformation.bodyFatDelta > 0 ? '+' : ''}${totalTransformation.bodyFatDelta}%`}
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-neutral-950/80 border border-neutral-800">
                <Dumbbell className="w-3.5 h-3.5 text-emerald-400 mx-auto mb-1" />
                <span className="text-xs text-neutral-400 block">Músculo</span>
                <span
                  className={`text-sm font-extrabold font-mono tabular-nums ${
                    totalTransformation.muscleKgDelta === null
                      ? 'text-neutral-500'
                      : totalTransformation.muscleKgDelta >= 0
                      ? 'text-emerald-400'
                      : 'text-amber-300'
                  }`}
                >
                  {totalTransformation.muscleKgDelta === null
                    ? '--'
                    : `${totalTransformation.muscleKgDelta > 0 ? '+' : ''}${totalTransformation.muscleKgDelta} kg`}
                </span>
              </div>

              <div className="p-2.5 rounded-2xl bg-neutral-950/80 border border-neutral-800">
                <TrendingUp className="w-3.5 h-3.5 text-cyan-400 mx-auto mb-1" />
                <span className="text-xs text-neutral-400 block">1RM</span>
                <span
                  className={`text-sm font-extrabold font-mono tabular-nums ${
                    totalTransformation.strengthDeltaKg === null
                      ? 'text-neutral-500'
                      : totalTransformation.strengthDeltaKg >= 0
                      ? 'text-cyan-400'
                      : 'text-amber-300'
                  }`}
                >
                  {totalTransformation.strengthDeltaKg === null
                    ? '--'
                    : `${totalTransformation.strengthDeltaKg > 0 ? '+' : ''}${totalTransformation.strengthDeltaKg} kg`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Semáforo de Seguimiento Kinetix */}
        <div className={`rounded-3xl bg-neutral-900/75 border border-neutral-800 p-4 space-y-3 ${!totalTransformation.hasAny ? 'sm:col-span-2' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-white inline-flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-400 shrink-0" />
              <span>Vigencia de Mediciones</span>
            </span>
            <span className="text-xs text-neutral-400">Tu Coach evalúa</span>
          </div>

          <div className="space-y-2.5">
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
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-200 font-medium group-hover:text-white">{item.label}</span>
                    <span className={`font-mono font-semibold ${textColor}`}>{item.note}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-neutral-950 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${item.pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* CTA Principal */}
      <button
        type="button"
        onClick={() => onNavigateTab('body')}
        className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-md shadow-blue-500/20 active:scale-[0.99]"
      >
        <Scale className="w-4 h-4 text-white" />
        <span>Registrar Pesaje Mensual</span>
      </button>
    </div>
  );
};

