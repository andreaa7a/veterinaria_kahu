import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import type { AlertLevel } from '../types';

interface StatusIndicatorProps {
  nivel: AlertLevel;
  estadoTexto: string;
  detalleTexto?: string;
  compact?: boolean;
}

export function StatusIndicator({
  nivel,
  estadoTexto,
  detalleTexto,
  compact = false,
}: StatusIndicatorProps) {
  const config = {
    red: {
      icon: AlertCircle,
      emoji: '🔴',
      textClass: 'text-red-700 dark:text-red-400',
      iconClass: 'text-red-600 dark:text-red-400',
    },
    yellow: {
      icon: Clock,
      emoji: '🟡',
      textClass: 'text-amber-700 dark:text-amber-400',
      iconClass: 'text-amber-600 dark:text-amber-400',
    },
    green: {
      icon: CheckCircle2,
      emoji: '🟢',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      iconClass: 'text-emerald-600 dark:text-emerald-400',
    },
  }[nivel];

  const Icon = config.icon;

  return (
    <div className="inline-flex items-center gap-2 text-sm">
      <Icon className={`w-4 h-4 shrink-0 ${config.iconClass}`} aria-hidden="true" />
      <span className={`font-semibold whitespace-nowrap ${config.textClass}`}>
        {estadoTexto}
      </span>
      {!compact && detalleTexto && (
        <>
          <span className="text-stone-400 dark:text-zinc-600" aria-hidden="true">
            ·
          </span>
          <span className="text-stone-700 dark:text-zinc-300 tabular-nums">
            {detalleTexto}
          </span>
        </>
      )}
    </div>
  );
}
