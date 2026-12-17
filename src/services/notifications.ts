import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

const CHANNEL_ID = 'multeclass_timers';
const CHANNEL_NO_BUZZ_ID = 'multeclass_timers_nobuzz';

export async function initNotifications(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore
      }
    }
    return true;
  }

  try {
    const perms = await LocalNotifications.checkPermissions();
    if (perms.display !== 'granted') {
      await LocalNotifications.requestPermissions();
    }
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Mult-eClass Timers & Alarms',
      description: 'Offline session countdown timers and scheduled real-life alarms (with vibration).',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
    await LocalNotifications.createChannel({
      id: CHANNEL_NO_BUZZ_ID,
      name: 'Mult-eClass Timers (No Buzz)',
      description: 'Offline session countdown timers without phone vibration.',
      importance: 4,
      visibility: 1,
      vibration: false,
    });
    return true;
  } catch {
    return false;
  }
}

export async function scheduleNativeNotification(opts: {
  id: number;
  title: string;
  body: string;
  at: Date;
  vibrate?: boolean;
}): Promise<void> {
  if (opts.at.getTime() <= Date.now()) return;
  if (!Capacitor.isNativePlatform()) return;
  const useBuzz = opts.vibrate !== false;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: opts.id }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: opts.id,
          title: opts.title,
          body: opts.body,
          channelId: useBuzz ? CHANNEL_ID : CHANNEL_NO_BUZZ_ID,
          schedule: { at: opts.at, allowWhileIdle: true },
          smallIcon: 'ic_stat_icon_config_sample',
          iconColor: '#ff2a5f',
        },
      ],
    });
  } catch {
    // ignore on platforms without alarm permission
  }
}

export async function cancelNativeNotification(id: number): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id }] });
  } catch {
    // ignore
  }
}

export async function triggerPhoneBuzz(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Haptics.vibrate({ duration: 450 });
      window.setTimeout(() => {
        void Haptics.vibrate({ duration: 450 }).catch(() => {});
      }, 600);
    } catch {
      // ignore
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([300, 140, 320, 140, 400]);
    } catch {
      // ignore
    }
  }
}

export async function triggerImmediateAlert(title: string, body: string, playSound = true, vibrate = true): Promise<void> {
  if (playSound) {
    playCyberChime();
  }
  if (vibrate) {
    void triggerPhoneBuzz();
  }
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Math.random() * 900000) + 100000,
            title,
            body,
            channelId: vibrate ? CHANNEL_ID : CHANNEL_NO_BUZZ_ID,
            schedule: { at: new Date(Date.now() + 250) },
          },
        ],
      });
    } catch {
      // ignore
    }
  } else if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // ignore
    }
  }
}

export async function triggerHaptic(kind: 'light' | 'medium' | 'heavy' = 'light'): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const style =
        kind === 'heavy' ? ImpactStyle.Heavy : kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light;
      await Haptics.impact({ style });
    } catch {
      // ignore
    }
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(kind === 'heavy' ? [60, 40, 80] : kind === 'medium' ? 25 : 10);
    } catch {
      // ignore
    }
  }
}

/**
 * Pure offline Web Audio synth chime (cyberpunk triad ping) — zero audio files required.
 */
export function playCyberChime(): void {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [587.33, 880, 1174.66]; // D5 -> A5 -> D6 neon arpeggio
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.11;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // ignore audio autoplay restrictions
  }
}
