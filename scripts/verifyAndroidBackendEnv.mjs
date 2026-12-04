#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const FORBIDDEN_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '10.0.2.2',
  '::1',
  '[::1]',
]);

export function validateAndroidBackendUrl(rawValue) {
  const trimmed = (rawValue || '').trim();
  if (!trimmed) {
    return {
      ok: false,
      error:
        'VITE_API_BASE_URL kosong. Isi GitHub Actions Secret VITE_API_BASE_URL (atau env shell sebelum npm run cap:sync) dengan URL HTTPS Cloud Run produksi LIFORA.',
    };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: `Format VITE_API_BASE_URL tidak valid: "${trimmed}". Gunakan format https://<domain-cloud-run>.`,
    };
  }

  if (parsed.protocol !== 'https:') {
    return {
      ok: false,
      error: `VITE_API_BASE_URL wajib menggunakan HTTPS (ditemukan protokol "${parsed.protocol}").`,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: 'VITE_API_BASE_URL tidak boleh mengandung kredensial pada URL.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isLoopbackIpv4 = /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
  const isPrivateLoopback =
    FORBIDDEN_HOSTS.has(host) ||
    isLoopbackIpv4 ||
    host.endsWith('.local') ||
    host.endsWith('.localhost');

  if (isPrivateLoopback) {
    return {
      ok: false,
      error: `VITE_API_BASE_URL tidak boleh menggunakan localhost atau alamat loopback ("${host}"). Gunakan URL HTTPS Cloud Run produksi.`,
    };
  }

  // Must be a valid domain with at least one dot and legal hostname characters
  const validHostname = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
    host
  );
  if (!validHostname) {
    return {
      ok: false,
      error: `Hostname pada VITE_API_BASE_URL tidak valid: "${host}".`,
    };
  }

  return { ok: true, origin: parsed.origin };
}

function findOriginInAssets(assetsDir, expectedOrigin) {
  if (!fs.existsSync(assetsDir)) return false;
  const files = fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js'));
  for (const file of files) {
    const content = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    if (content.includes(expectedOrigin)) {
      return true;
    }
  }
  return false;
}

const mode = process.argv[2] || '--pre-build';
const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  const result = validateAndroidBackendUrl(process.env.VITE_API_BASE_URL);
  if (!result.ok) {
    if (process.env.GITHUB_ACTIONS === 'true') {
      console.error(`::error::${result.error}`);
    } else {
      console.error(`ERROR [Android Backend Env]: ${result.error}`);
    }
    process.exit(1);
  }

  if (mode === '--pre-build') {
    console.log(`OK [Pre-build]: VITE_API_BASE_URL tervalidasi (${result.origin})`);
    process.exit(0);
  }

  if (mode === '--post-sync') {
    const root = process.cwd();
    const distAssets = path.join(root, 'dist', 'assets');
    const androidAssets = path.join(root, 'android', 'app', 'src', 'main', 'assets', 'public', 'assets');

    const inDist = findOriginInAssets(distAssets, result.origin);
    const inAndroid = findOriginInAssets(androidAssets, result.origin);

    if (!inDist || !inAndroid) {
      const msg = `VITE_API_BASE_URL (${result.origin}) tidak ditemukan tertanam pada bundle (dist=${inDist}, androidAssets=${inAndroid}). Pastikan VITE_API_BASE_URL diteruskan ke vite build sebelum cap sync.`;
      if (process.env.GITHUB_ACTIONS === 'true') {
        console.error(`::error::${msg}`);
      } else {
        console.error(`ERROR [Post-sync]: ${msg}`);
      }
      process.exit(1);
    }

    console.log(
      `OK [Post-sync]: Backend produksi (${result.origin}) terverifikasi tertanam di dist/ dan android/app/src/main/assets/public/.`
    );
    process.exit(0);
  }

  console.error(`Unknown mode: ${mode}. Use --pre-build or --post-sync.`);
  process.exit(1);
}
