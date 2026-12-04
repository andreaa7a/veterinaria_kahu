import type {
  AlertLevel,
  EventType,
  Pet,
  PetAlert,
  RequestType,
  Species,
  VaccineRecord,
} from '../types';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Convierte una fecha YYYY-MM-DD a un objeto Date en hora local (sin desfases UTC).
 */
export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(y, m - 1, d);
}

/**
 * Formatea una fecha Date local a YYYY-MM-DD.
 */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Fecha de hoy del sistema en formato YYYY-MM-DD.
 */
export function getTodayISO(): string {
  const now = new Date();
  return toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
}

/**
 * Suma días calendario a una fecha ISO.
 */
export function addDaysISO(isoDate: string, days: number): string {
  const base = parseLocalDate(isoDate);
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toISODate(next);
}

/**
 * Suma meses calendario a una fecha ISO, ajustando fin de mes si hace falta.
 */
export function addMonthsISO(isoDate: string, months: number): string {
  const base = parseLocalDate(isoDate);
  const targetMonthIndex = base.getMonth() + months;
  const targetYear = base.getFullYear() + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDayInMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(base.getDate(), maxDayInMonth);
  return toISODate(new Date(targetYear, normalizedMonth, clampedDay));
}

/**
 * Diferencia exacta en días entre una fecha objetivo y la fecha de referencia (por defecto hoy).
 * Negativo = vencido; 0 = vence hoy; Positivo = días faltantes.
 */
export function diffDaysFromReference(
  targetISO: string,
  referenceDate: Date = new Date()
): number {
  const ref = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const target = parseLocalDate(targetISO);
  return Math.round((target.getTime() - ref.getTime()) / MS_PER_DAY);
}

/**
 * Formato colombiano amigable DD/MM/YYYY.
 */
export function formatDateCO(isoDate: string): string {
  if (!isoDate) return 'Sin fecha';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

/**
 * Formato largo legible en español colombiano (ej. "15 de enero de 2018").
 */
export function formatLongDateCO(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  const meses = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  return `${date.getDate()} de ${meses[date.getMonth()]} de ${date.getFullYear()}`;
}

/**
 * Calcula la edad actual en años y meses contra la fecha del sistema.
 */
export function calculatePetAge(
  birthISO: string,
  referenceDate: Date = new Date()
): string {
  const birth = parseLocalDate(birthISO);
  const today = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  if (birth > today) return 'Recién nacido';

  let years = today.getFullYear() - birth.getFullYear();
  let months = today.getMonth() - birth.getMonth();

  if (today.getDate() < birth.getDate()) {
    months -= 1;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const yearLabel = years === 1 ? '1 año' : `${years} años`;
  const monthLabel = months === 1 ? '1 mes' : `${months} meses`;

  if (years === 0 && months === 0) return 'Menos de 1 mes';
  if (years === 0) return monthLabel;
  if (months === 0) return yearLabel;
  return `${yearLabel} y ${monthLabel}`;
}

/**
 * Clasifica un número de días restantes en el semáforo de alertas.
 */
export function classifyDays(diasRestantes: number): {
  nivel: AlertLevel;
  estadoTexto: string;
  detalleTexto: string;
} {
  if (diasRestantes < 0) {
    const abs = Math.abs(diasRestantes);
    return {
      nivel: 'red',
      estadoTexto: 'Vencido',
      detalleTexto: `Vencido hace ${abs} ${abs === 1 ? 'día' : 'días'}`,
    };
  }
  if (diasRestantes <= 7) {
    return {
      nivel: 'yellow',
      estadoTexto: 'Próximo',
      detalleTexto:
        diasRestantes === 0
          ? 'Faltan 0 días (toca hoy)'
          : `Faltan ${diasRestantes} ${diasRestantes === 1 ? 'día' : 'días'}`,
    };
  }
  return {
    nivel: 'green',
    estadoTexto: 'Al día',
    detalleTexto: `Faltan ${diasRestantes} ${diasRestantes === 1 ? 'día' : 'días'}`,
  };
}

/**
 * Obtiene la última aplicación por cada nombre de vacuna (para recalcular alertas al instante
 * conservando el historial completo de aplicaciones).
 */
export function getLatestVaccinesByName(vacunas: VaccineRecord[]): VaccineRecord[] {
  const map = new Map<string, VaccineRecord>();
  for (const vac of vacunas) {
    const key = vac.nombre.trim().toLowerCase();
    const current = map.get(key);
    if (!current || vac.fechaAplicacion > current.fechaAplicacion) {
      map.set(key, vac);
    }
  }
  return Array.from(map.values());
}

/**
 * Calcula todas las alertas activas de una mascota contra la fecha actual del sistema:
 * - Concentrado: última compra + duración estimada (30 días por defecto)
 * - Corte y baño: último corte + 45 días
 * - Desparasitación: última fecha + 3 meses
 * - Cada vacuna: fecha de aplicación + 12 meses
 */
export function computePetAlerts(
  pet: Pet,
  referenceDate: Date = new Date()
): PetAlert[] {
  const alerts: PetAlert[] = [];

  const baseInfo = {
    petId: pet.id,
    petNombre: pet.nombre,
    petEspecie: pet.especie,
    petRaza: pet.raza,
    duenoNombre: pet.dueno.nombre,
    duenoDocumento: pet.dueno.documento,
    duenoTelefono: pet.dueno.telefono,
  };

  // 1. Concentrado
  if (pet.concentrado.ultimaCompra) {
    const duracion = pet.concentrado.duracionDias || 30;
    const fechaObjetivo = addDaysISO(pet.concentrado.ultimaCompra, duracion);
    const diasRestantes = diffDaysFromReference(fechaObjetivo, referenceDate);
    const sem = classifyDays(diasRestantes);
    alerts.push({
      id: `${pet.id}-concentrado`,
      ...baseInfo,
      categoria: 'concentrado',
      cuidado: `Concentrado (${pet.concentrado.marca})`,
      fechaObjetivo,
      diasRestantes,
      ...sem,
    });
  }

  // 2. Corte y baño (+45 días)
  if (pet.ultimoCorteBano) {
    const fechaObjetivo = addDaysISO(pet.ultimoCorteBano, 45);
    const diasRestantes = diffDaysFromReference(fechaObjetivo, referenceDate);
    const sem = classifyDays(diasRestantes);
    alerts.push({
      id: `${pet.id}-corte_bano`,
      ...baseInfo,
      categoria: 'corte_bano',
      cuidado: 'Corte y baño',
      fechaObjetivo,
      diasRestantes,
      ...sem,
    });
  }

  // 3. Desparasitación (+3 meses)
  if (pet.ultimaDesparasitacion) {
    const fechaObjetivo = addMonthsISO(pet.ultimaDesparasitacion, 3);
    const diasRestantes = diffDaysFromReference(fechaObjetivo, referenceDate);
    const sem = classifyDays(diasRestantes);
    alerts.push({
      id: `${pet.id}-desparasitacion`,
      ...baseInfo,
      categoria: 'desparasitacion',
      cuidado: 'Desparasitación',
      fechaObjetivo,
      diasRestantes,
      ...sem,
    });
  }

  // 4. Vacunas (+12 meses sobre la aplicación más reciente de cada tipo)
  const latestVaccines = getLatestVaccinesByName(pet.vacunas);
  for (const vac of latestVaccines) {
    const meses = vac.intervaloMeses ?? 12;
    const fechaObjetivo = addMonthsISO(vac.fechaAplicacion, meses);
    const diasRestantes = diffDaysFromReference(fechaObjetivo, referenceDate);
    const sem = classifyDays(diasRestantes);
    alerts.push({
      id: `${pet.id}-vacuna-${vac.id}`,
      ...baseInfo,
      categoria: 'vacuna',
      cuidado: `Vacuna ${vac.nombre}`,
      fechaObjetivo,
      diasRestantes,
      ...sem,
    });
  }

  // Ordenar por urgencia: menos días restantes primero (más vencidos arriba)
  return alerts.sort((a, b) => a.diasRestantes - b.diasRestantes);
}

/**
 * Devuelve el emoji correspondiente a la especie.
 */
export function getSpeciesEmoji(especie: Species): string {
  return especie === 'Canino' ? '🐶' : '🐱';
}

/**
 * Limpia el número telefónico colombiano para enlaces wa.me/57... y tel:
 */
export function normalizeColombianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('57') && digits.length >= 12) {
    return digits.slice(2);
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const clean = normalizeColombianPhone(phone);
  return `https://wa.me/57${clean}?text=${encodeURIComponent(message)}`;
}

export function buildTelUrl(phone: string): string {
  const clean = normalizeColombianPhone(phone);
  return `tel:+57${clean}`;
}

export function buildAlertWhatsAppMessage(alert: PetAlert): string {
  const primerNombre = alert.duenoNombre.trim().split(/\s+/)[0] || 'hola';
  const fecha = formatDateCO(alert.fechaObjetivo);
  if (alert.nivel === 'red') {
    return `¡Hola ${primerNombre}! Te saludamos con mucho cariño desde la veterinaria KAHU 🐾. Vemos que a ${alert.petNombre} ya se le pasó la fecha de su ${alert.cuidado.toLowerCase()} (era el ${fecha}, ${alert.detalleTexto.toLowerCase()}). ¿Te ayudamos a agendar o enviarte lo que necesites esta semana?`;
  }
  if (alert.nivel === 'yellow') {
    return `¡Hola ${primerNombre}! Te escribimos de KAHU 🐾 para recordarte que a ${alert.petNombre} ya casi le toca su ${alert.cuidado.toLowerCase()} (el ${fecha} · ${alert.detalleTexto.toLowerCase()}). Cuéntanos si quieres apartar turno o pedir su domicilio 💚`;
  }
  return `¡Hola ${primerNombre}! Te saludamos de KAHU 🐾. Todo va súper bien con ${alert.petNombre}; su próximo cuidado de ${alert.cuidado.toLowerCase()} es el ${fecha}. ¡Cualquier cosita nos escribes!`;
}

export function buildRequestWhatsAppMessage(
  duenoNombre: string,
  petNombre: string,
  textoSolicitud: string
): string {
  const primerNombre = duenoNombre.trim().split(/\s+/)[0] || 'hola';
  return `¡Hola ${primerNombre}! Te saludamos de KAHU 🐾. Recibimos tu mensaje sobre ${petNombre}: "${textoSolicitud}". Con mucho gusto te ayudamos con eso, ¿en qué horario te queda mejor?`;
}

export function getEventEmoji(tipo: EventType): string {
  switch (tipo) {
    case 'vacuna':
      return '💉';
    case 'desparasitacion':
      return '🛡️';
    case 'medicamento':
      return '💊';
    case 'corte_bano':
      return '✂️';
    case 'concentrado':
      return '🥣';
    case 'peso':
      return '⚖️';
  }
}

export function getEventLabel(tipo: EventType): string {
  switch (tipo) {
    case 'vacuna':
      return 'Vacuna';
    case 'desparasitacion':
      return 'Desparasitación';
    case 'medicamento':
      return 'Medicamento';
    case 'corte_bano':
      return 'Corte y baño';
    case 'concentrado':
      return 'Compra de concentrado';
    case 'peso':
      return 'Control de peso';
  }
}

export function getRequestTypeLabel(tipo: RequestType): string {
  switch (tipo) {
    case 'pedido_concentrado':
      return 'Pedido de concentrado a domicilio';
    case 'confirmar_compra':
      return 'Confirmación de compra de concentrado';
    case 'cita_bano':
      return 'Solicitud de cita: Baño';
    case 'cita_corte':
      return 'Solicitud de cita: Corte y baño';
    case 'cita_vacuna':
      return 'Solicitud de cita: Vacuna';
    case 'nota_hogar':
      return 'Nota u observación del hogar';
  }
}

export function getLatestWeight(pet: Pet): number | null {
  if (!pet.pesos.length) return null;
  const sorted = [...pet.pesos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return sorted[0].pesoKg;
}

/**
 * Devuelve las alertas importantes cuya fecha está a 3 días o menos (o ya vencidas).
 */
export function getUpcomingEmailAlerts(
  pet: Pet,
  maxDaysAhead: number = 3,
  referenceDate: Date = new Date()
): PetAlert[] {
  return computePetAlerts(pet, referenceDate).filter(
    (alert) => alert.diasRestantes <= maxDaysAhead
  );
}

/**
 * Genera el asunto y cuerpo del correo de alerta en español colombiano.
 */
export function buildAlertEmailContent(
  pet: Pet,
  alert: PetAlert
): { subject: string; body: string } {
  const primerNombre = pet.dueno.nombre.trim().split(/\s+/)[0] || 'hola';
  const fechaLarga = formatLongDateCO(alert.fechaObjetivo);
  const urgenciaTexto =
    alert.diasRestantes < 0
      ? `venció hace ${Math.abs(alert.diasRestantes)} ${
          Math.abs(alert.diasRestantes) === 1 ? 'día' : 'días'
        }`
      : alert.diasRestantes === 0
      ? 'es hoy'
      : `es en ${alert.diasRestantes} ${
          alert.diasRestantes === 1 ? 'día' : 'días'
        }`;

  const subject = `🐾 Recordatorio KAHU: ${alert.cuidado} de ${pet.nombre} (${urgenciaTexto})`;

  const body = [
    `¡Hola, ${primerNombre}! Te saludamos con cariño desde KAHU Centro Veterinario.`,
    '',
    `Te avisamos con anticipación que una fecha importante para ${pet.nombre} está muy cerca:`,
    `• Cuidado: ${alert.cuidado}`,
    `• Fecha programada: ${fechaLarga} (${alert.detalleTexto})`,
    '',
    'Puedes respondernos por WhatsApp al 316 249 2382 o ingresar a tu portal de Papá / Mamá para agendar cita o pedir su concentrado a domicilio.',
    '',
    'Con cariño,',
    'Equipo veterinario KAHU 🐾',
  ].join('\n');

  return { subject, body };
}

export function buildMailtoUrl(
  email: string,
  subject: string,
  body: string
): string {
  return `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;
}
