/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  ClipboardList,
  FileText,
  Monitor,
  Moon,
  PawPrint,
  PlusCircle,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard';
import { AssistantDrawer } from './components/AssistantDrawer';
import { ClinicSocialLinks } from './components/ClinicSocialLinks';
import { KahuLogo } from './components/KahuLogo';
import { OwnerPortal } from './components/OwnerPortal';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  INITIAL_PETS,
  INITIAL_REQUESTS,
  loadEmailLogsFromStorage,
  loadPetsFromStorage,
  loadRequestsFromStorage,
  saveEmailLogsToStorage,
  savePetsToStorage,
  saveRequestsToStorage,
} from './data/seedData';
import type {
  CareRequest,
  EmailAlertLog,
  EventType,
  Pet,
  RequestType,
} from './types';
import {
  buildAlertEmailContent,
  getTodayISO,
  getUpcomingEmailAlerts,
} from './utils/datesAndAlerts';

type ThemeMode = 'auto' | 'light' | 'dark';
type DashboardViewMode = 'vet' | 'owner';
type EntryMode = 'selection' | 'vet' | 'owner';

export default function App() {
  const [pets, setPets] = useState<Pet[]>(() => loadPetsFromStorage());
  const [requests, setRequests] = useState<CareRequest[]>(() =>
    loadRequestsFromStorage()
  );
  const [emailLogs, setEmailLogs] = useState<EmailAlertLog[]>(() =>
    loadEmailLogsFromStorage()
  );
  // Al abrir la app, muestra las dos opciones de inicio de sesión/perfil
  const [entryMode, setEntryMode] = useState<EntryMode>('selection');
  const [viewMode, setViewMode] = useState<DashboardViewMode>('vet');
  const [adminTab, setAdminTab] = useState<AdminTab>('alertas');
  const [ownerDocument, setOwnerDocument] = useState<string>('123456789');
  const [themeMode, setThemeMode] = useState<ThemeMode>('auto');

  // Sincronización con localStorage
  useEffect(() => {
    savePetsToStorage(pets);
  }, [pets]);

  useEffect(() => {
    saveRequestsToStorage(requests);
  }, [requests]);

  useEffect(() => {
    saveEmailLogsToStorage(emailLogs);
  }, [emailLogs]);

  // Detección automática diaria de alertas a 3 días o menos para enviar aviso por correo
  useEffect(() => {
    const today = getTodayISO();
    const now = new Date();
    const hora = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    setEmailLogs((prev) => {
      const additions: EmailAlertLog[] = [];

      for (const pet of pets) {
        const correo = pet.dueno.correo?.trim();
        if (!correo || pet.dueno.alertasCorreoActivo === false) continue;

        const upcoming = getUpcomingEmailAlerts(pet, 3);
        for (const alert of upcoming) {
          const alreadySentToday = prev.some(
            (log) =>
              log.petId === pet.id &&
              log.alertaId === alert.id &&
              log.fechaEnvio === today &&
              log.correoDestino.toLowerCase() === correo.toLowerCase()
          );
          const alreadyQueued = additions.some(
            (log) =>
              log.petId === pet.id &&
              log.alertaId === alert.id &&
              log.correoDestino.toLowerCase() === correo.toLowerCase()
          );

          if (!alreadySentToday && !alreadyQueued) {
            const { subject, body } = buildAlertEmailContent(pet, alert);
            additions.push({
              id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              petId: pet.id,
              petNombre: pet.nombre,
              duenoDocumento: pet.dueno.documento,
              correoDestino: correo,
              alertaId: alert.id,
              cuidado: alert.cuidado,
              fechaObjetivo: alert.fechaObjetivo,
              diasRestantes: alert.diasRestantes,
              asunto: subject,
              cuerpo: body,
              fechaEnvio: today,
              horaEnvio: hora,
              modo: 'automatico',
            });
          }
        }
      }

      return additions.length > 0 ? [...additions, ...prev] : prev;
    });
  }, [pets]);

  // Modo claro y oscuro automático según preferencia del sistema (con ajuste opcional)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        themeMode === 'dark' || (themeMode === 'auto' && media.matches);
      document.documentElement.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [themeMode]);

  const pendingRequestsCount = useMemo(
    () => requests.filter((r) => r.estado === 'Pendiente').length,
    [requests]
  );

  const assistantVisiblePets = useMemo(() => {
    if (viewMode === 'vet') return pets;
    const cleanDoc = ownerDocument.trim();
    return pets.filter((p) => p.dueno.documento.trim() === cleanDoc);
  }, [viewMode, pets, ownerDocument]);

  // Registro rápido desde la veterinaria (actualiza ficha + historial + recalcula alertas al instante)
  const handleRegisterEvent = (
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
  ) => {
    const { tipo, fecha, detalle, pesoKg, lote, dosis, frecuencia, duracionDias } = payload;
    const idSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    setPets((prev) =>
      prev.map((pet) => {
        if (pet.id !== petId) return pet;

        const medParts = [
          detalle,
          dosis?.trim(),
          frecuencia?.trim(),
          duracionDias ? `(${duracionDias} días)` : '',
        ].filter(Boolean);

        const nextPet: Pet = {
          ...pet,
          concentrado: { ...pet.concentrado },
          vacunas: [...pet.vacunas],
          medicamentos: [...(pet.medicamentos || [])],
          pesos: [...pet.pesos],
          historial: [
            {
              id: `hist-${idSuffix}`,
              tipo,
              fecha,
              detalle:
                tipo === 'vacuna'
                  ? `Vacuna ${detalle}${lote ? ` · Lote ${lote}` : ''}`
                  : tipo === 'medicamento'
                  ? medParts.join(' · ')
                  : detalle,
            },
            ...pet.historial,
          ],
        };

        if (tipo === 'vacuna') {
          nextPet.vacunas.push({
            id: `vac-${idSuffix}`,
            nombre: detalle,
            fechaAplicacion: fecha,
            intervaloMeses: 12,
            lote: lote || undefined,
          });
        } else if (tipo === 'medicamento') {
          nextPet.medicamentos.push({
            id: `med-${idSuffix}`,
            nombre: detalle,
            dosis: dosis?.trim() || 'Según fórmula médica',
            frecuencia: frecuencia?.trim() || undefined,
            fechaInicio: fecha,
            duracionDias: duracionDias || undefined,
          });
        } else if (tipo === 'desparasitacion') {
          if (!nextPet.ultimaDesparasitacion || fecha >= nextPet.ultimaDesparasitacion) {
            nextPet.ultimaDesparasitacion = fecha;
          }
        } else if (tipo === 'corte_bano') {
          if (!nextPet.ultimoCorteBano || fecha >= nextPet.ultimoCorteBano) {
            nextPet.ultimoCorteBano = fecha;
          }
        } else if (tipo === 'concentrado') {
          if (!nextPet.concentrado.ultimaCompra || fecha >= nextPet.concentrado.ultimaCompra) {
            nextPet.concentrado.ultimaCompra = fecha;
          }
          if (typeof duracionDias === 'number' && duracionDias > 0) {
            nextPet.concentrado.duracionDias = duracionDias;
          }
        } else if (tipo === 'peso' && typeof pesoKg === 'number') {
          nextPet.pesos.push({
            id: `peso-${idSuffix}`,
            fecha,
            pesoKg,
            nota: detalle,
          });
        }

        return nextPet;
      })
    );
  };

  // Atender un pedido o nota del dueño; si es concentrado, registra compra de hoy y reinicia alerta
  const handleAttendRequest = (requestId: string) => {
    const today = getTodayISO();
    const target = requests.find((r) => r.id === requestId);
    if (!target) {
      return { autoLoggedConcentrado: false, petNombre: '' };
    }

    const isConcentrado =
      target.tipo === 'pedido_concentrado' || target.tipo === 'confirmar_compra';

    setRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? { ...req, estado: 'Atendido', fechaAtencion: today }
          : req
      )
    );

    if (isConcentrado) {
      setPets((prev) =>
        prev.map((pet) => {
          if (pet.id !== target.petId) return pet;
          return {
            ...pet,
            concentrado: {
              ...pet.concentrado,
              ultimaCompra: today,
            },
            historial: [
              {
                id: `hist-conc-${Date.now()}`,
                tipo: 'concentrado',
                fecha: today,
                detalle: `${pet.concentrado.marca} · bulto de ${pet.concentrado.pesoBultoKg} kg (compra registrada al atender pedido)`,
              },
              ...pet.historial,
            ],
          };
        })
      );
    }

    return {
      autoLoggedConcentrado: isConcentrado,
      petNombre: target.petNombre,
    };
  };

  const handleAddPet = (newPetData: Omit<Pet, 'id'>): Pet => {
    const created: Pet = {
      ...newPetData,
      id: `pet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setPets((prev) => [created, ...prev]);
    setOwnerDocument(created.dueno.documento);
    return created;
  };

  const handleUpdatePetPhoto = (petId: string, fotoUrl?: string) => {
    setPets((prev) =>
      prev.map((pet) => (pet.id === petId ? { ...pet, fotoUrl } : pet))
    );
  };

  const handleCreateOwnerRequest = (payload: {
    pet: Pet;
    tipo: RequestType;
    texto: string;
  }) => {
    const newReq: CareRequest = {
      id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      petId: payload.pet.id,
      petNombre: payload.pet.nombre,
      petEspecie: payload.pet.especie,
      duenoNombre: payload.pet.dueno.nombre,
      duenoDocumento: payload.pet.dueno.documento,
      duenoTelefono: payload.pet.dueno.telefono,
      tipo: payload.tipo,
      texto: payload.texto,
      fecha: getTodayISO(),
      estado: 'Pendiente',
    };
    setRequests((prev) => [newReq, ...prev]);
  };

  // Guardar o actualizar el correo electrónico y alertas de un papá/mamá
  const handleUpdateOwnerEmail = (
    documento: string,
    correo: string,
    alertasCorreoActivo: boolean
  ) => {
    const cleanDoc = documento.trim();
    const cleanEmail = correo.trim();
    setPets((prev) =>
      prev.map((pet) =>
        pet.dueno.documento.trim() === cleanDoc
          ? {
              ...pet,
              dueno: {
                ...pet.dueno,
                correo: cleanEmail,
                alertasCorreoActivo,
              },
            }
          : pet
      )
    );
  };

  // Registrar un envío manual o prueba de alerta por correo electrónico
  const handleLogEmailAlert = (
    entry: Omit<EmailAlertLog, 'id' | 'fechaEnvio' | 'horaEnvio'>
  ) => {
    const now = new Date();
    const newLog: EmailAlertLog = {
      ...entry,
      id: `mail-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fechaEnvio: getTodayISO(),
      horaEnvio: `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`,
    };
    setEmailLogs((prev) => [newLog, ...prev]);
  };

  // Botón discreto de demostración: alterna entre versión vacía y datos de Kenay/Luna
  const handleToggleDemoData = () => {
    if (pets.length > 0) {
      setPets([]);
      setRequests([]);
      setEmailLogs([]);
    } else {
      setPets(INITIAL_PETS);
      setRequests(INITIAL_REQUESTS);
      setEmailLogs([]);
      setOwnerDocument('123456789');
      setAdminTab('alertas');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EFF8FD] dark:bg-[#0A1319] text-[#14181D] dark:text-zinc-100">
      {/* Encabezado limpio */}
      <header className="no-print sticky top-0 z-30 border-b border-[#C8E6F7] dark:border-[#1D3545] bg-[#EFF8FD]/90 dark:bg-[#0A1319]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zona 1: Marca con Logo KAHU */}
          <button
            type="button"
            onClick={() => {
              if (entryMode === 'selection') return;
              if (viewMode === 'vet') setAdminTab('alertas');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
          >
            <KahuLogo size="sm" />
            <span>
              <span className="text-[#14181D] dark:text-zinc-50">KAHU</span>
              <span className="text-[#1D82B8] dark:text-[#75C9F5]"></span>
            </span>
          </button>

          {entryMode === 'selection' ? (
            <div className="hidden sm:block text-xs font-semibold text-[#4B5E6B] dark:text-zinc-400">
              Centro Veterinario &amp; Pet Shop · Manizales
            </div>
          ) : (
            <>
              {/* Zona 2: Navegación contextual */}
              {viewMode === 'vet' ? (
                <nav
                  aria-label="Navegación veterinaria"
                  className="hidden md:flex items-center gap-4 text-sm font-medium"
                >
                  {(
                    [
                      { id: 'alertas', label: 'Alertas' },
                      { id: 'mascotas', label: 'Mascotas' },
                      { id: 'detalle', label: 'Detalle' },
                      { id: 'datos_clinicos', label: 'Datos clínicos' },
                      {
                        id: 'pedidos',
                        label:
                          pendingRequestsCount > 0
                            ? `Pedidos (${pendingRequestsCount})`
                            : 'Pedidos',
                      },
                      { id: 'nueva', label: 'Nueva mascota' },
                    ] as { id: AdminTab; label: string }[]
                  ).map((tab) => {
                    const isActive = adminTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAdminTab(tab.id)}
                        className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                          isActive
                            ? 'border-[#1D82B8] dark:border-[#75C9F5] text-[#156996] dark:text-[#75C9F5] font-semibold'
                            : 'border-transparent text-[#4B5E6B] dark:text-zinc-300 hover:text-[#14181D] dark:hover:text-zinc-50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </nav>
              ) : (
                <nav
                  aria-label="Contexto"
                  className="hidden md:flex items-center gap-6 text-sm font-medium text-[#4B5E6B] dark:text-zinc-400"
                >
                  <span className="whitespace-nowrap shrink-0">
                    Vista Papá / Mamá (solo lectura médica)
                  </span>
                </nav>
              )}

              {/* Zona 3: Selector de vista y botón Salir */}
              <div className="flex items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label="Cambiar vista del dashboard"
                  className="hidden sm:inline-flex items-center gap-1 p-1 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-white/90 dark:bg-[#111E27]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('vet');
                      setEntryMode('vet');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      viewMode === 'vet' && entryMode === 'vet'
                        ? 'bg-[#14181D] dark:bg-[#A9DFFA] text-white dark:text-[#14181D]'
                        : 'text-[#4B5E6B] dark:text-zinc-300 hover:text-[#14181D] dark:hover:text-white'
                    }`}
                  >
                    Veterinaria
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('owner');
                      setEntryMode('owner');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      viewMode === 'owner' && entryMode === 'owner'
                        ? 'bg-[#1D82B8] text-white'
                        : 'text-[#4B5E6B] dark:text-zinc-300 hover:text-[#14181D] dark:hover:text-white'
                    }`}
                  >
                    Papá / Mamá
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setEntryMode('selection')}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-xs font-semibold text-[#14181D] dark:text-zinc-200 transition-colors whitespace-nowrap"
                >
                  Salir
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        {entryMode === 'selection' ? (
          <WelcomeScreen
            pets={pets}
            onSelectOwner={(doc) => {
              setOwnerDocument(doc);
              setViewMode('owner');
              setEntryMode('owner');
            }}
            onSelectVet={(pass) => {
              if (pass.trim() === 'vet2026') {
                setViewMode('vet');
                setEntryMode('vet');
                return true;
              }
              return false;
            }}
          />
        ) : viewMode === 'vet' ? (
          <AdminDashboard
            activeTab={adminTab}
            onTabChange={setAdminTab}
            pets={pets}
            requests={requests}
            onRegisterEvent={handleRegisterEvent}
            onAttendRequest={handleAttendRequest}
            onAddPet={handleAddPet}
            onUpdatePetPhoto={handleUpdatePetPhoto}
            onToggleDemoData={handleToggleDemoData}
          />
        ) : (
          <OwnerPortal
            documento={ownerDocument}
            onDocumentoChange={setOwnerDocument}
            pets={pets}
            requests={requests}
            emailLogs={emailLogs}
            onCreateRequest={handleCreateOwnerRequest}
            onUpdateOwnerEmail={handleUpdateOwnerEmail}
            onLogEmailAlert={handleLogEmailAlert}
            onUpdatePetPhoto={handleUpdatePetPhoto}
          />
        )}
      </main>

      {/* Barra inferior táctil en celular para vista veterinaria */}
      {entryMode === 'vet' && (
        <nav
          aria-label="Menú móvil veterinaria"
          className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#EFF8FD]/95 dark:bg-[#0A1319]/95 backdrop-blur-md border-t border-[#C8E6F7] dark:border-[#1D3545] grid grid-cols-6 items-center px-1"
        >
          {(
            [
              { id: 'alertas', label: 'Alertas', Icon: Bell },
              { id: 'mascotas', label: 'Mascotas', Icon: PawPrint },
              { id: 'detalle', label: 'Detalle', Icon: FileText },
              { id: 'datos_clinicos', label: 'Clínicos', Icon: Stethoscope },
              {
                id: 'pedidos',
                label:
                  pendingRequestsCount > 0
                    ? `Pedidos (${pendingRequestsCount})`
                    : 'Pedidos',
                Icon: ClipboardList,
              },
              { id: 'nueva', label: 'Nueva', Icon: PlusCircle },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = adminTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setAdminTab(id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
                  active
                    ? 'text-[#1D82B8] dark:text-[#75C9F5] font-semibold'
                    : 'text-[#4B5E6B] dark:text-zinc-400'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[10px] leading-tight whitespace-nowrap truncate max-w-[70px]">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Pie con WhatsApp, redes sociales de la veterinaria y selector de apariencia */}
      <footer className="no-print border-t border-[#C8E6F7] dark:border-[#1D3545] mt-10 mb-16 md:mb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row items-center justify-between gap-4 text-xs text-[#4B5E6B] dark:text-zinc-400">
          <p>
            KAHU Centro Veterinario &amp; Pet Shop · Datos ficticios educativos.
          </p>

          <ClinicSocialLinks compact />

          <div className="inline-flex items-center gap-1 p-1 rounded-lg border border-[#C8E6F7] dark:border-[#1F394A] bg-white/85 dark:bg-[#111E27]">
            {(
              [
                { id: 'auto', label: 'Auto', Icon: Monitor },
                { id: 'light', label: 'Claro', Icon: Sun },
                { id: 'dark', label: 'Oscuro', Icon: Moon },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setThemeMode(id)}
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  themeMode === id
                    ? 'bg-[#E1F3FD] dark:bg-[#17364A] text-[#14181D] dark:text-zinc-100 font-semibold'
                    : 'text-[#5A707E] dark:text-zinc-400 hover:text-[#14181D] dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </footer>

      {/* Asistente inteligente flotante integrado en ambas vistas */}
      {entryMode !== 'selection' && (
        <AssistantDrawer
          role={viewMode}
          visiblePets={assistantVisiblePets}
          onRegisterEvent={handleRegisterEvent}
          onCreateRequest={handleCreateOwnerRequest}
        />
      )}
    </div>
  );
}
