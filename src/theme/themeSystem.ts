import {
  getContrastRatio,
  getColorDistance,
  pickReadableText,
  adjustLightnessForContrast,
  normalizeHex,
  hexToHsl,
  hslToHex,
  getRelativeLuminance
} from './colorUtils';

export interface VihangaThemeTokens {
  // 1. Backgrounds & Surfaces
  bgMain: string;
  bgSecondary: string;
  bgCard: string;
  navBg: string;
  sidebarBg: string;

  // 2. Interactive Controls
  btnPrimary: string;
  btnPrimaryText: string;
  btnSecondary: string;
  btnSecondaryText: string;

  // 3. Typography, Borders, Accents & Inputs
  textPrimary: string;
  textSecondary: string;
  border: string;
  accent: string;
  accentSecondary: string;
  link: string;
  inputBg: string;

  // 4. Code Editor & Syntax Highlighting
  editorBg: string;
  editorText: string;
  editorSyntaxKeyword: string;
  editorSyntaxString: string;
  editorSyntaxNumber: string;
  editorSyntaxComment: string;

  // 5. Console & Telemetry Charts
  consoleBg: string;
  consoleText: string;
  chartPrimary: string;
  chartSecondary: string;

  // 6. 3D Visualization & Semantic Algorithm States
  vizBg: string;
  vizGrid: string;
  vizNode: string;
  vizEdge: string;
  vizLabelBg: string;
  vizLabelText: string;
  vizActive: string;
  vizSelected: string;
  vizCompleted: string;
  vizCompare: string;
  vizSwap: string;
  vizPivot: string;
  vizRemoved: string;

  // 7. Background Dotted Grid Accents
  dotAccent1: string;
  dotAccent2: string;
  dotAccent3: string;
}

export interface VihangaTheme {
  id: string;
  name: string;
  mode: 'dark' | 'light';
  isBuiltIn: boolean;
  description?: string;
  colorBlindFriendly?: boolean;
  tokens: VihangaThemeTokens;
  createdAt?: number;
  updatedAt?: number;
}

export interface ThemeValidationIssue {
  id: string;
  severity: 'error' | 'warning';
  category: 'contrast' | 'visualization' | 'editor';
  message: string;
  pair: string;
  value: number;
}

export interface ThemeValidationReport {
  score: number;
  isAccessible: boolean;
  issues: ThemeValidationIssue[];
}

export const ORIGINAL_DARK_TOKENS: VihangaThemeTokens = {
  bgMain: '#080c14',
  bgSecondary: '#0f172a',
  bgCard: '#111827',
  navBg: '#060a12',
  sidebarBg: '#0b1120',

  btnPrimary: '#4f46e5',
  btnPrimaryText: '#ffffff',
  btnSecondary: '#1e293b',
  btnSecondaryText: '#e2e8f0',

  textPrimary: '#f1f5f9',
  textSecondary: '#94a3b8',
  border: '#1e293b',
  accent: '#06b6d4',
  accentSecondary: '#8b5cf6',
  link: '#38bdf8',
  inputBg: '#090d17',

  editorBg: '#0e1526',
  editorText: '#f1f5f9',
  editorSyntaxKeyword: '#c084fc',
  editorSyntaxString: '#34d399',
  editorSyntaxNumber: '#fbbf24',
  editorSyntaxComment: '#64748b',

  consoleBg: '#0b0f19',
  consoleText: '#34d399',
  chartPrimary: '#06b6d4',
  chartSecondary: '#6366f1',

  vizBg: '#090d16',
  vizGrid: '#1e293b',
  vizNode: '#2563eb',
  vizEdge: '#475569',
  vizLabelBg: '#0b0f19',
  vizLabelText: '#f8fafc',
  vizActive: '#06b6d4',
  vizSelected: '#14b8a6',
  vizCompleted: '#10b981',
  vizCompare: '#f59e0b',
  vizSwap: '#ec4899',
  vizPivot: '#8b5cf6',
  vizRemoved: '#ef4444',

  dotAccent1: '#3b82f6',
  dotAccent2: '#06b6d4',
  dotAccent3: '#8b5cf6'
};

export const MINIMAL_LIGHT_TOKENS: VihangaThemeTokens = {
  bgMain: '#f8fafc',
  bgSecondary: '#f1f5f9',
  bgCard: '#ffffff',
  navBg: '#ffffff',
  sidebarBg: '#f1f5f9',

  btnPrimary: '#4f46e5',
  btnPrimaryText: '#ffffff',
  btnSecondary: '#e2e8f0',
  btnSecondaryText: '#0f172a',

  textPrimary: '#0f172a',
  textSecondary: '#475569',
  border: '#cbd5e1',
  accent: '#0284c7',
  accentSecondary: '#7c3aed',
  link: '#2563eb',
  inputBg: '#ffffff',

  editorBg: '#ffffff',
  editorText: '#0f172a',
  editorSyntaxKeyword: '#7c3aed',
  editorSyntaxString: '#059669',
  editorSyntaxNumber: '#d97706',
  editorSyntaxComment: '#64748b',

  consoleBg: '#f8fafc',
  consoleText: '#0f172a',
  chartPrimary: '#0284c7',
  chartSecondary: '#4f46e5',

  vizBg: '#f8fafc',
  vizGrid: '#cbd5e1',
  vizNode: '#3b82f6',
  vizEdge: '#94a3b8',
  vizLabelBg: '#ffffff',
  vizLabelText: '#0f172a',
  vizActive: '#0891b2',
  vizSelected: '#0d9488',
  vizCompleted: '#059669',
  vizCompare: '#d97706',
  vizSwap: '#db2777',
  vizPivot: '#7c3aed',
  vizRemoved: '#dc2626',

  dotAccent1: '#2563eb',
  dotAccent2: '#0891b2',
  dotAccent3: '#7c3aed'
};

export const BUILTIN_THEME_PRESETS: VihangaTheme[] = [
  {
    id: 'vihanga_original',
    name: 'Vihanga Original',
    mode: 'dark',
    isBuiltIn: true,
    description: 'Signature deep navy & cyan interactive programming studio theme.',
    tokens: ORIGINAL_DARK_TOKENS
  },
  {
    id: 'midnight',
    name: 'Midnight',
    mode: 'dark',
    isBuiltIn: true,
    description: 'Ultra-dark obsidian canvas with crisp ice blue highlights.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      bgMain: '#000000',
      bgSecondary: '#07080d',
      bgCard: '#0c0f17',
      navBg: '#030407',
      sidebarBg: '#070910',
      btnPrimary: '#2563eb',
      btnSecondary: '#161b26',
      border: '#1e2433',
      accent: '#38bdf8',
      accentSecondary: '#818cf8',
      link: '#60a5fa',
      inputBg: '#06080e',
      editorBg: '#05070c',
      consoleBg: '#030407',
      vizBg: '#04060b',
      vizGrid: '#171f2e',
      dotAccent1: '#38bdf8',
      dotAccent2: '#6366f1',
      dotAccent3: '#60a5fa'
    }
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    mode: 'dark',
    isBuiltIn: true,
    description: 'High-voltage magenta, neon cyan, and ultraviolet grid energy.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      bgMain: '#090414',
      bgSecondary: '#130826',
      bgCard: '#170c2e',
      navBg: '#070310',
      sidebarBg: '#100720',
      btnPrimary: '#db2777',
      btnPrimaryText: '#ffffff',
      btnSecondary: '#251445',
      btnSecondaryText: '#f5d0fe',
      textPrimary: '#fdf4ff',
      textSecondary: '#c4b5fd',
      border: '#3b1d66',
      accent: '#06b6d4',
      accentSecondary: '#f43f5e',
      link: '#22d3ee',
      inputBg: '#0d061c',
      editorBg: '#0c051a',
      editorText: '#faf5ff',
      editorSyntaxKeyword: '#f472b6',
      editorSyntaxString: '#22d3ee',
      editorSyntaxNumber: '#facc15',
      editorSyntaxComment: '#7e63a8',
      consoleBg: '#070311',
      consoleText: '#22d3ee',
      chartPrimary: '#ec4899',
      chartSecondary: '#22d3ee',
      vizBg: '#090414',
      vizGrid: '#2e1654',
      vizNode: '#6366f1',
      vizEdge: '#7c3aed',
      vizLabelBg: '#120726',
      vizLabelText: '#fdf4ff',
      vizActive: '#22d3ee',
      vizSelected: '#a855f7',
      vizCompleted: '#10b981',
      vizCompare: '#facc15',
      vizSwap: '#ec4899',
      vizPivot: '#f97316',
      dotAccent1: '#ec4899',
      dotAccent2: '#06b6d4',
      dotAccent3: '#a855f7'
    }
  },
  {
    id: 'ocean_blue',
    name: 'Ocean Blue',
    mode: 'dark',
    isBuiltIn: true,
    description: 'Deep marine slate with tranquil teal and cerulean surfaces.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      bgMain: '#04121e',
      bgSecondary: '#081d2e',
      bgCard: '#0c273d',
      navBg: '#030e17',
      sidebarBg: '#061826',
      btnPrimary: '#0284c7',
      btnSecondary: '#12334f',
      textPrimary: '#f0f9ff',
      textSecondary: '#93c5fd',
      border: '#164163',
      accent: '#2dd4bf',
      accentSecondary: '#38bdf8',
      link: '#38bdf8',
      inputBg: '#051624',
      editorBg: '#061929',
      editorSyntaxKeyword: '#38bdf8',
      editorSyntaxString: '#2dd4bf',
      editorSyntaxNumber: '#fbbf24',
      consoleBg: '#030f1a',
      consoleText: '#5eead4',
      chartPrimary: '#2dd4bf',
      chartSecondary: '#0ea5e9',
      vizBg: '#04121e',
      vizGrid: '#123552',
      vizNode: '#0284c7',
      vizEdge: '#3b7ea1',
      vizLabelBg: '#061c2e',
      vizActive: '#2dd4bf',
      dotAccent1: '#0ea5e9',
      dotAccent2: '#2dd4bf',
      dotAccent3: '#38bdf8'
    }
  },
  {
    id: 'neon_purple',
    name: 'Neon Purple',
    mode: 'dark',
    isBuiltIn: true,
    description: 'Rich ultraviolet studio accented with radiant amethyst and cyan.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      bgMain: '#090612',
      bgSecondary: '#110c21',
      bgCard: '#17102c',
      navBg: '#07040e',
      sidebarBg: '#0e091c',
      btnPrimary: '#9333ea',
      btnSecondary: '#241845',
      textPrimary: '#f5f3ff',
      textSecondary: '#a78bfa',
      border: '#2f2057',
      accent: '#c084fc',
      accentSecondary: '#22d3ee',
      link: '#d8b4fe',
      inputBg: '#0c0819',
      editorBg: '#0b0717',
      editorSyntaxKeyword: '#e879f9',
      editorSyntaxString: '#34d399',
      editorSyntaxNumber: '#fbbf24',
      consoleBg: '#07040f',
      consoleText: '#d8b4fe',
      chartPrimary: '#a855f7',
      chartSecondary: '#22d3ee',
      vizBg: '#090612',
      vizGrid: '#281b4a',
      vizNode: '#7c3aed',
      vizEdge: '#5b3c99',
      vizLabelBg: '#120b24',
      vizActive: '#22d3ee',
      vizPivot: '#f472b6',
      dotAccent1: '#a855f7',
      dotAccent2: '#22d3ee',
      dotAccent3: '#e879f9'
    }
  },
  {
    id: 'emerald',
    name: 'Emerald',
    mode: 'dark',
    isBuiltIn: true,
    description: 'Crisp forest matrix workspace with mint green and teal highlights.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      bgMain: '#03100b',
      bgSecondary: '#071b13',
      bgCard: '#0a2419',
      navBg: '#020b08',
      sidebarBg: '#05150f',
      btnPrimary: '#059669',
      btnSecondary: '#103325',
      textPrimary: '#ecfdf5',
      textSecondary: '#86efac',
      border: '#144531',
      accent: '#10b981',
      accentSecondary: '#14b8a6',
      link: '#34d399',
      inputBg: '#04130d',
      editorBg: '#04140e',
      editorSyntaxKeyword: '#34d399',
      editorSyntaxString: '#a3e635',
      editorSyntaxNumber: '#fbbf24',
      consoleBg: '#020c08',
      consoleText: '#6ee7b7',
      chartPrimary: '#10b981',
      chartSecondary: '#14b8a6',
      vizBg: '#03100b',
      vizGrid: '#103827',
      vizNode: '#0d9488',
      vizEdge: '#2b6b53',
      vizLabelBg: '#061a12',
      vizActive: '#38bdf8',
      vizCompleted: '#22c55e',
      dotAccent1: '#10b981',
      dotAccent2: '#14b8a6',
      dotAccent3: '#84cc16'
    }
  },
  {
    id: 'sunset',
    name: 'Sunset',
    mode: 'dark',
    isBuiltIn: true,
    description: 'Warm dusk plum surface lit with ember orange and golden amber.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      bgMain: '#140a0e',
      bgSecondary: '#1f1016',
      bgCard: '#29151d',
      navBg: '#0f070a',
      sidebarBg: '#1a0c12',
      btnPrimary: '#ea580c',
      btnSecondary: '#3b1e28',
      textPrimary: '#fff7ed',
      textSecondary: '#fdba74',
      border: '#47222f',
      accent: '#f97316',
      accentSecondary: '#fb7185',
      link: '#fb923c',
      inputBg: '#170c10',
      editorBg: '#160b10',
      editorSyntaxKeyword: '#fb7185',
      editorSyntaxString: '#fbbf24',
      editorSyntaxNumber: '#38bdf8',
      consoleBg: '#0f070a',
      consoleText: '#fdba74',
      chartPrimary: '#f97316',
      chartSecondary: '#fb7185',
      vizBg: '#140a0e',
      vizGrid: '#3b1d28',
      vizNode: '#e11d48',
      vizEdge: '#7a3b4e',
      vizLabelBg: '#1f0e15',
      vizActive: '#38bdf8',
      vizCompare: '#fbbf24',
      vizSwap: '#f97316',
      vizCompleted: '#10b981',
      dotAccent1: '#f97316',
      dotAccent2: '#fb7185',
      dotAccent3: '#f59e0b'
    }
  },
  {
    id: 'minimal_light',
    name: 'Minimal Light',
    mode: 'light',
    isBuiltIn: true,
    description: 'Clean bright laboratory workspace with crisp slate contrast.',
    tokens: MINIMAL_LIGHT_TOKENS
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    mode: 'dark',
    isBuiltIn: true,
    description: 'Focused grayscale studio eliminating chromatic distraction.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      bgMain: '#09090b',
      bgSecondary: '#121215',
      bgCard: '#18181b',
      navBg: '#070709',
      sidebarBg: '#101013',
      btnPrimary: '#e4e4e7',
      btnPrimaryText: '#09090b',
      btnSecondary: '#27272a',
      btnSecondaryText: '#f4f4f5',
      textPrimary: '#fafafa',
      textSecondary: '#a1a1aa',
      border: '#27272a',
      accent: '#e4e4e7',
      accentSecondary: '#a1a1aa',
      link: '#f4f4f5',
      inputBg: '#0f0f12',
      editorBg: '#0d0d10',
      editorText: '#f4f4f5',
      editorSyntaxKeyword: '#ffffff',
      editorSyntaxString: '#d4d4d8',
      editorSyntaxNumber: '#a1a1aa',
      editorSyntaxComment: '#71717a',
      consoleBg: '#08080a',
      consoleText: '#f4f4f5',
      chartPrimary: '#e4e4e7',
      chartSecondary: '#71717a',
      vizBg: '#09090b',
      vizGrid: '#27272a',
      vizNode: '#52525b',
      vizEdge: '#71717a',
      vizLabelBg: '#111114',
      vizLabelText: '#fafafa',
      // Keep semantic algorithm states subtly distinguished even in monochrome mode
      vizActive: '#38bdf8',
      vizSelected: '#a1a1aa',
      vizCompleted: '#22c55e',
      vizCompare: '#f59e0b',
      vizSwap: '#ec4899',
      vizPivot: '#a855f7',
      dotAccent1: '#a1a1aa',
      dotAccent2: '#71717a',
      dotAccent3: '#d4d4d8'
    }
  },
  {
    id: 'aurora',
    name: 'Aurora',
    mode: 'dark',
    isBuiltIn: true,
    description: 'Boreal sky palette blending arctic teal, emerald, and indigo.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      bgMain: '#06111a',
      bgSecondary: '#0a1c29',
      bgCard: '#0e2536',
      navBg: '#040c12',
      sidebarBg: '#081824',
      btnPrimary: '#0d9488',
      btnSecondary: '#133145',
      textPrimary: '#f0fdfa',
      textSecondary: '#99f6e4',
      border: '#193d54',
      accent: '#22c55e',
      accentSecondary: '#818cf8',
      link: '#2dd4bf',
      inputBg: '#071520',
      editorBg: '#071622',
      editorSyntaxKeyword: '#818cf8',
      editorSyntaxString: '#34d399',
      editorSyntaxNumber: '#38bdf8',
      consoleBg: '#040d14',
      consoleText: '#5eead4',
      chartPrimary: '#22c55e',
      chartSecondary: '#818cf8',
      vizBg: '#06111a',
      vizGrid: '#143347',
      vizNode: '#0284c7',
      vizEdge: '#2e6f78',
      vizLabelBg: '#081824',
      vizActive: '#2dd4bf',
      vizCompleted: '#22c55e',
      vizPivot: '#818cf8',
      dotAccent1: '#22c55e',
      dotAccent2: '#2dd4bf',
      dotAccent3: '#818cf8'
    }
  },
  {
    id: 'colorblind_safe',
    name: 'Color-Blind Safe (Okabe-Ito)',
    mode: 'dark',
    isBuiltIn: true,
    colorBlindFriendly: true,
    description: 'High-distinguishability Okabe-Ito palette engineered for color-vision deficiency.',
    tokens: {
      ...ORIGINAL_DARK_TOKENS,
      accent: '#56b4e9',
      accentSecondary: '#e69f00',
      btnPrimary: '#0072b2',
      btnPrimaryText: '#ffffff',
      link: '#56b4e9',
      chartPrimary: '#56b4e9',
      chartSecondary: '#e69f00',
      vizNode: '#0072b2',      // Okabe-Ito Blue
      vizActive: '#56b4e9',    // Okabe-Ito Sky Blue
      vizCompare: '#e69f00',   // Okabe-Ito Orange
      vizSwap: '#d55e00',      // Okabe-Ito Vermilion
      vizPivot: '#cc79a7',     // Okabe-Ito Reddish Purple
      vizCompleted: '#009e73', // Okabe-Ito Bluish Green
      vizSelected: '#f0e442',  // Okabe-Ito Yellow
      vizRemoved: '#d55e00',
      dotAccent1: '#56b4e9',
      dotAccent2: '#e69f00',
      dotAccent3: '#009e73'
    }
  }
];

export const TOKEN_CATEGORIES: {
  id: string;
  label: string;
  description: string;
  items: { key: keyof VihangaThemeTokens; label: string; hint?: string }[];
}[] = [
  {
    id: 'surfaces',
    label: 'Surfaces & Layout',
    description: 'Core workspace canvas, cards, navigation bar, and borders.',
    items: [
      { key: 'bgMain', label: 'Main Background' },
      { key: 'bgSecondary', label: 'Secondary Background' },
      { key: 'bgCard', label: 'Cards & Panels' },
      { key: 'navBg', label: 'Navigation Bar' },
      { key: 'sidebarBg', label: 'Sidebar / Drawer' },
      { key: 'border', label: 'Panel Borders' }
    ]
  },
  {
    id: 'controls',
    label: 'Buttons, Text & Inputs',
    description: 'Typography, links, form controls, and call-to-action buttons.',
    items: [
      { key: 'btnPrimary', label: 'Primary Buttons' },
      { key: 'btnPrimaryText', label: 'Primary Button Text' },
      { key: 'btnSecondary', label: 'Secondary Buttons' },
      { key: 'btnSecondaryText', label: 'Secondary Button Text' },
      { key: 'textPrimary', label: 'Primary Text' },
      { key: 'textSecondary', label: 'Secondary Text' },
      { key: 'accent', label: 'Primary Accent' },
      { key: 'accentSecondary', label: 'Secondary Accent' },
      { key: 'link', label: 'Links' },
      { key: 'inputBg', label: 'Input Fields' }
    ]
  },
  {
    id: 'editor_console',
    label: 'Code Editor, Console & Charts',
    description: 'Syntax highlighting, stdout console, and performance charts.',
    items: [
      { key: 'editorBg', label: 'Code Editor Background' },
      { key: 'editorText', label: 'Editor Base Text' },
      { key: 'editorSyntaxKeyword', label: 'Syntax: Keywords' },
      { key: 'editorSyntaxString', label: 'Syntax: Strings' },
      { key: 'editorSyntaxNumber', label: 'Syntax: Numbers' },
      { key: 'editorSyntaxComment', label: 'Syntax: Comments' },
      { key: 'consoleBg', label: 'Console Output Background' },
      { key: 'consoleText', label: 'Console Output Text' },
      { key: 'chartPrimary', label: 'Charts Primary' },
      { key: 'chartSecondary', label: 'Charts Secondary' }
    ]
  },
  {
    id: 'viz_base',
    label: '3D Scene & Base Geometry',
    description: '3D canvas background, grid floor, default nodes, edges, and labels.',
    items: [
      { key: 'vizBg', label: '3D Scene Background' },
      { key: 'vizGrid', label: '3D Floor Grid' },
      { key: 'vizNode', label: 'Default 3D Nodes & Bars' },
      { key: 'vizEdge', label: '3D Edges & Pointers' },
      { key: 'vizLabelBg', label: '3D Label Pill Background' },
      { key: 'vizLabelText', label: '3D Label Text' }
    ]
  },
  {
    id: 'viz_states',
    label: 'Algorithm Execution States',
    description: 'Keep each execution state clearly distinguishable for readability.',
    items: [
      { key: 'vizActive', label: 'Active Element' },
      { key: 'vizSelected', label: 'Selected Element' },
      { key: 'vizCompare', label: 'Comparison Highlight (CMP)' },
      { key: 'vizSwap', label: 'Swap / Write Highlight (SWAP)' },
      { key: 'vizPivot', label: 'Pivot / Key Highlight (PIVOT)' },
      { key: 'vizCompleted', label: 'Completed / Sorted (SORTED)' },
      { key: 'vizRemoved', label: 'Removed / Deleted' }
    ]
  },
  {
    id: 'dots',
    label: 'Background Dotted Grid',
    description: 'Anti-Gravity colorful dotted pattern accents behind pages.',
    items: [
      { key: 'dotAccent1', label: 'Dot Accent 1' },
      { key: 'dotAccent2', label: 'Dot Accent 2' },
      { key: 'dotAccent3', label: 'Dot Accent 3' }
    ]
  }
];

/**
 * Validates contrast ratios and visualization state distinguishability.
 */
export function validateThemeAccessibility(tokens: VihangaThemeTokens): ThemeValidationReport {
  const issues: ThemeValidationIssue[] = [];

  const contrastChecks: {
    id: string;
    fg: keyof VihangaThemeTokens;
    bg: keyof VihangaThemeTokens;
    min: number;
    label: string;
    cat: ThemeValidationIssue['category'];
  }[] = [
    { id: 'main_text', fg: 'textPrimary', bg: 'bgMain', min: 4.5, label: 'Primary Text on Main Background', cat: 'contrast' },
    { id: 'card_text', fg: 'textPrimary', bg: 'bgCard', min: 4.5, label: 'Primary Text on Cards', cat: 'contrast' },
    { id: 'sec_text', fg: 'textSecondary', bg: 'bgCard', min: 3.0, label: 'Secondary Text on Cards', cat: 'contrast' },
    { id: 'btn_pri', fg: 'btnPrimaryText', bg: 'btnPrimary', min: 4.5, label: 'Primary Button Text on Button', cat: 'contrast' },
    { id: 'btn_sec', fg: 'btnSecondaryText', bg: 'btnSecondary', min: 4.5, label: 'Secondary Button Text on Button', cat: 'contrast' },
    { id: 'editor_txt', fg: 'editorText', bg: 'editorBg', min: 4.5, label: 'Editor Text on Editor Background', cat: 'editor' },
    { id: 'console_txt', fg: 'consoleText', bg: 'consoleBg', min: 4.5, label: 'Console Text on Console Background', cat: 'editor' },
    { id: 'viz_lbl', fg: 'vizLabelText', bg: 'vizLabelBg', min: 4.5, label: '3D Label Text on Pill Background', cat: 'visualization' },
    { id: 'viz_node_bg', fg: 'vizNode', bg: 'vizBg', min: 1.6, label: '3D Node visibility on 3D Background', cat: 'visualization' }
  ];

  contrastChecks.forEach((chk) => {
    const ratio = getContrastRatio(tokens[chk.fg], tokens[chk.bg]);
    if (ratio < chk.min) {
      issues.push({
        id: chk.id,
        severity: ratio < 2.8 && chk.min >= 4.5 ? 'error' : 'warning',
        category: chk.cat,
        pair: chk.label,
        value: ratio,
        message: `${chk.label} contrast is ${ratio}:1 (recommended ≥ ${chk.min}:1).`
      });
    }
  });

  // Check semantic distinction across execution states
  const statePairs: [keyof VihangaThemeTokens, keyof VihangaThemeTokens, string][] = [
    ['vizCompare', 'vizSwap', 'Compare vs Swap'],
    ['vizCompare', 'vizCompleted', 'Compare vs Sorted'],
    ['vizSwap', 'vizPivot', 'Swap vs Pivot'],
    ['vizActive', 'vizCompleted', 'Active vs Sorted'],
    ['vizNode', 'vizCompare', 'Inactive vs Compare'],
    ['vizNode', 'vizCompleted', 'Inactive vs Sorted']
  ];

  statePairs.forEach(([a, b, name]) => {
    const dist = getColorDistance(tokens[a], tokens[b]);
    if (dist < 65) {
      issues.push({
        id: `state_${a}_${b}`,
        severity: dist < 35 ? 'error' : 'warning',
        category: 'visualization',
        pair: name,
        value: Math.round(dist),
        message: `Execution states "${name}" look too similar (color distance ${Math.round(dist)}). Adjust one to keep algorithm states distinct.`
      });
    }
  });

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warnCount = issues.filter((i) => i.severity === 'warning').length;
  const score = Math.max(0, Math.min(100, 100 - errorCount * 16 - warnCount * 7));

  return {
    score,
    isAccessible: errorCount === 0,
    issues
  };
}

/**
 * Automatically repairs unreadable text/background contrasts & too-close 3D states.
 */
export function enforceThemeAccessibility(rawTokens: VihangaThemeTokens): VihangaThemeTokens {
  const t: VihangaThemeTokens = { ...rawTokens };
  (Object.keys(t) as (keyof VihangaThemeTokens)[]).forEach((k) => {
    t[k] = normalizeHex(t[k], ORIGINAL_DARK_TOKENS[k]);
  });

  t.textPrimary = pickReadableText(t.bgCard, t.textPrimary, 4.5);
  if (getContrastRatio(t.textPrimary, t.bgMain) < 4.5) {
    t.textPrimary = pickReadableText(t.bgMain, t.textPrimary, 4.5);
  }
  t.textSecondary = adjustLightnessForContrast(t.textSecondary, t.bgCard, 3.5);
  t.btnPrimaryText = pickReadableText(t.btnPrimary, t.btnPrimaryText, 4.5);
  t.btnSecondaryText = pickReadableText(t.btnSecondary, t.btnSecondaryText, 4.5);
  t.editorText = pickReadableText(t.editorBg, t.editorText, 4.5);
  t.consoleText = adjustLightnessForContrast(t.consoleText, t.consoleBg, 4.5);
  t.vizLabelText = pickReadableText(t.vizLabelBg, t.vizLabelText, 4.5);
  t.link = adjustLightnessForContrast(t.link, t.bgCard, 3.5);

  if (getContrastRatio(t.vizNode, t.vizBg) < 1.8) {
    t.vizNode = adjustLightnessForContrast(t.vizNode, t.vizBg, 2.2);
  }

  // Ensure Compare, Swap, Pivot, Completed remain separated
  const stateKeys: (keyof VihangaThemeTokens)[] = ['vizCompare', 'vizSwap', 'vizPivot', 'vizCompleted'];
  const fallbackDistinct = ['#f59e0b', '#ec4899', '#8b5cf6', '#10b981'];
  for (let i = 0; i < stateKeys.length; i++) {
    const k = stateKeys[i];
    const tooCloseToNode = getColorDistance(t[k], t.vizNode) < 70;
    const tooCloseToPrev = stateKeys.slice(0, i).some((pk) => getColorDistance(t[k], t[pk]) < 65);
    if (tooCloseToNode || tooCloseToPrev) {
      const hsl = hexToHsl(fallbackDistinct[i]);
      if (getRelativeLuminance(t.vizBg) > 0.45) {
        hsl.l = Math.min(hsl.l, 42);
      } else {
        hsl.l = Math.max(hsl.l, 55);
      }
      t[k] = hslToHex(hsl);
    }
  }

  return t;
}

/**
 * Persistence helpers scoped to current user (email) or guest.
 */
export function getCurrentAuthScope(): string {
  try {
    const raw = localStorage.getItem('vihanga_user');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.email) {
        return `user_${String(parsed.email).toLowerCase().trim()}`;
      }
    }
  } catch {}
  return 'guest';
}

export function getSavedThemesStorageKey(scope: string): string {
  return `vihanga_saved_color_themes_v1_${scope}`;
}

export function getActiveThemeStorageKey(scope: string): string {
  return `vihanga_active_color_theme_v1_${scope}`;
}

export function getDefaultThemeStorageKey(scope: string): string {
  return `vihanga_default_color_theme_v1_${scope}`;
}
