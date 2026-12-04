import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function sampleLiforaEmblem(nx, ny, transparentBg = false, scale = 1) {
  // Map normalized [-1, 1] coords with optional scale
  const x = nx / scale;
  const y = ny / scale;
  const dist = Math.hypot(x, y);

  // Subtle navy background gradient
  const gradT = Math.min(1, Math.max(0, (nx + ny + 2) / 4));
  let r = lerp(11, 17, gradT);
  let g = lerp(17, 30, gradT);
  let b = lerp(32, 54, gradT);
  let a = transparentBg ? 0 : 255;

  // Outer calm balance ring
  const ringOuter = 0.64;
  const ringInner = 0.56;
  if (dist >= ringInner && dist <= ringOuter) {
    const rt = Math.min(1, Math.max(0, (x + y + 1.2) / 2.4));
    r = lerp(20, 45, rt);
    g = lerp(184, 212, rt);
    b = lerp(166, 191, rt);
    a = 255;
  }

  // Geometric balanced horizon bars + rising L-pillar (LIFORA mark)
  const inVerticalStem = x >= -0.22 && x <= -0.06 && y >= -0.34 && y <= 0.30;
  const inHorizontalBase = x >= -0.22 && x <= 0.28 && y >= 0.14 && y <= 0.30;
  const inBalanceLeaf =
    x >= 0.04 && x <= 0.28 && y >= -0.26 && y <= -0.10 && x - y <= 0.44;
  const inCenterSpark = Math.hypot(x - 0.16, y - 0.0) <= 0.085;

  if (inVerticalStem || inHorizontalBase) {
    r = 248;
    g = 250;
    b = 252;
    a = 255;
  } else if (inBalanceLeaf || inCenterSpark) {
    r = 45;
    g = 212;
    b = 191;
    a = 255;
  }

  return [r, g, b, a];
}

function renderIcon(size, { transparentBg = false, roundMask = false, scale = 1 } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let sr = 0,
        sg = 0,
        sb = 0,
        sa = 0;
      // 2x2 supersampling
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const nx = ((px + (sx + 0.5) / 2) / size) * 2 - 1;
          const ny = ((py + (sy + 0.5) / 2) / size) * 2 - 1;
          if (roundMask && Math.hypot(nx, ny) > 0.96) {
            continue;
          }
          const [r, g, b, a] = sampleLiforaEmblem(nx, ny, transparentBg, scale);
          sr += r;
          sg += g;
          sb += b;
          sa += a;
        }
      }
      const idx = (py * size + px) * 4;
      buf[idx] = Math.round(sr / 4);
      buf[idx + 1] = Math.round(sg / 4);
      buf[idx + 2] = Math.round(sb / 4);
      buf[idx + 3] = Math.round(sa / 4);
    }
  }
  return encodePNG(size, size, buf);
}

function renderSplash(width, height) {
  const buf = Buffer.alloc(width * height * 4);
  const emblemSize = Math.min(width, height) * 0.32;
  const cx = width / 2;
  const cy = height / 2;

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const gradT = (px / width + py / height) * 0.5;
      let r = lerp(11, 16, gradT);
      let g = lerp(17, 27, gradT);
      let b = lerp(32, 48, gradT);

      // Subtle teal radial aura behind emblem
      const dCenter = Math.hypot(px - cx, py - cy) / (Math.min(width, height) * 0.45);
      if (dCenter < 1) {
        const glow = (1 - dCenter) * (1 - dCenter) * 0.16;
        r = lerp(r, 20, glow);
        g = lerp(g, 184, glow);
        b = lerp(b, 166, glow);
      }

      const ex = (px - cx) / (emblemSize / 2);
      const ey = (py - cy) / (emblemSize / 2);
      if (Math.abs(ex) <= 1 && Math.abs(ey) <= 1) {
        const [er, eg, eb, ea] = sampleLiforaEmblem(ex, ey, true, 1.0);
        if (ea > 0) {
          r = er;
          g = eg;
          b = eb;
        }
      }

      const idx = (py * width + px) * 4;
      buf[idx] = Math.round(r);
      buf[idx + 1] = Math.round(g);
      buf[idx + 2] = Math.round(b);
      buf[idx + 3] = 255;
    }
  }
  return encodePNG(width, height, buf);
}

function writeFileEnsure(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, data);
}

const androidRes = path.resolve(process.cwd(), 'android/app/src/main/res');

const mipmapSizes = [
  { dir: 'mipmap-mdpi', launcher: 48, fg: 108 },
  { dir: 'mipmap-hdpi', launcher: 72, fg: 162 },
  { dir: 'mipmap-xhdpi', launcher: 96, fg: 216 },
  { dir: 'mipmap-xxhdpi', launcher: 144, fg: 324 },
  { dir: 'mipmap-xxxhdpi', launcher: 192, fg: 432 },
];

for (const m of mipmapSizes) {
  writeFileEnsure(
    path.join(androidRes, m.dir, 'ic_launcher.png'),
    renderIcon(m.launcher, { scale: 0.92 })
  );
  writeFileEnsure(
    path.join(androidRes, m.dir, 'ic_launcher_round.png'),
    renderIcon(m.launcher, { roundMask: true, scale: 0.88 })
  );
  writeFileEnsure(
    path.join(androidRes, m.dir, 'ic_launcher_foreground.png'),
    renderIcon(m.fg, { transparentBg: true, scale: 0.62 })
  );
}

// Splash drawables across Android orientation buckets
const splashSpecs = [
  ['drawable/splash.png', 480, 800],
  ['drawable-port-mdpi/splash.png', 320, 480],
  ['drawable-port-hdpi/splash.png', 480, 800],
  ['drawable-port-xhdpi/splash.png', 720, 1280],
  ['drawable-port-xxhdpi/splash.png', 960, 1600],
  ['drawable-port-xxxhdpi/splash.png', 1280, 1920],
  ['drawable-land-mdpi/splash.png', 480, 320],
  ['drawable-land-hdpi/splash.png', 800, 480],
  ['drawable-land-xhdpi/splash.png', 1280, 720],
  ['drawable-land-xxhdpi/splash.png', 1600, 960],
  ['drawable-land-xxxhdpi/splash.png', 1920, 1280],
];

for (const [rel, w, h] of splashSpecs) {
  writeFileEnsure(path.join(androidRes, rel), renderSplash(w, h));
}

// Google Play Store graphic assets
const playDir = path.resolve(process.cwd(), 'docs/google-play/assets');
writeFileEnsure(
  path.join(playDir, 'play-store-icon-512x512.png'),
  renderIcon(512, { scale: 0.94 })
);
writeFileEnsure(
  path.join(playDir, 'feature-graphic-1024x500.png'),
  renderSplash(1024, 500)
);

console.log('Generated LIFORA Android mipmaps, adaptive icon foregrounds, splash screens, and Play Store assets.');
