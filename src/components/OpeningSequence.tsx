import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { getGreetingByTime } from '../services/baybookService';
import {
  areImagesReady,
  backgroundPreload,
  preloadImages,
} from '../services/imageLoader';
import { SITE_DATA } from '../siteData';
import { UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { IllustrationImage } from './IllustrationImage';
import { LoadingStateView } from './LoadingStateView';

interface OpeningSequenceProps {
  user: UserProfile | null;
  onComplete: () => void;
}

export function OpeningSequence({ user, onComplete }: OpeningSequenceProps) {
  const prefersReducedMotion = useReducedMotion();
  const greeting = getGreetingByTime();
  const [ready, setReady] = useState(() =>
    areImagesReady([SITE_DATA.images.logo, SITE_DATA.images.welcome])
  );

  const nextScreenImages = user
    ? [SITE_DATA.images.home, SITE_DATA.images.noBookings]
    : [SITE_DATA.images.login, SITE_DATA.images.home];

  useEffect(() => {
    if (ready) {
      backgroundPreload(nextScreenImages);
      return;
    }

    let cancelled = false;
    void preloadImages([SITE_DATA.images.logo, SITE_DATA.images.welcome], 8000).then(() => {
      if (!cancelled) {
        setReady(true);
        backgroundPreload(nextScreenImages);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    const duration = prefersReducedMotion ? 1000 : 2800;
    const timer = window.setTimeout(onComplete, duration);
    return () => window.clearTimeout(timer);
  }, [ready, onComplete, prefersReducedMotion]);

  if (!ready) {
    return <LoadingStateView subtext="Loading BayBook..." />;
  }

  const lineOne = user ? `Hello, ${user.firstName}.` : 'Your car,';
  const lineTwo = user ? `${greeting}.` : 'in expert hands.';
  const subtext = user
    ? 'Your car, in expert hands. Taking you to your dashboard.'
    : 'Hey there. Reserve a private service bay at BayBook in under a minute.';

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0.05 : 0.25 }}
      className="flex min-h-[100dvh] flex-col bg-[var(--color-bg)] px-4 pb-safe pt-5 text-[var(--color-text)] md:px-6 lg:px-10"
    >
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-between py-2 md:max-w-[1200px]">
        {/* Top Logo + Skip */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-h-[44px] items-center">
            <BrandLogo />
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg px-3 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]"
          >
            Skip
          </button>
        </div>

        {/* Center Content: stacked on mobile, 2 columns on tablet/desktop */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.1 : 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="my-auto flex flex-col items-center py-6 text-center md:grid md:grid-cols-12 md:items-center md:gap-10 md:text-left lg:gap-16"
        >
          <div className="w-full md:col-span-6">
            <IllustrationImage
              src={SITE_DATA.images.welcome}
              alt="Car service professionals ready to care for your vehicle"
              className="mb-6 md:mb-0"
              imgClassName="max-h-[38dvh] md:max-h-[400px] lg:max-h-[480px]"
            />
          </div>

          <div className="flex w-full max-w-[480px] flex-col items-center md:col-span-6 md:items-start">
            <h1 className="font-heading text-3xl font-bold leading-tight text-[var(--color-text)] sm:text-4xl lg:text-5xl">
              <span className="block">{lineOne}</span>
              <span className="block text-[var(--color-accent)]">{lineTwo}</span>
            </h1>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)] md:text-base">
              {subtext}
            </p>

            {/* Tablet/Desktop button inline with copy */}
            <div className="mt-6 hidden w-full max-w-[320px] md:block">
              <button
                type="button"
                onClick={onComplete}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-accent-hover)]"
              >
                <span>{user ? 'Continue to Home' : 'Get started'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Mobile Full-width Primary Button (unchanged below 768px) */}
        <div className="pb-4 pt-2 md:hidden">
          <button
            type="button"
            onClick={onComplete}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-accent-hover)]"
          >
            <span>{user ? 'Continue to Home' : 'Get started'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Quiet desktop bottom spacer */}
        <div className="hidden md:block" />
      </div>
    </motion.div>
  );
}
