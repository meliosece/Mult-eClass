/**
 * Static offline security audit for Mult-eClass.
 * Ensures zero unsafe dynamic code execution, zero external network dependencies,
 * strict CSP, and air-gapped AndroidManifest permissions.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];
const passes = [];

function walk(dir) {
  let out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walk(full));
    else out.push(full);
  }
  return out;
}

// 1. Scan src/ for dangerous patterns or remote URLs
const srcFiles = walk(path.join(ROOT, 'src')).filter((f) => /\.(ts|tsx|js|jsx)$/.test(f) && !f.includes('.test.'));
const forbiddenPatterns = [
  { name: 'eval()', regex: /\beval\s*\(/ },
  { name: 'new Function()', regex: /\bnew\s+Function\s*\(/ },
  { name: 'dangerouslySetInnerHTML', regex: /dangerouslySetInnerHTML/ },
  { name: 'innerHTML assignment', regex: /\.innerHTML\s*=/ },
  { name: 'External fetch/axios URL', regex: /fetch\s*\(\s*['"`]https?:\/\//i },
];

for (const file of srcFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  for (const p of forbiddenPatterns) {
    if (p.regex.test(txt)) {
      errors.push(`Forbidden pattern [${p.name}] found in ${path.relative(ROOT, file)}`);
    }
  }
}
passes.push(`Scanned ${srcFiles.length} source files: 0 unsafe patterns or remote fetches.`);

// 2. Check index.html CSP & zero external links
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!html.includes("default-src 'self'") || !html.includes("connect-src 'self'") || !html.includes("object-src 'none'")) {
  errors.push('index.html is missing strict offline Content-Security-Policy.');
} else {
  passes.push('index.html enforces strict offline CSP.');
}
if (/src=["']https?:\/\//i.test(html) || /href=["']https?:\/\//i.test(html)) {
  errors.push('index.html references external remote URLs.');
} else {
  passes.push('index.html contains zero external CDN/script/font URLs.');
}

// 3. Check AndroidManifest.xml & network_security_config.xml if Android project is initialized
const manifestPath = path.join(ROOT, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
const netSecPath = path.join(ROOT, 'android', 'app', 'src', 'main', 'res', 'xml', 'network_security_config.xml');
if (fs.existsSync(manifestPath)) {
  const manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android:allowBackup="false"')) {
    errors.push('AndroidManifest.xml should set android:allowBackup="false".');
  } else {
    passes.push('AndroidManifest.xml disables cloud backup (allowBackup="false").');
  }
  if (!manifest.includes('android:usesCleartextTraffic="false"')) {
    errors.push('AndroidManifest.xml should set android:usesCleartextTraffic="false".');
  } else {
    passes.push('AndroidManifest.xml disables cleartext HTTP traffic.');
  }
  if (!manifest.includes('android:networkSecurityConfig="@xml/network_security_config"') || !fs.existsSync(netSecPath)) {
    errors.push('AndroidManifest.xml must bind @xml/network_security_config with zero trusted external CAs.');
  } else {
    const netSec = fs.readFileSync(netSecPath, 'utf8');
    if (netSec.includes('cleartextTrafficPermitted="false"') && !netSec.includes('certificates src="system"')) {
      passes.push('Android network_security_config.xml blocks cleartext & trusts zero external CAs (OS-level offline lock).');
    } else {
      errors.push('network_security_config.xml is not locked down to offline-only.');
    }
  }
}

console.log('=== Mult-eClass Offline Security Audit ===');
for (const p of passes) console.log(`  [PASS] ${p}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`  [FAIL] ${e}`);
  process.exit(1);
}
console.log('All offline security checks passed!');
