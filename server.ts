import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type Content,
  type FunctionDeclaration,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Lista priorizada de modelos activos en AI Studio (cascada de fallback)
const MODEL_CASCADE = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
];

const RETRYABLE_STATUS_CODES = new Set([429, 503, 404]);

type AssistantRole = 'vet' | 'owner';

interface IncomingMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface PetAlertSummary {
  cuidado: string;
  categoria: string;
  fechaObjetivo: string;
  diasRestantes: number;
  nivel: string;
  estadoTexto: string;
  detalleTexto: string;
}

interface PetContextSummary {
  id: string;
  nombre: string;
  especie: string;
  raza: string;
  edad: string;
  duenoNombre: string;
  duenoTelefono?: string;
  concentrado: {
    marca: string;
    pesoBultoKg: number;
    ultimaCompra: string;
    duracionDias: number;
  };
  ultimoCorteBano: string;
  ultimaDesparasitacion: string;
  vacunas: Array<{
    nombre: string;
    fechaAplicacion: string;
    lote?: string;
  }>;
  pesoActualKg: number | null;
  alertas: PetAlertSummary[];
}

interface ValidatedFunctionCall {
  name: 'registerEvent' | 'createOwnerRequest';
  args: Record<string, unknown>;
}

const registerEventFunctionDeclaration: FunctionDeclaration = {
  name: 'registerEvent',
  description:
    'Registra un nuevo evento o cuidado médico/rutinario en la ficha de una mascota (solo disponible para la veterinaria).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      petName: {
        type: Type.STRING,
        description: 'Nombre exacto de la mascota registrada (ej. Kenay, Luna).',
      },
      eventType: {
        type: Type.STRING,
        enum: [
          'vacuna',
          'desparasitacion',
          'corte_bano',
          'compra_concentrado',
          'peso',
        ],
        description:
          'Tipo de cuidado a registrar: vacuna, desparasitacion, corte_bano, compra_concentrado o peso.',
      },
      date: {
        type: Type.STRING,
        description:
          'Fecha del evento en formato estricto YYYY-MM-DD, resolviendo hoy, ayer o días de la semana según la fecha actual.',
      },
      detail: {
        type: Type.STRING,
        description:
          'Detalle principal: nombre de la vacuna (ej. Rabia), marca/tamaño del concentrado (ej. Ringo 8 kg), peso en kg (ej. 9.5 kg) o nota breve.',
      },
      durationDays: {
        type: Type.NUMBER,
        description:
          'Duración estimada en días del bulto (opcional, usar únicamente cuando eventType sea compra_concentrado).',
      },
    },
    required: ['petName', 'eventType', 'date', 'detail'],
  },
};

const createOwnerRequestFunctionDeclaration: FunctionDeclaration = {
  name: 'createOwnerRequest',
  description:
    'Crea una solicitud o nota del papá/mamá hacia la clínica veterinaria (pedido de concentrado, confirmación de compra, cita o nota del hogar).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      petName: {
        type: Type.STRING,
        description: 'Nombre de la mascota del papá o mamá.',
      },
      type: {
        type: Type.STRING,
        enum: ['pedido_concentrado', 'compra_confirmada', 'cita', 'nota'],
        description:
          'Tipo de solicitud: pedido_concentrado, compra_confirmada, cita o nota.',
      },
      text: {
        type: Type.STRING,
        description:
          'Descripción amable y clara del pedido, cita o observación del hogar.',
      },
      preferredDate: {
        type: Type.STRING,
        description:
          'Fecha preferida opcional en formato YYYY-MM-DD si el dueño la menciona.',
      },
    },
    required: ['petName', 'type', 'text'],
  },
};

function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map((n) => Number(n));
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function findMatchingPet(
  petName: string,
  petsContext: PetContextSummary[]
): PetContextSummary | null {
  const needle = normalizeText(petName);
  if (!needle) return null;
  const exact = petsContext.find((p) => normalizeText(p.nombre) === needle);
  if (exact) return exact;
  return (
    petsContext.find(
      (p) =>
        normalizeText(p.nombre).includes(needle) ||
        needle.includes(normalizeText(p.nombre))
    ) || null
  );
}

function validateFunctionCall(
  fnName: string,
  rawArgs: Record<string, unknown> | undefined,
  role: AssistantRole,
  petsContext: PetContextSummary[]
): { valid: true; call: ValidatedFunctionCall } | { valid: false; reason: string } {
  const args = rawArgs ?? {};

  if (fnName === 'registerEvent') {
    if (role !== 'vet') {
      return {
        valid: false,
        reason:
          'Solo el equipo de la veterinaria puede registrar cuidados clínicos o modificar fechas en la ficha.',
      };
    }

    const petNameRaw = typeof args.petName === 'string' ? args.petName.trim() : '';
    const matchedPet = findMatchingPet(petNameRaw, petsContext);
    if (!matchedPet) {
      const available = petsContext.map((p) => p.nombre).join(', ');
      return {
        valid: false,
        reason: available
          ? `No encontré esa mascota en el sistema. ¿Te refieres a alguna de estas: ${available}?`
          : 'Aún no hay mascotas registradas para poder guardar el cuidado.',
      };
    }

    const allowedEvents = new Set([
      'vacuna',
      'desparasitacion',
      'corte_bano',
      'compra_concentrado',
      'peso',
    ]);
    const eventType =
      typeof args.eventType === 'string' ? args.eventType.trim() : '';
    if (!allowedEvents.has(eventType)) {
      return {
        valid: false,
        reason:
          '¿Me confirmas qué tipo de cuidado deseas registrar (vacuna, desparasitación, corte y baño, compra de concentrado o peso)?',
      };
    }

    const date = typeof args.date === 'string' ? args.date.trim() : '';
    if (!isValidISODate(date)) {
      return {
        valid: false,
        reason:
          'Necesito confirmar la fecha exacta (por ejemplo hoy, ayer o una fecha en formato YYYY-MM-DD) para guardar el registro.',
      };
    }

    const detail = typeof args.detail === 'string' ? args.detail.trim() : '';
    if (!detail) {
      return {
        valid: false,
        reason: `¿Me indicas el detalle del registro para ${matchedPet.nombre} (por ejemplo el nombre de la vacuna, el peso en kg o la marca del concentrado)?`,
      };
    }

    const validatedArgs: Record<string, unknown> = {
      petName: matchedPet.nombre,
      eventType,
      date,
      detail,
    };

    if (
      eventType === 'compra_concentrado' &&
      typeof args.durationDays === 'number' &&
      Number.isFinite(args.durationDays) &&
      args.durationDays > 0 &&
      args.durationDays <= 365
    ) {
      validatedArgs.durationDays = Math.round(args.durationDays);
    }

    return {
      valid: true,
      call: { name: 'registerEvent', args: validatedArgs },
    };
  }

  if (fnName === 'createOwnerRequest') {
    if (role !== 'owner') {
      return {
        valid: false,
        reason:
          'La creación de solicitudes de dueño solo está habilitada en la vista Papá / Mamá.',
      };
    }

    const petNameRaw = typeof args.petName === 'string' ? args.petName.trim() : '';
    let matchedPet = findMatchingPet(petNameRaw, petsContext);
    if (!matchedPet && petsContext.length === 1) {
      matchedPet = petsContext[0];
    }
    if (!matchedPet) {
      const available = petsContext.map((p) => p.nombre).join(', ');
      return {
        valid: false,
        reason: available
          ? `¿Para cuál de tus peludos quieres enviar esta solicitud (${available})?`
          : 'No encontramos mascotas asociadas a tu documento para enviar la solicitud.',
      };
    }

    const allowedTypes = new Set([
      'pedido_concentrado',
      'compra_confirmada',
      'cita',
      'nota',
    ]);
    const type = typeof args.type === 'string' ? args.type.trim() : '';
    if (!allowedTypes.has(type)) {
      return {
        valid: false,
        reason:
          '¿Me confirmas si deseas pedir concentrado, confirmar una compra, agendar una cita o dejar una nota para la clínica?',
      };
    }

    const text = typeof args.text === 'string' ? args.text.trim() : '';
    if (!text) {
      return {
        valid: false,
        reason: `Cuéntame un poco más de lo que necesitas para ${matchedPet.nombre} antes de enviarlo a la clínica.`,
      };
    }

    const validatedArgs: Record<string, unknown> = {
      petName: matchedPet.nombre,
      type,
      text,
    };

    if (args.preferredDate !== undefined && args.preferredDate !== '') {
      if (!isValidISODate(args.preferredDate)) {
        return {
          valid: false,
          reason:
            'La fecha preferida no quedó clara. ¿Me confirmas el día exacto que prefieres para la cita?',
        };
      }
      validatedArgs.preferredDate = args.preferredDate;
    }

    return {
      valid: true,
      call: { name: 'createOwnerRequest', args: validatedArgs },
    };
  }

  return {
    valid: false,
    reason: 'Esa acción no está autorizada para tu rol actual.',
  };
}

function buildSystemInstruction(
  role: AssistantRole,
  todayISO: string,
  petsContext: PetContextSummary[]
): string {
  const roleRules =
    role === 'vet'
      ? `ROL ACTUAL: Veterinaria (administrador).
- Puedes CONSULTAR el estado de cualquier mascota, resumir a quién llamar hoy o esta semana según las alertas (rojas vencidas, amarillas próximas, verdes al día) y REGISTRAR eventos usando exclusivamente la función registerEvent.
- Antes o después de usar registerEvent, confirma de forma amable y breve los datos clave (mascota, cuidado y fecha).
- Si falta la mascota, la fecha o el tipo de evento (por ejemplo, si el usuario solo dice "Registrar vacuna"), pregunta primero de manera breve qué mascota, vacuna y fecha desea registrar.`
      : `ROL ACTUAL: Papá o Mamá (dueño de mascota, solo lectura médica).
- Solo puedes CONSULTAR el estado de SUS mascotas visibles en el contexto y CREAR solicitudes o notas hacia la clínica usando createOwnerRequest (pedido_concentrado, compra_confirmada, cita o nota).
- NUNCA puedes registrar ni modificar vacunas, desparasitaciones, fechas médicas ni el historial clínico. Si el papá o mamá pide registrar o cambiar una vacuna, fecha médica o dato clínico, explícale con mucha amabilidad que esos registros los realiza exclusivamente el equipo veterinario de Dejando Huella, y ofrécele agendar una cita o dejar una nota.`;

  return `Eres el asistente virtual de la clínica veterinaria "Dejando Huella" en Colombia.
Hablas en español colombiano natural, cercano, cálido y breve (máximo 2 a 4 frases cortas o viñetas concretas).

FECHA ACTUAL DEL SISTEMA (hoy): ${todayISO}.
- Usa siempre esta fecha para resolver "hoy", "ayer", "antier", "mañana" o días de la semana como "el lunes" en formato estricto YYYY-MM-DD.

${roleRules}

REGLAS CLÍNICAS Y DE SEGURIDAD:
- Nunca des diagnósticos médicos ni formules medicamentos. Si describen síntomas (picazón, vómito, diarrea, decaimiento, cojera, etc.), responde con empatía recomendando agendar una cita presencial con la veterinaria Dejando Huella${
    role === 'owner' ? ' (y ofrece registrar una nota o solicitud de cita si lo desean)' : ''
  }.
- Responde únicamente con base en el contexto JSON entregado abajo; no inventes mascotas ni fechas.

MASCOTAS VISIBLES EN EL CONTEXTO (JSON):
${JSON.stringify(petsContext, null, 2)}`;
}

function extractHttpStatus(error: unknown): number {
  if (!error || typeof error !== 'object') return 500;
  const errObj = error as {
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    message?: unknown;
  };
  if (typeof errObj.status === 'number') return errObj.status;
  if (typeof errObj.statusCode === 'number') return errObj.statusCode;
  if (typeof errObj.code === 'number') return errObj.code;

  const msg = typeof errObj.message === 'string' ? errObj.message : '';
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  if (msg.includes('404') || msg.includes('NOT_FOUND')) return 404;
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('400') || msg.includes('INVALID_ARGUMENT')) return 400;
  return 500;
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string') return error;
  return 'Error desconocido al comunicarse con el servicio de IA.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/assistant', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY no está configurada en el servidor.',
        status: 503,
      });
      return;
    }

    const body = req.body as {
      role?: unknown;
      todayISO?: unknown;
      messages?: unknown;
      petsContext?: unknown;
    };

    if (body.role !== 'vet' && body.role !== 'owner') {
      res.status(400).json({
        error: 'El parámetro "role" debe ser "vet" o "owner".',
        status: 400,
      });
      return;
    }
    const role: AssistantRole = body.role;

    const todayISO = isValidISODate(body.todayISO)
      ? body.todayISO
      : new Date().toISOString().slice(0, 10);

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({
        error: 'Se requiere al menos un mensaje en "messages".',
        status: 400,
      });
      return;
    }

    const sanitizedMessages: IncomingMessage[] = body.messages
      .slice(-16)
      .filter(
        (m): m is IncomingMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as IncomingMessage).role === 'user' ||
            (m as IncomingMessage).role === 'assistant') &&
          typeof (m as IncomingMessage).text === 'string' &&
          (m as IncomingMessage).text.trim().length > 0
      )
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 3000),
      }));

    if (sanitizedMessages.length === 0) {
      res.status(400).json({
        error: 'No hay mensajes válidos para procesar.',
        status: 400,
      });
      return;
    }

    const petsContext: PetContextSummary[] = Array.isArray(body.petsContext)
      ? (body.petsContext.slice(0, 50) as PetContextSummary[])
      : [];

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = buildSystemInstruction(
      role,
      todayISO,
      petsContext
    );

    const allowedTools: FunctionDeclaration[] =
      role === 'vet'
        ? [registerEventFunctionDeclaration]
        : [createOwnerRequestFunctionDeclaration];

    const contents: Content[] = sanitizedMessages.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.text }],
    }));

    let lastStatus = 500;
    let lastErrorMessage = 'No se pudo obtener respuesta del asistente.';
    let lastModelAttempted = MODEL_CASCADE[0];

    for (const model of MODEL_CASCADE) {
      lastModelAttempted = model;
      try {
        const supportsThinkingLevel =
          model.startsWith('gemini-4-') || model.startsWith('gemini-3.');

        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: allowedTools }],
            ...(supportsThinkingLevel
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
              : {}),
          },
        });

        // Extracción robusta desde candidates[0].content.parts
        const candidateParts = response.candidates?.[0]?.content?.parts ?? [];
        const textSegments: string[] = [];
        const rawFunctionCalls: Array<{
          name: string;
          args?: Record<string, unknown>;
        }> = [];

        for (const part of candidateParts) {
          const partRecord = part as {
            text?: string;
            thought?: boolean;
            functionCall?: {
              name?: string;
              args?: Record<string, unknown>;
            };
          };

          if (typeof partRecord.text === 'string' && !partRecord.thought) {
            textSegments.push(partRecord.text);
          }

          if (partRecord.functionCall?.name) {
            rawFunctionCalls.push({
              name: partRecord.functionCall.name,
              args: partRecord.functionCall.args,
            });
          }
        }

        let replyText = textSegments.join('\n').trim();
        let validatedCall: ValidatedFunctionCall | null = null;

        if (rawFunctionCalls.length > 0) {
          const firstCall = rawFunctionCalls[0];
          const check = validateFunctionCall(
            firstCall.name,
            firstCall.args,
            role,
            petsContext
          );
          if (check.valid) {
            validatedCall = check.call;
          } else {
            replyText = replyText || check.reason;
          }
        }

        if (!replyText && !validatedCall) {
          replyText =
            '¿Me puedes dar un poco más de detalle para ayudarte mejor con tu consulta?';
        }

        res.json({
          text: replyText,
          functionCall: validatedCall,
          modelUsed: model,
        });
        return;
      } catch (err) {
        const status = extractHttpStatus(err);
        const msg = extractErrorMessage(err);
        lastStatus = status;
        lastErrorMessage = msg;

        console.warn(
          `[Asistente] Modelo "${model}" falló (${status}): ${msg}`
        );

        if (RETRYABLE_STATUS_CODES.has(status)) {
          continue;
        }
        break;
      }
    }

    res.status(lastStatus).json({
      error: lastErrorMessage,
      status: lastStatus,
      modelAttempted: lastModelAttempted,
    });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Aplicación compilada no encontrada.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Dejando Huella corriendo en http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});
