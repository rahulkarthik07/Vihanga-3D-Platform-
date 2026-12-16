import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  VihangaTheme,
  VihangaThemeTokens,
  BUILTIN_THEME_PRESETS,
  ORIGINAL_DARK_TOKENS,
  MINIMAL_LIGHT_TOKENS,
  getCurrentAuthScope,
  getSavedThemesStorageKey,
  getActiveThemeStorageKey,
  getDefaultThemeStorageKey,
  validateThemeAccessibility,
  ThemeValidationReport
} from './themeSystem';
import { normalizeHex, hexToRgba } from './colorUtils';

interface ThemeContextValue {
  /** Currently displayed theme (previewTheme when editing, else activeTheme) */
  displayTheme: VihangaTheme;
  activeTheme: VihangaTheme;
  previewTheme: VihangaTheme | null;
  isPreviewing: boolean;
  /** Backwards-compatible 'dark' | 'light' string for existing components */
  mode: 'dark' | 'light';
  savedThemes: VihangaTheme[];
  presets: VihangaTheme[];
  defaultThemeId: string;
  authScope: string;
  validation: ThemeValidationReport;

  // Actions
  toggleMode: () => void;
  startPreview: (theme?: VihangaTheme) => void;
  setPreviewThemeDirect: (theme: VihangaTheme) => void;
  updatePreviewToken: (key: keyof VihangaThemeTokens, hex: string) => void;
  updatePreviewMode: (mode: 'dark' | 'light') => void;
  applyPreview: () => void;
  cancelPreview: () => void;
  resetToOriginal: () => void;
  resetVisualizationColors: () => void;
  selectTheme: (themeId: string) => void;
  saveCustomTheme: (name: string, setAsDefault?: boolean) => VihangaTheme;
  renameSavedTheme: (id: string, newName: string) => void;
  deleteSavedTheme: (id: string) => void;
  setDefaultTheme: (id: string) => void;
  refreshAuthScope: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadSavedThemes(scope: string): VihangaTheme[] {
  try {
    const raw = localStorage.getItem(getSavedThemesStorageKey(scope));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function findThemeById(id: string | null, saved: VihangaTheme[]): VihangaTheme | undefined {
  if (!id) return undefined;
  return BUILTIN_THEME_PRESETS.find((t) => t.id === id) || saved.find((t) => t.id === id);
}

function resolveInitialTheme(scope: string, saved: VihangaTheme[]): VihangaTheme {
  try {
    const activeRaw = localStorage.getItem(getActiveThemeStorageKey(scope));
    if (activeRaw) {
      const parsed = JSON.parse(activeRaw);
      if (parsed && parsed.tokens) return parsed;
    }
    const defId = localStorage.getItem(getDefaultThemeStorageKey(scope));
    const foundDef = findThemeById(defId, saved);
    if (foundDef) return foundDef;

    // Fallback to legacy vihanga_theme preference if present
    const legacy = localStorage.getItem('vihanga_theme');
    if (legacy === 'light') {
      return BUILTIN_THEME_PRESETS.find((t) => t.id === 'minimal_light') || BUILTIN_THEME_PRESETS[0];
    }
  } catch {}
  return BUILTIN_THEME_PRESETS[0];
}

function applyTokensToDocument(theme: VihangaTheme) {
  const root = document.documentElement;
  const t = theme.tokens;

  if (theme.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-theme', theme.mode);
  root.setAttribute('data-vihanga-theme-id', theme.id);

  // Use custom CSS override layer whenever theme is not unmodified default original/light
  const isUnmodifiedBuiltin = theme.id === 'vihanga_original' || theme.id === 'minimal_light';
  root.setAttribute('data-custom-theme', isUnmodifiedBuiltin ? 'false' : 'true');

  const vars: Record<string, string> = {
    '--v-bg-main': t.bgMain,
    '--v-bg-secondary': t.bgSecondary,
    '--v-bg-card': t.bgCard,
    '--v-bg-card-glass': hexToRgba(t.bgCard, theme.mode === 'dark' ? 0.86 : 0.94),
    '--v-nav-bg': hexToRgba(t.navBg, 0.9),
    '--v-sidebar-bg': t.sidebarBg,
    '--v-btn-primary': t.btnPrimary,
    '--v-btn-primary-text': t.btnPrimaryText,
    '--v-btn-secondary': t.btnSecondary,
    '--v-btn-secondary-text': t.btnSecondaryText,
    '--v-text-primary': t.textPrimary,
    '--v-text-secondary': t.textSecondary,
    '--v-border': t.border,
    '--v-accent': t.accent,
    '--v-accent-2': t.accentSecondary,
    '--v-link': t.link,
    '--v-input-bg': t.inputBg,
    '--v-editor-bg': t.editorBg,
    '--v-editor-text': t.editorText,
    '--v-editor-keyword': t.editorSyntaxKeyword,
    '--v-editor-string': t.editorSyntaxString,
    '--v-editor-number': t.editorSyntaxNumber,
    '--v-editor-comment': t.editorSyntaxComment,
    '--v-console-bg': t.consoleBg,
    '--v-console-text': t.consoleText,
    '--v-chart-primary': t.chartPrimary,
    '--v-chart-secondary': t.chartSecondary,
    '--v-viz-bg': t.vizBg,
    '--v-viz-grid': t.vizGrid,
    '--v-viz-node': t.vizNode,
    '--v-viz-edge': t.vizEdge,
    '--v-viz-label-bg': t.vizLabelBg,
    '--v-viz-label-text': t.vizLabelText,
    '--v-viz-active': t.vizActive,
    '--v-viz-selected': t.vizSelected,
    '--v-viz-completed': t.vizCompleted,
    '--v-viz-compare': t.vizCompare,
    '--v-viz-swap': t.vizSwap,
    '--v-viz-pivot': t.vizPivot,
    '--v-viz-removed': t.vizRemoved,
    '--v-dot-1': t.dotAccent1,
    '--v-dot-2': t.dotAccent2,
    '--v-dot-3': t.dotAccent3
  };

  Object.entries(vars).forEach(([prop, val]) => {
    root.style.setProperty(prop, val);
  });

  // Also sync master docs variables so DocsPage honors Color Studio too
  root.style.setProperty('--bg-primary', t.bgMain);
  root.style.setProperty('--bg-secondary', t.bgSecondary);
  root.style.setProperty('--bg-card', hexToRgba(t.bgCard, 0.9));
  root.style.setProperty('--text-primary', t.textPrimary);
  root.style.setProperty('--text-secondary', t.textSecondary);
  root.style.setProperty('--accent-primary', t.btnPrimary);
  root.style.setProperty('--accent-secondary', t.accent);
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authScope, setAuthScope] = useState<string>(() => getCurrentAuthScope());
  const [savedThemes, setSavedThemes] = useState<VihangaTheme[]>(() => loadSavedThemes(getCurrentAuthScope()));
  const [defaultThemeId, setDefaultThemeIdState] = useState<string>(() => {
    try {
      return localStorage.getItem(getDefaultThemeStorageKey(getCurrentAuthScope())) || 'vihanga_original';
    } catch {
      return 'vihanga_original';
    }
  });
  const [activeTheme, setActiveTheme] = useState<VihangaTheme>(() => {
    const scope = getCurrentAuthScope();
    const saved = loadSavedThemes(scope);
    return resolveInitialTheme(scope, saved);
  });
  const [previewTheme, setPreviewTheme] = useState<VihangaTheme | null>(null);

  const displayTheme = previewTheme ?? activeTheme;
  const isPreviewing = previewTheme !== null;

  const refreshAuthScope = useCallback(() => {
    const nextScope = getCurrentAuthScope();
    setAuthScope(nextScope);
    const nextSaved = loadSavedThemes(nextScope);
    setSavedThemes(nextSaved);
    try {
      const nextDef = localStorage.getItem(getDefaultThemeStorageKey(nextScope)) || 'vihanga_original';
      setDefaultThemeIdState(nextDef);
    } catch {}
    const nextActive = resolveInitialTheme(nextScope, nextSaved);
    setActiveTheme(nextActive);
    setPreviewTheme(null);
  }, []);

  useEffect(() => {
    const handler = () => refreshAuthScope();
    window.addEventListener('vihanga-auth-changed', handler);
    window.addEventListener('storage', handler);
    return () => {
      window.removeEventListener('vihanga-auth-changed', handler);
      window.removeEventListener('storage', handler);
    };
  }, [refreshAuthScope]);

  // Apply CSS tokens whenever displayTheme changes
  useEffect(() => {
    applyTokensToDocument(displayTheme);
    try {
      localStorage.setItem('vihanga_theme', displayTheme.mode);
    } catch {}
  }, [displayTheme]);

  // Persist activeTheme when committed (not during temporary preview)
  useEffect(() => {
    try {
      localStorage.setItem(getActiveThemeStorageKey(authScope), JSON.stringify(activeTheme));
    } catch {}
  }, [activeTheme, authScope]);

  const persistSaved = useCallback(
    (next: VihangaTheme[]) => {
      setSavedThemes(next);
      try {
        localStorage.setItem(getSavedThemesStorageKey(authScope), JSON.stringify(next));
      } catch {}
    },
    [authScope]
  );

  const toggleMode = useCallback(() => {
    setPreviewTheme(null);
    setActiveTheme((prev) => {
      if (prev.mode === 'dark') {
        return BUILTIN_THEME_PRESETS.find((p) => p.id === 'minimal_light') || BUILTIN_THEME_PRESETS[0];
      }
      return BUILTIN_THEME_PRESETS[0];
    });
  }, []);

  const startPreview = useCallback(
    (themeToPreview?: VihangaTheme) => {
      const base = themeToPreview || activeTheme;
      setPreviewTheme({
        ...base,
        tokens: { ...base.tokens }
      });
    },
    [activeTheme]
  );

  const setPreviewThemeDirect = useCallback((themeObj: VihangaTheme) => {
    setPreviewTheme({
      ...themeObj,
      tokens: { ...themeObj.tokens }
    });
  }, []);

  const updatePreviewToken = useCallback(
    (key: keyof VihangaThemeTokens, hex: string) => {
      const normalized = normalizeHex(hex, activeTheme.tokens[key]);
      setPreviewTheme((prev) => {
        const base = prev || { ...activeTheme, tokens: { ...activeTheme.tokens } };
        return {
          ...base,
          id: base.isBuiltIn ? `custom_${Date.now()}` : base.id,
          name: base.isBuiltIn ? `${base.name} (Custom)` : base.name,
          isBuiltIn: false,
          tokens: {
            ...base.tokens,
            [key]: normalized
          },
          updatedAt: Date.now()
        };
      });
    },
    [activeTheme]
  );

  const updatePreviewMode = useCallback(
    (nextMode: 'dark' | 'light') => {
      setPreviewTheme((prev) => {
        const base = prev || { ...activeTheme, tokens: { ...activeTheme.tokens } };
        return {
          ...base,
          isBuiltIn: false,
          mode: nextMode,
          updatedAt: Date.now()
        };
      });
    },
    [activeTheme]
  );

  const applyPreview = useCallback(() => {
    if (!previewTheme) return;
    setActiveTheme(previewTheme);
    setPreviewTheme(null);
  }, [previewTheme]);

  const cancelPreview = useCallback(() => {
    setPreviewTheme(null);
  }, []);

  const resetToOriginal = useCallback(() => {
    const original = BUILTIN_THEME_PRESETS[0];
    setPreviewTheme(null);
    setActiveTheme(original);
  }, []);

  const resetVisualizationColors = useCallback(() => {
    setPreviewTheme((prev) => {
      const base = prev || { ...activeTheme, tokens: { ...activeTheme.tokens } };
      const defaults = base.mode === 'light' ? MINIMAL_LIGHT_TOKENS : ORIGINAL_DARK_TOKENS;
      return {
        ...base,
        isBuiltIn: false,
        tokens: {
          ...base.tokens,
          vizBg: defaults.vizBg,
          vizGrid: defaults.vizGrid,
          vizNode: defaults.vizNode,
          vizEdge: defaults.vizEdge,
          vizLabelBg: defaults.vizLabelBg,
          vizLabelText: defaults.vizLabelText,
          vizActive: defaults.vizActive,
          vizSelected: defaults.vizSelected,
          vizCompleted: defaults.vizCompleted,
          vizCompare: defaults.vizCompare,
          vizSwap: defaults.vizSwap,
          vizPivot: defaults.vizPivot,
          vizRemoved: defaults.vizRemoved
        },
        updatedAt: Date.now()
      };
    });
  }, [activeTheme]);

  const selectTheme = useCallback(
    (themeId: string) => {
      const found = findThemeById(themeId, savedThemes);
      if (!found) return;
      setPreviewTheme(null);
      setActiveTheme({ ...found, tokens: { ...found.tokens } });
    },
    [savedThemes]
  );

  const saveCustomTheme = useCallback(
    (name: string, setAsDefault = false): VihangaTheme => {
      const trimmed = name.trim() || 'My Custom Theme';
      const source = previewTheme ?? activeTheme;
      const newTheme: VihangaTheme = {
        ...source,
        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        isBuiltIn: false,
        tokens: { ...source.tokens },
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      const nextSaved = [newTheme, ...savedThemes];
      persistSaved(nextSaved);
      setActiveTheme(newTheme);
      setPreviewTheme(null);

      if (setAsDefault) {
        setDefaultThemeIdState(newTheme.id);
        try {
          localStorage.setItem(getDefaultThemeStorageKey(authScope), newTheme.id);
        } catch {}
      }
      return newTheme;
    },
    [previewTheme, activeTheme, savedThemes, persistSaved, authScope]
  );

  const renameSavedTheme = useCallback(
    (id: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) return;
      const next = savedThemes.map((t) =>
        t.id === id ? { ...t, name: trimmed, updatedAt: Date.now() } : t
      );
      persistSaved(next);
      if (activeTheme.id === id) {
        setActiveTheme((prev) => ({ ...prev, name: trimmed }));
      }
    },
    [savedThemes, persistSaved, activeTheme.id]
  );

  const deleteSavedTheme = useCallback(
    (id: string) => {
      const next = savedThemes.filter((t) => t.id !== id);
      persistSaved(next);
      if (defaultThemeId === id) {
        setDefaultThemeIdState('vihanga_original');
        try {
          localStorage.setItem(getDefaultThemeStorageKey(authScope), 'vihanga_original');
        } catch {}
      }
      if (activeTheme.id === id) {
        setActiveTheme(BUILTIN_THEME_PRESETS[0]);
      }
    },
    [savedThemes, persistSaved, defaultThemeId, authScope, activeTheme.id]
  );

  const setDefaultTheme = useCallback(
    (id: string) => {
      setDefaultThemeIdState(id);
      try {
        localStorage.setItem(getDefaultThemeStorageKey(authScope), id);
      } catch {}
      const found = findThemeById(id, savedThemes);
      if (found) {
        setPreviewTheme(null);
        setActiveTheme({ ...found, tokens: { ...found.tokens } });
      }
    },
    [authScope, savedThemes]
  );

  const validation = useMemo(
    () => validateThemeAccessibility(displayTheme.tokens),
    [displayTheme.tokens]
  );

  const value: ThemeContextValue = {
    displayTheme,
    activeTheme,
    previewTheme,
    isPreviewing,
    mode: displayTheme.mode,
    savedThemes,
    presets: BUILTIN_THEME_PRESETS,
    defaultThemeId,
    authScope,
    validation,
    toggleMode,
    startPreview,
    setPreviewThemeDirect,
    updatePreviewToken,
    updatePreviewMode,
    applyPreview,
    cancelPreview,
    resetToOriginal,
    resetVisualizationColors,
    selectTheme,
    saveCustomTheme,
    renameSavedTheme,
    deleteSavedTheme,
    setDefaultTheme,
    refreshAuthScope
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useVihangaTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useVihangaTheme must be used within ThemeProvider');
  }
  return ctx;
}
