import { Capacitor, registerPlugin } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

interface DisplayModePlugin {
  setFullscreen(options: {
    enabled: boolean;
    backgroundColor?: string;
    isLight?: boolean;
  }): Promise<void>;
}

const DisplayMode = registerPlugin<DisplayModePlugin>('DisplayMode');

export interface NativeDisplayOptions {
  fullscreen: boolean;
  isLandscape: boolean;
  backgroundColor: string;
  isLight: boolean;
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
 * Applies user-configured UI & tool card scale (75% - 120%).
 */
export function applyUiScale(toolScale: number): void {
  if (typeof document === 'undefined') return;
  const clamped = Math.max(75, Math.min(120, Math.round(toolScale)));
  const factor = clamped / 100;
  const root = document.documentElement;
  root.style.setProperty('--tool-scale', String(factor));
  root.style.fontSize = clamped === 100 ? '' : `${(16 * factor).toFixed(2)}px`;
}
