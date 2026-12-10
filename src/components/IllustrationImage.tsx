import { useState } from 'react';
import { Car } from 'lucide-react';
import { getImageStatus } from '../services/imageLoader';

interface IllustrationImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Displays an illustration strictly with object-fit: contain over a clean white surface,
 * capped at ~40% of screen on mobile and max 480px on desktop, with a plain placeholder if loading failed.
 */
export function IllustrationImage({
  src,
  alt,
  className = '',
  imgClassName = '',
}: IllustrationImageProps) {
  const [failed, setFailed] = useState(() => getImageStatus(src) === 'failed');

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex h-40 max-h-[38dvh] w-full flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 text-center lg:max-h-[480px] ${className}`}
      >
        <Car className="h-9 w-9 text-[var(--color-accent)]" strokeWidth={1.5} />
        <p className="mt-2 text-xs text-[var(--color-text-secondary)]">{alt}</p>
      </div>
    );
  }

  return (
    <div
      className={`flex w-full items-center justify-center bg-[var(--color-bg)] ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`max-h-[38dvh] w-full object-contain lg:max-h-[480px] ${imgClassName}`}
      />
    </div>
  );
}
