import type { Keepsake } from '../../content/keepsake';
import { strings, type Locale } from '../../i18n/strings';
import { fill } from '../../i18n/l10n';

/**
 * Draws the Memory Keepsake as a 1080 × 1350 PNG (4:5, good for phones and social posts),
 * entirely in the browser with Canvas 2D – no library, no upload.
 * Mirrors the layout of <KeepsakeCard>.
 */

const W = 1080;
const H = 1350;
const BLUE_GREY = '#DCE3E7';
const CHARCOAL = '#27313A';
const MUSTARD = '#D8B65C';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (/^https?:/.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function renderKeepsakePng(data: Keepsake, locale: Locale): Promise<Blob> {
  const t = strings[locale];
  await Promise.all([
    document.fonts.load('500 64px Lora'),
    document.fonts.load('400 48px Lora'),
    document.fonts.load('600 30px "DM Sans"'),
    document.fonts.load('400 30px "DM Sans"'),
  ]).catch(() => undefined);
  const [logo, art, dogImg] = await Promise.all([
    loadImage('/assets/paw-promise/brand/logo-original.svg'),
    loadImage('/assets/paw-promise/art/companionship-step.webp'),
    data.dogPhoto ? loadImage(data.dogPhoto).catch(() => null) : Promise.resolve(null),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Background: Blue Grey with a quiet paper grain.
  ctx.fillStyle = BLUE_GREY;
  ctx.fillRect(0, 0, W, H);
  const rand = seeded(2026);
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = `rgba(39,49,58,${0.015 + rand() * 0.035})`;
    ctx.fillRect(rand() * W, rand() * H, 1.4, 1.4);
  }

  // The paper, slightly tilted like a note on a table.
  const px = 70;
  const py = 80;
  const pw = W - px * 2;
  const ph = H - py * 2;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-1.2 * Math.PI) / 180);
  ctx.translate(-W / 2, -H / 2);
  ctx.shadowColor = 'rgba(39,49,58,0.28)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 24);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Mustard tape
  ctx.save();
  ctx.translate(W / 2, py);
  ctx.rotate((-2.5 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(216,182,92,0.78)';
  ctx.beginPath();
  const tw = 200;
  const th = 58;
  const pts = [
    [0.02, 0.08], [0.1, 0], [0.22, 0.1], [0.34, 0.02], [0.47, 0.09], [0.6, 0.01], [0.72, 0.08], [0.86, 0], [0.98, 0.09],
    [1, 0.92], [0.88, 1], [0.75, 0.91], [0.61, 0.99], [0.48, 0.9], [0.35, 1], [0.21, 0.92], [0.09, 1], [0, 0.9],
  ] as const;
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(-tw / 2 + x * tw, -th / 2 + y * th) : ctx.moveTo(-tw / 2 + x * tw, -th / 2 + y * th)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const left = px + 80;
  const right = px + pw - 80;
  const maxW = right - left;
  ctx.fillStyle = CHARCOAL;
  ctx.textBaseline = 'alphabetic';

  // Header: logo + title + date
  const logoW = 150;
  ctx.drawImage(logo, left, py + 70, logoW, (logoW * logo.naturalHeight) / logo.naturalWidth || logoW * 0.656);
  ctx.textAlign = 'right';
  ctx.font = '600 30px "DM Sans", system-ui, sans-serif';
  ctx.letterSpacing = '5px';
  ctx.fillText(t.keepsake.title.toUpperCase(), right, py + 110);
  ctx.letterSpacing = '0px';
  ctx.font = '400 30px "DM Sans", system-ui, sans-serif';
  const date = new Intl.DateTimeFormat(locale === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(data.date);
  ctx.fillText(date, right, py + 152);
  ctx.textAlign = 'left';

  // Fit: try text sizes from large to small until quote + message + footer fit with room for the art.
  const q = locale === 'sv' ? `”${data.why}”` : `“${data.why}”`;
  const bottom = py + ph - 64;
  const footerH = (data.dogName ? 70 : 0) + 2 * 38 + 10;
  const sizes = [
    [66, 46],
    [58, 42],
    [52, 40],
    [46, 36],
  ] as const;
  let chosen: { qs: number; ms: number; qLines: string[]; mLines: string[]; end: number } | null = null;
  for (const [qs, ms] of sizes) {
    ctx.font = `500 ${qs}px Lora, Georgia, serif`;
    const qLines = wrap(ctx, q, maxW);
    ctx.font = `400 ${ms}px Lora, Georgia, serif`;
    const mLines = wrap(ctx, data.message[locale], maxW);
    const end = py + 300 + 28 + qLines.length * qs * 1.22 + 56 + 76 + 14 + mLines.length * ms * 1.3;
    chosen = { qs, ms, qLines, mLines, end };
    if (end + 40 + Math.max(footerH, 200) <= bottom) break;
  }
  const { qs, ms, qLines, mLines, end } = chosen!;

  // Today I said
  let y = py + 300;
  ctx.font = '600 28px "DM Sans", system-ui, sans-serif';
  ctx.letterSpacing = '4px';
  ctx.fillText(t.keepsake.todaySaid.toUpperCase(), left, y);
  ctx.letterSpacing = '0px';
  ctx.font = `500 ${qs}px Lora, Georgia, serif`;
  y += 28;
  for (const line of qLines) {
    y += qs * 1.22;
    ctx.fillText(line, left, y);
  }

  // Divider
  y += 56;
  ctx.fillStyle = MUSTARD;
  ctx.beginPath();
  ctx.roundRect(left, y, 120, 8, 4);
  ctx.fill();
  ctx.fillStyle = CHARCOAL;

  // From future me
  y += 76;
  ctx.font = '600 28px "DM Sans", system-ui, sans-serif';
  ctx.letterSpacing = '4px';
  ctx.fillText((data.messageKind === 'promise' ? t.keepsake.myPromise : t.keepsake.fromFuture).toUpperCase(), left, y);
  ctx.letterSpacing = '0px';
  ctx.font = `400 ${ms}px Lora, Georgia, serif`;
  y += 14;
  for (const line of mLines) {
    y += ms * 1.3;
    ctx.fillText(line, left, y);
  }

  // Footer: dog + tagline bottom left; illustration bottom right, sized to the space left
  const space = Math.max(150, bottom - end - 40);
  const ratio = art.naturalHeight / art.naturalWidth;
  const artW = Math.min(250, space / ratio);
  const artH = artW * ratio;
  ctx.drawImage(art, right - artW, bottom - artH, artW, artH);
  ctx.font = '400 28px "DM Sans", system-ui, sans-serif';
  const tag = wrap(ctx, t.meta.tagline, maxW - artW - 40);
  let fy = bottom - (tag.length - 1) * 38;
  if (data.dogName) {
    const d = dogImg ? 64 : 0;
    const lineY = fy - 56;
    if (dogImg) {
      const cx = left + d / 2;
      const cy = lineY - 10;
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(39,49,58,0.28)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, d / 2 + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(dogImg, cx - d / 2, cy - d / 2, d, d);
      ctx.restore();
    }
    ctx.fillStyle = CHARCOAL;
    ctx.font = '600 30px "DM Sans", system-ui, sans-serif';
    ctx.fillText(fill(t.keepsake.withDog, { name: data.dogName }), left + (d ? d + 20 : 0), lineY);
  }
  ctx.font = '400 28px "DM Sans", system-ui, sans-serif';
  ctx.globalAlpha = 0.8;
  for (const line of tag) {
    ctx.fillText(line, left, fy);
    fy += 38;
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));
}
