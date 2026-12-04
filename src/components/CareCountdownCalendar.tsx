import {
  Bone,
  CalendarDays,
  CheckCircle2,
  Fish,
  ShoppingBag,
  ShowerHead,
  Syringe,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AlertCategory, AlertLevel, Species } from '../types';
import { formatDateCO, parseLocalDate } from '../utils/datesAndAlerts';

interface CareCountdownCalendarProps {
  especie: Species;
  categoria: AlertCategory;
  cuidado: string;
  fechaObjetivo: string;
  diasRestantes: number;
  duracionCicloDias?: number;
  nivel: AlertLevel;
  achieved?: boolean;
}

const SHORT_MONTHS_ES = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
];

function getDefaultCycleDays(categoria: AlertCategory): number {
  switch (categoria) {
    case 'concentrado':
      return 30;
    case 'corte_bano':
      return 45;
    case 'desparasitacion':
      return 90;
    case 'vacuna':
      return 365;
  }
}

export function CareCountdownCalendar({
  especie,
  categoria,
  cuidado,
  fechaObjetivo,
  diasRestantes,
  duracionCicloDias,
  nivel,
  achieved = false,
}: CareCountdownCalendarProps) {
  const targetDate = parseLocalDate(fechaObjetivo);
  const monthLabel = SHORT_MONTHS_ES[targetDate.getMonth()] || 'MES';
  const dayNumber = String(targetDate.getDate()).padStart(2, '0');

  const cycleDays = duracionCicloDias || getDefaultCycleDays(categoria);
  // Progreso hacia la fecha objetivo (0% al inicio del ciclo, 100% cuando llega o se vence)
  const rawProgress =
    diasRestantes <= 0
      ? 100
      : Math.max(8, Math.min(95, Math.round(((cycleDays - diasRestantes) / cycleDays) * 100)));

  // Icono de mascota: huesito si es perro, pez si es gato
  const PetMarkerIcon = especie === 'Canino' ? Bone : Fish;
  const petMarkerLabel = especie === 'Canino' ? 'Huesito (perro)' : 'Pez (gato)';

  // Icono según procedimiento: comida por comprar, ducha, o jeringa para medicamentos/vacunas
  const ProcedureIcon =
    categoria === 'concentrado'
      ? ShoppingBag
      : categoria === 'corte_bano'
      ? ShowerHead
      : Syringe;

  const procedureTag =
    categoria === 'concentrado'
      ? 'Comida por comprar'
      : categoria === 'corte_bano'
      ? 'Baño / Ducha'
      : 'Medicamento / Vacuna';

  const colorPalette = achieved
    ? {
        box: 'border-emerald-400 dark:border-emerald-600 bg-emerald-50/90 dark:bg-emerald-950/40',
        calHeader: 'bg-emerald-600 text-white',
        line: 'border-emerald-500 dark:border-emerald-400',
        marker: 'bg-emerald-600 text-white border-emerald-700',
        proc: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300',
        text: 'text-emerald-800 dark:text-emerald-200',
      }
    : nivel === 'red'
    ? {
        box: 'border-red-300 dark:border-red-800/70 bg-red-50/60 dark:bg-red-950/20',
        calHeader: 'bg-red-600 text-white',
        line: 'border-red-400 dark:border-red-600',
        marker: 'bg-red-600 text-white border-red-700',
        proc: 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300',
        text: 'text-red-800 dark:text-red-300',
      }
    : nivel === 'yellow'
    ? {
        box: 'border-amber-300 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/20',
        calHeader: 'bg-[#EB8314] text-white',
        line: 'border-[#EB8314] dark:border-amber-500',
        marker: 'bg-[#EB8314] text-white border-[#C96B09]',
        proc: 'bg-[#FFF0D6] dark:bg-amber-900/50 text-[#B45D06] dark:text-amber-300',
        text: 'text-[#8F4B06] dark:text-amber-200',
      }
    : {
        box: 'border-[#B8DFF5] dark:border-[#23485E] bg-[#F5FBFE] dark:bg-[#0D1820]',
        calHeader: 'bg-[#1D82B8] text-white',
        line: 'border-[#62B7E4] dark:border-[#4AA4D4]',
        marker: 'bg-[#1D82B8] text-white border-[#156996]',
        proc: 'bg-[#E1F3FD] dark:bg-[#17364A] text-[#156996] dark:text-[#75C9F5]',
        text: 'text-[#14181D] dark:text-zinc-200',
      };

  // Líneas de días faltantes (pequeños trazos de calendario visual)
  const segmentsCount = 7;
  const filledSegments = Math.max(
    1,
    Math.min(segmentsCount, Math.round((rawProgress / 100) * segmentsCount))
  );

  return (
    <div
      className={`rounded-2xl border border-dashed p-3.5 transition-colors ${colorPalette.box}`}
    >
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Mini calendario de fecha objetivo */}
        <div
          className="w-12 shrink-0 rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-white dark:bg-[#0A1319] text-center shadow-2xs"
          aria-label={`Fecha programada ${formatDateCO(fechaObjetivo)}`}
        >
          <div className={`py-0.5 text-[10px] font-bold tracking-wider ${colorPalette.calHeader}`}>
            {monthLabel}
          </div>
          <div className="py-1 text-base font-extrabold leading-none text-[#14181D] dark:text-zinc-50 tabular-nums">
            {dayNumber}
          </div>
        </div>

        {/* Calendario en líneas faltantes con huesito (perro) o pez (gato) */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className={`font-semibold truncate flex items-center gap-1.5 ${colorPalette.text}`}>
              <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{procedureTag}</span>
            </span>
            <span className="text-[11px] font-medium text-[#5A707E] dark:text-zinc-400 tabular-nums whitespace-nowrap">
              {achieved
                ? '¡Logrado!'
                : diasRestantes < 0
                ? `Hace ${Math.abs(diasRestantes)} d`
                : diasRestantes === 0
                ? 'Hoy'
                : `Faltan ${diasRestantes} d`}
            </span>
          </div>

          {/* Línea punteada/segmentada de calendario con marcador de huesito o pez */}
          <div className="relative flex items-center gap-1.5 py-1">
            <div className="flex-1 grid grid-cols-7 gap-1 items-center">
              {Array.from({ length: segmentsCount }).map((_, idx) => {
                const isFilled = achieved || idx < filledSegments;
                return (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-colors ${
                      isFilled
                        ? achieved
                          ? 'bg-emerald-500'
                          : nivel === 'red'
                          ? 'bg-red-500'
                          : nivel === 'yellow'
                          ? 'bg-[#EB8314]'
                          : 'bg-[#1D82B8]'
                        : 'border-b-2 border-dashed border-[#9BD3F0] dark:border-[#29536B] bg-transparent h-0'
                    }`}
                  />
                );
              })}
            </div>

            {/* Marcador de Huesito (perro) o Pez (gato) sobre la línea */}
            <motion.div
              initial={false}
              animate={achieved ? { scale: [1, 1.25, 1], rotate: [0, -10, 10, 0] } : { scale: 1 }}
              transition={{ duration: 0.45 }}
              title={petMarkerLabel}
              className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 shadow-2xs ${colorPalette.marker}`}
            >
              <PetMarkerIcon className="w-4 h-4" aria-label={petMarkerLabel} />
            </motion.div>
          </div>
        </div>

        {/* Icono de procedimiento o reacción de ¡Logrado! */}
        <motion.div
          initial={false}
          animate={achieved ? { scale: [0.85, 1.15, 1] } : { scale: 1 }}
          transition={{ duration: 0.35 }}
          title={achieved ? `¡Logrado! ${cuidado}` : procedureTag}
          className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 ${colorPalette.proc}`}
        >
          {achieved ? (
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          ) : (
            <ProcedureIcon className="w-5 h-5" aria-hidden="true" />
          )}
        </motion.div>
      </div>

      {achieved && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 pt-2 border-t border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between text-xs font-bold text-emerald-700 dark:text-emerald-300"
        >
          <span>🎉 ¡Logrado! Registro completado con éxito</span>
          <span aria-hidden="true">{especie === 'Canino' ? '🦴✅' : '🐟✅'}</span>
        </motion.div>
      )}
    </div>
  );
}
