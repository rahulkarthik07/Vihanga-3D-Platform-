import {
  VihangaTheme,
  VihangaThemeTokens,
  ORIGINAL_DARK_TOKENS,
  MINIMAL_LIGHT_TOKENS,
  enforceThemeAccessibility,
  validateThemeAccessibility,
  ThemeValidationReport
} from './themeSystem';
import {
  hexToHsl,
  hslToHex,
  isValidHex,
  normalizeHex,
  pickReadableText,
  adjustLightnessForContrast
} from './colorUtils';

export interface AIGeneratedThemeResult {
  theme: VihangaTheme;
  explanation: string;
  detectedIntents: string[];
  validation: ThemeValidationReport;
}

const NAMED_COLORS: Record<string, string> = {
  crimson: '#dc2626',
  scarlet: '#ef4444',
  red: '#ef4444',
  coral: '#fb7185',
  rose: '#f43f5e',
  pink: '#ec4899',
  hotpink: '#ec4899',
  magenta: '#d946ef',
  fuchsia: '#e879f9',
  lavender: '#a78bfa',
  violet: '#8b5cf6',
  purple: '#9333ea',
  amethyst: '#a855f7',
  indigo: '#6366f1',
  navy: '#1e3a8a',
  cobalt: '#2563eb',
  royal: '#2563eb',
  blue: '#3b82f6',
  sky: '#38bdf8',
  ice: '#7dd3fc',
  cyan: '#06b6d4',
  aqua: '#22d3ee',
  turquoise: '#14b8a6',
  teal: '#14b8a6',
  mint: '#34d399',
  emerald: '#10b981',
  green: '#22c55e',
  lime: '#84cc16',
  chartreuse: '#a3e635',
  yellow: '#eab308',
  gold: '#eab308',
  amber: '#f59e0b',
  orange: '#f97316',
  peach: '#fb923c',
  bronze: '#d97706',
  silver: '#cbd5e1',
  platinum: '#e2e8f0',
  slate: '#64748b',
  grey: '#94a3b8',
  gray: '#94a3b8',
  white: '#ffffff',
  cream: '#fefce8',
  ivory: '#fafaf9',
  black: '#000000',
  obsidian: '#050508',
  charcoal: '#18181b'
};

function extractColorsFromPrompt(prompt: string): string[] {
  const found: string[] = [];
  const lower = prompt.toLowerCase();

  // 1. Explicit HEX codes
  const hexMatches = prompt.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [];
  hexMatches.forEach((m) => {
    if (isValidHex(m)) {
      const norm = normalizeHex(m);
      if (!found.includes(norm)) found.push(norm);
    }
  });

  // 2. Named colors (excluding surface modifiers handled separately if paired with background)
  const tokens = lower.split(/[^a-z0-9#]+/).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    const word = tokens[i];
    const prev = tokens[i - 1] || '';
    const next = tokens[i + 1] || '';

    // Skip "white theme" / "black background" as accent colors when describing surface mode
    if ((word === 'black' || word === 'white' || word === 'dark') &&
        ['completely', 'pure', 'background', 'theme', 'mode', 'minimal', 'website', 'bg', 'surface', 'keep'].includes(prev) ||
        (word === 'black' || word === 'white') && ['theme', 'background', 'mode', 'surface'].includes(next)) {
      continue;
    }

    if (NAMED_COLORS[word]) {
      const c = NAMED_COLORS[word];
      if (!found.includes(c)) found.push(c);
    }
  }

  return found;
}

function deriveComplementary(hex: string, shiftDeg = 150): string {
  const hsl = hexToHsl(hex);
  return hslToHex({
    h: (hsl.h + shiftDeg) % 360,
    s: Math.max(60, hsl.s),
    l: Math.max(48, Math.min(65, hsl.l))
  });
}

function tintSurface(accentHex: string, targetLightness: number, maxSaturation = 22): string {
  const hsl = hexToHsl(accentHex);
  return hslToHex({
    h: hsl.h,
    s: Math.min(maxSaturation, Math.max(4, Math.round(hsl.s * 0.25))),
    l: targetLightness
  });
}

export function generateThemeFromPrompt(
  prompt: string,
  variationSeed = 0
): AIGeneratedThemeResult {
  const cleanPrompt = prompt.trim();
  const lower = cleanPrompt.toLowerCase();
  const detectedIntents: string[] = [];

  // Surface polarity detection
  const wantsLight =
    /\b(light|white|ivory|cream|day|bright|paper|snow|sunlight)\b/.test(lower) &&
    !/keep\s+(the\s+)?(background|bg)\s+dark/.test(lower);

  const wantsPureBlack =
    /\b(completely black|pure black|pitch black|amoled|true black|oled)\b/.test(lower);

  const wantsCyberpunk = /\b(cyberpunk|synthwave|vaporwave|retrowave|outrun)\b/.test(lower);
  const wantsFuturistic = /\b(futuristic|sci-fi|scifi|space|cyber|tech|holo|hologram)\b/.test(lower);
  const wantsMinimal = /\b(minimal|minimalist|clean|premium|luxury|sleek|elegant)\b/.test(lower);
  const wantsNeon = /\b(neon|glow|electric|vibrant|vivid|fluorescent)\b/.test(lower);
  const wantsColorful3D =
    /\b(3d\s+visuali[sz]ation\s+colorful|colorful\s+3d|rainbow|vibrant\s+nodes|colorful\s+nodes|bright\s+3d)\b/.test(lower);
  const wantsSilver = /\b(silver|metallic|steel|chrome|platinum)\b/.test(lower);
  const wantsGold = /\b(gold|golden|champagne|brass)\b/.test(lower);
  const wantsMonochrome = /\b(monochrome|grayscale|greyscale|black and white)\b/.test(lower);
  const wantsColorBlind = /\b(color\s*blind|accessible|deuteranopia|protanopia|okabe)\b/.test(lower);
  const wantsPastel = /\b(pastel|soft|muted|calm)\b/.test(lower);

  if (wantsPureBlack) detectedIntents.push('Pitch Black / AMOLED Base');
  else if (wantsLight) detectedIntents.push('Light Mode Surface');
  else detectedIntents.push('Dark Mode Surface');

  if (wantsCyberpunk) detectedIntents.push('Cyberpunk Aesthetic');
  if (wantsFuturistic) detectedIntents.push('Futuristic Styling');
  if (wantsMinimal) detectedIntents.push('Minimalist Balance');
  if (wantsNeon) detectedIntents.push('High-Energy Neon Accents');
  if (wantsColorful3D) detectedIntents.push('Vibrant Multi-Color 3D Palette');
  if (wantsSilver) detectedIntents.push('Metallic Silver Accents');
  if (wantsGold) detectedIntents.push('Gold Luxury Highlights');
  if (wantsColorBlind) detectedIntents.push('Color-Blind Safe Palette');

  const extracted = extractColorsFromPrompt(cleanPrompt);

  // Add default thematic hues if prompt used style words without naming explicit colors
  if (extracted.length === 0) {
    if (wantsCyberpunk) extracted.push('#a855f7', '#ec4899', '#06b6d4');
    else if (wantsFuturistic) extracted.push('#2563eb', '#38bdf8', '#cbd5e1');
    else if (wantsGold && wantsLight) extracted.push('#d97706', '#b45309');
    else if (wantsMonochrome) extracted.push('#e4e4e7', '#94a3b8');
    else if (/\b(ocean|sea|marine)\b/.test(lower)) extracted.push('#0284c7', '#14b8a6');
    else if (/\b(forest|nature|matrix|hacker|terminal)\b/.test(lower)) extracted.push('#10b981', '#22c55e');
    else if (/\b(sunset|fire|warm|autumn|lava)\b/.test(lower)) extracted.push('#f97316', '#f43f5e');
    else if (/\b(aurora|northern)\b/.test(lower)) extracted.push('#22c55e', '#818cf8');
    else {
      // Deterministic shift if user clicks Regenerate
      const hue = (205 + variationSeed * 47) % 360;
      extracted.push(hslToHex({ h: hue, s: wantsPastel ? 55 : 82, l: wantsLight ? 44 : 58 }));
    }
  }

  // Pick primary, secondary, and tertiary accent colors
  const primaryAccent = extracted[0];
  let secondaryAccent = extracted[1] || deriveComplementary(primaryAccent, wantsPastel ? 60 : 140);
  const tertiaryAccent = extracted[2] || deriveComplementary(secondaryAccent, 95);

  // Adjust saturation/lightness if user requested neon or pastel
  const shapeAccent = (hex: string) => {
    const hsl = hexToHsl(hex);
    if (wantsNeon) {
      hsl.s = Math.max(85, hsl.s);
      hsl.l = wantsLight ? 42 : Math.max(54, Math.min(66, hsl.l));
    } else if (wantsPastel) {
      hsl.s = Math.min(62, Math.max(38, hsl.s));
      hsl.l = wantsLight ? 46 : 70;
    } else if (wantsLight) {
      hsl.l = Math.min(46, Math.max(32, hsl.l));
    }
    return hslToHex(hsl);
  };

  const pAcc = wantsMonochrome ? (wantsLight ? '#18181b' : '#e4e4e7') : shapeAccent(primaryAccent);
  const sAcc = wantsMonochrome ? (wantsLight ? '#52525b' : '#a1a1aa') : shapeAccent(secondaryAccent);
  const tAcc = wantsMonochrome ? (wantsLight ? '#71717a' : '#d4d4d8') : shapeAccent(tertiaryAccent);

  // Start from clean base tokens
  const base: VihangaThemeTokens = wantsLight
    ? { ...MINIMAL_LIGHT_TOKENS }
    : { ...ORIGINAL_DARK_TOKENS };

  // Build coordinated surfaces
  if (wantsLight) {
    base.bgMain = wantsMinimal ? '#ffffff' : tintSurface(pAcc, 98, 12);
    base.bgSecondary = wantsMinimal ? '#f8fafc' : tintSurface(pAcc, 95, 14);
    base.bgCard = '#ffffff';
    base.navBg = wantsMinimal ? '#ffffff' : tintSurface(pAcc, 97, 10);
    base.sidebarBg = wantsMinimal ? '#f8fafc' : tintSurface(pAcc, 95, 12);
    base.inputBg = '#ffffff';
    base.border = wantsGold ? '#e7d5a8' : wantsSilver ? '#cbd5e1' : tintSurface(pAcc, 86, 14);
    base.textPrimary = '#0f172a';
    base.textSecondary = '#475569';
    base.editorBg = wantsMinimal ? '#fafaf9' : '#f8fafc';
    base.consoleBg = '#f8fafc';
    base.vizBg = wantsMinimal ? '#f8fafc' : tintSurface(pAcc, 96, 10);
    base.vizGrid = '#cbd5e1';
    base.vizLabelBg = '#ffffff';
    base.vizLabelText = '#0f172a';
  } else if (wantsPureBlack) {
    base.bgMain = '#000000';
    base.bgSecondary = '#06060a';
    base.bgCard = '#0b0b12';
    base.navBg = '#030306';
    base.sidebarBg = '#07070d';
    base.inputBg = '#050509';
    base.border = wantsSilver ? '#475569' : tintSurface(pAcc, 22, 28);
    base.textPrimary = '#f8fafc';
    base.textSecondary = wantsSilver ? '#cbd5e1' : '#94a3b8';
    base.editorBg = '#050509';
    base.consoleBg = '#030306';
    base.vizBg = '#030307';
    base.vizGrid = tintSurface(pAcc, 18, 25);
    base.vizLabelBg = '#090910';
    base.vizLabelText = '#f8fafc';
  } else {
    base.bgMain = wantsMinimal ? '#090b10' : tintSurface(pAcc, 5, 22);
    base.bgSecondary = wantsMinimal ? '#10141d' : tintSurface(pAcc, 9, 24);
    base.bgCard = wantsMinimal ? '#141923' : tintSurface(pAcc, 12, 26);
    base.navBg = wantsMinimal ? '#07090d' : tintSurface(pAcc, 4, 20);
    base.sidebarBg = wantsMinimal ? '#0d1118' : tintSurface(pAcc, 8, 22);
    base.inputBg = tintSurface(pAcc, 6, 20);
    base.border = wantsSilver ? '#64748b' : tintSurface(pAcc, 22, 26);
    base.textPrimary = '#f8fafc';
    base.textSecondary = wantsSilver ? '#cbd5e1' : '#94a3b8';
    base.editorBg = tintSurface(pAcc, 6, 22);
    base.consoleBg = tintSurface(pAcc, 4, 18);
    base.vizBg = tintSurface(pAcc, 5, 20);
    base.vizGrid = wantsSilver ? '#334155' : tintSurface(pAcc, 18, 24);
    base.vizLabelBg = tintSurface(pAcc, 8, 24);
    base.vizLabelText = '#f8fafc';
  }

  // Assign buttons, accents, links, syntax, charts
  base.btnPrimary = pAcc;
  base.btnPrimaryText = pickReadableText(pAcc);
  base.btnSecondary = wantsLight ? '#f1f5f9' : tintSurface(pAcc, 17, 20);
  base.btnSecondaryText = pickReadableText(base.btnSecondary);

  base.accent = sAcc;
  base.accentSecondary = pAcc;
  base.link = adjustLightnessForContrast(sAcc, base.bgCard, 3.8);

  base.editorText = pickReadableText(base.editorBg);
  base.editorSyntaxKeyword = adjustLightnessForContrast(pAcc, base.editorBg, 3.6);
  base.editorSyntaxString = adjustLightnessForContrast(
    wantsGold ? '#15803d' : sAcc,
    base.editorBg,
    3.6
  );
  base.editorSyntaxNumber = adjustLightnessForContrast(
    wantsGold ? '#b45309' : tertiaryAccent,
    base.editorBg,
    3.6
  );
  base.editorSyntaxComment = wantsLight ? '#64748b' : '#7c8ba1';

  base.consoleText = adjustLightnessForContrast(
    wantsLight ? '#0f172a' : sAcc,
    base.consoleBg,
    4.6
  );
  base.chartPrimary = pAcc;
  base.chartSecondary = sAcc;

  base.dotAccent1 = pAcc;
  base.dotAccent2 = sAcc;
  base.dotAccent3 = tAcc;

  // Assign 3D visualization colors
  if (wantsColorBlind) {
    base.vizNode = '#0072b2';
    base.vizActive = '#56b4e9';
    base.vizCompare = '#e69f00';
    base.vizSwap = '#d55e00';
    base.vizPivot = '#cc79a7';
    base.vizCompleted = '#009e73';
    base.vizSelected = '#f0e442';
  } else if (wantsColorful3D || wantsCyberpunk || wantsNeon) {
    base.vizNode = tAcc === pAcc ? '#3b82f6' : pAcc;
    base.vizActive = sAcc;
    base.vizCompare = '#f59e0b';
    base.vizSwap = '#ec4899';
    base.vizPivot = '#a855f7';
    base.vizCompleted = '#10b981';
    base.vizSelected = '#38bdf8';
    base.vizEdge = wantsSilver ? '#94a3b8' : adjustLightnessForContrast(tAcc, base.vizBg, 2.0);
  } else {
    base.vizNode = adjustLightnessForContrast(pAcc, base.vizBg, 2.2);
    base.vizActive = adjustLightnessForContrast(sAcc, base.vizBg, 2.6);
    base.vizEdge = wantsSilver ? '#94a3b8' : wantsLight ? '#64748b' : '#475569';
  }

  // Enforce WCAG contrast & distinct semantic execution states
  const safeTokens = enforceThemeAccessibility(base);
  const validation = validateThemeAccessibility(safeTokens);

  // Build concise human-readable theme title
  const words = cleanPrompt
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['make', 'website', 'theme', 'with', 'give', 'want', 'the', 'and', 'for', 'use', 'keep', 'my'].includes(w.toLowerCase()))
    .slice(0, 3);
  const generatedName =
    words.length > 0
      ? `AI: ${words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ')}`
      : `AI Custom Theme`;

  const theme: VihangaTheme = {
    id: `ai_preview_${Date.now()}`,
    name: generatedName,
    mode: wantsLight ? 'light' : 'dark',
    isBuiltIn: false,
    colorBlindFriendly: wantsColorBlind,
    description: `Generated from prompt: "${cleanPrompt}"`,
    tokens: safeTokens,
    createdAt: Date.now()
  };

  const explanation = [
    `Built a ${wantsLight ? 'light' : wantsPureBlack ? 'true-black dark' : 'dark'} theme (${generatedName}) centered on ${pAcc} primary and ${sAcc} accent.`,
    `Verified WCAG readability across text, buttons, Monaco/code editor, console output, and 3D labels (Accessibility Score: ${validation.score}/100).`,
    `Preserved visual separation across Compare, Swap, Pivot, Sorted, and Inactive algorithm states.`
  ].join(' ');

  return {
    theme,
    explanation,
    detectedIntents,
    validation
  };
}
