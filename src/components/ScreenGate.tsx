import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  areImagesReady,
  backgroundPreload,
  preloadImages,
} from '../services/imageLoader';
import { LoadingStateView } from './LoadingStateView';

interface ScreenGateProps {
  requiredImages: string[];
  nextImages?: string[];
  loaderText?: string;
  className?: string;
  children: React.ReactNode;
}

export function ScreenGate({
  requiredImages,
  nextImages = [],
  loaderText,
  className = '',
  children,
}: ScreenGateProps) {
  const prefersReducedMotion = useReducedMotion();
  const key = requiredImages.filter(Boolean).join('|');

  const [ready, setReady] = useState(() => areImagesReady(requiredImages));

  useEffect(() => {
    let cancelled = false;

    if (areImagesReady(requiredImages)) {
      setReady(true);
      backgroundPreload(nextImages);
      return;
    }

    setReady(false);
    void preloadImages(requiredImages, 8000).then(() => {
      if (!cancelled) {
        setReady(true);
        backgroundPreload(nextImages);
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!ready) {
    return <LoadingStateView subtext={loaderText} />;
  }

  return (
    <motion.div
      key={key || 'screen-ready'}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0.05 : 0.25, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
