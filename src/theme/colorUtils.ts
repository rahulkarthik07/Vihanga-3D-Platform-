/**
 * Color math, HEX validation, WCAG 2.1 contrast checking,
 * and semantic state distinguishability validation for Vihanga Color Studio.
 */

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export function normalizeHex(input: string, fallback = '#000000'): string {
  if (!input || typeof input !== 'string') return fallback;
  let hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return fallback;
  return `#${hex.toLowerCase()}`;
}

export function isValidHex(input: string): boolean {
  if (!input || typeof input !== 'string') return false;
  return /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(input.trim());
}

export function hexToRgb(hex: string): RGB {
  const norm = normalizeHex(hex, '#000000').slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16)
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function hexToThreeNumber(hex: string, fallback = 0x3b82f6): number {
  if (!isValidHex(hex)) return fallback;
  return parseInt(normalizeHex(hex).slice(1), 16);
}

export function hexToHsl(hex: string): HSL {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

export function hslToHex({ h, s, l }: HSL): string {
  const hue = ((h % 360) + 360) % 360 / 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;

  if (sat === 0) {
    const val = Math.round(lig * 255);
    return rgbToHex({ r: val, g: val, b: val });
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
  const p = 2 * lig - q;
  return rgbToHex({
    r: hue2rgb(p, q, hue + 1 / 3) * 255,
    g: hue2rgb(p, q, hue) * 255,
    b: hue2rgb(p, q, hue - 1 / 3) * 255
  });
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * WCAG 2.1 contrast ratio between two hex colors (1.0 .. 21.0)
 */
export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = getRelativeLuminance(hex1);
  const l2 = getRelativeLuminance(hex2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Weighted Euclidean RGB distance (0 .. ~765) for distinguishability checks
 */
export function getColorDistance(hex1: string, hex2: string): number {
  const a = hexToRgb(hex1);
  const b = hexToRgb(hex2);
  const rMean = (a.r + b.r) / 2;
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
    4 * dg * dg +
    (2 + (255 - rMean) / 256) * db * db
  );
}

/**
 * Picks crisp readable foreground text (#f8fafc or #0f172a) when preferred fails WCAG AA
 */
export function pickReadableText(bgHex: string, preferredHex?: string, minRatio = 4.5): string {
  if (preferredHex && getContrastRatio(bgHex, preferredHex) >= minRatio) {
    return normalizeHex(preferredHex);
  }
  const lightCandidate = '#f8fafc';
  const darkCandidate = '#0f172a';
  const lightRatio = getContrastRatio(bgHex, lightCandidate);
  const darkRatio = getContrastRatio(bgHex, darkCandidate);
  return lightRatio >= darkRatio ? lightCandidate : darkCandidate;
}

export function adjustLightnessForContrast(
  fgHex: string,
  bgHex: string,
  minRatio = 4.5
): string {
  let normFg = normalizeHex(fgHex);
  if (getContrastRatio(normFg, bgHex) >= minRatio) return normFg;

  const bgLum = getRelativeLuminance(bgHex);
  const hsl = hexToHsl(normFg);
  const step = bgLum < 0.35 ? 6 : -6;

  for (let i = 0; i < 16; i++) {
    hsl.l = Math.max(4, Math.min(96, hsl.l + step));
    const candidate = hslToHex(hsl);
    if (getContrastRatio(candidate, bgHex) >= minRatio) {
      return candidate;
    }
  }
  return pickReadableText(bgHex);
}
