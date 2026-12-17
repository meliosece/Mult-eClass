import { Capacitor, registerPlugin } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export const UI_SCALE_MIN = 70;
export const UI_SCALE_MAX = 140;
export const UI_SCALE_STEP = 10;

interface DisplayModePlugin {
  setFullscreen(options: {
    enabled: boolean;
    backgroundColor?: string;
    isLight?: boolean;
  }): Promise<void>;
  setKeepAwake(options: { enabled: boolean }): Promise<void>;
}

const DisplayMode = registerPlugin<DisplayModePlugin>('DisplayMode');

export interface NativeDisplayOptions {
  fullscreen: boolean;
  isLandscape: boolean;
  backgroundColor: string;
  isLight: boolean;
}

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
}

let activeWakeLock: WakeLockSentinelLike | null = null;
let wakeLockDesired = false;
let visibilityListenerAttached = false;

async function applyWebWakeLock(enabled: boolean): Promise<void> {
  if (typeof navigator === 'undefined') return;
  const nav = navigator as Navigator & {
    wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
  };
  if (!nav.wakeLock) return;

  if (enabled) {
    try {
      if (!activeWakeLock || activeWakeLock.released) {
        activeWakeLock = await nav.wakeLock.request('screen');
      }
    } catch {
      // ignore if browser blocks wake lock (e.g. battery saver or hidden tab)
    }
  } else if (activeWakeLock) {
    try {
      await activeWakeLock.release();
    } catch {
      // ignore
    }
    activeWakeLock = null;
  }
}

/**
 * Keeps the screen awake via native Android FLAG_KEEP_SCREEN_ON
 * or the browser Screen Wake Lock API.
 */
export async function syncKeepScreenAwake(enabled: boolean): Promise<void> {
  wakeLockDesired = enabled;

  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-keep-awake', enabled ? 'true' : 'false');
    if (!visibilityListenerAttached && !Capacitor.isNativePlatform()) {
      visibilityListenerAttached = true;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && wakeLockDesired) {
          void applyWebWakeLock(true);
        }
      });
    }
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await DisplayMode.setKeepAwake({ enabled });
    } catch {
      // ignore if plugin unavailable
    }
    return;
  }

  await applyWebWakeLock(enabled);
}

/**
 * Synchronizes Android native edge-to-edge fullscreen / display-cutout mode
 * and system bar styling, plus CSS data attributes for responsive layout.
 */
export async function syncDisplayMode(opts: NativeDisplayOptions): Promise<void> {
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-landscape', opts.isLandscape ? 'true' : 'false');
    root.setAttribute('data-landscape-fullscreen', opts.fullscreen ? 'true' : 'false');
  }

  if (!Capacitor.isNativePlatform()) return;

  try {
    await DisplayMode.setFullscreen({
      enabled: opts.fullscreen,
      backgroundColor: opts.backgroundColor,
      isLight: opts.isLight,
    });
  } catch {
    // Fallback to @capacitor/status-bar if native plugin isn't registered
    try {
      if (opts.fullscreen) {
        await StatusBar.setOverlaysWebView({ overlay: true });
        await StatusBar.hide();
      } else {
        await StatusBar.setOverlaysWebView({ overlay: false });
        await StatusBar.show();
        await StatusBar.setBackgroundColor({ color: opts.backgroundColor });
        await StatusBar.setStyle({ style: opts.isLight ? Style.Light : Style.Dark });
      }
    } catch {
      // ignore on unsupported platforms
    }
  }
}

/**
 * Applies user-configured UI & tool card scale (70% - 140%).
 */
export function applyUiScale(toolScale: number): void {
  if (typeof document === 'undefined') return;
  const clamped = Math.max(UI_SCALE_MIN, Math.min(UI_SCALE_MAX, Math.round(toolScale)));
  const factor = clamped / 100;
  const root = document.documentElement;
  root.style.setProperty('--tool-scale', String(factor));
  root.style.fontSize = clamped === 100 ? '' : `${(16 * factor).toFixed(2)}px`;
}
