import React, { useState, useMemo } from 'react';
import { 
  UserProfile, 
  BodyCompositionRecord, 
  PhysicalEvaluationRecord, 
  MembershipStatus, 
  KinetixPlanName, 
  PrivacyConsentRecord,
  EvaluationStatus,
  StrengthMaxRecord,
  CooperTestRecord,
  EnduranceTimeTestRecord
} from '../../types';
import { CURRENT_PRIVACY_NOTICE_VERSION } from '../../data/privacyNoticeContent';
import { CURRENT_LIABILITY_WAIVER_VERSION, formatMexicoCityDateParts } from '../../data/liabilityWaiverContent';
import { getPaymentGroup, PAYMENT_COLOR_GROUPS, PaymentColorCode, NO_CUTOFF_CONFIG } from '../../utils/paymentColorCodes';
import { useModalBackHandler } from '../../utils/useModalBackHandler';
import { LiabilityWaiverModal } from '../common/LiabilityWaiverModal';
import { LiabilityWaiverViewerModal } from '../common/LiabilityWaiverViewerModal';
import { ExcelExportModal } from '../common/ExcelExportModal';
import { AnnualArchiveModal } from '../common/AnnualArchiveModal';
import { UserAvatar } from '../common/UserAvatar';
import { BatchEvaluationGridView } from './BatchEvaluationGridView';
import { calculate1RM, calculateNavetteMeters20m } from '../../utils/fitnessCalculations';
import {
  getLocalTodayDateStr,
  isAerobicOmittedEval,
  isCooperCompletedEval,
  isEnduranceCompletedEval,
  isStrengthCompletedEval,
  getEffectiveStrength1RMKg,
  formatYearMonthLabel,
  shiftYearMonth
} from '../../utils/evaluationHelpers';
import { 
  Users, 
  UserPlus, 
  CheckCircle2, 
  Dumbbell, 
  Search, 
  Mail, 
  ShieldCheck, 
  Calendar,
  X,
  CreditCard,
  Award,
  Trash2,
  AlertTriangle,
  UserCog,
  SlidersHorizontal,
  ArrowLeft,
  Sparkles,
  Filter,
  Play,
  Pause,
  Scale,
  Activity,
  Flame,
  UserCheck,
  ShieldAlert,
  Clock,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  ChevronUp,
  BarChart3,
  PieChart,
  Target,
  Info,
  FileSpreadsheet,
  Bell,
  RotateCcw,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Database,
  Copy,
  Cloud,
  Check,
  CheckCheck,
  RefreshCw,
  Download,
  Pencil,
  Zap,
  MessageCircle,
  Smartphone,
  Share2,
  Archive,
  FileSignature
} from 'lucide-react';
import { ShareCredentialsWhatsAppModal } from '../common/ShareCredentialsWhatsAppModal';

import { 
  KINETIX_OFFICIAL_SUPABASE_SQL, 
  getSupabaseCredentials, 
  saveSupabaseCredentials, 
  testSupabaseConnection, 
  syncAllToSupabase,
  isSupabaseConfigured,
  cleanSupabaseUrl,
  buildCloudConnectUrl
} from '../../lib/supabase';

interface StaffManagementViewProps {
  users: UserProfile[];
  bodyCompRecords?: BodyCompositionRecord[];
  evaluations?: PhysicalEvaluationRecord[];
  onSelectUserToInspect: (user: UserProfile) => void;
  onCreateUserByEmail: (newUser: { 
    name: string; 
    email?: string; 
    planName: KinetixPlanName; 
    gender: 'male' | 'female'; 
    heightCm: number;
    billingDayOfMonth?: number;
    expiryDate?: string;
    password?: string;
    switchToCreatedUser?: boolean;
    isMinor?: boolean;
    tutorName?: string;
    waiverSignedPhysical?: boolean;
  }) => void;
  onCreateStaffMember?: (staffData: {
    name: string;
    email?: string;
    password?: string;
    staffRole: 'owner' | 'coach' | 'nutritionist';
    username?: string;
  }) => void;
  onDeleteStaffMember?: (staffId: string) => void;
  onOpenTestEntryForUser: (user: UserProfile, options?: { mode?: 'view' | 'capture'; tab?: 'evolution' | 'history' }) => void;
  onOpenBodyCompForUser?: (user: UserProfile, options?: { mode?: 'view' | 'capture'; tab?: 'trends' | 'history' }) => void;
  onOpenReportForUser?: (user: UserProfile) => void;
  onUpdateUserMembership?: (
    userId: string, 
    status: MembershipStatus, 
    newExpiryDate?: string,
    newPlanName?: KinetixPlanName,
    billingDayOfMonth?: number
  ) => void;
  onDeleteAthlete?: (userId: string) => void;
  onUpdateAthleteProfile?: (userId: string, updates: Partial<UserProfile>) => void;
  onClearDemoAthletes?: () => void;
  onRestoreDemoAthletes?: () => void;
  onBackToDashboard?: () => void;
  onOpenSendNotification?: () => void;
  onSendBatchNotification?: (title: string, body: string, targetUserIds: string[]) => void;
  currentUser?: UserProfile;
  onSwitchUser?: (user: UserProfile) => void;
  consentHistory?: Record<string, PrivacyConsentRecord[]>;
  onAddEvaluation?: (evaluation: Omit<PhysicalEvaluationRecord, 'id'>) => void;
  onUpdateEvaluation?: (evalId: string, updates: Partial<PhysicalEvaluationRecord>) => void;
  onRefreshFromCloud?: () => Promise<{ ok: boolean; message: string }>;
  onArchiveOldYearRecords?: (year: string) => Promise<{ deletedEvals: number; deletedBody: number; deletedNotifs: number }>;
}

export const StaffManagementView: React.FC<StaffManagementViewProps> = ({
  users,
  bodyCompRecords = [],
  evaluations = [],
  onSelectUserToInspect,
  onCreateUserByEmail,
  onCreateStaffMember,
  onDeleteStaffMember,
  onOpenTestEntryForUser,
  onOpenBodyCompForUser,
  onOpenReportForUser,
  onUpdateUserMembership,
  onDeleteAthlete,
  onUpdateAthleteProfile,
  onClearDemoAthletes,
  onRestoreDemoAthletes,
  onBackToDashboard,
  onOpenSendNotification,
  onSendBatchNotification,
  currentUser,
  onSwitchUser,
  consentHistory,
  onAddEvaluation,
  onUpdateEvaluation,
  onRefreshFromCloud,
  onArchiveOldYearRecords,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateStaffModal, setShowCreateStaffModal] = useState(false);
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [showAnnualArchiveModal, setShowAnnualArchiveModal] = useState(false);
  const [dismissedArchiveBanner, setDismissedArchiveBanner] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedCloudLink, setCopiedCloudLink] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffUsername, setNewStaffUsername] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('kinetix2026');
  const [newStaffRole, setNewStaffRole] = useState<'owner' | 'coach' | 'nutritionist'>('coach');
  const [showExportModal, setShowExportModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Supabase Cloud Configuration States
  const [supabaseUrlInput, setSupabaseUrlInput] = useState<string>(() => getSupabaseCredentials().url);
  const [supabaseKeyInput, setSupabaseKeyInput] = useState<string>(() => getSupabaseCredentials().key);
  const [supabaseTestStatus, setSupabaseTestStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [isTestingSupabase, setIsTestingSupabase] = useState(false);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [isDownloadingCloud, setIsDownloadingCloud] = useState(false);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  const handleDownloadBackup = () => {
    const backupData = {
      plataforma: 'Kinetix Functional Zone',
      fechaExportacion: new Date().toISOString(),
      usuariosTotales: users.length,
      usuarios: users,
      registrosComposicionCorporal: bodyCompRecords,
      evaluacionesFisicas: evaluations,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kinetix_respaldo_oficial_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  
  // Payment date and profile edit modal state
  const [selectedAthleteForPayment, setSelectedAthleteForPayment] = useState<UserProfile | null>(null);
  const [modalTab, setModalTab] = useState<'membership' | 'profile' | 'security'>('membership');
  const [editExpiryDate, setEditExpiryDate] = useState<string>('');
  const [editStatus, setEditStatus] = useState<MembershipStatus>('active');
  const [editPlan, setEditPlan] = useState<KinetixPlanName>('Kinetix');
  const [editBillingDay, setEditBillingDay] = useState<number>(15);
  const [editName, setEditName] = useState<string>('');
  const [editUsername, setEditUsername] = useState<string>('');
  const [editStaffRole, setEditStaffRole] = useState<'owner' | 'coach' | 'nutritionist'>('coach');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [editEmail, setEditEmail] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editEmergencyName, setEditEmergencyName] = useState<string>('');
  const [editEmergencyPhone, setEditEmergencyPhone] = useState<string>('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<boolean>(false);
  const [savePaymentSuccess, setSavePaymentSuccess] = useState<boolean>(false);

  // Staff view active navigation sub-section: 'athletes' | 'analytics' | 'tests' | 'coaches' | 'database' | 'all'
  const [staffViewSection, setStaffViewSection] = useState<'athletes' | 'analytics' | 'tests' | 'coaches' | 'database' | 'all'>('athletes');

  // Executive KPI summary collapsible banner state
  const [isExecutiveSummaryExpanded, setIsExecutiveSummaryExpanded] = useState<boolean>(false);

  // Athlete physical evaluation and body composition filter
  const [evalStatusFilter, setEvalStatusFilter] = useState<
    | 'all'
    | 'evaluated'
    | 'pending_eval'
    | 'with_body'
    | 'pending_body'
    | 'pending_month_any'
    | 'pending_month_strength'
    | 'pending_month_endurance'
    | 'pending_month_body'
  >('all');

  // Global Box Analytics period filter: 'all' | 'last_3m' | 'last_6m' | 'YYYY-MM'
  const [analyticsPeriod, setAnalyticsPeriod] = useState<string>('all');

  // Athlete password inspection & update state for Coaches/Owners
  const [athletePassword, setAthletePassword] = useState<string>('');
  const [showAthletePassword, setShowAthletePassword] = useState<boolean>(false);
  const [newPasswordForAthlete, setNewPasswordForAthlete] = useState<string>('');
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState<boolean>(false);
  
  // New user form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [customUsername, setCustomUsername] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [heightCm, setHeightCm] = useState<number>(175);
  const [planName, setPlanName] = useState<KinetixPlanName>('Kinetix');
  const [billingDay, setBillingDay] = useState<number>(15);
  const [initialPassword, setInitialPassword] = useState('kinetix123');
  const [createIsMinor, setCreateIsMinor] = useState(false);
  const [createTutorName, setCreateTutorName] = useState('');
  const [createPhysicalWaiverSigned, setCreatePhysicalWaiverSigned] = useState(false);
  const [createdSuccessMsg, setCreatedSuccessMsg] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createdAthleteData, setCreatedAthleteData] = useState<{ athlete: UserProfile; password: string } | null>(null);
  const [athleteToShareWhatsApp, setAthleteToShareWhatsApp] = useState<{ athlete: UserProfile; password?: string } | null>(null);

  // Payment color filter state: 'all' | 0 | 5 | 15 | 20 | 30 | 'due_soon'
  const [colorFilter, setColorFilter] = useState<'all' | 0 | 5 | 15 | 20 | 30 | 'due_soon'>('all');
  const [batchSentSuccess, setBatchSentSuccess] = useState<boolean>(false);
  const [isBatchSending, setIsBatchSending] = useState<boolean>(false);

  const getLocalTodayStr = (): string => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const getEffectiveCycleDate = (candidateDate?: string | null): string => {
    const today = getLocalTodayStr();
    if (candidateDate && /^\d{4}-\d{2}-\d{2}$/.test(candidateDate) && candidateDate.slice(0, 7) >= today.slice(0, 7)) {
      return candidateDate;
    }
    try {
      localStorage.setItem('kinetix_global_eval_date', today);
    } catch {}
    return today;
  };

  // EXPRESS STRENGTH EVALUATION MODULE STATE (Staff / Entrenador)
  const [showExpressModal, setShowExpressModal] = useState<boolean>(false);
  const [expressMode, setExpressMode] = useState<'single' | 'multiple' | 'all'>('single');
  const [expressExerciseId, setExpressExerciseId] = useState<'deadlift' | 'squats' | 'hip_thrust' | 'horizontal_press' | 'pullups_or_rows'>('deadlift');
  const [expressRowType, setExpressRowType] = useState<'remo' | 'dominadas'>('remo');
  const [expressDate, setExpressDate] = useState<string>(() => getEffectiveCycleDate(localStorage.getItem('kinetix_global_eval_date')));
  const [expressTargetSingleId, setExpressTargetSingleId] = useState<string>('');
  const [expressSingleWeight, setExpressSingleWeight] = useState<number>(60);
  const [expressSingleReps, setExpressSingleReps] = useState<number>(1);
  const [expressSingleStatus, setExpressSingleStatus] = useState<EvaluationStatus>('completed');
  const [expressSingleReason, setExpressSingleReason] = useState<string>('');
  const [expressNotes, setExpressNotes] = useState<string>('');
  const [expressApplyAllCycleSingle, setExpressApplyAllCycleSingle] = useState<boolean>(false);

  // Multiple and All-Athletes batch mode state
  const [selectedAthleteIdsForExpress, setSelectedAthleteIdsForExpress] = useState<string[]>([]);
  const [expressAthleteInputs, setExpressAthleteInputs] = useState<Record<string, { weightKg: number; reps: number; status: EvaluationStatus; statusReason: string }>>({});
  const [commonBatchWeight, setCommonBatchWeight] = useState<number>(60);
  const [commonBatchReps, setCommonBatchReps] = useState<number>(1);
  const [showCommonWeightBar, setShowCommonWeightBar] = useState<boolean>(false);
  const [expressSaveSuccessMsg, setExpressSaveSuccessMsg] = useState<string | null>(null);
  const [expressSearchTerm, setExpressSearchTerm] = useState<string>('');

  // GLOBAL GYM-WIDE EVALUATION SCHEDULE (Fecha oficial para todos)
  const [globalEvalDate, setGlobalEvalDate] = useState<string>(() => {
    return getEffectiveCycleDate(localStorage.getItem('kinetix_global_eval_date'));
  });
  const [globalDateNotifiedSuccess, setGlobalDateNotifiedSuccess] = useState<boolean>(false);

  // QUICK WEIGHT CORRECTION / EDIT MODAL STATE (Por si el coach se equivocó en un peso)
  const [athleteToEditWeights, setAthleteToEditWeights] = useState<UserProfile | null>(null);
  const [quickWeights, setQuickWeights] = useState<{
    squats: { weightKg: number; status: EvaluationStatus; reason: string };
    deadlift: { weightKg: number; status: EvaluationStatus; reason: string };
    hip_thrust: { weightKg: number; status: EvaluationStatus; reason: string };
    horizontal_press: { weightKg: number; status: EvaluationStatus; reason: string };
    pullups_or_rows: { weightKg: number; type: 'remo' | 'dominadas'; status: EvaluationStatus; reason: string };
  }>({
    squats: { weightKg: 60, status: 'completed', reason: '' },
    deadlift: { weightKg: 80, status: 'completed', reason: '' },
    hip_thrust: { weightKg: 70, status: 'completed', reason: '' },
    horizontal_press: { weightKg: 50, status: 'completed', reason: '' },
    pullups_or_rows: { weightKg: 50, type: 'remo', status: 'completed', reason: '' },
  });
  const [quickEditEvalDate, setQuickEditEvalDate] = useState<string>(() => getEffectiveCycleDate(localStorage.getItem('kinetix_global_eval_date')));
  const [quickEditExistingEvalId, setQuickEditExistingEvalId] = useState<string | null>(null);
  const [quickEditLatestEval, setQuickEditLatestEval] = useState<PhysicalEvaluationRecord | null>(null);
  const [quickEditSuccess, setQuickEditSuccess] = useState<boolean>(false);
  const [quickEditTab, setQuickEditTab] = useState<'aerobic' | 'strength'>('aerobic');
  const [quickSessionMode, setQuickSessionMode] = useState<'full' | 'endurance_only' | 'strength_only'>('full');

  // Full evaluation: Resistencia state
  const [quickEnduranceStatus, setQuickEnduranceStatus] = useState<EvaluationStatus>('completed');
  const [quickEnduranceReason, setQuickEnduranceReason] = useState<string>('');
  const [quickEnduranceMinutes, setQuickEnduranceMinutes] = useState<number>(3);
  const [quickEnduranceSeconds, setQuickEnduranceSeconds] = useState<number>(0);
  const [quickEnduranceDifficulty, setQuickEnduranceDifficulty] = useState<'Principiante' | 'Intermedio' | 'Avanzado'>('Intermedio');

  // Full evaluation: Cooper state
  const [quickCooperStatus, setQuickCooperStatus] = useState<EvaluationStatus>('completed');
  const [quickCooperReason, setQuickCooperReason] = useState<string>('');
  const [quickCooperMode, setQuickCooperMode] = useState<'normal' | 'laps'>('normal');
  const [quickCooperLaps, setQuickCooperLaps] = useState<number>(5.5);
  const [quickCooperTrackType, setQuickCooperTrackType] = useState<'afuera' | 'adentro'>('afuera');
  const [quickCooperMetersPerLap, setQuickCooperMetersPerLap] = useState<number>(400);
  const [quickCooperLevel, setQuickCooperLevel] = useState<number>(3);
  const [quickCooperDraft, setQuickCooperDraft] = useState<string | null>(null);
  const [quickNavetteMode, setQuickNavetteMode] = useState<'auto' | 'manual'>('auto');
  const [quickCooperDistance, setQuickCooperDistance] = useState<number>(() => calculateNavetteMeters20m(3));

  // Full evaluation: Coach notes
  const [quickCoachNotes, setQuickCoachNotes] = useState<string>('');

  // Batch evaluation grid modal state ("Evaluar a Todos de un Jalón")
  const [showBatchEvaluationGrid, setShowBatchEvaluationGrid] = useState<boolean>(false);
  const [waiverSignTarget, setWaiverSignTarget] = useState<UserProfile | null>(null);
  const [waiverViewTarget, setWaiverViewTarget] = useState<UserProfile | null>(null);

  useModalBackHandler(
    Boolean(
      athleteToShareWhatsApp ||
      athleteToEditWeights ||
      selectedAthleteForPayment ||
      showExpressModal ||
      showBatchEvaluationGrid ||
      showCreateModal ||
      showCreateStaffModal ||
      showSupabaseModal ||
      showAnnualArchiveModal ||
      showExportModal
    ),
    () => {
      if (athleteToShareWhatsApp) { setAthleteToShareWhatsApp(null); return; }
      if (athleteToEditWeights) {
        setAthleteToEditWeights(null);
        setQuickEditExistingEvalId(null);
        setQuickEditLatestEval(null);
        return;
      }
      if (selectedAthleteForPayment) { setSelectedAthleteForPayment(null); return; }
      if (showExpressModal) { setShowExpressModal(false); return; }
      if (showBatchEvaluationGrid) { setShowBatchEvaluationGrid(false); return; }
      if (showCreateModal) { setShowCreateModal(false); return; }
      if (showCreateStaffModal) { setShowCreateStaffModal(false); return; }
      if (showSupabaseModal) { setShowSupabaseModal(false); return; }
      if (showAnnualArchiveModal) { setShowAnnualArchiveModal(false); return; }
      if (showExportModal) { setShowExportModal(false); }
    }
  );

  // NA Presets for fast selection in StaffManagementView
  const NA_PRESETS = [
    'Ingreso posterior a fecha de pruebas',
    'Adulto mayor / Exento por edad',
    'Etapa formativa infantil',
    'Lesión / Incapacidad médica temporal',
    'Baja temporal / Ausencia justificada',
  ];
  const [quickCustomNAReason, setQuickCustomNAReason] = useState<string>('');

  // Helper to detect if all evaluation modules are marked NA in modal
  const isQuickEditAllNA = quickCooperStatus === 'na' &&
    quickEnduranceStatus === 'na' &&
    quickWeights.squats.status === 'na' &&
    quickWeights.deadlift.status === 'na' &&
    quickWeights.hip_thrust.status === 'na' &&
    quickWeights.horizontal_press.status === 'na' &&
    quickWeights.pullups_or_rows.status === 'na';

  // 1-Click Action to mark the entire evaluation cycle as NA (Nuevo ingreso, exento)
  const applyQuickEditGlobalNA = (reasonText: string = '') => {
    setQuickCooperStatus('na');
    setQuickCooperReason(reasonText);
    setQuickEnduranceStatus('na');
    setQuickEnduranceReason(reasonText);
    setQuickWeights(prev => ({
      squats: { ...prev.squats, status: 'na', reason: reasonText },
      deadlift: { ...prev.deadlift, status: 'na', reason: reasonText },
      hip_thrust: { ...prev.hip_thrust, status: 'na', reason: reasonText },
      horizontal_press: { ...prev.horizontal_press, status: 'na', reason: reasonText },
      pullups_or_rows: { ...prev.pullups_or_rows, status: 'na', reason: reasonText },
    }));
    setQuickCoachNotes(prev => {
      const clean = prev.replace(/^Periodo exento con NA General.*$/gm, '').trim();
      if (!reasonText) return clean ? clean : 'Periodo exento con NA General.';
      return clean ? `${clean} | NA General: ${reasonText}` : `Periodo exento con NA General (${reasonText}).`;
    });
  };

  // 1-Click Action to restore all tests back to completed
  const restoreQuickEditToCompleted = () => {
    setQuickCooperStatus('completed');
    setQuickCooperReason('');
    setQuickEnduranceStatus('completed');
    setQuickEnduranceReason('');
    setQuickWeights(prev => ({
      squats: { ...prev.squats, status: 'completed', reason: '' },
      deadlift: { ...prev.deadlift, status: 'completed', reason: '' },
      hip_thrust: { ...prev.hip_thrust, status: 'completed', reason: '' },
      horizontal_press: { ...prev.horizontal_press, status: 'completed', reason: '' },
      pullups_or_rows: { ...prev.pullups_or_rows, status: 'completed', reason: '' },
    }));
  };

  // Helper to determine evaluation status and recency for an athlete
  const getAthleteEvaluationStatus = (athleteId: string) => {
    const userEvals = evaluations.filter(e => e.userId === athleteId);
    if (userEvals.length === 0) {
      return {
        hasEvaluations: false,
        lastDateStr: 'Sin evaluación previa',
        diffDays: 9999,
        isEvaluatedThisCycle: false,
        badgeText: '⏳ Pendiente',
        badgeColor: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      };
    }
    const sorted = [...userEvals].sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate));
    const latest = sorted[0];
    const todayStr = getLocalTodayStr();
    const evalDateObj = new Date(`${latest.evaluationDate}T12:00:00`);
    const nowObj = new Date(`${todayStr}T12:00:00`);
    const diffDays = Math.floor((nowObj.getTime() - evalDateObj.getTime()) / (1000 * 60 * 60 * 24));
    
    const isToday = latest.evaluationDate === todayStr;
    const isThisMonth = latest.evaluationDate.slice(0, 7) === todayStr.slice(0, 7);
    const isEvaluatedThisCycle = isToday || isThisMonth;
    const isStrengthOnly = Boolean(latest.cooperTest?.sessionOmitted || latest.cooperTest?.statusReason === 'Jornada Solo Fuerza 1RM');
    const isEnduranceOnly = !isStrengthOnly && (!latest.strengthRecords || latest.strengthRecords.length === 0);
    const partialSuffix = isStrengthOnly ? ' · Solo 1RM' : isEnduranceOnly ? ' · Solo Resist.' : '';

    return {
      hasEvaluations: true,
      latestEval: latest,
      lastDateStr: latest.evaluationDate,
      diffDays,
      isEvaluatedThisCycle,
      badgeText: isToday
        ? `✅ Evaluado hoy${partialSuffix}`
        : isEvaluatedThisCycle
        ? `✅ Evaluado (${latest.evaluationDate.slice(5)})${partialSuffix}`
        : `⏳ Pendiente (${latest.evaluationDate.slice(5)})`,
      badgeColor: isEvaluatedThisCycle ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    };
  };

  // Helper to retrieve latest recorded strength data for an athlete in a specific exercise
  const getLatestAthleteExerciseData = (athleteId: string, exId: string) => {
    const userEvals = evaluations.filter(e => e.userId === athleteId);
    const sorted = [...userEvals].sort((a, b) => a.evaluationDate.localeCompare(b.evaluationDate));
    const latestWithStrength = [...sorted].reverse().find(e => (e.strengthRecords?.length || 0) > 0);
    return latestWithStrength?.strengthRecords?.find(s => s.exerciseId === exId);
  };

  // Update inputs whenever exercise changes so every athlete card reflects their individual previous mark
  const updateInputsForExercise = (newExId: 'deadlift' | 'squats' | 'hip_thrust' | 'horizontal_press' | 'pullups_or_rows') => {
    setExpressExerciseId(newExId);
    const athleteList = users.filter(u => u.role === 'athlete');
    const allCandidates = [activeStaff, ...athleteList];

    if (expressTargetSingleId) {
      const rec = getLatestAthleteExerciseData(expressTargetSingleId, newExId);
      if (rec && rec.status === 'completed' && rec.weightKg > 0) {
        setExpressSingleWeight(rec.weightKg);
        setExpressSingleReps(rec.reps || 1);
        setExpressSingleStatus('completed');
      } else if (rec && (rec.status === 'na' || rec.status === 'np')) {
        setExpressSingleStatus(rec.status);
        setExpressSingleReason(rec.statusReason || '');
        setExpressSingleWeight(newExId === 'deadlift' ? 60 : newExId === 'squats' ? 50 : 40);
        setExpressSingleReps(1);
      } else {
        setExpressSingleWeight(newExId === 'deadlift' ? 60 : newExId === 'squats' ? 50 : newExId === 'hip_thrust' ? 50 : 35);
        setExpressSingleReps(1);
        setExpressSingleStatus('completed');
      }
    }

    setExpressAthleteInputs(prev => {
      const updated = { ...prev };
      allCandidates.forEach(ath => {
        const rec = getLatestAthleteExerciseData(ath.id, newExId);
        if (rec && rec.status === 'completed' && rec.weightKg > 0) {
          updated[ath.id] = {
            weightKg: rec.weightKg,
            reps: rec.reps || 1,
            status: 'completed',
            statusReason: '',
          };
        } else if (rec && (rec.status === 'na' || rec.status === 'np')) {
          updated[ath.id] = {
            weightKg: newExId === 'deadlift' ? 60 : 50,
            reps: 1,
            status: rec.status,
            statusReason: rec.statusReason || '',
          };
        } else {
          updated[ath.id] = {
            weightKg: newExId === 'deadlift' ? 60 : newExId === 'squats' ? 50 : newExId === 'hip_thrust' ? 50 : 35,
            reps: 1,
            status: 'completed',
            statusReason: '',
          };
        }
      });
      return updated;
    });
  };

  const handleOpenExpressForStaff = (initialMode: 'single' | 'multiple' | 'all' = 'single', targetAthleteId?: string) => {
    const athleteList = users.filter(u => u.role === 'athlete');
    const allCandidates = [activeStaff, ...athleteList];
    const firstId = targetAthleteId || (athleteList[0]?.id || activeStaff.id);

    setExpressMode(initialMode === 'all' ? 'multiple' : initialMode);
    setExpressSearchTerm('');
    setExpressDate(getEffectiveCycleDate(globalEvalDate));
    setExpressNotes('');
    setExpressApplyAllCycleSingle(false);
    setExpressSaveSuccessMsg(null);
    setExpressTargetSingleId(firstId);
    setShowCommonWeightBar(false);

    // Default values for single mode
    if (firstId) {
      const rec = getLatestAthleteExerciseData(firstId, expressExerciseId);
      if (rec && rec.status === 'completed' && rec.weightKg > 0) {
        setExpressSingleWeight(rec.weightKg);
        setExpressSingleReps(rec.reps || 1);
        setExpressSingleStatus('completed');
        setExpressSingleReason('');
      } else if (rec && (rec.status === 'na' || rec.status === 'np')) {
        setExpressSingleStatus(rec.status);
        setExpressSingleReason(rec.statusReason || '');
        setExpressSingleWeight(expressExerciseId === 'deadlift' ? 60 : expressExerciseId === 'squats' ? 50 : 40);
        setExpressSingleReps(1);
      } else {
        setExpressSingleWeight(expressExerciseId === 'deadlift' ? 60 : expressExerciseId === 'squats' ? 50 : expressExerciseId === 'hip_thrust' ? 50 : 35);
        setExpressSingleReps(1);
        setExpressSingleStatus('completed');
        setExpressSingleReason('');
      }
    }

    // Set batch athlete IDs
    if (initialMode === 'all') {
      setSelectedAthleteIdsForExpress(athleteList.map(a => a.id));
    } else if (initialMode === 'multiple') {
      setSelectedAthleteIdsForExpress(targetAthleteId ? [targetAthleteId] : athleteList.map(a => a.id));
    } else {
      setSelectedAthleteIdsForExpress([firstId]);
    }

    // Build inputs map for all candidates using each athlete's individualized past record
    const inputsMap: Record<string, { weightKg: number; reps: number; status: EvaluationStatus; statusReason: string }> = {};
    allCandidates.forEach(ath => {
      const rec = getLatestAthleteExerciseData(ath.id, expressExerciseId);
      if (rec && rec.status === 'completed' && rec.weightKg > 0) {
        inputsMap[ath.id] = { weightKg: rec.weightKg, reps: rec.reps || 1, status: 'completed', statusReason: '' };
      } else if (rec && (rec.status === 'na' || rec.status === 'np')) {
        inputsMap[ath.id] = { weightKg: 50, reps: 1, status: rec.status, statusReason: rec.statusReason || '' };
      } else {
        inputsMap[ath.id] = { weightKg: expressExerciseId === 'deadlift' ? 60 : expressExerciseId === 'squats' ? 50 : expressExerciseId === 'hip_thrust' ? 50 : 35, reps: 1, status: 'completed', statusReason: '' };
      }
    });
    setExpressAthleteInputs(inputsMap);
    setShowExpressModal(true);
  };

  const handleSaveExpressRecord = (targetAthleteIds: string[], keepModalOpen: boolean = false) => {
    if (!onAddEvaluation && !onUpdateEvaluation) {
      return;
    }
    if (targetAthleteIds.length === 0) return;

    const exerciseNameMap: Record<string, string> = {
      squats: 'Sentadillas',
      deadlift: 'Peso Muerto',
      hip_thrust: 'Hip Thrust',
      horizontal_press: 'Press Horizontal',
      pullups_or_rows: expressRowType === 'remo' ? 'Remo con Barra' : 'Dominadas (Pull-ups)',
    };

    let countSaved = 0;

    targetAthleteIds.forEach(athId => {
      let weight = 0;
      let reps = 0;
      let status: EvaluationStatus = 'completed';
      let reason = '';

      if (expressMode === 'single') {
        weight = expressSingleWeight;
        reps = expressSingleReps;
        status = expressSingleStatus;
        reason = expressSingleReason;
      } else {
        const inp = expressAthleteInputs[athId];
        weight = inp ? inp.weightKg : commonBatchWeight;
        reps = inp ? inp.reps : commonBatchReps;
        status = inp ? inp.status : 'completed';
        reason = inp ? inp.statusReason : '';
      }

      // Check NA general cycle option in single mode
      if (expressMode === 'single' && expressApplyAllCycleSingle) {
        const genReason = reason || 'Ingreso posterior a fecha de pruebas';
        const allNAStrength: StrengthMaxRecord[] = [
          { exerciseId: 'squats', exerciseName: 'Sentadillas', weightKg: 0, reps: 0, estimated1RMKg: 0, weightUnit: 'kg', status: 'na', statusReason: genReason, notes: `NA: ${genReason}` },
          { exerciseId: 'deadlift', exerciseName: 'Peso Muerto', weightKg: 0, reps: 0, estimated1RMKg: 0, weightUnit: 'kg', status: 'na', statusReason: genReason, notes: `NA: ${genReason}` },
          { exerciseId: 'hip_thrust', exerciseName: 'Hip Thrust', weightKg: 0, reps: 0, estimated1RMKg: 0, weightUnit: 'kg', status: 'na', statusReason: genReason, notes: `NA: ${genReason}` },
          { exerciseId: 'horizontal_press', exerciseName: 'Press Horizontal', weightKg: 0, reps: 0, estimated1RMKg: 0, weightUnit: 'kg', status: 'na', statusReason: genReason, notes: `NA: ${genReason}` },
          { exerciseId: 'pullups_or_rows', exerciseName: expressRowType === 'remo' ? 'Remo con Barra' : 'Dominadas (Pull-ups)', exerciseType: expressRowType, weightKg: 0, reps: 0, estimated1RMKg: 0, weightUnit: 'kg', status: 'na', statusReason: genReason, notes: `NA: ${genReason}` },
        ];
        const naCooper: CooperTestRecord = {
          level: 'NA (No Aplica)',
          levelNumber: 0,
          description: 'Prueba exenta este ciclo.',
          targetZoneRecommendation: 'Acondicionamiento físico general adaptado.',
          distanceMeters: 0,
          estimatedVo2Max: 0,
          status: 'na',
          statusReason: genReason,
          notes: `NA: ${genReason}`,
        };
        const naEndurance: EnduranceTimeTestRecord = {
          name: 'Evaluación de Resistencia Funcional',
          result: 'NA',
          timeSeconds: 0,
          scoreScoreLevel: 'Exento',
          status: 'na',
          statusReason: genReason,
          notes: `NA: ${genReason}`,
        };

        const existingEval = evaluations.find(e => e.userId === athId && e.evaluationDate === expressDate);
        if (existingEval && onUpdateEvaluation) {
          onUpdateEvaluation(existingEval.id, {
            cooperTest: naCooper,
            enduranceTest: naEndurance,
            strengthRecords: allNAStrength,
            generalCoachNotes: expressNotes.trim(),
          });
        } else if (onAddEvaluation) {
          onAddEvaluation({
            userId: athId,
            evaluationDate: expressDate,
            coachId: activeStaff.id,
            coachName: activeStaff.name,
            cooperTest: naCooper,
            enduranceTest: naEndurance,
            strengthRecords: allNAStrength,
            generalCoachNotes: expressNotes.trim(),
          });
        }
        countSaved++;
        return;
      }

      const calculated1RM = status === 'completed' && weight > 0
        ? (reps <= 1 ? weight : calculate1RM(weight, reps))
        : 0;
      const newRec: StrengthMaxRecord = {
        exerciseId: expressExerciseId,
        exerciseName: exerciseNameMap[expressExerciseId] || 'Fuerza',
        exerciseType: expressExerciseId === 'pullups_or_rows' ? expressRowType : undefined,
        weightKg: status === 'completed' ? weight : 0,
        reps: status === 'completed' ? reps : 0,
        estimated1RMKg: calculated1RM,
        weightUnit: 'kg',
        status,
        statusReason: reason || undefined,
        notes: expressNotes ? expressNotes : (status === 'na' ? `NA: ${reason || 'Exento'}` : status === 'np' ? `NP: ${reason || 'No Presentada'}` : undefined),
      };

      const existingEval = evaluations.find(e => e.userId === athId && e.evaluationDate === expressDate);
      if (existingEval && onUpdateEvaluation) {
        const existingRecs = existingEval.strengthRecords || [];
        const idx = existingRecs.findIndex(r => r.exerciseId === expressExerciseId);
        let updatedRecs: StrengthMaxRecord[];
        if (idx >= 0) {
          updatedRecs = [...existingRecs];
          updatedRecs[idx] = newRec;
        } else {
          updatedRecs = [...existingRecs, newRec];
        }
        onUpdateEvaluation(existingEval.id, {
          strengthRecords: updatedRecs,
        });
      } else if (onAddEvaluation) {
        const defaultCooper: CooperTestRecord = {
          sessionOmitted: true,
          level: 'No evaluado (Solo Fuerza 1RM)',
          levelNumber: 0,
          description: 'Captura Express de fuerza 1RM.',
          targetZoneRecommendation: 'Control de fuerza máxima 1RM',
          distanceMeters: 0,
          estimatedVo2Max: 0,
          status: 'na',
          statusReason: 'Jornada Solo Fuerza 1RM',
        };

        const defaultEndurance: EnduranceTimeTestRecord = {
          sessionOmitted: true,
          name: 'Resistencia omitida (Solo Fuerza 1RM)',
          result: 'Omitido',
          timeSeconds: 0,
          scoreScoreLevel: 'Exento',
          status: 'na',
          statusReason: 'Jornada Solo Fuerza 1RM',
        };

        onAddEvaluation({
          userId: athId,
          evaluationDate: expressDate,
          coachId: activeStaff.id,
          coachName: activeStaff.name,
          cooperTest: defaultCooper,
          enduranceTest: defaultEndurance,
          strengthRecords: [newRec],
          generalCoachNotes: expressNotes.trim(),
        });
      }
      countSaved++;
    });

    if (!keepModalOpen) {
      const msg = countSaved === 1 
        ? `¡Evaluación Express guardada correctamente!`
        : `¡Evaluación Express guardada para ${countSaved} atletas!`;
      setExpressSaveSuccessMsg(msg);
      setTimeout(() => {
        setExpressSaveSuccessMsg(null);
        setShowExpressModal(false);
      }, 1800);
    }
  };

  const handleSaveAndNextSingleExpress = () => {
    const athleteList = users.filter(u => u.role === 'athlete');
    handleSaveExpressRecord([expressTargetSingleId], true);

    const currentIdx = athleteList.findIndex(a => a.id === expressTargetSingleId);
    const nextIdx = currentIdx !== -1 ? (currentIdx + 1) % athleteList.length : 0;
    const nextAth = athleteList[nextIdx];
    if (nextAth) {
      setExpressTargetSingleId(nextAth.id);
      setExpressNotes('');
      setExpressApplyAllCycleSingle(false);
      const rec = getLatestAthleteExerciseData(nextAth.id, expressExerciseId);
      if (rec && rec.status === 'completed' && rec.weightKg > 0) {
        setExpressSingleWeight(rec.weightKg);
        setExpressSingleReps(rec.reps || 1);
        setExpressSingleStatus('completed');
        setExpressSingleReason('');
      } else if (rec && (rec.status === 'na' || rec.status === 'np')) {
        setExpressSingleWeight(0);
        setExpressSingleReps(1);
        setExpressSingleStatus(rec.status);
        setExpressSingleReason(rec.statusReason || '');
      } else {
        setExpressSingleWeight(0);
        setExpressSingleReps(1);
        setExpressSingleStatus('completed');
        setExpressSingleReason('');
      }
      setExpressSaveSuccessMsg(`¡Guardado! Evaluando ahora a: ${nextAth.name}`);
      setTimeout(() => setExpressSaveSuccessMsg(null), 2500);
    }
  };

  const activeStaff = currentUser && currentUser.role === 'staff' 
    ? currentUser 
    : (users.find(u => u.role === 'staff' || u.id === 'user-staff-leslie' || u.id === 'user-staff-01') || users[0]);

  const isOwner = activeStaff.staffRole === 'owner' || activeStaff.id === 'user-staff-leslie' || activeStaff.id === 'user-staff-01' || !activeStaff.staffRole;
  const isCoachGus = activeStaff.staffRole === 'coach' || activeStaff.id === 'user-staff-gus';
  const staffMembers = users.filter(u => u.role === 'staff');

  // Helper to determine if an athlete's membership expires in the next 3 days or is overdue
  const isExpiringInNext3Days = (athlete: UserProfile): boolean => {
    if (athlete.role !== 'athlete') return false;

    // Familia & Amigos, Cortesías y membresías sin corte nunca expiran
    if (
      athlete.membership?.billingDayOfMonth === 0 ||
      athlete.membership?.expiryDate === 'Permanente' ||
      athlete.membership?.planName === 'Familia & Amigos (Sin Corte)' ||
      athlete.membership?.planName === 'Cortesía / Beca (Sin Corte)'
    ) {
      return false;
    }

    // Check if membership is expired or marked expiring soon
    if (athlete.membership?.status === 'expired' || athlete.membership?.status === 'expiring_soon') {
      return true;
    }

    const today = new Date();
    const currentDay = today.getDate();
    const billingDay = athlete.membership?.billingDayOfMonth || 15;
    
    // Check explicit daysUntilExpiry if set
    if (typeof athlete.membership?.daysUntilExpiry === 'number') {
      if (athlete.membership.daysUntilExpiry <= 3) return true;
    }
    
    // Difference between billingDay and currentDay (accounting for month rollover)
    let diff = billingDay - currentDay;
    if (diff < 0) {
      const daysInCurrentMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
      diff = (daysInCurrentMonth - currentDay) + billingDay;
    }
    
    return diff >= 0 && diff <= 3;
  };

  // =========================================================================
  // KINETIX BOX AGGREGATE ANALYTICS & PERFORMANCE INTELLIGENCE
  // Regla estricta: Únicamente analiza atletas (u.role === 'athlete').
  // Las pruebas y marcas de los Coaches (Leslie, Jorge, Gus) quedan 100% aisladas y protegidas.
  // =========================================================================
  const currentMonthKey = getLocalTodayDateStr().slice(0, 7);

  const boxAnalytics = useMemo(() => {
    const athletes = users.filter(u => u.role === 'athlete');
    const athleteIds = new Set(athletes.map(a => a.id));
    const totalAthletes = athletes.length;

    const athleteEvaluations = evaluations.filter(ev => athleteIds.has(ev.userId));
    const athleteBodyComps = bodyCompRecords.filter(bc => athleteIds.has(bc.userId));

    // Distinct months available across evaluations + body comps + current month
    const monthSet = new Set<string>([currentMonthKey]);
    athleteEvaluations.forEach(ev => {
      const ym = ev.evaluationDate?.slice(0, 7);
      if (ym && /^\d{4}-\d{2}$/.test(ym)) monthSet.add(ym);
    });
    athleteBodyComps.forEach(bc => {
      const ym = bc.recordedAt?.slice(0, 7);
      if (ym && /^\d{4}-\d{2}$/.test(ym)) monthSet.add(ym);
    });
    const availableMonthsDesc = Array.from(monthSet).sort((a, b) => b.localeCompare(a));

    const periodStartMonth =
      analyticsPeriod === 'last_3m'
        ? shiftYearMonth(currentMonthKey, -2)
        : analyticsPeriod === 'last_6m'
        ? shiftYearMonth(currentMonthKey, -5)
        : /^\d{4}-\d{2}$/.test(analyticsPeriod)
        ? analyticsPeriod
        : '';

    const matchesPeriod = (dateStr?: string): boolean => {
      if (!dateStr) return false;
      const ym = dateStr.slice(0, 7);
      if (analyticsPeriod === 'all') return true;
      if (analyticsPeriod === 'last_3m' || analyticsPeriod === 'last_6m') {
        return ym >= periodStartMonth && ym <= currentMonthKey;
      }
      return ym === analyticsPeriod;
    };

    const periodEvaluations = athleteEvaluations.filter(ev => matchesPeriod(ev.evaluationDate));
    const periodBodyComps = athleteBodyComps.filter(bc => matchesPeriod(bc.recordedAt));

    // 1. Membresías & Retención (estado vigente actual)
    const activeCount = athletes.filter(a => a.membership?.status === 'active').length;
    const expiringSoonCount = athletes.filter(a => a.membership?.status === 'expiring_soon').length;
    const suspendedCount = athletes.filter(a => a.membership?.status === 'suspended').length;
    const expiredCount = athletes.filter(a => a.membership?.status === 'expired' || a.membership?.status === 'canceled').length;
    const retentionRate = totalAthletes > 0 ? Math.round(((activeCount + expiringSoonCount) / totalAthletes) * 100) : 0;

    // Desglose por día de corte
    const cutoff5 = athletes.filter(a => (a.membership?.billingDayOfMonth || 15) === 5);
    const cutoff15 = athletes.filter(a => (a.membership?.billingDayOfMonth || 15) === 15);
    const cutoff20 = athletes.filter(a => (a.membership?.billingDayOfMonth || 15) === 20);
    const cutoff30 = athletes.filter(a => (a.membership?.billingDayOfMonth || 15) === 30);

    // 2. Evaluaciones Físicas Oficiales dentro del periodo seleccionado
    const athleteEvalMap = new Map<string, PhysicalEvaluationRecord[]>();
    athletes.forEach(a => athleteEvalMap.set(a.id, []));
    periodEvaluations.forEach(ev => {
      if (athleteEvalMap.has(ev.userId)) {
        athleteEvalMap.get(ev.userId)!.push(ev);
      }
    });

    let evaluatedAthletesCount = 0;
    let totalEvaluationsLogged = 0;
    let latestBoxEvalDate = '';

    // Promedios 1RM del Box (último valor válido por ejercicio de cada atleta dentro del periodo)
    let squatSum = 0, squatCount = 0;
    let deadliftSum = 0, deadliftCount = 0;
    let hipThrustSum = 0, hipThrustCount = 0;
    let pressSum = 0, pressCount = 0;
    let rowSum = 0, rowCount = 0;

    athleteEvalMap.forEach((evalList) => {
      if (evalList.length > 0) {
        evaluatedAthletesCount++;
        totalEvaluationsLogged += evalList.length;
        evalList.sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate));
        const latest = evalList[0];
        if (!latestBoxEvalDate || latest.evaluationDate > latestBoxEvalDate) {
          latestBoxEvalDate = latest.evaluationDate;
        }

        const latestByExercise = new Map<string, number>();
        for (const ev of evalList) {
          for (const sr of ev.strengthRecords || []) {
            if (latestByExercise.has(sr.exerciseId)) continue;
            const kg = getEffectiveStrength1RMKg(sr);
            if (sr.status !== 'na' && sr.status !== 'np' && kg > 0) {
              latestByExercise.set(sr.exerciseId, kg);
            }
          }
        }

        if (latestByExercise.has('squats')) { squatSum += latestByExercise.get('squats')!; squatCount++; }
        if (latestByExercise.has('deadlift')) { deadliftSum += latestByExercise.get('deadlift')!; deadliftCount++; }
        if (latestByExercise.has('hip_thrust')) { hipThrustSum += latestByExercise.get('hip_thrust')!; hipThrustCount++; }
        if (latestByExercise.has('horizontal_press')) { pressSum += latestByExercise.get('horizontal_press')!; pressCount++; }
        if (latestByExercise.has('pullups_or_rows')) { rowSum += latestByExercise.get('pullups_or_rows')!; rowCount++; }
      }
    });

    const evaluationCoveragePercent = totalAthletes > 0 ? Math.round((evaluatedAthletesCount / totalAthletes) * 100) : 0;
    const pendingEvaluationCount = totalAthletes - evaluatedAthletesCount;

    // 3. Composición Corporal (Báscula Renpho Bioimpedancia)
    const allBodyMap = new Map<string, BodyCompositionRecord[]>();
    athletes.forEach(a => allBodyMap.set(a.id, []));
    athleteBodyComps.forEach(bc => {
      if (allBodyMap.has(bc.userId)) {
        allBodyMap.get(bc.userId)!.push(bc);
      }
    });

    let athletesWithBodyRecords = 0;
    let athletesWithMultipleWeighIns = 0;
    let totalFatDelta = 0;
    let totalMuscleDelta = 0;
    let totalWeightDelta = 0;
    let fatImprovedCount = 0;
    let muscleGainedCount = 0;

    let currentFatSum = 0;
    let currentFatCount = 0;
    let currentWeightSum = 0;
    let currentWeightCount = 0;

    interface AthleteBodyEvolution {
      athlete: UserProfile;
      initialRecord: BodyCompositionRecord;
      latestRecord: BodyCompositionRecord;
      fatDelta: number;
      muscleDelta: number;
      weightDelta: number;
      recordsCount: number;
    }

    const bodyEvolutionList: AthleteBodyEvolution[] = [];

    athletes.forEach(a => {
      const allRecords = [...(allBodyMap.get(a.id) || [])].sort((r1, r2) => r1.recordedAt.localeCompare(r2.recordedAt));
      const periodRecords = analyticsPeriod === 'all'
        ? allRecords
        : allRecords.filter(r => matchesPeriod(r.recordedAt));

      if (periodRecords.length > 0) {
        athletesWithBodyRecords++;
        const latest = periodRecords[periodRecords.length - 1];

        currentFatSum += latest.bodyFatPercent;
        currentFatCount++;
        currentWeightSum += latest.weightKg;
        currentWeightCount++;

        // Para comparar progreso en un periodo (mes/trimestre), usamos el primer pesaje del periodo
        // o, si solo hay 1 pesaje en el periodo, el último pesaje previo como línea base.
        let baseline: BodyCompositionRecord | null = null;
        if (periodRecords.length >= 2) {
          baseline = periodRecords[0];
        } else if (analyticsPeriod !== 'all' && periodStartMonth) {
          const priorRecords = allRecords.filter(r => r.recordedAt.slice(0, 7) < periodStartMonth);
          if (priorRecords.length > 0) {
            baseline = priorRecords[priorRecords.length - 1];
          }
        }

        if (baseline) {
          athletesWithMultipleWeighIns++;
          const fatDelta = parseFloat((latest.bodyFatPercent - baseline.bodyFatPercent).toFixed(1));
          const muscleDelta = parseFloat((latest.muscleMassPercent - baseline.muscleMassPercent).toFixed(1));
          const weightDelta = parseFloat((latest.weightKg - baseline.weightKg).toFixed(1));

          totalFatDelta += fatDelta;
          totalMuscleDelta += muscleDelta;
          totalWeightDelta += weightDelta;

          if (fatDelta < 0) fatImprovedCount++;
          if (muscleDelta > 0) muscleGainedCount++;

          bodyEvolutionList.push({
            athlete: a,
            initialRecord: baseline,
            latestRecord: latest,
            fatDelta,
            muscleDelta,
            weightDelta,
            recordsCount: periodRecords.length,
          });
        }
      }
    });

    const avgFatChange = athletesWithMultipleWeighIns > 0 ? parseFloat((totalFatDelta / athletesWithMultipleWeighIns).toFixed(1)) : 0;
    const avgMuscleChange = athletesWithMultipleWeighIns > 0 ? parseFloat((totalMuscleDelta / athletesWithMultipleWeighIns).toFixed(1)) : 0;
    const avgWeightChange = athletesWithMultipleWeighIns > 0 ? parseFloat((totalWeightDelta / athletesWithMultipleWeighIns).toFixed(1)) : 0;
    const avgCurrentFat = currentFatCount > 0 ? parseFloat((currentFatSum / currentFatCount).toFixed(1)) : 0;
    const avgCurrentWeight = currentWeightCount > 0 ? parseFloat((currentWeightSum / currentWeightCount).toFixed(1)) : 0;
    const percentFatImproved = athletesWithMultipleWeighIns > 0 ? Math.round((fatImprovedCount / athletesWithMultipleWeighIns) * 100) : 0;

    // 4. Comparativa Mensual Global (mes a mes)
    const availableMonthsAsc = [...availableMonthsDesc].reverse();
    interface MonthlyBoxSummary {
      month: string;
      label: string;
      evaluatedCount: number;
      strengthCount: number;
      enduranceCount: number;
      weighedCount: number;
      coveragePercent: number;
      avgBodyFat: number | null;
      avgWeight: number | null;
      avgStrengthLiftKg: number | null;
      fatDeltaVsPrev: number | null;
      strengthDeltaVsPrev: number | null;
      avg1RM: { squats: number; deadlift: number; hipThrust: number; press: number; row: number };
    }

    const monthlySummariesAsc: MonthlyBoxSummary[] = [];
    let prevAvgFat: number | null = null;
    let prevAvgStrength: number | null = null;

    availableMonthsAsc.forEach((ym) => {
      const mEvals = athleteEvaluations.filter(ev => ev.evaluationDate.slice(0, 7) === ym);
      const mBody = athleteBodyComps.filter(bc => bc.recordedAt.slice(0, 7) === ym);

      const evalUsers = new Set<string>();
      const strengthUsers = new Set<string>();
      const enduranceUsers = new Set<string>();
      const perAthleteEx = new Map<string, Map<string, number>>();

      // Sort desc so first encountered exercise per athlete is latest in that month
      [...mEvals]
        .sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate))
        .forEach(ev => {
          evalUsers.add(ev.userId);
          if (isStrengthCompletedEval(ev)) strengthUsers.add(ev.userId);
          if (isCooperCompletedEval(ev) || isEnduranceCompletedEval(ev)) enduranceUsers.add(ev.userId);
          if (!perAthleteEx.has(ev.userId)) perAthleteEx.set(ev.userId, new Map());
          const exMap = perAthleteEx.get(ev.userId)!;
          (ev.strengthRecords || []).forEach(sr => {
            if (exMap.has(sr.exerciseId)) return;
            const kg = getEffectiveStrength1RMKg(sr);
            if (sr.status !== 'na' && sr.status !== 'np' && kg > 0) {
              exMap.set(sr.exerciseId, kg);
            }
          });
        });

      const sums = { squats: 0, deadlift: 0, hip_thrust: 0, horizontal_press: 0, pullups_or_rows: 0 };
      const counts = { squats: 0, deadlift: 0, hip_thrust: 0, horizontal_press: 0, pullups_or_rows: 0 };
      let allLiftSum = 0;
      let allLiftCount = 0;

      perAthleteEx.forEach(exMap => {
        exMap.forEach((kg, exId) => {
          allLiftSum += kg;
          allLiftCount++;
          if (exId in sums) {
            const k = exId as keyof typeof sums;
            sums[k] += kg;
            counts[k]++;
          }
        });
      });

      const latestBodyByAthlete = new Map<string, BodyCompositionRecord>();
      [...mBody]
        .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
        .forEach(bc => latestBodyByAthlete.set(bc.userId, bc));

      let fatSum = 0, wSum = 0;
      latestBodyByAthlete.forEach(bc => {
        fatSum += bc.bodyFatPercent;
        wSum += bc.weightKg;
      });
      const weighedCount = latestBodyByAthlete.size;
      const avgBodyFat = weighedCount > 0 ? parseFloat((fatSum / weighedCount).toFixed(1)) : null;
      const avgWeight = weighedCount > 0 ? parseFloat((wSum / weighedCount).toFixed(1)) : null;
      const avgStrengthLiftKg = allLiftCount > 0 ? Math.round(allLiftSum / allLiftCount) : null;

      const fatDeltaVsPrev = avgBodyFat !== null && prevAvgFat !== null
        ? parseFloat((avgBodyFat - prevAvgFat).toFixed(1))
        : null;
      const strengthDeltaVsPrev = avgStrengthLiftKg !== null && prevAvgStrength !== null
        ? Math.round(avgStrengthLiftKg - prevAvgStrength)
        : null;

      if (avgBodyFat !== null) prevAvgFat = avgBodyFat;
      if (avgStrengthLiftKg !== null) prevAvgStrength = avgStrengthLiftKg;

      monthlySummariesAsc.push({
        month: ym,
        label: formatYearMonthLabel(ym),
        evaluatedCount: evalUsers.size,
        strengthCount: strengthUsers.size,
        enduranceCount: enduranceUsers.size,
        weighedCount,
        coveragePercent: totalAthletes > 0 ? Math.round((evalUsers.size / totalAthletes) * 100) : 0,
        avgBodyFat,
        avgWeight,
        avgStrengthLiftKg,
        fatDeltaVsPrev,
        strengthDeltaVsPrev,
        avg1RM: {
          squats: counts.squats > 0 ? Math.round(sums.squats / counts.squats) : 0,
          deadlift: counts.deadlift > 0 ? Math.round(sums.deadlift / counts.deadlift) : 0,
          hipThrust: counts.hip_thrust > 0 ? Math.round(sums.hip_thrust / counts.hip_thrust) : 0,
          press: counts.horizontal_press > 0 ? Math.round(sums.horizontal_press / counts.horizontal_press) : 0,
          row: counts.pullups_or_rows > 0 ? Math.round(sums.pullups_or_rows / counts.pullups_or_rows) : 0,
        },
      });
    });

    const monthlyComparison = [...monthlySummariesAsc].reverse();

    // 5. Pendientes del mes en curso (para filtro rápido en Staff)
    const curMonthEvals = athleteEvaluations.filter(ev => ev.evaluationDate.slice(0, 7) === currentMonthKey);
    const curMonthBody = athleteBodyComps.filter(bc => bc.recordedAt.slice(0, 7) === currentMonthKey);
    let pendingMonthAnyCount = 0;
    let pendingMonthStrengthCount = 0;
    let pendingMonthEnduranceCount = 0;
    let pendingMonthBodyCount = 0;

    athletes.forEach(a => {
      const aEvals = curMonthEvals.filter(ev => ev.userId === a.id);
      if (aEvals.length === 0) pendingMonthAnyCount++;
      if (!aEvals.some(ev => isStrengthCompletedEval(ev))) pendingMonthStrengthCount++;
      if (!aEvals.some(ev => isCooperCompletedEval(ev) || isEnduranceCompletedEval(ev))) pendingMonthEnduranceCount++;
      if (!curMonthBody.some(bc => bc.userId === a.id)) pendingMonthBodyCount++;
    });

    return {
      totalAthletes,
      activeCount,
      expiringSoonCount,
      suspendedCount,
      expiredCount,
      retentionRate,
      cutoffBreakdown: {
        cutoff5: cutoff5.length,
        cutoff15: cutoff15.length,
        cutoff20: cutoff20.length,
        cutoff30: cutoff30.length,
      },
      evaluatedAthletesCount,
      pendingEvaluationCount,
      evaluationCoveragePercent,
      totalEvaluationsLogged,
      latestBoxEvalDate,
      avg1RM: {
        squats: squatCount > 0 ? Math.round(squatSum / squatCount) : 0,
        deadlift: deadliftCount > 0 ? Math.round(deadliftSum / deadliftCount) : 0,
        hipThrust: hipThrustCount > 0 ? Math.round(hipThrustSum / hipThrustCount) : 0,
        press: pressCount > 0 ? Math.round(pressSum / pressCount) : 0,
        row: rowCount > 0 ? Math.round(rowSum / rowCount) : 0,
      },
      athletesWithBodyRecords,
      athletesWithMultipleWeighIns,
      avgFatChange,
      avgMuscleChange,
      avgWeightChange,
      avgCurrentFat,
      avgCurrentWeight,
      fatImprovedCount,
      muscleGainedCount,
      percentFatImproved,
      bodyEvolutionList,
      availableMonthsDesc,
      monthlyComparison,
      pendingMonthAnyCount,
      pendingMonthStrengthCount,
      pendingMonthEnduranceCount,
      pendingMonthBodyCount,
    };
  }, [users, evaluations, bodyCompRecords, analyticsPeriod, currentMonthKey]);

  const dueSoonAthletes = users.filter(u => u.role === 'athlete' && isExpiringInNext3Days(u));

  const filteredAthletes = users.filter(u => {
    if (u.role !== 'athlete') return false;
    const matchesSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (u.username && u.username.toLowerCase().includes(searchQuery.toLowerCase()));
    if (!matchesSearch) return false;

    // Filtro por código de color o vencimiento
    if (colorFilter === 'due_soon' && !isExpiringInNext3Days(u)) return false;
    if (typeof colorFilter === 'number') {
      if (colorFilter === 0) {
        const isNoCutoff = (
          u.membership?.billingDayOfMonth === 0 || 
          u.membership?.expiryDate === 'Permanente' ||
          u.membership?.planName === 'Familia & Amigos (Sin Corte)' ||
          u.membership?.planName === 'Cortesía / Beca (Sin Corte)'
        );
        if (!isNoCutoff) return false;
      } else {
        const day = u.membership?.billingDayOfMonth ?? 15;
        if (day !== colorFilter || u.membership?.billingDayOfMonth === 0) return false;
      }
    }

    // Filtro por estado de evaluación física y pesaje (histórico o mes en curso)
    if (evalStatusFilter === 'evaluated') {
      const hasEval = evaluations.some(e => e.userId === u.id);
      if (!hasEval) return false;
    } else if (evalStatusFilter === 'pending_eval') {
      const hasEval = evaluations.some(e => e.userId === u.id);
      if (hasEval) return false;
    } else if (evalStatusFilter === 'with_body') {
      const hasBody = bodyCompRecords.some(b => b.userId === u.id);
      if (!hasBody) return false;
    } else if (evalStatusFilter === 'pending_body') {
      const hasBody = bodyCompRecords.some(b => b.userId === u.id);
      if (hasBody) return false;
    } else if (evalStatusFilter === 'pending_month_any') {
      const hasMonthEval = evaluations.some(e => e.userId === u.id && e.evaluationDate.slice(0, 7) === currentMonthKey);
      if (hasMonthEval) return false;
    } else if (evalStatusFilter === 'pending_month_strength') {
      const hasMonthStrength = evaluations.some(
        e => e.userId === u.id && e.evaluationDate.slice(0, 7) === currentMonthKey && isStrengthCompletedEval(e)
      );
      if (hasMonthStrength) return false;
    } else if (evalStatusFilter === 'pending_month_endurance') {
      const hasMonthEndurance = evaluations.some(
        e =>
          e.userId === u.id &&
          e.evaluationDate.slice(0, 7) === currentMonthKey &&
          (isCooperCompletedEval(e) || isEnduranceCompletedEval(e))
      );
      if (hasMonthEndurance) return false;
    } else if (evalStatusFilter === 'pending_month_body') {
      const hasMonthBody = bodyCompRecords.some(b => b.userId === u.id && b.recordedAt.slice(0, 7) === currentMonthKey);
      if (hasMonthBody) return false;
    }

    return true;
  });

  const handleSendBatchReminderToDueSoon = () => {
    if (dueSoonAthletes.length === 0) return;
    setIsBatchSending(true);
    
    if (onSendBatchNotification) {
      dueSoonAthletes.forEach(athlete => {
        const billingDay = athlete.membership?.billingDayOfMonth || 15;
        const title = 'Recordatorio de Renovación Kinetix';
        const body = `Hola ${athlete.name.split(' ')[0]}, tu fecha de corte mensual (Día ${billingDay}) vence en los próximos días. Acércate a recepción o contacta a tu coach para renovar tu membresía y continuar sin interrupciones.`;
        onSendBatchNotification(title, body, [athlete.id]);
      });
    }

    setIsBatchSending(false);
    setBatchSentSuccess(true);
    setTimeout(() => setBatchSentSuccess(false), 4000);
  };

  // Calculate next date helper based on day of month
  const calculateNextExpiryFromDay = (day: number): string => {
    const now = new Date();
    const currentDay = now.getDate();
    const nextMonth = currentDay >= day ? now.getMonth() + 1 : now.getMonth();
    const d = new Date(now.getFullYear(), nextMonth, day);
    return d.toISOString().slice(0, 10);
  };

  // Global evaluation date handlers
  const handleUpdateGlobalEvalDate = (newDate: string) => {
    setGlobalEvalDate(newDate);
    localStorage.setItem('kinetix_global_eval_date', newDate);
    setExpressDate(newDate);
  };

  const handleBroadcastGlobalDate = () => {
    if (!onSendBatchNotification) return;
    const athletes = users.filter(u => u.role === 'athlete');
    if (athletes.length === 0) return;

    let dateStr = globalEvalDate;
    try {
      const [year, month, day] = globalEvalDate.split('-').map(Number);
      const dateObj = new Date(year, (month || 1) - 1, day || 1, 12, 0, 0);
      dateStr = dateObj.toLocaleDateString('es-MX', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      dateStr = globalEvalDate;
    }

    onSendBatchNotification(
      '📅 Ciclo Oficial de Pruebas Físicas Kinetix',
      `¡Atención atletas Kinetix! La fecha programada para el ciclo oficial de evaluaciones de fuerza y resistencia es el próximo ${dateStr}. ¡Prepárense para superar sus récords personales (PRs)!`,
      athletes.map(a => a.id)
    );

    setGlobalDateNotifiedSuccess(true);
    setTimeout(() => setGlobalDateNotifiedSuccess(false), 4500);
  };

  // Quick full evaluation correction / edit handlers
  const populateQuickEditFields = (
    targetUserId: string,
    targetDate: string,
    bindEvalId: string | null,
    explicitRecord?: PhysicalEvaluationRecord | null
  ) => {
    const userEvals = evaluations.filter(e => e.userId === targetUserId);
    const sorted = [...userEvals].sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate));
    const baseEval = explicitRecord ?? sorted[0] ?? null;

    const zeroWeights = {
      squats: { weightKg: 0, status: 'completed' as EvaluationStatus, reason: '' },
      deadlift: { weightKg: 0, status: 'completed' as EvaluationStatus, reason: '' },
      hip_thrust: { weightKg: 0, status: 'completed' as EvaluationStatus, reason: '' },
      horizontal_press: { weightKg: 0, status: 'completed' as EvaluationStatus, reason: '' },
      pullups_or_rows: { weightKg: 0, type: 'remo' as 'remo' | 'dominadas', status: 'completed' as EvaluationStatus, reason: '' },
    };

    const isAerobicOmitted = (ev?: PhysicalEvaluationRecord | null) =>
      Boolean(ev?.cooperTest?.sessionOmitted || ev?.cooperTest?.statusReason === 'Jornada Solo Fuerza 1RM');

    setQuickEditExistingEvalId(bindEvalId);
    setQuickEditEvalDate(targetDate);

    if (baseEval) {
      const detectedMode: 'full' | 'endurance_only' | 'strength_only' = !bindEvalId
        ? 'full'
        : isAerobicOmitted(baseEval)
        ? 'strength_only'
        : (!baseEval.strengthRecords || baseEval.strengthRecords.length === 0)
        ? 'endurance_only'
        : 'full';
      setQuickSessionMode(detectedMode);

      const aerobicSource = isAerobicOmitted(baseEval)
        ? (sorted.find(e => !isAerobicOmitted(e)) || null)
        : baseEval;
      const strengthSource = (!baseEval.strengthRecords || baseEval.strengthRecords.length === 0)
        ? (sorted.find(e => (e.strengthRecords?.length || 0) > 0) || null)
        : baseEval;

      // Resistencia
      const endRec = aerobicSource?.enduranceTest;
      setQuickEnduranceStatus(endRec?.status || 'completed');
      setQuickEnduranceReason(endRec?.statusReason || '');
      setQuickEnduranceDifficulty(endRec?.difficultyLevel || 'Intermedio');
      const totalSec = typeof endRec?.timeSeconds === 'number' ? endRec.timeSeconds : 0;
      setQuickEnduranceMinutes(Math.floor(totalSec / 60));
      setQuickEnduranceSeconds(totalSec % 60);

      // Cooper
      const coopRec = aerobicSource?.cooperTest;
      setQuickCooperStatus(coopRec?.status || 'completed');
      setQuickCooperReason(coopRec?.statusReason || '');
      setQuickCooperLevel(coopRec?.navetteLevelNumber || coopRec?.levelNumber || 3);
      const isLaps = coopRec?.variant === 'laps' || (typeof coopRec?.lapsCount === 'number' && coopRec.lapsCount > 0) || coopRec?.notes?.includes('vueltas') || coopRec?.level?.toLowerCase().includes('cooper 2') || false;
      setQuickCooperMode(isLaps ? 'laps' : 'normal');
      if (isLaps) {
        const matchLaps = coopRec?.notes?.match(/([\d.]+)\s*vueltas/);
        const lapsVal = coopRec?.lapsCount || (matchLaps ? parseFloat(matchLaps[1]) : 0);
        setQuickCooperLaps(lapsVal);
        const trk = coopRec?.lapLocation === 'inside' || coopRec?.notes?.includes('adentro') || coopRec?.notes?.includes('Caminadora') ? 'adentro' : 'afuera';
        setQuickCooperTrackType(trk);
        const metersPerLapVal = coopRec?.metersPerLap || (trk === 'afuera' ? 400 : 250);
        setQuickCooperMetersPerLap(metersPerLapVal);
        setQuickCooperDistance(coopRec?.distanceMeters || Math.round(lapsVal * metersPerLapVal));
      } else {
        setQuickCooperDistance(coopRec?.distanceMeters || 0);
      }

      // Notas: si es nueva evaluación, iniciar limpio; si se edita registro existente, conservar notas reales
      const rawPastNotes = bindEvalId ? (baseEval.generalCoachNotes || '') : '';
      const isAuto = rawPastNotes.includes('Pesos corregidos') || 
                     rawPastNotes.includes('Evaluación actualizada') || 
                     rawPastNotes.includes('Evaluación registrada') || 
                     rawPastNotes.includes('NA General') || 
                     rawPastNotes.startsWith('Marca Express');
      setQuickCoachNotes(isAuto ? '' : rawPastNotes);

      // Fuerza: cargar pesos reales previos como referencia
      const recs = strengthSource?.strengthRecords || [];
      const sq = recs.find(r => r.exerciseId === 'squats');
      const dl = recs.find(r => r.exerciseId === 'deadlift');
      const ht = recs.find(r => r.exerciseId === 'hip_thrust');
      const hp = recs.find(r => r.exerciseId === 'horizontal_press');
      const rw = recs.find(r => r.exerciseId === 'pullups_or_rows');

      setQuickWeights({
        squats: {
          weightKg: sq && sq.status === 'completed' && sq.weightKg > 0 ? sq.weightKg : 0,
          status: sq?.status || 'completed',
          reason: sq?.statusReason || '',
        },
        deadlift: {
          weightKg: dl && dl.status === 'completed' && dl.weightKg > 0 ? dl.weightKg : 0,
          status: dl?.status || 'completed',
          reason: dl?.statusReason || '',
        },
        hip_thrust: {
          weightKg: ht && ht.status === 'completed' && ht.weightKg > 0 ? ht.weightKg : 0,
          status: ht?.status || 'completed',
          reason: ht?.statusReason || '',
        },
        horizontal_press: {
          weightKg: hp && hp.status === 'completed' && hp.weightKg > 0 ? hp.weightKg : 0,
          status: hp?.status || 'completed',
          reason: hp?.statusReason || '',
        },
        pullups_or_rows: {
          weightKg: rw && rw.status === 'completed' && rw.weightKg > 0 ? rw.weightKg : 0,
          type: (rw?.exerciseType === 'dominadas' ? 'dominadas' : 'remo'),
          status: rw?.status || 'completed',
          reason: rw?.statusReason || '',
        },
      });
      setQuickEditTab(detectedMode === 'strength_only' ? 'strength' : 'aerobic');
      setQuickCustomNAReason(bindEvalId ? (baseEval.cooperTest?.statusReason || '') : '');
    } else {
      setQuickSessionMode('full');
      setQuickEnduranceStatus('completed');
      setQuickEnduranceReason('');
      setQuickEnduranceMinutes(0);
      setQuickEnduranceSeconds(0);
      setQuickEnduranceDifficulty('Intermedio');
      setQuickCooperStatus('completed');
      setQuickCooperReason('');
      setQuickCooperMode('normal');
      setQuickCooperLevel(3);
      setQuickCooperDistance(0);
      setQuickCooperLaps(0);
      setQuickCooperTrackType('afuera');
      setQuickCooperMetersPerLap(400);
      setQuickCoachNotes('');
      setQuickWeights(zeroWeights);
      setQuickEditTab('aerobic');
      setQuickCustomNAReason('');
    }
  };

  const handleQuickEditDateChange = (newDate: string) => {
    if (!athleteToEditWeights) {
      setQuickEditEvalDate(newDate);
      return;
    }
    const exactMatch = evaluations.find(e => e.userId === athleteToEditWeights.id && e.evaluationDate === newDate);
    if (exactMatch) {
      populateQuickEditFields(athleteToEditWeights.id, newDate, exactMatch.id, exactMatch);
    } else {
      setQuickEditEvalDate(newDate);
      setQuickEditExistingEvalId(null);
    }
  };

  const handleOpenQuickEditWeights = (targetUser: UserProfile) => {
    const userEvals = evaluations.filter(e => e.userId === targetUser.id);
    const sorted = [...userEvals].sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate));
    const latest = sorted[0] || null;
    const todayStr = getLocalTodayStr();
    const cycleDate = getEffectiveCycleDate(globalEvalDate);
    setQuickEditLatestEval(latest);

    // Si la última evaluación es de un mes anterior (ej. septiembre mientras hoy es noviembre),
    // abrir en modo "Nueva Evaluación" con la fecha del ciclo actual (noviembre) y precarga de marcas previas.
    if (latest) {
      const isCurrentMonth = latest.evaluationDate.slice(0, 7) >= todayStr.slice(0, 7);
      if (isCurrentMonth) {
        populateQuickEditFields(targetUser.id, latest.evaluationDate, latest.id, latest);
      } else {
        populateQuickEditFields(targetUser.id, cycleDate, null, latest);
      }
    } else {
      populateQuickEditFields(targetUser.id, cycleDate, null, null);
    }

    setAthleteToEditWeights(targetUser);
    setQuickEditSuccess(false);
  };

  const handleSaveQuickEditWeights = () => {
    if (!athleteToEditWeights) return;

    const strengthRecords: StrengthMaxRecord[] = quickSessionMode === 'endurance_only' ? [] : [
      {
        exerciseId: 'squats',
        exerciseName: 'Sentadillas',
        weightKg: quickWeights.squats.status === 'completed' ? quickWeights.squats.weightKg : 0,
        reps: quickWeights.squats.status === 'completed' ? 1 : 0,
        estimated1RMKg: quickWeights.squats.status === 'completed' ? quickWeights.squats.weightKg : 0,
        weightUnit: 'kg',
        status: quickWeights.squats.status,
        statusReason: quickWeights.squats.reason || undefined,
      },
      {
        exerciseId: 'deadlift',
        exerciseName: 'Peso Muerto',
        weightKg: quickWeights.deadlift.status === 'completed' ? quickWeights.deadlift.weightKg : 0,
        reps: quickWeights.deadlift.status === 'completed' ? 1 : 0,
        estimated1RMKg: quickWeights.deadlift.status === 'completed' ? quickWeights.deadlift.weightKg : 0,
        weightUnit: 'kg',
        status: quickWeights.deadlift.status,
        statusReason: quickWeights.deadlift.reason || undefined,
      },
      {
        exerciseId: 'hip_thrust',
        exerciseName: 'Hip Thrust',
        weightKg: quickWeights.hip_thrust.status === 'completed' ? quickWeights.hip_thrust.weightKg : 0,
        reps: quickWeights.hip_thrust.status === 'completed' ? 1 : 0,
        estimated1RMKg: quickWeights.hip_thrust.status === 'completed' ? quickWeights.hip_thrust.weightKg : 0,
        weightUnit: 'kg',
        status: quickWeights.hip_thrust.status,
        statusReason: quickWeights.hip_thrust.reason || undefined,
      },
      {
        exerciseId: 'horizontal_press',
        exerciseName: 'Press Horizontal',
        weightKg: quickWeights.horizontal_press.status === 'completed' ? quickWeights.horizontal_press.weightKg : 0,
        reps: quickWeights.horizontal_press.status === 'completed' ? 1 : 0,
        estimated1RMKg: quickWeights.horizontal_press.status === 'completed' ? quickWeights.horizontal_press.weightKg : 0,
        weightUnit: 'kg',
        status: quickWeights.horizontal_press.status,
        statusReason: quickWeights.horizontal_press.reason || undefined,
      },
      {
        exerciseId: 'pullups_or_rows',
        exerciseName: quickWeights.pullups_or_rows.type === 'remo' ? 'Remo con Barra' : 'Dominadas (Pull-ups)',
        exerciseType: quickWeights.pullups_or_rows.type,
        weightKg: quickWeights.pullups_or_rows.status === 'completed' ? quickWeights.pullups_or_rows.weightKg : 0,
        reps: quickWeights.pullups_or_rows.status === 'completed' ? 1 : 0,
        estimated1RMKg: quickWeights.pullups_or_rows.status === 'completed' ? quickWeights.pullups_or_rows.weightKg : 0,
        weightUnit: 'kg',
        status: quickWeights.pullups_or_rows.status,
        statusReason: quickWeights.pullups_or_rows.reason || undefined,
      },
    ];

    const totalEnduranceSec = quickEnduranceMinutes * 60 + quickEnduranceSeconds;
    const formattedEndurance = `${quickEnduranceMinutes.toString().padStart(2, '0')}:${quickEnduranceSeconds.toString().padStart(2, '0')} min`;

    const enduranceTestRecord: EnduranceTimeTestRecord = quickSessionMode === 'strength_only'
      ? {
          sessionOmitted: true,
          name: 'Resistencia omitida (Solo Fuerza 1RM)',
          result: 'Omitido',
          timeSeconds: 0,
          scoreScoreLevel: 'Exento',
          status: 'na',
          statusReason: 'Jornada Solo Fuerza 1RM',
        }
      : {
          name: 'Resistencia Funcional',
          result: quickEnduranceStatus === 'completed' ? formattedEndurance : (quickEnduranceStatus === 'na' ? 'NA' : 'NP'),
          timeSeconds: quickEnduranceStatus === 'completed' ? totalEnduranceSec : 0,
          scoreScoreLevel: quickEnduranceDifficulty === 'Avanzado' ? 'Avanzado' : quickEnduranceDifficulty === 'Principiante' ? 'Básico' : 'Intermedio',
          difficultyLevel: quickEnduranceStatus === 'completed' ? quickEnduranceDifficulty : undefined,
          status: quickEnduranceStatus,
          statusReason: quickEnduranceReason || undefined,
        };

    const isCooper2 = quickCooperMode === 'laps';
    const cooperTestRecord: CooperTestRecord = quickSessionMode === 'strength_only'
      ? {
          sessionOmitted: true,
          level: 'No evaluado (Solo Fuerza 1RM)',
          levelNumber: 0,
          variant: 'standard',
          distanceMeters: 0,
          estimatedVo2Max: 0,
          targetZoneRecommendation: 'Control de fuerza máxima 1RM',
          description: 'Jornada enfocada exclusivamente en Fuerza Máxima 1RM. Se conservan los registros aeróbicos previos.',
          status: 'na',
          statusReason: 'Jornada Solo Fuerza 1RM',
          notes: 'Jornada Solo Fuerza 1RM (Aeróbico omitido)',
        }
      : {
          level: quickCooperStatus === 'completed' 
            ? (isCooper2 ? `Cooper 2 (${quickCooperLaps} vueltas)` : `Nivel ${quickCooperLevel}`) 
            : (quickCooperStatus === 'na' ? 'NA (No Aplica)' : 'NP (No Presentada)'),
          levelNumber: quickCooperStatus === 'completed' ? (isCooper2 ? 0 : quickCooperLevel) : 0,
          variant: isCooper2 ? 'laps' : 'standard',
          lapLocation: isCooper2 ? (quickCooperTrackType === 'afuera' ? 'outside' : 'inside') : undefined,
          lapsCount: isCooper2 ? quickCooperLaps : undefined,
          metersPerLap: isCooper2 ? quickCooperMetersPerLap : undefined,
          distanceMeters: quickCooperStatus === 'completed' ? quickCooperDistance : 0,
          estimatedVo2Max: quickCooperStatus === 'completed' ? Math.round(((quickCooperDistance - 504.9) / 44.73) * 10) / 10 : 0,
          targetZoneRecommendation: isCooper2 ? 'Capacidad aeróbica funcional por vueltas' : 'Zona 2 y Acondicionamiento funcional',
          description: isCooper2 
            ? `Test Cooper 2 (Por Vueltas): ${quickCooperLaps} vueltas completadas (${quickCooperMetersPerLap}m c/u = ~${quickCooperDistance}m).` 
            : 'Evaluación de capacidad aeróbica oficial Kinetix.',
          status: quickCooperStatus,
          statusReason: quickCooperReason || undefined,
          notes: quickCooperStatus === 'completed' && isCooper2 
            ? `Cooper 2: ${quickCooperLaps} vueltas (~${quickCooperDistance}m, ${quickCooperTrackType === 'afuera' ? 'Afuera' : 'Adentro'} ${quickCooperMetersPerLap}m/v)` 
            : undefined,
        };

    const exactDateEval = evaluations.find(
      e => e.userId === athleteToEditWeights.id && e.evaluationDate === quickEditEvalDate
    );
    const boundEval = quickEditExistingEvalId
      ? evaluations.find(e => e.id === quickEditExistingEvalId)
      : undefined;

    const targetExistingEval = exactDateEval || (boundEval && boundEval.evaluationDate === quickEditEvalDate ? boundEval : undefined);

    if (targetExistingEval && onUpdateEvaluation) {
      const keepExistingStrength =
        quickSessionMode === 'endurance_only' && (targetExistingEval.strengthRecords?.length || 0) > 0;
      const keepExistingAerobic =
        quickSessionMode === 'strength_only' && !isAerobicOmittedEval(targetExistingEval);

      onUpdateEvaluation(targetExistingEval.id, {
        evaluationDate: quickEditEvalDate,
        enduranceTest: keepExistingAerobic ? targetExistingEval.enduranceTest : enduranceTestRecord,
        cooperTest: keepExistingAerobic ? targetExistingEval.cooperTest : cooperTestRecord,
        strengthRecords: keepExistingStrength ? targetExistingEval.strengthRecords : strengthRecords,
        generalCoachNotes: quickCoachNotes.trim(),
      });
    } else if (onAddEvaluation) {
      onAddEvaluation({
        userId: athleteToEditWeights.id,
        evaluationDate: quickEditEvalDate,
        coachId: activeStaff.id,
        coachName: activeStaff.name,
        cooperTest: cooperTestRecord,
        enduranceTest: enduranceTestRecord,
        strengthRecords,
        generalCoachNotes: quickCoachNotes.trim(),
      });
    }

    setQuickEditSuccess(true);
    setTimeout(() => {
      setQuickEditSuccess(false);
      setAthleteToEditWeights(null);
      setQuickEditExistingEvalId(null);
      setQuickEditLatestEval(null);
    }, 1200);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName) {
      setCreateError('Por favor ingresa el nombre del atleta.');
      return;
    }

    // Check duplicate name
    const nameExists = users.some(
      u => u.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (nameExists) {
      setCreateError(`Ya existe un atleta registrado con el nombre "${cleanName}". Por favor agrega un apellido o identificador para evitar perfiles duplicados.`);
      return;
    }

    // Check duplicate username if provided
    const cleanUser = customUsername.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (cleanUser) {
      const userExists = users.some(u => u.username?.toLowerCase() === cleanUser);
      if (userExists) {
        setCreateError(`El nombre de usuario "@${cleanUser}" ya está en uso. Por favor elige otro.`);
        return;
      }
    }

    // Correo opcional: si el alumno no proporciona correo, generamos un identificador interno seguro
    const cleanNameSlug = cleanName.toLowerCase().replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '') || 'atleta';
    const finalEmail = cleanEmail || `${cleanUser || cleanNameSlug}_${Date.now().toString().slice(-4)}@kinetix.fit`;

    // Validar duplicado de correo únicamente si el usuario ingresó un correo real
    if (cleanEmail) {
      const emailExists = users.some(
        u => u.email.trim().toLowerCase() === cleanEmail
      );
      if (emailExists) {
        setCreateError(`El correo "${cleanEmail}" ya está registrado en Kinetix. Cada alumno debe tener un correo único.`);
        return;
      }
    }

    const expiry = calculateNextExpiryFromDay(billingDay);
    const pass = initialPassword.trim() || 'kinetix123';
    const resolvedUsername = cleanUser || cleanName.toLowerCase().split(' ')[0].replace(/[^a-z0-9_]/g, '') || 'usuario';

    const tempAthleteObj: UserProfile = {
      id: `user-${Date.now()}`,
      name: cleanName,
      email: finalEmail,
      username: resolvedUsername,
      role: 'athlete',
      phone: '',
      avatarUrl: '',
      birthDate: '1998-01-01',
      gender,
      heightCm,
      weightUnit: 'kg',
      emergencyContact: {
        name: 'Pendiente',
        phone: 'Pendiente',
        relationship: 'Familiar',
      },
      membership: {
        id: `mem-${Date.now()}`,
        planName,
        status: 'active',
        startDate: new Date().toISOString().split('T')[0],
        expiryDate: expiry,
        monthlyFee: 0,
        currency: 'USD',
        autoRenew: true,
        gracePeriodDays: 5,
        daysUntilExpiry: 30,
        lastPaymentDate: new Date().toISOString().split('T')[0],
        nextPaymentDate: expiry,
        billingDayOfMonth: billingDay,
        paymentReminderSent: false,
      },
      createdAt: new Date().toISOString().split('T')[0],
    };

    onCreateUserByEmail({
      name: cleanName,
      email: finalEmail,
      gender,
      heightCm,
      planName,
      billingDayOfMonth: billingDay,
      expiryDate: expiry,
      password: pass,
      switchToCreatedUser: false, // El dueño / coach se queda en su panel administrativo
      isMinor: createIsMinor,
      tutorName: createIsMinor ? createTutorName.trim() : undefined,
      waiverSignedPhysical: createPhysicalWaiverSigned,
    });

    setCreatedAthleteData({ athlete: tempAthleteObj, password: pass });
    setCreatedSuccessMsg(true);
  };


  // Owner/Coach password updater for athlete
  const handleOwnerUpdatePassword = (newPass: string) => {
    if (!selectedAthleteForPayment || !newPass.trim()) return;
    const clean = newPass.trim();
    try {
      localStorage.setItem(`kinetix_pwd_${selectedAthleteForPayment.id}`, clean);
    } catch {}
    setAthletePassword(clean);
    setNewPasswordForAthlete('');
    setPasswordChangeSuccess(true);
    setTimeout(() => setPasswordChangeSuccess(false), 3000);
  };

  const handleGenerateRandomPassword = () => {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const gen = `kz${randomNum}`;
    handleOwnerUpdatePassword(gen);
  };

  // Toggle quick access directly from list
  const handleQuickToggleAccess = (athlete: UserProfile) => {
    if (!onUpdateUserMembership) return;
    const isCurrentlySuspended = athlete.membership.status === 'suspended';
    const nextStatus: MembershipStatus = isCurrentlySuspended ? 'active' : 'suspended';
    onUpdateUserMembership(
      athlete.id,
      nextStatus,
      athlete.membership.expiryDate,
      athlete.membership.planName,
      athlete.membership.billingDayOfMonth
    );
  };

  // 4 Official Color Codes Data for Easy Rendering
  const OFFICIAL_COLORS = [
    { day: 5, colorName: 'Azul', emoji: '🔵', code: 'blue', desc: 'Pago día 5 de cada mes', btnActive: 'bg-blue-600 text-white border-blue-400 ring-2 ring-blue-500/50', btnInactive: 'bg-neutral-900 text-neutral-300 border-blue-500/30 hover:border-blue-500/60' },
    { day: 15, colorName: 'Rojo', emoji: '🔴', code: 'red', desc: 'Pago día 15 de cada mes', btnActive: 'bg-red-600 text-white border-red-400 ring-2 ring-red-500/50', btnInactive: 'bg-neutral-900 text-neutral-300 border-red-500/30 hover:border-red-500/60' },
    { day: 20, colorName: 'Rosa', emoji: '🌸', code: 'pink', desc: 'Pago día 20 de cada mes', btnActive: 'bg-pink-600 text-white border-pink-400 ring-2 ring-pink-500/50', btnInactive: 'bg-neutral-900 text-neutral-300 border-pink-500/30 hover:border-pink-500/60' },
    { day: 30, colorName: 'Verde', emoji: '🟢', code: 'green', desc: 'Pago día 30 de cada mes', btnActive: 'bg-emerald-600 text-white border-emerald-400 ring-2 ring-emerald-500/50', btnInactive: 'bg-neutral-900 text-neutral-300 border-emerald-500/30 hover:border-emerald-500/60' },
  ];

  return (
    <div className="space-y-4 pb-20 px-3 sm:px-4 pt-2">
      {/* Back to Dashboard Navigation Breadcrumb */}
      {onBackToDashboard && (
        <button
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white px-2.5 py-1 rounded-xl bg-neutral-900 border border-neutral-800 transition-all active:scale-95"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver al Inicio</span>
        </button>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[11px] font-medium text-red-400 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span>Portal del Entrenador · Staff Kinetix</span>
          </span>
          <h2 className="text-xl font-bold text-white font-brand">
            Control de Atletas & Pagos
          </h2>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {onOpenSendNotification && (
            <button
              onClick={onOpenSendNotification}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold shadow-sm transition-all active:scale-95"
              title="Emitir avisos y recordatorios oficiales a los alumnos"
            >
              <Bell className="w-3.5 h-3.5 text-blue-400" />
              <span>Mandar Avisos</span>
            </button>
          )}

          {isOwner && users.some(u => u.role === 'athlete') && onClearDemoAthletes && (
            <button
              onClick={() => {
                if (window.confirm('¿Deseas eliminar los alumnos de prueba y dejar la plataforma limpia únicamente con el Staff oficial (Leslie, Coach Jorge y Gus)?')) {
                  onClearDemoAthletes();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-red-950/70 border border-neutral-700/80 hover:border-red-700/80 text-neutral-300 hover:text-red-300 text-xs font-semibold shadow-sm transition-all active:scale-95"
              title="Eliminar perfiles de prueba y dejar la base de datos limpia"
            >
              <Trash2 className="w-3.5 h-3.5 text-neutral-400" />
              <span>Limpiar Atletas Demo</span>
            </button>
          )}

          {/* BOTÓN PROMINENTE: EVALUAR A TODOS (EVALUACIÓN MASIVA) */}
          <button
            type="button"
            onClick={() => setShowBatchEvaluationGrid(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-extrabold shadow-lg shadow-blue-500/30 active:scale-95 transition-all ring-2 ring-blue-400/40 cursor-pointer"
            title="Abrir Sábana Masiva para registrar las evaluaciones de todos los atletas en una sola vista"
          >
            <FileSpreadsheet className="w-4 h-4 text-white" />
            <span>📊 Evaluar a Todos (Evaluación Masiva)</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenExpressForStaff('single')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 text-xs font-bold shadow-md shadow-amber-500/20 active:scale-95 transition-all"
            title="Registrar una marca de fuerza (Peso Muerto, Sentadilla, etc.) en segundos"
          >
            <Zap className="w-3.5 h-3.5 fill-neutral-950" />
            <span>Evaluar Express ⚡</span>
          </button>

          <button
            onClick={() => setShowExportModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold shadow-sm transition-all active:scale-95"
            title="Exportar datos completos a Excel / CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Exportar a Excel</span>
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold shadow-md shadow-red-500/25 active:scale-95 transition-all"
          >
            <UserPlus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Alta por Email</span>
          </button>
        </div>
      </div>

      {/* Year-End / Prior-Year Staff Archiving Reminder Banner */}
      {!dismissedArchiveBanner && (() => {
        const now = new Date();
        const curYr = String(now.getFullYear());
        const priorCount =
          bodyCompRecords.filter(b => b.recordedAt && b.recordedAt.slice(0, 4) < curYr).length +
          evaluations.filter(e => e.evaluationDate && e.evaluationDate.slice(0, 4) < curYr).length;
        const isYearEnd = now.getMonth() === 11 || now.getMonth() === 0;
        if (priorCount === 0 && !isYearEnd) return null;
        return (
          <div className="p-3 sm:p-4 rounded-2xl bg-amber-950/35 border border-amber-600/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <Archive className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <div className="text-amber-100 leading-snug">
                <strong>Cierre Anual & Optimización de Nube:</strong>{' '}
                {priorCount > 0
                  ? `Detectados ${priorCount} registros de años anteriores a ${curYr}. Descarga el Excel anual y depura historial antiguo sin perder las marcas actuales.`
                  : `Temporada de cierre anual: respalda el Excel de ${curYr} para tus atletas y mantén Supabase siempre ligero.`}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowAnnualArchiveModal(true)}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-neutral-950 font-bold text-[11px] active:scale-95"
              >
                Respaldar y Depurar
              </button>
              <button
                type="button"
                onClick={() => setDismissedArchiveBanner(true)}
                className="p-1.5 rounded-lg text-amber-300/70 hover:text-white"
                title="Ocultar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* SUB-PESTAÑAS DE NAVEGACIÓN RÁPIDA DEL PANEL DE STAFF */}
      {/* ========================================================================= */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-neutral-950 border border-neutral-800 overflow-x-auto shadow-md">
        <button
          type="button"
          onClick={() => setStaffViewSection('athletes')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            staffViewSection === 'athletes'
              ? 'bg-red-600 text-white shadow-md shadow-red-600/30 ring-1 ring-red-400/40'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>👥 Alumnos & Membresías ({users.filter(u => u.role === 'athlete').length})</span>
        </button>

        <button
          type="button"
          onClick={() => setStaffViewSection('analytics')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            staffViewSection === 'analytics'
              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-purple-600/30 ring-1 ring-purple-400/40'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-purple-300" />
          <span>📈 Analíticas & Métricas</span>
        </button>

        <button
          type="button"
          onClick={() => setStaffViewSection('tests')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            staffViewSection === 'tests'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30 ring-1 ring-blue-400/40'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
          <span>📊 Pruebas Físicas & Sábana Masiva</span>
        </button>

        <button
          type="button"
          onClick={() => setStaffViewSection('coaches')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            staffViewSection === 'coaches'
              ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/30 font-extrabold'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>🛡️ Coaches & Dirección ({staffMembers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setStaffViewSection('database')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            staffViewSection === 'database'
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>☁️ Base de Datos & Respaldos</span>
        </button>

        <button
          type="button"
          onClick={() => setStaffViewSection('all')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            staffViewSection === 'all'
              ? 'bg-neutral-800 text-white border border-neutral-700 shadow-sm'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-900'
          }`}
          title="Ver todas las secciones de corrido"
        >
          <span>👁️ Ver Todo</span>
        </button>
      </div>

      {/* SECCIÓN: EQUIPO DE COACHES & DIRECCIÓN */}
      {(staffViewSection === 'coaches' || staffViewSection === 'all') && (
        <>
          {/* COACH'S OWN PERSONAL PROGRESS PANEL (Progreso Personal del Coach en Sesión) */}
          <div className="p-4 rounded-3xl bg-gradient-to-br from-neutral-900 via-neutral-900/90 to-red-950/30 border border-red-900/40 space-y-3 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserAvatar
              name={activeStaff.name}
              avatarUrl={activeStaff.avatarUrl}
              role={activeStaff.role}
              staffRole={activeStaff.staffRole}
              sizeClassName="w-10 h-10"
              textClassName="text-sm"
              className="rounded-2xl border-2 border-red-500/50 shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">{activeStaff.name}</h3>
                <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full shadow-sm ${
                  isOwner ? 'bg-red-600 text-white' : 'bg-amber-600 text-white'
                }`}>
                  {isOwner ? 'Dueño/a · Control Total' : 'Coach / Profe'}
                </span>
              </div>
              <span className="text-[11px] text-neutral-400 font-medium">
                {isOwner 
                  ? 'Acceso total a finanzas, logo, membresías y atletas'
                  : 'Acceso a evaluaciones 1RM, Cooper, pesajes y clases'}
              </span>
            </div>
          </div>

          <button
            onClick={() => onSelectUserToInspect(activeStaff)}
            className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold border border-neutral-700/80 transition-all flex items-center gap-1"
            title="Ver mi panel personal de atleta y entrenador"
          >
            <span>Ver Mi Panel</span>
          </button>
        </div>

        {/* Coach Quick Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-2.5 rounded-2xl bg-neutral-950/80 border border-neutral-800">
            <span className="text-[10px] text-neutral-400 block">Mi Peso Actual</span>
            <span className="text-base font-extrabold text-white font-mono">83.5 kg</span>
            <span className="text-[10px] text-emerald-400 block font-semibold">-1.5kg grasa</span>
          </div>

          <div className="p-2.5 rounded-2xl bg-neutral-950/80 border border-neutral-800">
            <span className="text-[10px] text-neutral-400 block">% Grasa / Músculo</span>
            <span className="text-base font-extrabold text-blue-400 font-mono">9.8%</span>
            <span className="text-[10px] text-blue-300 block font-medium">49.2% masa muscular</span>
          </div>

          <div className="p-2.5 rounded-2xl bg-neutral-950/80 border border-neutral-800">
            <span className="text-[10px] text-neutral-400 block">Nivel Cooper</span>
            <span className="text-base font-extrabold text-amber-400 font-mono">Nivel 5</span>
            <span className="text-[10px] text-neutral-400 block font-mono">3,120 m (Élite)</span>
          </div>

          <div className="p-2.5 rounded-2xl bg-neutral-950/80 border border-neutral-800">
            <span className="text-[10px] text-neutral-400 block">Sentadilla 1RM</span>
            <span className="text-base font-extrabold text-emerald-400 font-mono">165 kg</span>
            <span className="text-[10px] text-neutral-400 block font-mono">Resistencia: 05:48 min</span>
          </div>
        </div>

        {/* Coach Quick Actions for Himself */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-neutral-800/60">
          <button
            type="button"
            onClick={() => handleOpenExpressForStaff('single', activeStaff.id)}
            className="flex-1 min-w-[140px] py-1.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
            title="Registrar una marca de 1RM personal en segundos (Express)"
          >
            <Zap className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>Evaluarme Express ⚡ (1RM)</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTestEntryForUser(activeStaff)}
            className="flex-1 min-w-[140px] py-1.5 px-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
            title="Evaluar mi Test Físico Completo (Cooper, Resistencia y 1RM)"
          >
            <Dumbbell className="w-3.5 h-3.5 text-red-400" />
            <span>Evaluar Mi Test Completo</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenBodyCompForUser ? onOpenBodyCompForUser(activeStaff) : onSelectUserToInspect(activeStaff)}
            className="flex-1 min-w-[140px] py-1.5 px-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 font-semibold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95"
            title="Registrar mi peso, porcentaje de grasa y masa muscular"
          >
            <Scale className="w-3.5 h-3.5 text-blue-400" />
            <span>Registrar Mi Peso / Grasa</span>
          </button>
        </div>
      </div>

      {/* EQUIPO DE COACHES & DIRECCIÓN KINETIX (Control Total para Dueños) */}
      <div className="p-3.5 rounded-2xl bg-neutral-900/70 border border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between text-xs flex-wrap gap-2">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <ShieldCheck className="w-4 h-4 text-red-500" />
            <span>Equipo Oficial de Coaches Kinetix ({staffMembers.length})</span>
          </div>
          <div className="flex items-center gap-2">
            {isOwner && (
              <button
                type="button"
                onClick={() => setShowCreateStaffModal(true)}
                className="px-2.5 py-1 rounded-xl bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-all shadow-sm active:scale-95"
              >
                <UserPlus className="w-3 h-3" />
                <span>+ Agregar Coach / Profe</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSupabaseModal(true)}
              className="px-2.5 py-1 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-[11px] font-semibold flex items-center gap-1 transition-all"
              title="Información de Base de Datos y Script SQL"
            >
              <Database className="w-3 h-3 text-blue-400" />
              <span>Base de Datos Supabase</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          {staffMembers.map(staff => {
            const isStaffOwner = staff.staffRole === 'owner' || staff.id === 'user-staff-leslie' || staff.id === 'user-staff-01';
            const isSelf = staff.id === activeStaff.id || staff.id === 'user-staff-leslie';
            return (
              <div 
                key={staff.id}
                className="p-3 rounded-2xl bg-neutral-950/80 border border-neutral-800/80 flex flex-col justify-between gap-2.5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <UserAvatar
                      name={staff.name}
                      avatarUrl={staff.avatarUrl}
                      role={staff.role}
                      staffRole={staff.staffRole}
                      sizeClassName="w-9 h-9"
                    />
                    <div className="overflow-hidden">
                      <strong className="text-xs text-white block truncate">{staff.name}</strong>
                      <span className="text-[10px] text-neutral-400 block truncate font-mono">{staff.email}</span>
                    </div>
                  </div>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                    isStaffOwner 
                      ? 'bg-red-950/90 text-red-400 border border-red-800' 
                      : staff.staffRole === 'nutritionist'
                      ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-700'
                      : 'bg-amber-950/90 text-amber-400 border border-amber-800'
                  }`}>
                    {staff.name.includes('Leslie') 
                      ? 'Dirección & Coach' 
                      : staff.name.includes('Jorge') 
                      ? 'Head Coach & Dir.' 
                      : isStaffOwner 
                      ? 'Dirección' 
                      : staff.staffRole === 'nutritionist'
                      ? '🥗 Nutrióloga'
                      : 'Coach'}
                  </span>
                </div>

                {/* Staff controls for owner */}
                {isOwner && (
                  <div className="flex items-center justify-between pt-1 border-t border-neutral-800/70 text-[11px] gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAthleteForPayment(staff);
                        setEditName(staff.name);
                        setEditUsername(staff.username || staff.name.toLowerCase().split(' ')[0].replace(/[^a-z0-9_]/g, ''));
                        setEditEmail(staff.email);
                        setEditPhone(staff.phone || '');
                        setEditStaffRole(staff.staffRole || 'coach');
                        try {
                          const saved = localStorage.getItem(`kinetix_pwd_${staff.id}`) || staff.password || 'kinetix2026';
                          setAthletePassword(saved);
                        } catch {
                          setAthletePassword(staff.password || 'kinetix2026');
                        }
                        setUsernameError(null);
                        setModalTab('profile');
                        setShowDeleteConfirm(false);
                      }}
                      className="text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-neutral-900 transition-colors"
                      title="Editar nombre, usuario, correo y permisos de este coach o dueño"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Editar Perfil & Rol</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenQuickEditWeights(staff)}
                      className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-neutral-900 transition-colors"
                      title="Editar o registrar mi evaluación completa: fecha, tiempos y pesos"
                    >
                      <Dumbbell className="w-3 h-3 text-emerald-400" />
                      <span>Mi Evaluación</span>
                    </button>

                    {onOpenBodyCompForUser && (
                      <button
                        type="button"
                        onClick={() => onOpenBodyCompForUser(staff)}
                        className="text-sky-400 hover:text-sky-300 font-semibold flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-neutral-900 transition-colors"
                        title="Ver o registrar pesaje y composición corporal Renpho de este coach o dueño"
                      >
                        <Scale className="w-3 h-3 text-sky-400" />
                        <span>Mi Pesaje</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAthleteForPayment(staff);
                        setModalTab('security');
                        try {
                          const saved = localStorage.getItem(`kinetix_pwd_${staff.id}`) || staff.password || 'kinetix2026';
                          setAthletePassword(saved);
                        } catch {
                          setAthletePassword(staff.password || 'kinetix2026');
                        }
                      }}
                      className="text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1"
                      title="Ver o editar contraseña de acceso"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span>Clave</span>
                    </button>

                    {!isSelf && onDeleteStaffMember && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`¿Estás segura de eliminar a "${staff.name}" y revocarle su acceso de entrenador/a en Kinetix?`)) {
                            onDeleteStaffMember(staff.id);
                          }
                        }}
                        className="text-red-400 hover:text-red-300 font-semibold px-1.5 py-0.5 rounded-lg hover:bg-red-950/50 transition-colors flex items-center gap-1 ml-auto"
                        title="Eliminar coach del sistema"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Baja</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      </>
      )}

      {/* SECCIÓN: VENCIMIENTOS & CÓDIGOS DE COLOR DE PAGO */}
      {(staffViewSection === 'athletes' || staffViewSection === 'all') && (
        <>
          {/* BOTÓN RÁPIDO Y PANEL DE CONTROL: VENCEN EN LOS PRÓXIMOS 3 DÍAS */}
          <div className={`p-4 rounded-3xl border transition-all ${
        colorFilter === 'due_soon'
          ? 'bg-gradient-to-r from-amber-950 via-neutral-900 to-amber-950 border-amber-500 shadow-xl shadow-amber-500/20 ring-1 ring-amber-500/30'
          : 'bg-gradient-to-r from-amber-950/40 via-neutral-900 to-neutral-900 border-amber-800/50 hover:border-amber-600/70'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold shrink-0 ${
              colorFilter === 'due_soon' 
                ? 'bg-amber-500 text-black shadow-md shadow-amber-500/40' 
                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
            }`}>
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-white font-bold text-sm font-brand">
                  Vencimientos Próximos (Próximos 3 Días)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-amber-500 text-black shadow-sm">
                  {dueSoonAthletes.length} {dueSoonAthletes.length === 1 ? 'atleta' : 'atletas'}
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Alumnos con fecha de corte entre hoy y el fin de semana. Filtra y notifícalos en lote sin revisar uno por uno.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setColorFilter(colorFilter === 'due_soon' ? 'all' : 'due_soon')}
              className={`px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 ${
                colorFilter === 'due_soon'
                  ? 'bg-neutral-800 text-white border border-neutral-700 hover:bg-neutral-700'
                  : 'bg-amber-500 hover:bg-amber-400 text-black shadow-md shadow-amber-500/25'
              }`}
            >
              <span>{colorFilter === 'due_soon' ? '✕ Ver Todos los Alumnos' : '⚡ Filtrar Vencimientos (3 Días)'}</span>
            </button>

            {dueSoonAthletes.length > 0 && (
              <button
                type="button"
                onClick={handleSendBatchReminderToDueSoon}
                disabled={isBatchSending}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-95 transition-all"
                title="Emitir recordatorio de corte a las bandejas de entrada de todos los atletas que vencen pronto"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{isBatchSending ? 'Enviando avisos...' : batchSentSuccess ? '¡Avisos Enviados!' : `📢 Avisar en Lote (${dueSoonAthletes.length})`}</span>
              </button>
            )}
          </div>
        </div>

        {batchSentSuccess && (
          <div className="mt-3 p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-2 animate-fade-in shadow-md">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>¡Notificación masiva enviada con éxito a las bandejas de entrada de los atletas!</span>
          </div>
        )}
      </div>

      {/* SYSTEM DE CÓDIGOS DE COLOR DE PAGO (Información & Filtro Rápido) */}
      <div className="p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <CreditCard className="w-4 h-4 text-blue-400" />
            <span>Códigos de Color de Pago (Vencimientos Mensuales)</span>
          </div>
          <span className="text-[10px] text-neutral-400 font-mono">Filtro por fecha de corte:</span>
        </div>

        {/* Color buttons filter */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
          <button
            onClick={() => setColorFilter('all')}
            className={`py-2 px-2.5 rounded-xl text-center border font-semibold transition-all flex items-center justify-center gap-1.5 ${
              colorFilter === 'all'
                ? 'bg-neutral-800 text-white border-neutral-600 shadow-sm'
                : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-white'
            }`}
          >
            <span>Todos</span>
            <span className="text-[10px] bg-neutral-900 px-1.5 py-0.2 rounded-full border border-neutral-700">
              {users.filter(u => u.role === 'athlete').length}
            </span>
          </button>

          {/* Botón Rápido: Vencen en 3 Días */}
          <button
            onClick={() => setColorFilter(colorFilter === 'due_soon' ? 'all' : 'due_soon')}
            className={`py-2 px-2 rounded-xl text-center border font-bold transition-all flex items-center justify-between gap-1 text-[11px] ${
              colorFilter === 'due_soon'
                ? 'bg-amber-500 text-black border-amber-400 shadow-md shadow-amber-500/30'
                : 'bg-amber-950/30 text-amber-300 border-amber-900/60 hover:bg-amber-950/60'
            }`}
            title="Filtrar alumnos cuyo corte vence en los próximos 3 días"
          >
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>⚡ En 3 Días</span>
            </div>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
              colorFilter === 'due_soon' ? 'bg-black text-amber-300' : 'bg-amber-900/80 text-amber-200'
            }`}>
              {dueSoonAthletes.length}
            </span>
          </button>

          {OFFICIAL_COLORS.map(c => {
            const count = users.filter(u => u.role === 'athlete' && (u.membership?.billingDayOfMonth ?? 15) === c.day && u.membership?.billingDayOfMonth !== 0).length;
            const isSelected = colorFilter === c.day;
            return (
              <button
                key={c.day}
                onClick={() => setColorFilter(c.day as any)}
                className={`py-2 px-2 rounded-xl text-center border font-semibold transition-all flex items-center justify-between gap-1 text-[11px] ${
                  isSelected ? c.btnActive : c.btnInactive
                }`}
                title={c.desc}
              >
                <div className="flex items-center gap-1.5">
                  <span>{c.emoji}</span>
                  <span className="font-semibold">{c.colorName} · Día {c.day}</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/50 font-mono font-bold">
                  {count}
                </span>
              </button>
            );
          })}

          {/* Botón Sin Corte (Familia & Amigos) */}
          {(() => {
            const noCutoffCount = users.filter(u => u.role === 'athlete' && (
              u.membership?.billingDayOfMonth === 0 ||
              u.membership?.expiryDate === 'Permanente' ||
              u.membership?.planName === 'Familia & Amigos (Sin Corte)' ||
              u.membership?.planName === 'Cortesía / Beca (Sin Corte)'
            )).length;
            const isSelected = colorFilter === 0;
            return (
              <button
                key="no-cutoff-filter"
                onClick={() => setColorFilter(0)}
                className={`py-2 px-2 rounded-xl text-center border font-semibold transition-all flex items-center justify-between gap-1 text-[11px] ${
                  isSelected ? NO_CUTOFF_CONFIG.btnActive : NO_CUTOFF_CONFIG.btnInactive
                }`}
                title="Ver alumnos de cortesía, familiares y amigos con membresía permanente sin cortes"
              >
                <div className="flex items-center gap-1.5">
                  <span>{NO_CUTOFF_CONFIG.emoji}</span>
                  <span className="font-semibold">Sin Corte (Familia)</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/50 font-mono font-bold">
                  {noCutoffCount}
                </span>
              </button>
            );
          })()}
        </div>
        <div className="text-[10px] text-neutral-400 pt-1 flex items-center gap-1.5 border-t border-neutral-800/60">
          <Info className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>El número de cada código representa el <strong>día de corte mensual</strong> de pago (Día 5, 15, 20 o 30). Usa el botón amarillo ⚡ para ver quién vence esta semana.</span>
        </div>
      </div>
      </>
      )}

      {/* SECCIÓN: PRUEBAS FÍSICAS & SÁBANA MASIVA */}
      {(staffViewSection === 'tests' || staffViewSection === 'all') && (
        <>
          {/* HERO BANNER: EVALUACIÓN MASIVA DE TODOS LOS ALUMNOS */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-blue-950/80 via-indigo-950/70 to-neutral-900 border-2 border-blue-500/50 space-y-3 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/30 border border-blue-400/50 flex items-center justify-center text-blue-300 shrink-0 shadow-lg">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                    Herramienta Oficial Staff Kinetix
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-white font-brand mt-0.5">
                    Sábana de Evaluación Masiva (Evaluación Grupal)
                  </h3>
                  <p className="text-xs text-neutral-300">
                    Ingresa marcas de todos los alumnos en una sola grilla tipo Excel sin ir uno por uno.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowBatchEvaluationGrid(true)}
                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xl shadow-blue-500/30 active:scale-95 transition-all ring-2 ring-blue-300/40 cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-5 h-5" />
                <span>📊 Abrir Sábana Masiva (Todos)</span>
              </button>
            </div>
          </div>

          {/* PROGRAMACIÓN OFICIAL: FECHA GLOBAL DE EVALUACIÓN PARA TODOS */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-neutral-900 via-neutral-900 to-blue-950/40 border border-blue-500/40 space-y-3 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
              <Calendar className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <strong className="text-white text-xs sm:text-sm font-brand">Ciclo Oficial de Pruebas Físicas (Fecha Global)</strong>
                <span className="text-[9px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.2 rounded-full font-bold">
                  Fecha Oficial 📅
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Define la fecha oficial del ciclo de testeo para todo el gimnasio. Se aplicará automáticamente a todas las evaluaciones Express y grupales.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <div className="flex items-center gap-1.5 bg-neutral-950 px-2.5 py-1.5 rounded-xl border border-neutral-700">
              <span className="text-[11px] text-neutral-400 font-medium">Fecha:</span>
              <input
                type="date"
                value={globalEvalDate}
                onChange={(e) => handleUpdateGlobalEvalDate(e.target.value)}
                className="bg-transparent text-white font-mono text-xs font-bold outline-none cursor-pointer"
              />
              {globalEvalDate !== getLocalTodayStr() && (
                <button
                  type="button"
                  onClick={() => handleUpdateGlobalEvalDate(getLocalTodayStr())}
                  className="px-1.5 py-0.5 rounded-md bg-blue-600/25 hover:bg-blue-600/40 border border-blue-500/40 text-blue-300 text-[10px] font-bold transition-colors"
                  title="Restablecer fecha oficial al día de hoy"
                >
                  Hoy
                </button>
              )}
            </div>

            {onSendBatchNotification && (
              <button
                type="button"
                onClick={handleBroadcastGlobalDate}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-500/25 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                title="Enviar aviso a la bandeja de todos los atletas registrados sobre la fecha oficial de pruebas"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>📢 Notificar a Todos</span>
              </button>
            )}
          </div>
        </div>

        {globalDateNotifiedSuccess && (
          <div className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>¡Notificación enviada a todos los alumnos sobre la fecha oficial programada ({globalEvalDate})!</span>
          </div>
        )}
      </div>

      {/* BANNER COACH: EVALUACIÓN EXPRESS DE PRUEBAS & FUERZA */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-neutral-900 via-neutral-900 to-amber-950/40 border border-amber-500/40 space-y-3 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <Zap className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <strong className="text-white text-xs sm:text-sm font-brand">Evaluación Express de Fuerza (1RM & PRs)</strong>
                <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.2 rounded-full font-bold">
                  Coach Móvil ⚡
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Registra marcas de Peso Muerto, Sentadilla, Banco, etc. para <strong>1 atleta</strong>, un <strong>grupo seleccionado</strong> o <strong>todos los alumnos</strong> en segundos.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => setShowBatchEvaluationGrid(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-500 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md shadow-blue-500/25 active:scale-95 transition-all cursor-pointer ring-1 ring-blue-400/30"
              title="Abrir sábana masiva para evaluar a todos los atletas en una sola vista"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-white" />
              <span>📊 Evaluar a Todos (Evaluación Masiva)</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenExpressForStaff('single')}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 font-bold text-xs flex items-center gap-1 shadow-md shadow-amber-500/20 active:scale-95 transition-all"
            >
              <Zap className="w-3.5 h-3.5 fill-neutral-950" />
              <span>1 Atleta Express</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenExpressForStaff('multiple')}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 font-semibold text-xs flex items-center gap-1 transition-all active:scale-95"
            >
              <Users className="w-3.5 h-3.5 text-blue-400" />
              <span>Elegir Varios</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenExpressForStaff('all')}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-amber-300 border border-amber-500/30 font-semibold text-xs flex items-center gap-1 transition-all active:scale-95"
            >
              <CheckCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Todos Express</span>
            </button>
          </div>
        </div>
      </div>
      </>
      )}

      {/* SECCIÓN: BASE DE DATOS SUPABASE & RESPALDOS */}
      {(staffViewSection === 'database') && (
        <div className="p-4 sm:p-5 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-4 shadow-xl">
          <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white font-brand flex items-center gap-2 flex-wrap">
                  <span>Base de Datos en la Nube & Respaldos</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                    isSupabaseConfigured()
                      ? (typeof navigator !== 'undefined' && !navigator.onLine
                          ? 'bg-amber-950 text-amber-300 border border-amber-800'
                          : 'bg-emerald-950 text-emerald-300 border border-emerald-800')
                      : 'bg-amber-950 text-amber-300 border border-amber-800'
                  }`}>
                    {isSupabaseConfigured()
                      ? (typeof navigator !== 'undefined' && !navigator.onLine
                          ? '🟠 Sin Internet (Caché Local)'
                          : '🟢 En Tiempo Real (Supabase Cloud)')
                      : '🟡 Nube Sin Configurar (Solo Admin)'}
                  </span>
                </h3>
                <p className="text-xs text-neutral-400">
                  Sincronización automática en tiempo real entre computadora, celulares y atletas
                </p>
              </div>
            </div>
          </div>

          {!isSupabaseConfigured() ? (
            <div className="p-3.5 rounded-2xl bg-amber-950/35 border border-amber-700/50 text-xs text-amber-100 space-y-1.5">
              <div className="font-bold flex items-center gap-1.5 text-amber-300">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Este despliegue aún no detecta variables de Supabase</span>
              </div>
              <p className="text-[11px] text-neutral-300 leading-relaxed">
                Los usuarios y dueños no deberían configurar nada por dispositivo: asegúrate de que este entorno (Vercel o servidor) esté desplegado con las variables de Supabase activas, o ingresa las credenciales aquí como respaldo.
              </p>
            </div>
          ) : (
            <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-800/50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="space-y-0.5">
                <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Conexión automática activa para todos los dispositivos</span>
                </div>
                <p className="text-[11px] text-neutral-300">
                  Cualquier cambio en pruebas, pesajes o notificaciones se refleja en tiempo real en tu celular y computadora. Si se corta el internet, se guarda en caché local y se sube al reconectar.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const cloudUrl = buildCloudConnectUrl();
                    navigator.clipboard?.writeText(cloudUrl);
                    setCopiedCloudLink(true);
                    setTimeout(() => setCopiedCloudLink(false), 3000);
                  }}
                  title="Opcional: enlace directo con credenciales por si abres otro dominio"
                  className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white text-[11px] font-bold flex items-center gap-1.5"
                >
                  {copiedCloudLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-blue-400" />}
                  <span>{copiedCloudLink ? '¡Copiado!' : 'Link Directo'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setShowSupabaseModal(true)}
              className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-emerald-500/50 text-left transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-white group-hover:text-emerald-400">Configurar Supabase</span>
                <Cloud className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-[11px] text-neutral-400">
                Sincronización en la nube, verificación de conexión y respaldos.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-blue-500/50 text-left transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-white group-hover:text-blue-400">Exportar a Excel / CSV</span>
                <FileSpreadsheet className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-[11px] text-neutral-400">
                Descarga reporte completo con pesajes, asistencias y membresías.
              </p>
            </button>

            <button
              type="button"
              onClick={handleDownloadBackup}
              className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-amber-500/50 text-left transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-white group-hover:text-amber-400">Descargar Copia JSON</span>
                <Download className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-[11px] text-neutral-400">
                Guarda una copia de seguridad local completa de tus atletas y marcas.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setShowAnnualArchiveModal(true)}
              className="p-3.5 rounded-2xl bg-neutral-950 border border-amber-700/40 hover:border-amber-500 text-left transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-white group-hover:text-amber-400">Cierre Anual & Depurar</span>
                <Archive className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-[11px] text-neutral-400">
                Respalda años pasados en Excel y depura historial viejo sin tocar marcas actuales.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECCIÓN: ANALÍTICAS & MÉTRICAS AGREGADAS DEL BOX KINETIX */}
      {/* ========================================================================= */}
      {(staffViewSection === 'analytics' || staffViewSection === 'all') && (
        <div className="space-y-4 animate-fade-in">
          {/* Header de Analíticas */}
          <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-neutral-900 via-neutral-900 to-purple-950/40 border border-purple-500/30 shadow-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/40 flex items-center justify-center shrink-0">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white font-brand flex items-center gap-2">
                    <span>Inteligencia de Negocio & Rendimiento Kinetix</span>
                    <span className="text-[10px] bg-purple-950 text-purple-300 border border-purple-800 px-2.5 py-0.5 rounded-full font-bold">
                      Box Dashboard
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Métricas consolidadas de retención de atletas, evolución de grasa (Renpho) y benchmarks de fuerza 1RM.
                  </p>
                </div>
              </div>

              {/* Botón rápido para saltar a Sábana de Evaluación Masiva */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStaffViewSection('tests')}
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-blue-600/25 active:scale-95 transition-all"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Sábana Masiva</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowExportModal(true)}
                  className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 font-bold text-xs flex items-center gap-1.5 transition-all"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Excel</span>
                </button>
              </div>
            </div>

            {/* Selector de Periodo Global (Mes / Trimestre / Todo el historial) */}
            <div className="pt-2 border-t border-neutral-800/80 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                <span className="text-[10px] text-neutral-400 uppercase font-bold mr-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-purple-400" />
                  Periodo:
                </span>
                {[
                  { id: 'all', label: 'Todo el historial' },
                  { id: 'last_3m', label: 'Último Trimestre (3M)' },
                  { id: 'last_6m', label: 'Últimos 6 Meses' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAnalyticsPeriod(opt.id)}
                    className={`px-2.5 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                      analyticsPeriod === opt.id
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <label className="text-[10px] text-neutral-400 font-semibold">Mes específico:</label>
                <select
                  value={/^\d{4}-\d{2}$/.test(analyticsPeriod) ? analyticsPeriod : ''}
                  onChange={(e) => setAnalyticsPeriod(e.target.value || 'all')}
                  className="bg-neutral-950 border border-neutral-800 rounded-xl px-2.5 py-1 text-[11px] text-white font-bold outline-none focus:border-purple-500"
                >
                  <option value="">Elegir mes...</option>
                  {boxAnalytics.availableMonthsDesc.map((ym) => (
                    <option key={ym} value={ym}>
                      {formatYearMonthLabel(ym)}{ym === currentMonthKey ? ' (Actual)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Aviso de Privacidad y Aislamiento de Coaches */}
            <div className="p-2.5 rounded-xl bg-neutral-950/80 border border-neutral-800 text-[11px] text-neutral-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Aislamiento Total:</strong> Estas métricas analizan estrictamente a los <strong>{boxAnalytics.totalAthletes} atletas</strong>
                {analyticsPeriod !== 'all' && (
                  <> en el periodo <strong className="text-purple-300">{
                    analyticsPeriod === 'last_3m'
                      ? 'Últimos 3 Meses'
                      : analyticsPeriod === 'last_6m'
                      ? 'Últimos 6 Meses'
                      : formatYearMonthLabel(analyticsPeriod)
                  }</strong></>
                )}. Las pruebas personales de los coaches se mantienen 100% aisladas.
              </span>
            </div>
          </div>

          {/* Fila de 3 Tarjetas KPI Principales */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* KPI 1: Active vs Expired & Retention */}
            <div className="p-4 rounded-3xl bg-neutral-900/90 border border-neutral-800 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                    <Users className="w-4 h-4" />
                  </div>
                  <strong className="text-white text-xs block font-brand">Retención & Membresías</strong>
                </div>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-black bg-emerald-950 text-emerald-300 border border-emerald-800">
                  {boxAnalytics.retentionRate}% Al Día
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white font-mono tracking-tight">
                    {boxAnalytics.activeCount}
                  </span>
                  <span className="text-xs text-neutral-400">
                    atletas activos de {boxAnalytics.totalAthletes} alumnos
                  </span>
                </div>
                {/* Progress bar visual */}
                <div className="h-2.5 w-full bg-neutral-950 rounded-full overflow-hidden flex border border-neutral-800">
                  <div 
                    style={{ width: `${(boxAnalytics.activeCount / (boxAnalytics.totalAthletes || 1)) * 100}%` }} 
                    className="bg-emerald-500 h-full transition-all"
                    title={`Activos: ${boxAnalytics.activeCount}`}
                  />
                  <div 
                    style={{ width: `${(boxAnalytics.expiringSoonCount / (boxAnalytics.totalAthletes || 1)) * 100}%` }} 
                    className="bg-amber-500 h-full transition-all"
                    title={`Vencen pronto: ${boxAnalytics.expiringSoonCount}`}
                  />
                  <div 
                    style={{ width: `${((boxAnalytics.suspendedCount + boxAnalytics.expiredCount) / (boxAnalytics.totalAthletes || 1)) * 100}%` }} 
                    className="bg-red-500 h-full transition-all"
                    title={`Pausados/Vencidos: ${boxAnalytics.suspendedCount + boxAnalytics.expiredCount}`}
                  />
                </div>
              </div>

              {/* Status Breakdown Pills */}
              <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                <div className="p-1.5 rounded-lg bg-emerald-950/50 border border-emerald-800/60">
                  <span className="text-neutral-400 block">Activos</span>
                  <strong className="text-emerald-300 text-xs font-mono">{boxAnalytics.activeCount}</strong>
                </div>
                <div className="p-1.5 rounded-lg bg-amber-950/50 border border-amber-800/60">
                  <span className="text-neutral-400 block">Por Vencer</span>
                  <strong className="text-amber-300 text-xs font-mono">{boxAnalytics.expiringSoonCount}</strong>
                </div>
                <div className="p-1.5 rounded-lg bg-red-950/50 border border-red-800/60">
                  <span className="text-neutral-400 block">Pausa/Vencido</span>
                  <strong className="text-red-300 text-xs font-mono">{boxAnalytics.suspendedCount + boxAnalytics.expiredCount}</strong>
                </div>
              </div>

              {/* Breakdown by Cutoff Day */}
              <div className="pt-2 border-t border-neutral-800 space-y-1.5 text-[11px]">
                <span className="text-[10px] text-neutral-400 uppercase font-semibold block">Distribución por Cortes de Pago:</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="p-1.5 rounded-lg bg-sky-950/40 border border-sky-800/40 flex items-center justify-between">
                    <span className="text-sky-300">🔵 Corte Día 5</span>
                    <strong className="text-white font-mono">{boxAnalytics.cutoffBreakdown.cutoff5}</strong>
                  </div>
                  <div className="p-1.5 rounded-lg bg-amber-950/40 border border-amber-800/40 flex items-center justify-between">
                    <span className="text-amber-300">🟡 Corte Día 15</span>
                    <strong className="text-white font-mono">{boxAnalytics.cutoffBreakdown.cutoff15}</strong>
                  </div>
                  <div className="p-1.5 rounded-lg bg-emerald-950/40 border border-emerald-800/40 flex items-center justify-between">
                    <span className="text-emerald-300">🟢 Corte Día 20</span>
                    <strong className="text-white font-mono">{boxAnalytics.cutoffBreakdown.cutoff20}</strong>
                  </div>
                  <div className="p-1.5 rounded-lg bg-purple-950/40 border border-purple-800/40 flex items-center justify-between">
                    <span className="text-purple-300">🟣 Corte Día 30</span>
                    <strong className="text-white font-mono">{boxAnalytics.cutoffBreakdown.cutoff30}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* KPI 2: Average Body Fat Change across all athletes */}
            <div className="p-4 rounded-3xl bg-neutral-900/90 border border-neutral-800 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                    <Scale className="w-4 h-4" />
                  </div>
                  <strong className="text-white text-xs block font-brand">Cambio Promedio de Grasa</strong>
                </div>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-black ${
                  boxAnalytics.avgFatChange < 0 
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' 
                    : 'bg-neutral-800 text-neutral-300 border border-neutral-700'
                }`}>
                  {boxAnalytics.avgFatChange < 0 ? `▼ ${Math.abs(boxAnalytics.avgFatChange)}% Grasa` : `${boxAnalytics.avgFatChange}% Grasa`}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className={`text-3xl font-black font-mono tracking-tight ${
                    boxAnalytics.avgFatChange < 0 ? 'text-emerald-400' : 'text-white'
                  }`}>
                    {boxAnalytics.avgFatChange < 0 ? `-${Math.abs(boxAnalytics.avgFatChange)}%` : `${boxAnalytics.avgFatChange}%`}
                  </span>
                  <span className="text-xs text-neutral-400">
                    reducción media de grasa en el box
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400">
                  {boxAnalytics.athletesWithMultipleWeighIns > 0
                    ? `Comparando 1er pesaje vs el pesaje más reciente de cada alumno en báscula Renpho.`
                    : `${boxAnalytics.athletesWithBodyRecords} atletas con pesaje inicial Renpho registrado.`}
                </p>
              </div>

              {/* Body Metric Summary Badges */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 rounded-xl bg-neutral-950 border border-neutral-800 space-y-0.5">
                  <span className="text-[10px] text-neutral-400">Masa Muscular</span>
                  <strong className="text-white block font-mono font-bold">
                    {boxAnalytics.avgMuscleChange >= 0 ? `+${boxAnalytics.avgMuscleChange}%` : `${boxAnalytics.avgMuscleChange}%`}
                  </strong>
                  <span className="text-[9px] text-emerald-400">
                    {boxAnalytics.muscleGainedCount} atletas ganaron músculo
                  </span>
                </div>

                <div className="p-2 rounded-xl bg-neutral-950 border border-neutral-800 space-y-0.5">
                  <span className="text-[10px] text-neutral-400">Tasa de Éxito Grasa</span>
                  <strong className="text-emerald-400 block font-mono font-bold">
                    {boxAnalytics.percentFatImproved}%
                  </strong>
                  <span className="text-[9px] text-neutral-400">
                    {boxAnalytics.fatImprovedCount} alumnos bajaron grasa
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
                <span>Grasa Actual Promedio: <strong className="text-white font-mono">{boxAnalytics.avgCurrentFat}%</strong></span>
                <span>Peso Promedio: <strong className="text-white font-mono">{boxAnalytics.avgCurrentWeight} kg</strong></span>
              </div>
            </div>

            {/* KPI 3: Physical Evaluation Coverage & 1RM Benchmarks */}
            <div className="p-4 rounded-3xl bg-neutral-900/90 border border-neutral-800 space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
                    <Zap className="w-4 h-4" />
                  </div>
                  <strong className="text-white text-xs block font-brand">Cobertura de Tests Físicos</strong>
                </div>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-mono font-black bg-blue-950 text-blue-300 border border-blue-800">
                  {boxAnalytics.evaluationCoveragePercent}% Evaluados
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white font-mono tracking-tight">
                    {boxAnalytics.evaluatedAthletesCount}
                  </span>
                  <span className="text-xs text-neutral-400">
                    evaluados de {boxAnalytics.totalAthletes} alumnos ({boxAnalytics.pendingEvaluationCount} pendientes)
                  </span>
                </div>
                {/* Progress bar */}
                <div className="h-2.5 w-full bg-neutral-950 rounded-full overflow-hidden border border-neutral-800">
                  <div 
                    style={{ width: `${boxAnalytics.evaluationCoveragePercent}%` }} 
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full transition-all"
                  />
                </div>
              </div>

              {/* Benchmarks 1RM del Box (Pesos Promedio) */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] text-neutral-400 uppercase font-semibold block">
                  Benchmarks 1RM Oficiales del Box (Promedio kg):
                </span>
                <div className="grid grid-cols-5 gap-1 text-center font-mono">
                  <div className="p-1 rounded bg-neutral-950 border border-neutral-800">
                    <span className="text-[9px] text-neutral-400 block">Sentadilla</span>
                    <strong className="text-[11px] text-white font-black">{boxAnalytics.avg1RM.squats || '--'}</strong>
                    <span className="text-[8px] text-neutral-500 block">kg</span>
                  </div>
                  <div className="p-1 rounded bg-neutral-950 border border-neutral-800">
                    <span className="text-[9px] text-neutral-400 block">P. Muerto</span>
                    <strong className="text-[11px] text-white font-black">{boxAnalytics.avg1RM.deadlift || '--'}</strong>
                    <span className="text-[8px] text-neutral-500 block">kg</span>
                  </div>
                  <div className="p-1 rounded bg-neutral-950 border border-neutral-800">
                    <span className="text-[9px] text-neutral-400 block">Hip Thrust</span>
                    <strong className="text-[11px] text-white font-black">{boxAnalytics.avg1RM.hipThrust || '--'}</strong>
                    <span className="text-[8px] text-neutral-500 block">kg</span>
                  </div>
                  <div className="p-1 rounded bg-neutral-950 border border-neutral-800">
                    <span className="text-[9px] text-neutral-400 block">Press</span>
                    <strong className="text-[11px] text-white font-black">{boxAnalytics.avg1RM.press || '--'}</strong>
                    <span className="text-[8px] text-neutral-500 block">kg</span>
                  </div>
                  <div className="p-1 rounded bg-neutral-950 border border-neutral-800">
                    <span className="text-[9px] text-neutral-400 block">Remo</span>
                    <strong className="text-[11px] text-white font-black">{boxAnalytics.avg1RM.row || '--'}</strong>
                    <span className="text-[8px] text-neutral-500 block">kg</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
                <span>Último Test en Box: <strong className="text-white">{boxAnalytics.latestBoxEvalDate || 'Sin test'}</strong></span>
                <span>Total Registros: <strong className="text-blue-400 font-mono">{boxAnalytics.totalEvaluationsLogged}</strong></span>
              </div>
            </div>
          </div>

          {/* Comparativa Mensual Global (Mes a Mes) */}
          <div className="p-4 sm:p-5 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-3 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-white font-brand flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-purple-400" />
                  <span>Comparativa Mensual Global del Box</span>
                  <span className="text-[10px] bg-purple-950 text-purple-300 border border-purple-800 px-2 py-0.5 rounded-full font-mono">
                    {boxAnalytics.monthlyComparison.length} {boxAnalytics.monthlyComparison.length === 1 ? 'mes' : 'meses'}
                  </span>
                </h4>
                <p className="text-xs text-neutral-400">
                  Evolución mes a mes en cobertura de evaluaciones, promedio de fuerza 1RM y composición corporal. Toca un mes para filtrar el tablero.
                </p>
              </div>
              {analyticsPeriod !== 'all' && (
                <button
                  type="button"
                  onClick={() => setAnalyticsPeriod('all')}
                  className="text-xs text-purple-300 hover:text-white bg-purple-950/60 border border-purple-800/60 px-2.5 py-1 rounded-xl font-bold self-start sm:self-auto"
                >
                  Ver todos los meses
                </button>
              )}
            </div>

            <div className="space-y-2">
              {boxAnalytics.monthlyComparison.map((m) => {
                const isSelectedMonth = analyticsPeriod === m.month;
                return (
                  <button
                    key={m.month}
                    type="button"
                    onClick={() => setAnalyticsPeriod(isSelectedMonth ? 'all' : m.month)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                      isSelectedMonth
                        ? 'bg-purple-950/40 border-purple-500/70 shadow-md shadow-purple-950/30'
                        : 'bg-neutral-950/80 border-neutral-800 hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-black px-2.5 py-0.5 rounded-lg font-brand ${
                          isSelectedMonth ? 'bg-purple-600 text-white' : 'bg-neutral-800 text-white'
                        }`}>
                          {m.label}
                        </span>
                        {m.month === currentMonthKey && (
                          <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                            Mes actual
                          </span>
                        )}
                        <span className="text-[11px] text-neutral-400 font-mono">
                          {m.evaluatedCount}/{boxAnalytics.totalAthletes} evaluados ({m.coveragePercent}%)
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="px-2 py-0.5 rounded-lg bg-neutral-900 border border-neutral-800 text-blue-300">
                          🏋️ {m.strengthCount} Fuerza
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-neutral-900 border border-neutral-800 text-rose-300">
                          ⏱️ {m.enduranceCount} Resist.
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-neutral-900 border border-neutral-800 text-emerald-300">
                          ⚖️ {m.weighedCount} Báscula
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-neutral-800/70 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                      <div>
                        <span className="text-neutral-500 block text-[10px]">Prom. Grasa Box</span>
                        <div className="flex items-center gap-1.5 font-mono font-bold">
                          <span className="text-white">{m.avgBodyFat !== null ? `${m.avgBodyFat}%` : '—'}</span>
                          {m.fatDeltaVsPrev !== null && (
                            <span className={`text-[10px] ${m.fatDeltaVsPrev < 0 ? 'text-emerald-400' : m.fatDeltaVsPrev > 0 ? 'text-red-400' : 'text-neutral-400'}`}>
                              {m.fatDeltaVsPrev < 0 ? `▼ ${Math.abs(m.fatDeltaVsPrev)}%` : m.fatDeltaVsPrev > 0 ? `▲ +${m.fatDeltaVsPrev}%` : '='}
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <span className="text-neutral-500 block text-[10px]">Prom. Fuerza 1RM</span>
                        <div className="flex items-center gap-1.5 font-mono font-bold">
                          <span className="text-white">{m.avgStrengthLiftKg !== null ? `${m.avgStrengthLiftKg} kg` : 'Sin 1RM'}</span>
                          {m.strengthDeltaVsPrev !== null && (
                            <span className={`text-[10px] ${m.strengthDeltaVsPrev > 0 ? 'text-emerald-400' : m.strengthDeltaVsPrev < 0 ? 'text-amber-400' : 'text-neutral-400'}`}>
                              {m.strengthDeltaVsPrev > 0 ? `+${m.strengthDeltaVsPrev}kg` : `${m.strengthDeltaVsPrev}kg`}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-neutral-400 font-mono">
                        <span>Sentadilla: <strong className="text-white">{m.avg1RM.squats ? `${m.avg1RM.squats}kg` : '—'}</strong></span>
                        <span>P. Muerto: <strong className="text-white">{m.avg1RM.deadlift ? `${m.avg1RM.deadlift}kg` : '—'}</strong></span>
                        <span>Hip T.: <strong className="text-white">{m.avg1RM.hipThrust ? `${m.avg1RM.hipThrust}kg` : '—'}</strong></span>
                        <span>Press: <strong className="text-white">{m.avg1RM.press ? `${m.avg1RM.press}kg` : '—'}</strong></span>
                        <span>Remo: <strong className="text-white">{m.avg1RM.row ? `${m.avg1RM.row}kg` : '—'}</strong></span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tabla / Tarjetas de Evolución Individual de Grasa & Músculo */}
          <div className="p-4 sm:p-5 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-3.5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-800 pb-3">
              <div>
                <h4 className="text-sm font-bold text-white font-brand flex items-center gap-2">
                  <span>Transformación Individual por Alumno (Báscula Renpho)</span>
                  <span className="text-[10px] bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded-full font-mono">
                    {boxAnalytics.bodyEvolutionList.length} con seguimiento de ≥2 pesajes
                  </span>
                </h4>
                <p className="text-xs text-neutral-400">
                  Diferencia exacta entre el pesaje inicial (línea base) y la última medición registrada.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setStaffViewSection('athletes')}
                className="text-xs text-blue-400 hover:text-blue-300 font-bold flex items-center gap-1 self-start sm:self-auto"
              >
                <span>Ver Todos los Alumnos</span>
                <span>→</span>
              </button>
            </div>

            {boxAnalytics.bodyEvolutionList.length === 0 ? (
              <div className="p-6 rounded-2xl bg-neutral-950/60 border border-neutral-800/80 text-center space-y-2">
                <Scale className="w-8 h-8 text-neutral-600 mx-auto" />
                <p className="text-xs text-neutral-300 font-semibold">
                  Aún no hay atletas con al menos 2 pesajes registrados para calcular el cambio de grasa.
                </p>
                <p className="text-[11px] text-neutral-500 max-w-md mx-auto">
                  Registra un segundo pesaje a los alumnos desde la báscula Renpho para ver automáticamente quién ha reducido grasa y ganado músculo.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {boxAnalytics.bodyEvolutionList.map((evo) => (
                  <div
                    key={evo.athlete.id}
                    className="p-3 rounded-2xl bg-neutral-950/80 border border-neutral-800 hover:border-neutral-700 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        name={evo.athlete.name}
                        avatarUrl={evo.athlete.avatarUrl}
                        sizeClassName="w-9 h-9"
                      />
                      <div className="min-w-0">
                        <strong className="text-xs text-white block truncate">{evo.athlete.name}</strong>
                        <span className="text-[10px] text-neutral-400 block truncate">
                          {evo.initialRecord.recordedAt} ({evo.initialRecord.weightKg}kg) → {evo.latestRecord.recordedAt} ({evo.latestRecord.weightKg}kg)
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {/* Fat Delta Pill */}
                      <span className={`text-[11px] font-mono font-bold px-2 py-1 rounded-xl border flex items-center gap-1 ${
                        evo.fatDelta < 0
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                          : evo.fatDelta > 0
                          ? 'bg-red-950 text-red-300 border-red-800'
                          : 'bg-neutral-800 text-neutral-300 border-neutral-700'
                      }`}>
                        <span>{evo.fatDelta < 0 ? '▼' : evo.fatDelta > 0 ? '▲' : '='}</span>
                        <span>{evo.fatDelta < 0 ? `${Math.abs(evo.fatDelta)}% G` : `${evo.fatDelta}% G`}</span>
                      </span>

                      {/* Muscle Delta Pill */}
                      <span className={`text-[11px] font-mono font-bold px-2 py-1 rounded-xl border flex items-center gap-1 ${
                        evo.muscleDelta > 0
                          ? 'bg-blue-950 text-blue-300 border-blue-800'
                          : 'bg-neutral-800 text-neutral-400 border-neutral-700'
                      }`}>
                        <span>{evo.muscleDelta > 0 ? `+${evo.muscleDelta}% M` : `${evo.muscleDelta}% M`}</span>
                      </span>

                      {onOpenBodyCompForUser && (
                        <button
                          type="button"
                          onClick={() => onOpenBodyCompForUser(evo.athlete)}
                          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition-colors"
                          title="Ver historial completo en báscula"
                        >
                          <Scale className="w-3.5 h-3.5 text-blue-400" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECCIÓN LISTA DE ALUMNOS (Visible en Alumnos, Pruebas y Ver Todo) */}
      {(staffViewSection === 'athletes' || staffViewSection === 'tests' || staffViewSection === 'all') && (
        <>
          {/* ========================================================================= */}
          {/* BANNER EJECUTIVO PLEGABLE DEL BOX (Anti-Clutter / Anti-Scroll Eterno) */}
          {/* ========================================================================= */}
          <div className="p-3 rounded-2xl bg-gradient-to-r from-neutral-900 via-neutral-950 to-neutral-900 border border-neutral-800 shadow-md">
            <button
              type="button"
              onClick={() => setIsExecutiveSummaryExpanded(!isExecutiveSummaryExpanded)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="w-7 h-7 rounded-lg bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-white flex items-center gap-2">
                    <span>📊 Resumen Ejecutivo del Box</span>
                    <span className="text-[10px] text-purple-400 font-normal">({boxAnalytics.totalAthletes} atletas)</span>
                  </span>
                </div>
                <div className="hidden sm:flex items-center gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
                    👥 {boxAnalytics.retentionRate}% Al Día ({boxAnalytics.activeCount}/{boxAnalytics.totalAthletes})
                  </span>
                  <span className={`px-2 py-0.5 rounded-full border font-semibold ${
                    boxAnalytics.avgFatChange < 0 ? 'bg-emerald-950 text-emerald-300 border-emerald-800' : 'bg-neutral-800 text-neutral-300 border-neutral-700'
                  }`}>
                    ⚖️ {boxAnalytics.avgFatChange < 0 ? `${boxAnalytics.avgFatChange}% Grasa (Mejora)` : `${boxAnalytics.avgFatChange}% Grasa`}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-950 text-blue-300 border border-blue-800 font-semibold">
                    ⚡ {boxAnalytics.evaluationCoveragePercent}% Evaluados
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-400 hover:text-white">
                <span className="text-[11px]">{isExecutiveSummaryExpanded ? 'Plegar' : 'Ver Métricas'}</span>
                {isExecutiveSummaryExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </div>
            </button>

            {/* Panel Plegable con las 3 Tarjetas Ejecutivas */}
            {isExecutiveSummaryExpanded && (
              <div className="mt-3 pt-3 border-t border-neutral-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5 animate-fade-in">
                {/* 1. Retención */}
                <div className="p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-neutral-300 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Retención de Membresías</span>
                    </span>
                    <span className="text-[11px] font-black text-emerald-400 font-mono">{boxAnalytics.retentionRate}%</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-white font-mono">{boxAnalytics.activeCount}</span>
                    <span className="text-[10px] text-neutral-400">activos de {boxAnalytics.totalAthletes} alumnos</span>
                  </div>
                  <div className="h-2 w-full bg-neutral-800 rounded-full overflow-hidden flex">
                    <div style={{ width: `${(boxAnalytics.activeCount / (boxAnalytics.totalAthletes || 1)) * 100}%` }} className="bg-emerald-500 h-full" />
                    <div style={{ width: `${(boxAnalytics.expiringSoonCount / (boxAnalytics.totalAthletes || 1)) * 100}%` }} className="bg-amber-500 h-full" />
                    <div style={{ width: `${((boxAnalytics.suspendedCount + boxAnalytics.expiredCount) / (boxAnalytics.totalAthletes || 1)) * 100}%` }} className="bg-red-500 h-full" />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-0.5">
                    <span className="text-emerald-400">✓ {boxAnalytics.activeCount} al día</span>
                    <span className="text-amber-400">⚡ {boxAnalytics.expiringSoonCount} por vencer</span>
                    <span className="text-red-400">⚠️ {boxAnalytics.suspendedCount + boxAnalytics.expiredCount} pausa/vencidos</span>
                  </div>
                </div>

                {/* 2. Grasa Corporal */}
                <div className="p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-neutral-300 flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-blue-400" />
                      <span>Cambio Grasa Corporal</span>
                    </span>
                    <span className={`text-[11px] font-black font-mono ${boxAnalytics.avgFatChange < 0 ? 'text-emerald-400' : 'text-neutral-300'}`}>
                      {boxAnalytics.avgFatChange < 0 ? `▼ ${Math.abs(boxAnalytics.avgFatChange)}%` : `${boxAnalytics.avgFatChange}%`}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className={`text-xl font-black font-mono ${boxAnalytics.avgFatChange < 0 ? 'text-emerald-400' : 'text-white'}`}>
                      {boxAnalytics.avgFatChange < 0 ? `-${Math.abs(boxAnalytics.avgFatChange)}%` : `${boxAnalytics.avgFatChange}%`}
                    </span>
                    <span className="text-[10px] text-neutral-400">cambio medio en el box</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-0.5">
                    <span>Músculo: <strong className="text-emerald-400">{boxAnalytics.avgMuscleChange >= 0 ? `+${boxAnalytics.avgMuscleChange}%` : `${boxAnalytics.avgMuscleChange}%`}</strong></span>
                    <span>Peso: <strong className="text-white">{boxAnalytics.avgCurrentWeight} kg prom.</strong></span>
                  </div>
                </div>

                {/* 3. Evaluaciones Físicas */}
                <div className="p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-neutral-300 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>Cobertura de Tests</span>
                    </span>
                    <span className="text-[11px] font-black text-blue-400 font-mono">{boxAnalytics.evaluationCoveragePercent}%</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-white font-mono">{boxAnalytics.evaluatedAthletesCount}</span>
                    <span className="text-[10px] text-neutral-400">evaluados de {boxAnalytics.totalAthletes} alumnos</span>
                  </div>
                  <div className="h-2 w-full bg-neutral-800 rounded-full overflow-hidden">
                    <div style={{ width: `${boxAnalytics.evaluationCoveragePercent}%` }} className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full" />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-neutral-400 pt-0.5">
                    <span className="text-blue-400">✓ {boxAnalytics.evaluatedAthletesCount} evaluados</span>
                    <span className="text-amber-400">⏳ {boxAnalytics.pendingEvaluationCount} pendientes</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ========================================================================= */}
          {/* CHIPS DE FILTRO RÁPIDO: EVALUADOS vs PENDIENTES (Anti-Scroll Eterno) */}
          {/* ========================================================================= */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[10px] text-neutral-400 uppercase font-semibold shrink-0 pr-1">Filtro Estado:</span>
            <button
              type="button"
              onClick={() => setEvalStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap cursor-pointer ${
                evalStatusFilter === 'all'
                  ? 'bg-neutral-800 text-white border border-neutral-600 shadow-sm'
                  : 'bg-neutral-950 text-neutral-400 hover:text-white border border-neutral-800'
              }`}
            >
              Todos ({users.filter(u => u.role === 'athlete').length})
            </button>

            <button
              type="button"
              onClick={() => setEvalStatusFilter('evaluated')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                evalStatusFilter === 'evaluated'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-1 ring-blue-400/40'
                  : 'bg-neutral-950 text-blue-400 hover:bg-neutral-900 border border-neutral-800'
              }`}
              title="Ver únicamente atletas que ya tienen al menos 1 evaluación física oficial"
            >
              <span>✓ Con Test Físico</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 font-mono font-bold">
                {boxAnalytics.evaluatedAthletesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEvalStatusFilter('pending_eval')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                evalStatusFilter === 'pending_eval'
                  ? 'bg-amber-500 text-black font-extrabold shadow-md shadow-amber-500/30 ring-1 ring-amber-400/40'
                  : 'bg-neutral-950 text-amber-400 hover:bg-neutral-900 border border-neutral-800'
              }`}
              title="Ver atletas a los que les falta realizar su test físico oficial"
            >
              <span>⏳ Sin Test Físico</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 font-mono font-bold">
                {boxAnalytics.pendingEvaluationCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEvalStatusFilter('with_body')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                evalStatusFilter === 'with_body'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'bg-neutral-950 text-emerald-400 hover:bg-neutral-900 border border-neutral-800'
              }`}
              title="Atletas con registros en báscula Renpho"
            >
              <span>⚖️ Con Pesaje</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 font-mono font-bold">
                {boxAnalytics.athletesWithBodyRecords}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEvalStatusFilter('pending_body')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                evalStatusFilter === 'pending_body'
                  ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                  : 'bg-neutral-950 text-neutral-400 hover:bg-neutral-900 border border-neutral-800'
              }`}
              title="Atletas sin ningún pesaje de bioimpedancia registrado"
            >
              <span>⚖️ Sin Pesaje</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/40 font-mono font-bold">
                {boxAnalytics.totalAthletes - boxAnalytics.athletesWithBodyRecords}
              </span>
            </button>
          </div>

          {/* LISTA RÁPIDA DE PENDIENTES DEL MES EN CURSO */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <span className="text-[10px] text-amber-400 uppercase font-bold shrink-0 pr-1 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Pendientes {formatYearMonthLabel(currentMonthKey)}:
            </span>
            <button
              type="button"
              onClick={() => setEvalStatusFilter(evalStatusFilter === 'pending_month_any' ? 'all' : 'pending_month_any')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                evalStatusFilter === 'pending_month_any'
                  ? 'bg-amber-500 text-black font-extrabold shadow-md shadow-amber-500/30'
                  : 'bg-neutral-950 text-amber-300 hover:bg-neutral-900 border border-amber-800/50'
              }`}
              title={`Atletas sin ninguna prueba registrada en ${formatYearMonthLabel(currentMonthKey)}`}
            >
              <span>⏳ Sin eval. mes</span>
              <span className="text-[10px] px-1.5 rounded-full bg-black/40 font-mono font-bold">
                {boxAnalytics.pendingMonthAnyCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEvalStatusFilter(evalStatusFilter === 'pending_month_strength' ? 'all' : 'pending_month_strength')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                evalStatusFilter === 'pending_month_strength'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'bg-neutral-950 text-blue-300 hover:bg-neutral-900 border border-blue-800/50'
              }`}
              title={`Atletas a los que les falta Fuerza 1RM en ${formatYearMonthLabel(currentMonthKey)}`}
            >
              <span>🏋️ Sin Fuerza 1RM</span>
              <span className="text-[10px] px-1.5 rounded-full bg-black/40 font-mono font-bold">
                {boxAnalytics.pendingMonthStrengthCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEvalStatusFilter(evalStatusFilter === 'pending_month_endurance' ? 'all' : 'pending_month_endurance')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                evalStatusFilter === 'pending_month_endurance'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                  : 'bg-neutral-950 text-rose-300 hover:bg-neutral-900 border border-rose-800/50'
              }`}
              title={`Atletas sin Cooper/Navette o Tiempo de Resistencia en ${formatYearMonthLabel(currentMonthKey)}`}
            >
              <span>⏱️ Sin Resistencia</span>
              <span className="text-[10px] px-1.5 rounded-full bg-black/40 font-mono font-bold">
                {boxAnalytics.pendingMonthEnduranceCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEvalStatusFilter(evalStatusFilter === 'pending_month_body' ? 'all' : 'pending_month_body')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                evalStatusFilter === 'pending_month_body'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'bg-neutral-950 text-emerald-300 hover:bg-neutral-900 border border-emerald-800/50'
              }`}
              title={`Atletas sin pesaje Renpho en ${formatYearMonthLabel(currentMonthKey)}`}
            >
              <span>⚖️ Sin Pesaje mes</span>
              <span className="text-[10px] px-1.5 rounded-full bg-black/40 font-mono font-bold">
                {boxAnalytics.pendingMonthBodyCount}
              </span>
            </button>
          </div>

          {evalStatusFilter.startsWith('pending_month_') && (
            <div className="p-2.5 rounded-2xl bg-amber-950/30 border border-amber-700/40 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-200 font-semibold">
                Mostrando <strong>{filteredAthletes.length}</strong> {filteredAthletes.length === 1 ? 'atleta pendiente' : 'atletas pendientes'} en{' '}
                <strong>{formatYearMonthLabel(currentMonthKey)}</strong>
                {evalStatusFilter === 'pending_month_strength' && ' (falta Fuerza 1RM)'}
                {evalStatusFilter === 'pending_month_endurance' && ' (falta Resistencia)'}
                {evalStatusFilter === 'pending_month_body' && ' (falta Pesaje Renpho)'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStaffViewSection('tests')}
                  className="px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] transition-colors"
                >
                  Ir a Sábana Masiva
                </button>
                <button
                  type="button"
                  onClick={() => setEvalStatusFilter('all')}
                  className="px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-[11px] transition-colors"
                >
                  Ver todos
                </button>
              </div>
            </div>
          )}

          {/* Search Input con botón de borrado rápido para celular */}
          <div className="relative">
        <Search className="w-4 h-4 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar atleta por nombre o email..."
          className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-blue-500 transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-white rounded-full bg-neutral-800 active:scale-95 transition-all"
            title="Borrar búsqueda"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* BANNER DE ACCIÓN MASIVA: VENCEN EN 3 DÍAS */}
      {colorFilter === 'due_soon' && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/80 via-neutral-900 to-red-950/50 border border-amber-500/50 space-y-2.5 shadow-lg animate-fade-in">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-white text-xs block">
                  {filteredAthletes.length} {filteredAthletes.length === 1 ? 'Atleta con corte' : 'Atletas con corte'} en los próximos 3 días
                </strong>
                <p className="text-[11px] text-amber-300/80">
                  Emitir recordatorio masivo de renovación a sus bandejas de entrada
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSendBatchReminderToDueSoon}
              disabled={filteredAthletes.length === 0 || isBatchSending}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-bold text-xs flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{isBatchSending ? 'Enviando...' : batchSentSuccess ? '¡Avisos Enviados!' : '📢 Enviar Aviso en Lote a Todos'}</span>
            </button>
          </div>
          {batchSentSuccess && (
            <div className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Se envió la notificación de renovación oficial a los atletas filtrados.</span>
            </div>
          )}
        </div>
      )}

      {/* Staff Management Notice: Control Manual vs Automático */}
      <div className="p-3 rounded-2xl bg-neutral-950/60 border border-neutral-800/80 text-[11px] text-neutral-400 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-neutral-200">Control Manual de Acceso:</strong> Recomendamos el control manual por el Coach con el botón directo de <em>Pausar / Reactivar</em>. Esto te da flexibilidad total para autorizar prórrogas o pagos en efectivo sin que un corte automático interrumpa la app del alumno.
        </p>
      </div>

      {/* Athletes List */}
      <div className="space-y-2.5">
        <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider block px-1">
          Atletas en Lista ({filteredAthletes.length})
        </span>

        {filteredAthletes.length === 0 ? (
          <div className="p-8 rounded-3xl bg-neutral-900/60 border border-neutral-800 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <strong className="text-white text-sm block font-brand">Base de Datos Lista (Solo Staff Oficial)</strong>
              <p className="text-xs text-neutral-400 mt-1 max-w-sm mx-auto leading-relaxed">
                No hay alumnos registrados. La plataforma está limpia para comenzar a registrar a tus atletas reales de Kinetix con su correo y plan.
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-2.5 flex-wrap">
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-500/25 transition-all active:scale-95"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Alta de Primer Alumno</span>
              </button>
              {isOwner && onRestoreDemoAthletes && (
                <button
                  onClick={onRestoreDemoAthletes}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium transition-all"
                  title="Cargar los 4 alumnos demo si deseas realizar pruebas visuales"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />
                  <span>Cargar Alumnos Demo (Pruebas)</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          filteredAthletes.map((athlete) => {
          const isNoCutoff = (
            athlete.membership.billingDayOfMonth === 0 ||
            athlete.membership.expiryDate === 'Permanente' ||
            athlete.membership.planName === 'Familia & Amigos (Sin Corte)' ||
            athlete.membership.planName === 'Cortesía / Beca (Sin Corte)'
          );
          const pg = getPaymentGroup(isNoCutoff ? 0 : athlete.membership.billingDayOfMonth);
          const isSuspended = athlete.membership.status === 'suspended';
          const isExpiringSoon = athlete.membership.status === 'expiring_soon';

          return (
            <div
              key={athlete.id}
              className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                isSuspended
                  ? 'bg-red-950/30 border-red-900/50 hover:border-red-700/60'
                  : 'bg-neutral-900/80 border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={athlete.name}
                    avatarUrl={athlete.avatarUrl}
                    role={athlete.role}
                    sizeClassName="w-9 h-9"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{athlete.name}</span>
                      {isSuspended && (
                        <span className="text-[9px] bg-red-600 text-white font-extrabold px-1.5 py-0.2 rounded uppercase">
                          Pausado
                        </span>
                      )}
                    </h4>
                    <span className="text-[10px] text-neutral-400 font-mono">{athlete.email}</span>
                  </div>
                </div>

                {/* Color Code Badge & Status */}
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${pg.badgeBg} ${pg.badgeBorder} ${pg.badgeText}`}>
                    <span>{pg.dotEmoji}</span>
                    <span>{isNoCutoff ? 'Sin Corte · Permanente' : `${pg.colorName} · Corte Día ${athlete.membership.billingDayOfMonth ?? 15}`}</span>
                  </span>

                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                    isSuspended 
                      ? 'bg-red-950 text-red-400 border border-red-800'
                      : isNoCutoff
                      ? 'bg-purple-950 text-purple-300 border border-purple-800'
                      : isExpiringSoon 
                      ? 'bg-amber-950 text-amber-400 border border-amber-800'
                      : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  }`}>
                    {isSuspended ? 'Acceso Pausado' : isNoCutoff ? 'Vitalicio' : isExpiringSoon ? 'Vence Pronto' : 'Al Día'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-2 border-t border-neutral-800/60 gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="text-[11px] text-neutral-300 flex items-center gap-1.5 flex-wrap">
                    <span className="text-neutral-400">Plan:</span>
                    <strong className="text-white font-semibold">{athlete.membership.planName}</strong>
                    {athlete.membership.hasNutritionPlan && (
                      <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded font-medium">
                        🥗 Nutrición
                      </span>
                    )}
                    {athlete.membership.personalCoach && (
                      <span className="text-[9px] bg-red-500/20 text-red-400 border border-red-500/30 px-1.5 py-0.5 rounded font-medium">
                        🏋️ Coach Jorge
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-neutral-400 flex items-center gap-1.5 flex-wrap">
                    <span>Pago vence:</span>
                    <strong className="text-white font-mono">{isNoCutoff ? 'Permanente' : athlete.membership.expiryDate}</strong>
                    <span>·</span>
                    <span className={`${pg.badgeText} font-semibold`}>
                      {isNoCutoff ? 'Sin fecha de corte (Familia & Amigos)' : `Corte Día ${athlete.membership.billingDayOfMonth ?? 15} de cada mes`}
                    </span>
                    {!isNoCutoff && isExpiringInNext3Days(athlete) && (
                      <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-bold flex items-center gap-1 animate-pulse">
                        <Clock className="w-3 h-3 text-amber-400" />
                        <span>Vence en ≤ 3 días</span>
                      </span>
                    )}
                  </div>
                  {/* LFPDPPP Consent Status + Carta Responsiva Indicator */}
                  <div className="text-[10px] flex items-center gap-2 flex-wrap pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      <span className="text-neutral-400">Privacidad:</span>
                      {consentHistory?.[athlete.id]?.some(c => c.privacy_notice_version === CURRENT_PRIVACY_NOTICE_VERSION && c.privacy_notice_accepted && c.sensitive_data_consent) ? (
                        <span className="text-emerald-400 font-semibold">✓ Aceptado</span>
                      ) : (
                        <span className="text-amber-400 font-medium">⚠️ Pendiente</span>
                      )}
                    </span>

                    <span className="text-neutral-700">·</span>

                    {athlete.emergencyContact?.waiver?.signedAt ? (
                      <button
                        type="button"
                        onClick={() => setWaiverViewTarget(athlete)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold transition-all cursor-pointer bg-emerald-950/60 hover:bg-emerald-900/70 border-emerald-700/60 text-emerald-300"
                        title={`Ver / Imprimir Carta Responsiva (${athlete.emergencyContact.waiver.bloodType || 'Ficha médica'})`}
                      >
                        <FileSignature className="w-3 h-3" />
                        <span>
                          ✓ Carta ({athlete.emergencyContact.waiver.signedMethod === 'physical_paper' ? 'Física' : athlete.emergencyContact.waiver.waiverType === 'minor' ? 'Menor' : 'Digital'})
                        </span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setWaiverSignTarget(athlete)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold transition-all cursor-pointer bg-amber-950/60 hover:bg-amber-900/70 border-amber-700/60 text-amber-300"
                          title="Capturar firma digital o ficha médica en gimnasio"
                        >
                          <FileSignature className="w-3 h-3" />
                          <span>⏳ Sin Carta</span>
                        </button>

                        {onUpdateAthleteProfile && (
                          <button
                            type="button"
                            onClick={() => {
                              const nowIso = new Date().toISOString();
                              const dateParts = formatMexicoCityDateParts(nowIso);
                              const prevEmergency = athlete.emergencyContact || { name: '', phone: '', relationship: '' };
                              const isMinor = Boolean(prevEmergency.isMinor);
                              onUpdateAthleteProfile(athlete.id, {
                                emergencyContact: {
                                  ...prevEmergency,
                                  waiver: {
                                    waiverId: `waiver-phys-${athlete.id}-${Date.now()}`,
                                    waiverType: isMinor ? 'minor' : 'adult',
                                    waiverVersion: CURRENT_LIABILITY_WAIVER_VERSION,
                                    signedByName: isMinor
                                      ? (prevEmergency.tutorName || 'Padre / Tutor (Archivo Físico)')
                                      : athlete.name,
                                    athleteName: athlete.name,
                                    tutorName: prevEmergency.tutorName,
                                    bloodType: 'Ver archivo físico',
                                    allergies: 'Ninguna',
                                    medicalConditions: 'Ninguno',
                                    emergencyContactName: prevEmergency.name || 'Ver archivo físico',
                                    emergencyContactPhone: prevEmergency.phone || 'Ver archivo físico',
                                    signatureDataUrl: '',
                                    signedAt: nowIso,
                                    signedDateDisplay: dateParts.fullDisplay,
                                    signedMethod: 'physical_paper',
                                    physicalNote: 'Carta Responsiva firmada en hoja física (Archivo Kinetix Functional Zone).',
                                  },
                                },
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold transition-all cursor-pointer bg-blue-950/60 hover:bg-blue-900/70 border-blue-700/60 text-blue-200"
                            title="Marcar que este alumno ya entregó su Carta Responsiva firmada en papel físico"
                          >
                            <span>✓ En Físico</span>
                          </button>
                        )}

                        {onSendBatchNotification && (
                          <button
                            type="button"
                            onClick={() => {
                              onSendBatchNotification(
                                'Carta Responsiva Pendiente · Kinetix',
                                `Hola ${athlete.name.split(' ')[0]}, tu Carta Responsiva está pendiente. Por favor fírmala al entrar en la app o entrega tu hoja física firmada en recepción.`,
                                [athlete.id]
                              );
                              setBatchSentSuccess(true);
                              setTimeout(() => setBatchSentSuccess(false), 3500);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold transition-all cursor-pointer bg-neutral-900 hover:bg-neutral-800 border-neutral-700 text-neutral-300"
                            title="Enviar aviso de Carta Responsiva pendiente al alumno"
                          >
                            <Bell className="w-2.5 h-2.5 text-amber-400" />
                            <span>Avisar</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Staff Actions for this Athlete */}
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  {/* Direct 1-Click Access Toggle (Pausar / Reactivar) */}
                  <button
                    onClick={() => handleQuickToggleAccess(athlete)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1 shadow-sm active:scale-95 ${
                      isSuspended
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                        : 'bg-red-950/70 hover:bg-red-900 border border-red-800/60 text-red-300'
                    }`}
                    title={isSuspended ? 'Reactivar acceso a la app' : 'Pausar acceso por pago pendiente'}
                  >
                    {isSuspended ? (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Reactivar</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3 fill-current" />
                        <span>Pausar</span>
                      </>
                    )}
                  </button>

                  {isExpiringInNext3Days(athlete) && onSendBatchNotification && (
                    <button
                      onClick={() => {
                        const billingDay = athlete.membership?.billingDayOfMonth || 15;
                        onSendBatchNotification(
                          'Recordatorio de Renovación Kinetix',
                          `Hola ${athlete.name.split(' ')[0]}, tu fecha de corte mensual (Día ${billingDay}) vence en los próximos días. Acércate a recepción o contacta a tu coach para renovar tu membresía.`,
                          [athlete.id]
                        );
                        setBatchSentSuccess(true);
                        setTimeout(() => setBatchSentSuccess(false), 3500);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-300 text-[11px] font-bold transition-all flex items-center gap-1 shadow-sm active:scale-95"
                      title="Enviar aviso de corte directo a la bandeja de este alumno"
                    >
                      <Bell className="w-3 h-3 text-amber-400" />
                      <span>Avisar Corte</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      try {
                        const saved = localStorage.getItem(`kinetix_pwd_${athlete.id}`) || athlete.password || 'kinetix123';
                        setAthleteToShareWhatsApp({ athlete, password: saved });
                      } catch {
                        setAthleteToShareWhatsApp({ athlete, password: 'kinetix123' });
                      }
                    }}
                    className="px-2.5 py-1 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition-all flex items-center gap-1 shadow-sm active:scale-95"
                    title="Compartir credenciales de acceso y corte por WhatsApp (abre WhatsApp para elegir contacto)"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400 fill-current" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    onClick={() => {
                      setSelectedAthleteForPayment(athlete);
                      setEditExpiryDate(athlete.membership.expiryDate);
                      setEditStatus(athlete.membership.status);
                      setEditPlan(athlete.membership.planName);
                      setEditBillingDay(athlete.membership.billingDayOfMonth || 15);
                      setEditName(athlete.name);
                      setEditUsername(athlete.username || athlete.name.toLowerCase().split(' ')[0].replace(/[^a-z0-9_]/g, ''));
                      setEditStaffRole('coach');
                      setUsernameError(null);
                      setEditEmail(athlete.email);
                      setEditPhone(athlete.phone);
                      setEditEmergencyName(athlete.emergencyContact?.name || '');
                      setEditEmergencyPhone(athlete.emergencyContact?.phone || '');
                      try {
                        const saved = localStorage.getItem(`kinetix_pwd_${athlete.id}`) || 'kinetix123';
                        setAthletePassword(saved);
                      } catch {
                        setAthletePassword('kinetix123');
                      }
                      setNewPasswordForAthlete('');
                      setShowAthletePassword(false);
                      setPasswordChangeSuccess(false);
                      setModalTab('membership');
                      setShowDeleteConfirm(false);
                    }}
                    className="px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700/70 text-white text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-sm"
                    title="Editar fecha de corte, color, contraseña o datos personales"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-blue-400" />
                    <span>Editar & Clave</span>
                  </button>

                  <button
                    onClick={() => onSelectUserToInspect(athlete)}
                    className="px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700/60 text-[11px] font-medium transition-colors flex items-center gap-1 active:scale-95"
                    title="Ver la app exactamente como la ve este alumno (Modo Alumno)"
                  >
                    <Eye className="w-3 h-3 text-blue-400" />
                    <span>Ver como Alumno</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenExpressForStaff('single', athlete.id)}
                    className="px-2 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-sm active:scale-95"
                    title="Captura Express de Fuerza (1RM) para este alumno"
                  >
                    <Zap className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>Express</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenQuickEditWeights(athlete)}
                    className="px-2 py-1 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/35 text-blue-300 text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-sm active:scale-95"
                    title="Editar o corregir evaluación completa: fecha, tiempos, Cooper y pesos"
                  >
                    <Pencil className="w-3 h-3 text-blue-400" />
                    <span>Editar Eval</span>
                  </button>

                  <button
                    onClick={() => onOpenTestEntryForUser(athlete, { mode: 'capture', tab: 'evolution' })}
                    className="px-2.5 py-1 rounded-xl bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-sm active:scale-95"
                    title="Registrar nuevo Test de Cooper (12 Min) y 1RM Máximos"
                  >
                    <Dumbbell className="w-3 h-3" />
                    <span>Evaluar</span>
                  </button>

                  {onOpenReportForUser && (
                    <button
                      onClick={() => onOpenReportForUser(athlete)}
                      className="px-2 py-1 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800/70 text-emerald-300 text-[11px] font-medium transition-colors flex items-center gap-1 shadow-sm active:scale-95"
                      title="Generar e imprimir Informe Oficial"
                    >
                      <Award className="w-3 h-3 text-emerald-400" />
                      <span>Reporte</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Indicador de Estado de Evaluación Física y Pesaje Renpho */}
              {(() => {
                const athleteEvals = evaluations.filter(e => e.userId === athlete.id).sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate));
                const latestEval = athleteEvals[0];

                const athleteBodies = bodyCompRecords.filter(b => b.userId === athlete.id).sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
                const latestBody = athleteBodies[0];

                const isLatestStrengthOnly = Boolean(latestEval && (latestEval.cooperTest?.sessionOmitted || latestEval.cooperTest?.statusReason === 'Jornada Solo Fuerza 1RM'));
                const isLatestEnduranceOnly = Boolean(latestEval && !isLatestStrengthOnly && (!latestEval.strengthRecords || latestEval.strengthRecords.length === 0));
                const latestWithAerobic = athleteEvals.find(e => !(e.cooperTest?.sessionOmitted || e.cooperTest?.statusReason === 'Jornada Solo Fuerza 1RM'));
                const latestWithStrength = athleteEvals.find(e => (e.strengthRecords?.length || 0) > 0);
                const completed1RMs = latestWithStrength?.strengthRecords?.filter(s => s.status === 'completed' && s.weightKg > 0).length || 0;

                return (
                  <div className="pt-2 border-t border-neutral-800/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {/* Status de Test Físico Oficial */}
                    <div className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                      latestEval 
                        ? 'bg-blue-950/20 border-blue-800/40 text-blue-200' 
                        : 'bg-amber-950/20 border-amber-800/40 text-amber-300'
                    }`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <Zap className={`w-3.5 h-3.5 shrink-0 ${latestEval ? 'text-blue-400' : 'text-amber-400'}`} />
                        <div className="min-w-0">
                          <span className="font-bold block text-white text-[11px] truncate">
                            {latestEval ? `✓ Test Físico: ${latestEval.evaluationDate}` : '⏳ Sin Test Físico'}
                          </span>
                          <span className="text-[10px] text-neutral-400 block truncate">
                            {latestEval
                              ? (isLatestStrengthOnly
                                  ? (latestWithAerobic
                                      ? `🏋️ Solo Fuerza 1RM · Aeróbico previo OK`
                                      : `🏋️ Solo Fuerza 1RM (${completed1RMs}/5)`)
                                  : isLatestEnduranceOnly
                                  ? (completed1RMs > 0
                                      ? `🏃 Solo Resistencia · ${completed1RMs}/5 1RM previas OK`
                                      : '🏃 Solo Resistencia registrada')
                                  : `${completed1RMs}/5 1RM registradas`)
                              : 'Pendiente de evaluar en sábana oficial'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenTestEntryForUser(athlete, {
                          mode: latestEval ? 'view' : 'capture',
                          tab: latestEval ? 'history' : 'evolution',
                        })}
                        className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                          latestEval 
                            ? 'bg-blue-600/30 hover:bg-blue-600 text-blue-200 hover:text-white' 
                            : 'bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black'
                        }`}
                        title={latestEval ? 'Ver último test e historial por meses' : 'Capturar evaluación física de este alumno'}
                      >
                        {latestEval ? 'Ver Meses' : '⚡ Evaluar'}
                      </button>
                    </div>

                    {/* Status de Bioimpedancia Renpho */}
                    <div className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                      latestBody 
                        ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-200' 
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                    }`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <Scale className={`w-3.5 h-3.5 shrink-0 ${latestBody ? 'text-emerald-400' : 'text-neutral-500'}`} />
                        <div className="min-w-0">
                          <span className="font-bold block text-white text-[11px] truncate">
                            {latestBody ? `⚖️ Pesaje: ${latestBody.recordedAt}` : '⚖️ Sin Pesaje Renpho'}
                          </span>
                          <span className="text-[10px] text-neutral-400 block truncate">
                            {latestBody
                              ? `${latestBody.weightKg} kg · ${latestBody.bodyFatPercent}% Grasa · ${latestBody.muscleMassPercent}% Músculo`
                              : 'Sin registro en báscula de bioimpedancia'}
                          </span>
                        </div>
                      </div>
                      {onOpenBodyCompForUser && (
                        <button
                          type="button"
                          onClick={() => onOpenBodyCompForUser(athlete, {
                            mode: latestBody ? 'view' : 'capture',
                            tab: latestBody ? 'history' : 'trends',
                          })}
                          className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                            latestBody 
                              ? 'bg-emerald-600/30 hover:bg-emerald-600 text-emerald-200 hover:text-white' 
                              : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
                          }`}
                          title={latestBody ? 'Consultar historial corporal por fechas' : 'Registrar primer pesaje Renpho'}
                        >
                          {latestBody ? 'Historial' : '+ Pesar'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })
      )}
      </div>
      </>
      )}

      {/* MODAL: ALTA DE ATLETA POR CORREO */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white font-brand">Alta de Atleta por Email</h3>
                <p className="text-xs text-neutral-400">Asigna plan, código de color de pago y credenciales</p>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-neutral-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createdSuccessMsg && createdAthleteData ? (
              <div className="p-5 text-center space-y-3.5 animate-fade-in">
                <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">¡Atleta Creado con Éxito!</h4>
                  <p className="text-xs text-neutral-400 mt-1">
                    La cuenta de <strong className="text-white">{createdAthleteData.athlete.name}</strong> está lista en el sistema.
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-neutral-950 border border-neutral-800 text-left text-xs space-y-1.5">
                  <div className="flex justify-between items-center text-neutral-300">
                    <span>Usuario:</span>
                    <strong className="text-white font-mono">@{createdAthleteData.athlete.username}</strong>
                  </div>
                  <div className="flex justify-between items-center text-neutral-300">
                    <span>Contraseña:</span>
                    <strong className="text-emerald-400 font-mono">{createdAthleteData.password}</strong>
                  </div>
                  <div className="flex justify-between items-center text-neutral-300">
                    <span>Corte Mensual:</span>
                    <strong className="text-blue-400 font-mono">
                      {createdAthleteData.athlete.membership?.billingDayOfMonth === 0 
                        ? 'Sin Corte (Permanente)' 
                        : `Día ${createdAthleteData.athlete.membership?.billingDayOfMonth || 15} de cada mes`}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const toShare = createdAthleteData;
                    setShowCreateModal(false);
                    setCreatedSuccessMsg(false);
                    setCreatedAthleteData(null);
                    setName('');
                    setEmail('');
                    setCustomUsername('');
                    setPlanName('Kinetix');
                    setBillingDay(15);
                    setInitialPassword('kinetix123');
                    setAthleteToShareWhatsApp(toShare);
                  }}
                  className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                  <span>Enviar Credenciales por WhatsApp Ahora</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setCreatedSuccessMsg(false);
                    setCreatedAthleteData(null);
                    setName('');
                    setEmail('');
                    setCustomUsername('');
                    setPlanName('Kinetix');
                    setBillingDay(15);
                    setInitialPassword('kinetix123');
                    setCreateIsMinor(false);
                    setCreateTutorName('');
                    setCreatePhysicalWaiverSigned(false);
                  }}
                  className="w-full py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium transition-colors"
                >
                  Cerrar y Compartir Después
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
                {createError && (
                  <div className="p-3 rounded-2xl bg-red-950/80 border border-red-800 text-xs text-red-200 flex items-start gap-2 animate-fade-in">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{createError}</span>
                  </div>
                )}
                <div>
                  <label className="text-neutral-300 font-medium block mb-1">Nombre Completo del Atleta</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Rodrigo Silva"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="text-neutral-300 font-medium block mb-1 flex items-center justify-between">
                    <span>Nombre de Usuario (Opcional)</span>
                    <span className="text-[10px] text-neutral-500 font-mono">Autogenerado si está vacío</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-mono text-xs">@</span>
                    <input
                      type="text"
                      value={customUsername}
                      onChange={(e) => setCustomUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      placeholder="rodrigo"
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-7 pr-3 py-2 text-white font-mono text-xs focus:border-red-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-neutral-300 font-medium block">Correo Electrónico (Opcional)</label>
                    <span className="text-[10px] text-neutral-400 font-mono">No obligatorio</span>
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alumno@ejemplo.com (Opcional: Si no tiene, se genera automático)"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                  />
                  <p className="text-[10px] text-neutral-400 mt-1">
                    💡 Si el alumno no tiene o no desea dar correo, déjalo vacío. La app le creará un acceso interno automático.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-neutral-300 font-medium block">Contraseña Inicial de Acceso</label>
                    <span className="text-[10px] text-emerald-400 font-mono font-semibold">Fácil y Segura</span>
                  </div>
                  <input
                    type="text"
                    value={initialPassword}
                    onChange={(e) => setInitialPassword(e.target.value)}
                    placeholder="kinetix123"
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-red-500 outline-none"
                    required
                  />
                  <p className="text-[10px] text-neutral-400 mt-1 leading-tight">
                    💡 Dale esta contraseña al alumno. Podrá ingresar de inmediato desde su celular y cambiarla en cualquier momento desde su perfil sin depender de correos.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-neutral-300 font-medium block mb-1">Género</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                    >
                      <option value="male">Masculino</option>
                      <option value="female">Femenino</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-neutral-300 font-medium block mb-1">Estatura (cm)</label>
                    <input
                      type="number"
                      value={heightCm}
                      onChange={(e) => setHeightCm(parseInt(e.target.value) || 170)}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="text-neutral-300 font-medium block mb-1">Plan Oficial Kinetix</label>
                  <select
                    value={planName}
                    onChange={(e) => {
                      const p = e.target.value as KinetixPlanName;
                      setPlanName(p);
                      if (p === 'Familia & Amigos (Sin Corte)' || p === 'Cortesía / Beca (Sin Corte)') {
                        setBillingDay(0);
                      }
                    }}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                  >
                    <option value="Kinetix">Kinetix · Funcional & Fuerza</option>
                    <option value="Kinetix con Nutrición">Kinetix con Nutrición · Asesoría Nutricional Incluida</option>
                    <option value="Entrenos Personalizados (Coach Jorge)">Entrenos Personalizados (Coach Jorge) · 1 a 1 + Nutrición</option>
                    <option value="Familia & Amigos (Sin Corte)">⭐ Familia & Amigos (Sin Corte / Permanente / $0)</option>
                    <option value="Cortesía / Beca (Sin Corte)">🎁 Cortesía / Beca Especial (Sin Corte / Permanente / $0)</option>
                  </select>
                </div>

                {/* HORARIO / CÓDIGOS DE COLOR DE PAGO INTERACTIVOS */}
                <div>
                  <label className="text-neutral-300 font-medium block mb-1.5 flex items-center justify-between">
                    <span>Horario de Pago · Código de Color:</span>
                    <span className="text-[10px] text-blue-400 font-semibold font-mono">
                      {billingDay === 0 ? '⭐ Sin Corte (Permanente)' : `Día ${billingDay} (${getPaymentGroup(billingDay).colorName})`}
                    </span>
                  </label>

                  <div className="grid grid-cols-2 gap-2 mb-2">
                    {OFFICIAL_COLORS.map(c => {
                      const isSelected = billingDay === c.day;
                      return (
                        <button
                          key={c.day}
                          type="button"
                          onClick={() => setBillingDay(c.day)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            isSelected ? c.btnActive : c.btnInactive
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold">
                            <span>{c.emoji}</span>
                            <span>{c.colorName} (Día {c.day})</span>
                          </div>
                          <span className="text-[10px] opacity-80 block mt-0.5">
                            Pago vence día {c.day}
                          </span>
                        </button>
                      );
                    })}

                    {/* Botón Sin Corte (Familia & Amigos) */}
                    <button
                      type="button"
                      onClick={() => {
                        setBillingDay(0);
                        if (planName === 'Kinetix') setPlanName('Familia & Amigos (Sin Corte)');
                      }}
                      className={`col-span-2 p-2.5 rounded-xl border text-left transition-all ${
                        billingDay === 0 ? NO_CUTOFF_CONFIG.btnActive : NO_CUTOFF_CONFIG.btnInactive
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        <span>{NO_CUTOFF_CONFIG.emoji}</span>
                        <span>{NO_CUTOFF_CONFIG.desc}</span>
                      </div>
                      <span className="text-[10px] opacity-80 block mt-0.5">
                        Sin fecha de corte mensual, sin cobro, acceso vitalicio para familiares y amigos
                      </span>
                    </button>
                  </div>

                  <p className="text-[10px] text-neutral-500 leading-tight">
                    El atleta y el coach verán este código de color y la fecha fija de vencimiento en su app oficial.
                  </p>
                </div>

                {/* Carta Responsiva (Menor / Ya firmada en físico) */}
                <div className="p-3 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2.5 text-xs">
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    <FileSignature className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Carta Responsiva (Físico / Menor de Edad)</span>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-neutral-300">
                    <input
                      type="checkbox"
                      checked={createIsMinor}
                      onChange={(e) => setCreateIsMinor(e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-900 text-red-600"
                    />
                    <span>Es menor de edad (Carta firmada por Padre / Tutor)</span>
                  </label>

                  {createIsMinor && (
                    <input
                      type="text"
                      value={createTutorName}
                      onChange={(e) => setCreateTutorName(e.target.value)}
                      placeholder="Nombre completo del Padre, Madre o Tutor(a)"
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                    />
                  )}

                  <label className="flex items-center gap-2 cursor-pointer text-emerald-300 font-medium">
                    <input
                      type="checkbox"
                      checked={createPhysicalWaiverSigned}
                      onChange={(e) => setCreatePhysicalWaiverSigned(e.target.checked)}
                      className="rounded border-neutral-700 bg-neutral-900 text-emerald-500"
                    />
                    <span>✓ Ya entregó Carta Responsiva firmada en físico</span>
                  </label>
                </div>

                {/* Legal Consent Preview Notice */}
                <div className="p-3 rounded-2xl bg-blue-950/40 border border-blue-500/30 text-[11px] text-blue-200 space-y-1">
                  <div className="font-semibold text-blue-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>Aviso Previo de Consentimiento LFPDPPP</span>
                  </div>
                  <p className="text-neutral-300 text-[10px] leading-relaxed">
                    Al completar el alta, la cuenta queda creada. Al primer acceso del alumno, el sistema le desplegará de forma obligatoria e ineludible el <strong>Aviso de Privacidad Integral</strong>{createPhysicalWaiverSigned ? ' (su Carta Responsiva ya quedará registrada como firmada en físico).' : ' y su Carta Responsiva.'}
                  </p>
                </div>

                {/* Staff admin session preservation notice */}
                <div className="p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] text-neutral-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Al guardar, el atleta se añadirá a la lista oficial y permanecerás dentro de tu panel de Coach/Staff.</span>
                </div>

                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold transition-colors shadow-md shadow-red-500/25 active:scale-95"
                  >
                    Generar Alta y Guardar
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: CONTROL TOTAL DEL ATLETA (EDICIÓN MANUAL COMPLETA & PAUSA DE ACCESO) */}
      {selectedAthleteForPayment && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl p-5 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white font-brand flex items-center gap-2">
                  {selectedAthleteForPayment.role === 'staff' ? (
                    <>
                      <UserCog className="w-4 h-4 text-amber-500" />
                      <span>Editar Perfil de Coach / Dueño</span>
                    </>
                  ) : (
                    <>
                      <SlidersHorizontal className="w-4 h-4 text-red-500" />
                      <span>Control Total del Atleta</span>
                    </>
                  )}
                </h3>
                <p className="text-xs text-neutral-400">
                  {selectedAthleteForPayment.role === 'staff' ? 'Staff: ' : 'Atleta: '}
                  <strong className="text-white">{selectedAthleteForPayment.name}</strong>
                  {selectedAthleteForPayment.username && (
                    <span className="text-neutral-500 ml-1 font-mono">(@{selectedAthleteForPayment.username})</span>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedAthleteForPayment.role === 'athlete' && (
                  <button
                    type="button"
                    onClick={() => {
                      const pass = athletePassword || 'kinetix123';
                      setAthleteToShareWhatsApp({ athlete: selectedAthleteForPayment, password: pass });
                    }}
                    className="px-2.5 py-1 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1 transition-all active:scale-95"
                    title="Compartir credenciales por WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400 fill-current" />
                    <span className="hidden sm:inline">Compartir</span> WhatsApp
                  </button>
                )}
                <button
                  onClick={() => setSelectedAthleteForPayment(null)}
                  className="text-neutral-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex rounded-xl bg-neutral-950 p-1 border border-neutral-800 text-xs">
              {selectedAthleteForPayment.role === 'athlete' && (
                <button
                  type="button"
                  onClick={() => setModalTab('membership')}
                  className={`flex-1 py-1.5 rounded-lg font-medium transition-all ${
                    modalTab === 'membership' ? 'bg-neutral-800 text-white shadow-sm font-bold' : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Plan & Acceso
                </button>
              )}
              <button
                type="button"
                onClick={() => setModalTab('profile')}
                className={`flex-1 py-1.5 rounded-lg font-medium transition-all ${
                  modalTab === 'profile' ? 'bg-neutral-800 text-white shadow-sm font-bold' : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {selectedAthleteForPayment.role === 'staff' ? 'Datos & Rol' : 'Datos Personales'}
              </button>
              <button
                type="button"
                onClick={() => setModalTab('security')}
                className={`flex-1 py-1.5 rounded-lg font-medium transition-all ${
                  modalTab === 'security' ? 'bg-neutral-800 text-white shadow-sm font-bold' : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                🔐 Contraseña
              </button>
            </div>

            {savePaymentSuccess ? (
              <div className="p-6 text-center text-emerald-400 space-y-2">
                <CheckCircle2 className="w-12 h-12 mx-auto animate-bounce" />
                <div className="font-bold text-base">¡Cambios guardados con éxito!</div>
                <p className="text-xs text-neutral-400">Los datos y permisos del atleta han sido actualizados en la plataforma.</p>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {modalTab === 'membership' && (
                  <>
                    {/* CONTROL MANUAL DE ACCESO (PAUSAR TEMPORAL / CANCELAR / REACTIVAR) */}
                    <div className={`p-4 rounded-2xl border space-y-2.5 transition-all ${
                      editStatus === 'suspended'
                        ? 'bg-amber-950/40 border-amber-800'
                        : editStatus === 'canceled'
                        ? 'bg-neutral-900 border-neutral-700'
                        : 'bg-neutral-950 border-neutral-800'
                    }`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {editStatus === 'suspended' ? (
                            <Pause className="w-4 h-4 text-amber-400" />
                          ) : editStatus === 'canceled' ? (
                            <X className="w-4 h-4 text-neutral-400" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          )}
                          <span className="font-bold text-white text-xs">Estado de Cuenta & Acceso:</span>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                          editStatus === 'suspended'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : editStatus === 'canceled'
                            ? 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                            : 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        }`}>
                          {editStatus === 'suspended' ? 'PAUSADO (1 MES / RETOMA)' : editStatus === 'canceled' ? 'CANCELADO' : 'ACCESO ACTIVO'}
                        </span>
                      </div>

                      {/* 3 Clear Status Buttons */}
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditStatus('active')}
                          className={`py-2 px-2 rounded-xl font-bold flex flex-col items-center justify-center gap-1 text-[11px] transition-all ${
                            editStatus === 'active'
                              ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-500/50'
                              : 'bg-neutral-900 text-neutral-400 border border-neutral-800 hover:text-white'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Activo</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditStatus('suspended')}
                          className={`py-2 px-2 rounded-xl font-bold flex flex-col items-center justify-center gap-1 text-[11px] transition-all ${
                            editStatus === 'suspended'
                              ? 'bg-amber-600 text-white shadow-md ring-2 ring-amber-500/50'
                              : 'bg-neutral-900 text-neutral-400 border border-neutral-800 hover:text-white'
                          }`}
                          title="Para alumnos que pausan por viaje o 1 mes y volverán (conserva todos sus datos)"
                        >
                          <Pause className="w-3.5 h-3.5 fill-current" />
                          <span>Pausar (1 mes)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditStatus('canceled')}
                          className={`py-2 px-2 rounded-xl font-bold flex flex-col items-center justify-center gap-1 text-[11px] transition-all ${
                            editStatus === 'canceled'
                              ? 'bg-neutral-700 text-white shadow-md ring-2 ring-neutral-500/50'
                              : 'bg-neutral-900 text-neutral-400 border border-neutral-800 hover:text-white'
                          }`}
                          title="Baja administrativa de membresía"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancelar</span>
                        </button>
                      </div>

                      <p className="text-[10px] text-neutral-400 leading-relaxed pt-0.5">
                        💡 <strong>Pausar</strong> preserva todo el historial de pesajes, Cooper y fotos del alumno intactos para cuando regrese. <strong>Eliminar definitivamente</strong> (abajo) solo se usa para borrar la cuenta de raíz.
                      </p>
                    </div>

                    {/* ASIGNACIÓN DE HORARIO DE PAGO POR CÓDIGO DE COLOR */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-neutral-300 font-medium block">
                          Horario de Pago · Código de Color Asignado:
                        </label>
                        <span className="text-[10px] font-mono text-neutral-400 font-bold">
                          {editBillingDay === 0 ? '⭐ Sin Corte (Permanente)' : `Día ${editBillingDay} (${getPaymentGroup(editBillingDay).colorName})`}
                        </span>
                      </div>

                      {/* 4 Official Color Buttons + Sin Corte */}
                      <div className="grid grid-cols-2 gap-2">
                        {OFFICIAL_COLORS.map(c => {
                          const isSelected = editBillingDay === c.day;
                          return (
                            <button
                              key={c.day}
                              type="button"
                              onClick={() => {
                                setEditBillingDay(c.day);
                                const newExpiry = calculateNextExpiryFromDay(c.day);
                                setEditExpiryDate(newExpiry);
                              }}
                              className={`p-2.5 rounded-xl border text-left transition-all ${
                                isSelected ? c.btnActive : c.btnInactive
                              }`}
                            >
                              <div className="flex items-center gap-1.5 font-bold">
                                <span>{c.emoji}</span>
                                <span>{c.colorName}</span>
                              </div>
                              <div className="text-[10px] opacity-80 mt-0.5">
                                Pago vence día {c.day} de cada mes
                              </div>
                            </button>
                          );
                        })}

                        {/* Botón Sin Corte (Familia & Amigos) */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditBillingDay(0);
                            setEditExpiryDate('Permanente');
                            if (editPlan === 'Kinetix') setEditPlan('Familia & Amigos (Sin Corte)');
                          }}
                          className={`col-span-2 p-2.5 rounded-xl border text-left transition-all ${
                            editBillingDay === 0 ? NO_CUTOFF_CONFIG.btnActive : NO_CUTOFF_CONFIG.btnInactive
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-bold">
                            <span>{NO_CUTOFF_CONFIG.emoji}</span>
                            <span>{NO_CUTOFF_CONFIG.desc}</span>
                          </div>
                          <div className="text-[10px] opacity-80 mt-0.5">
                            Sin cobros ni cortes mensuales · Acceso permanente vitalicio
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* Plan Selection */}
                    <div>
                      <label className="text-neutral-300 font-medium block mb-1">Plan Oficial Asignado:</label>
                      <select
                        value={editPlan}
                        onChange={(e) => {
                          const p = e.target.value as KinetixPlanName;
                          setEditPlan(p);
                          if (p === 'Familia & Amigos (Sin Corte)' || p === 'Cortesía / Beca (Sin Corte)') {
                            setEditBillingDay(0);
                            setEditExpiryDate('Permanente');
                          }
                        }}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-medium text-xs focus:border-red-500 outline-none"
                      >
                        <option value="Kinetix">Kinetix · Funcional & Fuerza</option>
                        <option value="Kinetix con Nutrición">Kinetix con Nutrición · Asesoría Nutricional Incluida</option>
                        <option value="Entrenos Personalizados (Coach Jorge)">Entrenos Personalizados (Coach Jorge) · 1 a 1 + Nutrición</option>
                        <option value="Familia & Amigos (Sin Corte)">⭐ Familia & Amigos (Sin Corte / Permanente / $0)</option>
                        <option value="Cortesía / Beca (Sin Corte)">🎁 Cortesía / Beca Especial (Sin Corte / Permanente / $0)</option>
                      </select>
                    </div>

                    {/* Quick 1-click renewal */}
                    <div className="p-3 rounded-2xl bg-neutral-950/60 border border-neutral-800 space-y-2">
                      <label className="text-neutral-300 font-medium block">Fecha Límite de Pago en Calendario:</label>
                      <div className="flex gap-2 items-center">
                        {editExpiryDate === 'Permanente' ? (
                          <div className="flex-1 bg-neutral-950 border border-purple-500/40 rounded-xl px-3 py-2 text-purple-300 font-mono text-xs font-bold flex items-center justify-between">
                            <span>⭐ Permanente (Sin Corte)</span>
                            <button
                              type="button"
                              onClick={() => {
                                const d = new Date();
                                d.setDate(d.getDate() + 30);
                                setEditExpiryDate(d.toISOString().slice(0, 10));
                                setEditBillingDay(15);
                              }}
                              className="text-[10px] text-neutral-400 hover:text-white underline ml-2"
                            >
                              Cambiar a fecha fija
                            </button>
                          </div>
                        ) : (
                          <>
                            <input
                              type="date"
                              value={editExpiryDate}
                              onChange={(e) => setEditExpiryDate(e.target.value)}
                              className="flex-1 bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-red-500 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const d = new Date();
                                d.setDate(d.getDate() + 30);
                                setEditExpiryDate(d.toISOString().slice(0, 10));
                                setEditStatus('active');
                              }}
                              className="py-2 px-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 font-semibold text-xs transition-all whitespace-nowrap"
                            >
                              +30 Días
                            </button>
                          </>
                        )}
                      </div>
                      <p className="text-[10px] text-neutral-500">
                        {editExpiryDate === 'Permanente' 
                          ? 'Membresía vitalicia sin cortes ni recordatorios de pago para este atleta.' 
                          : 'Esta fecha se muestra en el widget permanente de la app del atleta.'}
                      </p>
                    </div>

                    {/* Quick Access to Technical Tools for this athlete */}
                    <div className="pt-2 border-t border-neutral-800 space-y-1.5">
                      <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block">
                        Herramientas Técnicas Directas:
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedAthleteForPayment) {
                              const athlete = selectedAthleteForPayment;
                              setSelectedAthleteForPayment(null);
                              onOpenTestEntryForUser(athlete);
                            }
                          }}
                          className="p-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 font-semibold text-[11px] flex flex-col items-center justify-center gap-1 transition-all"
                          title="Registrar Test de Cooper o Fuerza 1RM"
                        >
                          <Dumbbell className="w-3.5 h-3.5 text-red-400" />
                          <span>Evaluar Tests</span>
                        </button>

                        {onOpenBodyCompForUser && (
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedAthleteForPayment) {
                                const athlete = selectedAthleteForPayment;
                                setSelectedAthleteForPayment(null);
                                onOpenBodyCompForUser(athlete);
                              }
                            }}
                            className="p-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 font-semibold text-[11px] flex flex-col items-center justify-center gap-1 transition-all"
                            title="Registrar o ver Bioimpedancia Renpho"
                          >
                            <Scale className="w-3.5 h-3.5 text-blue-400" />
                            <span>Bioimpedancia</span>
                          </button>
                        )}

                        {onOpenReportForUser && (
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedAthleteForPayment) {
                                const athlete = selectedAthleteForPayment;
                                setSelectedAthleteForPayment(null);
                                onOpenReportForUser(athlete);
                              }
                            }}
                            className="p-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-semibold text-[11px] flex flex-col items-center justify-center gap-1 transition-all"
                            title="Generar e imprimir Informe Oficial"
                          >
                            <Award className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Ver Dictamen</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {modalTab === 'profile' && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-neutral-300 font-medium block mb-1">
                        {selectedAthleteForPayment.role === 'staff' ? 'Nombre Completo del Coach / Dueño' : 'Nombre Completo del Atleta'}
                      </label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-neutral-300 font-medium block mb-1 flex items-center justify-between">
                        <span>Nombre de Usuario (Para Iniciar Sesión)</span>
                        <span className="text-[10px] text-neutral-500 font-mono">Único · Sin espacios</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-mono text-xs">@</span>
                        <input
                          type="text"
                          value={editUsername}
                          onChange={(e) => {
                            setUsernameError(null);
                            setEditUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''));
                          }}
                          placeholder="ej. juan / leslie"
                          className={`w-full bg-neutral-950 border rounded-xl pl-7 pr-3 py-2 text-white text-xs font-mono outline-none ${
                            usernameError ? 'border-red-500' : 'border-neutral-800 focus:border-blue-500'
                          }`}
                        />
                      </div>
                      {usernameError ? (
                        <p className="text-[11px] text-red-400 mt-1 font-semibold">{usernameError}</p>
                      ) : (
                        <p className="text-[10px] text-neutral-500 mt-1">
                          El usuario podrá ingresar con este alias o con su correo en el portal.
                        </p>
                      )}
                    </div>

                    {selectedAthleteForPayment.role === 'staff' && (
                      <div>
                        <label className="text-neutral-300 font-medium block mb-1">Rol de Permisos en Kinetix</label>
                        <select
                          value={editStaffRole}
                          onChange={(e) => setEditStaffRole(e.target.value as 'owner' | 'coach' | 'nutritionist')}
                          className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                        >
                          <option value="owner">Dueño/a (Control Total: Finanzas, Base de Datos, Atletas y Coaches)</option>
                          <option value="coach">Entrenador/a (Gestión de Tests Físicos, 1RM y Pesajes)</option>
                          <option value="nutritionist">Nutrióloga/o (Sin Cortes de Membresía, Bioimpedancia Renpho y Dietética)</option>
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="text-neutral-300 font-medium block mb-1">Correo Electrónico (Login)</label>
                      <input
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-neutral-300 font-medium block mb-1">Teléfono Móvil / WhatsApp</label>
                      <input
                        type="tel"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="Ej. +52 55 1234 5678"
                        className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                      />
                    </div>

                    {selectedAthleteForPayment.role === 'athlete' && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-neutral-300 font-medium block mb-1">Contacto Emergencia</label>
                            <input
                              type="text"
                              value={editEmergencyName}
                              onChange={(e) => setEditEmergencyName(e.target.value)}
                              placeholder="Nombre familiar"
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                            />
                          </div>
                          <div>
                            <label className="text-neutral-300 font-medium block mb-1">Teléfono Emergencia</label>
                            <input
                              type="tel"
                              value={editEmergencyPhone}
                              onChange={(e) => setEditEmergencyPhone(e.target.value)}
                              placeholder="Teléfono"
                              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                            />
                          </div>
                        </div>

                        {/* Carta Responsiva & Ficha Médica desde Perfil */}
                        <div className="p-3 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-white block">
                              Carta Responsiva &amp; Ficha Médica
                            </span>
                            <span className="text-[10px] text-neutral-400 block truncate">
                              {selectedAthleteForPayment.emergencyContact?.waiver?.signedAt
                                ? `Firmada (${selectedAthleteForPayment.emergencyContact.waiver.waiverType === 'minor' ? 'Menor / Tutor' : 'Adulto'}) · Sangre: ${selectedAthleteForPayment.emergencyContact.waiver.bloodType || 'N/E'}`
                                : 'Pendiente de firma (Adulto o Menor/Tutor)'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const target = selectedAthleteForPayment;
                              setSelectedAthleteForPayment(null);
                              if (target.emergencyContact?.waiver?.signedAt) {
                                setWaiverViewTarget(target);
                              } else {
                                setWaiverSignTarget(target);
                              }
                            }}
                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors"
                          >
                            <FileSignature className="w-3.5 h-3.5" />
                            <span>{selectedAthleteForPayment.emergencyContact?.waiver?.signedAt ? 'Ver / Imprimir' : 'Firmar Ahora'}</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {modalTab === 'security' && (
                  <div className="space-y-4">
                    {/* Current Password Reveal Card */}
                    <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                          <Lock className="w-4 h-4 text-blue-400" />
                          <span>Contraseña Actual del Alumno:</span>
                        </span>
                        <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-950/80 border border-emerald-800/80 px-2 py-0.5 rounded-full">
                          Acceso Dueños
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                        <span className="font-mono text-sm tracking-wider text-white font-bold">
                          {showAthletePassword ? athletePassword : '••••••••••••'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAthletePassword(!showAthletePassword)}
                          className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-xs flex items-center gap-1 transition-colors"
                        >
                          {showAthletePassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          <span>{showAthletePassword ? 'Ocultar' : 'Revelar Clave'}</span>
                        </button>
                      </div>

                      <p className="text-[10px] text-neutral-400 leading-tight">
                        Si el alumno olvidó su contraseña o no puede ingresar, puedes leérsela directamente o asignarle una nueva a continuación.
                      </p>
                    </div>

                    {/* Quick WhatsApp Share Button inside Security Tab */}
                    {selectedAthleteForPayment.role === 'athlete' && (
                      <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-800/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                            <MessageCircle className="w-4 h-4 text-emerald-400 fill-current" />
                            <span>Enviar Credenciales por WhatsApp:</span>
                          </span>
                          <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800">
                            1 Toque
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-300 leading-relaxed">
                          Envía a su WhatsApp el mensaje pre-redactado con su usuario (@{selectedAthleteForPayment.username || 'usuario'}), clave, enlace directo a la app y recordatorio de fecha de corte.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setAthleteToShareWhatsApp({
                              athlete: selectedAthleteForPayment,
                              password: athletePassword || 'kinetix123'
                            });
                          }}
                          className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 active:scale-95 transition-all"
                        >
                          <MessageCircle className="w-4 h-4 fill-current" />
                          <span>Abrir WhatsApp & Elegir Contacto</span>
                        </button>
                      </div>
                    )}

                    {/* Change or Reset Password Card */}
                    <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2.5">
                      <span className="text-xs font-semibold text-neutral-300 flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-red-400" />
                        <span>Asignar Nueva Contraseña al Alumno:</span>
                      </span>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={newPasswordForAthlete}
                          onChange={(e) => setNewPasswordForAthlete(e.target.value)}
                          placeholder="Escribe nueva clave (ej. kz2026)"
                          className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-red-500 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleOwnerUpdatePassword(newPasswordForAthlete)}
                          disabled={!newPasswordForAthlete.trim()}
                          className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white font-bold text-xs transition-all shadow-md active:scale-95 shrink-0"
                        >
                          Guardar Clave
                        </button>
                      </div>

                      <div className="pt-1 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={handleGenerateRandomPassword}
                          className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
                        >
                          <span>🎲 Generar contraseña aleatoria (ej. kz4812)</span>
                        </button>
                      </div>

                      {passwordChangeSuccess && (
                        <div className="p-2.5 rounded-xl bg-emerald-950/90 border border-emerald-800 text-emerald-200 text-xs flex items-center gap-2 animate-fade-in font-medium">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>¡Contraseña actualizada con éxito! La nueva clave es: <strong className="text-white font-mono">{athletePassword}</strong></span>
                        </div>
                      )}

                      {onSwitchUser && selectedAthleteForPayment.role === 'athlete' && (
                        <div className="pt-2 border-t border-neutral-800">
                          <button
                            type="button"
                            onClick={() => {
                              const target = selectedAthleteForPayment;
                              setSelectedAthleteForPayment(null);
                              onSwitchUser(target);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 font-semibold text-xs transition-all flex items-center justify-center gap-1.5 active:scale-95"
                          >
                            <KeyRound className="w-3.5 h-3.5 text-blue-400" />
                            <span>Iniciar Sesión como este Alumno (Modo Prueba)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Save and Cancel buttons */}
                <div className="flex gap-2 pt-2 border-t border-neutral-800">
                  <button
                    type="button"
                    onClick={() => {
                      setUsernameError(null);
                      setSelectedAthleteForPayment(null);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-neutral-800 text-neutral-300 font-medium hover:bg-neutral-700 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const cleanUsername = editUsername.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
                      if (cleanUsername) {
                        const isTaken = users.some(
                          u => u.id !== selectedAthleteForPayment.id && u.username?.toLowerCase() === cleanUsername
                        );
                        if (isTaken) {
                          setUsernameError(`El nombre de usuario "@${cleanUsername}" ya pertenece a otro miembro. Debe ser único.`);
                          setModalTab('profile');
                          return;
                        }
                      }

                      if (selectedAthleteForPayment.role === 'athlete' && onUpdateUserMembership) {
                        onUpdateUserMembership(
                          selectedAthleteForPayment.id, 
                          editStatus, 
                          editExpiryDate,
                          editPlan,
                          editBillingDay
                        );
                      }

                      if (onUpdateAthleteProfile) {
                        onUpdateAthleteProfile(selectedAthleteForPayment.id, {
                          name: editName.trim(),
                          email: editEmail.trim().toLowerCase(),
                          phone: editPhone.trim(),
                          username: cleanUsername || undefined,
                          staffRole: selectedAthleteForPayment.role === 'staff' ? editStaffRole : undefined,
                          emergencyContact: selectedAthleteForPayment.role === 'athlete' ? {
                            ...selectedAthleteForPayment.emergencyContact,
                            name: editEmergencyName,
                            phone: editEmergencyPhone,
                            waiver: selectedAthleteForPayment.emergencyContact?.waiver
                              ? {
                                  ...selectedAthleteForPayment.emergencyContact.waiver,
                                  emergencyContactName:
                                    editEmergencyName.trim() ||
                                    selectedAthleteForPayment.emergencyContact.waiver.emergencyContactName,
                                  emergencyContactPhone:
                                    editEmergencyPhone.trim() ||
                                    selectedAthleteForPayment.emergencyContact.waiver.emergencyContactPhone,
                                }
                              : undefined,
                          } : undefined
                        });
                      }

                      setSavePaymentSuccess(true);
                      setTimeout(() => {
                        setSavePaymentSuccess(false);
                        setSelectedAthleteForPayment(null);
                      }, 1200);
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold shadow-md shadow-red-500/25 active:scale-95 transition-all"
                  >
                    Guardar Cambios
                  </button>
                </div>

                {/* DANGER ZONE: Eliminar Atleta (Solo Dueños: Leslie & Jorge) */}
                <div className="pt-2 border-t border-neutral-800/80">
                  {!isOwner ? (
                    <div className="p-3 rounded-2xl bg-neutral-950/80 border border-neutral-800 text-[11px] text-neutral-400 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>La baja permanente y eliminación de atletas está restringida a los dueños (Leslie & Jorge).</span>
                    </div>
                  ) : !showDeleteConfirm ? (
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-full py-2 rounded-xl bg-red-950/30 hover:bg-red-950/70 border border-red-900/40 text-red-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Dar de Baja y Eliminar Atleta</span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-2xl bg-red-950/90 border border-red-800 text-xs space-y-2 animate-fade-in">
                      <div className="text-red-200 font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                        <span>¿Confirmas eliminar permanentemente a {selectedAthleteForPayment.name}?</span>
                      </div>
                      <p className="text-[11px] text-red-300/80 leading-relaxed">
                        Esta acción borrará al atleta de la base de datos de Kinetix, junto con sus fotos privadas, pesajes y evaluaciones. No se puede deshacer.
                      </p>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowDeleteConfirm(false)}
                          className="flex-1 py-1.5 rounded-lg bg-neutral-800 text-neutral-300 font-medium hover:bg-neutral-700"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (onDeleteAthlete) {
                              onDeleteAthlete(selectedAthleteForPayment.id);
                            }
                            setSelectedAthleteForPayment(null);
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold shadow-md"
                        >
                          Sí, Eliminar Atleta
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* MODAL: EXPORTAR A EXCEL / CSV */}
      {showExportModal && (
        <ExcelExportModal
          users={users}
          bodyCompRecords={bodyCompRecords}
          evaluations={evaluations}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {/* MODAL: CIERRE ANUAL Y DEPURACIÓN SEGURA */}
      {showAnnualArchiveModal && (
        <AnnualArchiveModal
          users={users}
          bodyCompRecords={bodyCompRecords}
          evaluations={evaluations}
          onArchiveOldYearRecords={onArchiveOldYearRecords}
          onClose={() => setShowAnnualArchiveModal(false)}
        />
      )}

      {/* MODAL: CREAR NUEVO COACH / STAFF */}
      {showCreateStaffModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in">
          <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white font-brand">Nuevo Miembro del Staff</h3>
                  <p className="text-xs text-neutral-400">Alta de entrenador/a o socio/a Kinetix</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateStaffModal(false)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newStaffName.trim()) return;
                if (onCreateStaffMember) {
                  onCreateStaffMember({
                    name: newStaffName.trim(),
                    email: newStaffEmail.trim() || undefined,
                    password: newStaffPassword.trim() || 'kinetix2026',
                    staffRole: newStaffRole,
                    username: newStaffUsername.trim() || undefined,
                  });
                }
                setNewStaffName('');
                setNewStaffEmail('');
                setNewStaffUsername('');
                setNewStaffPassword('kinetix2026');
                setShowCreateStaffModal(false);
              }}
              className="space-y-3.5 text-xs"
            >
              <div>
                <label className="text-neutral-300 font-medium block mb-1">Nombre Completo del Coach / Profe</label>
                <input
                  type="text"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder="Ej. Coach Gus / Gustavo Ramírez"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-neutral-300 font-medium block mb-1 flex items-center justify-between">
                  <span>Nombre de Usuario (Opcional)</span>
                  <span className="text-[10px] text-neutral-500 font-mono">Autogenerado único si está vacío</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 font-mono text-xs">@</span>
                  <input
                    type="text"
                    value={newStaffUsername}
                    onChange={(e) => setNewStaffUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                    placeholder={newStaffName.trim() ? newStaffName.trim().split(' ')[0].toLowerCase().replace(/[^a-z0-9_]/g, '') : 'coach'}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-7 pr-3 py-2 text-white font-mono text-xs focus:border-red-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-neutral-300 font-medium block mb-1 flex items-center justify-between">
                  <span>Correo Electrónico (Opcional)</span>
                  <span className="text-[10px] text-emerald-400 font-mono">No obligatorio</span>
                </label>
                <input
                  type="email"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  placeholder="ej. coach@kinetix.fit (opcional)"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:border-red-500 outline-none"
                />
                <span className="text-[10px] text-neutral-500 block mt-0.5">
                  Si no tiene correo, podrá iniciar sesión directamente con su <strong>nombre de usuario</strong>.
                </span>
              </div>

              <div>
                <label className="text-neutral-300 font-medium block mb-1">Contraseña de Acceso</label>
                <input
                  type="text"
                  value={newStaffPassword}
                  onChange={(e) => setNewStaffPassword(e.target.value)}
                  placeholder="kinetix2026"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white font-mono text-xs focus:border-red-500 outline-none"
                  required
                />
                <span className="text-[10px] text-neutral-500 block mt-0.5">
                  Podrá iniciar sesión con su usuario o correo y esta contraseña de inmediato.
                </span>
              </div>

              <div>
                <label className="text-neutral-300 font-medium block mb-1">Nivel de Permisos / Rol en Kinetix</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewStaffRole('coach')}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      newStaffRole === 'coach'
                        ? 'bg-amber-600/20 border-amber-500 text-white ring-1 ring-amber-500'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                  >
                    <strong className="block text-xs">🏋️ Profe / Coach</strong>
                    <span className="text-[10px] text-neutral-400">Evaluar 1RM, pesajes y Cooper</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewStaffRole('nutritionist')}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      newStaffRole === 'nutritionist'
                        ? 'bg-emerald-600/20 border-emerald-500 text-white ring-1 ring-emerald-500'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                  >
                    <strong className="block text-xs">🥗 Nutrióloga / Nutrición</strong>
                    <span className="text-[10px] text-emerald-400 font-semibold">Sin cortes de membresía</span>
                    <span className="text-[9px] text-neutral-400 block">Bioimpedancia y dietética</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setNewStaffRole('owner')}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      newStaffRole === 'owner'
                        ? 'bg-red-600/20 border-red-500 text-white ring-1 ring-red-500'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                  >
                    <strong className="block text-xs">👑 Dueño/a Kinetix</strong>
                    <span className="text-[10px] text-neutral-400">Control total y finanzas</span>
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-neutral-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateStaffModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold shadow-md shadow-red-600/25 active:scale-95 transition-all"
                >
                  Crear Perfil de Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ESTADO DE SUPABASE & SCRIPT SQL DE CREACIÓN DE TABLAS */}
      {showSupabaseModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in">
          <div className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-3xl p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white font-brand flex items-center gap-2">
                    <span>Base de Datos en la Nube (Supabase Cloud)</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold ${
                      isSupabaseConfigured()
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}>
                      {isSupabaseConfigured() ? '🟢 En Tiempo Real' : '🟡 Sin Configurar'}
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-400">Conexión compartida automática para todos los dispositivos y respaldo offline</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSupabaseModal(false)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-neutral-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs leading-relaxed">
              {/* Card 1: Seguridad y Almacenamiento Actual */}
              <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-800/60 space-y-1.5 text-emerald-200">
                <strong className="block text-white text-xs font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Tus datos NO se pierden: Doble Capa de Seguridad Kinetix</span>
                </strong>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Actualmente todos los atletas ({users.length}), pesajes ({bodyCompRecords.length}) y evaluaciones ({evaluations.length}) están guardados de forma permanente en el almacenamiento local del dispositivo. Cuando configures tu proyecto en Supabase, los datos se sincronizarán también en la nube de PostgreSQL automáticamente.
                </p>
              </div>

              {/* Card 2: Capacidad para 30 alumnos o más */}
              <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1.5">
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  <span>¿Aguantará 30 alumnos en Supabase? (Análisis de Capacidad)</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                    <span className="text-[10px] text-neutral-400 block font-mono">Almacenamiento BD</span>
                    <strong className="text-white text-xs">500 MB Gratis</strong>
                    <p className="text-[10px] text-emerald-400 mt-0.5">30 alumnos usan menos de 6 MB (&lt;1.2%)</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                    <span className="text-[10px] text-neutral-400 block font-mono">Usuarios Activos</span>
                    <strong className="text-white text-xs">50,000 / mes</strong>
                    <p className="text-[10px] text-emerald-400 mt-0.5">30 alumnos = 0.06% del límite</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800">
                    <span className="text-[10px] text-neutral-400 block font-mono">Velocidad</span>
                    <strong className="text-white text-xs">PostgreSQL 15</strong>
                    <p className="text-[10px] text-emerald-400 mt-0.5">Respuestas en menos de 40ms</p>
                  </div>
                </div>
              </div>

              {/* Card 3: Credenciales de Supabase en Vivo */}
              <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Conectar con tu Proyecto Supabase</span>
                  </h4>
                  <span className="text-[10px] text-neutral-500">Configuración directa desde el panel</span>
                </div>

                <div className="space-y-2">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-mono text-neutral-400">
                        URL del Proyecto Supabase (Project URL)
                      </label>
                      {supabaseUrlInput.includes('/rest/v1') && (
                        <span className="text-[10px] text-amber-400 font-semibold animate-pulse">
                          ⚡ Se corregirá automáticamente a la URL base
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={supabaseUrlInput}
                      onChange={(e) => setSupabaseUrlInput(e.target.value)}
                      onBlur={() => {
                        const cleaned = cleanSupabaseUrl(supabaseUrlInput);
                        if (cleaned !== supabaseUrlInput) setSupabaseUrlInput(cleaned);
                      }}
                      placeholder="https://igqztilcgcttasqappgo.supabase.co"
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-white placeholder-neutral-600 outline-none focus:border-emerald-500 font-mono text-xs"
                    />
                    <p className="text-[10px] text-neutral-500 mt-1">
                      Nota: Debe ser la URL base (ej: <code className="text-emerald-400">https://igqztilcgcttasqappgo.supabase.co</code> sin <span className="line-through text-red-400">/rest/v1</span>).
                    </p>
                  </div>

                  <div>
                    <label className="text-[10px] font-mono text-neutral-400 block mb-1">
                      Clave Anónima Pública (Anon Key)
                    </label>
                    <input
                      type="password"
                      value={supabaseKeyInput}
                      onChange={(e) => setSupabaseKeyInput(e.target.value.trim())}
                      placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-white placeholder-neutral-600 outline-none focus:border-emerald-500 font-mono text-xs"
                    />
                  </div>
                </div>

                {/* Status message */}
                {supabaseTestStatus && (
                  <div className={`p-2.5 rounded-xl border text-[11px] flex items-center gap-2 ${
                    supabaseTestStatus.ok
                      ? 'bg-emerald-950/50 border-emerald-800/80 text-emerald-200'
                      : 'bg-red-950/50 border-red-800/80 text-red-200'
                  }`}>
                    {supabaseTestStatus.ok ? <Check className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />}
                    <span>{supabaseTestStatus.message}</span>
                  </div>
                )}

                {syncResult && (
                  <div className="p-2.5 rounded-xl bg-blue-950/50 border border-blue-800/80 text-blue-200 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
                    <span>{syncResult}</span>
                  </div>
                )}

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isTestingSupabase}
                    onClick={async () => {
                      setIsTestingSupabase(true);
                      setSupabaseTestStatus(null);
                      const cleanUrl = cleanSupabaseUrl(supabaseUrlInput);
                      setSupabaseUrlInput(cleanUrl);
                      if (supabaseKeyInput.trim()) {
                        saveSupabaseCredentials(cleanUrl, supabaseKeyInput.trim());
                      }
                      const res = await testSupabaseConnection();
                      setSupabaseTestStatus(res);
                      if (res.ok && onRefreshFromCloud) {
                        const pullRes = await onRefreshFromCloud();
                        if (pullRes.ok) setSyncResult(pullRes.message);
                      }
                      setIsTestingSupabase(false);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md active:scale-95 disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isTestingSupabase ? 'Verificando...' : 'Guardar, Probar y Cargar'}</span>
                  </button>

                  {onRefreshFromCloud && (
                    <button
                      type="button"
                      disabled={isDownloadingCloud}
                      onClick={async () => {
                        setIsDownloadingCloud(true);
                        setSyncResult(null);
                        const cleanUrl = cleanSupabaseUrl(supabaseUrlInput);
                        setSupabaseUrlInput(cleanUrl);
                        if (supabaseKeyInput.trim()) {
                          saveSupabaseCredentials(cleanUrl, supabaseKeyInput.trim());
                        }
                        const res = await onRefreshFromCloud();
                        setSyncResult(res.message);
                        setIsDownloadingCloud(false);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md active:scale-95 disabled:opacity-50"
                    >
                      <Download className={`w-3.5 h-3.5 ${isDownloadingCloud ? 'animate-bounce' : ''}`} />
                      <span>{isDownloadingCloud ? 'Descargando...' : 'Descargar de la Nube'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isSyncingAll}
                    onClick={async () => {
                      setIsSyncingAll(true);
                      setSyncResult(null);
                      const cleanUrl = cleanSupabaseUrl(supabaseUrlInput);
                      setSupabaseUrlInput(cleanUrl);
                      if (supabaseKeyInput.trim()) {
                        saveSupabaseCredentials(cleanUrl, supabaseKeyInput.trim());
                      }
                      const res = await syncAllToSupabase(users, bodyCompRecords, evaluations, []);
                      if (res.success) {
                        setSyncResult(`¡Sincronización completada! Subidos: ${res.syncedCount.users} atletas, ${res.syncedCount.bodyComp} pesajes, ${res.syncedCount.evals} tests.`);
                      } else {
                        setSyncResult(`No se pudo sincronizar: ${res.error}. Recuerda ejecutar el script SQL oficial abajo en Supabase.`);
                      }
                      setIsSyncingAll(false);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md active:scale-95 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAll ? 'animate-spin' : ''}`} />
                    <span>{isSyncingAll ? 'Subiendo...' : 'Subir Datos a Supabase'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs flex items-center gap-1.5 shadow-md active:scale-95"
                    title="Guarda una copia de seguridad local en archivo .json"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>Respaldo JSON</span>
                  </button>
                </div>

                {/* Nota de enlace directo opcional */}
                {isSupabaseConfigured() && (
                  <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-[11px] text-neutral-300">
                      <strong className="text-emerald-300 block">☁️ Activo automáticamente en todos los dispositivos</strong>
                      <span>Los celulares y alumnos ya se conectan solos vía servidor. Usa este link solo como respaldo si abres otra URL distinta.</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(buildCloudConnectUrl());
                          setCopiedCloudLink(true);
                          setTimeout(() => setCopiedCloudLink(false), 3000);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white text-[11px] font-bold flex items-center gap-1"
                      >
                        {copiedCloudLink ? <Check className="w-3 h-3 text-emerald-400" /> : <Share2 className="w-3 h-3 text-blue-400" />}
                        <span>{copiedCloudLink ? 'Copiado' : 'Copiar Link'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Card 4: Script SQL Oficial Kinetix */}
              <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-blue-400" />
                    <span>Script SQL Oficial Kinetix (Para ejecutar en Supabase)</span>
                  </h4>
                  <span className="text-[10px] text-neutral-500">Ejecutar 1 sola vez en SQL Editor</span>
                </div>
                <p className="text-[11px] text-neutral-300">
                  Copia este código y pégalo en tu panel de Supabase (<strong>supabase.com &rarr; tu proyecto &rarr; SQL Editor &rarr; New Query &rarr; Run</strong>). Creará todas las tablas con sus tipos, llaves foráneas y permisos seguros:
                </p>

                <div className="relative">
                  <pre className="p-3 bg-neutral-900 border border-neutral-800 rounded-xl text-[10px] font-mono text-neutral-300 overflow-x-auto max-h-56 leading-relaxed select-all">
{KINETIX_OFFICIAL_SUPABASE_SQL}
                  </pre>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(KINETIX_OFFICIAL_SUPABASE_SQL);
                      setCopiedSql(true);
                      setTimeout(() => setCopiedSql(false), 2000);
                    }}
                    className="absolute top-2 right-2 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1 shadow-md active:scale-95 transition-all"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedSql ? '¡Copiado al Portapapeles!' : 'Copiar SQL Completo'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-neutral-800 flex items-center justify-between">
              <span className="text-[11px] text-neutral-500">Kinetix Functional Zone · Base de datos en la nube</span>
              <button
                type="button"
                onClick={() => setShowSupabaseModal(false)}
                className="px-5 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL COACH: EVALUACIÓN EXPRESS DE FUERZA (1RM & PRs) */}
      {showExpressModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in">
          <div className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-t-3xl sm:rounded-3xl p-4 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <Zap className="w-5 h-5 fill-amber-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white font-brand flex items-center gap-1.5">
                    <span>Captura Express de Fuerza</span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                      1RM & PR
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Registra marcas de forma ágil para un alumno, grupo o todos en la clase
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowExpressModal(false)}
                className="p-1.5 text-neutral-400 hover:text-white rounded-xl bg-neutral-800 hover:bg-neutral-700 transition-colors"
                title="Cerrar modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Notification / Success Feedback */}
            {expressSaveSuccessMsg && (
              <div className="p-3 rounded-2xl bg-emerald-950/90 border border-emerald-700 text-emerald-200 text-xs font-semibold flex items-center gap-2 animate-fade-in shadow-md">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{expressSaveSuccessMsg}</span>
              </div>
            )}

            {/* STEP 1: SELECTOR DE MODO DE EVALUACIÓN (Pregunta del usuario: ¿A todos o solo elegir unos?) */}
            {/* STEP 1: SELECTOR DE MODO DE EVALUACIÓN */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-neutral-300 uppercase tracking-wider block">
                1. ¿A quiénes deseas evaluar?
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-neutral-950 border border-neutral-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setExpressMode('single')}
                  className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    expressMode === 'single'
                      ? 'bg-amber-500 text-neutral-950 shadow-md font-bold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>1 Atleta (o Yo Misma)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setExpressMode('multiple');
                    if (selectedAthleteIdsForExpress.length === 0) {
                      const athList = users.filter(u => u.role === 'athlete');
                      setSelectedAthleteIdsForExpress(athList.map(a => a.id));
                    }
                  }}
                  className={`py-2 px-2 rounded-xl transition-all flex items-center justify-center gap-1.5 ${
                    expressMode === 'multiple' || expressMode === 'all'
                      ? 'bg-amber-500 text-neutral-950 shadow-md font-bold'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Evaluar Grupo ({selectedAthleteIdsForExpress.length} seleccionados)</span>
                </button>
              </div>
            </div>

            {/* STEP 2: SELECTOR DE EJERCICIO DE FUERZA */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-neutral-300 uppercase tracking-wider block">
                2. Ejercicio de Fuerza Oficial
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-xs">
                {[
                  { id: 'deadlift', name: 'Peso Muerto', emoji: '🏋️' },
                  { id: 'squats', name: 'Sentadilla', emoji: '🦵' },
                  { id: 'hip_thrust', name: 'Hip Thrust', emoji: '🍑' },
                  { id: 'horizontal_press', name: 'Press Banco', emoji: '🏋️‍♂️' },
                  { id: 'pullups_or_rows', name: expressRowType === 'remo' ? 'Remo con Barra' : 'Dominadas', emoji: '💪' },
                ].map((ex) => {
                  const isSelected = expressExerciseId === ex.id;
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => updateInputsForExercise(ex.id as any)}
                      className={`p-2.5 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                        isSelected
                          ? 'bg-red-600 text-white border-red-500 shadow-md font-bold ring-2 ring-red-500/40'
                          : 'bg-neutral-950/70 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      }`}
                    >
                      <span className="text-base">{ex.emoji}</span>
                      <span className="text-[11px] font-semibold">{ex.name}</span>
                    </button>
                  );
                })}
              </div>

              {expressExerciseId === 'pullups_or_rows' && (
                <div className="flex items-center gap-2 pt-1 pl-1">
                  <span className="text-[11px] text-neutral-400">Variante:</span>
                  <button
                    type="button"
                    onClick={() => setExpressRowType('remo')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                      expressRowType === 'remo'
                        ? 'bg-blue-600 text-white border-blue-400'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-800'
                    }`}
                  >
                    Remo con Barra
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpressRowType('dominadas')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
                      expressRowType === 'dominadas'
                        ? 'bg-blue-600 text-white border-blue-400'
                        : 'bg-neutral-950 text-neutral-400 border-neutral-800'
                    }`}
                  >
                    Dominadas (Pull-ups)
                  </button>
                </div>
              )}
            </div>

            {/* STEP 3: FECHA DE EVALUACIÓN (Permite cargar fechas anteriores sin alterar registros ganados) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-2xl bg-neutral-950/60 border border-neutral-800/80">
              <div className="flex items-center gap-2 text-xs text-neutral-300">
                <Calendar className="w-4 h-4 text-blue-400 shrink-0" />
                <span>Fecha del Registro:</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={expressDate}
                  onChange={(e) => setExpressDate(e.target.value)}
                  className="bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-1.5 text-xs text-white outline-none focus:border-blue-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setExpressDate(getLocalTodayStr())}
                  className="text-[10px] text-neutral-400 hover:text-white px-2 py-1 rounded-lg bg-neutral-800 border border-neutral-700"
                >
                  Hoy
                </button>
              </div>
            </div>

            {/* ============================================================== */}
            {/* MODO 1: UN ATLETA INDIVIDUAL */}
            {/* ============================================================== */}
            {expressMode === 'single' && (
              <div className="space-y-4 p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800">
                {/* Athlete Selector */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-neutral-300 uppercase tracking-wider block">
                    Seleccionar Alumno
                  </label>
                  <select
                    value={expressTargetSingleId}
                    onChange={(e) => {
                      const newId = e.target.value;
                      setExpressTargetSingleId(newId);
                      setExpressNotes('');
                      setExpressApplyAllCycleSingle(false);
                      const rec = getLatestAthleteExerciseData(newId, expressExerciseId);
                      if (rec && rec.status === 'completed' && rec.weightKg > 0) {
                        setExpressSingleWeight(rec.weightKg);
                        setExpressSingleReps(rec.reps || 1);
                        setExpressSingleStatus('completed');
                        setExpressSingleReason('');
                      } else if (rec && (rec.status === 'na' || rec.status === 'np')) {
                        setExpressSingleWeight(0);
                        setExpressSingleReps(1);
                        setExpressSingleStatus(rec.status);
                        setExpressSingleReason(rec.statusReason || '');
                      } else {
                        setExpressSingleWeight(0);
                        setExpressSingleReps(1);
                        setExpressSingleStatus('completed');
                        setExpressSingleReason('');
                      }
                    }}
                    className="w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white font-bold outline-none focus:border-amber-500"
                  >
                    <optgroup label="⭐ Mi Perfil Personal (Coach / Dueña)">
                      <option value={activeStaff.id}>
                        ⭐ {activeStaff.name} (Mi Perfil Personal - Coach)
                      </option>
                    </optgroup>
                    <optgroup label="Alumnos del Gimnasio">
                      {users.filter(u => u.role === 'athlete').map((ath) => (
                        <option key={ath.id} value={ath.id}>
                          {ath.name} ({ath.membership.planName}) · {ath.membership.billingDayOfMonth === 0 || ath.membership.expiryDate === 'Permanente' ? 'Sin Corte (Permanente)' : `Corte Día ${ath.membership.billingDayOfMonth || 15}`}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* Status Toggle: Válido, NA, NP */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-neutral-300 uppercase tracking-wider block">
                    Estado de la Prueba
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setExpressSingleStatus('completed');
                        setExpressSingleReason('');
                      }}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        expressSingleStatus === 'completed'
                          ? 'bg-emerald-600 text-white border-emerald-400 shadow-md'
                          : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white'
                      }`}
                    >
                      ✓ Marca Válida
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setExpressSingleStatus('na');
                        if (!expressSingleReason) setExpressSingleReason('Ingreso posterior a fecha de pruebas');
                      }}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        expressSingleStatus === 'na'
                          ? 'bg-blue-600 text-white border-blue-400 shadow-md'
                          : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white'
                      }`}
                    >
                      NA (No Aplica)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setExpressSingleStatus('np');
                        if (!expressSingleReason) setExpressSingleReason('Lesión o Molestia');
                      }}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        expressSingleStatus === 'np'
                          ? 'bg-red-600 text-white border-red-400 shadow-md'
                          : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white'
                      }`}
                    >
                      NP (No Presentada)
                    </button>
                  </div>
                </div>

                {/* Weight and Reps (If completed) */}
                {expressSingleStatus === 'completed' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      {/* Weight */}
                      <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-2">
                        <span className="text-[11px] text-neutral-400 block font-medium">Peso Levantado (kg)</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            max="500"
                            step="0.5"
                            value={expressSingleWeight}
                            onChange={(e) => setExpressSingleWeight(Number(e.target.value))}
                            className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-3 py-2 text-lg font-extrabold text-white text-center font-mono outline-none focus:border-amber-500"
                          />
                          <span className="text-xs text-neutral-400 font-bold">kg</span>
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          {[-5, -2.5, +2.5, +5].map((delta) => (
                            <button
                              key={delta}
                              type="button"
                              onClick={() => setExpressSingleWeight(w => Math.max(0, Number((w + delta).toFixed(1))))}
                              className="px-2 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[10px] font-mono font-bold"
                            >
                              {delta > 0 ? `+${delta}` : delta}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Reps */}
                      <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-2">
                        <span className="text-[11px] text-neutral-400 block font-medium">Repeticiones Realizadas</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            max="50"
                            value={expressSingleReps}
                            onChange={(e) => setExpressSingleReps(Math.max(1, Number(e.target.value)))}
                            className="w-full bg-neutral-950 border border-neutral-700 rounded-xl px-3 py-2 text-lg font-extrabold text-white text-center font-mono outline-none focus:border-amber-500"
                          />
                          <span className="text-xs text-neutral-400 font-bold">reps</span>
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          {[1, 3, 5, 8, 10].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setExpressSingleReps(r)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors ${
                                expressSingleReps === r 
                                  ? 'bg-amber-500 text-black' 
                                  : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                              }`}
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* 1RM Directo */}
                    <div className="p-3 rounded-2xl bg-gradient-to-r from-neutral-900 to-amber-950/30 border border-amber-500/30 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-amber-400" />
                        <span className="text-xs text-neutral-300 font-medium">1RM Registrado:</span>
                      </div>
                      <span className="text-base font-extrabold text-amber-400 font-mono">
                        {expressSingleWeight} kg
                      </span>
                    </div>
                  </div>
                ) : (
                  /* Reason Selector for NA / NP */
                  <div className="p-3 rounded-2xl bg-neutral-900 border border-neutral-800 space-y-2.5">
                    <span className="text-[11px] text-neutral-400 block font-medium">
                      Motivo de {expressSingleStatus === 'na' ? 'Exención (NA)' : 'Inasistencia (NP)'}:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Ingreso posterior a fecha de pruebas',
                        'Niño / Adulto mayor (Exento)',
                        'Lesión o Molestia articular',
                        'Prescripción médica',
                        'Falta / Inasistencia a clase'
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setExpressSingleReason(preset)}
                          className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all ${
                            expressSingleReason === preset
                              ? 'bg-blue-600 text-white border-blue-400 font-bold'
                              : 'bg-neutral-950 text-neutral-300 border-neutral-800 hover:border-neutral-700'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={expressSingleReason}
                      onChange={(e) => setExpressSingleReason(e.target.value)}
                      placeholder="O escribe un motivo personalizado..."
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-blue-500"
                    />

                    {/* NA General Cycle Checkbox */}
                    {expressSingleStatus === 'na' && (
                      <label className="flex items-center gap-2 pt-1 text-xs text-neutral-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={expressApplyAllCycleSingle}
                          onChange={(e) => setExpressApplyAllCycleSingle(e.target.checked)}
                          className="w-4 h-4 rounded text-blue-600 focus:ring-0 bg-neutral-950 border-neutral-700"
                        />
                        <span>
                          Aplicar <strong>NA General</strong> a todas las pruebas de este mes (Sentadilla, Banco, Cooper, etc.)
                        </span>
                      </label>
                    )}
                  </div>
                )}

                {/* Optional Coach Notes */}
                <input
                  type="text"
                  value={expressNotes}
                  onChange={(e) => setExpressNotes(e.target.value)}
                  placeholder="Observaciones técnicas (opcional, ej. muy buena postura, subió 5kg)..."
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-amber-500"
                />

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleSaveExpressRecord([expressTargetSingleId])}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-neutral-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-95 transition-all"
                  >
                    <Check className="w-4 h-4" />
                    <span>Guardar Registro</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAndNextSingleExpress}
                    className="py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 border border-neutral-700 active:scale-95 transition-all"
                    title="Guardar este atleta y pasar inmediatamente al siguiente"
                  >
                    <span>Guardar y Siguiente</span>
                    <ArrowLeft className="w-3.5 h-3.5 rotate-180 text-amber-400" />
                  </button>
                </div>
              </div>
            )}

            {/* ============================================================== */}
            {/* MODO 2 Y 3: ELEGIR GRUPO DE ATLETAS O TODOS */}
            {/* ============================================================== */}
            {(expressMode === 'multiple' || expressMode === 'all') && (
              <div className="space-y-4">
                {/* 1. SELECCIONAR ATLETAS CON BUSCADOR Y CHECKBOXES */}
                <div className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-1.5 font-bold text-white">
                      <Users className="w-4 h-4 text-amber-400" />
                      <span>1. Elige qué atletas están en la estación:</span>
                    </div>
                    <span className="text-xs font-bold font-mono text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/30">
                      {selectedAthleteIdsForExpress.length} seleccionados
                    </span>
                  </div>

                  {/* Buscador de alumnos */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                    <input
                      type="text"
                      value={expressSearchTerm}
                      onChange={(e) => setExpressSearchTerm(e.target.value)}
                      placeholder="Buscar alumno por nombre para incluir o quitar..."
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-amber-500"
                    />
                    {expressSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setExpressSearchTerm('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Filtros rápidos */}
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedAthleteIdsForExpress(users.filter(u => u.role === 'athlete').map(a => a.id))}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-semibold border border-neutral-700 transition-all active:scale-95"
                    >
                      ✓ Todos los Alumnos
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedAthleteIdsForExpress([])}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-400 text-[11px] border border-neutral-700 transition-all active:scale-95"
                    >
                      ✕ Ninguno
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAthleteIdsForExpress(prev => 
                          prev.includes(activeStaff.id) ? prev.filter(id => id !== activeStaff.id) : [...prev, activeStaff.id]
                        );
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all active:scale-95 ${
                        selectedAthleteIdsForExpress.includes(activeStaff.id)
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                          : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      ⭐ {selectedAthleteIdsForExpress.includes(activeStaff.id) ? 'Quitarme a mí' : `Incluirme a mí (${activeStaff.name.split(' ')[0]})`}
                    </button>
                    {[5, 15, 20, 30].map(day => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          const groupIds = users.filter(u => u.role === 'athlete' && (u.membership?.billingDayOfMonth ?? 15) === day && u.membership?.billingDayOfMonth !== 0).map(a => a.id);
                          setSelectedAthleteIdsForExpress(groupIds);
                        }}
                        className="px-2 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-[11px] font-mono border border-neutral-800 transition-all"
                      >
                        Corte {day}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const groupIds = users.filter(u => u.role === 'athlete' && (
                          u.membership?.billingDayOfMonth === 0 ||
                          u.membership?.expiryDate === 'Permanente' ||
                          u.membership?.planName === 'Familia & Amigos (Sin Corte)' ||
                          u.membership?.planName === 'Cortesía / Beca (Sin Corte)'
                        )).map(a => a.id);
                        setSelectedAthleteIdsForExpress(groupIds);
                      }}
                      className="px-2 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-purple-300 text-[11px] font-mono border border-purple-800/40 transition-all"
                    >
                      ⭐ Sin Corte
                    </button>
                  </div>

                  {/* Lista de Checkboxes interactivos de Atletas */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                    {/* Opción Coach Leslie (Incluirme a mí) */}
                    {(!expressSearchTerm || activeStaff.name.toLowerCase().includes(expressSearchTerm.toLowerCase())) && (() => {
                      const isCoachSel = selectedAthleteIdsForExpress.includes(activeStaff.id);
                      const coachStatus = getAthleteEvaluationStatus(activeStaff.id);
                      const coachPrevRec = getLatestAthleteExerciseData(activeStaff.id, expressExerciseId);
                      return (
                          <div
                            onClick={() => {
                              setSelectedAthleteIdsForExpress(prev =>
                                prev.includes(activeStaff.id) ? prev.filter(id => id !== activeStaff.id) : [...prev, activeStaff.id]
                              );
                            }}
                            className={`p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                              isCoachSel
                                ? 'bg-amber-500/15 border-amber-500/60 text-white shadow-sm ring-1 ring-amber-500/40'
                                : 'bg-neutral-900/60 border-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-900'
                            }`}
                          >
                            <div className="flex items-center gap-2 overflow-hidden">
                              <input
                                type="checkbox"
                                checked={isCoachSel}
                                onChange={() => {}}
                                className="w-4 h-4 rounded text-amber-500 bg-neutral-950 border-neutral-700 cursor-pointer"
                              />
                              <UserAvatar name={activeStaff.name} role="staff" sizeClassName="w-6 h-6" />
                              <div className="overflow-hidden">
                                <span className="text-xs font-bold block truncate text-amber-300">⭐ {activeStaff.name} (Mi Perfil)</span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`text-[9px] px-1.5 py-0.2 rounded border font-semibold ${coachStatus.badgeColor}`}>
                                    {coachStatus.badgeText}
                                  </span>
                                  <span className="text-[10px] text-neutral-400 font-mono">
                                    {coachPrevRec ? `Marca previa: ${coachPrevRec.weightKg} kg` : 'Sin marca previa'}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isCoachSel ? 'bg-amber-500 text-neutral-950' : 'text-neutral-500'
                            }`}>
                              {isCoachSel ? '✓ Elegido' : '+ Elegir'}
                            </span>
                          </div>
                        );
                      })()}

                    {/* Alumnos filtrados */}
                    {users
                      .filter(u => u.role === 'athlete')
                      .filter(u => !expressSearchTerm || u.name.toLowerCase().includes(expressSearchTerm.toLowerCase()))
                      .map((ath) => {
                        const isSelected = selectedAthleteIdsForExpress.includes(ath.id);
                        const statusInfo = getAthleteEvaluationStatus(ath.id);
                        const prevEx = getLatestAthleteExerciseData(ath.id, expressExerciseId);
                        return (
                          <div
                            key={ath.id}
                            onClick={() => {
                              setSelectedAthleteIdsForExpress(prev =>
                                isSelected ? prev.filter(id => id !== ath.id) : [...prev, ath.id]
                              );
                            }}
                            className={`p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all ${
                              isSelected
                                ? 'bg-amber-500/15 border-amber-500/60 text-white shadow-sm ring-1 ring-amber-500/40'
                                : 'bg-neutral-900/60 border-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-900'
                            }`}
                          >
                            <div className="flex items-center gap-2 overflow-hidden">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}}
                                className="w-4 h-4 rounded text-amber-500 bg-neutral-950 border-neutral-700 cursor-pointer"
                              />
                              <UserAvatar name={ath.name} avatarUrl={ath.avatarUrl} role="athlete" sizeClassName="w-6 h-6" />
                              <div className="overflow-hidden">
                                <span className="text-xs font-bold block truncate text-white">{ath.name}</span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`text-[9px] px-1.5 py-0.2 rounded border font-semibold ${statusInfo.badgeColor}`}>
                                    {statusInfo.badgeText}
                                  </span>
                                  <span className="text-[10px] text-neutral-400 font-mono">
                                    {prevEx ? `Marca previa: ${prevEx.weightKg} kg` : 'Sin marca previa'}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isSelected ? 'bg-amber-500 text-neutral-950' : 'text-neutral-500'
                            }`}>
                              {isSelected ? '✓ Elegido' : '+ Elegir'}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* 2. PESOS INDIVIDUALES POR ATLETA (Herramienta opcional para peso común si se desea) */}
                {selectedAthleteIdsForExpress.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs px-1">
                      <div className="flex items-center gap-1.5 text-neutral-300">
                        <Dumbbell className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-[11px] font-medium text-amber-200/90">
                          Cada alumno tiene su peso individual según su fuerza y marca previa.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCommonWeightBar(!showCommonWeightBar)}
                        className="text-[11px] text-blue-400 hover:text-blue-300 font-medium underline shrink-0"
                      >
                        {showCommonWeightBar ? 'Ocultar ajuste común' : 'Herramienta peso común (Opcional)'}
                      </button>
                    </div>

                    {showCommonWeightBar && (
                      <div className="p-3 rounded-2xl bg-neutral-950/70 border border-neutral-800 flex flex-wrap items-center justify-between gap-2 animate-fade-in">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-neutral-300 font-medium">Copiar peso común a la barra:</span>
                          <input
                            type="number"
                            value={commonBatchWeight}
                            onChange={(e) => setCommonBatchWeight(Number(e.target.value))}
                            className="w-16 bg-neutral-900 border border-neutral-700 rounded-lg px-2 py-1 text-xs text-white font-mono text-center font-bold"
                          />
                          <span className="text-xs text-neutral-400">kg</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const updated = { ...expressAthleteInputs };
                            selectedAthleteIdsForExpress.forEach(id => {
                              updated[id] = {
                                ...(updated[id] || { reps: 1, status: 'completed', statusReason: '' }),
                                weightKg: commonBatchWeight,
                                status: 'completed',
                              };
                            });
                            setExpressAthleteInputs(updated);
                            setExpressSaveSuccessMsg(`¡${commonBatchWeight} kg aplicado a los ${selectedAthleteIdsForExpress.length} seleccionados!`);
                            setTimeout(() => setExpressSaveSuccessMsg(null), 2500);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold flex items-center gap-1 active:scale-95 transition-all"
                        >
                          <span>Aplicar {commonBatchWeight}kg a todos</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* 3. CARGA DE MARCAS INDIVIDUALES POR ATLETA */}
                {selectedAthleteIdsForExpress.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-neutral-950/60 border border-dashed border-neutral-800 text-center space-y-2">
                    <Users className="w-8 h-8 text-neutral-500 mx-auto" />
                    <span className="text-xs font-semibold text-neutral-300 block">
                      No has seleccionado atletas para evaluar
                    </span>
                    <p className="text-[11px] text-neutral-500 max-w-xs mx-auto">
                      Toca los nombres o checkboxes de arriba para elegir quiénes están realizando la prueba en esta estación.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {[activeStaff, ...users.filter(u => u.role === 'athlete')]
                      .filter(u => selectedAthleteIdsForExpress.includes(u.id))
                      .map((ath) => {
                        const isCoach = ath.id === activeStaff.id;
                        const statusInfo = getAthleteEvaluationStatus(ath.id);
                        const prevEx = getLatestAthleteExerciseData(ath.id, expressExerciseId);
                        const fallbackWeight = prevEx && prevEx.status === 'completed' && prevEx.weightKg > 0
                          ? prevEx.weightKg
                          : (expressExerciseId === 'deadlift' ? 60 : expressExerciseId === 'squats' ? 50 : expressExerciseId === 'hip_thrust' ? 50 : 35);
                        
                        const currentInput = expressAthleteInputs[ath.id] || {
                          weightKg: fallbackWeight,
                          reps: 1,
                          status: 'completed',
                          statusReason: ''
                        };

                        return (
                          <div
                            key={ath.id}
                            className={`p-3 rounded-2xl border space-y-2 ${
                              isCoach 
                                ? 'bg-gradient-to-r from-neutral-950 to-blue-950/20 border-blue-500/40' 
                                : 'bg-neutral-950 border-neutral-800'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => setSelectedAthleteIdsForExpress(prev => prev.filter(id => id !== ath.id))}
                                  className="w-5 h-5 rounded-md bg-neutral-800 hover:bg-red-900/60 text-neutral-400 hover:text-red-300 flex items-center justify-center text-xs shrink-0"
                                  title="Quitar de este lote"
                                >
                                  ✕
                                </button>
                                <UserAvatar
                                  name={ath.name}
                                  avatarUrl={ath.avatarUrl}
                                  role={isCoach ? 'staff' : 'athlete'}
                                  sizeClassName="w-7 h-7"
                                />
                                <div className="overflow-hidden">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <strong className="text-xs text-white block truncate">
                                      {isCoach ? `⭐ ${ath.name} (Coach / Dueña)` : ath.name}
                                    </strong>
                                    <span className={`text-[9px] px-1.5 py-0.2 rounded border font-semibold ${statusInfo.badgeColor}`}>
                                      {statusInfo.badgeText}
                                    </span>
                                  </div>
                                  <span className="text-[10px] text-neutral-400 block font-mono">
                                    {prevEx ? (
                                      <span>Anterior: <strong className="text-amber-300">{prevEx.weightKg} kg</strong> (1RM: {prevEx.estimated1RMKg} kg)</span>
                                    ) : (
                                      <span className="text-neutral-500">Sin marca previa en {expressExerciseId}</span>
                                    )}
                                  </span>
                                </div>
                              </div>

                              {/* Status Quick Buttons */}
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExpressAthleteInputs(prev => ({
                                      ...prev,
                                      [ath.id]: { ...(prev[ath.id] || { weightKg: fallbackWeight, reps: 1, statusReason: '' }), status: 'completed' }
                                    }));
                                  }}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                                    currentInput.status === 'completed'
                                      ? 'bg-emerald-600 text-white border-emerald-400'
                                      : 'bg-neutral-900 text-neutral-400 border-neutral-800'
                                  }`}
                                >
                                  ✓ Válido
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setExpressAthleteInputs(prev => ({
                                      ...prev,
                                      [ath.id]: { ...(prev[ath.id] || { weightKg: 0, reps: 1 }), status: 'na', statusReason: 'Ingreso posterior a fecha de pruebas' }
                                    }));
                                  }}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                                    currentInput.status === 'na'
                                      ? 'bg-blue-600 text-white border-blue-400'
                                      : 'bg-neutral-900 text-neutral-400 border-neutral-800'
                                  }`}
                                >
                                  NA
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setExpressAthleteInputs(prev => ({
                                      ...prev,
                                      [ath.id]: { ...(prev[ath.id] || { weightKg: 0, reps: 1 }), status: 'np', statusReason: 'No presentada' }
                                    }));
                                  }}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                                    currentInput.status === 'np'
                                      ? 'bg-red-600 text-white border-red-400'
                                      : 'bg-neutral-900 text-neutral-400 border-neutral-800'
                                  }`}
                                >
                                  NP
                                </button>
                              </div>
                            </div>

                            {/* Inputs Row with individual weights and quick steppers */}
                            {currentInput.status === 'completed' ? (
                              <div className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-900 text-xs flex-wrap">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] text-neutral-400">Peso:</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cur = currentInput.weightKg || 0;
                                      const next = Math.max(0, cur - 5);
                                      setExpressAthleteInputs(prev => ({
                                        ...prev,
                                        [ath.id]: { ...(prev[ath.id] || { reps: 1, status: 'completed', statusReason: '' }), weightKg: next }
                                      }));
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-[10px] font-mono border border-neutral-800 active:scale-95 transition-all"
                                    title="-5 kg"
                                  >
                                    -5
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cur = currentInput.weightKg || 0;
                                      const next = Math.max(0, cur - 2.5);
                                      setExpressAthleteInputs(prev => ({
                                        ...prev,
                                        [ath.id]: { ...(prev[ath.id] || { reps: 1, status: 'completed', statusReason: '' }), weightKg: next }
                                      }));
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-[10px] font-mono border border-neutral-800 active:scale-95 transition-all"
                                    title="-2.5 kg"
                                  >
                                    -2.5
                                  </button>
                                  <input
                                    type="number"
                                    step="any"
                                    value={currentInput.weightKg}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      setExpressAthleteInputs(prev => ({
                                        ...prev,
                                        [ath.id]: { ...(prev[ath.id] || { reps: 1, status: 'completed', statusReason: '' }), weightKg: val }
                                      }));
                                    }}
                                    className="w-16 bg-neutral-900 border border-neutral-700 focus:border-amber-500 rounded-lg px-1.5 py-1 text-xs text-white font-mono text-center font-bold"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cur = currentInput.weightKg || 0;
                                      const next = cur + 2.5;
                                      setExpressAthleteInputs(prev => ({
                                        ...prev,
                                        [ath.id]: { ...(prev[ath.id] || { reps: 1, status: 'completed', statusReason: '' }), weightKg: next }
                                      }));
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-[10px] font-mono border border-neutral-800 active:scale-95 transition-all"
                                    title="+2.5 kg"
                                  >
                                    +2.5
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const cur = currentInput.weightKg || 0;
                                      const next = cur + 5;
                                      setExpressAthleteInputs(prev => ({
                                        ...prev,
                                        [ath.id]: { ...(prev[ath.id] || { reps: 1, status: 'completed', statusReason: '' }), weightKg: next }
                                      }));
                                    }}
                                    className="px-1.5 py-0.5 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-[10px] font-mono border border-neutral-800 active:scale-95 transition-all"
                                    title="+5 kg"
                                  >
                                    +5
                                  </button>
                                  <span className="text-neutral-400 text-[11px]">kg</span>
                                </div>

                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-neutral-500 font-mono">(1RM directo)</span>
                                    <div className="text-[11px] font-mono font-bold text-amber-400">
                                      1RM: {currentInput.weightKg} kg
                                    </div>
                                  </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 pt-1 border-t border-neutral-900 text-xs">
                                <span className="text-[11px] text-blue-400">Motivo:</span>
                                <input
                                  type="text"
                                  value={currentInput.statusReason}
                                  onChange={(e) => {
                                    const reason = e.target.value;
                                    setExpressAthleteInputs(prev => ({
                                      ...prev,
                                      [ath.id]: { ...(prev[ath.id] || { weightKg: 0, reps: 1, status: currentInput.status }), statusReason: reason }
                                    }));
                                  }}
                                  placeholder="Ingreso posterior, niño/adulto mayor, etc."
                                  className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-1 text-[11px] text-white"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* Batch Action Submit */}
                <div className="pt-2 border-t border-neutral-800 flex items-center justify-between gap-3">
                  <div className="text-xs text-neutral-400">
                    Atletas a guardar: <strong className="text-white font-mono">{selectedAthleteIdsForExpress.length}</strong>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveExpressRecord(selectedAthleteIdsForExpress)}
                    disabled={selectedAthleteIdsForExpress.length === 0}
                    className="py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-neutral-950 font-bold text-xs flex items-center gap-2 shadow-md shadow-amber-500/25 active:scale-95 transition-all cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Guardar Evaluación ({selectedAthleteIdsForExpress.length} Atletas)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDITAR Y CORREGIR EVALUACIÓN COMPLETA (FECHA, TIEMPO, COOPER, PESOS) */}
      {/* ========================================================================= */}
      {athleteToEditWeights && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 max-h-[92vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0">
                  <Pencil className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-brand flex items-center gap-2">
                    <span>Editar y Corregir Evaluación</span>
                    {quickEditExistingEvalId ? (
                      <span className="text-[9px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-1.5 py-0.2 rounded font-bold">
                        Modificando Registro
                      </span>
                    ) : (
                      <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.2 rounded font-bold">
                        Nueva Evaluación
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Atleta: <strong className="text-white">{athleteToEditWeights.name}</strong> ({athleteToEditWeights.gender === 'female' ? 'Mujer' : 'Hombre'})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAthleteToEditWeights(null);
                  setQuickEditExistingEvalId(null);
                  setQuickEditLatestEval(null);
                }}
                className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-neutral-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selector rápido: Nueva Evaluación vs Corregir Cualquier Mes Guardado */}
            {athleteToEditWeights && (() => {
              const athleteSavedEvals = evaluations
                .filter(e => e.userId === athleteToEditWeights.id)
                .sort((a, b) => b.evaluationDate.localeCompare(a.evaluationDate));
              if (athleteSavedEvals.length === 0) return null;
              return (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-neutral-950 border border-neutral-800">
                    <button
                      type="button"
                      onClick={() => {
                        const cycleDate = getEffectiveCycleDate(globalEvalDate);
                        const matchCycle = evaluations.find(e => e.userId === athleteToEditWeights.id && e.evaluationDate === cycleDate);
                        if (matchCycle) {
                          populateQuickEditFields(athleteToEditWeights.id, cycleDate, matchCycle.id, matchCycle);
                        } else {
                          populateQuickEditFields(athleteToEditWeights.id, cycleDate, null, quickEditLatestEval || athleteSavedEvals[0]);
                        }
                      }}
                      className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        !quickEditExistingEvalId
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      ➕ Nueva ({getEffectiveCycleDate(globalEvalDate).slice(5)})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = quickEditLatestEval || athleteSavedEvals[0];
                        populateQuickEditFields(athleteToEditWeights.id, target.evaluationDate, target.id, target);
                      }}
                      className={`py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        Boolean(quickEditExistingEvalId)
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      ✏️ Corregir Mes Guardado
                    </button>
                  </div>

                  {athleteSavedEvals.length > 1 && (
                    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-neutral-950 border border-neutral-800">
                      <span className="text-[11px] text-neutral-400 font-medium shrink-0">Elegir mes guardado:</span>
                      <select
                        value={quickEditExistingEvalId || ''}
                        onChange={(e) => {
                          const chosen = athleteSavedEvals.find(ev => ev.id === e.target.value);
                          if (chosen) {
                            populateQuickEditFields(athleteToEditWeights.id, chosen.evaluationDate, chosen.id, chosen);
                          }
                        }}
                        className="bg-neutral-900 border border-neutral-700 rounded-lg px-2 py-1 text-[11px] text-white font-mono font-semibold outline-none focus:border-blue-500 cursor-pointer max-w-[200px]"
                      >
                        <option value="" disabled>-- Selecciona fecha --</option>
                        {athleteSavedEvals.map((ev, idx) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.evaluationDate}{idx === 0 ? ' (Más reciente)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Fecha de la Evaluación (Compact Bar) */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 gap-2">
              <div className="flex items-center gap-1.5 text-xs text-neutral-300">
                <Calendar className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="font-semibold">Fecha de Evaluación:</span>
              </div>
              <div className="flex items-center gap-1.5">
                {quickEditEvalDate !== getLocalTodayStr() && (
                  <button
                    type="button"
                    onClick={() => handleQuickEditDateChange(getLocalTodayStr())}
                    className="px-2 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/40 text-blue-300 text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    Hoy
                  </button>
                )}
                <input
                  type="date"
                  value={quickEditEvalDate}
                  onChange={(e) => handleQuickEditDateChange(e.target.value)}
                  className="bg-neutral-900 border border-neutral-700 rounded-lg px-2 py-1 text-xs text-white font-mono font-bold outline-none focus:border-blue-500 cursor-pointer"
                />
              </div>
            </div>

            {/* NA GENERAL (TODO EL PERIODO) - BOTÓN 1-CLIC Y MOTIVOS RÁPIDOS O PERSONALIZADO */}
            <div className={`p-3 rounded-2xl border transition-all ${
              isQuickEditAllNA 
                ? 'bg-amber-950/40 border-amber-500 shadow-md shadow-amber-500/15' 
                : 'bg-neutral-950 border-neutral-800'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold ${
                    isQuickEditAllNA ? 'bg-amber-500 text-neutral-950 shadow-md shadow-amber-500/30' : 'bg-neutral-900 text-amber-400 border border-neutral-800'
                  }`}>
                    NA
                  </div>
                  <div>
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>{isQuickEditAllNA ? 'Evaluación Completa en NA (No Aplica)' : 'NA General (Todo el Periodo)'}</span>
                      {isQuickEditAllNA && (
                        <span className="text-[10px] text-amber-400 bg-amber-500/20 px-2 py-0.2 rounded-full border border-amber-500/30 font-semibold">
                          Activo
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-neutral-400 block">
                      Para nuevo ingreso posterior a pruebas, exento por edad, lesión o ausencia
                    </span>
                  </div>
                </div>

                {isQuickEditAllNA ? (
                  <button
                    type="button"
                    onClick={restoreQuickEditToCompleted}
                    className="px-2.5 py-1 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold border border-neutral-700 active:scale-95 transition-all cursor-pointer"
                  >
                    Restaurar Pruebas
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => applyQuickEditGlobalNA(quickCustomNAReason || 'Ingreso posterior a fecha de pruebas')}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-neutral-950 text-xs font-extrabold active:scale-95 transition-all shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 fill-neutral-950" />
                    <span>⚡ Marcar Todo como NA</span>
                  </button>
                )}
              </div>

              {/* Motivos rápidos & Causa personalizada o en blanco */}
              <div className="pt-2 mt-2 border-t border-neutral-800/80 space-y-1.5">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <span className="text-[10px] text-neutral-500 shrink-0 font-medium">Motivos rápidos:</span>
                  {NA_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setQuickCustomNAReason(preset);
                        applyQuickEditGlobalNA(preset);
                      }}
                      className={`px-2 py-0.5 rounded-lg border text-[10px] whitespace-nowrap active:scale-95 transition-all cursor-pointer ${
                        (quickCooperReason === preset || quickCustomNAReason === preset) && isQuickEditAllNA
                          ? 'bg-amber-500 text-neutral-950 border-amber-400 font-bold'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-800'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                {/* Input de causa libre o en blanco */}
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="text"
                    value={quickCustomNAReason}
                    onChange={(e) => {
                      setQuickCustomNAReason(e.target.value);
                      if (isQuickEditAllNA) {
                        applyQuickEditGlobalNA(e.target.value);
                      }
                    }}
                    placeholder="Escribir causa específica del coach (o dejar en blanco)..."
                    className="flex-1 bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-white placeholder-neutral-500 outline-none focus:border-amber-500 font-sans"
                  />
                  {quickCustomNAReason && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuickCustomNAReason('');
                        if (isQuickEditAllNA) applyQuickEditGlobalNA('');
                      }}
                      className="text-neutral-500 hover:text-neutral-300 text-xs px-1"
                      title="Borrar causa"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Modalidad de esta evaluación en Edición Rápida */}
            <div className="p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-neutral-300">Modalidad de la fecha</span>
                <span className="text-[10px] text-neutral-500 font-mono">Opcional</span>
              </div>
              <div className="grid grid-cols-3 gap-1 bg-neutral-900 p-1 rounded-lg border border-neutral-800">
                <button
                  type="button"
                  onClick={() => setQuickSessionMode('full')}
                  className={`py-1 px-2 rounded-md text-[10px] font-bold transition-all ${
                    quickSessionMode === 'full' ? 'bg-blue-600 text-white shadow-sm' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Completa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickSessionMode('endurance_only');
                    setQuickEditTab('aerobic');
                  }}
                  className={`py-1 px-2 rounded-md text-[10px] font-bold transition-all ${
                    quickSessionMode === 'endurance_only' ? 'bg-emerald-600 text-white shadow-sm' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  🏃 Solo Resistencia
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickSessionMode('strength_only');
                    setQuickEditTab('strength');
                  }}
                  className={`py-1 px-2 rounded-md text-[10px] font-bold transition-all ${
                    quickSessionMode === 'strength_only' ? 'bg-amber-600 text-white shadow-sm' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  🏋️ Solo Fuerza 1RM
                </button>
              </div>
            </div>

            {/* Compact Tabs Switcher */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-950 border border-neutral-800">
              {quickSessionMode !== 'strength_only' && (
              <button
                type="button"
                onClick={() => setQuickEditTab('aerobic')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  quickEditTab === 'aerobic'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>1. Tiempos & Cooper</span>
              </button>
              )}
              {quickSessionMode !== 'endurance_only' && (
              <button
                type="button"
                onClick={() => setQuickEditTab('strength')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  quickEditTab === 'strength'
                    ? 'bg-amber-500 text-neutral-950 shadow-sm'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                <Dumbbell className="w-3.5 h-3.5" />
                <span>2. Fuerza 1RM (5 Ejercicios)</span>
              </button>
              )}
            </div>

            {/* TAB 1: RESISTENCIA, COOPER & NOTAS */}
            {quickEditTab === 'aerobic' && (
              <div className="space-y-3 animate-fadeIn">
                {/* 1. Resistencia Funcional (Tiempo) */}
                <div className="p-3 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">⏱️</span>
                      <strong className="text-xs text-white">Resistencia Funcional (Tiempo)</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['completed', 'na', 'np'] as const).map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setQuickEnduranceStatus(st)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                            quickEnduranceStatus === st
                              ? st === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : st === 'na'
                                ? 'bg-amber-500 text-neutral-950'
                                : 'bg-red-700 text-white'
                              : 'bg-neutral-900 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {st === 'completed' ? 'Realizada' : st === 'na' ? 'NA' : 'NP'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {quickEnduranceStatus === 'completed' ? (
                    <div className="space-y-2.5 pt-1 border-t border-neutral-800/60">
                      {/* Minutos y Segundos Steppers */}
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[11px] text-neutral-400">Tiempo Logrado:</span>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 bg-neutral-900 px-2 py-1 rounded-lg border border-neutral-700">
                            <input
                              type="number"
                              min="0"
                              max="60"
                              value={quickEnduranceMinutes}
                              onChange={(e) => setQuickEnduranceMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                              className="w-10 bg-transparent text-center font-mono font-bold text-white text-xs outline-none"
                            />
                            <span className="text-[10px] text-neutral-400">min</span>
                          </div>
                          <span className="text-white font-bold font-mono">:</span>
                          <div className="flex items-center gap-1 bg-neutral-900 px-2 py-1 rounded-lg border border-neutral-700">
                            <input
                              type="number"
                              min="0"
                              max="59"
                              value={quickEnduranceSeconds}
                              onChange={(e) => setQuickEnduranceSeconds(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                              className="w-10 bg-transparent text-center font-mono font-bold text-white text-xs outline-none"
                            />
                            <span className="text-[10px] text-neutral-400">seg</span>
                          </div>
                        </div>
                      </div>

                      {/* Coach Difficulty Selector */}
                      <div className="space-y-1">
                        <span className="text-[10px] text-neutral-400 font-medium block">
                          Nivel de Dificultad (Elige el Coach):
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['Principiante', 'Intermedio', 'Avanzado'] as const).map(lvl => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setQuickEnduranceDifficulty(lvl)}
                              className={`py-1 text-[11px] font-bold rounded-lg border transition-all ${
                                quickEnduranceDifficulty === lvl
                                  ? lvl === 'Avanzado'
                                    ? 'bg-red-500/20 border-red-500 text-red-300'
                                    : lvl === 'Intermedio'
                                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                                    : 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-400'
                              }`}
                            >
                              {lvl === 'Principiante' ? '🟢 Principiante' : lvl === 'Intermedio' ? '🟡 Intermedio' : '🔴 Avanzado'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={quickEnduranceReason}
                      onChange={(e) => setQuickEnduranceReason(e.target.value)}
                      placeholder="Motivo (ej. Molestia muscular, nuevo ingreso)..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                    />
                  )}
                </div>

                {/* 2. Test de Cooper (12 Minutos) */}
                <div className="p-3 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🏃</span>
                      <strong className="text-xs text-white">Test de Cooper (12 Minutos)</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['completed', 'na', 'np'] as const).map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setQuickCooperStatus(st)}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                            quickCooperStatus === st
                              ? st === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : st === 'na'
                                ? 'bg-amber-500 text-neutral-950'
                                : 'bg-red-700 text-white'
                              : 'bg-neutral-900 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {st === 'completed' ? 'Realizada' : st === 'na' ? 'NA' : 'NP'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {quickCooperStatus === 'completed' ? (
                    <div className="space-y-2 pt-1 border-t border-neutral-800/60">
                      {/* Toggle Cooper Normal vs Cooper 2 (Vueltas) */}
                      <div className="flex items-center gap-1 bg-neutral-900 p-0.5 rounded-lg border border-neutral-800">
                        <button
                          type="button"
                          onClick={() => setQuickCooperMode('normal')}
                          className={`flex-1 py-1 text-[11px] font-bold rounded transition-colors ${
                            quickCooperMode === 'normal'
                              ? 'bg-blue-600 text-white'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          Course Navette / Niveles (1 al 20)
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickCooperMode('laps')}
                          className={`flex-1 py-1 text-[11px] font-bold rounded transition-colors ${
                            quickCooperMode === 'laps'
                              ? 'bg-blue-600 text-white'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          Cooper 2 (Por Vueltas)
                        </button>
                      </div>

                      {quickCooperMode === 'laps' ? (
                        <div className="space-y-2 p-2.5 rounded-xl bg-neutral-900/60 border border-neutral-800">
                          {/* Pista / Circuito */}
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-neutral-300 font-semibold">Pista / Circuito:</span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickCooperTrackType('afuera');
                                  const m = quickCooperMetersPerLap > 0 ? quickCooperMetersPerLap : 400;
                                  setQuickCooperMetersPerLap(m);
                                  setQuickCooperDistance(Math.round(quickCooperLaps * m));
                                }}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                                  quickCooperTrackType === 'afuera' ? 'bg-emerald-600 text-white shadow-sm' : 'bg-neutral-800 text-neutral-400'
                                }`}
                              >
                                🌳 Afuera
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickCooperTrackType('adentro');
                                  const m = quickCooperMetersPerLap > 0 ? quickCooperMetersPerLap : 250;
                                  setQuickCooperMetersPerLap(m);
                                  setQuickCooperDistance(Math.round(quickCooperLaps * m));
                                }}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                                  quickCooperTrackType === 'adentro' ? 'bg-blue-600 text-white shadow-sm' : 'bg-neutral-800 text-neutral-400'
                                }`}
                              >
                                🏢 Adentro
                              </button>
                            </div>
                          </div>

                          {/* Metros por cada vuelta (100% Editable por el Coach) */}
                          <div className="pt-1.5 border-t border-neutral-800/60 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] text-neutral-300">Metros por cada vuelta (Editable):</span>
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={quickCooperMetersPerLap === 0 ? '' : quickCooperMetersPerLap}
                                  placeholder="0"
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    if (raw === '') {
                                      setQuickCooperMetersPerLap(0);
                                      setQuickCooperDistance(0);
                                      return;
                                    }
                                    const nextM = Math.max(0, parseInt(raw, 10) || 0);
                                    setQuickCooperMetersPerLap(nextM);
                                    setQuickCooperDistance(Math.round(quickCooperLaps * nextM));
                                  }}
                                  className="w-20 bg-neutral-950 border border-amber-500/60 focus:border-amber-400 rounded-lg px-2 py-0.5 text-center font-mono font-bold text-amber-300 text-xs outline-none"
                                />
                                <span className="text-[10px] text-neutral-400 font-mono">m/v</span>
                              </div>
                            </div>
                            {/* Preajustes rápidos */}
                            <div className="flex items-center justify-end gap-1 flex-wrap">
                              <span className="text-[9px] text-neutral-500 mr-0.5">Preajustes:</span>
                              {[0, 180, 200, 250, 300, 400].map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => {
                                    setQuickCooperMetersPerLap(m);
                                    setQuickCooperDistance(Math.round(quickCooperLaps * m));
                                  }}
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-all border ${
                                    quickCooperMetersPerLap === m
                                      ? 'bg-amber-500 text-neutral-950 border-amber-400 font-bold'
                                      : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                                  }`}
                                >
                                  {m === 0 ? '0m' : `${m}m`}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Contador de Vueltas con Stepper y Teclado */}
                          <div className="flex items-center justify-between pt-1 border-t border-neutral-800/60">
                            <span className="text-[11px] text-neutral-300">Vueltas completadas:</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextLaps = Math.max(0, quickCooperLaps - 0.5);
                                  setQuickCooperLaps(nextLaps);
                                  setQuickCooperDistance(Math.round(nextLaps * quickCooperMetersPerLap));
                                }}
                                className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-mono font-bold"
                              >
                                -0.5
                              </button>
                              <input
                                type="number"
                                step="any"
                                min="0"
                                value={quickCooperLaps === 0 ? '' : quickCooperLaps}
                                placeholder="0"
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw === '') {
                                    setQuickCooperLaps(0);
                                    setQuickCooperDistance(0);
                                    return;
                                  }
                                  const nextLaps = Math.max(0, parseFloat(raw) || 0);
                                  setQuickCooperLaps(nextLaps);
                                  setQuickCooperDistance(Math.round(nextLaps * quickCooperMetersPerLap));
                                }}
                                className="w-16 bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-1 text-center font-mono font-bold text-white text-xs"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const nextLaps = quickCooperLaps + 0.5;
                                  setQuickCooperLaps(nextLaps);
                                  setQuickCooperDistance(Math.round(nextLaps * quickCooperMetersPerLap));
                                }}
                                className="px-2 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-mono font-bold"
                              >
                                +0.5
                              </button>
                            </div>
                          </div>

                          {/* Distancia Aproximada en Metros (Directamente editable por el Coach) */}
                          <div className="pt-2 border-t border-neutral-800/60 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] text-neutral-300 font-semibold">Distancia aprox. en metros (Editable):</span>
                              <button
                                type="button"
                                onClick={() => setQuickCooperDistance(Math.round(quickCooperLaps * quickCooperMetersPerLap))}
                                className="text-[10px] text-blue-400 hover:underline"
                                title="Recalcular con base en vueltas × metros por vuelta"
                              >
                                ↺ Recalcular ({quickCooperLaps}v × {quickCooperMetersPerLap}m)
                              </button>
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={quickCooperDistance === 0 ? '' : quickCooperDistance}
                                placeholder="0"
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw === '') {
                                    setQuickCooperDistance(0);
                                    return;
                                  }
                                  setQuickCooperDistance(Math.max(0, parseInt(raw, 10) || 0));
                                }}
                                className="flex-1 bg-neutral-950 border border-neutral-700 focus:border-blue-500 rounded-lg px-2.5 py-1 font-mono font-bold text-white text-xs outline-none"
                              />
                              <span className="text-xs text-neutral-400 font-mono">metros</span>
                            </div>
                            <span className="text-[10px] text-neutral-500 block">
                              Calculado: ~{Math.round(quickCooperLaps * quickCooperMetersPerLap)}m ({quickCooperLaps} vueltas × {quickCooperMetersPerLap}m). Puedes escribir la distancia exacta aquí.
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-[11px] gap-2 flex-wrap">
                            <span className="text-neutral-400">Course Navette / Nivel (ej. 2.1, 2.2):</span>
                            <div className="flex items-center gap-1.5">
                              <div className="flex items-center gap-0.5 bg-neutral-900 p-0.5 rounded border border-neutral-800 text-[10px]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuickNavetteMode('auto');
                                    setQuickCooperDistance(calculateNavetteMeters20m(quickCooperLevel));
                                  }}
                                  className={`px-1.5 py-0.5 rounded font-bold ${quickNavetteMode === 'auto' ? 'bg-blue-600 text-white' : 'text-neutral-400'}`}
                                >
                                  Auto 20m
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setQuickNavetteMode('manual')}
                                  className={`px-1.5 py-0.5 rounded font-bold ${quickNavetteMode === 'manual' ? 'bg-amber-600 text-white' : 'text-neutral-400'}`}
                                >
                                  Manual
                                </button>
                              </div>
                              <span className="text-blue-400 font-mono font-bold">Nivel {quickCooperLevel} ({quickCooperDistance}m)</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              min="0.5"
                              max="20"
                              step="0.1"
                              value={quickCooperLevel}
                              onChange={(e) => {
                                setQuickCooperDraft(null);
                                const lvl = Math.round((parseFloat(e.target.value) || 1) * 10) / 10;
                                setQuickCooperLevel(lvl);
                                if (quickNavetteMode === 'auto') {
                                  setQuickCooperDistance(calculateNavetteMeters20m(lvl));
                                }
                              }}
                              className="w-full accent-blue-500 cursor-pointer"
                            />
                            <input
                              type="number"
                              step="0.1"
                              min="0.5"
                              max="21"
                              value={quickCooperDraft ?? quickCooperLevel}
                              onChange={(e) => {
                                const text = e.target.value;
                                setQuickCooperDraft(text);
                                if (text === '') return;
                                const raw = parseFloat(text.replace(',', '.'));
                                if (!Number.isNaN(raw)) {
                                  const lvl = Math.max(0.5, Math.min(21, Math.round(raw * 10) / 10));
                                  setQuickCooperLevel(lvl);
                                  if (quickNavetteMode === 'auto') {
                                    setQuickCooperDistance(calculateNavetteMeters20m(lvl));
                                  }
                                }
                              }}
                              onBlur={() => setQuickCooperDraft(null)}
                              className="w-16 bg-neutral-900 border border-blue-500/60 rounded-lg px-1.5 py-1 text-xs text-blue-300 font-mono font-bold text-center outline-none"
                              placeholder="2.1"
                              title="Nivel con decimales (ej. 2.1, 2.2)"
                            />
                            <input
                              type="number"
                              step="20"
                              value={quickCooperDistance === 0 ? '' : quickCooperDistance}
                              placeholder="320"
                              onChange={(e) => {
                                setQuickNavetteMode('manual');
                                setQuickCooperDistance(Math.max(0, parseInt(e.target.value) || 0));
                              }}
                              className="w-20 bg-neutral-900 border border-neutral-700 rounded-lg px-2 py-1 text-xs text-white font-mono text-center"
                            />
                            <span className="text-[11px] text-neutral-400">m</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={quickCooperReason}
                      onChange={(e) => setQuickCooperReason(e.target.value)}
                      placeholder="Motivo (ej. Adulto mayor, lesión de rodilla)..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                    />
                  )}
                </div>

                {/* 3. Notas del Coach */}
                <div className="p-3 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-1.5">
                  <span className="text-[11px] font-bold text-neutral-300 block">
                    Observaciones y Notas del Coach:
                  </span>
                  <textarea
                    rows={2}
                    value={quickCoachNotes}
                    onChange={(e) => setQuickCoachNotes(e.target.value)}
                    placeholder="Escribe recomendaciones, ajustes de técnica o notas para el atleta..."
                    className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2.5 text-xs text-white outline-none resize-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {/* TAB 2: FUERZA 1RM (5 EJERCICIOS) */}
            {quickEditTab === 'strength' && (
              <div className="space-y-3 animate-fadeIn">
                {/* 1. Sentadillas */}
                <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🏋️</span>
                      <strong className="text-xs text-white">Sentadillas</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['completed', 'na', 'np'] as const).map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            squats: { ...prev.squats, status: st }
                          }))}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                            quickWeights.squats.status === st
                              ? st === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : st === 'na'
                                ? 'bg-amber-500 text-neutral-950'
                                : 'bg-red-700 text-white'
                              : 'bg-neutral-900 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {st === 'completed' ? 'Realizada' : st === 'na' ? 'NA' : 'NP'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {quickWeights.squats.status === 'completed' ? (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-800/60">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            squats: { ...prev.squats, weightKg: Math.max(0, prev.squats.weightKg - 5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            squats: { ...prev.squats, weightKg: Math.max(0, prev.squats.weightKg - 2.5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -2.5
                        </button>
                        <input
                          type="number"
                          step="any"
                          value={quickWeights.squats.weightKg === 0 ? '' : quickWeights.squats.weightKg}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value;
                            const val = raw === '' ? 0 : Number(raw) || 0;
                            setQuickWeights(prev => ({
                              ...prev,
                              squats: { ...prev.squats, weightKg: val }
                            }));
                          }}
                          className="w-20 bg-neutral-900 border border-neutral-700 focus:border-amber-500 rounded-lg px-2 py-1 text-xs text-white font-mono text-center font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            squats: { ...prev.squats, weightKg: prev.squats.weightKg + 2.5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +2.5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            squats: { ...prev.squats, weightKg: prev.squats.weightKg + 5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +5
                        </button>
                        <span className="text-neutral-400 text-xs">kg</span>
                      </div>

                      <div className="text-xs font-mono font-bold text-amber-400">
                        1RM: {quickWeights.squats.weightKg} kg
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={quickWeights.squats.reason}
                      onChange={(e) => {
                        const reason = e.target.value;
                        setQuickWeights(prev => ({
                          ...prev,
                          squats: { ...prev.squats, reason }
                        }));
                      }}
                      placeholder="Motivo (ej. Lesión de rodilla, ingreso posterior)..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    />
                  )}
                </div>

                {/* 2. Peso Muerto */}
                <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">⚡</span>
                      <strong className="text-xs text-white">Peso Muerto</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['completed', 'na', 'np'] as const).map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            deadlift: { ...prev.deadlift, status: st }
                          }))}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                            quickWeights.deadlift.status === st
                              ? st === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : st === 'na'
                                ? 'bg-amber-500 text-neutral-950'
                                : 'bg-red-700 text-white'
                              : 'bg-neutral-900 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {st === 'completed' ? 'Realizada' : st === 'na' ? 'NA' : 'NP'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {quickWeights.deadlift.status === 'completed' ? (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-800/60">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            deadlift: { ...prev.deadlift, weightKg: Math.max(0, prev.deadlift.weightKg - 5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            deadlift: { ...prev.deadlift, weightKg: Math.max(0, prev.deadlift.weightKg - 2.5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -2.5
                        </button>
                        <input
                          type="number"
                          step="any"
                          value={quickWeights.deadlift.weightKg === 0 ? '' : quickWeights.deadlift.weightKg}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value;
                            const val = raw === '' ? 0 : Number(raw) || 0;
                            setQuickWeights(prev => ({
                              ...prev,
                              deadlift: { ...prev.deadlift, weightKg: val }
                            }));
                          }}
                          className="w-20 bg-neutral-900 border border-neutral-700 focus:border-amber-500 rounded-lg px-2 py-1 text-xs text-white font-mono text-center font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            deadlift: { ...prev.deadlift, weightKg: prev.deadlift.weightKg + 2.5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +2.5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            deadlift: { ...prev.deadlift, weightKg: prev.deadlift.weightKg + 5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +5
                        </button>
                        <span className="text-neutral-400 text-xs">kg</span>
                      </div>

                      <div className="text-xs font-mono font-bold text-amber-400">
                        1RM: {quickWeights.deadlift.weightKg} kg
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={quickWeights.deadlift.reason}
                      onChange={(e) => {
                        const reason = e.target.value;
                        setQuickWeights(prev => ({
                          ...prev,
                          deadlift: { ...prev.deadlift, reason }
                        }));
                      }}
                      placeholder="Motivo (ej. Dolor lumbar, ingreso posterior)..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    />
                  )}
                </div>

                {/* 3. Hip Thrust */}
                <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🍑</span>
                      <strong className="text-xs text-white">Hip Thrust</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['completed', 'na', 'np'] as const).map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            hip_thrust: { ...prev.hip_thrust, status: st }
                          }))}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                            quickWeights.hip_thrust.status === st
                              ? st === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : st === 'na'
                                ? 'bg-amber-500 text-neutral-950'
                                : 'bg-red-700 text-white'
                              : 'bg-neutral-900 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {st === 'completed' ? 'Realizada' : st === 'na' ? 'NA' : 'NP'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {quickWeights.hip_thrust.status === 'completed' ? (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-800/60">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            hip_thrust: { ...prev.hip_thrust, weightKg: Math.max(0, prev.hip_thrust.weightKg - 5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            hip_thrust: { ...prev.hip_thrust, weightKg: Math.max(0, prev.hip_thrust.weightKg - 2.5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -2.5
                        </button>
                        <input
                          type="number"
                          step="any"
                          value={quickWeights.hip_thrust.weightKg === 0 ? '' : quickWeights.hip_thrust.weightKg}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value;
                            const val = raw === '' ? 0 : Number(raw) || 0;
                            setQuickWeights(prev => ({
                              ...prev,
                              hip_thrust: { ...prev.hip_thrust, weightKg: val }
                            }));
                          }}
                          className="w-20 bg-neutral-900 border border-neutral-700 focus:border-amber-500 rounded-lg px-2 py-1 text-xs text-white font-mono text-center font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            hip_thrust: { ...prev.hip_thrust, weightKg: prev.hip_thrust.weightKg + 2.5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +2.5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            hip_thrust: { ...prev.hip_thrust, weightKg: prev.hip_thrust.weightKg + 5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +5
                        </button>
                        <span className="text-neutral-400 text-xs">kg</span>
                      </div>

                      <div className="text-xs font-mono font-bold text-amber-400">
                        1RM: {quickWeights.hip_thrust.weightKg} kg
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={quickWeights.hip_thrust.reason}
                      onChange={(e) => {
                        const reason = e.target.value;
                        setQuickWeights(prev => ({
                          ...prev,
                          hip_thrust: { ...prev.hip_thrust, reason }
                        }));
                      }}
                      placeholder="Motivo (ej. Sin banco disponible, molestia)..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    />
                  )}
                </div>

                {/* 4. Press Horizontal */}
                <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🥋</span>
                      <strong className="text-xs text-white">Press Horizontal (Pecho / Banca)</strong>
                    </div>
                    <div className="flex items-center gap-1">
                      {(['completed', 'na', 'np'] as const).map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            horizontal_press: { ...prev.horizontal_press, status: st }
                          }))}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                            quickWeights.horizontal_press.status === st
                              ? st === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : st === 'na'
                                ? 'bg-amber-500 text-neutral-950'
                                : 'bg-red-700 text-white'
                              : 'bg-neutral-900 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {st === 'completed' ? 'Realizada' : st === 'na' ? 'NA' : 'NP'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {quickWeights.horizontal_press.status === 'completed' ? (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-800/60">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            horizontal_press: { ...prev.horizontal_press, weightKg: Math.max(0, prev.horizontal_press.weightKg - 5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            horizontal_press: { ...prev.horizontal_press, weightKg: Math.max(0, prev.horizontal_press.weightKg - 2.5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -2.5
                        </button>
                        <input
                          type="number"
                          step="any"
                          value={quickWeights.horizontal_press.weightKg === 0 ? '' : quickWeights.horizontal_press.weightKg}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value;
                            const val = raw === '' ? 0 : Number(raw) || 0;
                            setQuickWeights(prev => ({
                              ...prev,
                              horizontal_press: { ...prev.horizontal_press, weightKg: val }
                            }));
                          }}
                          className="w-20 bg-neutral-900 border border-neutral-700 focus:border-amber-500 rounded-lg px-2 py-1 text-xs text-white font-mono text-center font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            horizontal_press: { ...prev.horizontal_press, weightKg: prev.horizontal_press.weightKg + 2.5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +2.5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            horizontal_press: { ...prev.horizontal_press, weightKg: prev.horizontal_press.weightKg + 5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +5
                        </button>
                        <span className="text-neutral-400 text-xs">kg</span>
                      </div>

                      <div className="text-xs font-mono font-bold text-amber-400">
                        1RM: {quickWeights.horizontal_press.weightKg} kg
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={quickWeights.horizontal_press.reason}
                      onChange={(e) => {
                        const reason = e.target.value;
                        setQuickWeights(prev => ({
                          ...prev,
                          horizontal_press: { ...prev.horizontal_press, reason }
                        }));
                      }}
                      placeholder="Motivo (ej. Molestia en hombro, nuevo ingreso)..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    />
                  )}
                </div>

                {/* 5. Remo con Barra / Dominadas */}
                <div className="p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🚣</span>
                      <strong className="text-xs text-white">
                        {quickWeights.pullups_or_rows.type === 'remo' ? 'Remo con Barra' : 'Dominadas (Pull-ups)'}
                      </strong>
                      <div className="flex items-center gap-1 bg-neutral-900 p-0.5 rounded-lg border border-neutral-800">
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            pullups_or_rows: { ...prev.pullups_or_rows, type: 'remo' }
                          }))}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-colors ${
                            quickWeights.pullups_or_rows.type === 'remo'
                              ? 'bg-amber-500 text-neutral-950'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          Remo
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            pullups_or_rows: { ...prev.pullups_or_rows, type: 'dominadas' }
                          }))}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-colors ${
                            quickWeights.pullups_or_rows.type === 'dominadas'
                              ? 'bg-amber-500 text-neutral-950'
                              : 'text-neutral-400 hover:text-white'
                          }`}
                        >
                          Dominadas
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 self-end sm:self-auto">
                      {(['completed', 'na', 'np'] as const).map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            pullups_or_rows: { ...prev.pullups_or_rows, status: st }
                          }))}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                            quickWeights.pullups_or_rows.status === st
                              ? st === 'completed'
                                ? 'bg-emerald-600 text-white'
                                : st === 'na'
                                ? 'bg-amber-500 text-neutral-950'
                                : 'bg-red-700 text-white'
                              : 'bg-neutral-900 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {st === 'completed' ? 'Realizada' : st === 'na' ? 'NA' : 'NP'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {quickWeights.pullups_or_rows.status === 'completed' ? (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-neutral-800/60">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            pullups_or_rows: { ...prev.pullups_or_rows, weightKg: Math.max(0, prev.pullups_or_rows.weightKg - 5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            pullups_or_rows: { ...prev.pullups_or_rows, weightKg: Math.max(0, prev.pullups_or_rows.weightKg - 2.5) }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          -2.5
                        </button>
                        <input
                          type="number"
                          step="any"
                          value={quickWeights.pullups_or_rows.weightKg === 0 ? '' : quickWeights.pullups_or_rows.weightKg}
                          placeholder="0"
                          onChange={(e) => {
                            const raw = e.target.value;
                            const val = raw === '' ? 0 : Number(raw) || 0;
                            setQuickWeights(prev => ({
                              ...prev,
                              pullups_or_rows: { ...prev.pullups_or_rows, weightKg: val }
                            }));
                          }}
                          className="w-20 bg-neutral-900 border border-neutral-700 focus:border-amber-500 rounded-lg px-2 py-1 text-xs text-white font-mono text-center font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            pullups_or_rows: { ...prev.pullups_or_rows, weightKg: prev.pullups_or_rows.weightKg + 2.5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +2.5
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickWeights(prev => ({
                            ...prev,
                            pullups_or_rows: { ...prev.pullups_or_rows, weightKg: prev.pullups_or_rows.weightKg + 5 }
                          }))}
                          className="px-2 py-1 rounded bg-neutral-900 hover:bg-neutral-800 text-neutral-300 text-xs font-mono border border-neutral-800 active:scale-95 transition-all"
                        >
                          +5
                        </button>
                        <span className="text-neutral-400 text-xs">kg</span>
                      </div>

                      <div className="text-xs font-mono font-bold text-amber-400">
                        1RM: {quickWeights.pullups_or_rows.weightKg} kg
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={quickWeights.pullups_or_rows.reason}
                      onChange={(e) => {
                        const reason = e.target.value;
                        setQuickWeights(prev => ({
                          ...prev,
                          pullups_or_rows: { ...prev.pullups_or_rows, reason }
                        }));
                      }}
                      placeholder="Motivo (ej. Lesión en codo, sin barra)..."
                      className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1 text-xs text-white outline-none"
                    />
                  )}
                </div>
              </div>
            )}

            {/* Mensaje de Éxito */}
            {quickEditSuccess && (
              <div className="p-3 rounded-xl bg-emerald-950/90 border border-emerald-800 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>¡Evaluación corregida y guardada exitosamente para {athleteToEditWeights.name}!</span>
              </div>
            )}

            {/* Botones de Acción */}
            <div className="pt-2 border-t border-neutral-800 flex items-center justify-between gap-2.5">
              <span className="text-[10px] text-neutral-400">
                Pestaña: <strong className="text-neutral-200">{quickEditTab === 'aerobic' ? '1. Tiempos & Cooper' : '2. Fuerza 1RM'}</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAthleteToEditWeights(null);
                    setQuickEditExistingEvalId(null);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveQuickEditWeights}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md shadow-blue-500/25 active:scale-95 flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Guardar Toda la Evaluación</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SÁBANA DE EVALUACIÓN MASIVA (EVALUAR A TODOS DE UN JALÓN) */}
      <BatchEvaluationGridView
        isOpen={showBatchEvaluationGrid}
        onClose={() => setShowBatchEvaluationGrid(false)}
        users={users}
        evaluations={evaluations}
        activeStaff={activeStaff}
        globalEvalDate={globalEvalDate}
        onAddEvaluation={onAddEvaluation}
        onUpdateEvaluation={onUpdateEvaluation}
        onSendNotification={onSendBatchNotification ? (t, b, u) => onSendBatchNotification(t, b, u || []) : undefined}
        onOpenIndividualEdit={handleOpenQuickEditWeights}
      />

      {/* MODAL: COMPARTIR CREDENCIALES Y ACCESO POR WHATSAPP */}
      {athleteToShareWhatsApp && (
        <ShareCredentialsWhatsAppModal
          athlete={athleteToShareWhatsApp.athlete}
          initialPassword={athleteToShareWhatsApp.password}
          onClose={() => setAthleteToShareWhatsApp(null)}
          onUpdatePhone={(newPhone) => {
            if (onUpdateAthleteProfile) {
              onUpdateAthleteProfile(athleteToShareWhatsApp.athlete.id, { phone: newPhone });
            }
          }}
        />
      )}

      {/* MODAL: FIRMAR / CAPTURAR CARTA RESPONSIVA (ADULTO O MENOR) EN GIMNASIO */}
      {waiverSignTarget && (
        <LiabilityWaiverModal
          targetUser={waiverSignTarget}
          isOpen={Boolean(waiverSignTarget)}
          isStaffAssisting={true}
          onSaveWaiver={(waiver, isMinor, tutorName) => {
            if (onUpdateAthleteProfile) {
              const prevEmergency = waiverSignTarget.emergencyContact || { name: '', phone: '', relationship: '' };
              onUpdateAthleteProfile(waiverSignTarget.id, {
                emergencyContact: {
                  ...prevEmergency,
                  name: waiver.emergencyContactName,
                  phone: waiver.emergencyContactPhone,
                  relationship: prevEmergency.relationship || (isMinor ? 'Padre / Tutor' : 'Emergencia'),
                  isMinor,
                  tutorName,
                  waiver,
                },
              });
            }
            setWaiverSignTarget(null);
          }}
          onClose={() => setWaiverSignTarget(null)}
        />
      )}

      {/* MODAL: VER / IMPRIMIR CARTA RESPONSIVA FIRMADA */}
      {waiverViewTarget && (
        <LiabilityWaiverViewerModal
          targetUser={waiverViewTarget}
          isOpen={Boolean(waiverViewTarget)}
          onClose={() => setWaiverViewTarget(null)}
          onRequestReSign={() => {
            const target = waiverViewTarget;
            setWaiverViewTarget(null);
            setWaiverSignTarget(target);
          }}
        />
      )}
    </div>
  );
};

