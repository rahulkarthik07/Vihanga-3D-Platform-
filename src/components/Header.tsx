import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Sun,
  Moon,
  Code2,
  BookOpen,
  Layers,
  Sparkles,
  FileText,
  Home,
  User,
  LogIn,
  LogOut,
  Zap,
  Trophy,
  Palette,
  Settings,
  ChevronDown,
  RotateCcw,
  Check
} from 'lucide-react';
import { AuthModal } from './AuthModal';
import { useVihangaTheme } from '../theme/ThemeContext';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  theme: string;
  setTheme: (theme: string) => void;
  language: 'python' | 'java';
  setLanguage: (lang: 'python' | 'java') => void;
  onRunCode?: () => void;
  isRunning?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  theme,
  setTheme,
  language,
  setLanguage,
  onRunCode,
  isRunning
}) => {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const {
    displayTheme,
    presets,
    selectTheme,
    resetToOriginal
  } = useVihangaTheme();

  const [user, setUser] = useState<{ name: string; email: string } | null>(() => {
    try {
      const saved = localStorage.getItem('vihanga_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowSettingsMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const isDark = theme === 'dark';

  const handleLogout = () => {
    localStorage.removeItem('vihanga_user');
    setUser(null);
    setShowSettingsMenu(false);
    window.dispatchEvent(new Event('vihanga-auth-changed'));
  };

  const quickPresets = presets.slice(0, 5);

  return (
    <>
      <header
        className={`vihanga-navbar sticky top-0 z-50 h-16 border-b px-4 sm:px-6 flex items-center justify-between transition-colors backdrop-blur-xl ${
          isDark ? 'bg-slate-950/85 border-slate-800/80 text-slate-100' : 'bg-white/90 border-slate-200 text-slate-900 shadow-sm'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-4 lg:gap-6">
          <div
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => setActiveTab('home')}
          >
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-all duration-200 ${
                isDark
                  ? 'bg-indigo-600/15 border-indigo-500/30 text-cyan-400 group-hover:border-indigo-400'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-600 group-hover:border-indigo-300'
              }`}
            >
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`font-extrabold tracking-wider text-base font-mono ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  VIHANGA
                </span>
                <span
                  className={`text-[10px] uppercase font-bold tracking-widest px-1.5 py-0.5 rounded-md border ${
                    isDark ? 'bg-indigo-500/15 text-cyan-400 border-indigo-500/30' : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}
                >
                  STUDIO
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium hidden sm:block">
                Write Code. Watch It Come Alive.
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav
            className={`hidden md:flex items-center gap-1 p-1 rounded-xl border ${
              isDark ? 'bg-slate-900/60 border-slate-800/60' : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              onClick={() => setActiveTab('home')}
              className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'home'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              Home
            </button>
            <button
              onClick={() => setActiveTab('studio')}
              className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'studio'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Code Studio
            </button>
            <button
              onClick={() => setActiveTab('dsa')}
              className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'dsa'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Explore DSA
            </button>
            <button
              onClick={() => setActiveTab('visualizations')}
              className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'visualizations'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Visualizations
            </button>
            <button
              onClick={() => setActiveTab('race')}
              className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'race'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Algorithm Race
            </button>
            <button
              onClick={() => setActiveTab('aitutor')}
              className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'aitutor'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              AI Tutor
            </button>
            <button
              onClick={() => setActiveTab('docs')}
              className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'docs'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                  ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Master Specs
            </button>
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {/* Extensible Language Selector (Python 3 active; Java / C++ / JS planned) */}
          {activeTab === 'studio' && (
            <div
              className={`flex items-center border rounded-lg p-0.5 text-xs ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-300'
              }`}
              title="Python 3 is the active execution engine. Java, C++, and JavaScript runtimes are on the Vihanga roadmap."
            >
              <button
                onClick={() => setLanguage('python')}
                className="px-2.5 py-1 rounded-md font-mono font-bold transition-all bg-indigo-600 text-white"
              >
                Python 3
              </button>
              <span
                className="px-2 py-1 rounded-md font-mono text-[10px] text-slate-400 cursor-not-allowed select-none"
                title="Java, C++, and JavaScript compilers are not yet enabled in this runtime."
              >
                Java / C++ / JS (Soon)
              </span>
            </div>
          )}

          {/* Primary Run Button in Header */}
          {activeTab === 'studio' && onRunCode && (
            <button
              onClick={onRunCode}
              disabled={isRunning}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm transition-all disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {isRunning ? 'RUNNING...' : 'RUN CODE'}
            </button>
          )}

          {/* Theme Switcher */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className={`p-2 rounded-lg border transition-all shadow-sm ${
              isDark
                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
            title="Toggle Light/Dark mode"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          {/* Direct Color Studio Quick Button */}
          <button
            onClick={() => setActiveTab('color-studio')}
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
              activeTab === 'color-studio'
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                : isDark
                ? 'bg-slate-900 border-slate-700 text-cyan-400 hover:bg-slate-800'
                : 'bg-white border-slate-300 text-indigo-700 hover:bg-slate-100'
            }`}
            title="Open Personalized Color Studio & AI Theme Generator"
          >
            <Palette className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Color Studio</span>
          </button>

          {/* User Profile & Settings Area (Color Studio resides prominently here for both signed-in users and guests) */}
          <div
            ref={menuRef}
            className={`relative pl-2.5 border-l ${isDark ? 'border-slate-800' : 'border-slate-300'}`}
          >
            <button
              onClick={() => setShowSettingsMenu((prev) => !prev)}
              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border transition-all text-xs font-semibold ${
                isDark
                  ? 'bg-slate-900/90 border-slate-700 text-slate-200 hover:border-slate-600'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
              aria-expanded={showSettingsMenu}
              aria-haspopup="menu"
            >
              {user ? (
                <span className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center font-bold text-[11px]">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              ) : (
                <Settings className="w-4 h-4 text-cyan-400" />
              )}
              <span className="hidden xl:inline max-w-[100px] truncate">
                {user ? user.name : 'Settings'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>

            {showSettingsMenu && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 rounded-2xl border shadow-2xl p-3 space-y-2.5 z-50 backdrop-blur-xl"
                style={{
                  backgroundColor: displayTheme.tokens.bgCard,
                  borderColor: displayTheme.tokens.border,
                  color: displayTheme.tokens.textPrimary
                }}
              >
                {/* Profile Summary */}
                <div className="px-2 pb-2 border-b flex items-center justify-between gap-2" style={{ borderColor: displayTheme.tokens.border }}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0"
                      style={{
                        backgroundColor: displayTheme.tokens.btnPrimary,
                        color: displayTheme.tokens.btnPrimaryText
                      }}
                    >
                      {user ? user.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{user ? user.name : 'Guest Workspace'}</p>
                      <p className="text-[10px] truncate" style={{ color: displayTheme.tokens.textSecondary }}>
                        {user ? user.email : 'Themes saved locally on this browser'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary Option: Color Studio */}
                <button
                  role="menuitem"
                  onClick={() => {
                    setShowSettingsMenu(false);
                    setActiveTab('color-studio');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-bold text-xs transition-all"
                  style={{
                    backgroundColor: displayTheme.tokens.btnPrimary,
                    color: displayTheme.tokens.btnPrimaryText
                  }}
                >
                  <span className="flex items-center gap-2">
                    <Palette className="w-4 h-4" />
                    Color Studio &amp; AI Themes
                  </span>
                  <Sparkles className="w-3.5 h-3.5" />
                </button>

                {/* Quick Theme Presets inside Profile Settings */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-1 block" style={{ color: displayTheme.tokens.textSecondary }}>
                    Quick Theme Switch
                  </span>
                  <div className="space-y-1">
                    {quickPresets.map((p) => {
                      const active = displayTheme.id === p.id;
                      return (
                        <button
                          key={p.id}
                          onClick={() => selectTheme(p.id)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-all border"
                          style={{
                            backgroundColor: active ? `${displayTheme.tokens.accent}18` : 'transparent',
                            borderColor: active ? displayTheme.tokens.accent : 'transparent',
                            color: displayTheme.tokens.textPrimary
                          }}
                        >
                          <span className="flex items-center gap-2">
                            <span
                              className="w-3.5 h-3.5 rounded-full border"
                              style={{ backgroundColor: p.tokens.btnPrimary, borderColor: displayTheme.tokens.border }}
                            />
                            <span>{p.name}</span>
                          </span>
                          {active && <Check className="w-3.5 h-3.5" style={{ color: displayTheme.tokens.accent }} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reset & Auth Footer */}
                <div className="pt-2 border-t flex items-center justify-between gap-2 text-xs" style={{ borderColor: displayTheme.tokens.border }}>
                  <button
                    onClick={() => {
                      resetToOriginal();
                      setShowSettingsMenu(false);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-mono text-[11px]"
                    style={{
                      borderColor: displayTheme.tokens.border,
                      color: displayTheme.tokens.textSecondary
                    }}
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>

                  {user ? (
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-[11px] text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setShowSettingsMenu(false);
                        setShowAuthModal(true);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold text-[11px]"
                      style={{
                        backgroundColor: displayTheme.tokens.btnSecondary,
                        color: displayTheme.tokens.btnSecondaryText
                      }}
                    >
                      <LogIn className="w-3.5 h-3.5" /> Sign In / Sync
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAuthSuccess={(u) => setUser(u)}
        theme={theme}
      />
    </>
  );
};
