import { useState } from 'react';
import { SITE_DATA } from '../siteData';

interface BrandLogoProps {
  className?: string;
}

/**
 * Responsive BayBook logo lockup sized cleanly across mobile, tablet, and desktop headers.
 */
export function BrandLogo({ className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="font-heading text-lg font-bold tracking-tight text-[var(--color-text)] lg:text-xl">
        {SITE_DATA.businessName}
      </span>
    );
  }

  return (
    <img
      src={SITE_DATA.images.logo}
      alt={SITE_DATA.businessName}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`block h-9 w-auto max-w-[140px] object-contain object-left select-none sm:h-10 lg:h-12 lg:max-w-[180px] ${className}`}
    />
  );
}
