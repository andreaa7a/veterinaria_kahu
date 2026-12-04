import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  BellRing,
  CalendarPlus,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Lightbulb,
  Mail,
  MessageSquarePlus,
  Printer,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { motion } from 'motion/react';
import { getDailyTipForPet } from '../data/dailyTips';
import type {
  CareRequest,
  EmailAlertLog,
  Pet,
  PetAlert,
  RequestType,
} from '../types';
import {
  addMonthsISO,
  buildAlertEmailContent,
  buildMailtoUrl,
  calculatePetAge,
  classifyDays,
  computePetAlerts,
  diffDaysFromReference,
  formatDateCO,
  formatLongDateCO,
  getLatestWeight,
  getRequestTypeLabel,
  getSpeciesEmoji,
  getTodayISO,
  getUpcomingEmailAlerts,
} from '../utils/datesAndAlerts';
import { CareCountdownCalendar } from './CareCountdownCalendar';
import { ClinicSocialLinks } from './ClinicSocialLinks';
import { PetAvatar } from './PetAvatar';
import { PetCatalogModal } from './PetCatalogModal';
import { PetPhotoModal } from './PetPhotoModal';
import { StatusIndicator } from './StatusIndicator';
import { VirtualCarnet } from './VirtualCarnet';

interface OwnerPortalProps {
  documento: string;
  onDocumentoChange: (newDoc: string) => void;
  pets: Pet[];
  requests: CareRequest[];
  emailLogs: EmailAlertLog[];
  onCreateRequest: (payload: {
    pet: Pet;
    tipo: RequestType;
    texto: string;
  }) => void;
  onUpdateOwnerEmail: (
    documento: string,
    correo: string,
    alertasCorreoActivo: boolean
  ) => void;
  onLogEmailAlert: (
    entry: Omit<EmailAlertLog, 'id' | 'fechaEnvio' | 'horaEnvio'>
  ) => void;
  onUpdatePetPhoto: (petId: string, fotoUrl?: string) => void;
}

export function OwnerPortal({
  documento,
  onDocumentoChange,
  pets,
  requests,
  emailLogs,
  onCreateRequest,
  onUpdateOwnerEmail,
  onLogEmailAlert,
  onUpdatePetPhoto,
}: OwnerPortalProps) {
  const [docInput, setDocInput] = useState(documento);

  const ownerPets = useMemo(
    () => pets.filter((p) => p.dueno.documento.trim() === documento.trim()),
    [pets, documento]
  );

  const [selectedPetId, setSelectedPetId] = useState<string>(
    ownerPets[0]?.id || ''
  );

  const activePet = useMemo(
    () => ownerPets.find((p) => p.id === selectedPetId) || ownerPets[0],
    [ownerPets, selectedPetId]
  );

  // Estados de formularios permitidos (no modifican el historial médico)
  const [citaTipo, setCitaTipo] = useState<'cita_bano' | 'cita_corte' | 'cita_vacuna'>('cita_bano');
  const [citaNota, setCitaNota] = useState('');
  const [notaHogar, setNotaHogar] = useState('');
  const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);
  const [achievedConcentrado, setAchievedConcentrado] = useState(false);
  const [showCarnet, setShowCarnet] = useState(true);
  const [tipOffset, setTipOffset] = useState(0);
  const [emailInput, setEmailInput] = useState(activePet?.dueno.correo || '');
  const [emailAlertsActive, setEmailAlertsActive] = useState(
    activePet?.dueno.alertasCorreoActivo ?? true
  );
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const citaFormRef = useRef<HTMLFormElement | null>(null);
  const citaSelectRef = useRef<HTMLSelectElement | null>(null);

  useEffect(() => {
    setDocInput(documento);
  }, [documento]);

  useEffect(() => {
    setEmailInput(activePet?.dueno.correo || '');
    setEmailAlertsActive(activePet?.dueno.alertasCorreoActivo ?? true);
  }, [activePet?.id, activePet?.dueno.correo, activePet?.dueno.alertasCorreoActivo]);

  const ownerRequests = useMemo(() => {
    return requests
      .filter((r) => r.duenoDocumento.trim() === documento.trim())
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [requests, documento]);

  const showConfirmation = (msg: string) => {
    setConfirmationMsg(msg);
    window.setTimeout(() => {
      setConfirmationMsg((prev) => (prev === msg ? null : prev));
    }, 5000);
  };

  const handleDocSearch = (e: FormEvent) => {
    e.preventDefault();
    onDocumentoChange(docInput.trim());
  };

  const selectQuickDoc = (doc: string) => {
    setDocInput(doc);
    onDocumentoChange(doc);
  };

  // Documentos disponibles para accesos rápidos dentro del dashboard
  const uniqueOwners = useMemo(() => {
    const map = new Map<string, { documento: string; petNombre: string; especie: Pet['especie'] }>();
    for (const p of pets) {
      if (!map.has(p.dueno.documento)) {
        map.set(p.dueno.documento, {
          documento: p.dueno.documento,
          petNombre: p.nombre,
          especie: p.especie,
        });
      }
    }
    return Array.from(map.values());
  }, [pets]);

  const triggerConcentradoAchieved = () => {
    setAchievedConcentrado(true);
    window.setTimeout(() => setAchievedConcentrado(false), 5500);
  };

  const handleOrderConcentrado = () => {
    if (!activePet) return;
    onCreateRequest({
      pet: activePet,
      tipo: 'pedido_concentrado',
      texto: `Solicito concentrado ${activePet.concentrado.marca} (${activePet.concentrado.pesoBultoKg} kg) a domicilio para ${activePet.nombre}.`,
    });
    triggerConcentradoAchieved();
    showConfirmation(
      `🎉 ¡Logrado! ${activePet.dueno.nombre.split(' ')[0]}, ya enviamos tu pedido de concentrado a domicilio para ${activePet.nombre}.`
    );
  };

  const handleOrderCatalogProduct = (productName: string, price: number) => {
    if (!activePet) return;
    onCreateRequest({
      pet: activePet,
      tipo: 'pedido_concentrado',
      texto: `Pedido Pet Shop KAHU: ${productName} ($${price.toLocaleString('es-CO')} COP) a domicilio para ${activePet.nombre}.`,
    });
    triggerConcentradoAchieved();
    showConfirmation(
      `🎉 ¡Pedido recibido! ${activePet.dueno.nombre.split(' ')[0]}, ya solicitamos "${productName}" para ${activePet.nombre}. Te contactaremos en la Av. Paralela #65-149.`
    );
  };

  const handleConfirmPurchase = () => {
    if (!activePet) return;
    onCreateRequest({
      pet: activePet,
      tipo: 'confirmar_compra',
      texto: `Confirmo que ya compré el bulto de concentrado ${activePet.concentrado.marca} (${activePet.concentrado.pesoBultoKg} kg) para ${activePet.nombre}.`,
    });
    triggerConcentradoAchieved();
    showConfirmation(
      `🎉 ¡Logrado! Gracias por confirmar la compra del concentrado de ${activePet.nombre}. La clínica actualizará su fecha pronto.`
    );
  };

  const handleSubmitCita = (e: FormEvent) => {
    e.preventDefault();
    if (!activePet) return;
    const servicioTexto =
      citaTipo === 'cita_bano'
        ? 'baño'
        : citaTipo === 'cita_corte'
        ? 'corte y baño'
        : 'vacunación';

    const texto = citaNota.trim()
      ? `Quisiera agendar cita de ${servicioTexto} para ${activePet.nombre}. ${citaNota.trim()}`
      : `Quisiera agendar cita de ${servicioTexto} para ${activePet.nombre}.`;

    onCreateRequest({
      pet: activePet,
      tipo: citaTipo,
      texto,
    });
    setCitaNota('');
    showConfirmation(
      `¡Recibido! 📅 Tu solicitud de cita de ${servicioTexto} para ${activePet.nombre} quedó registrada.`
    );
  };

  const handleSubmitNote = (e: FormEvent) => {
    e.preventDefault();
    if (!activePet) return;
    if (!notaHogar.trim()) {
      showConfirmation('Por favor escribe una nota o comentario antes de enviar.');
      return;
    }
    onCreateRequest({
      pet: activePet,
      tipo: 'nota_hogar',
      texto: notaHogar.trim(),
    });
    setNotaHogar('');
    showConfirmation(
      `¡Nota enviada con éxito! 💬 El equipo de KAHU ya puede leer tu observación sobre ${activePet.nombre}.`
    );
  };

  const alerts = activePet ? computePetAlerts(activePet) : [];
  const nextVaccineAlert = alerts.find((a) => a.categoria === 'vacuna') || null;
  const dewormingAlert = alerts.find((a) => a.categoria === 'desparasitacion') || null;
  const concentradoAlert = alerts.find((a) => a.categoria === 'concentrado') || null;
  const latestWeight = activePet ? getLatestWeight(activePet) : null;
  const dailyTip = activePet
    ? getDailyTipForPet(activePet.especie, tipOffset)
    : null;
  const upcomingEmailAlerts = activePet
    ? getUpcomingEmailAlerts(activePet, 3)
    : [];
  const petEmailLogs = useMemo(() => {
    if (!activePet) return [];
    return emailLogs.filter(
      (log) =>
        log.petId === activePet.id &&
        log.duenoDocumento.trim() === documento.trim()
    );
  }, [emailLogs, activePet, documento]);

  const handlePrintCarnet = () => {
    setShowCarnet(true);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  const handleSaveEmailConfig = (e: FormEvent) => {
    e.preventDefault();
    if (!activePet) return;
    const trimmed = emailInput.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      showConfirmation('Por favor escribe un correo electrónico válido (ej. nombre@correo.com).');
      return;
    }
    onUpdateOwnerEmail(activePet.dueno.documento, trimmed, emailAlertsActive);
    showConfirmation(
      emailAlertsActive
        ? `📧 Correo guardado (${trimmed}). Te avisaremos cuando falten 3 días o menos para cualquier fecha importante de ${activePet.nombre}.`
        : `📧 Correo guardado (${trimmed}). Las alertas automáticas quedaron pausadas.`
    );
  };

  const handleToggleEmailAlerts = (nextChecked: boolean) => {
    setEmailAlertsActive(nextChecked);
    if (!activePet) return;
    const targetEmail = (emailInput || activePet.dueno.correo || '').trim();
    if (targetEmail) {
      onUpdateOwnerEmail(activePet.dueno.documento, targetEmail, nextChecked);
      showConfirmation(
        nextChecked
          ? `🔔 Alertas por correo activadas para ${targetEmail} (aviso desde 3 días antes).`
          : '🔕 Alertas automáticas por correo pausadas.'
      );
    }
  };

  const handleSendAlertEmailNow = (alert: PetAlert) => {
    if (!activePet) return;
    const targetEmail = (emailInput || activePet.dueno.correo || '').trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      showConfirmation('Primero guarda un correo electrónico válido para enviar el aviso.');
      return;
    }
    const { subject, body } = buildAlertEmailContent(activePet, alert);
    onLogEmailAlert({
      petId: activePet.id,
      petNombre: activePet.nombre,
      duenoDocumento: activePet.dueno.documento,
      correoDestino: targetEmail,
      alertaId: alert.id,
      cuidado: alert.cuidado,
      fechaObjetivo: alert.fechaObjetivo,
      diasRestantes: alert.diasRestantes,
      asunto: subject,
      cuerpo: body,
      modo: 'manual',
    });
    showConfirmation(
      `📧 ¡Aviso enviado! Se registró la alerta de "${alert.cuidado}" para ${targetEmail}.`
    );
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Barra de consulta directa dentro del dashboard de Papá/Dueño */}
      <section className="no-print rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#156996] dark:text-[#75C9F5]">
              🐾 Dashboard de papá o mamá
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-[#14181D] dark:text-zinc-50">
              Consulta la ficha de vida de tu peludo
            </h1>
          </div>

          <form onSubmit={handleDocSearch} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="w-4 h-4 text-[#637B8A] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                inputMode="numeric"
                value={docInput}
                onChange={(e) => setDocInput(e.target.value)}
                placeholder="Número de documento..."
                aria-label="Número de documento"
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Ver a mi peludo
            </button>
          </form>
        </div>

        {uniqueOwners.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6F4FC] dark:border-[#1E3B4D] text-xs">
            <span className="text-[#5A707E] dark:text-zinc-400">
              Documentos de ejemplo:
            </span>
            {uniqueOwners.map((item) => (
              <button
                key={item.documento}
                type="button"
                onClick={() => selectQuickDoc(item.documento)}
                className={`min-h-[34px] px-3 py-1 rounded-lg border font-medium transition-colors whitespace-nowrap ${
                  documento === item.documento
                    ? 'bg-[#E1F3FD] dark:bg-[#163142] border-[#62B7E4] dark:border-[#75C9F5] text-[#14181D] dark:text-zinc-100'
                    : 'border-[#C8E6F7] dark:border-[#234154] text-[#2A3741] dark:text-zinc-300 hover:bg-[#E1F3FD] dark:hover:bg-[#163142]'
                }`}
              >
                {getSpeciesEmoji(item.especie)} {item.petNombre} ({item.documento})
              </button>
            ))}
          </div>
        )}
      </section>

      {/* VERSIÓN VACÍA (vista Papá/Dueño) — SIN botón de registro */}
      {!activePet ? (
        <section className="no-print rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-10 sm:p-14 text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#E1F3FD] dark:bg-[#163142] border border-[#B8DFF5] dark:border-[#295E7C] flex items-center justify-center text-3xl">
            🐾
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50 text-balance">
            No encontramos mascotas con ese documento
          </h2>
          <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300 max-w-md mx-auto">
            Pregunta en la KAHU Centro Veterinario para que registren a tu peludo
          </p>
        </section>
      ) : (
        <>
          {/* Saludo y selector si el dueño tiene varias mascotas */}
          <section className="no-print space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#156996] dark:text-[#75C9F5]">
                  👋 ¡Hola, {activePet.dueno.nombre}!
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50 text-balance">
                  {ownerPets.length > 1 ? (
                    'Tus peludos en KAHU'
                  ) : (
                    <>
                      La historia de vida de{' '}
                      <span className="text-[#C95D6D] dark:text-[#E8919E]">
                        {activePet.nombre}
                      </span>
                    </>
                  )}
                </h2>
              </div>

              <div className="inline-flex items-center gap-2 text-xs text-[#4B5E6B] dark:text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-[#1D82B8] dark:text-[#75C9F5] shrink-0" aria-hidden="true" />
                <span>Ficha médica de solo lectura cuidada por la clínica</span>
              </div>
            </div>

            {ownerPets.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {ownerPets.map((pet) => (
                  <button
                    key={pet.id}
                    type="button"
                    onClick={() => setSelectedPetId(pet.id)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold transition-colors whitespace-nowrap ${
                      pet.id === activePet.id
                        ? 'bg-[#1D82B8] border-[#1D82B8] text-white'
                        : 'bg-white dark:bg-[#111E27] border-[#C8E6F7] dark:border-[#1F394A] text-[#2A3741] dark:text-zinc-200 hover:bg-[#E1F3FD] dark:hover:bg-[#163142]'
                    }`}
                  >
                    {getSpeciesEmoji(pet.especie)} {pet.nombre}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 3 tarjetas resumen de estado del peludo */}
          <section
            aria-label="Resumen de próximos cuidados"
            className="no-print space-y-7"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                {
                  key: 'vacuna',
                  emoji: '💉',
                  title: 'Próxima vacuna',
                  alert: nextVaccineAlert,
                  fallback: 'Sin vacunas registradas',
                },
                {
                  key: 'desparasitacion',
                  emoji: '🛡️',
                  title: 'Desparasitación',
                  alert: dewormingAlert,
                  fallback: 'Sin registro',
                },
                {
                  key: 'concentrado',
                  emoji: '🥣',
                  title: 'Concentrado',
                  alert: concentradoAlert,
                  fallback: 'Sin registro',
                },
              ].map((card) => {
                const dias = card.alert?.diasRestantes ?? null;
                const badgeText =
                  dias === null
                    ? 'Por programar'
                    : dias < 0
                    ? `Vencido hace ${Math.abs(dias)} ${Math.abs(dias) === 1 ? 'día' : 'días'}`
                    : dias === 0
                    ? 'Toca hoy'
                    : dias === 1
                    ? 'Falta 1 día'
                    : `Faltan ${dias} días`;

                const levelStyles =
                  card.alert?.nivel === 'red'
                    ? 'text-red-700 dark:text-red-400'
                    : card.alert?.nivel === 'yellow'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400';

                const statusDot =
                  card.alert?.nivel === 'red'
                    ? '🔴'
                    : card.alert?.nivel === 'yellow'
                    ? '🟡'
                    : '🟢';

                return (
                  <div
                    key={card.key}
                    className="rounded-2xl p-5 border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#4B5E6B] dark:text-zinc-300">
                        {card.emoji} {card.title}
                      </span>
                      <span className="text-xs font-semibold text-[#5A707E] dark:text-zinc-400 tabular-nums">
                        {card.alert ? `${statusDot} ${formatDateCO(card.alert.fechaObjetivo)}` : card.fallback}
                      </span>
                    </div>
                    <p className={`mt-2 text-2xl sm:text-[26px] font-bold tabular-nums ${levelStyles}`}>
                      {badgeText}
                    </p>
                    {card.alert && (
                      <p className="mt-1 text-xs text-[#5A707E] dark:text-zinc-400 truncate">
                        {card.alert.cuidado}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Acciones rápidas centradas debajo de las 3 tarjetas */}
            <div className="max-w-2xl mx-auto rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white/90 dark:bg-[#111E27]/90 shadow-xs p-4 sm:p-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#4B5E6B] dark:text-zinc-400 text-center">
                Acciones rápidas y Pet Shop
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setIsCatalogOpen(true)}
                  className="min-h-[48px] w-full px-4 py-3 rounded-xl bg-[#14181D] hover:bg-[#262D35] dark:bg-[#A9DFFA] dark:hover:bg-[#8CD2F5] text-white dark:text-[#14181D] font-semibold text-sm shadow-xs transition-all inline-flex items-center justify-center gap-2"
                >
                  <span>🛍️ Ver Catálogo Pet Shop</span>
                </button>
                <button
                  type="button"
                  onClick={handleOrderConcentrado}
                  className="min-h-[48px] w-full px-4 py-3 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white font-semibold text-sm shadow-xs transition-all inline-flex items-center justify-center gap-2"
                >
                  <span>🛵 Pedir concentrado</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    citaFormRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                    window.setTimeout(() => {
                      citaSelectRef.current?.focus({ preventScroll: true });
                    }, 350);
                  }}
                  className="min-h-[48px] w-full px-4 py-3 rounded-xl border border-[#1D82B8]/45 dark:border-[#295E7C] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#156996] dark:text-[#75C9F5] font-semibold text-sm transition-all inline-flex items-center justify-center gap-2"
                >
                  <span>📅 Solicitar cita</span>
                </button>
              </div>
            </div>
          </section>

          {confirmationMsg && (
            <div
              role="status"
              aria-live="polite"
              className="no-print rounded-2xl border border-[#8CCDF0] dark:border-[#295E7C] bg-[#E1F3FD] dark:bg-[#163142] px-5 py-4 text-sm sm:text-base font-medium text-[#156996] dark:text-[#75C9F5] flex items-center justify-between gap-4"
            >
              <span>{confirmationMsg}</span>
              <button
                type="button"
                onClick={() => setConfirmationMsg(null)}
                className="text-xs font-semibold underline shrink-0"
              >
                Entendido
              </button>
            </div>
          )}

          {/* Ficha de vida (solo lectura) */}
          <section
            aria-label="Ficha de vida"
            className="no-print rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <PetAvatar
                  nombre={activePet.nombre}
                  especie={activePet.especie}
                  fotoUrl={activePet.fotoUrl}
                  size="lg"
                  onEditClick={() => setIsPhotoModalOpen(true)}
                />
                <div className="space-y-1.5">
                  <h3 className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50">
                    {getSpeciesEmoji(activePet.especie)} {activePet.nombre}
                  </h3>
                  <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
                    {activePet.especie} · {activePet.raza}
                  </p>
                  <p className="text-sm font-semibold text-[#156996] dark:text-[#75C9F5]">
                    Edad actual: {calculatePetAge(activePet.fechaNacimiento)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPhotoModalOpen(true)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-xs font-semibold text-[#156996] dark:text-[#75C9F5] inline-flex items-center gap-1.5 transition-colors self-start sm:self-center shrink-0 whitespace-nowrap"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>{activePet.fotoUrl ? 'Cambiar foto' : 'Subir foto'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-[#E6F4FC] dark:border-[#1E3B4D]">
              <div>
                <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                  ⚖️ Peso actual
                </p>
                <p className="mt-1 text-base font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
                  {latestWeight !== null ? `${latestWeight} kg` : 'Por registrar'}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                  🥣 Concentrado actual
                </p>
                <p className="mt-1 text-base font-semibold text-[#14181D] dark:text-zinc-100">
                  {activePet.concentrado.marca} · {activePet.concentrado.pesoBultoKg} kg
                </p>
                <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                  Última compra: {formatDateCO(activePet.concentrado.ultimaCompra)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                  ✂️ Último corte y baño
                </p>
                <p className="mt-1 text-base font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
                  {formatDateCO(activePet.ultimoCorteBano)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                  💊 Última desparasitación
                </p>
                <p className="mt-1 text-base font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
                  {formatDateCO(activePet.ultimaDesparasitacion)}
                </p>
              </div>
            </div>

            {/* Historial de vacunas (solo lectura) */}
            <div className="pt-5 border-t border-[#E6F4FC] dark:border-[#1E3B4D] space-y-3">
              <h4 className="text-base font-bold text-[#14181D] dark:text-zinc-50">
                💉 Historial de vacunas
              </h4>
              {activePet.vacunas.length === 0 ? (
                <p className="text-sm text-[#5A707E] dark:text-zinc-400">
                  La clínica aún no ha registrado vacunas para {activePet.nombre}.
                </p>
              ) : (
                <div className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D]">
                  {[...activePet.vacunas]
                    .sort((a, b) => b.fechaAplicacion.localeCompare(a.fechaAplicacion))
                    .map((vac) => {
                      const refuerzo = addMonthsISO(
                        vac.fechaAplicacion,
                        vac.intervaloMeses ?? 12
                      );
                      const dias = diffDaysFromReference(refuerzo);
                      const sem = classifyDays(dias);
                      return (
                        <div
                          key={vac.id}
                          className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-semibold text-[#14181D] dark:text-zinc-100">
                              {vac.nombre}
                            </p>
                            <p className="text-xs sm:text-sm text-[#5A707E] dark:text-zinc-400 tabular-nums">
                              Aplicación: {formatDateCO(vac.fechaAplicacion)} · Próximo
                              refuerzo: {formatDateCO(refuerzo)}
                            </p>
                          </div>
                          <StatusIndicator
                            nivel={sem.nivel}
                            estadoTexto={sem.estadoTexto}
                            detalleTexto={sem.detalleTexto}
                          />
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </section>

          {/* Carnet virtual de vacunas y registros de desparasitación con opción de impresión */}
          <section
            className="space-y-4"
            aria-labelledby="carnet-virtual-heading"
          >
            <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h3
                  id="carnet-virtual-heading"
                  className="text-xl sm:text-2xl font-bold text-[#14181D] dark:text-zinc-50 flex items-center gap-2"
                >
                  <CreditCard
                    className="w-5 h-5 text-[#1D82B8] dark:text-[#75C9F5]"
                    aria-hidden="true"
                  />
                  <span>Carnet virtual de vacunas y desparasitación</span>
                </h3>
                <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                  Consulta el certificado digital de {activePet.nombre} o imprímelo cuando lo necesites para viajes, guarderías o controles.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowCarnet((prev) => !prev)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  {showCarnet ? 'Ocultar carnet' : 'Ver carnet virtual'}
                </button>
                <button
                  type="button"
                  onClick={handlePrintCarnet}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>Imprimir carnet</span>
                </button>
              </div>
            </div>

            {showCarnet && (
              <VirtualCarnet pet={activePet} onPrint={handlePrintCarnet} />
            )}
          </section>

          {/* Consejo diario que se actualiza cada día según la especie de la mascota */}
          {dailyTip && (
            <section
              className="no-print rounded-3xl border border-[#F0C6CC] dark:border-[#7A3540] bg-gradient-to-br from-[#FDF4F5] via-white to-[#F5FBFE] dark:from-[#2E181C] dark:via-[#111E27] dark:to-[#0D1820] p-6 sm:p-7 space-y-4"
              aria-labelledby="consejo-diario-heading"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#B04A59] dark:text-[#E8919E] inline-flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4" aria-hidden="true" />
                    <span>
                      Consejo diario para {activePet.nombre} ·{' '}
                      {tipOffset === 0
                        ? `Hoy, ${formatLongDateCO(getTodayISO())}`
                        : `Vista previa (${tipOffset > 0 ? `+${tipOffset}` : tipOffset} días)`}
                    </span>
                  </p>
                  <h3
                    id="consejo-diario-heading"
                    className="text-xl sm:text-2xl font-bold text-[#14181D] dark:text-zinc-50"
                  >
                    <span aria-hidden="true">{dailyTip.emoji} </span>
                    {dailyTip.titulo}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {tipOffset !== 0 && (
                    <button
                      type="button"
                      onClick={() => setTipOffset(0)}
                      className="min-h-[36px] px-3 py-1 rounded-lg border border-[#F0C6CC] dark:border-[#7A3540] bg-white/80 dark:bg-[#241417] text-xs font-semibold text-[#B04A59] dark:text-[#E8919E] inline-flex items-center gap-1 hover:bg-[#FDF0F2] dark:hover:bg-[#2E181C] transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hoy</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTipOffset((prev) => prev - 1)}
                    aria-label="Consejo del día anterior"
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-[#C8E6F7] dark:border-[#1F394A] bg-white/80 dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#2A3741] dark:text-zinc-200 inline-flex items-center justify-center transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipOffset((prev) => prev + 1)}
                    aria-label="Consejo del día siguiente"
                    className="min-h-[36px] min-w-[36px] rounded-lg border border-[#C8E6F7] dark:border-[#1F394A] bg-white/80 dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#2A3741] dark:text-zinc-200 inline-flex items-center justify-center transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="text-sm sm:text-base text-[#2A3741] dark:text-zinc-200 leading-relaxed">
                {dailyTip.consejo}
              </p>

              <p className="text-xs text-[#5A707E] dark:text-zinc-400">
                Tema: <strong className="text-[#14181D] dark:text-zinc-200">{dailyTip.categoria}</strong> · Se actualiza automáticamente cada día para{' '}
                {activePet.especie === 'Canino' ? 'perritos 🐶' : 'gaticos 🐱'}.
              </p>
            </section>
          )}

          {/* Próximos cuidados */}
          <section className="no-print space-y-4" aria-labelledby="proximos-cuidados-heading">
            <div className="space-y-1">
              <h3
                id="proximos-cuidados-heading"
                className="text-xl sm:text-2xl font-bold text-[#14181D] dark:text-zinc-50"
              >
                Próximos cuidados
              </h3>
              <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                Revisa en colores claros qué está al día, qué viene pronto y qué ya toca
                programar.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {alerts.map((al) => {
                const cardStyle =
                  al.nivel === 'red'
                    ? 'bg-red-50/80 dark:bg-red-950/25 border-red-200 dark:border-red-900/50'
                    : al.nivel === 'yellow'
                    ? 'bg-amber-50/75 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50'
                    : 'bg-white dark:bg-[#111E27] border-[#C8E6F7] dark:border-[#1F394A]';

                return (
                  <div
                    key={al.id}
                    className={`rounded-2xl border p-5 space-y-3 ${cardStyle}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-[#14181D] dark:text-zinc-50">
                        {al.cuidado}
                      </h4>
                      <span className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums shrink-0">
                        {formatDateCO(al.fechaObjetivo)}
                      </span>
                    </div>
                    <StatusIndicator
                      nivel={al.nivel}
                      estadoTexto={al.estadoTexto}
                      detalleTexto={al.detalleTexto}
                    />
                    <CareCountdownCalendar
                      especie={activePet.especie}
                      categoria={al.categoria}
                      cuidado={al.cuidado}
                      fechaObjetivo={al.fechaObjetivo}
                      diasRestantes={al.diasRestantes}
                      duracionCicloDias={
                        al.categoria === 'concentrado'
                          ? activePet.concentrado.duracionDias || 30
                          : undefined
                      }
                      nivel={al.nivel}
                      achieved={al.categoria === 'concentrado' && achievedConcentrado}
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Alertas por correo electrónico (al menos 3 días antes) */}
          <section
            className="no-print rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 sm:p-7 space-y-5"
            aria-labelledby="email-alerts-heading"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#156996] dark:text-[#75C9F5] inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>Recordatorios anticipados (mínimo 3 días antes)</span>
                </p>
                <h3
                  id="email-alerts-heading"
                  className="text-xl sm:text-2xl font-bold text-[#14181D] dark:text-zinc-50"
                >
                  Alertas por <span className="text-[#C95D6D] dark:text-[#E8919E]">correo electrónico</span>
                </h3>
                <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                  Registra tu correo para recibir aviso cuando falten <strong>3 días o menos</strong> para vacunas, desparasitación, baño o concentrado de {activePet.nombre}.
                </p>
              </div>

              <label className="inline-flex items-center gap-2.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-[#F5FBFE] dark:bg-[#0D1820] text-xs sm:text-sm font-medium text-[#2A3741] dark:text-zinc-200 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={emailAlertsActive}
                  onChange={(e) => handleToggleEmailAlerts(e.target.checked)}
                  className="w-4 h-4 accent-[#1D82B8] rounded"
                />
                <span>Alertas activas</span>
              </label>
            </div>

            <form
              onSubmit={handleSaveEmailConfig}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <div className="relative flex-1">
                <Mail
                  className="w-4 h-4 text-[#637B8A] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="tu.correo@ejemplo.com"
                  aria-label="Correo electrónico para alertas"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                Guardar correo
              </button>
            </form>

            {/* Fechas importantes detectadas dentro de los próximos 3 días */}
            <div className="space-y-3 pt-2 border-t border-[#E6F4FC] dark:border-[#1E3B4D]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#14181D] dark:text-zinc-100 flex items-center gap-2">
                  <BellRing className="w-4 h-4 text-[#C95D6D] dark:text-[#E8919E]" aria-hidden="true" />
                  <span>
                    Fechas importantes a 3 días o menos ({upcomingEmailAlerts.length})
                  </span>
                </h4>
                {activePet.dueno.correo && (
                  <span className="text-xs text-[#5A707E] dark:text-zinc-400">
                    Destino: <strong className="text-[#14181D] dark:text-zinc-200">{activePet.dueno.correo}</strong>
                  </span>
                )}
              </div>

              {upcomingEmailAlerts.length === 0 ? (
                <div className="rounded-2xl border border-[#D9EEFB] dark:border-[#1E3B4D] bg-[#F5FBFE] dark:bg-[#0D1820] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#14181D] dark:text-zinc-100">
                      ✅ Ninguna fecha de {activePet.nombre} está a 3 días o menos hoy.
                    </p>
                    {alerts[0] && (
                      <p className="text-xs text-[#5A707E] dark:text-zinc-400">
                        Próxima fecha en agenda: {alerts[0].cuidado} el {formatDateCO(alerts[0].fechaObjetivo)} ({alerts[0].detalleTexto}). Te enviaremos alerta al llegar a 3 días.
                      </p>
                    )}
                  </div>
                  {alerts[0] && (
                    <button
                      type="button"
                      onClick={() => handleSendAlertEmailNow(alerts[0])}
                      className="min-h-[40px] px-4 py-2 rounded-xl border border-[#1D82B8] text-[#156996] dark:text-[#75C9F5] hover:bg-[#EFF8FD] dark:hover:bg-[#163142] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Probar envío ahora</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingEmailAlerts.map((al) => {
                    const { subject, body } = buildAlertEmailContent(activePet, al);
                    const targetEmail = (emailInput || activePet.dueno.correo || '').trim();
                    const mailtoHref = targetEmail
                      ? buildMailtoUrl(targetEmail, subject, body)
                      : null;
                    const sentToday = petEmailLogs.find(
                      (l) => l.alertaId === al.id && l.fechaEnvio === getTodayISO()
                    );

                    return (
                      <div
                        key={al.id}
                        className="rounded-2xl border border-[#F0C6CC] dark:border-[#7A3540] bg-[#FDF4F5] dark:bg-[#2E181C] p-4 space-y-3"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <p className="font-bold text-sm sm:text-base text-[#14181D] dark:text-zinc-50">
                              {al.cuidado} · {al.detalleTexto}
                            </p>
                            <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                              Fecha objetivo: {formatDateCO(al.fechaObjetivo)}
                              {sentToday
                                ? ` · 📧 Aviso registrado hoy a las ${sentToday.horaEnvio} (${sentToday.modo})`
                                : ' · Pendiente de correo configurado'}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleSendAlertEmailNow(al)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#C95D6D] hover:bg-[#B04A59] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Enviar alerta</span>
                            </button>
                            {mailtoHref && (
                              <a
                                href={mailtoHref}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-white dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                              >
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Abrir en correo</span>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Historial reciente de avisos por correo */}
            {petEmailLogs.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[#E6F4FC] dark:border-[#1E3B4D]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5A707E] dark:text-zinc-400">
                  Bandeja de alertas enviadas ({petEmailLogs.length})
                </p>
                <div className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D]">
                  {petEmailLogs.slice(0, 4).map((log) => (
                    <div
                      key={log.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#14181D] dark:text-zinc-100 truncate">
                          {log.asunto}
                        </p>
                        <p className="text-[#5A707E] dark:text-zinc-400 truncate">
                          Para: {log.correoDestino} · {log.modo === 'automatico' ? 'Envío automático (≤ 3 días)' : 'Envío manual'}
                        </p>
                      </div>
                      <span className="text-[#5A707E] dark:text-zinc-400 tabular-nums shrink-0">
                        {formatDateCO(log.fechaEnvio)} · {log.horaEnvio}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Acciones permitidas para el dueño */}
          <section className="no-print space-y-5" aria-labelledby="acciones-dueno-heading">
            <div className="space-y-1">
              <h3
                id="acciones-dueno-heading"
                className="text-xl sm:text-2xl font-bold text-[#14181D] dark:text-zinc-50"
              >
                ¿Qué necesitas hoy para{' '}
                <span className="text-[#C95D6D] dark:text-[#E8919E]">
                  {activePet.nombre}
                </span>
                ?
              </h3>
              <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                Envía tus pedidos o notas directamente al equipo veterinario.
              </p>
            </div>

            {/* 1 y 2: Acciones rápidas de concentrado y Pet Shop */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => setIsCatalogOpen(true)}
                className="min-h-[72px] rounded-2xl border border-[#14181D] bg-[#14181D] dark:bg-[#A9DFFA] dark:text-[#14181D] hover:bg-[#262D35] text-white p-5 text-left flex items-center gap-4 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-white/20 dark:bg-[#14181D]/15 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-bold text-base">Catálogo Pet Shop</p>
                  <p className="text-xs sm:text-sm text-[#A9DFFA] dark:text-[#14181D]">
                    🛍️ Alimentos, snacks y accesorios
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleOrderConcentrado}
                className="min-h-[72px] rounded-2xl border border-[#1D82B8] bg-[#1D82B8] hover:bg-[#156996] text-white p-5 text-left flex items-center gap-4 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-bold text-base">Pedir concentrado</p>
                  <p className="text-xs sm:text-sm text-[#E1F3FD]">
                    🥣 {activePet.concentrado.marca} ({activePet.concentrado.pesoBultoKg} kg)
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={handleConfirmPurchase}
                className="min-h-[72px] rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#F5FBFE] dark:hover:bg-[#163142] p-5 text-left flex items-center gap-4 transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-[#FDF0F2] dark:bg-[#2E181C] text-[#B04A59] dark:text-[#E8919E] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-bold text-base text-[#14181D] dark:text-zinc-50">
                    Confirmar compra
                  </p>
                  <p className="text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300">
                    Avisar a la clínica que ya compraste su bulto
                  </p>
                </div>
              </button>
            </div>

            {/* 3 y 4: Solicitar cita + Notas del hogar */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                ref={citaFormRef}
                id="owner-cita-form"
                onSubmit={handleSubmitCita}
                className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4 scroll-mt-24"
              >
                <div className="flex items-center gap-2.5">
                  <CalendarPlus
                    className="w-5 h-5 text-[#1D82B8] dark:text-[#75C9F5]"
                    aria-hidden="true"
                  />
                  <h4 className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                    Solicitar cita
                  </h4>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="owner-cita-tipo"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    ¿Qué servicio necesitas?
                  </label>
                  <select
                    ref={citaSelectRef}
                    id="owner-cita-tipo"
                    value={citaTipo}
                    onChange={(e) =>
                      setCitaTipo(
                        e.target.value as 'cita_bano' | 'cita_corte' | 'cita_vacuna'
                      )
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  >
                    <option value="cita_bano">🚿 Baño</option>
                    <option value="cita_corte">✂️ Corte y baño</option>
                    <option value="cita_vacuna">💉 Vacuna</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="owner-cita-nota"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Día o comentario preferido (opcional)
                  </label>
                  <input
                    id="owner-cita-nota"
                    type="text"
                    value={citaNota}
                    onChange={(e) => setCitaNota(e.target.value)}
                    placeholder="Ej. Sábado en la mañana si tienen espacio"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#14181D] hover:bg-[#262D35] dark:bg-[#C95D6D] dark:hover:bg-[#B04A59] text-white font-semibold text-sm transition-colors"
                >
                  Enviar solicitud de cita
                </button>
              </form>

              <form
                onSubmit={handleSubmitNote}
                className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4"
              >
                <div className="flex items-center gap-2.5">
                  <MessageSquarePlus
                    className="w-5 h-5 text-[#C95D6D] dark:text-[#E8919E]"
                    aria-hidden="true"
                  />
                  <h4 className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                    Agregar nota u observación del hogar
                  </h4>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="owner-nota-hogar"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Cuéntanos cómo va {activePet.nombre} en casa
                  </label>
                  <textarea
                    id="owner-nota-hogar"
                    rows={3}
                    value={notaHogar}
                    onChange={(e) => setNotaHogar(e.target.value)}
                    placeholder={`Ej. "${activePet.nombre} se terminó el concentrado antes de tiempo" o "Presentó picazón después del corte"`}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-xl border border-[#1D82B8] text-[#156996] dark:text-[#75C9F5] hover:bg-[#EFF8FD] dark:hover:bg-[#163142] font-semibold text-sm transition-colors"
                >
                  Enviar nota a la clínica
                </button>
              </form>
            </div>
          </section>

          {/* Mis mensajes */}
          <section className="no-print space-y-4" aria-labelledby="mis-mensajes-heading">
            <h3
              id="mis-mensajes-heading"
              className="text-xl sm:text-2xl font-bold text-[#14181D] dark:text-zinc-50"
            >
              Mis mensajes
            </h3>

            {ownerRequests.length === 0 ? (
              <div className="rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-8 text-center">
                <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                  Aún no has enviado mensajes o solicitudes. Cuando pidas concentrado,
                  cita o dejes una nota, aparecerá aquí con su estado.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D] rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] px-6">
                {ownerRequests.map((req) => (
                  <div
                    key={req.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#5A707E] dark:text-zinc-400">
                        <span className="font-semibold text-[#14181D] dark:text-zinc-200">
                          {getSpeciesEmoji(req.petEspecie)} {req.petNombre}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getRequestTypeLabel(req.tipo)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatDateCO(req.fecha)}</span>
                      </div>
                      <p className="text-sm sm:text-base text-[#2A3741] dark:text-zinc-200">
                        {req.texto}
                      </p>
                    </div>

                    <span
                      className={`text-sm font-semibold whitespace-nowrap shrink-0 ${
                        req.estado === 'Pendiente'
                          ? 'text-[#B04A59] dark:text-[#E8919E]'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {req.estado === 'Pendiente' ? '🟡 Pendiente' : '🟢 Atendido'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {achievedConcentrado && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              role="status"
              className="no-print rounded-2xl border border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-5 py-4 flex items-center justify-between gap-4 text-emerald-900 dark:text-emerald-200"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl" aria-hidden="true">
                  {activePet.especie === 'Canino' ? '🦴🎉' : '🐟🎉'}
                </span>
                <div>
                  <p className="font-bold text-sm sm:text-base">
                    ¡Logrado! Ya registramos tu acción de concentrado para {activePet.nombre}
                  </p>
                  <p className="text-xs sm:text-sm opacity-90">
                    La KAHU Centro Veterinario ya recibió tu mensaje y te confirmará por WhatsApp.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </>
      )}

      {/* Botones de WhatsApp y redes sociales de la veterinaria */}
      <div className="no-print">
        <ClinicSocialLinks petContextName={activePet?.nombre} />
      </div>
      {activePet && (
        <>
          {/* Modal de Catálogo Pet Shop */}
          <PetCatalogModal
            isOpen={isCatalogOpen}
            onClose={() => setIsCatalogOpen(false)}
            petName={activePet.nombre}
            onOrderProduct={handleOrderCatalogProduct}
          />

          {/* Modal para editar la foto de la mascota */}
          <PetPhotoModal
            isOpen={isPhotoModalOpen}
            petNombre={activePet.nombre}
            petEspecie={activePet.especie}
            currentFotoUrl={activePet.fotoUrl}
            onClose={() => setIsPhotoModalOpen(false)}
            onSave={(nextUrl) => {
              onUpdatePetPhoto(activePet.id, nextUrl);
              showConfirmation(
                nextUrl
                  ? `📸 ¡Listo! Actualizamos la foto de ${activePet.nombre}.`
                  : `🐾 Se quitó la foto de ${activePet.nombre}.`
              );
            }}
          />
        </>
      )}
    </div>
  );
}
