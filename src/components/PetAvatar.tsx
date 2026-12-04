import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import type { Species } from '../types';
import { getSpeciesEmoji } from '../utils/datesAndAlerts';

interface PetAvatarProps {
  nombre: string;
  especie: Species;
  fotoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
  onEditClick?: () => void;
}

export function PetAvatar({
  nombre,
  especie,
  fotoUrl,
  size = 'md',
  onEditClick,
}: PetAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [fotoUrl]);

  const sizeClasses = {
    sm: 'w-12 h-12 rounded-xl text-xl',
    md: 'w-16 h-16 rounded-2xl text-2xl',
    lg: 'w-24 h-24 sm:w-28 sm:h-28 rounded-2xl text-4xl',
  }[size];

  const showImage = Boolean(fotoUrl) && !imgError;

  const avatarBox = (
    <div
      className={`${sizeClasses} shrink-0 overflow-hidden border border-[#C0E1F4] dark:border-[#234154] bg-gradient-to-br from-[#D7EFFC] via-[#EFF8FD] to-[#FCECEF] dark:from-[#143042] dark:to-[#1E2933] flex items-center justify-center select-none`}
    >
      {showImage ? (
        <img
          src={fotoUrl}
          alt={`Foto de ${nombre}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-label={especie} role="img">
          {getSpeciesEmoji(especie)}
        </span>
      )}
    </div>
  );

  if (!onEditClick) {
    return avatarBox;
  }

  return (
    <div className="relative inline-block shrink-0 group">
      {avatarBox}
      <button
        type="button"
        onClick={onEditClick}
        aria-label={`Editar foto de ${nombre}`}
        title={`Cambiar foto de ${nombre}`}
        className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#1D82B8] hover:bg-[#156996] text-white border-2 border-white dark:border-[#111E27] shadow-sm flex items-center justify-center transition-transform group-hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D82B8]"
      >
        <Camera className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
