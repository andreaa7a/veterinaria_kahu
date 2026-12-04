import { useMemo, useState, type FormEvent } from 'react';
import { KeyRound, PawPrint, Search, Shield } from 'lucide-react';
import type { Pet } from '../types';
import { KahuLogo } from './KahuLogo';

interface WelcomeScreenProps {
  pets: Pet[];
  onSelectOwner: (documento: string) => void;
  onSelectVet: (password: string) => boolean;
}

export function WelcomeScreen({
  pets,
  onSelectOwner,
  onSelectVet,
}: WelcomeScreenProps) {
  const [docInput, setDocInput] = useState('123456789');
  const [ownerError, setOwnerError] = useState<string | null>(null);

  const [vetPassword, setVetPassword] = useState('');
  const [vetError, setVetError] = useState<string | null>(null);

  const uniqueOwners = useMemo(() => {
    const map = new Map<
      string,
      { documento: string; petNombre: string; especie: Pet['especie'] }
    >();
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

  const handleOwnerSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = docInput.trim();
    if (!clean) {
      setOwnerError('Por favor ingresa tu número de documento.');
      return;
    }
    const found = pets.some((p) => p.dueno.documento.trim() === clean);
    if (!found) {
      setOwnerError(
        'No encontramos mascotas con ese documento. Pregunta en KAHU Centro Veterinario.'
      );
      return;
    }
    setOwnerError(null);
    onSelectOwner(clean);
  };

  const handleVetSubmit = (e: FormEvent) => {
    e.preventDefault();
    const success = onSelectVet(vetPassword);
    if (!success) {
      setVetError('Clave incorrecta. Clave de demostración: vet2026');
    } else {
      setVetError(null);
    }
  };

  return (
    <div className="relative min-h-[84vh] flex flex-col items-center justify-center py-10 px-4 overflow-hidden">
      {/* Patrón vectorial de fondo con huellitas, huesitos, burbujas y gaticos que cambia de color en modo claro/oscuro */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.07] dark:opacity-[0.11] transition-colors duration-500 select-none z-0 overflow-hidden"
        aria-hidden="true"
      >
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">
          <defs>
            {/* Huellita vectorial */}
            <g id="vector-paw" fill="currentColor" className="text-[#14181D] dark:text-[#A9DFFA]">
              <ellipse cx="12" cy="6" rx="3.5" ry="4.5" />
              <ellipse cx="4" cy="11" rx="3" ry="4" transform="rotate(-25 4 11)" />
              <ellipse cx="20" cy="11" rx="3" ry="4" transform="rotate(25 20 11)" />
              <path d="M12 11c-3.5 0-6 2.5-6 5.5 0 2.2 1.8 4 4.5 4h3c2.7 0 4.5-1.8 4.5-4 0-3-2.5-5.5-6-5.5z" />
            </g>

            {/* Huesito vectorial */}
            <g id="vector-bone" fill="currentColor" className="text-[#14181D] dark:text-[#A9DFFA]">
              <path d="M7 9a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V9z" />
              <circle cx="6" cy="8" r="2.5" />
              <circle cx="6" cy="12" r="2.5" />
              <circle cx="18" cy="8" r="2.5" />
              <circle cx="18" cy="12" r="2.5" />
            </g>

            {/* Burbuja vectorial */}
            <circle id="vector-bubble" cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-[#14181D] dark:text-[#A9DFFA]" />

            {/* Gatico vectorial */}
            <g id="vector-cat" fill="currentColor" className="text-[#14181D] dark:text-[#A9DFFA]">
              <path d="M12 4L8 9h8l-4-5z" />
              <circle cx="12" cy="15" r="5" />
              <path d="M10 20v3h4v-3z" />
            </g>
          </defs>

          {/* Patrón disperso de vectores decorativos */}
          <use href="#vector-paw" x="8%" y="12%" transform="scale(1.8) rotate(15)" />
          <use href="#vector-bone" x="22%" y="8%" transform="scale(1.5) rotate(-20)" />
          <use href="#vector-bubble" x="40%" y="15%" transform="scale(1.2)" />
          <use href="#vector-cat" x="65%" y="10%" transform="scale(1.6) rotate(10)" />
          <use href="#vector-paw" x="85%" y="18%" transform="scale(2) rotate(-15)" />

          <use href="#vector-bone" x="5%" y="45%" transform="scale(1.7) rotate(35)" />
          <use href="#vector-cat" x="25%" y="38%" transform="scale(1.4) rotate(-10)" />
          <use href="#vector-paw" x="48%" y="42%" transform="scale(2.2) rotate(5)" />
          <use href="#vector-bubble" x="78%" y="35%" transform="scale(1.8)" />
          <use href="#vector-bone" x="90%" y="55%" transform="scale(1.5) rotate(45)" />

          <use href="#vector-bubble" x="12%" y="78%" transform="scale(1.5)" />
          <use href="#vector-paw" x="32%" y="82%" transform="scale(1.9) rotate(-25)" />
          <use href="#vector-cat" x="55%" y="75%" transform="scale(1.7) rotate(20)" />
          <use href="#vector-bone" x="75%" y="85%" transform="scale(2) rotate(-10)" />
          <use href="#vector-paw" x="92%" y="88%" transform="scale(1.4) rotate(40)" />
        </svg>
      </div>

      <div className="relative z-10 max-w-4xl w-full mx-auto space-y-8">
        <div className="text-center space-y-3">
          <KahuLogo size="lg" className="mx-auto shadow-md" />
          <div className="space-y-1.5 pt-1">
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-[#14181D] dark:text-zinc-50 tracking-tight text-balance">
              Bienvenido a <span className="text-[#1D82B8] dark:text-[#75C9F5]">KAHU</span>
            </h1>
            <p className="text-sm sm:text-base text-[#4B5E6B] dark:text-zinc-300 max-w-lg mx-auto">
              Centro Veterinario &amp; Pet Shop. Selecciona tu perfil para ingresar.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Opción 1: Soy papá o mamá */}
          <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white/95 dark:bg-[#111E27]/95 backdrop-blur-sm p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#E1F3FD] dark:bg-[#143042] text-[#1D82B8] dark:text-[#75C9F5] flex items-center justify-center">
                <PawPrint className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-display font-bold text-[#14181D] dark:text-zinc-50">
                  Soy papá o mamá
                </h2>
                <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                  Consulta la historia de vida, vacunas, desparasitaciones y alertas de tus peluditos.
                </p>
              </div>

              <form onSubmit={handleOwnerSubmit} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="welcome-doc-input"
                    className="block text-xs font-semibold text-[#2A3741] dark:text-zinc-200 tracking-wide"
                  >
                    Número de documento
                  </label>
                  <div className="relative">
                    <Search
                      className="w-4 h-4 text-[#637B8A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="welcome-doc-input"
                      type="text"
                      inputMode="numeric"
                      value={docInput}
                      onChange={(e) => {
                        setDocInput(e.target.value);
                        setOwnerError(null);
                      }}
                      placeholder="Ej. 123456789"
                      className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
                    />
                  </div>
                  {ownerError && (
                    <p className="text-xs text-red-600 dark:text-red-400 font-medium pt-1">
                      {ownerError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white font-semibold text-base shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <span>Ver a mi peludo</span>
                </button>
              </form>

              {uniqueOwners.length > 0 && (
                <div className="pt-2 border-t border-[#E6F4FC] dark:border-[#1D3545] space-y-2">
                  <p className="text-xs font-medium text-[#5A707E] dark:text-zinc-400">
                    Documentos de ejemplo para probar:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {uniqueOwners.map((item) => (
                      <button
                        key={item.documento}
                        type="button"
                        onClick={() => {
                          setDocInput(item.documento);
                          onSelectOwner(item.documento);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#C8E6F7] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163447] text-xs font-medium text-[#14181D] dark:text-zinc-200 transition-colors"
                      >
                        {item.petNombre} ({item.documento})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Opción 2: Soy de la veterinaria */}
          <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white/95 dark:bg-[#111E27]/95 backdrop-blur-sm p-6 sm:p-8 shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#14181D] dark:bg-[#A9DFFA] text-[#A9DFFA] dark:text-[#14181D] flex items-center justify-center">
                <Shield className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-display font-bold text-[#14181D] dark:text-zinc-50">
                  Soy de la veterinaria
                </h2>
                <p className="text-sm text-[#4B5E6B] dark:text-zinc-300">
                  Acceso exclusivo para el equipo veterinario. Control de alertas, pacientes, datos clínicos y pedidos.
                </p>
              </div>

              <form onSubmit={handleVetSubmit} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="welcome-vet-pass"
                    className="block text-xs font-semibold text-[#2A3741] dark:text-zinc-200 tracking-wide"
                  >
                    Clave de acceso
                  </label>
                  <div className="relative">
                    <KeyRound
                      className="w-4 h-4 text-[#637B8A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="welcome-vet-pass"
                      type="password"
                      value={vetPassword}
                      onChange={(e) => {
                        setVetPassword(e.target.value);
                        setVetError(null);
                      }}
                      placeholder="Clave (ej. vet2026)"
                      className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#14181D] dark:focus-visible:ring-[#A9DFFA]"
                    />
                  </div>
                  {vetError && (
                    <p className="text-xs text-red-600 dark:text-red-400 font-medium pt-1">
                      {vetError}
                    </p>
                  )}
                  <p className="text-[11px] text-[#5A707E] dark:text-zinc-400 pt-0.5">
                    Clave de demostración: <strong className="text-[#14181D] dark:text-zinc-200">vet2026</strong>
                  </p>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#14181D] hover:bg-[#262D35] dark:bg-[#A9DFFA] dark:hover:bg-[#8CD2F5] text-white dark:text-[#14181D] font-semibold text-base shadow-sm transition-colors flex items-center justify-center gap-2"
                >
                  <span>Entrar</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
