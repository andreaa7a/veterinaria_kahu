import { Facebook, Instagram, MessageCircle, Share2 } from 'lucide-react';
import { buildWhatsAppUrl } from '../utils/datesAndAlerts';

export const CLINIC_WHATSAPP_PHONE = '316 249 2382';

interface ClinicSocialLinksProps {
  compact?: boolean;
  petContextName?: string;
}

export function ClinicSocialLinks({
  compact = false,
  petContextName,
}: ClinicSocialLinksProps) {
  const defaultMessage = petContextName
    ? `¡Hola KAHU Centro Veterinario! 🐾 Les escribo para consultar sobre ${petContextName}.`
    : '¡Hola KAHU Centro Veterinario! 🐾 Quiero hacer una consulta o agendar un cuidado para mi peludo.';

  const clinicWaUrl = buildWhatsAppUrl(CLINIC_WHATSAPP_PHONE, defaultMessage);

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={clinicWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1D82B8] hover:bg-[#156996] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>WhatsApp clínica</span>
        </a>
        <a
          href="https://www.instagram.com/kahu_veterinaria/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram de KAHU Centro Veterinario"
          className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Instagram className="w-3.5 h-3.5 text-[#C95D6D] dark:text-[#E8919E]" aria-hidden="true" />
          <span>Instagram</span>
        </a>
        <a
          href="https://facebook.com/kahuveterinaria"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Facebook de KAHU Centro Veterinario"
          className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Facebook className="w-3.5 h-3.5 text-[#1D82B8] dark:text-[#75C9F5]" aria-hidden="true" />
          <span>Facebook</span>
        </a>
        <a
          href="https://tiktok.com/@kahu_veterinaria"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="TikTok de KAHU Centro Veterinario"
          className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Share2 className="w-3.5 h-3.5 text-[#14181D] dark:text-zinc-200" aria-hidden="true" />
          <span>TikTok</span>
        </a>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#C8E6F7] dark:border-[#1F394A] bg-white dark:bg-[#111E27] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="space-y-1">
        <h3 className="text-base sm:text-lg font-display font-bold text-[#14181D] dark:text-zinc-50">
          🐾 ¿Tienes dudas? Habla directo con KAHU Veterinaria
        </h3>
        <p className="text-xs sm:text-sm text-[#4B5E6B] dark:text-zinc-300">
          Escríbenos al WhatsApp de la clínica o síguenos en @kahu_veterinaria para tips de cuidado y jornadas.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <a
          href={clinicWaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D82B8] hover:bg-[#156996] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>WhatsApp KAHU</span>
        </a>

        <a
          href="https://www.instagram.com/kahu_veterinaria/"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Instagram className="w-4 h-4 text-[#C95D6D] dark:text-[#E8919E]" aria-hidden="true" />
          <span>Instagram</span>
        </a>

        <a
          href="https://facebook.com/kahuveterinaria"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Facebook className="w-4 h-4 text-[#1D82B8] dark:text-[#75C9F5]" aria-hidden="true" />
          <span>Facebook</span>
        </a>

        <a
          href="https://tiktok.com/@kahu_veterinaria"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C0E1F4] dark:border-[#234154] bg-[#F5FBFE] dark:bg-[#0D1820] hover:bg-[#E1F3FD] dark:hover:bg-[#163142] text-[#14181D] dark:text-zinc-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <Share2 className="w-4 h-4 text-[#14181D] dark:text-zinc-200" aria-hidden="true" />
          <span>TikTok</span>
        </a>
      </div>
    </div>
  );
}
