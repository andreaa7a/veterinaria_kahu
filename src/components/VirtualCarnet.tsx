import { Printer, ShieldCheck, Syringe, Pill } from 'lucide-react';
import type { Pet } from '../types';
import {
  addMonthsISO,
  calculatePetAge,
  classifyDays,
  diffDaysFromReference,
  formatDateCO,
  getLatestWeight,
  getSpeciesEmoji,
  getTodayISO,
} from '../utils/datesAndAlerts';
import { KahuLogo } from './KahuLogo';
import { PetAvatar } from './PetAvatar';
import { StatusIndicator } from './StatusIndicator';

interface VirtualCarnetProps {
  pet: Pet;
  onPrint: () => void;
}

export function VirtualCarnet({ pet, onPrint }: VirtualCarnetProps) {
  const latestWeight = getLatestWeight(pet);

  // Extraer todos los registros de desparasitación desde el historial + última fecha registrada
  const dewormingRecords = (() => {
    const fromHistory = pet.historial
      .filter((h) => h.tipo === 'desparasitacion')
      .map((h) => ({
        id: h.id,
        fecha: h.fecha,
        detalle: h.detalle,
      }));

    if (
      pet.ultimaDesparasitacion &&
      !fromHistory.some((item) => item.fecha === pet.ultimaDesparasitacion)
    ) {
      fromHistory.unshift({
        id: 'ultima-desp',
        fecha: pet.ultimaDesparasitacion,
        detalle: 'Desparasitación registrada en ficha',
      });
    }

    return fromHistory.sort((a, b) => b.fecha.localeCompare(a.fecha));
  })();

  const sortedVaccines = [...pet.vacunas].sort((a, b) =>
    b.fechaAplicacion.localeCompare(a.fechaAplicacion)
  );

  return (
    <div
      id="carnet-virtual-print"
      className="print-only-card rounded-3xl border-2 border-[#7CC6ED] dark:border-[#295E7C] bg-white dark:bg-[#0D1820] p-6 sm:p-8 space-y-6"
    >
      {/* Encabezado oficial del carnet virtual */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#D9EEFB] dark:border-[#1E3B4D]">
        <div className="flex items-center gap-4">
          <PetAvatar
            nombre={pet.nombre}
            especie={pet.especie}
            fotoUrl={pet.fotoUrl}
            size="md"
          />
          <div>
            <div className="flex items-center gap-2">
              <KahuLogo size="sm" />
              <p className="text-xs font-bold uppercase tracking-wider text-[#156996] dark:text-[#75C9F5]">
                KAHU Centro Veterinario · Carnet Virtual
              </p>
            </div>
            <h4 className="mt-1 text-xl sm:text-2xl font-display font-bold text-[#14181D] dark:text-zinc-50">
              {getSpeciesEmoji(pet.especie)} {pet.nombre}
            </h4>
            <p className="text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300">
              {pet.especie} · {pet.raza} · {calculatePetAge(pet.fechaNacimiento)}
              {latestWeight !== null ? ` · ${latestWeight} kg` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:items-end gap-2">
          <button
            type="button"
            onClick={onPrint}
            className="no-print min-h-[42px] px-4 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Imprimir carnet</span>
          </button>
          <p className="text-xs text-[#5A707E] dark:text-zinc-400 tabular-nums">
            Emitido el {formatDateCO(getTodayISO())}
          </p>
        </div>
      </div>

      {/* Datos de identificación del carnet */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl bg-[#F5FBFE] dark:bg-[#0A1319] border border-[#D9EEFB] dark:border-[#1E3B4D] p-4 text-xs sm:text-sm">
        <div>
          <span className="text-[#5A707E] dark:text-zinc-400 block">Papá / Mamá responsable</span>
          <span className="font-semibold text-[#14181D] dark:text-zinc-100">
            {pet.dueno.nombre}
          </span>
        </div>
        <div>
          <span className="text-[#5A707E] dark:text-zinc-400 block">Documento</span>
          <span className="font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
            {pet.dueno.documento}
          </span>
        </div>
        <div>
          <span className="text-[#5A707E] dark:text-zinc-400 block">Fecha de nacimiento</span>
          <span className="font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums">
            {formatDateCO(pet.fechaNacimiento)}
          </span>
        </div>
      </div>

      {/* Registro de vacunas */}
      <div className="space-y-3">
        <h5 className="text-base font-display font-bold text-[#14181D] dark:text-zinc-50 flex items-center gap-2">
          <Syringe className="w-4 h-4 text-[#1D82B8] dark:text-[#75C9F5]" aria-hidden="true" />
          <span>Carnet de vacunación</span>
        </h5>

        {sortedVaccines.length === 0 ? (
          <p className="text-sm text-[#5A707E] dark:text-zinc-400">
            Aún no hay vacunas registradas en el carnet de {pet.nombre}.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D9EEFB] dark:border-[#1E3B4D] text-xs text-[#5A707E] dark:text-zinc-400">
                  <th className="py-2 pr-4 font-semibold">Vacuna</th>
                  <th className="py-2 pr-4 font-semibold">Fecha aplicada</th>
                  <th className="py-2 pr-4 font-semibold">Próximo refuerzo</th>
                  <th className="py-2 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6F4FC] dark:divide-[#1B3547]">
                {sortedVaccines.map((vac) => {
                  const refuerzo = addMonthsISO(
                    vac.fechaAplicacion,
                    vac.intervaloMeses ?? 12
                  );
                  const dias = diffDaysFromReference(refuerzo);
                  const sem = classifyDays(dias);
                  return (
                    <tr key={vac.id}>
                      <td className="py-2.5 pr-4 font-semibold text-[#14181D] dark:text-zinc-100">
                        {vac.nombre}
                      </td>
                      <td className="py-2.5 pr-4 text-[#4B5E6B] dark:text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatDateCO(vac.fechaAplicacion)}
                      </td>
                      <td className="py-2.5 pr-4 text-[#4B5E6B] dark:text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatDateCO(refuerzo)}
                      </td>
                      <td className="py-2.5">
                        <StatusIndicator
                          nivel={sem.nivel}
                          estadoTexto={sem.estadoTexto}
                          compact
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Registro de desparasitación */}
      <div className="space-y-3 pt-4 border-t border-[#D9EEFB] dark:border-[#1E3B4D]">
        <h5 className="text-base font-display font-bold text-[#14181D] dark:text-zinc-50 flex items-center gap-2">
          <Pill className="w-4 h-4 text-[#C95D6D] dark:text-[#E8919E]" aria-hidden="true" />
          <span>Registros de desparasitación</span>
        </h5>

        {dewormingRecords.length === 0 ? (
          <p className="text-sm text-[#5A707E] dark:text-zinc-400">
            Aún no hay desparasitaciones registradas en el carnet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D9EEFB] dark:border-[#1E3B4D] text-xs text-[#5A707E] dark:text-zinc-400">
                  <th className="py-2 pr-4 font-semibold">Fecha aplicada</th>
                  <th className="py-2 pr-4 font-semibold">Detalle / producto</th>
                  <th className="py-2 font-semibold">Próxima dosis (+3 meses)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6F4FC] dark:divide-[#1B3547]">
                {dewormingRecords.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 font-semibold text-[#14181D] dark:text-zinc-100 tabular-nums whitespace-nowrap">
                      {formatDateCO(item.fecha)}
                    </td>
                    <td className="py-2.5 pr-4 text-[#4B5E6B] dark:text-zinc-300">
                      {item.detalle}
                    </td>
                    <td className="py-2.5 text-[#4B5E6B] dark:text-zinc-300 tabular-nums whitespace-nowrap">
                      {formatDateCO(addMonthsISO(item.fecha, 3))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pie de validación clínica */}
      <div className="pt-4 border-t border-[#E6F4FC] dark:border-[#1D3545] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A707E] dark:text-zinc-400">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#1D82B8] dark:text-[#75C9F5]" aria-hidden="true" />
          <span>Registro oficial emitido por KAHU Centro Veterinario</span>
        </span>
        <span className="tabular-nums">Tel. clínica: 316 249 2382</span>
      </div>
    </div>
  );
}
