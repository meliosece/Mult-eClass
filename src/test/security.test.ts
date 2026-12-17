import { describe, it, expect } from 'vitest';
import {
  assertLocalAssetPath,
  safeJsonParse,
  sanitizeText,
  validateBackupPayload,
} from '../services/security';
import { rollFormula } from '../tools/DiceTool';

describe('Offline Security & Input Sanitization', () => {
  it('strips control characters and enforces max length', () => {
    const raw = 'Hello\x00\x07\x1BWorld\nLine2';
    expect(sanitizeText(raw, 20)).toBe('HelloWorld\nLine2');
    expect(sanitizeText('a'.repeat(500), 10)).toHaveLength(10);
  });

  it('prevents JSON prototype pollution attacks', () => {
    const malicious = '{"name":"Safe","__proto__":{"polluted":true},"nested":{"constructor":{"x":1}}}';
    const parsed = safeJsonParse<Record<string, unknown>>(malicious, {});
    expect(parsed.name).toBe('Safe');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype.hasOwnProperty.call(parsed, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(parsed.nested as object, 'constructor')).toBe(false);
  });

  it('blocks external URLs and path traversal in asset loader', () => {
    expect(assertLocalAssetPath('./data/spells.json')).toBe('./data/spells.json');
    expect(() => assertLocalAssetPath('https://evil.example/payload.json')).toThrow();
    expect(() => assertLocalAssetPath('http://127.0.0.1/x')).toThrow();
    expect(() => assertLocalAssetPath('//cdn.example/a.json')).toThrow();
    expect(() => assertLocalAssetPath('../secret.json')).toThrow();
  });

  it('validates backup schema strictly', () => {
    expect(validateBackupPayload('not json')).toBeNull();
    expect(validateBackupPayload('{"schema":"other","data":{}}')).toBeNull();
    const valid = validateBackupPayload(
      JSON.stringify({ schema: 'mult-eclass-backup-v1', exportedAt: '2026-01-01', data: { notes: [] } })
    );
    expect(valid).not.toBeNull();
    expect(valid?.data.notes).toEqual([]);
  });
});

describe('Safe Dice Formula Engine (Zero Eval)', () => {
  it('evaluates standard, multi-term, and keep-highest dice formulas within valid bounds', () => {
    for (let i = 0; i < 20; i++) {
      const r1 = rollFormula('2d6+4');
      expect(r1.total).toBeGreaterThanOrEqual(6);
      expect(r1.total).toBeLessThanOrEqual(16);

      const r2 = rollFormula('4d6kh3');
      expect(r2.total).toBeGreaterThanOrEqual(3);
      expect(r2.total).toBeLessThanOrEqual(18);

      const r3 = rollFormula('1d20+5', 'advantage');
      expect(r3.total).toBeGreaterThanOrEqual(6);
      expect(r3.total).toBeLessThanOrEqual(25);
    }
  });
});
