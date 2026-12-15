import React from 'react';
import { X, Printer, FileSignature, Edit3, ShieldCheck } from 'lucide-react';
import { UserProfile } from '../../types';
import {
  ADULT_WAIVER_PARAGRAPHS,
  MINOR_WAIVER_PARAGRAPHS,
  WAIVER_TITLE,
  formatMexicoCityDateParts,
} from '../../data/liabilityWaiverContent';
import { useModalBackHandler } from '../../utils/useModalBackHandler';

interface LiabilityWaiverViewerModalProps {
  targetUser: UserProfile;
  isOpen: boolean;
  onClose: () => void;
  onRequestReSign?: () => void;
}

export const LiabilityWaiverViewerModal: React.FC<LiabilityWaiverViewerModalProps> = ({
  targetUser,
  isOpen,
  onClose,
  onRequestReSign,
}) => {
  useModalBackHandler(isOpen, onClose);

  if (!isOpen) return null;

  const waiver = targetUser.emergencyContact?.waiver;
  if (!waiver) return null;

  const isMinor = waiver.waiverType === 'minor';
  const paragraphs = isMinor ? MINOR_WAIVER_PARAGRAPHS : ADULT_WAIVER_PARAGRAPHS;
  const dateParts = formatMexicoCityDateParts(waiver.signedAt);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 print:p-0 print:bg-white print:static">
      <div className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden print:max-h-none print:border-0 print:shadow-none print:rounded-none print:bg-white">
        {/* Toolbar (Oculta al imprimir) */}
        <div className="p-4 border-b border-neutral-800 flex items-center justify-between gap-2 bg-neutral-950/90 shrink-0 print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <FileSignature className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white font-brand truncate">
                Carta Responsiva · {waiver.athleteName}
              </h3>
              <p className="text-[10px] text-emerald-400 font-mono truncate">
                Firmada ({isMinor ? 'Menor / Tutor' : 'Adulto'}) · {waiver.signedDateDisplay}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onRequestReSign && (
              <button
                type="button"
                onClick={onRequestReSign}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                title="Actualizar datos médicos o volver a firmar"
              >
                <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden sm:inline">Actualizar</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-md transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Documento Oficial en Hoja Blanca (Fiel al PDF físico) */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-neutral-950/60 print:p-0 print:bg-white print:overflow-visible">
          <div className="bg-white text-neutral-900 rounded-2xl p-5 sm:p-8 shadow-xl space-y-4 text-[12px] sm:text-[13px] leading-relaxed font-sans print:shadow-none print:rounded-none print:p-4">
            <h4 className="text-center font-bold text-sm sm:text-base tracking-wide uppercase text-black">
              {WAIVER_TITLE}
            </h4>

            <p className="text-right text-neutral-800 pt-1">
              Ciudad de México a <span className="underline font-semibold">{dateParts.day}</span> de{' '}
              <span className="underline font-semibold">{dateParts.month}</span> de 20
              <span className="underline font-semibold">{dateParts.yearTwoDigits}</span>
            </p>

            <p className="text-neutral-900">
              {isMinor ? (
                <>
                  Por medio del presente, el (la) que suscribe C.{' '}
                  <strong className="underline">{waiver.tutorName || waiver.signedByName}</strong>, Tutor(a) de{' '}
                  <strong className="underline">{waiver.athleteName}</strong> por este conducto me permito manifestar lo siguiente:
                </>
              ) : (
                <>
                  Por medio del presente, yo <strong className="underline">{waiver.athleteName}</strong> me permito manifestar lo siguiente:
                </>
              )}
            </p>

            <div className="space-y-2.5 text-neutral-900 text-justify">
              {paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            {/* Firma Digital o Constancia de Archivo Físico */}
            <div className="pt-6 pb-2 flex flex-col items-center">
              {waiver.signedMethod === 'physical_paper' ? (
                <div className="px-4 py-2 mb-2 rounded-xl border border-emerald-700 bg-emerald-50 text-emerald-900 text-xs font-bold text-center">
                  ✓ CARTA RESPONSIVA FIRMADA EN FÍSICO (ARCHIVO KINETIX FUNCTIONAL ZONE)
                </div>
              ) : waiver.signatureDataUrl ? (
                <img
                  src={waiver.signatureDataUrl}
                  alt="Firma digital"
                  className="h-20 object-contain mb-1"
                />
              ) : (
                <div className="h-14" />
              )}
              <div className="w-72 border-t border-black pt-1 text-center text-xs">
                <strong className="block text-black">{waiver.signedByName}</strong>
                <span className="text-[11px] text-neutral-700">
                  Nombre y firma{isMinor ? ' (Padre / Tutor)' : ''}
                </span>
              </div>
            </div>

            {/* Cuadro Médico Oficial (Página 2 del PDF) */}
            <div className="border-2 border-black p-3.5 sm:p-4 space-y-1.5 text-xs text-black mt-4">
              <div>
                <strong>Tipo de sangre:</strong>{' '}
                <span className="font-mono">{waiver.bloodType || 'No especificado'}</span>
              </div>
              <div>
                <strong>Alérgico a:</strong> {waiver.allergies || 'Ninguna'}
              </div>
              <div>
                <strong>Padecimientos, lesiones o enfermedades:</strong>{' '}
                {waiver.medicalConditions || 'Ninguno'}
              </div>
              <div>
                <strong>En caso de accidente notificar a:</strong> {waiver.emergencyContactName}
              </div>
              <div>
                <strong>Teléfono de contacto:</strong>{' '}
                <span className="font-mono">{waiver.emergencyContactPhone}</span>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-[10px] text-neutral-500 font-mono">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                {waiver.waiverVersion} · ID: {waiver.waiverId}
              </span>
              <span>Registro: {new Date(waiver.signedAt).toLocaleString('es-MX')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
