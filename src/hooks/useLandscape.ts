import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

export function detectLandscape(): boolean {
  if (typeof window === 'undefined') return false;

  // On native Android/iOS, screen.orientation.type stays accurate even when
  // the soft keyboard shrinks window.innerHeight in portrait mode.
  if (Capacitor.isNativePlatform()) {
    const orientType = window.screen?.orientation?.type;
    if (typeof orientType === 'string' && orientType.length > 0) {
      return orientType.startsWith('landscape');
    }
  }

  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(orientation: landscape)').matches;
  }

  return window.innerWidth > window.innerHeight;
}

export function useLandscape(): boolean {
  const [isLandscape, setIsLandscape] = useState<boolean>(() => detectLandscape());

  useEffect(() => {
    const update = () => setIsLandscape(detectLandscape());
    update();

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(orientation: landscape)')
        : null;

    if (mql) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', update);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(update);
      }
    }

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    const screenOrient = window.screen?.orientation;
    if (screenOrient && typeof screenOrient.addEventListener === 'function') {
      screenOrient.addEventListener('change', update);
    }

    return () => {
      if (mql) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', update);
        } else if (typeof mql.removeListener === 'function') {
          mql.removeListener(update);
        }
      }
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (screenOrient && typeof screenOrient.removeEventListener === 'function') {
        screenOrient.removeEventListener('change', update);
      }
    };
  }, []);

  return isLandscape;
}
