import React, { useState, useMemo } from 'react';
import {
  Palette,
  Sparkles,
  Check,
  X,
  RotateCcw,
  Save,
  Trash2,
  Edit3,
  Star,
  AlertTriangle,
  ShieldCheck,
  Eye,
  Sun,
  Moon,
  Sliders,
  Wand2,
  Box,
  Code2,
  Terminal,
  BarChart3,
  RefreshCw,
  CheckCircle2,
  BookmarkCheck
} from 'lucide-react';
import { useVihangaTheme } from '../theme/ThemeContext';
import {
  TOKEN_CATEGORIES,
  VihangaThemeTokens,
  enforceThemeAccessibility,
  VihangaTheme
} from '../theme/themeSystem';
import { generateThemeFromPrompt, AIGeneratedThemeResult } from '../theme/aiThemeGenerator';
import { isValidHex, normalizeHex } from '../theme/colorUtils';
import { ThreeCanvas } from '../visualization/ThreeCanvas';
import { ExecutionStep } from '../types/events';

interface ColorStudioPageProps {
  onClose?: () => void;
  onNavigateTab?: (tab: string) => void;
}

const AI_PROMPT_EXAMPLES = [
  'Make my website completely black with neon purple and cyan.',
  'Give me a futuristic blue and silver theme.',
  'I want a premium minimal white theme with gold highlights.',
  'Make the 3D visualization colorful but keep the background dark.',
  'Use a cyberpunk-inspired purple, pink and blue palette.'
];

const PREVIEW_STEPS: Record<'array' | 'graph' | 'tree', ExecutionStep> = {
  array: {
    stepIndex: 4,
    line: 6,
    description: 'Comparing pivot & swapping array elements',
    event: { type: 'COMPARE', line: 6, description: 'Compare arr[j] with pivot' },
    variables: { arr: [38, 18, 27, 3, 9, 82, 43], i: 1, j: 3, pivot: 6 },
    heap: {},
    activeData: [38, 18, 27, 3, 9, 82, 43],
    structureType: 'array',
    activeIndices: [1, 3],
    sortedIndices: [4, 5],
    pointers: { i: 1, j: 3, pivot: 6 }
  },
  graph: {
    stepIndex: 3,
    line: 9,
    description: 'BFS exploring neighbor C from A',
    event: { type: 'GRAPH_EDGE_TRAVERSE', line: 9, description: 'Traverse A -> C' },
    variables: {
      graph: { A: ['B', 'C'], B: ['D', 'E'], C: ['F'], D: [], E: ['F'], F: [] },
      visited: ['A', 'B']
    },
    heap: {},
    activeData: { A: ['B', 'C'], B: ['D', 'E'], C: ['F'], D: [], E: ['F'], F: [] },
    structureType: 'graph',
    activeNode: 'C',
    visitedNodes: ['A', 'B'],
    activeQueue: ['C', 'D', 'E'],
    activeEdge: ['A', 'C'],
    graphAlgorithm: 'bfs'
  },
  tree: {
    stepIndex: 3,
    line: 5,
    description: 'Inserting node 25 into BST',
    event: { type: 'NODE_CREATE', line: 5, description: 'Insert 25' },
    variables: { root: 20 },
    heap: {},
    activeData: {
      nodes: [
        { id: 'n1', val: 20, left: 'n2', right: 'n3' },
        { id: 'n2', val: 10, left: 'n4', right: null },
        { id: 'n3', val: 30, left: 'n5', right: null },
        { id: 'n4', val: 5, left: null, right: null },
        { id: 'n5', val: 25, left: null, right: null }
      ],
      rootId: 'n1',
      isAVL: false,
      activeNodeId: 'n5',
      pathNodeIds: ['n1', 'n3', 'n5']
    },
    structureType: 'tree',
    activeNode: 'n5'
  }
};

export const ColorStudioPage: React.FC<ColorStudioPageProps> = ({ onClose, onNavigateTab }) => {
  const {
    displayTheme,
    activeTheme,
    isPreviewing,
    mode,
    savedThemes,
    presets,
    defaultThemeId,
    authScope,
    validation,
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
    setDefaultTheme
  } = useVihangaTheme();

  const [studioTab, setStudioTab] = useState<'ai' | 'presets' | 'customize'>('ai');
  const [activeTokenCat, setActiveTokenCat] = useState<string>(TOKEN_CATEGORIES[0].id);
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [aiVariation, setAiVariation] = useState<number>(0);
  const [aiResult, setAiResult] = useState<AIGeneratedThemeResult | null>(null);

  const [saveDialogOpen, setSaveDialogOpen] = useState<boolean>(false);
  const [themeSaveName, setThemeSaveName] = useState<string>('');
  const [saveAsDefault, setSaveAsDefault] = useState<boolean>(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>('');
  const [hexDrafts, setHexDrafts] = useState<Record<string, string>>({});
  const [preview3DType, setPreview3DType] = useState<'array' | 'graph' | 'tree'>('array');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const t = displayTheme.tokens;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2800);
  };

  const handleGenerateAI = (seedOffset = 0) => {
    const promptToUse = aiPrompt.trim() || AI_PROMPT_EXAMPLES[0];
    if (!aiPrompt.trim()) setAiPrompt(promptToUse);
    const nextSeed = seedOffset === 0 ? 0 : aiVariation + seedOffset;
    setAiVariation(nextSeed);
    const res = generateThemeFromPrompt(promptToUse, nextSeed);
    setAiResult(res);
    // Load strictly into Live Preview (never auto-applies without confirmation)
    setPreviewThemeDirect(res.theme);
  };

  const handleHexInputChange = (key: keyof VihangaThemeTokens, val: string) => {
    setHexDrafts((prev) => ({ ...prev, [key]: val }));
    if (isValidHex(val)) {
      updatePreviewToken(key, normalizeHex(val));
    }
  };

  const handleAutoFixAccessibility = () => {
    const fixedTokens = enforceThemeAccessibility(displayTheme.tokens);
    setPreviewThemeDirect({
      ...displayTheme,
      id: displayTheme.isBuiltIn ? `custom_${Date.now()}` : displayTheme.id,
      name: displayTheme.isBuiltIn ? `${displayTheme.name} (Accessible)` : displayTheme.name,
      isBuiltIn: false,
      tokens: fixedTokens,
      updatedAt: Date.now()
    });
    showToast('Adjusted low-contrast pairs and state colors for readability.');
  };

  const handleApplyTheme = () => {
    applyPreview();
    setAiResult(null);
    showToast(`Applied "${displayTheme.name}" across Vihanga.`);
  };

  const handleRejectPreview = () => {
    cancelPreview();
    setAiResult(null);
    setHexDrafts({});
    showToast('Preview cancelled. Restored active theme.');
  };

  const handleResetAll = () => {
    resetToOriginal();
    setAiResult(null);
    setHexDrafts({});
    showToast('Reset to Vihanga Original theme.');
  };

  const handleSaveThemeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = saveCustomTheme(themeSaveName || displayTheme.name, saveAsDefault);
    setSaveDialogOpen(false);
    setThemeSaveName('');
    setSaveAsDefault(false);
    setAiResult(null);
    showToast(`Saved "${saved.name}" to your theme library.`);
  };

  const currentCatObj = useMemo(
    () => TOKEN_CATEGORIES.find((c) => c.id === activeTokenCat) || TOKEN_CATEGORIES[0],
    [activeTokenCat]
  );

  const isGuest = authScope === 'guest';

  return (
    <div
      className="flex flex-col gap-5 py-6 px-4 sm:px-6 max-w-[1720px] mx-auto z-10 relative"
      style={{ color: t.textPrimary }}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl border shadow-xl font-mono text-xs font-bold flex items-center gap-2"
          style={{
            backgroundColor: t.bgCard,
            borderColor: t.accent,
            color: t.textPrimary
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: t.vizCompleted }} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Studio Header & Live Preview Status Bar */}
      <div
        className="rounded-2xl p-5 border backdrop-blur-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-sm"
        style={{
          backgroundColor: t.bgCard,
          borderColor: isPreviewing ? t.accent : t.border
        }}
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold border"
              style={{
                backgroundColor: `${t.accent}1f`,
                borderColor: `${t.accent}55`,
                color: t.accent
              }}
            >
              <Palette className="w-3.5 h-3.5" />
              PERSONALIZED COLOR STUDIO
            </span>

            {isPreviewing ? (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold border"
                style={{
                  backgroundColor: `${t.vizCompare}22`,
                  borderColor: `${t.vizCompare}66`,
                  color: t.vizCompare
                }}
              >
                <Eye className="w-3.5 h-3.5" />
                LIVE PREVIEW UNSAVED
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold border"
                style={{
                  backgroundColor: `${t.vizCompleted}1f`,
                  borderColor: `${t.vizCompleted}55`,
                  color: t.vizCompleted
                }}
              >
                <Check className="w-3.5 h-3.5" />
                ACTIVE: {activeTheme.name}
              </span>
            )}

            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-bold border"
              style={{
                backgroundColor: validation.isAccessible ? `${t.vizCompleted}18` : `${t.vizCompare}1f`,
                borderColor: validation.isAccessible ? `${t.vizCompleted}50` : `${t.vizCompare}55`,
                color: validation.isAccessible ? t.vizCompleted : t.vizCompare
              }}
            >
              {validation.isAccessible ? <ShieldCheck className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              WCAG Score: {validation.score}/100
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold font-sans" style={{ color: t.textPrimary }}>
            Customize Vihanga With Your Imagination
          </h1>
          <p className="text-xs max-w-2xl" style={{ color: t.textSecondary }}>
            Describe any theme in natural language, pick individual HEX colors for UI &amp; 3D visualizations, or start from curated presets. Changes preview live without interrupting code or execution state.
            {' '}({isGuest ? 'Guest storage active — sign in anytime to tie themes to your profile.' : `Synced to profile: ${authScope.replace('user_', '')}`})
          </p>
        </div>

        {/* Action Buttons: Apply, Cancel, Save, Reset */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {isPreviewing && (
            <>
              <button
                onClick={handleApplyTheme}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold shadow-sm transition-all"
                style={{ backgroundColor: t.btnPrimary, color: t.btnPrimaryText }}
              >
                <Check className="w-4 h-4" />
                Apply Theme
              </button>
              <button
                onClick={handleRejectPreview}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border font-bold transition-all"
                style={{
                  backgroundColor: t.btnSecondary,
                  color: t.btnSecondaryText,
                  borderColor: t.border
                }}
              >
                <X className="w-4 h-4" />
                Cancel Preview
              </button>
            </>
          )}

          <button
            onClick={() => {
              setThemeSaveName(displayTheme.name.replace(/^AI:\s*/, ''));
              setSaveDialogOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border font-bold transition-all"
            style={{
              backgroundColor: `${t.accent}20`,
              borderColor: `${t.accent}60`,
              color: t.accent
            }}
          >
            <Save className="w-3.5 h-3.5" />
            Save Theme
          </button>

          <button
            onClick={handleResetAll}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border font-bold transition-all"
            style={{
              backgroundColor: t.btnSecondary,
              color: t.btnSecondaryText,
              borderColor: t.border
            }}
            title="Reset back to Vihanga Original theme"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Original
          </button>

          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('studio')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border font-bold transition-all"
              style={{
                backgroundColor: t.bgSecondary,
                color: t.link,
                borderColor: t.border
              }}
            >
              <Code2 className="w-3.5 h-3.5" />
              Test in Code Studio
            </button>
          )}

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-lg border transition-all"
              style={{
                backgroundColor: t.btnSecondary,
                color: t.btnSecondaryText,
                borderColor: t.border
              }}
              aria-label="Close Color Studio"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Save Theme Modal / Inline Drawer */}
      {saveDialogOpen && (
        <form
          onSubmit={handleSaveThemeSubmit}
          className="rounded-xl p-4 border shadow-lg flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 font-mono text-xs"
          style={{
            backgroundColor: t.bgCard,
            borderColor: t.accent
          }}
        >
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <BookmarkCheck className="w-4 h-4 shrink-0" style={{ color: t.accent }} />
            <input
              type="text"
              value={themeSaveName}
              onChange={(e) => setThemeSaveName(e.target.value)}
              placeholder="Enter custom theme name..."
              required
              className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border text-xs outline-none"
              style={{
                backgroundColor: t.inputBg,
                borderColor: t.border,
                color: t.textPrimary
              }}
            />
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={saveAsDefault}
                onChange={(e) => setSaveAsDefault(e.target.checked)}
                className="accent-cyan-500"
              />
              <span style={{ color: t.textSecondary }}>Set as my default theme</span>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg font-bold"
              style={{ backgroundColor: t.btnPrimary, color: t.btnPrimaryText }}
            >
              Confirm Save
            </button>
            <button
              type="button"
              onClick={() => setSaveDialogOpen(false)}
              className="px-3 py-2 rounded-lg border font-bold"
              style={{
                backgroundColor: t.btnSecondary,
                color: t.btnSecondaryText,
                borderColor: t.border
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Main Two-Column Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (Controls: AI Generator, Presets, Manual HEX/Pickers, Accessibility) */}
        <div className="xl:col-span-6 space-y-4">
          {/* Mode Tabs */}
          <div
            className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl border font-mono text-xs"
            style={{ backgroundColor: t.bgSecondary, borderColor: t.border }}
          >
            <button
              onClick={() => setStudioTab('ai')}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg font-bold transition-all"
              style={{
                backgroundColor: studioTab === 'ai' ? t.btnPrimary : 'transparent',
                color: studioTab === 'ai' ? t.btnPrimaryText : t.textSecondary
              }}
            >
              <Sparkles className="w-4 h-4" />
              AI Theme Generator
            </button>
            <button
              onClick={() => setStudioTab('customize')}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg font-bold transition-all"
              style={{
                backgroundColor: studioTab === 'customize' ? t.btnPrimary : 'transparent',
                color: studioTab === 'customize' ? t.btnPrimaryText : t.textSecondary
              }}
            >
              <Sliders className="w-4 h-4" />
              Color &amp; 3D Controls
            </button>
            <button
              onClick={() => setStudioTab('presets')}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg font-bold transition-all"
              style={{
                backgroundColor: studioTab === 'presets' ? t.btnPrimary : 'transparent',
                color: studioTab === 'presets' ? t.btnPrimaryText : t.textSecondary
              }}
            >
              <Palette className="w-4 h-4" />
              Presets &amp; Saved ({savedThemes.length})
            </button>
          </div>

          {/* TAB 1: AI THEME GENERATOR */}
          {studioTab === 'ai' && (
            <div
              className="rounded-2xl p-5 border space-y-4 shadow-sm"
              style={{ backgroundColor: t.bgCard, borderColor: t.border }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2" style={{ color: t.textPrimary }}>
                    <Wand2 className="w-4 h-4" style={{ color: t.accent }} />
                    Natural Language AI Theme Studio
                  </h2>
                  <p className="text-xs mt-1" style={{ color: t.textSecondary }}>
                    Describe any aesthetic, color combination, or mood. The AI synthesizes a coordinated UI + Code Editor + 3D palette, checks WCAG contrast, and opens a live preview for your approval.
                  </p>
                </div>
              </div>

              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                rows={3}
                placeholder='e.g. "Make my website completely black with neon purple and cyan."'
                className="w-full rounded-xl p-3.5 border text-sm font-sans outline-none resize-none"
                style={{
                  backgroundColor: t.inputBg,
                  borderColor: t.border,
                  color: t.textPrimary
                }}
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleGenerateAI(0)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-mono font-bold text-xs shadow-sm transition-all"
                  style={{ backgroundColor: t.btnPrimary, color: t.btnPrimaryText }}
                >
                  <Sparkles className="w-4 h-4" />
                  Generate Live Preview
                </button>
                <button
                  onClick={() => handleGenerateAI(1)}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg border font-mono font-bold text-xs transition-all"
                  style={{
                    backgroundColor: t.btnSecondary,
                    color: t.btnSecondaryText,
                    borderColor: t.border
                  }}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Try Variation
                </button>
              </div>

              {/* Example Prompt Chips */}
              <div className="space-y-2 pt-2 border-t" style={{ borderColor: t.border }}>
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider block" style={{ color: t.textSecondary }}>
                  Try Prompt Inspirations:
                </span>
                <div className="flex flex-wrap gap-2">
                  {AI_PROMPT_EXAMPLES.map((ex, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setAiPrompt(ex);
                        const res = generateThemeFromPrompt(ex, 0);
                        setAiResult(res);
                        setPreviewThemeDirect(res.theme);
                      }}
                      className="text-left text-[11px] px-3 py-1.5 rounded-lg border transition-all hover:opacity-90"
                      style={{
                        backgroundColor: t.bgSecondary,
                        borderColor: t.border,
                        color: t.link
                      }}
                    >
                      “{ex}”
                    </button>
                  ))}
                </div>
              </div>

              {/* AI Result Explanation & Explicit Confirm / Reject */}
              {aiResult && (
                <div
                  className="rounded-xl p-4 border space-y-3"
                  style={{
                    backgroundColor: t.bgSecondary,
                    borderColor: t.accent
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-xs" style={{ color: t.accent }}>
                      AI GENERATED PROPOSAL: {aiResult.theme.name}
                    </span>
                    <span
                      className="text-[10px] font-mono px-2 py-0.5 rounded border font-bold"
                      style={{
                        borderColor: t.vizCompleted,
                        color: t.vizCompleted
                      }}
                    >
                      Contrast Score: {aiResult.validation.score}/100
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed" style={{ color: t.textPrimary }}>
                    {aiResult.explanation}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {aiResult.detectedIntents.map((intent, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono px-2 py-0.5 rounded border"
                        style={{
                          backgroundColor: t.bgCard,
                          borderColor: t.border,
                          color: t.textSecondary
                        }}
                      >
                        {intent}
                      </span>
                    ))}
                  </div>

                  {/* Mini Swatch Strip */}
                  <div className="flex items-center gap-2 pt-1">
                    {[
                      { label: 'BG', color: aiResult.theme.tokens.bgMain },
                      { label: 'Card', color: aiResult.theme.tokens.bgCard },
                      { label: 'Btn', color: aiResult.theme.tokens.btnPrimary },
                      { label: 'Accent', color: aiResult.theme.tokens.accent },
                      { label: 'Node', color: aiResult.theme.tokens.vizNode },
                      { label: 'CMP', color: aiResult.theme.tokens.vizCompare },
                      { label: 'SWAP', color: aiResult.theme.tokens.vizSwap },
                      { label: 'DONE', color: aiResult.theme.tokens.vizCompleted }
                    ].map((sw) => (
                      <div key={sw.label} className="flex flex-col items-center gap-1">
                        <span
                          className="w-7 h-7 rounded-md border shadow-sm"
                          style={{ backgroundColor: sw.color, borderColor: t.border }}
                          title={`${sw.label}: ${sw.color}`}
                        />
                        <span className="text-[9px] font-mono" style={{ color: t.textSecondary }}>
                          {sw.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t" style={{ borderColor: t.border }}>
                    <button
                      onClick={handleApplyTheme}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-lg font-mono font-bold text-xs"
                      style={{ backgroundColor: t.btnPrimary, color: t.btnPrimaryText }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Accept &amp; Apply Theme
                    </button>
                    <button
                      onClick={handleRejectPreview}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border font-mono font-bold text-xs"
                      style={{
                        backgroundColor: t.btnSecondary,
                        color: t.btnSecondaryText,
                        borderColor: t.border
                      }}
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject Proposal
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: INDIVIDUAL COLOR & 3D VISUALIZATION CONTROLS */}
          {studioTab === 'customize' && (
            <div
              className="rounded-2xl p-5 border space-y-4 shadow-sm"
              style={{ backgroundColor: t.bgCard, borderColor: t.border }}
            >
              {/* Polarity & Reset Viz Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: t.border }}>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold" style={{ color: t.textSecondary }}>
                    Base Polarity:
                  </span>
                  <button
                    onClick={() => updatePreviewMode('dark')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold"
                    style={{
                      backgroundColor: mode === 'dark' ? t.btnPrimary : t.bgSecondary,
                      color: mode === 'dark' ? t.btnPrimaryText : t.textSecondary,
                      borderColor: t.border
                    }}
                  >
                    <Moon className="w-3.5 h-3.5" /> Dark
                  </button>
                  <button
                    onClick={() => updatePreviewMode('light')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-mono font-bold"
                    style={{
                      backgroundColor: mode === 'light' ? t.btnPrimary : t.bgSecondary,
                      color: mode === 'light' ? t.btnPrimaryText : t.textSecondary,
                      borderColor: t.border
                    }}
                  >
                    <Sun className="w-3.5 h-3.5" /> Light
                  </button>
                </div>

                <button
                  onClick={() => {
                    resetVisualizationColors();
                    showToast('Reset 3D & algorithm state colors to default.');
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-bold"
                  style={{
                    backgroundColor: t.bgSecondary,
                    color: t.link,
                    borderColor: t.border
                  }}
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset 3D Colors
                </button>
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap gap-1.5">
                {TOKEN_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveTokenCat(cat.id)}
                    className="px-2.5 py-1.5 rounded-lg border text-[11px] font-mono font-bold transition-all"
                    style={{
                      backgroundColor: activeTokenCat === cat.id ? t.accent : t.bgSecondary,
                      color: activeTokenCat === cat.id ? (mode === 'dark' ? '#041019' : '#ffffff') : t.textSecondary,
                      borderColor: activeTokenCat === cat.id ? t.accent : t.border
                    }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="text-xs" style={{ color: t.textSecondary }}>
                {currentCatObj.description}
              </div>

              {/* Color Pickers + HEX Inputs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentCatObj.items.map((item) => {
                  const val = t[item.key];
                  const draft = hexDrafts[item.key];
                  const displayedInput = draft !== undefined ? draft : val;
                  const hexOk = isValidHex(displayedInput);

                  return (
                    <div
                      key={item.key}
                      className="p-3 rounded-xl border flex items-center justify-between gap-3"
                      style={{ backgroundColor: t.bgSecondary, borderColor: t.border }}
                    >
                      <div className="min-w-0">
                        <label
                          htmlFor={`color-${item.key}`}
                          className="text-xs font-semibold block truncate"
                          style={{ color: t.textPrimary }}
                        >
                          {item.label}
                        </label>
                        <span className="text-[10px] font-mono uppercase" style={{ color: hexOk ? t.textSecondary : t.vizRemoved }}>
                          {hexOk ? val.toUpperCase() : 'Invalid HEX'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          id={`color-${item.key}`}
                          type="color"
                          value={val}
                          onChange={(e) => {
                            setHexDrafts((p) => {
                              const next = { ...p };
                              delete next[item.key];
                              return next;
                            });
                            updatePreviewToken(item.key, e.target.value);
                          }}
                          className="w-9 h-9 rounded-lg border cursor-pointer p-0.5"
                          style={{ borderColor: t.border, backgroundColor: t.bgCard }}
                          aria-label={`${item.label} color picker`}
                        />
                        <input
                          type="text"
                          value={displayedInput}
                          onChange={(e) => handleHexInputChange(item.key, e.target.value)}
                          onBlur={() => {
                            setHexDrafts((p) => {
                              const next = { ...p };
                              delete next[item.key];
                              return next;
                            });
                          }}
                          maxLength={7}
                          className="w-20 px-2 py-1.5 rounded-lg border font-mono text-xs uppercase outline-none"
                          style={{
                            backgroundColor: t.inputBg,
                            borderColor: hexOk ? t.border : t.vizRemoved,
                            color: t.textPrimary
                          }}
                          aria-label={`${item.label} HEX code`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: READY-MADE PRESETS & USER SAVED THEMES */}
          {studioTab === 'presets' && (
            <div className="space-y-4">
              {/* Saved Custom Themes */}
              <div
                className="rounded-2xl p-5 border space-y-3"
                style={{ backgroundColor: t.bgCard, borderColor: t.border }}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold font-mono uppercase tracking-wider" style={{ color: t.accent }}>
                    My Saved Themes ({savedThemes.length})
                  </h2>
                  <button
                    onClick={() => {
                      setThemeSaveName(displayTheme.name);
                      setSaveDialogOpen(true);
                    }}
                    className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg border"
                    style={{ borderColor: t.accent, color: t.accent }}
                  >
                    + Save Current
                  </button>
                </div>

                {savedThemes.length === 0 ? (
                  <p className="text-xs py-3" style={{ color: t.textSecondary }}>
                    No custom themes saved yet. Customize colors or generate an AI theme, then click "Save Theme".
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5">
                    {savedThemes.map((st) => {
                      const isActive = activeTheme.id === st.id && !isPreviewing;
                      const isDef = defaultThemeId === st.id;
                      return (
                        <div
                          key={st.id}
                          className="p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3"
                          style={{
                            backgroundColor: t.bgSecondary,
                            borderColor: isActive ? t.accent : t.border
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex -space-x-1">
                              {[st.tokens.bgMain, st.tokens.btnPrimary, st.tokens.accent, st.tokens.vizCompleted].map((c, idx) => (
                                <span
                                  key={idx}
                                  className="w-5 h-5 rounded-full border"
                                  style={{ backgroundColor: c, borderColor: t.border }}
                                />
                              ))}
                            </div>
                            <div className="min-w-0">
                              {renamingId === st.id ? (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={renameValue}
                                    onChange={(e) => setRenameValue(e.target.value)}
                                    className="px-2 py-1 rounded border text-xs font-mono"
                                    style={{ backgroundColor: t.inputBg, borderColor: t.border, color: t.textPrimary }}
                                  />
                                  <button
                                    onClick={() => {
                                      renameSavedTheme(st.id, renameValue);
                                      setRenamingId(null);
                                    }}
                                    className="px-2 py-1 rounded text-[10px] font-bold"
                                    style={{ backgroundColor: t.btnPrimary, color: t.btnPrimaryText }}
                                  >
                                    Save
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-xs truncate">{st.name}</span>
                                  {isDef && (
                                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded border" style={{ borderColor: t.vizCompare, color: t.vizCompare }}>
                                      DEFAULT
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 font-mono text-[11px]">
                            <button
                              onClick={() => startPreview(st)}
                              className="px-2 py-1 rounded border"
                              style={{ borderColor: t.border, color: t.textSecondary }}
                            >
                              Preview
                            </button>
                            <button
                              onClick={() => {
                                selectTheme(st.id);
                                showToast(`Activated "${st.name}"`);
                              }}
                              className="px-2.5 py-1 rounded font-bold"
                              style={{ backgroundColor: t.btnPrimary, color: t.btnPrimaryText }}
                            >
                              {isActive ? 'Active' : 'Use'}
                            </button>
                            <button
                              onClick={() => {
                                setDefaultTheme(st.id);
                                showToast(`Set "${st.name}" as default theme.`);
                              }}
                              className="p-1.5 rounded border"
                              style={{ borderColor: t.border, color: isDef ? t.vizCompare : t.textSecondary }}
                              title="Set as Default"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setRenamingId(st.id);
                                setRenameValue(st.name);
                              }}
                              className="p-1.5 rounded border"
                              style={{ borderColor: t.border, color: t.textSecondary }}
                              title="Rename Theme"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                deleteSavedTheme(st.id);
                                showToast(`Deleted "${st.name}"`);
                              }}
                              className="p-1.5 rounded border"
                              style={{ borderColor: t.border, color: t.vizRemoved }}
                              title="Delete Theme"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Built-in Ready-Made Presets */}
              <div
                className="rounded-2xl p-5 border space-y-3"
                style={{ backgroundColor: t.bgCard, borderColor: t.border }}
              >
                <h2 className="text-sm font-bold font-mono uppercase tracking-wider" style={{ color: t.accent }}>
                  Curated Vihanga Presets ({presets.length})
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {presets.map((preset: VihangaTheme) => {
                    const isActive = activeTheme.id === preset.id && !isPreviewing;
                    const isDef = defaultThemeId === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className="p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all"
                        style={{
                          backgroundColor: preset.tokens.bgMain,
                          borderColor: isActive ? preset.tokens.accent : preset.tokens.border,
                          color: preset.tokens.textPrimary
                        }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-xs">{preset.name}</span>
                            <div className="flex items-center gap-1">
                              {preset.colorBlindFriendly && (
                                <span
                                  className="text-[9px] font-mono px-1.5 py-0.5 rounded font-bold"
                                  style={{ backgroundColor: `${preset.tokens.accent}25`, color: preset.tokens.accent }}
                                >
                                  A11Y
                                </span>
                              )}
                              <span
                                className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border"
                                style={{ borderColor: preset.tokens.border, color: preset.tokens.textSecondary }}
                              >
                                {preset.mode}
                              </span>
                            </div>
                          </div>
                          <p className="text-[11px] leading-snug" style={{ color: preset.tokens.textSecondary }}>
                            {preset.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: preset.tokens.border }}>
                          <div className="flex items-center gap-1">
                            {[
                              preset.tokens.btnPrimary,
                              preset.tokens.accent,
                              preset.tokens.vizNode,
                              preset.tokens.vizCompare,
                              preset.tokens.vizCompleted
                            ].map((sw, i) => (
                              <span
                                key={i}
                                className="w-4 h-4 rounded-sm border"
                                style={{ backgroundColor: sw, borderColor: preset.tokens.border }}
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-1.5 font-mono text-[10px]">
                            <button
                              onClick={() => startPreview(preset)}
                              className="px-2 py-1 rounded border font-bold"
                              style={{
                                borderColor: preset.tokens.border,
                                backgroundColor: preset.tokens.bgCard,
                                color: preset.tokens.textPrimary
                              }}
                            >
                              Preview
                            </button>
                            <button
                              onClick={() => {
                                selectTheme(preset.id);
                                showToast(`Applied "${preset.name}"`);
                              }}
                              className="px-2.5 py-1 rounded font-bold"
                              style={{
                                backgroundColor: preset.tokens.btnPrimary,
                                color: preset.tokens.btnPrimaryText
                              }}
                            >
                              {isActive ? 'Active' : 'Apply'}
                            </button>
                            <button
                              onClick={() => {
                                setDefaultTheme(preset.id);
                                showToast(`Default set to "${preset.name}"`);
                              }}
                              className="p-1 rounded border"
                              style={{
                                borderColor: preset.tokens.border,
                                color: isDef ? preset.tokens.vizCompare : preset.tokens.textSecondary
                              }}
                              title="Set as Default"
                            >
                              <Star className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Accessibility & Color Validation Panel */}
          <div
            className="rounded-2xl p-4 border space-y-3"
            style={{ backgroundColor: t.bgCard, borderColor: validation.issues.length > 0 ? t.vizCompare : t.border }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {validation.issues.length === 0 ? (
                  <ShieldCheck className="w-4 h-4" style={{ color: t.vizCompleted }} />
                ) : (
                  <AlertTriangle className="w-4 h-4" style={{ color: t.vizCompare }} />
                )}
                <span className="text-xs font-mono font-bold uppercase tracking-wider">
                  Accessibility &amp; Contrast Guard ({validation.issues.length} alerts)
                </span>
              </div>
              {validation.issues.length > 0 && (
                <button
                  onClick={handleAutoFixAccessibility}
                  className="px-3 py-1 rounded-lg font-mono text-[11px] font-bold"
                  style={{ backgroundColor: t.btnPrimary, color: t.btnPrimaryText }}
                >
                  Auto-Fix Readability
                </button>
              )}
            </div>

            {validation.issues.length === 0 ? (
              <p className="text-xs" style={{ color: t.textSecondary }}>
                All text surfaces, editor syntax pairs, console output, 3D labels, and execution states pass contrast &amp; distinguishability checks.
              </p>
            ) : (
              <ul className="space-y-1.5 text-xs">
                {validation.issues.map((issue) => (
                  <li
                    key={issue.id}
                    className="p-2 rounded-lg border flex items-start gap-2"
                    style={{
                      backgroundColor: t.bgSecondary,
                      borderColor: issue.severity === 'error' ? t.vizRemoved : t.vizCompare,
                      color: t.textPrimary
                    }}
                  >
                    <AlertTriangle
                      className="w-3.5 h-3.5 mt-0.5 shrink-0"
                      style={{ color: issue.severity === 'error' ? t.vizRemoved : t.vizCompare }}
                    />
                    <span>{issue.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE MULTI-SURFACE PREVIEW STAGE */}
        <div className="xl:col-span-6 space-y-4">
          <div
            className="rounded-2xl p-4 sm:p-5 border shadow-lg space-y-4"
            style={{ backgroundColor: t.bgMain, borderColor: t.border }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: t.border }}>
              <div className="flex items-center gap-2 font-mono text-xs font-bold" style={{ color: t.accent }}>
                <Eye className="w-4 h-4" />
                <span>LIVE INTERACTIVE THEME PREVIEW STAGE</span>
              </div>
              <span className="text-[11px] font-mono" style={{ color: t.textSecondary }}>
                {displayTheme.name} ({mode})
              </span>
            </div>

            {/* 1. Mock Navigation + UI Controls + Card */}
            <div
              className="rounded-xl border overflow-hidden"
              style={{ backgroundColor: t.bgCard, borderColor: t.border }}
            >
              <div
                className="px-4 py-2.5 border-b flex items-center justify-between text-xs font-mono"
                style={{ backgroundColor: t.navBg, borderColor: t.border, color: t.textPrimary }}
              >
                <span className="font-extrabold tracking-wider">VIHANGA NAV</span>
                <div className="flex items-center gap-2">
                  <span style={{ color: t.link }} className="underline cursor-pointer">
                    Docs Link
                  </span>
                  <button
                    type="button"
                    className="px-2.5 py-1 rounded font-bold text-[11px]"
                    style={{ backgroundColor: t.btnPrimary, color: t.btnPrimaryText }}
                  >
                    Primary CTA
                  </button>
                  <button
                    type="button"
                    className="px-2.5 py-1 rounded border font-bold text-[11px]"
                    style={{ backgroundColor: t.btnSecondary, color: t.btnSecondaryText, borderColor: t.border }}
                  >
                    Secondary
                  </button>
                </div>
              </div>

              <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <div className="text-xs font-bold" style={{ color: t.textPrimary }}>
                    Typography &amp; Form Surface
                  </div>
                  <p className="text-[11px]" style={{ color: t.textSecondary }}>
                    Secondary description text paired on card surfaces with crisp border contrast.
                  </p>
                  <input
                    type="text"
                    readOnly
                    value="Sample Input: [38, 27, 43, 3]"
                    className="w-full px-2.5 py-1.5 rounded-lg border font-mono text-xs"
                    style={{ backgroundColor: t.inputBg, borderColor: t.border, color: t.textPrimary }}
                  />
                </div>

                {/* Mini Chart Preview */}
                <div
                  className="p-2.5 rounded-lg border flex flex-col justify-between"
                  style={{ backgroundColor: t.bgSecondary, borderColor: t.border }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1.5">
                    <span className="font-bold flex items-center gap-1" style={{ color: t.textPrimary }}>
                      <BarChart3 className="w-3 h-3" style={{ color: t.chartPrimary }} />
                      Chart &amp; Graph Tokens
                    </span>
                    <span style={{ color: t.textSecondary }}>Quick vs Bubble</span>
                  </div>
                  <svg viewBox="0 0 180 56" className="w-full h-14">
                    <line x1="8" y1="48" x2="172" y2="48" stroke={t.border} strokeWidth="1" />
                    <polyline
                      fill="none"
                      stroke={t.chartPrimary}
                      strokeWidth="2.5"
                      points="10,42 50,36 90,26 130,16 170,8"
                    />
                    <polyline
                      fill="none"
                      stroke={t.chartSecondary}
                      strokeWidth="2.5"
                      strokeDasharray="4 2"
                      points="10,44 50,40 90,34 130,28 170,22"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* 2. Code Editor & Console Preview */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div
                className="rounded-xl border overflow-hidden"
                style={{ backgroundColor: t.editorBg, borderColor: t.border }}
              >
                <div
                  className="px-3 py-1.5 border-b text-[10px] font-mono font-bold flex items-center gap-1.5"
                  style={{ backgroundColor: t.bgSecondary, borderColor: t.border, color: t.textSecondary }}
                >
                  <Code2 className="w-3 h-3" style={{ color: t.accent }} />
                  CODE EDITOR SYNTAX
                </div>
                <pre className="p-3 font-mono text-xs leading-relaxed overflow-x-auto" style={{ color: t.editorText }}>
                  <span style={{ color: t.editorSyntaxComment }}># Quick Sort Preview</span>{'\n'}
                  <span style={{ color: t.editorSyntaxKeyword }}>def</span> partition(arr, low, high):{'\n'}
                  {'  '}pivot = arr[<span style={{ color: t.editorSyntaxNumber }}>0</span>]{'\n'}
                  {'  '}<span style={{ color: t.editorSyntaxKeyword }}>return</span> <span style={{ color: t.editorSyntaxString }}>"sorted"</span>
                </pre>
              </div>

              <div
                className="rounded-xl border overflow-hidden"
                style={{ backgroundColor: t.consoleBg, borderColor: t.border }}
              >
                <div
                  className="px-3 py-1.5 border-b text-[10px] font-mono font-bold flex items-center gap-1.5"
                  style={{ backgroundColor: t.bgSecondary, borderColor: t.border, color: t.textSecondary }}
                >
                  <Terminal className="w-3 h-3" style={{ color: t.consoleText }} />
                  CONSOLE OUTPUT
                </div>
                <div className="p-3 font-mono text-xs space-y-1" style={{ color: t.consoleText }}>
                  <div>&gt; Original: [38, 27, 43, 3]</div>
                  <div>&gt; Sorted: [3, 27, 38, 43]</div>
                  <div className="text-[10px] opacity-80">✓ Execution completed</div>
                </div>
              </div>
            </div>

            {/* 3. Algorithm Execution States Bar Strip (Non-color labels preserved!) */}
            <div
              className="rounded-xl p-3.5 border space-y-2.5"
              style={{ backgroundColor: t.bgCard, borderColor: t.border }}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-bold" style={{ color: t.textPrimary }}>
                  Algorithm Semantic States Preview
                </span>
                <span style={{ color: t.textSecondary }}>Color + Explicit Labels</span>
              </div>

              <div className="grid grid-cols-6 gap-2 items-end h-28 pt-3">
                {[
                  { val: 27, label: 'IDLE', color: t.vizNode, pct: 48 },
                  { val: 38, label: 'CMP', color: t.vizCompare, pct: 68 },
                  { val: 43, label: 'SWAP', color: t.vizSwap, pct: 80 },
                  { val: 18, label: 'PIVOT', color: t.vizPivot, pct: 40 },
                  { val: 9, label: 'ACTIVE', color: t.vizActive, pct: 34 },
                  { val: 82, label: 'SORTED', color: t.vizCompleted, pct: 95 }
                ].map((bar) => (
                  <div key={bar.label} className="h-full flex flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-mono font-bold" style={{ color: t.textPrimary }}>
                      {bar.val}
                    </span>
                    <div
                      className="w-full rounded-t-md border-t-2 flex items-center justify-center py-1 transition-all"
                      style={{
                        height: `${bar.pct}%`,
                        backgroundColor: bar.color,
                        borderColor: t.vizLabelText
                      }}
                    >
                      <span
                        className="text-[9px] font-mono font-black px-1 rounded"
                        style={{ backgroundColor: t.vizLabelBg, color: t.vizLabelText }}
                      >
                        {bar.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Real Live 3D Visualization Preview */}
            <div
              className="rounded-xl border overflow-hidden"
              style={{ backgroundColor: t.vizBg, borderColor: t.border }}
            >
              <div
                className="px-3.5 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
                style={{ backgroundColor: t.bgCard, borderColor: t.border }}
              >
                <div className="flex items-center gap-1.5 font-bold" style={{ color: t.accent }}>
                  <Box className="w-3.5 h-3.5" />
                  <span>LIVE 3D SCENE PREVIEW</span>
                </div>
                <div className="flex items-center gap-1">
                  {(['array', 'graph', 'tree'] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setPreview3DType(type)}
                      className="px-2 py-0.5 rounded border text-[10px] uppercase font-bold"
                      style={{
                        backgroundColor: preview3DType === type ? t.btnPrimary : t.bgSecondary,
                        color: preview3DType === type ? t.btnPrimaryText : t.textSecondary,
                        borderColor: t.border
                      }}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <div className="h-[290px] w-full relative">
                <ThreeCanvas
                  currentStep={PREVIEW_STEPS[preview3DType]}
                  detectedStructure={preview3DType}
                  is3D={true}
                  theme={mode}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
