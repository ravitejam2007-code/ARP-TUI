import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

let packageVersion = '1.0.0';
try {
  const dirname = path.dirname(fileURLToPath(import.meta.url));
  const pkgPath = path.resolve(dirname, '../../package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
  if (pkg && pkg.version) packageVersion = pkg.version;
} catch {
  // Single-source version fallback
}

export const APP_VERSION = packageVersion;
