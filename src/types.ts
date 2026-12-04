/**
 * Tipos principales de la aplicación veterinaria "KAHU".
 * Todo el modelo está pensado para persistirse fácilmente en localStorage
 * y escalar a más mascotas sin acoplarse a un backend.
 */

export type Species = 'Canino' | 'Felino';

export interface Owner {
  nombre: string;
  documento: string;
  telefono: string;
  correo?: string;
  alertasCorreoActivo?: boolean;
}

export interface ConcentradoInfo {
  marca: string;
  pesoBultoKg: number;
  ultimaCompra: string; // Formato ISO YYYY-MM-DD
  duracionDias: number; // Por defecto 30 días
}

export interface VaccineRecord {
  id: string;
  nombre: string;
  fechaAplicacion: string; // Formato ISO YYYY-MM-DD
  intervaloMeses?: number; // Por defecto 12 meses
  lote?: string; // Control interno de lote en la veterinaria
}

export interface MedicationRecord {
  id: string;
  nombre: string;
  dosis: string;
  frecuencia?: string;
  fechaInicio: string; // Formato ISO YYYY-MM-DD
  duracionDias?: number;
  observacion?: string;
}

export interface WeightRecord {
  id: string;
  fecha: string; // Formato ISO YYYY-MM-DD
  pesoKg: number;
  nota?: string;
}

export type EventType =
  | 'vacuna'
  | 'desparasitacion'
  | 'medicamento'
  | 'corte_bano'
  | 'concentrado'
  | 'peso';

export interface HistoryEvent {
  id: string;
  tipo: EventType;
  fecha: string; // Formato ISO YYYY-MM-DD
  detalle: string;
}

export interface Pet {
  id: string;
  nombre: string;
  especie: Species;
  raza: string;
  fechaNacimiento: string; // Formato ISO YYYY-MM-DD
  fotoUrl?: string;
  dueno: Owner;
  concentrado: ConcentradoInfo;
  ultimoCorteBano: string; // Formato ISO YYYY-MM-DD
  ultimaDesparasitacion: string; // Formato ISO YYYY-MM-DD
  vacunas: VaccineRecord[];
  medicamentos: MedicationRecord[];
  pesos: WeightRecord[];
  historial: HistoryEvent[];
}

export type RequestType =
  | 'pedido_concentrado'
  | 'confirmar_compra'
  | 'cita_bano'
  | 'cita_corte'
  | 'cita_vacuna'
  | 'nota_hogar';

export type RequestStatus = 'Pendiente' | 'Atendido';

export interface CareRequest {
  id: string;
  petId: string;
  petNombre: string;
  petEspecie: Species;
  duenoNombre: string;
  duenoDocumento: string;
  duenoTelefono: string;
  tipo: RequestType;
  texto: string;
  fecha: string; // Formato ISO YYYY-MM-DD
  estado: RequestStatus;
  fechaAtencion?: string;
}

export interface EmailAlertLog {
  id: string;
  petId: string;
  petNombre: string;
  duenoDocumento: string;
  correoDestino: string;
  alertaId: string;
  cuidado: string;
  fechaObjetivo: string; // Formato ISO YYYY-MM-DD
  diasRestantes: number;
  asunto: string;
  cuerpo: string;
  fechaEnvio: string; // Formato ISO YYYY-MM-DD
  horaEnvio: string; // HH:mm
  modo: 'automatico' | 'manual';
}

export type AlertLevel = 'red' | 'yellow' | 'green';

export type AlertCategory =
  | 'vacuna'
  | 'desparasitacion'
  | 'corte_bano'
  | 'concentrado';

export interface PetAlert {
  id: string;
  petId: string;
  petNombre: string;
  petEspecie: Species;
  petRaza: string;
  duenoNombre: string;
  duenoDocumento: string;
  duenoTelefono: string;
  categoria: AlertCategory;
  cuidado: string;
  fechaObjetivo: string; // Formato ISO YYYY-MM-DD
  diasRestantes: number; // Negativo si está vencido
  nivel: AlertLevel;
  estadoTexto: string; // "Vencido" | "Próximo" | "Al día"
  detalleTexto: string; // "Vencido hace X días" | "Faltan X días" | etc.
}

export type UserSession =
  | { role: 'guest' }
  | { role: 'owner'; documento: string }
  | { role: 'admin' };
