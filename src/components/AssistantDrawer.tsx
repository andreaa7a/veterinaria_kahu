import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { EventType, Pet, RequestType } from '../types';
import {
  addDaysISO,
  addMonthsISO,
  calculatePetAge,
  computePetAlerts,
  formatDateCO,
  getLatestWeight,
  getSpeciesEmoji,
  getTodayISO,
} from '../utils/datesAndAlerts';

export interface AssistantRegisterEventPayload {
  tipo: EventType;
  fecha: string;
  detalle: string;
  pesoKg?: number;
  duracionDias?: number;
}

export interface AssistantCreateRequestPayload {
  pet: Pet;
  tipo: RequestType;
  texto: string;
}

interface AssistantDrawerProps {
  role: 'vet' | 'owner';
  visiblePets: Pet[];
  onRegisterEvent: (
    petId: string,
    payload: AssistantRegisterEventPayload
  ) => void;
  onCreateRequest: (payload: AssistantCreateRequestPayload) => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  confirmationText?: string;
  errorText?: string;
  timestamp: string;
}

interface ServerFunctionCall {
  name: 'registerEvent' | 'createOwnerRequest';
  args: Record<string, unknown>;
}

function normalizeStr(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function findPetByName(petName: string, list: Pet[]): Pet | undefined {
  const needle = normalizeStr(petName);
  if (!needle) return undefined;
  return (
    list.find((p) => normalizeStr(p.nombre) === needle) ||
    list.find(
      (p) =>
        normalizeStr(p.nombre).includes(needle) ||
        needle.includes(normalizeStr(p.nombre))
    )
  );
}

function formatCurrentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

export function AssistantDrawer({
  role,
  visiblePets,
  onRegisterEvent,
  onCreateRequest,
}: AssistantDrawerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const primaryPetName = visiblePets[0]?.nombre || 'Kenay';

  const suggestionChips = useMemo(() => {
    if (role === 'vet') {
      return [
        '¿A quién llamo hoy?',
        'Registrar vacuna',
        `¿Cuándo toca el próximo baño de ${primaryPetName}?`,
        `${primaryPetName} pesó 9.5 kg hoy`,
      ];
    }
    return [
      `¿Cuándo toca el próximo baño de ${primaryPetName}?`,
      'Pedir concentrado a domicilio',
      `¿Cuándo toca la próxima desparasitación de ${primaryPetName}?`,
      'Quiero agendar cita de vacuna',
    ];
  }, [role, primaryPetName]);

  // Desplazamiento automático al último mensaje
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Enfocar campo de texto al abrir y soportar tecla Escape
  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Resumen JSON de las mascotas visibles con alertas al día de hoy
  const buildPetsContextPayload = () => {
    return visiblePets.map((pet) => ({
      id: pet.id,
      nombre: pet.nombre,
      especie: pet.especie,
      raza: pet.raza,
      edad: calculatePetAge(pet.fechaNacimiento),
      duenoNombre: pet.dueno.nombre,
      duenoTelefono: role === 'vet' ? pet.dueno.telefono : undefined,
      concentrado: pet.concentrado,
      ultimoCorteBano: pet.ultimoCorteBano,
      ultimaDesparasitacion: pet.ultimaDesparasitacion,
      vacunas: pet.vacunas.map((v) => ({
        nombre: v.nombre,
        fechaAplicacion: v.fechaAplicacion,
        ...(role === 'vet' && v.lote ? { lote: v.lote } : {}),
      })),
      pesoActualKg: getLatestWeight(pet),
      alertas: computePetAlerts(pet).map((a) => ({
        cuidado: a.cuidado,
        categoria: a.categoria,
        fechaObjetivo: a.fechaObjetivo,
        diasRestantes: a.diasRestantes,
        nivel: a.nivel,
        estadoTexto: a.estadoTexto,
        detalleTexto: a.detalleTexto,
      })),
    }));
  };

  const executeValidatedFunctionCall = (
    fnCall: ServerFunctionCall
  ): string | undefined => {
    const todayISO = getTodayISO();

    if (fnCall.name === 'registerEvent' && role === 'vet') {
      const petName = String(fnCall.args.petName || '');
      const eventTypeRaw = String(fnCall.args.eventType || '');
      const date = String(fnCall.args.date || todayISO);
      const detail = String(fnCall.args.detail || '').trim();
      const durationDays =
        typeof fnCall.args.durationDays === 'number'
          ? fnCall.args.durationDays
          : undefined;

      const targetPet = findPetByName(petName, visiblePets);
      if (!targetPet) {
        return undefined;
      }

      const dateLabel =
        date === todayISO ? 'hoy' : formatDateCO(date);

      if (eventTypeRaw === 'vacuna') {
        onRegisterEvent(targetPet.id, {
          tipo: 'vacuna',
          fecha: date,
          detalle: detail,
        });
        const nextDate = formatDateCO(addMonthsISO(date, 12));
        return `✅ Vacuna ${detail} registrada para ${targetPet.nombre} (${dateLabel}). Próximo refuerzo: ${nextDate}`;
      }

      if (eventTypeRaw === 'desparasitacion') {
        onRegisterEvent(targetPet.id, {
          tipo: 'desparasitacion',
          fecha: date,
          detalle: detail || 'Desparasitación de rutina',
        });
        const nextDate = formatDateCO(addMonthsISO(date, 3));
        return `✅ Desparasitación registrada para ${targetPet.nombre} (${dateLabel}). Próxima dosis: ${nextDate}`;
      }

      if (eventTypeRaw === 'corte_bano') {
        onRegisterEvent(targetPet.id, {
          tipo: 'corte_bano',
          fecha: date,
          detalle: detail || 'Corte y baño completo',
        });
        const nextDate = formatDateCO(addDaysISO(date, 45));
        return `✅ Corte y baño registrado para ${targetPet.nombre} (${dateLabel}). Próximo turno: ${nextDate}`;
      }

      if (eventTypeRaw === 'compra_concentrado') {
        const effectiveDuration =
          durationDays || targetPet.concentrado.duracionDias || 30;
        onRegisterEvent(targetPet.id, {
          tipo: 'concentrado',
          fecha: date,
          detalle: detail || `${targetPet.concentrado.marca}`,
          duracionDias: effectiveDuration,
        });
        const nextDate = formatDateCO(addDaysISO(date, effectiveDuration));
        return `✅ Compra de concentrado (${detail}) registrada para ${targetPet.nombre} (${dateLabel}). Próxima alerta: ${nextDate}`;
      }

      if (eventTypeRaw === 'peso') {
        const numericMatch = detail.replace(',', '.').match(/\d+(\.\d+)?/);
        const pesoKg = numericMatch ? parseFloat(numericMatch[0]) : undefined;
        if (!pesoKg || pesoKg <= 0) {
          return undefined;
        }
        onRegisterEvent(targetPet.id, {
          tipo: 'peso',
          fecha: date,
          detalle: `${pesoKg} kg · Registro por asistente`,
          pesoKg,
        });
        return `✅ Peso ${pesoKg} kg registrado para ${targetPet.nombre} (${dateLabel}).`;
      }
    }

    if (fnCall.name === 'createOwnerRequest' && role === 'owner') {
      const petName = String(fnCall.args.petName || '');
      const typeRaw = String(fnCall.args.type || '');
      const rawText = String(fnCall.args.text || '').trim();
      const preferredDate =
        typeof fnCall.args.preferredDate === 'string'
          ? fnCall.args.preferredDate
          : undefined;

      const targetPet =
        findPetByName(petName, visiblePets) ||
        (visiblePets.length === 1 ? visiblePets[0] : undefined);
      if (!targetPet) {
        return undefined;
      }

      let mappedType: RequestType = 'nota_hogar';
      if (typeRaw === 'pedido_concentrado') mappedType = 'pedido_concentrado';
      else if (typeRaw === 'compra_confirmada') mappedType = 'confirmar_compra';
      else if (typeRaw === 'cita') {
        const lower = normalizeStr(rawText);
        if (lower.includes('vacuna')) mappedType = 'cita_vacuna';
        else if (lower.includes('corte')) mappedType = 'cita_corte';
        else mappedType = 'cita_bano';
      }

      const finalText = preferredDate
        ? `${rawText} (Fecha preferida: ${formatDateCO(preferredDate)})`
        : rawText;

      onCreateRequest({
        pet: targetPet,
        tipo: mappedType,
        texto: finalText,
      });

      return `✅ Solicitud enviada para ${targetPet.nombre}: "${finalText}". La clínica ya la recibió.`;
    }

    return undefined;
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender: 'user',
      text: trimmed,
      timestamp: formatCurrentTime(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputValue('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          todayISO: getTodayISO(),
          petsContext: buildPetsContextPayload(),
          messages: nextHistory.map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            text: m.confirmationText ? `${m.text}\n${m.confirmationText}` : m.text,
          })),
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        text?: string;
        functionCall?: ServerFunctionCall | null;
        error?: string;
        status?: number;
      };

      if (!response.ok) {
        const statusCode = data.status || response.status;
        const rawErr = data.error || `Error HTTP ${response.status}`;

        let friendlyError: string;
        if (statusCode === 503 || rawErr.includes('503')) {
          friendlyError =
            'El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.';
        } else if (statusCode === 429 || rawErr.includes('429')) {
          friendlyError =
            'He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.';
        } else {
          friendlyError = rawErr;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            sender: 'assistant',
            text: '',
            errorText: friendlyError,
            timestamp: formatCurrentTime(),
          },
        ]);
        return;
      }

      let confirmationText: string | undefined;
      if (data.functionCall) {
        confirmationText = executeValidatedFunctionCall(data.functionCall);
      }

      const replyText =
        (data.text || '').trim() ||
        (confirmationText
          ? '¡Listo! Ya quedó registrado en el sistema.'
          : '¿En qué más te puedo ayudar hoy?');

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          sender: 'assistant',
          text: replyText,
          confirmationText,
          timestamp: formatCurrentTime(),
        },
      ]);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Error de conexión con el servidor del asistente.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: '',
          errorText: message,
          timestamp: formatCurrentTime(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  return (
    <>
      {/* Botón flotante para abrir el asistente en ambas vistas */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Abrir asistente inteligente KAHU"
        className="no-print fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 min-h-[48px] px-4 sm:px-5 py-3 rounded-2xl bg-[#14181D] hover:bg-[#262D35] dark:bg-[#1D82B8] dark:hover:bg-[#156996] text-white font-display font-bold text-sm sm:text-base shadow-lg shadow-[#14181D]/20 border border-[#A9DFFA]/45 inline-flex items-center gap-2 transition-transform hover:-translate-y-0.5 active:translate-y-0"
      >
        <span aria-hidden="true">🐾</span>
        <span>Asistente</span>
      </button>

      {/* Panel lateral (Drawer) */}
      <AnimatePresence>
        {isOpen && (
          <div
            className="no-print fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-labelledby="assistant-drawer-title"
          >
            {/* Fondo atenuado */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-[#0A1319]/45 backdrop-blur-xs"
            />

            {/* Contenedor del panel */}
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative w-full sm:max-w-md h-full bg-[#F5FBFE] dark:bg-[#0D1820] border-l border-[#C8E6F7] dark:border-[#1E3B4D] shadow-2xl flex flex-col z-10"
            >
              {/* Encabezado del panel */}
              <div className="px-5 py-4 border-b border-[#C8E6F7] dark:border-[#1E3B4D] bg-white/95 dark:bg-[#111E27]/95 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className="w-4 h-4 text-[#1D82B8] dark:text-[#75C9F5] shrink-0"
                      aria-hidden="true"
                    />
                    <h2
                      id="assistant-drawer-title"
                      className="text-base sm:text-lg font-display font-bold text-[#14181D] dark:text-zinc-50 truncate"
                    >
                      🐾 Asistente KAHU
                    </h2>
                  </div>
                  <p className="text-xs text-[#4B5E6B] dark:text-zinc-300 mt-0.5">
                    {role === 'vet'
                      ? 'Modo Veterinaria · Consultas y registro rápido'
                      : 'Modo Papá / Mamá · Consultas y solicitudes'}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {messages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setMessages([])}
                      title="Limpiar conversación"
                      aria-label="Limpiar conversación"
                      className="min-h-[38px] min-w-[38px] rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#4B5E6B] dark:text-zinc-300 inline-flex items-center justify-center transition-colors"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Cerrar asistente"
                    className="min-h-[38px] min-w-[38px] rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 inline-flex items-center justify-center transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Zona de mensajes */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
                {/* Mensaje de bienvenida y contexto visible */}
                <div className="rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-4 space-y-2.5 text-sm">
                  <p className="font-semibold text-[#14181D] dark:text-zinc-100">
                    ¡Hola! 👋 Soy tu asistente de KAHU Centro Veterinario.
                  </p>
                  <p className="text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300 leading-relaxed">
                    {role === 'vet'
                      ? 'Puedo decirte a quién llamar hoy, revisar alertas o registrar vacunas, baños, desparasitaciones, compras de concentrado y peso con lenguaje natural.'
                      : 'Puedo contarte cuándo le toca su próximo cuidado a tu peludo y ayudarte a pedir concentrado, agendar citas o enviar notas a la clínica.'}
                  </p>
                  {visiblePets.length > 0 && (
                    <p className="text-xs text-[#156996] dark:text-[#75C9F5]">
                      Mascotas en contexto:{' '}
                      {visiblePets
                        .map((p) => `${getSpeciesEmoji(p.especie)} ${p.nombre}`)
                        .join(', ')}
                    </p>
                  )}
                </div>

                {/* Chips de sugerencias al abrir */}
                {messages.length === 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#5A707E] dark:text-zinc-400">
                      Sugerencias rápidas:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {suggestionChips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => void sendMessage(chip)}
                          className="text-left min-h-[36px] px-3 py-1.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-white dark:bg-[#111E27] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-xs font-medium text-[#156996] dark:text-[#75C9F5] transition-colors"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Historial de mensajes */}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    {msg.errorText ? (
                      <div
                        role="alert"
                        className="max-w-[90%] rounded-2xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-xs sm:text-sm text-red-900 dark:text-red-200 space-y-1"
                      >
                        <p className="font-semibold inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>No se pudo completar la consulta</span>
                        </p>
                        <p className="leading-relaxed break-words">{msg.errorText}</p>
                      </div>
                    ) : (
                      <div
                        className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-2.5 ${
                          msg.sender === 'user'
                            ? 'bg-[#1D82B8] text-white'
                            : 'bg-white dark:bg-[#111E27] border border-[#C8E6F7] dark:border-[#1F394A] text-[#14181D] dark:text-zinc-100'
                        }`}
                      >
                        {msg.text && (
                          <p className="whitespace-pre-line">{msg.text}</p>
                        )}

                        {msg.confirmationText && (
                          <div className="rounded-xl border border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-2.5 text-xs sm:text-sm font-medium text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{msg.confirmationText}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <span className="mt-1 px-1 text-[10px] text-[#637B8A] dark:text-zinc-500 tabular-nums">
                      {msg.timestamp}
                    </span>
                  </div>
                ))}

                {/* Indicador visual "escribiendo..." */}
                {isLoading && (
                  <div className="flex items-start">
                    <div
                      aria-live="polite"
                      className="rounded-2xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] px-4 py-3 text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300 inline-flex items-center gap-2"
                    >
                      <span>escribiendo</span>
                      <span className="inline-flex items-center gap-1" aria-hidden="true">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D82B8] dark:bg-[#75C9F5] animate-bounce [animation-delay:-0.2s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D82B8] dark:bg-[#75C9F5] animate-bounce [animation-delay:-0.1s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1D82B8] dark:bg-[#75C9F5] animate-bounce" />
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Barra de entrada */}
              <form
                onSubmit={handleSubmit}
                className="p-3.5 sm:p-4 border-t border-[#C8E6F7] dark:border-[#1E3B4D] bg-white dark:bg-[#111E27] flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  disabled={isLoading}
                  placeholder={
                    role === 'vet'
                      ? 'Ej. Le apliqué Rabia a Kenay hoy...'
                      : 'Ej. Quiero pedir concentrado a domicilio...'
                  }
                  aria-label="Escribe tu mensaje para el asistente"
                  className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 placeholder:text-[#7A94A3] dark:placeholder:text-zinc-500 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isLoading || !inputValue.trim()}
                  aria-label="Enviar mensaje"
                  className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-[#14181D] hover:bg-[#262D35] dark:bg-[#1D82B8] dark:hover:bg-[#156996] disabled:opacity-50 text-white inline-flex items-center justify-center transition-colors shrink-0"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
