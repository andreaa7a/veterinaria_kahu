import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Check, Link2, Trash2, Upload, X } from 'lucide-react';
import type { Species } from '../types';
import { resizeImageFileToDataUrl } from '../utils/imageUpload';
import { PetAvatar } from './PetAvatar';

interface PetPhotoModalProps {
  isOpen: boolean;
  petNombre: string;
  petEspecie: Species;
  currentFotoUrl?: string;
  onClose: () => void;
  onSave: (newFotoUrl?: string) => void;
}

export function PetPhotoModal({
  isOpen,
  petNombre,
  petEspecie,
  currentFotoUrl,
  onClose,
  onSave,
}: PetPhotoModalProps) {
  const [draftUrl, setDraftUrl] = useState(currentFotoUrl || '');
  const [urlInput, setUrlInput] = useState(
    currentFotoUrl && !currentFotoUrl.startsWith('data:') ? currentFotoUrl : ''
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDraftUrl(currentFotoUrl || '');
    setUrlInput(
      currentFotoUrl && !currentFotoUrl.startsWith('data:') ? currentFotoUrl : ''
    );
    setErrorMsg(null);
    setIsProcessing(false);
  }, [isOpen, currentFotoUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setIsProcessing(true);
    try {
      const compressedDataUrl = await resizeImageFileToDataUrl(file);
      setDraftUrl(compressedDataUrl);
      setUrlInput('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar esa imagen. Intenta con otro archivo.'
      );
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  const handleUrlInputChange = (val: string) => {
    setUrlInput(val);
    setErrorMsg(null);
    setDraftUrl(val.trim());
  };

  const handleClearPhoto = () => {
    setDraftUrl('');
    setUrlInput('');
    setErrorMsg(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draftUrl.trim();
    if (
      cleaned &&
      !cleaned.startsWith('data:image/') &&
      !cleaned.startsWith('http://') &&
      !cleaned.startsWith('https://') &&
      !cleaned.startsWith('/')
    ) {
      setErrorMsg(
        'Por favor pega un enlace válido (que empiece por https://) o sube una foto desde tu dispositivo.'
      );
      return;
    }
    onSave(cleaned || undefined);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1319]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pet-photo-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] shadow-xl overflow-hidden">
        {/* Encabezado */}
        <div className="px-6 py-4 border-b border-[#E6F4FC] dark:border-[#1E3B4D] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E1F3FD] dark:bg-[#163142] text-[#1D82B8] dark:text-[#75C9F5] flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="pet-photo-modal-title"
                className="text-base sm:text-lg font-bold text-[#14181D] dark:text-zinc-50 truncate"
              >
                Foto de {petNombre}
              </h2>
              <p className="text-xs text-[#5A707E] dark:text-zinc-400">
                Sube una foto o pega un enlace de imagen
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="w-9 h-9 rounded-xl text-[#5A707E] hover:text-[#14181D] dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-[#F5FBFE] dark:hover:bg-[#163142] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Contenido */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Vista previa centrada */}
          <div className="flex flex-col items-center gap-3">
            <PetAvatar
              nombre={petNombre}
              especie={petEspecie}
              fotoUrl={draftUrl || undefined}
              size="lg"
            />
            <span className="text-xs text-[#5A707E] dark:text-zinc-400">
              {draftUrl
                ? 'Vista previa actual'
                : 'Sin foto (se mostrará el ícono de especie)'}
            </span>
          </div>

          {/* Subir archivo desde dispositivo */}
          <div className="space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
              aria-label={`Subir foto de ${petNombre}`}
            />
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border-2 border-dashed border-[#8CCDF0] dark:border-[#295E7C] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#156996] dark:text-[#75C9F5] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>
                {isProcessing
                  ? 'Procesando imagen...'
                  : 'Subir foto desde tu celular o PC'}
              </span>
            </button>
          </div>

          {/* O pegar enlace de imagen */}
          <div className="space-y-1.5">
            <label
              htmlFor="pet-photo-url-input"
              className="block text-xs font-medium text-[#2A3741] dark:text-zinc-300"
            >
              O pega un enlace (URL) de la imagen
            </label>
            <div className="relative">
              <Link2
                className="w-4 h-4 text-[#637B8A] dark:text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="pet-photo-url-input"
                type="text"
                value={urlInput}
                onChange={(e) => handleUrlInputChange(e.target.value)}
                placeholder="https://ejemplo.com/foto-mascota.jpg"
                className="w-full min-h-[44px] pl-10 pr-3.5 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] text-[#14181D] dark:text-zinc-100 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
              />
            </div>
          </div>

          {errorMsg && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-200"
            >
              {errorMsg}
            </p>
          )}

          {/* Botones de acción */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6F4FC] dark:border-[#1E3B4D]">
            {draftUrl ? (
              <button
                type="button"
                onClick={handleClearPhoto}
                className="min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold text-[#B04A59] dark:text-[#E8919E] hover:bg-[#FDF0F2] dark:hover:bg-[#2E181C]/60 inline-flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>Quitar foto</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#0D1820] hover:bg-[#F5FBFE] dark:hover:bg-[#163142] text-sm font-semibold text-[#4B5E6B] dark:text-zinc-300 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isProcessing}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Guardar foto</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
