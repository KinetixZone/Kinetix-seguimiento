import React, { useEffect, useRef, useState } from 'react';
import {
  FileSignature,
  CheckSquare,
  Square,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  X,
  UserCheck,
  Users,
  HeartPulse,
  ArrowRight,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { LiabilityWaiverRecord, UserProfile } from '../../types';
import {
  ADULT_WAIVER_PARAGRAPHS,
  CURRENT_LIABILITY_WAIVER_VERSION,
  MINOR_WAIVER_PARAGRAPHS,
  WAIVER_TITLE,
  formatMexicoCityDateParts,
  isAthleteMinorByBirthDate,
} from '../../data/liabilityWaiverContent';
import { useModalBackHandler } from '../../utils/useModalBackHandler';

interface LiabilityWaiverModalProps {
  targetUser: UserProfile;
  isOpen: boolean;
  isStaffAssisting?: boolean;
  allowDismiss?: boolean;
  onSaveWaiver: (waiver: LiabilityWaiverRecord, isMinor: boolean, tutorName?: string) => void;
  onClose?: () => void;
  onDismissForSession?: () => void;
}

const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'No sé'];

export const LiabilityWaiverModal: React.FC<LiabilityWaiverModalProps> = ({
  targetUser,
  isOpen,
  isStaffAssisting = false,
  allowDismiss = false,
  onSaveWaiver,
  onClose,
  onDismissForSession,
}) => {
  const existing = targetUser.emergencyContact?.waiver;
  const defaultMinor = Boolean(
    targetUser.emergencyContact?.isMinor ||
      existing?.waiverType === 'minor' ||
      isAthleteMinorByBirthDate(targetUser.birthDate)
  );

  const [waiverType, setWaiverType] = useState<'adult' | 'minor'>(defaultMinor ? 'minor' : 'adult');
  const [athleteName, setAthleteName] = useState<string>(targetUser.name);
  const [tutorName, setTutorName] = useState<string>(
    existing?.tutorName || targetUser.emergencyContact?.tutorName || ''
  );
  const [bloodType, setBloodType] = useState<string>(existing?.bloodType || '');
  const [allergies, setAllergies] = useState<string>(existing?.allergies || 'Ninguna');
  const [medicalConditions, setMedicalConditions] = useState<string>(existing?.medicalConditions || 'Ninguno');
  const [emergencyContactName, setEmergencyContactName] = useState<string>(
    existing?.emergencyContactName || targetUser.emergencyContact?.name || ''
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState<string>(
    existing?.emergencyContactPhone || targetUser.emergencyContact?.phone || ''
  );
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(false);
  const [showFullText, setShowFullText] = useState<boolean>(false);
  const [hasSignedStroke, setHasSignedStroke] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);

  const closeHandler = allowDismiss ? (onClose || onDismissForSession) : (isStaffAssisting ? onClose : undefined);
  useModalBackHandler(Boolean(isOpen && closeHandler), () => {
    if (closeHandler) closeHandler();
  });

  useEffect(() => {
    if (!isOpen) return;
    const w = targetUser.emergencyContact?.waiver;
    const isMinor = Boolean(
      targetUser.emergencyContact?.isMinor ||
        w?.waiverType === 'minor' ||
        isAthleteMinorByBirthDate(targetUser.birthDate)
    );
    setWaiverType(isMinor ? 'minor' : 'adult');
    setAthleteName(w?.athleteName || targetUser.name);
    setTutorName(w?.tutorName || targetUser.emergencyContact?.tutorName || '');
    setBloodType(w?.bloodType || '');
    setAllergies(w?.allergies || 'Ninguna');
    setMedicalConditions(w?.medicalConditions || 'Ninguno');
    setEmergencyContactName(w?.emergencyContactName || targetUser.emergencyContact?.name || '');
    setEmergencyContactPhone(w?.emergencyContactPhone || targetUser.emergencyContact?.phone || '');
    setAcceptedTerms(false);
    setHasSignedStroke(false);
    setFormError(null);
    setShowFullText(false);
  }, [isOpen, targetUser]);

  const initSignatureCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  useEffect(() => {
    if (isOpen) {
      const id = requestAnimationFrame(initSignatureCanvas);
      return () => cancelAnimationFrame(id);
    }
  }, [isOpen, waiverType]);

  if (!isOpen) return null;

  const dateParts = formatMexicoCityDateParts();
  const paragraphs = waiverType === 'minor' ? MINOR_WAIVER_PARAGRAPHS : ADULT_WAIVER_PARAGRAPHS;

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPointerPos(e);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
    setHasSignedStroke(true);
    setFormError(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getPointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleClearSignature = () => {
    initSignatureCanvas();
    setHasSignedStroke(false);
  };

  const handleSubmit = () => {
    const cleanAthlete = athleteName.trim() || targetUser.name;
    const cleanTutor = tutorName.trim();
    const cleanEmergencyName = emergencyContactName.trim();
    const cleanEmergencyPhone = emergencyContactPhone.trim();

    if (waiverType === 'minor' && !cleanTutor) {
      setFormError('Escribe el nombre completo del Padre, Madre o Tutor(a).');
      return;
    }
    if (!bloodType.trim()) {
      setFormError('Selecciona tu tipo de sangre (o "No sé").');
      return;
    }
    if (!cleanEmergencyName || !cleanEmergencyPhone) {
      setFormError('Indica un contacto y teléfono para avisar en caso de emergencia.');
      return;
    }
    if (!hasSignedStroke) {
      setFormError('Dibuja tu firma en el recuadro blanco antes de guardar.');
      return;
    }
    if (!acceptedTerms) {
      setFormError('Marca la casilla de conformidad para completar tu Carta Responsiva.');
      return;
    }

    const canvas = canvasRef.current;
    const signatureDataUrl = canvas ? canvas.toDataURL('image/png') : '';
    const now = new Date();

    const record: LiabilityWaiverRecord = {
      waiverId: `waiver-${targetUser.id}-${Date.now()}`,
      waiverType,
      waiverVersion: CURRENT_LIABILITY_WAIVER_VERSION,
      signedByName: waiverType === 'minor' ? cleanTutor : cleanAthlete,
      athleteName: cleanAthlete,
      tutorName: waiverType === 'minor' ? cleanTutor : undefined,
      bloodType: bloodType.trim(),
      allergies: allergies.trim() || 'Ninguna',
      medicalConditions: medicalConditions.trim() || 'Ninguno',
      emergencyContactName: cleanEmergencyName,
      emergencyContactPhone: cleanEmergencyPhone,
      signatureDataUrl,
      signedAt: now.toISOString(),
      signedDateDisplay: dateParts.fullDisplay,
      signedMethod: 'digital_signature',
    };

    onSaveWaiver(record, waiverType === 'minor', waiverType === 'minor' ? cleanTutor : undefined);
  };

  const handleMarkPhysicalPaper = () => {
    const cleanAthlete = athleteName.trim() || targetUser.name;
    const cleanTutor = tutorName.trim();
    const now = new Date();

    const record: LiabilityWaiverRecord = {
      waiverId: `waiver-phys-${targetUser.id}-${Date.now()}`,
      waiverType,
      waiverVersion: CURRENT_LIABILITY_WAIVER_VERSION,
      signedByName: waiverType === 'minor' ? (cleanTutor || 'Padre / Tutor (Archivo Físico)') : cleanAthlete,
      athleteName: cleanAthlete,
      tutorName: waiverType === 'minor' ? (cleanTutor || undefined) : undefined,
      bloodType: bloodType.trim() || 'Ver archivo físico',
      allergies: allergies.trim() || 'Ninguna',
      medicalConditions: medicalConditions.trim() || 'Ninguno',
      emergencyContactName: emergencyContactName.trim() || targetUser.emergencyContact?.name || 'Ver archivo físico',
      emergencyContactPhone: emergencyContactPhone.trim() || targetUser.emergencyContact?.phone || 'Ver archivo físico',
      signatureDataUrl: '',
      signedAt: now.toISOString(),
      signedDateDisplay: dateParts.fullDisplay,
      signedMethod: 'physical_paper',
      physicalNote: 'Carta Responsiva firmada en hoja física (Archivo Kinetix Functional Zone).',
    };

    onSaveWaiver(record, waiverType === 'minor', waiverType === 'minor' ? (cleanTutor || undefined) : undefined);
  };

  const handleUpdateMedicalOnly = () => {
    if (!existing?.signedAt) return;
    const cleanAthlete = athleteName.trim() || targetUser.name;
    const cleanTutor = tutorName.trim();
    const isPhys = existing.signedMethod === 'physical_paper';

    const record: LiabilityWaiverRecord = {
      ...existing,
      waiverType,
      athleteName: cleanAthlete,
      tutorName: waiverType === 'minor' ? (cleanTutor || undefined) : undefined,
      signedByName: isPhys
        ? waiverType === 'minor'
          ? cleanTutor || existing.signedByName || 'Padre / Tutor (Archivo Físico)'
          : cleanAthlete
        : existing.signedByName,
      bloodType: bloodType.trim() || (isPhys ? 'Ver archivo físico' : existing.bloodType),
      allergies: allergies.trim() || 'Ninguna',
      medicalConditions: medicalConditions.trim() || 'Ninguno',
      emergencyContactName:
        emergencyContactName.trim() ||
        targetUser.emergencyContact?.name ||
        (isPhys ? 'Ver archivo físico' : existing.emergencyContactName),
      emergencyContactPhone:
        emergencyContactPhone.trim() ||
        targetUser.emergencyContact?.phone ||
        (isPhys ? 'Ver archivo físico' : existing.emergencyContactPhone),
    };

    onSaveWaiver(record, waiverType === 'minor', waiverType === 'minor' ? (cleanTutor || undefined) : undefined);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] animate-scale-up">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-blue-950/70 via-neutral-900 to-red-950/50 border-b border-neutral-800 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600/20 text-red-400 border border-red-500/30 flex items-center justify-center shrink-0">
              <FileSignature className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  1 sola vez · Registro Oficial
                </span>
                {isStaffAssisting && (
                  <span className="text-[10px] font-mono font-bold text-blue-300 bg-blue-500/15 px-2 py-0.5 rounded-full border border-blue-500/30">
                    Captura en Gimnasio
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white font-brand mt-1">
                Carta Responsiva &amp; Ficha Médica
              </h2>
              <p className="text-[11px] text-neutral-400">
                Ciudad de México a <strong className="text-neutral-200">{dateParts.fullDisplay}</strong>
              </p>
            </div>
          </div>

          {(isStaffAssisting || allowDismiss) && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
              title="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs text-neutral-300">
          {/* Selector Adulto vs Menor */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-neutral-950 border border-neutral-800">
            <button
              type="button"
              onClick={() => setWaiverType('adult')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                waiverType === 'adult'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Mayor de Edad</span>
            </button>
            <button
              type="button"
              onClick={() => setWaiverType('minor')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                waiverType === 'minor'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Menor de Edad (Tutor)</span>
            </button>
          </div>

          {/* Nombres prellenados */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-neutral-950/70 p-3.5 rounded-2xl border border-neutral-800">
            {waiverType === 'minor' && (
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-amber-300 block mb-1">
                  Nombre completo del Padre, Madre o Tutor(a) que autoriza *
                </label>
                <input
                  type="text"
                  value={tutorName}
                  onChange={(e) => { setTutorName(e.target.value); setFormError(null); }}
                  placeholder="Ej. María Elena López Pérez"
                  className="w-full bg-neutral-900 border border-neutral-700 focus:border-red-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            )}
            <div className={waiverType === 'minor' ? 'sm:col-span-2' : 'sm:col-span-2'}>
              <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                {waiverType === 'minor' ? 'Nombre completo del Alumno(a) menor de edad' : 'Nombre completo del Alumno(a)'}
              </label>
              <input
                type="text"
                value={athleteName}
                onChange={(e) => setAthleteName(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white outline-none font-semibold"
              />
            </div>
          </div>

          {/* Ficha Médica y Contacto de Emergencia (Página 2 del PDF) */}
          <div className="p-3.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-3">
            <div className="flex items-center gap-2 border-b border-neutral-800 pb-2">
              <HeartPulse className="w-4 h-4 text-red-400" />
              <span className="text-xs font-bold text-white uppercase tracking-wide">
                Ficha Médica y Contacto de Emergencia
              </span>
            </div>

            {/* Tipo de Sangre */}
            <div>
              <label className="text-[11px] font-semibold text-neutral-300 block mb-1.5">
                Tipo de sangre *
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {BLOOD_TYPES.map((bt) => (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => { setBloodType(bt); setFormError(null); }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                      bloodType === bt
                        ? 'bg-red-600 border-red-500 text-white'
                        : 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:border-neutral-500'
                    }`}
                  >
                    {bt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={bloodType}
                onChange={(e) => { setBloodType(e.target.value); setFormError(null); }}
                placeholder="O escribe tu tipo de sangre"
                className="w-full bg-neutral-900 border border-neutral-700 focus:border-blue-500 rounded-xl px-3 py-1.5 text-xs text-white outline-none"
              />
            </div>

            {/* Alergias */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-neutral-300">Alérgico a:</label>
                <button
                  type="button"
                  onClick={() => setAllergies('Ninguna')}
                  className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold"
                >
                  Marcar "Ninguna"
                </button>
              </div>
              <input
                type="text"
                value={allergies}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="Medicamentos, alimentos, etc. (o Ninguna)"
                className="w-full bg-neutral-900 border border-neutral-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            {/* Padecimientos / Lesiones */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-semibold text-neutral-300">
                  Padecimientos, lesiones o enfermedades:
                </label>
                <button
                  type="button"
                  onClick={() => setMedicalConditions('Ninguno')}
                  className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold"
                >
                  Marcar "Ninguno"
                </button>
              </div>
              <input
                type="text"
                value={medicalConditions}
                onChange={(e) => setMedicalConditions(e.target.value)}
                placeholder="Rodilla, espalda, asma, hipertensión, etc. (o Ninguno)"
                className="w-full bg-neutral-900 border border-neutral-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            {/* Contacto de emergencia */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                  En caso de accidente notificar a *
                </label>
                <input
                  type="text"
                  value={emergencyContactName}
                  onChange={(e) => { setEmergencyContactName(e.target.value); setFormError(null); }}
                  placeholder="Nombre completo del contacto"
                  className="w-full bg-neutral-900 border border-neutral-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-neutral-300 block mb-1">
                  Teléfono de contacto *
                </label>
                <input
                  type="tel"
                  value={emergencyContactPhone}
                  onChange={(e) => { setEmergencyContactPhone(e.target.value); setFormError(null); }}
                  placeholder="55 0000 0000"
                  className="w-full bg-neutral-900 border border-neutral-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* Documento Legal Verbatim (Acordeón limpio + lectura rápida) */}
          <div className="rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowFullText(!showFullText)}
              className="w-full p-3.5 flex items-center justify-between text-left hover:bg-neutral-900/60 transition-colors"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                <div>
                  <span className="text-xs font-bold text-white block">
                    Leer texto completo de la Carta Responsiva ({waiverType === 'minor' ? 'Menores / Tutor' : 'Adultos'})
                  </span>
                  <span className="text-[10px] text-neutral-400 block">
                    Responsable: Kinetix Functional Zone · Entrenadores (incl. Jorge Antonio González Hernández)
                  </span>
                </div>
              </div>
              {showFullText ? (
                <ChevronUp className="w-4 h-4 text-neutral-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
              )}
            </button>

            <div className={`px-3.5 pb-3.5 space-y-2 text-[11px] leading-relaxed text-neutral-300 border-t border-neutral-800/80 pt-3 ${showFullText ? 'block' : 'max-h-40 overflow-y-auto'}`}>
              <p className="font-bold text-white text-center uppercase text-[11px] tracking-wide">
                {WAIVER_TITLE}
              </p>
              <p className="text-right text-neutral-400">
                Ciudad de México a {dateParts.day} de {dateParts.month} de 20{dateParts.yearTwoDigits}
              </p>
              <p>
                {waiverType === 'minor' ? (
                  <>
                    Por medio del presente, el (la) que suscribe C.{' '}
                    <strong className="text-white underline">{tutorName || '____________________________'}</strong>, Tutor(a) de{' '}
                    <strong className="text-white underline">{athleteName || targetUser.name}</strong> por este conducto me permito manifestar lo siguiente:
                  </>
                ) : (
                  <>
                    Por medio del presente, yo{' '}
                    <strong className="text-white underline">{athleteName || targetUser.name}</strong> me permito manifestar lo siguiente:
                  </>
                )}
              </p>
              {paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>

          {/* Firma Digital con el Dedo / Mouse */}
          <div className="p-3.5 rounded-2xl bg-neutral-950/90 border border-neutral-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">
                {waiverType === 'minor' ? 'Firma autógrafa del Padre / Tutor(a) *' : 'Tu Firma Digital (con dedo o mouse) *'}
              </span>
              <button
                type="button"
                onClick={handleClearSignature}
                className="text-[11px] text-neutral-400 hover:text-white flex items-center gap-1 px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-800 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Limpiar firma</span>
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border-2 border-dashed border-neutral-700 bg-white relative">
              <canvas
                ref={canvasRef}
                width={560}
                height={150}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full h-32 touch-none cursor-crosshair block"
              />
              {!hasSignedStroke && (
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-neutral-400 font-medium">
                  Firma aquí adentro
                </span>
              )}
            </div>
            <p className="text-[10px] text-neutral-500 text-center">
              Nombre y firma: <strong className="text-neutral-300">{waiverType === 'minor' ? (tutorName || 'Tutor(a)') : (athleteName || targetUser.name)}</strong>
            </p>
          </div>

          {/* Checkbox legal */}
          <button
            type="button"
            onClick={() => { setAcceptedTerms(!acceptedTerms); setFormError(null); }}
            className={`w-full text-left flex items-start gap-3 p-3.5 rounded-2xl border transition-all ${
              acceptedTerms
                ? 'bg-emerald-950/30 border-emerald-500/50 text-white'
                : 'bg-neutral-950 border-neutral-800 hover:border-neutral-700 text-neutral-300'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {acceptedTerms ? (
                <CheckSquare className="w-5 h-5 text-emerald-400" />
              ) : (
                <Square className="w-5 h-5 text-neutral-500" />
              )}
            </div>
            <span className="text-xs leading-snug">
              He leído la <strong>Carta Responsiva para Entrenamientos Personalizados</strong>, confirmo que mis datos médicos son verídicos y firmo de conformidad.
            </span>
          </button>

          {formError && (
            <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-700/60 text-red-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className="p-4 bg-neutral-950 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-2.5 shrink-0"
          style={{ paddingBottom: 'max(0.9rem, env(safe-area-inset-bottom))' }}
        >
          {isStaffAssisting ? (
            <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
              {existing?.signedAt && (
                <button
                  type="button"
                  onClick={handleUpdateMedicalOnly}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-lg transition-all"
                  title="Actualizar tipo de sangre, alergias, padecimientos o contacto sin borrar la firma actual"
                >
                  <ShieldCheck className="w-4 h-4 text-white shrink-0" />
                  <span>✓ Guardar Ficha Médica (Conservar Firma)</span>
                </button>
              )}
              {(!existing?.signedAt || existing.signedMethod !== 'physical_paper') && (
                <button
                  type="button"
                  onClick={handleMarkPhysicalPaper}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-600/50 text-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all"
                  title="Guardar indicando que ya entregó su hoja física firmada en el gimnasio"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>✓ Ya firmó en Físico</span>
                </button>
              )}
            </div>
          ) : allowDismiss && onDismissForSession ? (
            <button
              type="button"
              onClick={onDismissForSession}
              className="text-[11px] text-neutral-400 hover:text-neutral-200 underline order-2 sm:order-1"
            >
              Cerrar por ahora
            </button>
          ) : (
            <div className="flex items-center gap-1.5 text-[10px] text-amber-300/90 order-2 sm:order-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Requisito obligatorio (si ya firmaste hoja física, avisa en recepción)</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            className="w-full sm:w-auto order-1 sm:order-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all"
          >
            <span>{isStaffAssisting && existing?.signedAt ? 'Re-firmar Carta' : 'Firmar y Guardar Carta'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
