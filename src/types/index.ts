export type UserRole = 'athlete' | 'staff' | 'admin';

export type StaffRole = 'owner' | 'coach' | 'nutritionist'; // 'owner': Leslie & Jorge (Control Total) | 'coach': Gus (Evaluador) | 'nutritionist': Nutrióloga (Sin cortes, Bioimpedancia y Dietética)

export type MembershipStatus = 'active' | 'expiring_soon' | 'expired' | 'suspended' | 'canceled';

export type Gender = 'male' | 'female';

export interface LiabilityWaiverRecord {
  waiverId: string;
  waiverType: 'adult' | 'minor';
  waiverVersion: string;
  signedByName: string; // Alumno si es adulto, Tutor(a) si es menor
  athleteName: string;
  tutorName?: string;
  bloodType: string;
  allergies: string;
  medicalConditions: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  signatureDataUrl: string;
  signedAt: string; // ISO timestamp
  signedDateDisplay: string;
  signedMethod?: 'digital_signature' | 'physical_paper';
  physicalNote?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  staffRole?: StaffRole; // 'owner' (Leslie & Jorge) vs 'coach' (Gus)
  phone: string;
  avatarUrl: string;
  birthDate: string; // YYYY-MM-DD
  gender: Gender;
  heightCm: number;
  weightUnit: 'kg' | 'lbs';
  emergencyContact: {
    name: string;
    phone: string;
    relationship: string;
    isMinor?: boolean;
    tutorName?: string;
    waiver?: LiabilityWaiverRecord;
  };
  membership: MembershipInfo;
  createdAt: string;
  password?: string;
  username?: string;
}

export type KinetixPlanName = 
  | 'Kinetix' 
  | 'Kinetix con Nutrición' 
  | 'Entrenos Personalizados (Coach Jorge)'
  | 'Familia & Amigos (Sin Corte)'
  | 'Cortesía / Beca (Sin Corte)';

export interface MembershipInfo {
  id: string;
  planName: KinetixPlanName;
  status: MembershipStatus;
  startDate: string;
  expiryDate: string;
  monthlyFee: number;
  currency: string;
  autoRenew: boolean;
  gracePeriodDays: number;
  daysUntilExpiry: number;
  lastPaymentDate: string;
  nextPaymentDate: string;
  paymentReminderSent: boolean;
  billingDayOfMonth?: number; // e.g. 15 for "cada 15 del mes"
  hasNutritionPlan?: boolean;
  personalCoach?: string;
}

export interface BodyCompositionRecord {
  id: string;
  userId: string;
  recordedAt: string; // YYYY-MM-DD
  weightKg: number;
  muscleMassKg?: number; // Valor directo en kg reportado por Renpho (ej. 44.00 kg)
  muscleMassPercent: number; // Porcentaje de músculo (ej. 58.6%)
  bodyFatPercent: number; // e.g. 12.0%
  bodyFatKg?: number; // e.g. 8.5 kg
  visceralFatLevel: number; // 1 to 59 scale
  bmi: number; // Calculated kg/m^2
  bmiCategory: 'Bajo Peso' | 'Normal' | 'Sobrepeso' | 'Obesidad I' | 'Obesidad II' | 'Obesidad III';
  notes?: string;
  recordedByRole: 'athlete' | 'staff';
  sourceScale?: 'Renpho' | 'InBody' | 'Manual';
  privatePhotos?: {
    front?: string;
    side?: string;
    back?: string;
  };
}

export type CooperLevel = string;

export type CooperRating = 'Muy Malo' | 'Malo' | 'Regular' | 'Bueno' | 'Excelente' | 'Superior';

export type EvaluationStatus = 'completed' | 'na' | 'np';

export type CooperTestVariant = 'standard' | 'laps' | 'navette' | 'both'; // Test Cooper (12m), Cooper 2 (por vueltas), Course Navette (20m) o Ambos juntos
export type CooperLapLocation = 'outside' | 'inside'; // Circuito afuera o adentro

export interface CooperTestRecord {
  level: string; // e.g., 'Nivel 1 (Adaptación Inicial)' to 'Nivel 20 (Ultra Élite Kinetix)' o 'NA (No Aplica)'
  levelNumber: number; // 1 to 20 (or 0 if NA/NP)
  description: string;
  targetZoneRecommendation?: string;
  distanceMeters?: number; // Opcional de referencia para el staff
  estimatedVo2Max?: number;
  rating?: CooperRating;
  notes?: string;
  status?: EvaluationStatus; // 'completed' | 'na' | 'np'
  statusReason?: string; // Motivo: Adulto mayor, Niños, Lesión, Enfermedad
  variant?: CooperTestVariant; // 'standard' | 'laps' | 'navette' | 'both'
  lapLocation?: CooperLapLocation; // 'outside' (Afuera) o 'inside' (Adentro)
  lapsCount?: number; // Número de vueltas completadas
  metersPerLap?: number; // Metros que mide cada vuelta (ej. 400m afuera o 250m adentro)
  navetteLevelNumber?: number; // Nivel de Course Navette (ej. 2.1, 2.2) si se hizo Navette o Ambos
  navetteDistanceMeters?: number; // Metros recorridos en Course Navette (automático 20m o manual)
  navetteDistanceMode?: 'auto' | 'manual';
  sessionOmitted?: boolean; // True cuando la jornada fue Solo Fuerza 1RM
}

export type BrandTheme = 'blue' | 'red';

export interface StrengthMaxRecord {
  exerciseId: 'squats' | 'deadlift' | 'hip_thrust' | 'horizontal_press' | 'pullups_or_rows';
  exerciseName: string;
  exerciseType?: 'remo' | 'dominadas'; // Selector explícito solicitado por el usuario
  weightKg: number;
  reps: number;
  estimated1RMKg: number;
  weightUnit: 'kg' | 'lbs';
  notes?: string;
  status?: EvaluationStatus; // 'completed' | 'na' | 'np'
  statusReason?: string;
}

export interface EnduranceTimeTestRecord {
  name: string; // e.g., "Evaluación de Resistencia Funcional" o "Remo 2000m"
  result: string; // e.g., "7:14 min" o "NA" / "NP"
  timeSeconds?: number;
  scoreScoreLevel?: 'Básico' | 'Intermedio' | 'Avanzado' | 'Élite' | 'Exento';
  difficultyLevel?: 'Principiante' | 'Intermedio' | 'Avanzado';
  notes?: string;
  status?: EvaluationStatus; // 'completed' | 'na' | 'np'
  statusReason?: string;
  sessionOmitted?: boolean; // True cuando la jornada fue Solo Fuerza 1RM
}

export interface PhysicalEvaluationRecord {
  id: string;
  userId: string;
  evaluationDate: string; // YYYY-MM-DD
  coachId: string;
  coachName: string;
  cooperTest: CooperTestRecord;
  enduranceTest: EnduranceTimeTestRecord;
  strengthRecords: StrengthMaxRecord[];
  generalCoachNotes: string;
}

export interface PushNotificationSimulation {
  id: string;
  title: string;
  body: string;
  timestamp: string;
  type: 'payment_reminder' | 'test_results' | 'membership_suspension' | 'milestone';
  read: boolean;
  targetUserId?: string;
  targetAudience?: 'all' | 'athletes' | 'staff' | 'color_5' | 'color_15' | 'color_20' | 'color_30';
}

export interface PrivacyConsentRecord {
  consent_id: string;
  user_id: string;
  user_email: string;
  privacy_notice_version: string;
  privacy_notice_accepted: boolean;
  sensitive_data_consent: boolean;
  accepted_at: string; // ISO timestamp
  consent_date?: string; // Formato dd/mm/aaaa
  consent_time?: string; // Formato hh:mm
  consent_method: string; // e.g. 'authenticated_user_checkbox'
  medio?: string; // 'Kinetix Progress'
  platform: string; // 'Kinetix Progress'
}
