import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Database,
  MessageCircle,
  Phone,
  Pill,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Syringe,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  CareRequest,
  EventType,
  Pet,
  PetAlert,
  Species,
} from '../types';
import {
  addDaysISO,
  addMonthsISO,
  buildAlertWhatsAppMessage,
  buildRequestWhatsAppMessage,
  buildTelUrl,
  buildWhatsAppUrl,
  calculatePetAge,
  classifyDays,
  computePetAlerts,
  diffDaysFromReference,
  formatDateCO,
  formatLongDateCO,
  getEventEmoji,
  getEventLabel,
  getLatestWeight,
  getRequestTypeLabel,
  getSpeciesEmoji,
  getTodayISO,
} from '../utils/datesAndAlerts';
import { CareCountdownCalendar } from './CareCountdownCalendar';
import { PetAvatar } from './PetAvatar';
import { PetPhotoModal } from './PetPhotoModal';
import { StatusIndicator } from './StatusIndicator';

export type AdminTab =
  | 'alertas'
  | 'mascotas'
  | 'detalle'
  | 'datos_clinicos'
  | 'pedidos'
  | 'nueva';

interface AdminDashboardProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  pets: Pet[];
  requests: CareRequest[];
  onRegisterEvent: (
    petId: string,
    payload: {
      tipo: EventType;
      fecha: string;
      detalle: string;
      pesoKg?: number;
      lote?: string;
      dosis?: string;
      frecuencia?: string;
      duracionDias?: number;
    }
  ) => void;
  onAttendRequest: (requestId: string) => {
    autoLoggedConcentrado: boolean;
    petNombre: string;
  };
  onAddPet: (newPet: Omit<Pet, 'id'>) => Pet;
  onUpdatePetPhoto: (petId: string, fotoUrl?: string) => void;
  onToggleDemoData: () => void;
}

export function AdminDashboard({
  activeTab,
  onTabChange,
  pets,
  requests,
  onRegisterEvent,
  onAttendRequest,
  onAddPet,
  onUpdatePetPhoto,
  onToggleDemoData,
}: AdminDashboardProps) {
  const [showGreenAlerts, setShowGreenAlerts] = useState(false);
  const [levelFilter, setLevelFilter] = useState<'all' | 'red' | 'yellow' | 'green'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPetId, setSelectedPetId] = useState<string | null>(
    () => pets[0]?.id || null
  );
  const [requestFilter, setRequestFilter] = useState<'Pendiente' | 'Atendido' | 'Todos'>('Pendiente');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [achievedKeys, setAchievedKeys] = useState<Record<string, boolean>>({});

  // Estado del formulario de registro rápido (< 10 segundos)
  const [quickType, setQuickType] = useState<EventType>('vacuna');
  const [quickDate, setQuickDate] = useState<string>(getTodayISO());
  const [quickDetail, setQuickDetail] = useState<string>('');
  const [quickWeight, setQuickWeight] = useState<string>('');
  const [quickLot, setQuickLot] = useState<string>('');
  const [quickDose, setQuickDose] = useState<string>('');
  const [quickFrequency, setQuickFrequency] = useState<string>('');
  const [quickDurationDays, setQuickDurationDays] = useState<string>('');

  // Estado de pestaña Datos clínicos
  const [clinicalPetFilter, setClinicalPetFilter] = useState<string>('all');
  const [clinicalCategoryFilter, setClinicalCategoryFilter] = useState<
    'all' | 'medicamento' | 'vacuna' | 'desparasitacion'
  >('all');
  const [clinicalSearch, setClinicalSearch] = useState<string>('');
  const [clinPetId, setClinPetId] = useState<string>(() => pets[0]?.id || '');
  const [clinType, setClinType] = useState<
    'medicamento' | 'vacuna' | 'desparasitacion'
  >('medicamento');
  const [clinDate, setClinDate] = useState<string>(getTodayISO());
  const [clinName, setClinName] = useState<string>('');
  const [clinDose, setClinDose] = useState<string>('');
  const [clinFrequency, setClinFrequency] = useState<string>('');
  const [clinDays, setClinDays] = useState<string>('');
  const [clinLot, setClinLot] = useState<string>('');

  // Estado del formulario Nueva mascota
  const [newNombre, setNewNombre] = useState('');
  const [newEspecie, setNewEspecie] = useState<Species>('Canino');
  const [newRaza, setNewRaza] = useState('');
  const [newFechaNac, setNewFechaNac] = useState('');
  const [newDuenoNombre, setNewDuenoNombre] = useState('');
  const [newDuenoDoc, setNewDuenoDoc] = useState('');
  const [newDuenoTel, setNewDuenoTel] = useState('');
  const [newDuenoCorreo, setNewDuenoCorreo] = useState('');
  const [newConcMarca, setNewConcMarca] = useState('');
  const [newConcKg, setNewConcKg] = useState('8');
  const [newConcDuracion, setNewConcDuracion] = useState('30');
  const [newConcCompra, setNewConcCompra] = useState(getTodayISO());
  const [newPesoKg, setNewPesoKg] = useState('');
  const [newFotoUrl, setNewFotoUrl] = useState<string | undefined>(undefined);
  const [newPetError, setNewPetError] = useState<string | null>(null);
  const [isDetailPhotoModalOpen, setIsDetailPhotoModalOpen] = useState(false);
  const [isNewPetPhotoModalOpen, setIsNewPetPhotoModalOpen] = useState(false);

  // Si se vacía la lista, limpiar selección para mostrar Detalle vacío limpiamente
  useEffect(() => {
    if (pets.length === 0) {
      setSelectedPetId(null);
      setClinPetId('');
    } else {
      if (selectedPetId && !pets.some((p) => p.id === selectedPetId)) {
        setSelectedPetId(null);
      }
      if (!clinPetId || !pets.some((p) => p.id === clinPetId)) {
        setClinPetId(pets[0].id);
      }
    }
  }, [pets, selectedPetId, clinPetId]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const triggerAchieved = (key: string) => {
    setAchievedKeys((prev) => ({ ...prev, [key]: true }));
    window.setTimeout(() => {
      setAchievedKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 5000);
  };

  const handleQuickConcentradoPurchase = (petId: string) => {
    const pet = pets.find((p) => p.id === petId);
    if (!pet) return;
    onRegisterEvent(pet.id, {
      tipo: 'concentrado',
      fecha: getTodayISO(),
      detalle: `${pet.concentrado.marca} · bulto de ${pet.concentrado.pesoBultoKg} kg (compra registrada hoy)`,
    });
    triggerAchieved(`${pet.id}-concentrado`);
    showToast(
      `🎉 ¡Logrado! Compra de concentrado registrada para ${pet.nombre} · Próxima alerta reiniciada a ${pet.concentrado.duracionDias || 30} días.`
    );
  };

  // Calcular todas las alertas contra la fecha actual del sistema
  const allAlerts = useMemo<PetAlert[]>(() => {
    const list = pets.flatMap((p) => computePetAlerts(p));
    return list.sort((a, b) => a.diasRestantes - b.diasRestantes);
  }, [pets]);

  const alertCounts = useMemo(() => {
    let red = 0;
    let yellow = 0;
    let green = 0;
    for (const a of allAlerts) {
      if (a.nivel === 'red') red += 1;
      else if (a.nivel === 'yellow') yellow += 1;
      else green += 1;
    }
    return { red, yellow, green };
  }, [allAlerts]);

  const visibleAlerts = useMemo(() => {
    return allAlerts.filter((a) => {
      if (levelFilter !== 'all') {
        return a.nivel === levelFilter;
      }
      if (!showGreenAlerts && a.nivel === 'green') {
        return false;
      }
      return true;
    });
  }, [allAlerts, levelFilter, showGreenAlerts]);

  const filteredPets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pets;
    return pets.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.dueno.nombre.toLowerCase().includes(q) ||
        p.dueno.documento.toLowerCase().includes(q) ||
        p.raza.toLowerCase().includes(q)
    );
  }, [pets, searchQuery]);

  const selectedPet = useMemo(
    () => pets.find((p) => p.id === selectedPetId) || null,
    [pets, selectedPetId]
  );

  const selectedPetAlerts = useMemo(
    () => (selectedPet ? computePetAlerts(selectedPet) : []),
    [selectedPet]
  );

  const pendingRequestsCount = useMemo(
    () => requests.filter((r) => r.estado === 'Pendiente').length,
    [requests]
  );

  const visibleRequests = useMemo(() => {
    const sorted = [...requests].sort((a, b) => {
      if (a.estado !== b.estado) return a.estado === 'Pendiente' ? -1 : 1;
      return b.fecha.localeCompare(a.fecha);
    });
    if (requestFilter === 'Todos') return sorted;
    return sorted.filter((r) => r.estado === requestFilter);
  }, [requests, requestFilter]);

  const handleOpenPet = (petId: string) => {
    setSelectedPetId(petId);
    setQuickType('vacuna');
    setQuickDate(getTodayISO());
    setQuickDetail('');
    setQuickWeight('');
    setQuickLot('');
    setQuickDose('');
    setQuickFrequency('');
    setQuickDurationDays('');
    onTabChange('detalle');
  };

  const handleQuickRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPet) return;

    const fecha = quickDate || getTodayISO();
    let detalle = quickDetail.trim();
    let pesoNum: number | undefined;
    const durNum = parseInt(quickDurationDays, 10);

    if (quickType === 'peso') {
      const parsed = parseFloat(quickWeight.replace(',', '.'));
      if (isNaN(parsed) || parsed <= 0) {
        showToast('Por favor escribe un peso válido en kilogramos.');
        return;
      }
      pesoNum = parsed;
      detalle = detalle ? `${parsed} kg · ${detalle}` : `${parsed} kg · Control de peso`;
    } else if (quickType === 'vacuna' && !detalle) {
      showToast('Escribe el nombre de la vacuna (ej. Rabia o Pentavalente).');
      return;
    } else if (quickType === 'medicamento' && !detalle) {
      showToast('Escribe el nombre del medicamento formulado.');
      return;
    } else if (!detalle) {
      if (quickType === 'desparasitacion') detalle = 'Desparasitación de rutina';
      if (quickType === 'corte_bano') detalle = 'Corte y baño completo';
      if (quickType === 'concentrado') {
        detalle = `${selectedPet.concentrado.marca} · bulto de ${selectedPet.concentrado.pesoBultoKg} kg`;
      }
    }

    onRegisterEvent(selectedPet.id, {
      tipo: quickType,
      fecha,
      detalle,
      pesoKg: pesoNum,
      lote: quickType === 'vacuna' ? quickLot.trim().toUpperCase() || undefined : undefined,
      dosis: quickType === 'medicamento' ? quickDose.trim() || undefined : undefined,
      frecuencia:
        quickType === 'medicamento' ? quickFrequency.trim() || undefined : undefined,
      duracionDias:
        quickType === 'medicamento' && !isNaN(durNum) && durNum > 0
          ? durNum
          : undefined,
    });

    setQuickDetail('');
    setQuickWeight('');
    setQuickLot('');
    setQuickDose('');
    setQuickFrequency('');
    setQuickDurationDays('');
    setQuickDate(getTodayISO());
    if (quickType === 'concentrado') {
      triggerAchieved(`${selectedPet.id}-concentrado`);
      showToast(
        `🎉 ¡Logrado! Compra de concentrado guardada para ${selectedPet.nombre} y alerta reiniciada.`
      );
    } else {
      showToast(
        `Listo 🐾 Se guardó "${getEventLabel(quickType)}" para ${selectedPet.nombre} y su historial clínico quedó actualizado.`
      );
    }
  };

  const handleClinicalSubmit = (e: FormEvent) => {
    e.preventDefault();
    const targetPet = pets.find((p) => p.id === clinPetId);
    if (!targetPet) return;

    const fecha = clinDate || getTodayISO();
    let nombre = clinName.trim();
    const durNum = parseInt(clinDays, 10);

    if (clinType === 'medicamento' && !nombre) {
      showToast('Escribe el nombre del medicamento para guardarlo en Datos clínicos.');
      return;
    }
    if (clinType === 'vacuna' && !nombre) {
      showToast('Escribe el nombre de la vacuna para guardarlo en Datos clínicos.');
      return;
    }
    if (clinType === 'desparasitacion' && !nombre) {
      nombre = 'Desparasitación interna de control';
    }

    onRegisterEvent(targetPet.id, {
      tipo: clinType,
      fecha,
      detalle: nombre,
      lote: clinType === 'vacuna' ? clinLot.trim().toUpperCase() || undefined : undefined,
      dosis: clinType === 'medicamento' ? clinDose.trim() || undefined : undefined,
      frecuencia:
        clinType === 'medicamento' ? clinFrequency.trim() || undefined : undefined,
      duracionDias:
        clinType === 'medicamento' && !isNaN(durNum) && durNum > 0 ? durNum : undefined,
    });

    setClinName('');
    setClinDose('');
    setClinFrequency('');
    setClinDays('');
    setClinLot('');
    setClinDate(getTodayISO());
    showToast(
      `🩺 Registro clínico guardado en ${targetPet.nombre}: ${getEventLabel(clinType)}.`
    );
  };

  const handleAttend = (req: CareRequest) => {
    const result = onAttendRequest(req.id);
    if (result.autoLoggedConcentrado) {
      triggerAchieved(`${req.petId}-concentrado`);
      showToast(
        `🎉 ¡Logrado! Pedido de ${result.petNombre} atendido: se registró la compra de concentrado de hoy y se reinició su alerta.`
      );
    } else {
      showToast(`Mensaje de ${result.petNombre} marcado como atendido ✅`);
    }
  };

  const handleCreatePet = (e: FormEvent) => {
    e.preventDefault();
    if (
      !newNombre.trim() ||
      !newRaza.trim() ||
      !newFechaNac ||
      !newDuenoNombre.trim() ||
      !newDuenoDoc.trim() ||
      !newDuenoTel.trim() ||
      !newConcMarca.trim()
    ) {
      setNewPetError(
        'Por favor completa los datos principales de la mascota, su papá o mamá y el concentrado.'
      );
      return;
    }

    const today = getTodayISO();
    const pesoKg = parseFloat(newPesoKg.replace(',', '.')) || 5;
    const pesoBultoKg = parseFloat(newConcKg.replace(',', '.')) || 8;
    const duracionDias = parseInt(newConcDuracion, 10) || 30;
    const compraFecha = newConcCompra || today;

    const created = onAddPet({
      nombre: newNombre.trim(),
      especie: newEspecie,
      raza: newRaza.trim(),
      fechaNacimiento: newFechaNac,
      fotoUrl: newFotoUrl,
      dueno: {
        nombre: newDuenoNombre.trim(),
        documento: newDuenoDoc.trim(),
        telefono: newDuenoTel.trim(),
        correo: newDuenoCorreo.trim() || undefined,
        alertasCorreoActivo: true,
      },
      concentrado: {
        marca: newConcMarca.trim(),
        pesoBultoKg,
        ultimaCompra: compraFecha,
        duracionDias,
      },
      ultimoCorteBano: today,
      ultimaDesparasitacion: today,
      vacunas: [],
      medicamentos: [],
      pesos: [
        {
          id: `peso-${Date.now()}`,
          fecha: today,
          pesoKg,
          nota: 'Registro inicial en clínica',
        },
      ],
      historial: [
        {
          id: `hist-${Date.now()}-1`,
          tipo: 'concentrado',
          fecha: compraFecha,
          detalle: `${newConcMarca.trim()} · bulto de ${pesoBultoKg} kg (duración ${duracionDias} días)`,
        },
        {
          id: `hist-${Date.now()}-2`,
          tipo: 'peso',
          fecha: today,
          detalle: `${pesoKg} kg · Registro inicial en clínica`,
        },
      ],
    });

    setNewNombre('');
    setNewRaza('');
    setNewFechaNac('');
    setNewDuenoNombre('');
    setNewDuenoDoc('');
    setNewDuenoTel('');
    setNewDuenoCorreo('');
    setNewConcMarca('');
    setNewConcKg('8');
    setNewConcDuracion('30');
    setNewConcCompra(getTodayISO());
    setNewPesoKg('');
    setNewFotoUrl(undefined);
    setNewPetError(null);

    // Pasa automáticamente de la versión vacía a la versión con datos, sin recargar
    setSelectedPetId(created.id);
    setClinPetId(created.id);
    onTabChange('alertas');
    showToast(`¡Bienvenido ${created.nombre}! 🐾 Su historia de vida y alertas ya están activas.`);
  };

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Barra discreta de demostración para alternar entre versión vacía y Kenay/Luna */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white/75 dark:bg-[#111E27]/80 px-4 py-2.5 text-xs sm:text-sm">
        <span className="text-[#4B5E6B] dark:text-zinc-300">
          Panel de la veterinaria ·{' '}
          <span className="font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
            {pets.length === 0
              ? '0 mascotas registradas'
              : `${pets.length} ${pets.length === 1 ? 'mascota registrada' : 'mascotas registradas'}`}
          </span>
        </span>
        <button
          type="button"
          onClick={onToggleDemoData}
          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#B8DFF5] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-xs font-semibold text-[#156996] dark:text-[#75C9F5] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Database className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {pets.length > 0
              ? 'Modo demo: vaciar datos'
              : 'Modo demo: restaurar Kenay'}
          </span>
        </button>
      </div>

      {/* Notificación amable de confirmación o reacción de logrado */}
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          role="status"
          aria-live="polite"
          className={`rounded-2xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-4 ${
            toastMessage.includes('¡Logrado!')
              ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
              : 'border-[#8CCDF0] dark:border-[#295E7C] bg-[#E1F3FD] dark:bg-[#163142] text-[#156996] dark:text-[#75C9F5]'
          }`}
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-xs font-semibold underline shrink-0"
          >
            Cerrar
          </button>
        </motion.div>
      )}

      {/* Pestaña 1: DASHBOARD PRINCIPAL / ALERTAS ("¿A quién llamar hoy?") */}
      {activeTab === 'alertas' && (
        <section className="space-y-6" aria-labelledby="alertas-heading">
          {pets.length === 0 ? (
            /* DASHBOARD VACÍO */
            <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-8 sm:p-14 text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#E1F3FD] dark:bg-[#163142] border border-[#B8DFF5] dark:border-[#295E7C] flex items-center justify-center text-3xl">
                🐾
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h1
                  id="alertas-heading"
                  className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50 text-balance"
                >
                  Aún no hay mascotas registradas
                </h1>
                <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
                  Registra la primera y empieza a ver a quién toca llamar hoy
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onTabChange('nueva')}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white font-semibold text-base inline-flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  <span>Registrar tu primera mascota</span>
                </button>
              </div>
            </div>
          ) : (
            /* DASHBOARD CON DATOS */
            <>
              <div className="space-y-1">
                <h1
                  id="alertas-heading"
                  className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50 text-balance"
                >
                  ¿A quién <span className="text-[#C95D6D] dark:text-[#E8919E]">llamar</span> hoy?
                </h1>
                <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
                  Alertas calculadas automáticamente al {formatLongDateCO(getTodayISO())}, ordenadas por urgencia.
                </p>
              </div>

              {/* Contadores del semáforo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() =>
                    setLevelFilter((prev) => (prev === 'red' ? 'all' : 'red'))
                  }
                  className={`text-left rounded-2xl p-5 border transition-colors ${
                    levelFilter === 'red'
                      ? 'border-red-400 dark:border-red-700 bg-red-50 dark:bg-red-950/40'
                      : 'border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#F5FBFE] dark:hover:bg-[#163142]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#4B5E6B] dark:text-zinc-300">
                      🔴 Vencidos
                    </span>
                    <span className="text-xs font-semibold text-red-700 dark:text-red-400">
                      Llamar urgente
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-bold text-red-700 dark:text-red-400 tabular-nums">
                    {alertCounts.red}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setLevelFilter((prev) => (prev === 'yellow' ? 'all' : 'yellow'))
                  }
                  className={`text-left rounded-2xl p-5 border transition-colors ${
                    levelFilter === 'yellow'
                      ? 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40'
                      : 'border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#F5FBFE] dark:hover:bg-[#163142]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#4B5E6B] dark:text-zinc-300">
                      🟡 Próximos
                    </span>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      7 días o menos
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                    {alertCounts.yellow}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (levelFilter === 'green') {
                      setLevelFilter('all');
                    } else {
                      setLevelFilter('green');
                      setShowGreenAlerts(true);
                    }
                  }}
                  className={`text-left rounded-2xl p-5 border transition-colors ${
                    levelFilter === 'green'
                      ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                      : 'border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#F5FBFE] dark:hover:bg-[#163142]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#4B5E6B] dark:text-zinc-300">
                      🟢 Al día
                    </span>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Al día
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {alertCounts.green}
                  </p>
                </button>
              </div>

              {/* Acciones rápidas centradas debajo de las 3 tarjetas */}
              <div className="mt-7 mb-2 max-w-2xl mx-auto rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white/90 dark:bg-[#111E27]/90 shadow-xs p-4 sm:p-5 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#4B5E6B] dark:text-zinc-400 text-center">
                  Acciones rápidas
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onTabChange('nueva')}
                    className="min-h-[48px] w-full px-5 py-3 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white font-semibold text-sm shadow-xs transition-all inline-flex items-center justify-center gap-2"
                  >
                    <span>🐾 Registrar mascota</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetPetId = selectedPetId || pets[0]?.id;
                      if (targetPetId) {
                        handleOpenPet(targetPetId);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      } else {
                        onTabChange('nueva');
                      }
                    }}
                    title="Vacuna, desparasitación, baño, concentrado o peso"
                    className="min-h-[48px] w-full px-5 py-3 rounded-xl border border-[#1D82B8]/45 dark:border-[#295E7C] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#156996] dark:text-[#75C9F5] font-semibold text-sm transition-all inline-flex items-center justify-center gap-2"
                  >
                    <span>⚡ Registrar cuidado</span>
                  </button>
                </div>
              </div>

              {/* Barra de filtro sobre el tablero de alertas */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                  {levelFilter !== 'all' ? (
                    <div className="flex items-center gap-3">
                      <span>
                        Mostrando filtro por estado{' '}
                        <strong>
                          {levelFilter === 'red'
                            ? 'Vencido'
                            : levelFilter === 'yellow'
                            ? 'Próximo'
                            : 'Al día'}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setLevelFilter('all')}
                        className="text-[#156996] dark:text-[#75C9F5] font-semibold hover:underline"
                      >
                        Ver todas las urgentes
                      </button>
                    </div>
                  ) : (
                    <span className="font-medium text-[#2A3741] dark:text-zinc-300">
                      Tablero de alertas
                    </span>
                  )}
                </div>

                <label className="inline-flex items-center gap-2.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] text-sm font-medium text-[#2A3741] dark:text-zinc-200 cursor-pointer select-none shrink-0">
                  <input
                    type="checkbox"
                    checked={showGreenAlerts}
                    onChange={(e) => {
                      setShowGreenAlerts(e.target.checked);
                      if (e.target.checked && levelFilter !== 'all') {
                        setLevelFilter('all');
                      }
                    }}
                    className="w-4 h-4 accent-[#1D82B8] rounded"
                  />
                  <span>Ver también los al día</span>
                </label>
              </div>

              {/* Lista de alertas */}
              {visibleAlerts.length === 0 ? (
                <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-10 text-center space-y-3">
                  <h2 className="text-xl font-bold text-[#14181D] dark:text-zinc-50">
                    🎉 Todo al día, hoy no hay a quién llamar
                  </h2>
                  <p className="text-sm text-[#4B5E6B] dark:text-zinc-300 max-w-md mx-auto">
                    Todas las mascotas están al día en sus cuidados. Puedes activar
                    &ldquo;Ver también los al día&rdquo; para consultar sus próximas fechas.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleAlerts.map((alert) => {
                    const surfaceClass =
                      alert.nivel === 'red'
                        ? 'bg-red-50/80 dark:bg-red-950/25 border-red-200 dark:border-red-900/50'
                        : alert.nivel === 'yellow'
                        ? 'bg-amber-50/75 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50'
                        : 'bg-white dark:bg-[#111E27] border-[#C8E6F7] dark:border-[#1F394A]';

                    const waUrl = buildWhatsAppUrl(
                      alert.duenoTelefono,
                      buildAlertWhatsAppMessage(alert)
                    );
                    const telUrl = buildTelUrl(alert.duenoTelefono);

                    const petObj = pets.find((p) => p.id === alert.petId);
                    const cycleDays =
                      alert.categoria === 'concentrado'
                        ? petObj?.concentrado.duracionDias || 30
                        : undefined;
                    const isAchieved = Boolean(
                      achievedKeys[`${alert.petId}-${alert.categoria}`]
                    );

                    return (
                      <article
                        key={alert.id}
                        className={`rounded-2xl border p-4 sm:p-5 transition-colors space-y-4 ${surfaceClass}`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-2 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                              <span className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                                {getSpeciesEmoji(alert.petEspecie)} {alert.petNombre}
                              </span>
                              <span className="text-[#7A94A3] dark:text-zinc-600" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-sm font-semibold text-[#2A3741] dark:text-zinc-200">
                                {alert.cuidado}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#4B5E6B] dark:text-zinc-300">
                              <span>Papá/Mamá: {alert.duenoNombre}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">Tel: {alert.duenoTelefono}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                Fecha: {formatDateCO(alert.fechaObjetivo)}
                              </span>
                            </div>

                            <StatusIndicator
                              nivel={alert.nivel}
                              estadoTexto={alert.estadoTexto}
                              detalleTexto={alert.detalleTexto}
                            />
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {alert.categoria === 'concentrado' && (
                              <button
                                type="button"
                                onClick={() => handleQuickConcentradoPurchase(alert.petId)}
                                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C95D6D] hover:bg-[#B04A59] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                              >
                                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                                <span>¡Comprado!</span>
                              </button>
                            )}
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-4 h-4" aria-hidden="true" />
                              <span>WhatsApp</span>
                            </a>
                            <a
                              href={telUrl}
                              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-white dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                            >
                              <Phone className="w-4 h-4" aria-hidden="true" />
                              <span>Llamar</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => handleOpenPet(alert.petId)}
                              className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#B04A59] dark:text-[#E8919E] hover:bg-[#FDF0F2] dark:hover:bg-[#2E181C]/60 transition-colors whitespace-nowrap"
                            >
                              Abrir ficha
                            </button>
                          </div>
                        </div>

                        <CareCountdownCalendar
                          especie={alert.petEspecie}
                          categoria={alert.categoria}
                          cuidado={alert.cuidado}
                          fechaObjetivo={alert.fechaObjetivo}
                          diasRestantes={alert.diasRestantes}
                          duracionCicloDias={cycleDays}
                          nivel={alert.nivel}
                          achieved={isAchieved}
                        />
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Pestaña 2: MASCOTAS (Lista con buscador o versión vacía) */}
      {activeTab === 'mascotas' && (
        <section className="space-y-6" aria-label="Gestión de mascotas">
          {pets.length === 0 ? (
            /* MASCOTAS VACÍO */
            <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-8 sm:p-14 text-center space-y-5">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FDF0F2] dark:bg-[#2E181C] border border-[#F0C6CC] dark:border-[#7A3540] flex items-center justify-center text-3xl">
                🐶🐱
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h1 className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50 text-balance">
                  Tus peluditos van a vivir aquí
                </h1>
                <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
                  Cada vez que llegue una mascota nueva, la registras y aparece en esta lista
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onTabChange('nueva')}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white font-semibold text-base inline-flex items-center gap-2 transition-colors"
                >
                  <Plus className="w-5 h-5" aria-hidden="true" />
                  <span>Registrar mascota</span>
                </button>
              </div>
            </div>
          ) : (
            /* MASCOTAS CON DATOS */
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50">
                    Mascotas <span className="text-[#C95D6D] dark:text-[#E8919E]">registradas</span>
                  </h1>
                  <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
                    Busca por nombre del peludo, papá/mamá o documento y abre su ficha en Detalle.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTabChange('nueva')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Nueva mascota</span>
                </button>
              </div>

              <div className="relative">
                <Search
                  className="w-5 h-5 text-[#637B8A] dark:text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nombre de mascota, dueño o número de documento..."
                  aria-label="Buscar mascota"
                  className="w-full min-h-[48px] pl-11 pr-4 py-3 rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] text-[#14181D] dark:text-zinc-100 placeholder:text-[#7A94A3] dark:placeholder:text-zinc-500 text-sm sm:text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                />
              </div>

              {filteredPets.length === 0 ? (
                <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-10 text-center space-y-2">
                  <p className="text-lg font-semibold text-[#14181D] dark:text-zinc-100">
                    No encontramos mascotas con &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="text-sm text-[#4B5E6B] dark:text-zinc-400">
                    Prueba buscando con otro nombre o registra una nueva mascota.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredPets.map((pet) => {
                    const alerts = computePetAlerts(pet);
                    const topAlert = alerts[0];
                    const latestWeight = getLatestWeight(pet);

                    return (
                      <button
                        key={pet.id}
                        type="button"
                        onClick={() => handleOpenPet(pet.id)}
                        className="text-left rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:border-[#62B7E4] dark:hover:border-[#75C9F5] p-5 sm:p-6 transition-colors flex flex-col justify-between gap-5"
                      >
                        <div className="flex items-start gap-4">
                          <PetAvatar
                            nombre={pet.nombre}
                            especie={pet.especie}
                            fotoUrl={pet.fotoUrl}
                            size="md"
                          />
                          <div className="min-w-0 flex-1 space-y-1">
                            <h2 className="text-xl font-bold text-[#14181D] dark:text-zinc-50 truncate">
                              {getSpeciesEmoji(pet.especie)} {pet.nombre}
                            </h2>
                            <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                              {pet.especie} · {pet.raza} · {calculatePetAge(pet.fechaNacimiento)}
                            </p>
                            <p className="text-xs sm:text-sm text-[#5A707E] dark:text-zinc-400 truncate">
                              {pet.dueno.nombre} · Doc.{' '}
                              <span className="tabular-nums">{pet.dueno.documento}</span>
                            </p>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-[#E6F4FC] dark:border-[#1E3B4D] flex flex-wrap items-center justify-between gap-3">
                          {topAlert ? (
                            <div className="space-y-0.5">
                              <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                                Alerta más urgente: {topAlert.cuidado}
                              </p>
                              <StatusIndicator
                                nivel={topAlert.nivel}
                                estadoTexto={topAlert.estadoTexto}
                                detalleTexto={topAlert.detalleTexto}
                              />
                            </div>
                          ) : (
                            <span className="text-sm text-emerald-700 dark:text-emerald-400 font-medium">
                              🟢 Todo al día
                            </span>
                          )}

                          <span className="text-xs font-semibold text-[#156996] dark:text-[#75C9F5] whitespace-nowrap">
                            {latestWeight ? `${latestWeight} kg · ` : ''}Ver ficha →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Pestaña 3: DETALLE (Ficha de vida + Registro rápido + Historial o Detalle vacío) */}
      {activeTab === 'detalle' && (
        <section className="space-y-6" aria-label="Detalle de mascota">
          {!selectedPet ? (
            /* DETALLE VACÍO: texto suave y SIN botón */
            <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-10 sm:p-16 text-center">
              <p className="text-base sm:text-lg text-[#5A707E] dark:text-zinc-400">
                Selecciona una mascota en Mascotas para ver su historia de vida
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onTabChange('mascotas')}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-sm font-semibold text-[#14181D] dark:text-zinc-100 inline-flex items-center gap-2 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Volver a mascotas</span>
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildWhatsAppUrl(
                      selectedPet.dueno.telefono,
                      `¡Hola ${selectedPet.dueno.nombre.split(' ')[0]}! Te saludamos de KAHU Centro Veterinario 🐾 sobre ${selectedPet.nombre}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>WhatsApp al dueño</span>
                  </a>
                  <a
                    href={buildTelUrl(selectedPet.dueno.telefono)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>Llamar</span>
                  </a>
                </div>
              </div>

              {/* Encabezado de ficha */}
              <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-5 min-w-0">
                    <PetAvatar
                      nombre={selectedPet.nombre}
                      especie={selectedPet.especie}
                      fotoUrl={selectedPet.fotoUrl}
                      size="lg"
                      onEditClick={() => setIsDetailPhotoModalOpen(true)}
                    />
                    <div className="space-y-1.5 min-w-0">
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50">
                        {getSpeciesEmoji(selectedPet.especie)} {selectedPet.nombre}
                      </h1>
                      <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
                        {selectedPet.especie} · {selectedPet.raza} ·{' '}
                        <strong>{calculatePetAge(selectedPet.fechaNacimiento)}</strong>
                      </p>
                      <p className="text-sm text-[#5A707E] dark:text-zinc-400">
                        Papá/Mamá: {selectedPet.dueno.nombre} · Doc.{' '}
                        <span className="tabular-nums">{selectedPet.dueno.documento}</span> · Tel.{' '}
                        <span className="tabular-nums">{selectedPet.dueno.telefono}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsDetailPhotoModalOpen(true)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-xs font-semibold text-[#156996] dark:text-[#75C9F5] inline-flex items-center gap-1.5 transition-colors self-start sm:self-center shrink-0 whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>{selectedPet.fotoUrl ? 'Editar foto' : 'Agregar foto'}</span>
                  </button>
                </div>

                {/* Datos actuales */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 border-t border-[#E6F4FC] dark:border-[#1E3B4D]">
                  <div>
                    <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                      🥣 Concentrado actual
                    </p>
                    <p className="mt-1 font-semibold text-[#14181D] dark:text-zinc-100">
                      {selectedPet.concentrado.marca} ({selectedPet.concentrado.pesoBultoKg} kg)
                    </p>
                    <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                      Última compra: {formatDateCO(selectedPet.concentrado.ultimaCompra)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                      ✂️ Último corte y baño
                    </p>
                    <p className="mt-1 font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
                      {formatDateCO(selectedPet.ultimoCorteBano)}
                    </p>
                    <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                      Próximo: {formatDateCO(addDaysISO(selectedPet.ultimoCorteBano, 45))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                      💊 Última desparasitación
                    </p>
                    <p className="mt-1 font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
                      {formatDateCO(selectedPet.ultimaDesparasitacion)}
                    </p>
                    <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                      Próxima: {formatDateCO(addMonthsISO(selectedPet.ultimaDesparasitacion, 3))}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                      ⚖️ Peso actual
                    </p>
                    <p className="mt-1 font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
                      {getLatestWeight(selectedPet) !== null
                        ? `${getLatestWeight(selectedPet)} kg`
                        : 'Sin registro'}
                    </p>
                    <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                      Nacimiento: {formatDateCO(selectedPet.fechaNacimiento)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Semáforo actual + Registro rápido lado a lado en escritorio */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Registro rápido (< 10 segundos) */}
                <div className="lg:col-span-5 rounded-3xl border-2 border-[#62B7E4] dark:border-[#295E7C] bg-white dark:bg-[#111E27] p-6 space-y-4">
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                      Registro rápido (menos de 10 s)
                    </h2>
                    <p className="text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300">
                      Al guardar, la fecha de la próxima alerta se actualiza al instante.
                    </p>
                  </div>

                  <form onSubmit={handleQuickRegisterSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="quick-type"
                        className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                      >
                        Tipo de cuidado
                      </label>
                      <select
                        id="quick-type"
                        value={quickType}
                        onChange={(e) => {
                          setQuickType(e.target.value as EventType);
                          setQuickDetail('');
                          setQuickWeight('');
                          setQuickLot('');
                          setQuickDose('');
                          setQuickFrequency('');
                          setQuickDurationDays('');
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                      >
                        <option value="vacuna">💉 Vacuna</option>
                        <option value="desparasitacion">🛡️ Desparasitación</option>
                        <option value="medicamento">💊 Medicamento</option>
                        <option value="corte_bano">✂️ Corte y baño</option>
                        <option value="concentrado">🥣 Compra de concentrado</option>
                        <option value="peso">⚖️ Peso</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="quick-date"
                        className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                      >
                        Fecha (hoy por defecto)
                      </label>
                      <input
                        id="quick-date"
                        type="date"
                        value={quickDate}
                        onChange={(e) => setQuickDate(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                      />
                    </div>

                    {quickType === 'peso' && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="quick-weight"
                          className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                        >
                          Peso en kilogramos (kg)
                        </label>
                        <input
                          id="quick-weight"
                          type="number"
                          step="0.1"
                          min="0.1"
                          value={quickWeight}
                          onChange={(e) => setQuickWeight(e.target.value)}
                          placeholder="Ej. 9.8"
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label
                        htmlFor="quick-detail"
                        className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                      >
                        {quickType === 'vacuna'
                          ? 'Nombre de la vacuna'
                          : quickType === 'medicamento'
                          ? 'Nombre del medicamento'
                          : 'Detalle breve'}
                      </label>
                      <input
                        id="quick-detail"
                        type="text"
                        value={quickDetail}
                        onChange={(e) => setQuickDetail(e.target.value)}
                        placeholder={
                          quickType === 'vacuna'
                            ? 'Ej. Rabia o Pentavalente'
                            : quickType === 'medicamento'
                            ? 'Ej. Apoquel 5.4 mg o Amoxicilina'
                            : quickType === 'concentrado'
                            ? `Ej. ${selectedPet.concentrado.marca} ${selectedPet.concentrado.pesoBultoKg} kg`
                            : 'Ej. Sin novedad, peludo tranquilo'
                        }
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                      />
                      {quickType === 'vacuna' && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {['Rabia', 'Pentavalente', 'Triple Felina', 'Tos de perreras'].map(
                            (vacName) => (
                              <button
                                key={vacName}
                                type="button"
                                onClick={() => setQuickDetail(vacName)}
                                className="px-2.5 py-1 rounded-lg border border-[#C8E6F7] dark:border-[#234154] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-xs text-[#2A3741] dark:text-zinc-300"
                              >
                                {vacName}
                              </button>
                            )
                          )}
                        </div>
                      )}
                    </div>

                    {quickType === 'vacuna' && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="quick-lot"
                          className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                        >
                          Lote de vacuna (control interno)
                        </label>
                        <input
                          id="quick-lot"
                          type="text"
                          value={quickLot}
                          onChange={(e) => setQuickLot(e.target.value)}
                          placeholder="Ej. LOT-PV26-104"
                          className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm font-mono uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        />
                      </div>
                    )}

                    {quickType === 'medicamento' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label
                            htmlFor="quick-dose"
                            className="block text-xs font-medium text-[#2A3741] dark:text-zinc-200"
                          >
                            Dosis
                          </label>
                          <input
                            id="quick-dose"
                            type="text"
                            value={quickDose}
                            onChange={(e) => setQuickDose(e.target.value)}
                            placeholder="Ej. 1/2 tab"
                            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor="quick-freq"
                            className="block text-xs font-medium text-[#2A3741] dark:text-zinc-200"
                          >
                            Frecuencia
                          </label>
                          <input
                            id="quick-freq"
                            type="text"
                            value={quickFrequency}
                            onChange={(e) => setQuickFrequency(e.target.value)}
                            placeholder="Cada 12 h"
                            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor="quick-days"
                            className="block text-xs font-medium text-[#2A3741] dark:text-zinc-200"
                          >
                            Días
                          </label>
                          <input
                            id="quick-days"
                            type="number"
                            min="1"
                            value={quickDurationDays}
                            onChange={(e) => setQuickDurationDays(e.target.value)}
                            placeholder="7"
                            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Guardar registro</span>
                    </button>
                  </form>
                </div>

                {/* Alertas de esta mascota + Vacunas */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                      Estado actual de alertas
                    </h2>
                    <div className="space-y-4">
                      {selectedPetAlerts.map((al) => {
                        const isAchieved = Boolean(
                          achievedKeys[`${al.petId}-${al.categoria}`]
                        );
                        return (
                          <div key={al.id} className="space-y-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <p className="font-semibold text-[#14181D] dark:text-zinc-100">
                                  {al.cuidado}
                                </p>
                                <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                                  Próxima fecha: {formatDateCO(al.fechaObjetivo)}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusIndicator
                                  nivel={al.nivel}
                                  estadoTexto={al.estadoTexto}
                                  detalleTexto={al.detalleTexto}
                                />
                                {al.categoria === 'concentrado' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleQuickConcentradoPurchase(selectedPet.id)
                                    }
                                    className="min-h-[34px] px-3 py-1 rounded-lg bg-[#C95D6D] hover:bg-[#B04A59] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                                  >
                                    ¡Comprado!
                                  </button>
                                )}
                              </div>
                            </div>

                            <CareCountdownCalendar
                              especie={selectedPet.especie}
                              categoria={al.categoria}
                              cuidado={al.cuidado}
                              fechaObjetivo={al.fechaObjetivo}
                              diasRestantes={al.diasRestantes}
                              duracionCicloDias={
                                al.categoria === 'concentrado'
                                  ? selectedPet.concentrado.duracionDias || 30
                                  : undefined
                              }
                              nivel={al.nivel}
                              achieved={isAchieved}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Vacunas registradas */}
                  <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                      💉 Esquema de vacunas
                    </h2>
                    {selectedPet.vacunas.length === 0 ? (
                      <p className="text-sm text-[#5A707E] dark:text-zinc-400">
                        Aún no tiene vacunas registradas. Usa el formulario de registro rápido para agregar la primera.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D]">
                        {[...selectedPet.vacunas]
                          .sort((a, b) =>
                            b.fechaAplicacion.localeCompare(a.fechaAplicacion)
                          )
                          .map((v) => {
                            const refuerzo = addMonthsISO(
                              v.fechaAplicacion,
                              v.intervaloMeses ?? 12
                            );
                            const dias = diffDaysFromReference(refuerzo);
                            const sem = classifyDays(dias);
                            return (
                              <div
                                key={v.id}
                                className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div>
                                  <p className="font-semibold text-[#14181D] dark:text-zinc-100">
                                    {v.nombre}
                                  </p>
                                  <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                                    Aplicada: {formatDateCO(v.fechaAplicacion)} · Refuerzo:{' '}
                                    {formatDateCO(refuerzo)}
                                  </p>
                                  <p className="text-xs font-mono text-[#156996] dark:text-[#75C9F5] mt-0.5">
                                    Lote interno: {v.lote || 'Sin lote registrado'}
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
                  {/* Medicamentos formulados */}
                  <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                        💊 Medicamentos formulados
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setClinicalPetFilter(selectedPet.id);
                          onTabChange('datos_clinicos');
                        }}
                        className="text-xs font-semibold text-[#156996] dark:text-[#75C9F5] hover:underline whitespace-nowrap"
                      >
                        Abrir Datos clínicos →
                      </button>
                    </div>
                    {(selectedPet.medicamentos || []).length === 0 ? (
                      <p className="text-sm text-[#5A707E] dark:text-zinc-400">
                        Sin medicamentos registrados para {selectedPet.nombre}.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D]">
                        {[...(selectedPet.medicamentos || [])]
                          .sort((a, b) => b.fechaInicio.localeCompare(a.fechaInicio))
                          .map((m) => (
                            <div
                              key={m.id}
                              className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div>
                                <p className="font-semibold text-[#14181D] dark:text-zinc-100">
                                  {m.nombre}
                                </p>
                                <p className="text-xs text-[#5A707E] dark:text-zinc-400">
                                  Dosis: {m.dosis}
                                  {m.frecuencia ? ` · ${m.frecuencia}` : ''}
                                  {m.duracionDias ? ` · ${m.duracionDias} días` : ''}
                                </p>
                                {m.observacion && (
                                  <p className="text-xs text-[#4B5E6B] dark:text-zinc-300 mt-0.5">
                                    {m.observacion}
                                  </p>
                                )}
                              </div>
                              <span className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums shrink-0">
                                Inicio: {formatDateCO(m.fechaInicio)}
                              </span>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Historial cronológico de eventos */}
              <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4">
                <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                  Historial cronológico de eventos
                </h2>
                {selectedPet.historial.length === 0 ? (
                  <p className="text-sm text-[#5A707E] dark:text-zinc-400">
                    Sin eventos registrados todavía.
                  </p>
                ) : (
                  <ol className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D]">
                    {[...selectedPet.historial]
                      .sort((a, b) => b.fecha.localeCompare(a.fecha))
                      .map((ev) => (
                        <li
                          key={ev.id}
                          className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div className="flex items-start gap-3">
                            <span className="text-lg" aria-hidden="true">
                              {getEventEmoji(ev.tipo)}
                            </span>
                            <div>
                              <p className="font-semibold text-[#14181D] dark:text-zinc-100 text-sm sm:text-base">
                                {getEventLabel(ev.tipo)}
                              </p>
                              <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                                {ev.detalle}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs sm:text-sm text-[#5A707E] dark:text-zinc-400 tabular-nums shrink-0">
                            {formatDateCO(ev.fecha)}
                          </span>
                        </li>
                      ))}
                  </ol>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Pestaña: DATOS CLÍNICOS (Medicamentos, Vacunas con lote y Desparasitaciones) */}
      {activeTab === 'datos_clinicos' && (
        <section className="space-y-6" aria-labelledby="datos-clinicos-heading">
          <div className="space-y-1">
            <h1
              id="datos-clinicos-heading"
              className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50 flex items-center gap-2.5"
            >
              <Stethoscope
                className="w-7 h-7 text-[#1D82B8] dark:text-[#75C9F5]"
                aria-hidden="true"
              />
              <span>
                Datos <span className="text-[#C95D6D] dark:text-[#E8919E]">clínicos</span>
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
              Historial interno consolidado de medicamentos formulados, vacunas con control de lote y desparasitaciones.
            </p>
          </div>

          {pets.length === 0 ? (
            <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-8 sm:p-14 text-center space-y-4">
              <p className="text-base sm:text-lg text-[#5A707E] dark:text-zinc-400">
                Aún no hay mascotas registradas para consultar sus datos clínicos 🩺
              </p>
              <button
                type="button"
                onClick={() => onTabChange('nueva')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Registrar primera mascota</span>
              </button>
            </div>
          ) : (
            (() => {
              const q = clinicalSearch.trim().toLowerCase();
              const scopedPets =
                clinicalPetFilter === 'all'
                  ? pets
                  : pets.filter((p) => p.id === clinicalPetFilter);

              const medicationRows = scopedPets
                .flatMap((pet) =>
                  (pet.medicamentos || []).map((med) => ({ pet, med }))
                )
                .filter(({ pet, med }) => {
                  if (!q) return true;
                  return (
                    pet.nombre.toLowerCase().includes(q) ||
                    pet.dueno.nombre.toLowerCase().includes(q) ||
                    med.nombre.toLowerCase().includes(q) ||
                    med.dosis.toLowerCase().includes(q)
                  );
                })
                .sort((a, b) => b.med.fechaInicio.localeCompare(a.med.fechaInicio));

              const vaccineRows = scopedPets
                .flatMap((pet) => pet.vacunas.map((vac) => ({ pet, vac })))
                .filter(({ pet, vac }) => {
                  if (!q) return true;
                  return (
                    pet.nombre.toLowerCase().includes(q) ||
                    pet.dueno.nombre.toLowerCase().includes(q) ||
                    vac.nombre.toLowerCase().includes(q) ||
                    (vac.lote || '').toLowerCase().includes(q)
                  );
                })
                .sort((a, b) =>
                  b.vac.fechaAplicacion.localeCompare(a.vac.fechaAplicacion)
                );

              const dewormingRows = scopedPets
                .flatMap((pet) => {
                  const fromHistory = pet.historial
                    .filter((h) => h.tipo === 'desparasitacion')
                    .map((h) => ({
                      id: h.id,
                      fecha: h.fecha,
                      detalle: h.detalle,
                    }));
                  if (
                    pet.ultimaDesparasitacion &&
                    !fromHistory.some((d) => d.fecha === pet.ultimaDesparasitacion)
                  ) {
                    fromHistory.unshift({
                      id: `ultima-${pet.id}`,
                      fecha: pet.ultimaDesparasitacion,
                      detalle: 'Desparasitación registrada en ficha',
                    });
                  }
                  return fromHistory.map((item) => ({ pet, item }));
                })
                .filter(({ pet, item }) => {
                  if (!q) return true;
                  return (
                    pet.nombre.toLowerCase().includes(q) ||
                    pet.dueno.nombre.toLowerCase().includes(q) ||
                    item.detalle.toLowerCase().includes(q)
                  );
                })
                .sort((a, b) => b.item.fecha.localeCompare(a.item.fecha));

              return (
                <div className="space-y-6">
                  {/* Contadores clínicos */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setClinicalCategoryFilter((prev) =>
                          prev === 'medicamento' ? 'all' : 'medicamento'
                        )
                      }
                      className={`text-left rounded-2xl p-5 border transition-colors ${
                        clinicalCategoryFilter === 'medicamento'
                          ? 'border-[#1D82B8] bg-[#E1F3FD]/70 dark:bg-[#163142]'
                          : 'border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#F5FBFE] dark:hover:bg-[#163142]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-sm font-medium text-[#4B5E6B] dark:text-zinc-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Pill className="w-4 h-4 text-[#1D82B8] dark:text-[#75C9F5]" aria-hidden="true" />
                          <span>Medicamentos</span>
                        </span>
                        <span className="text-xs font-semibold text-[#156996] dark:text-[#75C9F5]">
                          Historial Rx
                        </span>
                      </div>
                      <p className="mt-2 text-3xl font-bold text-[#14181D] dark:text-zinc-50 tabular-nums">
                        {medicationRows.length}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setClinicalCategoryFilter((prev) =>
                          prev === 'vacuna' ? 'all' : 'vacuna'
                        )
                      }
                      className={`text-left rounded-2xl p-5 border transition-colors ${
                        clinicalCategoryFilter === 'vacuna'
                          ? 'border-[#1D82B8] bg-[#E1F3FD]/70 dark:bg-[#163142]'
                          : 'border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#F5FBFE] dark:hover:bg-[#163142]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-sm font-medium text-[#4B5E6B] dark:text-zinc-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Syringe className="w-4 h-4 text-[#C95D6D] dark:text-[#E8919E]" aria-hidden="true" />
                          <span>Vacunas</span>
                        </span>
                        <span className="text-xs font-semibold text-[#B04A59] dark:text-[#E8919E]">
                          Control de lote
                        </span>
                      </div>
                      <p className="mt-2 text-3xl font-bold text-[#14181D] dark:text-zinc-50 tabular-nums">
                        {vaccineRows.length}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setClinicalCategoryFilter((prev) =>
                          prev === 'desparasitacion' ? 'all' : 'desparasitacion'
                        )
                      }
                      className={`text-left rounded-2xl p-5 border transition-colors ${
                        clinicalCategoryFilter === 'desparasitacion'
                          ? 'border-[#1D82B8] bg-[#E1F3FD]/70 dark:bg-[#163142]'
                          : 'border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#F5FBFE] dark:hover:bg-[#163142]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-sm font-medium text-[#4B5E6B] dark:text-zinc-300">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span>Desparasitaciones</span>
                        </span>
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          Cada 3 meses
                        </span>
                      </div>
                      <p className="mt-2 text-3xl font-bold text-[#14181D] dark:text-zinc-50 tabular-nums">
                        {dewormingRows.length}
                      </p>
                    </button>
                  </div>

                  {/* Registro clínico rápido directo */}
                  <form
                    onSubmit={handleClinicalSubmit}
                    className="rounded-3xl border-2 border-[#62B7E4] dark:border-[#295E7C] bg-white dark:bg-[#111E27] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base sm:text-lg font-bold text-[#14181D] dark:text-zinc-50">
                          Registrar dato clínico
                        </h2>
                        <p className="text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300">
                          Agrega medicamentos, vacunas con lote o desparasitaciones directamente al historial de la mascota.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label
                          htmlFor="clin-pet"
                          className="block text-xs font-medium text-[#2A3741] dark:text-zinc-200"
                        >
                          Mascota
                        </label>
                        <select
                          id="clin-pet"
                          value={clinPetId}
                          onChange={(e) => setClinPetId(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        >
                          {pets.map((p) => (
                            <option key={p.id} value={p.id}>
                              {getSpeciesEmoji(p.especie)} {p.nombre} ({p.dueno.nombre.split(' ')[0]})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="clin-type"
                          className="block text-xs font-medium text-[#2A3741] dark:text-zinc-200"
                        >
                          Tipo de registro
                        </label>
                        <select
                          id="clin-type"
                          value={clinType}
                          onChange={(e) =>
                            setClinType(
                              e.target.value as
                                | 'medicamento'
                                | 'vacuna'
                                | 'desparasitacion'
                            )
                          }
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        >
                          <option value="medicamento">💊 Medicamento</option>
                          <option value="vacuna">💉 Vacuna</option>
                          <option value="desparasitacion">🛡️ Desparasitación</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="clin-date"
                          className="block text-xs font-medium text-[#2A3741] dark:text-zinc-200"
                        >
                          Fecha
                        </label>
                        <input
                          id="clin-date"
                          type="date"
                          value={clinDate}
                          onChange={(e) => setClinDate(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="clin-name"
                          className="block text-xs font-medium text-[#2A3741] dark:text-zinc-200"
                        >
                          {clinType === 'medicamento'
                            ? 'Nombre del medicamento *'
                            : clinType === 'vacuna'
                            ? 'Nombre de la vacuna *'
                            : 'Producto o detalle'}
                        </label>
                        <input
                          id="clin-name"
                          type="text"
                          value={clinName}
                          onChange={(e) => setClinName(e.target.value)}
                          placeholder={
                            clinType === 'medicamento'
                              ? 'Ej. Apoquel 5.4 mg'
                              : clinType === 'vacuna'
                              ? 'Ej. Rabia o Pentavalente'
                              : 'Ej. Drontal Plus'
                          }
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        />
                      </div>
                    </div>

                    {clinType === 'medicamento' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={clinDose}
                          onChange={(e) => setClinDose(e.target.value)}
                          placeholder="Dosis (ej. 1/2 tableta)"
                          aria-label="Dosis del medicamento"
                          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        />
                        <input
                          type="text"
                          value={clinFrequency}
                          onChange={(e) => setClinFrequency(e.target.value)}
                          placeholder="Frecuencia (ej. Cada 12 horas)"
                          aria-label="Frecuencia del medicamento"
                          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        />
                        <input
                          type="number"
                          min="1"
                          value={clinDays}
                          onChange={(e) => setClinDays(e.target.value)}
                          placeholder="Duración en días (ej. 7)"
                          aria-label="Duración en días"
                          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        />
                      </div>
                    )}

                    {clinType === 'vacuna' && (
                      <div className="max-w-sm">
                        <input
                          type="text"
                          value={clinLot}
                          onChange={(e) => setClinLot(e.target.value)}
                          placeholder="Lote interno (ej. LOT-PV26-104)"
                          aria-label="Lote interno de la vacuna"
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm font-mono uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                        />
                      </div>
                    )}

                    <div>
                      <button
                        type="submit"
                        className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                      >
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Guardar en historial clínico</span>
                      </button>
                    </div>
                  </form>

                  {/* Filtros de consulta */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search
                        className="w-4 h-4 text-[#637B8A] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={clinicalSearch}
                        onChange={(e) => setClinicalSearch(e.target.value)}
                        placeholder="Filtrar por mascota, medicamento, vacuna, lote o producto..."
                        aria-label="Buscar en datos clínicos"
                        className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                      />
                    </div>

                    <select
                      value={clinicalPetFilter}
                      onChange={(e) => setClinicalPetFilter(e.target.value)}
                      aria-label="Filtrar por mascota"
                      className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                    >
                      <option value="all">Todas las mascotas ({pets.length})</option>
                      {pets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {getSpeciesEmoji(p.especie)} {p.nombre}
                        </option>
                      ))}
                    </select>

                    {clinicalCategoryFilter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => setClinicalCategoryFilter('all')}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] text-sm font-semibold text-[#156996] dark:text-[#75C9F5] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] whitespace-nowrap"
                      >
                        Ver las 3 categorías
                      </button>
                    )}
                  </div>

                  {/* 1. Historial de medicamentos */}
                  {(clinicalCategoryFilter === 'all' ||
                    clinicalCategoryFilter === 'medicamento') && (
                    <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4">
                      <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50 flex items-center gap-2">
                        <Pill className="w-5 h-5 text-[#1D82B8] dark:text-[#75C9F5]" aria-hidden="true" />
                        <span>Historial de medicamentos</span>
                      </h2>

                      {medicationRows.length === 0 ? (
                        <p className="text-sm text-[#5A707E] dark:text-zinc-400">
                          No hay medicamentos registrados con este filtro.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D]">
                          {medicationRows.map(({ pet, med }) => (
                            <div
                              key={med.id}
                              className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2 text-sm">
                                  <span className="font-bold text-[#14181D] dark:text-zinc-50">
                                    {getSpeciesEmoji(pet.especie)} {pet.nombre}
                                  </span>
                                  <span aria-hidden="true" className="text-[#7A94A3]">·</span>
                                  <span className="font-semibold text-[#156996] dark:text-[#75C9F5]">
                                    {med.nombre}
                                  </span>
                                </div>
                                <p className="text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300">
                                  Dosis: {med.dosis}
                                  {med.frecuencia ? ` · ${med.frecuencia}` : ''}
                                  {med.duracionDias ? ` · ${med.duracionDias} días` : ''}
                                  {med.observacion ? ` — ${med.observacion}` : ''}
                                </p>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                                  Inicio: {formatDateCO(med.fechaInicio)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleOpenPet(pet.id)}
                                  className="text-xs font-semibold text-[#B04A59] dark:text-[#E8919E] hover:underline whitespace-nowrap"
                                >
                                  Abrir ficha
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 2. Historial de vacunas con lote interno */}
                  {(clinicalCategoryFilter === 'all' ||
                    clinicalCategoryFilter === 'vacuna') && (
                    <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4">
                      <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50 flex items-center gap-2">
                        <Syringe className="w-5 h-5 text-[#C95D6D] dark:text-[#E8919E]" aria-hidden="true" />
                        <span>Historial de vacunas y lotes internos</span>
                      </h2>

                      {vaccineRows.length === 0 ? (
                        <p className="text-sm text-[#5A707E] dark:text-zinc-400">
                          No hay vacunas registradas con este filtro.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D]">
                          {vaccineRows.map(({ pet, vac }) => {
                            const refuerzo = addMonthsISO(
                              vac.fechaAplicacion,
                              vac.intervaloMeses ?? 12
                            );
                            const sem = classifyDays(diffDaysFromReference(refuerzo));
                            return (
                              <div
                                key={`${pet.id}-${vac.id}`}
                                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-x-2 text-sm">
                                    <span className="font-bold text-[#14181D] dark:text-zinc-50">
                                      {getSpeciesEmoji(pet.especie)} {pet.nombre}
                                    </span>
                                    <span aria-hidden="true" className="text-[#7A94A3]">·</span>
                                    <span className="font-semibold text-[#14181D] dark:text-zinc-100">
                                      {vac.nombre}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                                    Aplicada: {formatDateCO(vac.fechaAplicacion)} · Refuerzo:{' '}
                                    {formatDateCO(refuerzo)}
                                  </p>
                                  <p className="text-xs font-mono text-[#156996] dark:text-[#75C9F5]">
                                    Lote interno: {vac.lote || 'Sin lote registrado'}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 shrink-0">
                                  <StatusIndicator
                                    nivel={sem.nivel}
                                    estadoTexto={sem.estadoTexto}
                                    detalleTexto={sem.detalleTexto}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleOpenPet(pet.id)}
                                    className="text-xs font-semibold text-[#B04A59] dark:text-[#E8919E] hover:underline whitespace-nowrap"
                                  >
                                    Abrir ficha
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. Historial de desparasitaciones */}
                  {(clinicalCategoryFilter === 'all' ||
                    clinicalCategoryFilter === 'desparasitacion') && (
                    <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 space-y-4">
                      <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>Historial de desparasitaciones</span>
                      </h2>

                      {dewormingRows.length === 0 ? (
                        <p className="text-sm text-[#5A707E] dark:text-zinc-400">
                          No hay desparasitaciones registradas con este filtro.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#E6F4FC] dark:divide-[#1E3B4D]">
                          {dewormingRows.map(({ pet, item }) => {
                            const proxima = addMonthsISO(item.fecha, 3);
                            return (
                              <div
                                key={`${pet.id}-${item.id}`}
                                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-x-2 text-sm">
                                    <span className="font-bold text-[#14181D] dark:text-zinc-50">
                                      {getSpeciesEmoji(pet.especie)} {pet.nombre}
                                    </span>
                                    <span aria-hidden="true" className="text-[#7A94A3]">·</span>
                                    <span className="text-[#2A3741] dark:text-zinc-200 font-medium">
                                      {item.detalle}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
                                    Aplicada: {formatDateCO(item.fecha)} · Próxima dosis (+3 meses):{' '}
                                    {formatDateCO(proxima)}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleOpenPet(pet.id)}
                                  className="text-xs font-semibold text-[#B04A59] dark:text-[#E8919E] hover:underline whitespace-nowrap shrink-0"
                                >
                                  Abrir ficha
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </section>
      )}

      {/* Pestaña 4: PEDIDOS */}
      {activeTab === 'pedidos' && (
        <section className="space-y-6" aria-labelledby="pedidos-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h1
                id="pedidos-heading"
                className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50"
              >
                Pedidos y <span className="text-[#C95D6D] dark:text-[#E8919E]">notas del hogar</span>
              </h1>
              <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
                Solicitudes enviadas por papás y mamás. Si atiendes un pedido o compra de
                concentrado, se registra la compra de hoy automáticamente.
              </p>
            </div>

            {requests.length > 0 && (
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/90 dark:bg-[#0D1820] border border-[#C8E6F7] dark:border-[#1F394A] shrink-0">
                {(['Pendiente', 'Atendido', 'Todos'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setRequestFilter(status)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      requestFilter === status
                        ? 'bg-[#E1F3FD] dark:bg-[#163142] text-[#14181D] dark:text-zinc-100'
                        : 'text-[#5A707E] dark:text-zinc-400 hover:text-[#14181D] dark:hover:text-zinc-200'
                    }`}
                  >
                    {status === 'Pendiente'
                      ? `Pendientes (${pendingRequestsCount})`
                      : status}
                  </button>
                ))}
              </div>
            )}
          </div>

          {requests.length === 0 ? (
            /* PEDIDOS VACÍO: texto suave y SIN botón */
            <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-10 sm:p-14 text-center">
              <p className="text-base sm:text-lg text-[#5A707E] dark:text-zinc-400">
                Aún no hay pedidos ni notas de los papás 🐾
              </p>
            </div>
          ) : visibleRequests.length === 0 ? (
            <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-10 text-center">
              <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
                🎉 No hay mensajes en este filtro por el momento.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleRequests.map((req) => {
                const isConcentradoAction =
                  req.tipo === 'pedido_concentrado' || req.tipo === 'confirmar_compra';
                const waUrl = buildWhatsAppUrl(
                  req.duenoTelefono,
                  buildRequestWhatsAppMessage(
                    req.duenoNombre,
                    req.petNombre,
                    req.texto
                  )
                );

                return (
                  <article
                    key={req.id}
                    className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
                      req.estado === 'Pendiente'
                        ? 'bg-white dark:bg-[#111E27] border-[#E8919E]/60 dark:border-[#7A3540]'
                        : 'bg-white/70 dark:bg-[#0D1820] border-[#C8E6F7] dark:border-[#1F394A]'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#5A707E] dark:text-zinc-400">
                          <span
                            className={`font-semibold ${
                              req.estado === 'Pendiente'
                                ? 'text-[#B04A59] dark:text-[#E8919E]'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {req.estado === 'Pendiente' ? '🟡 Pendiente' : '🟢 Atendido'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{getRequestTypeLabel(req.tipo)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatDateCO(req.fecha)}</span>
                        </div>

                        <h2 className="text-lg font-bold text-[#14181D] dark:text-zinc-50">
                          {getSpeciesEmoji(req.petEspecie)} {req.petNombre} —{' '}
                          <span className="font-normal text-[#4B5E6B] dark:text-zinc-300">
                            {req.duenoNombre}
                          </span>
                        </h2>

                        <p className="text-[#2A3741] dark:text-zinc-200 text-sm sm:text-base">
                          &ldquo;{req.texto}&rdquo;
                        </p>

                        {isConcentradoAction && req.estado === 'Pendiente' && (
                          <p className="text-xs text-[#156996] dark:text-[#75C9F5] font-medium">
                            🥣 Al marcar atendido, se registra la compra de concentrado de hoy y se reinicia la alerta.
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {req.estado === 'Pendiente' && (
                          <button
                            type="button"
                            onClick={() => handleAttend(req)}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            <span>Marcar atendido</span>
                          </button>
                        )}

                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-white dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                        >
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          <span>Responder por WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Pestaña 5: NUEVA MASCOTA */}
      {activeTab === 'nueva' && (
        <section className="max-w-3xl space-y-6" aria-labelledby="nueva-heading">
          <div className="space-y-1">
            <h1
              id="nueva-heading"
              className="text-2xl sm:text-3xl font-bold text-[#14181D] dark:text-zinc-50"
            >
              Registrar <span className="text-[#C95D6D] dark:text-[#E8919E]">nueva mascota</span>
            </h1>
            <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300">
              Crea la historia de vida para que las alertas automáticas empiecen a
              funcionar de inmediato.
            </p>
          </div>

          <form
            onSubmit={handleCreatePet}
            className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-6 sm:p-8 space-y-6"
          >
            {/* Datos de la mascota */}
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#14181D] dark:text-zinc-100">
                🐾 Datos del peludo
              </h2>

              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#D9EEFB] dark:border-[#1E3B4D] bg-[#F5FBFE] dark:bg-[#0D1820] p-4">
                <PetAvatar
                  nombre={newNombre.trim() || 'Nueva mascota'}
                  especie={newEspecie}
                  fotoUrl={newFotoUrl}
                  size="md"
                  onEditClick={() => setIsNewPetPhotoModalOpen(true)}
                />
                <div className="space-y-1 flex-1 min-w-[200px]">
                  <p className="text-sm font-semibold text-[#14181D] dark:text-zinc-100">
                    Foto del peludo (opcional)
                  </p>
                  <p className="text-xs text-[#5A707E] dark:text-zinc-400">
                    Puedes subir una imagen ahora o editarla después en su ficha.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNewPetPhotoModalOpen(true)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-white dark:bg-[#111E27] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-xs font-semibold text-[#156996] dark:text-[#75C9F5] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>{newFotoUrl ? 'Cambiar foto' : 'Agregar foto'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="pet-name"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Nombre de la mascota *
                  </label>
                  <input
                    id="pet-name"
                    type="text"
                    required
                    value={newNombre}
                    onChange={(e) => setNewNombre(e.target.value)}
                    placeholder="Ej. Toby"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="pet-species"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Especie *
                  </label>
                  <select
                    id="pet-species"
                    value={newEspecie}
                    onChange={(e) => setNewEspecie(e.target.value as Species)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  >
                    <option value="Canino">🐶 Canino</option>
                    <option value="Felino">🐱 Felino</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="pet-breed"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Raza *
                  </label>
                  <input
                    id="pet-breed"
                    type="text"
                    required
                    value={newRaza}
                    onChange={(e) => setNewRaza(e.target.value)}
                    placeholder="Ej. Criollo o French Poodle"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="pet-birth"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Fecha de nacimiento *
                  </label>
                  <input
                    id="pet-birth"
                    type="date"
                    required
                    value={newFechaNac}
                    onChange={(e) => setNewFechaNac(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="pet-weight"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Peso actual (kg)
                  </label>
                  <input
                    id="pet-weight"
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={newPesoKg}
                    onChange={(e) => setNewPesoKg(e.target.value)}
                    placeholder="Ej. 8.5"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>
              </div>
            </div>

            {/* Datos del dueño */}
            <div className="space-y-4 pt-5 border-t border-[#E6F4FC] dark:border-[#1E3B4D]">
              <h2 className="text-base font-bold text-[#14181D] dark:text-zinc-100">
                👤 Datos del papá o mamá
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5 sm:col-span-3">
                  <label
                    htmlFor="owner-name"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Nombre completo *
                  </label>
                  <input
                    id="owner-name"
                    type="text"
                    required
                    value={newDuenoNombre}
                    onChange={(e) => setNewDuenoNombre(e.target.value)}
                    placeholder="Ej. Camila Andrea Gómez"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-1">
                  <label
                    htmlFor="owner-doc"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Documento *
                  </label>
                  <input
                    id="owner-doc"
                    type="text"
                    inputMode="numeric"
                    required
                    value={newDuenoDoc}
                    onChange={(e) => setNewDuenoDoc(e.target.value)}
                    placeholder="Ej. 1020304050"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="owner-phone"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Celular / WhatsApp *
                  </label>
                  <input
                    id="owner-phone"
                    type="tel"
                    required
                    value={newDuenoTel}
                    onChange={(e) => setNewDuenoTel(e.target.value)}
                    placeholder="Ej. 315 800 1234"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-3">
                  <label
                    htmlFor="owner-email"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Correo electrónico (para alertas 3 días antes)
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    value={newDuenoCorreo}
                    onChange={(e) => setNewDuenoCorreo(e.target.value)}
                    placeholder="Ej. camila.gomez@ejemplo.co"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>
              </div>
            </div>

            {/* Concentrado */}
            <div className="space-y-4 pt-5 border-t border-[#E6F4FC] dark:border-[#1E3B4D]">
              <h2 className="text-base font-bold text-[#14181D] dark:text-zinc-100">
                🥣 Concentrado habitual
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="food-brand"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Marca y referencia *
                  </label>
                  <input
                    id="food-brand"
                    type="text"
                    required
                    value={newConcMarca}
                    onChange={(e) => setNewConcMarca(e.target.value)}
                    placeholder="Ej. Chunky Adultos Pollo"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="food-kg"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Tamaño del bulto (kg)
                  </label>
                  <input
                    id="food-kg"
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={newConcKg}
                    onChange={(e) => setNewConcKg(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="food-days"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Duración estimada (días)
                  </label>
                  <input
                    id="food-days"
                    type="number"
                    min="5"
                    value={newConcDuracion}
                    onChange={(e) => setNewConcDuracion(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="food-last-date"
                    className="block text-sm font-medium text-[#2A3741] dark:text-zinc-200"
                  >
                    Fecha de última compra
                  </label>
                  <input
                    id="food-last-date"
                    type="date"
                    value={newConcCompra}
                    onChange={(e) => setNewConcCompra(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                  />
                </div>
              </div>
            </div>

            {newPetError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200"
              >
                {newPetError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="submit"
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white font-semibold text-base inline-flex items-center gap-2 transition-colors"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>Guardar nueva mascota</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {selectedPet && (
        <PetPhotoModal
          isOpen={isDetailPhotoModalOpen}
          petNombre={selectedPet.nombre}
          petEspecie={selectedPet.especie}
          currentFotoUrl={selectedPet.fotoUrl}
          onClose={() => setIsDetailPhotoModalOpen(false)}
          onSave={(nextUrl) => {
            onUpdatePetPhoto(selectedPet.id, nextUrl);
            showToast(
              nextUrl
                ? `📸 ¡Foto de ${selectedPet.nombre} actualizada!`
                : `🐾 Se quitó la foto de ${selectedPet.nombre}.`
            );
          }}
        />
      )}

      <PetPhotoModal
        isOpen={isNewPetPhotoModalOpen}
        petNombre={newNombre.trim() || 'nueva mascota'}
        petEspecie={newEspecie}
        currentFotoUrl={newFotoUrl}
        onClose={() => setIsNewPetPhotoModalOpen(false)}
        onSave={(nextUrl) => setNewFotoUrl(nextUrl)}
      />
    </div>
  );
}
