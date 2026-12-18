import { safeJsonParse, validateBackupPayload, BackupPayload } from './security';

const PREFIX = 'multeclass_v1_';

export function loadState<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return safeJsonParse<T>(raw, fallback);
  } catch {
    return fallback;
  }
}

export function saveState<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function exportAllLocalData(): string {
  const data: Record<string, unknown> = {};
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const fullKey = window.localStorage.key(i);
      if (fullKey && fullKey.startsWith(PREFIX)) {
        const shortKey = fullKey.slice(PREFIX.length);
        data[shortKey] = safeJsonParse(window.localStorage.getItem(fullKey), null);
      }
    }
  } catch {
    // ignore storage access issues
  }
  const payload: BackupPayload = {
    schema: 'mult-eclass-backup-v1',
    exportedAt: new Date().toISOString(),
    data,
  };
  return JSON.stringify(payload, null, 2);
}

export function importAllLocalData(jsonString: string): { ok: boolean; count: number; error?: string } {
  const payload = validateBackupPayload(jsonString);
  if (!payload) {
    return { ok: false, count: 0, error: 'Invalid or unsafe Mult-eClass backup file.' };
  }
  const allowedKeys = new Set([
    'settings',
    'timers',
    'alarms',
    'combatants',
    'party_presets',
    'notes',
    'dice_history',
    'dice_macros',
    'bookmarks',
    'shop_cart',
    'custom_objects',
    'vault_items',
  ]);
  let count = 0;
  for (const [k, v] of Object.entries(payload.data)) {
    if (!allowedKeys.has(k)) continue;
    saveState(k, v);
    count++;
  }
  return { ok: true, count };
}
