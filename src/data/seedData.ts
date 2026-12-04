import type { CareRequest, EmailAlertLog, Pet } from '../types';

export const PETS_STORAGE_KEY = 'dejando_huella_pets_v1';
export const REQUESTS_STORAGE_KEY = 'dejando_huella_requests_v1';
export const EMAIL_LOGS_STORAGE_KEY = 'dejando_huella_email_logs_v1';

/**
 * Datos ficticios de demostración para iniciar "KAHU".
 * Incluye a Kenay (con vacuna de Rabia vencida para llamar urgente y nota inicial en Pedidos)
 * y a Luna (con alertas en verde y amarillo).
 */
export const INITIAL_PETS: Pet[] = [
  {
    id: 'pet-kenay',
    nombre: 'Kenay',
    especie: 'Canino',
    raza: 'Mestizo (Criollo)',
    fechaNacimiento: '2018-01-15',
    fotoUrl: '/src/assets/images/pet_kenay_criollo_1795929422314.jpg',
    dueno: {
      nombre: 'Jheyson Eduardo Galvis Valencia',
      documento: '123456789',
      telefono: '316 249 2382',
      correo: 'jheyson.galvis@ejemplo.co',
      alertasCorreoActivo: true,
    },
    concentrado: {
      marca: 'Ringo Raza pequeña',
      pesoBultoKg: 8,
      ultimaCompra: '2026-11-01',
      duracionDias: 30,
    },
    ultimoCorteBano: '2026-11-25',
    ultimaDesparasitacion: '2026-09-15',
    vacunas: [
      {
        id: 'vac-kenay-pentavalente',
        nombre: 'Pentavalente',
        fechaAplicacion: '2025-06-15',
        intervaloMeses: 12,
        lote: 'LOT-PV25-084',
      },
      {
        id: 'vac-kenay-rabia',
        nombre: 'Rabia',
        fechaAplicacion: '2025-11-20',
        intervaloMeses: 12,
        lote: 'LOT-RB25-412',
      },
    ],
    medicamentos: [
      {
        id: 'med-kenay-1',
        nombre: 'Apoquel 5.4 mg',
        dosis: '1/2 tableta',
        frecuencia: 'Cada 24 horas',
        fechaInicio: '2026-11-18',
        duracionDias: 14,
        observacion: 'Control de picazón estacional en patitas',
      },
      {
        id: 'med-kenay-2',
        nombre: 'Meloxicam 1.5 mg/ml',
        dosis: '0.6 ml oral',
        frecuencia: 'Cada 24 horas',
        fechaInicio: '2026-09-16',
        duracionDias: 5,
        observacion: 'Analgésico articular de control',
      },
    ],
    pesos: [
      {
        id: 'peso-kenay-1',
        fecha: '2026-09-15',
        pesoKg: 9.4,
        nota: 'Control de rutina',
      },
      {
        id: 'peso-kenay-2',
        fecha: '2026-11-25',
        pesoKg: 9.6,
        nota: 'Pesaje en jornada de baño',
      },
    ],
    historial: [
      {
        id: 'hist-kenay-1',
        tipo: 'corte_bano',
        fecha: '2026-11-25',
        detalle: 'Corte y baño completo · pelaje limpio y sin nudos',
      },
      {
        id: 'hist-kenay-2',
        tipo: 'peso',
        fecha: '2026-11-25',
        detalle: '9.6 kg · Pesaje en jornada de baño',
      },
      {
        id: 'hist-kenay-med-1',
        tipo: 'medicamento',
        fecha: '2026-11-18',
        detalle: 'Apoquel 5.4 mg · 1/2 tableta cada 24 horas (14 días) · Control de picazón estacional en patitas',
      },
      {
        id: 'hist-kenay-3',
        tipo: 'concentrado',
        fecha: '2026-11-01',
        detalle: 'Ringo Raza pequeña · bulto de 8 kg (duración 30 días)',
      },
      {
        id: 'hist-kenay-med-2',
        tipo: 'medicamento',
        fecha: '2026-09-16',
        detalle: 'Meloxicam 1.5 mg/ml · 0.6 ml oral cada 24 horas (5 días) · Analgésico articular de control',
      },
      {
        id: 'hist-kenay-4',
        tipo: 'desparasitacion',
        fecha: '2026-09-15',
        detalle: 'Desparasitación interna trimestral (Drontal Plus)',
      },
      {
        id: 'hist-kenay-4b',
        tipo: 'desparasitacion',
        fecha: '2026-06-15',
        detalle: 'Desparasitación interna de control semestral',
      },
      {
        id: 'hist-kenay-5',
        tipo: 'vacuna',
        fecha: '2025-11-20',
        detalle: 'Vacuna Rabia · Lote LOT-RB25-412 · refuerzo anual',
      },
      {
        id: 'hist-kenay-6',
        tipo: 'vacuna',
        fecha: '2025-06-15',
        detalle: 'Vacuna Pentavalente · Lote LOT-PV25-084 · refuerzo anual',
      },
    ],
  },
  {
    id: 'pet-luna',
    nombre: 'Luna',
    especie: 'Felino',
    raza: 'Criolla',
    fechaNacimiento: '2023-03-10',
    fotoUrl: '/src/assets/images/pet_luna_gata_1795929424414.jpg',
    dueno: {
      nombre: 'María Fernanda Ríos',
      documento: '987654321',
      telefono: '310 555 0101',
      correo: 'maria.rios@ejemplo.co',
      alertasCorreoActivo: true,
    },
    concentrado: {
      marca: 'Gatsy',
      pesoBultoKg: 4,
      ultimaCompra: '2026-11-02',
      duracionDias: 30,
    },
    ultimoCorteBano: '2026-11-10',
    ultimaDesparasitacion: '2026-09-03',
    vacunas: [
      {
        id: 'vac-luna-triple',
        nombre: 'Triple Felina',
        fechaAplicacion: '2026-05-20',
        intervaloMeses: 12,
        lote: 'LOT-TF26-119',
      },
      {
        id: 'vac-luna-rabia',
        nombre: 'Rabia',
        fechaAplicacion: '2026-05-20',
        intervaloMeses: 12,
        lote: 'LOT-RB26-205',
      },
    ],
    medicamentos: [
      {
        id: 'med-luna-1',
        nombre: 'Gotas óticas Otoclean',
        dosis: '2 gotas en cada oído',
        frecuencia: 'Cada 12 horas',
        fechaInicio: '2026-10-12',
        duracionDias: 7,
        observacion: 'Limpieza preventiva de conducto auditivo',
      },
    ],
    pesos: [
      {
        id: 'peso-luna-1',
        fecha: '2026-09-03',
        pesoKg: 4.1,
        nota: 'Control general',
      },
      {
        id: 'peso-luna-2',
        fecha: '2026-11-10',
        pesoKg: 4.2,
        nota: 'Peso estable',
      },
    ],
    historial: [
      {
        id: 'hist-luna-1',
        tipo: 'corte_bano',
        fecha: '2026-11-10',
        detalle: 'Baño relajante y corte de puntas de uñas',
      },
      {
        id: 'hist-luna-2',
        tipo: 'concentrado',
        fecha: '2026-11-02',
        detalle: 'Gatsy · bulto de 4 kg (duración 30 días)',
      },
      {
        id: 'hist-luna-med-1',
        tipo: 'medicamento',
        fecha: '2026-10-12',
        detalle: 'Gotas óticas Otoclean · 2 gotas en cada oído cada 12 horas (7 días)',
      },
      {
        id: 'hist-luna-3',
        tipo: 'desparasitacion',
        fecha: '2026-09-03',
        detalle: 'Desparasitación oral felina (Milbemax)',
      },
      {
        id: 'hist-luna-4',
        tipo: 'vacuna',
        fecha: '2026-05-20',
        detalle: 'Vacuna Triple Felina (Lote LOT-TF26-119) y Rabia (Lote LOT-RB26-205)',
      },
    ],
  },
];

export const INITIAL_REQUESTS: CareRequest[] = [
  {
    id: 'req-kenay-1',
    petId: 'pet-kenay',
    petNombre: 'Kenay',
    petEspecie: 'Canino',
    duenoNombre: 'Jheyson Eduardo Galvis Valencia',
    duenoDocumento: '123456789',
    duenoTelefono: '316 249 2382',
    tipo: 'nota_hogar',
    texto: 'Kenay se terminó el concentrado antes de tiempo',
    fecha: '2026-11-27',
    estado: 'Pendiente',
  },
];

function normalizePet(pet: Pet): Pet {
  const seedMatch = INITIAL_PETS.find((s) => s.id === pet.id);
  return {
    ...pet,
    dueno: {
      ...pet.dueno,
      correo: pet.dueno?.correo ?? seedMatch?.dueno.correo ?? '',
      alertasCorreoActivo:
        pet.dueno?.alertasCorreoActivo ?? seedMatch?.dueno.alertasCorreoActivo ?? true,
    },
    medicamentos: Array.isArray(pet.medicamentos)
      ? pet.medicamentos
      : seedMatch?.medicamentos ?? [],
    vacunas: Array.isArray(pet.vacunas) ? pet.vacunas : [],
    pesos: Array.isArray(pet.pesos) ? pet.pesos : [],
    historial: Array.isArray(pet.historial) ? pet.historial : [],
  };
}

export function loadPetsFromStorage(): Pet[] {
  try {
    const raw = localStorage.getItem(PETS_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(PETS_STORAGE_KEY, JSON.stringify(INITIAL_PETS));
      return INITIAL_PETS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(normalizePet);
    }
    return INITIAL_PETS;
  } catch {
    return INITIAL_PETS;
  }
}

export function loadRequestsFromStorage(): CareRequest[] {
  try {
    const raw = localStorage.getItem(REQUESTS_STORAGE_KEY);
    if (raw === null) {
      localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(INITIAL_REQUESTS));
      return INITIAL_REQUESTS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return INITIAL_REQUESTS;
  } catch {
    return INITIAL_REQUESTS;
  }
}

export function loadEmailLogsFromStorage(): EmailAlertLog[] {
  try {
    const raw = localStorage.getItem(EMAIL_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePetsToStorage(pets: Pet[]): void {
  try {
    localStorage.setItem(PETS_STORAGE_KEY, JSON.stringify(pets));
  } catch {
    // Ignorar error si almacenamiento está lleno
  }
}

export function saveRequestsToStorage(requests: CareRequest[]): void {
  try {
    localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(requests));
  } catch {
    // Ignorar error si almacenamiento está lleno
  }
}

export function saveEmailLogsToStorage(logs: EmailAlertLog[]): void {
  try {
    localStorage.setItem(EMAIL_LOGS_STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // Ignorar error si almacenamiento está lleno
  }
}
