interface KahuLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Logo oficial de KAHU Centro Veterinario & Pet Shop:
 * Círculo celeste pastel (#A9DFFA) con huella en carbón (#14181D) que integra
 * las siluetas de perro y gato, y tipografía redondeada KAHU.
 */
export function KahuLogo({ size = 'md', className = '' }: KahuLogoProps) {
  const dimensions = {
    sm: 'w-9 h-9',
    md: 'w-12 h-12',
    lg: 'w-24 h-24',
  }[size];

  return (
    <div
      className={`${dimensions} rounded-full shrink-0 select-none overflow-hidden ring-2 ring-[#7ECAF0] dark:ring-[#2B5D7A] shadow-sm bg-[#A9DFFA] ${className}`}
      aria-label="Logo KAHU Centro Veterinario"
      role="img"
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Fondo circular celeste pastel KAHU */}
        <circle cx="60" cy="60" r="60" fill="#A9DFFA" />

        {/* Cuatro dedos de la huella en negro carbón */}
        <ellipse
          cx="34"
          cy="34"
          rx="6.2"
          ry="8.4"
          transform="rotate(-24 34 34)"
          fill="#14181D"
        />
        <ellipse
          cx="50"
          cy="24"
          rx="6.4"
          ry="8.8"
          transform="rotate(-8 50 24)"
          fill="#14181D"
        />
        <ellipse
          cx="70"
          cy="24"
          rx="6.4"
          ry="8.8"
          transform="rotate(8 70 24)"
          fill="#14181D"
        />
        <ellipse
          cx="86"
          cy="34"
          rx="6.2"
          ry="8.4"
          transform="rotate(24 86 34)"
          fill="#14181D"
        />

        {/* Almohadilla principal de la huella */}
        <path
          d="M60 36C44.5 36 33.5 47.5 33.5 59.8C33.5 67.2 39.2 71.8 46.8 70.6C51.6 69.8 55.5 68.5 60 68.5C64.5 68.5 68.4 69.8 73.2 70.6C80.8 71.8 86.5 67.2 86.5 59.8C86.5 47.5 75.5 36 60 36Z"
          fill="#14181D"
        />

        {/* Silueta negativa de perro (izquierda) y gato (derecha) dentro de la almohadilla */}
        {/* Perro mirando a la derecha */}
        <path
          d="M41.5 69.2C42.2 63.5 44.8 59.5 47.2 57.5L46.4 52.8C46.2 51.3 47.3 50.2 48.6 50.8L51.5 52.2C53.2 51.7 54.8 52.3 55.6 53.5L58.4 54.8C59.3 55.3 59.4 56.6 58.6 57.3L56.4 58.8C56.8 61.5 57.5 65.5 58.2 69.0H41.5Z"
          fill="#A9DFFA"
        />
        {/* Gato sentado mirando a la izquierda */}
        <path
          d="M78.2 69.2C77.8 64.5 76.2 61.2 74.0 59.2C75.2 57.6 75.2 55.2 74.2 53.2L73.5 49.4L70.8 51.6C69.6 51.2 68.2 51.2 67.0 51.6L64.3 49.4L63.6 53.2C62.6 55.2 62.6 57.8 63.8 59.5C61.8 61.8 60.8 65.2 60.5 69.0H78.2Z"
          fill="#A9DFFA"
        />

        {/* Tipografía redondeada KAHU */}
        <text
          x="60"
          y="96"
          textAnchor="middle"
          fill="#14181D"
          fontFamily="'Fredoka', 'Nunito', ui-sans-serif, sans-serif"
          fontWeight="700"
          fontSize="24"
          letterSpacing="0.03em"
        >
          KAHU
        </text>
      </svg>
    </div>
  );
}
