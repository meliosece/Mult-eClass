/**
 * Single-source-of-truth version manager for Mult-eClass.
 *
 * Versioning Policy:
 *   Unless explicitly instructed otherwise by the developer, ONLY increment the
 *   smallest digit `z` in `x.y.z` (patch bump: e.g. 1.1.3 -> 1.1.4 -> 1.1.5)
 *   until the developer decides to move to 1.2.x or a new major version.
 *
 * Usage:
 *   node scripts/version.mjs sync
 *   node scripts/version.mjs bump                (defaults to patch / z increment)
 *   node scripts/version.mjs bump <patch|minor|major|x.y.z>
 *
 * Keeps package.json, package-lock.json, android/app/build.gradle,
 * and src/version.ts synchronized from one SemVer version string.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PKG_PATH = path.join(ROOT, 'package.json');
const LOCK_PATH = path.join(ROOT, 'package-lock.json');
const GRADLE_PATH = path.join(ROOT, 'android', 'app', 'build.gradle');
const TS_VERSION_PATH = path.join(ROOT, 'src', 'version.ts');

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

function parseSemver(ver) {
  const clean = String(ver).trim().replace(/^v/i, '');
  const m = SEMVER_RE.exec(clean);
  if (!m) {
    throw new Error(`Invalid SemVer version "${ver}". Expected format: X.Y.Z (e.g. 1.1.1).`);
  }
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    raw: `${Number(m[1])}.${Number(m[2])}.${Number(m[3])}`,
  };
}

function computeVersionCode({ major, minor, patch }) {
  // Deterministic monotonic Android versionCode (e.g. 1.1.1 -> 10101)
  return major * 10000 + minor * 100 + patch;
}

function bumpSemver(current, target) {
  const cur = parseSemver(current);
  if (target === 'major') return `${cur.major + 1}.0.0`;
  if (target === 'minor') return `${cur.major}.${cur.minor + 1}.0`;
  if (target === 'patch') return `${cur.major}.${cur.minor}.${cur.patch + 1}`;
  return parseSemver(target).raw;
}

function syncVersion(versionStr) {
  const parsed = parseSemver(versionStr);
  const versionCode = computeVersionCode(parsed);

  // 1. package.json
  const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
  pkg.version = parsed.raw;
  fs.writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

  // 2. package-lock.json (if present)
  if (fs.existsSync(LOCK_PATH)) {
    const lock = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8'));
    lock.version = parsed.raw;
    if (lock.packages && lock.packages['']) {
      lock.packages[''].version = parsed.raw;
    }
    fs.writeFileSync(LOCK_PATH, JSON.stringify(lock, null, 2) + '\n', 'utf8');
  }

  // 3. android/app/build.gradle
  if (fs.existsSync(GRADLE_PATH)) {
    let gradle = fs.readFileSync(GRADLE_PATH, 'utf8');
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
    gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${parsed.raw}"`);
    fs.writeFileSync(GRADLE_PATH, gradle, 'utf8');
  }

  // 4. src/version.ts
  const tsContent = `// Auto-synced by scripts/version.mjs — do not edit manually.\nexport const APP_VERSION = '${parsed.raw}';\nexport const APP_VERSION_TAG = 'v${parsed.raw}';\nexport const APP_VERSION_CODE = ${versionCode};\n`;
  fs.writeFileSync(TS_VERSION_PATH, tsContent, 'utf8');

  console.log(`Synced Mult-eClass version -> v${parsed.raw} (Android versionCode ${versionCode})`);
}

const [, , cmd = 'sync', arg] = process.argv;
const currentPkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));

if (cmd === 'sync') {
  syncVersion(currentPkg.version);
} else if (cmd === 'bump') {
  const target = arg || 'patch';
  const next = bumpSemver(currentPkg.version, target);
  syncVersion(next);
} else {
  console.error(`Unknown command "${cmd}". Use "sync" or "bump".`);
  process.exit(1);
}
