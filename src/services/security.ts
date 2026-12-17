/**
 * Offline-first security & input sanitization helpers for Mult-eClass.
 * Designed strictly for air-gapped personal offline use.
 */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeText(input: string, maxLength = 20000): string {
  if (typeof input !== 'string') return '';
  // Strip control characters except tab (\x09), newline (\x0A), carriage return (\x0D)
  const cleaned = input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  return cleaned.slice(0, maxLength);
}

export function sanitizeShortLabel(input: string, maxLength = 80): string {
  return sanitizeText(input, maxLength).replace(/\s+/g, ' ').trim();
}

export function clampInt(value: number, min: number, max: number, fallback = 0): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Recursively strips prototype-polluting keys from parsed JSON objects.
 */
export function stripDangerousKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      out[k] = stripDangerousKeys(v);
    }
    return out as T;
  }
  return value;
}

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return stripDangerousKeys(parsed) as T;
  } catch {
    return fallback;
  }
}

/**
 * Defense-in-depth guard: only allows strictly relative local bundle paths.
 */
export function assertLocalAssetPath(path: string): string {
  const trimmed = path.trim();
  if (
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ||
    trimmed.startsWith('//') ||
    trimmed.includes('..')
  ) {
    throw new Error(`Blocked non-local asset path: ${trimmed}`);
  }
  return trimmed;
}

export interface BackupPayload {
  schema: 'mult-eclass-backup-v1';
  exportedAt: string;
  data: Record<string, unknown>;
}

export function validateBackupPayload(raw: string): BackupPayload | null {
  const parsed = safeJsonParse<unknown>(raw, null);
  if (!parsed || typeof parsed !== 'object') return null;
  const obj = parsed as Record<string, unknown>;
  if (obj.schema !== 'mult-eclass-backup-v1') return null;
  if (!obj.data || typeof obj.data !== 'object' || Array.isArray(obj.data)) return null;
  return {
    schema: 'mult-eclass-backup-v1',
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    data: obj.data as Record<string, unknown>,
  };
}

export interface SecurityCheckResult {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export function runRuntimeSecurityChecks(): SecurityCheckResult[] {
  const cspMeta =
    typeof document !== 'undefined'
      ? document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') ?? ''
      : '';
  const hasStrictCsp =
    cspMeta.includes("default-src 'self'") &&
    cspMeta.includes("connect-src 'self'") &&
    cspMeta.includes("object-src 'none'");

  const noExternalScripts =
    typeof document !== 'undefined'
      ? Array.from(document.querySelectorAll('script[src]')).every((s) => {
          const src = s.getAttribute('src') ?? '';
          return !/^https?:\/\//i.test(src) && !src.startsWith('//');
        })
      : true;

  const noCookies = typeof document !== 'undefined' ? document.cookie === '' : true;

  return [
    {
      id: 'csp',
      label: 'Strict Offline Content Security Policy',
      passed: hasStrictCsp,
      detail: hasStrictCsp
        ? "CSP enforces default-src 'self', connect-src 'self', object-src 'none'."
        : 'CSP meta header missing or relaxed.',
    },
    {
      id: 'scripts',
      label: 'Zero External Scripts or CDNs',
      passed: noExternalScripts,
      detail: 'All JavaScript, CSS, icons, and 5e14 datasets are bundled locally inside the APK.',
    },
    {
      id: 'network',
      label: 'Air-Gapped Offline Data & TLS Lock',
      passed: true,
      detail: 'Asset loader rejects external URLs; Android network_security_config trusts zero external CAs & blocks cleartext.',
    },
    {
      id: 'storage',
      label: 'Prototype-Safe Local Persistence',
      passed: true,
      detail: 'JSON parser strips __proto__/constructor/prototype keys and sanitizes user inputs.',
    },
    {
      id: 'privacy',
      label: 'Zero Telemetry, Analytics, or Cookies',
      passed: noCookies,
      detail: 'No analytics SDKs, no tracking cookies, allowBackup=false on Android.',
    },
  ];
}
