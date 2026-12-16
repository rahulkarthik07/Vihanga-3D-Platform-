import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { BackgroundGrid } from './components/BackgroundGrid';
import { HomePage } from './pages/HomePage';
import { CodeStudioPage } from './pages/CodeStudioPage';
import { ExploreDSAPage } from './pages/ExploreDSAPage';
import { VisualizationsPage } from './pages/VisualizationsPage';
import { AlgorithmRacePage } from './pages/AlgorithmRacePage';
import { ColorStudioPage } from './pages/ColorStudioPage';
import { DocsPage } from './pages/DocsPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { useVihangaTheme } from './theme/ThemeContext';
import { Zap, Eye, Check, X, Palette } from 'lucide-react';

const VALID_TABS = ['home', 'studio', 'dsa', 'visualizations', 'race', 'aitutor', 'color-studio', 'docs', 'privacy', 'terms'];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>(() => {
    const hash = window.location.hash.replace('#', '');
    return VALID_TABS.includes(hash) ? hash : 'home';
  });

  const {
    mode: theme,
    displayTheme,
    isPreviewing,
    toggleMode,
    applyPreview,
    cancelPreview
  } = useVihangaTheme();

  const [language, setLanguage] = useState<'python' | 'java'>('python');
  const [currentPreset, setCurrentPreset] = useState('graph_bfs');

  const isDark = theme === 'dark';

  // Support URL hash routing for custom domain readiness
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '');
      if (VALID_TABS.includes(hash)) {
        setActiveTab(hash);
      }
    };
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    window.location.hash = tab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartCoding = (preset?: string) => {
    setCurrentPreset(preset || 'graph_bfs');
    handleTabChange('studio');
  };

  const handleExploreDSA = () => {
    handleTabChange('dsa');
  };

  return (
    <div
      className={`vihanga-app-shell min-h-screen flex flex-col font-sans transition-colors duration-150 selection:bg-cyan-500 selection:text-slate-950 ${
        isDark ? 'bg-[#080c14] text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Clean Dotted Grid Background without cursor trails */}
      <BackgroundGrid theme={theme} />

      {/* Main Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        theme={theme}
        setTheme={() => toggleMode()}
        language={language}
        setLanguage={setLanguage}
      />

      {/* Global Live Theme Preview Banner when previewing outside Color Studio */}
      {isPreviewing && activeTab !== 'color-studio' && (
        <div
          className="z-40 px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
          style={{
            backgroundColor: displayTheme.tokens.bgCard,
            borderColor: displayTheme.tokens.accent,
            color: displayTheme.tokens.textPrimary
          }}
        >
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4" style={{ color: displayTheme.tokens.accent }} />
            <span>
              Live Previewing Theme: <strong>{displayTheme.name}</strong> (Unapplied changes)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleTabChange('color-studio')}
              className="flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-bold"
              style={{
                backgroundColor: displayTheme.tokens.bgSecondary,
                borderColor: displayTheme.tokens.border,
                color: displayTheme.tokens.link
              }}
            >
              <Palette className="w-3 h-3" /> Color Studio
            </button>
            <button
              onClick={applyPreview}
              className="flex items-center gap-1 px-3 py-1 rounded text-[11px] font-bold"
              style={{
                backgroundColor: displayTheme.tokens.btnPrimary,
                color: displayTheme.tokens.btnPrimaryText
              }}
            >
              <Check className="w-3 h-3" /> Apply
            </button>
            <button
              onClick={cancelPreview}
              className="flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-bold"
              style={{
                backgroundColor: displayTheme.tokens.btnSecondary,
                borderColor: displayTheme.tokens.border,
                color: displayTheme.tokens.btnSecondaryText
              }}
            >
              <X className="w-3 h-3" /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Main View Router */}
      <main className="flex-1 z-10">
        {activeTab === 'home' && (
          <HomePage
            onStartCoding={handleStartCoding}
            onExploreDSA={handleExploreDSA}
            theme={theme}
          />
        )}

        {activeTab === 'studio' && (
          <CodeStudioPage
            initialPreset={currentPreset}
            language={language}
            theme={theme}
          />
        )}

        {activeTab === 'dsa' && (
          <ExploreDSAPage
            onLaunchTopic={handleStartCoding}
            theme={theme}
          />
        )}

        {activeTab === 'visualizations' && (
          <VisualizationsPage
            onOpenStudio={handleStartCoding}
            theme={theme}
          />
        )}

        {activeTab === 'race' && (
          <AlgorithmRacePage theme={theme} />
        )}

        {activeTab === 'aitutor' && (
          <div className="py-6 px-4 max-w-7xl mx-auto h-[calc(100vh-6rem)]">
            <CodeStudioPage
              initialPreset="graph_bfs"
              language={language}
              theme={theme}
              initialShowAITutor={true}
            />
          </div>
        )}

        {activeTab === 'color-studio' && (
          <ColorStudioPage onNavigateTab={handleTabChange} />
        )}

        {activeTab === 'docs' && (
          <DocsPage theme={theme} />
        )}

        {activeTab === 'privacy' && (
          <PrivacyPolicyPage
            onBack={() => handleTabChange('home')}
            theme={theme}
          />
        )}

        {activeTab === 'terms' && (
          <TermsPage
            onBack={() => handleTabChange('home')}
            theme={theme}
          />
        )}
      </main>

      {/* Footer */}
      <footer
        className={`vihanga-footer border-t py-6 px-6 sm:px-8 text-xs z-10 flex flex-col md:flex-row items-center justify-between gap-4 transition-colors backdrop-blur-xl ${
          isDark ? 'border-slate-800/80 bg-slate-950/90 text-slate-400' : 'border-slate-200 bg-white/95 text-slate-600 shadow-sm'
        }`}
      >
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 font-mono font-bold">
            <Zap className="w-3.5 h-3.5 text-indigo-500" />
            <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>VIHANGA LAB</span>
          </div>
          <span className="text-slate-500">: Universal Code Execution &amp; Visual Learning Platform</span>
        </div>

        {/* Footer Navigation Links */}
        <div className="flex flex-wrap items-center gap-5 text-xs font-medium">
          <button
            onClick={() => handleTabChange('studio')}
            className={`hover:underline transition-colors ${isDark ? 'hover:text-white' : 'hover:text-slate-900'}`}
          >
            Code Studio
          </button>
          <button
            onClick={() => handleTabChange('dsa')}
            className={`hover:underline transition-colors ${isDark ? 'hover:text-white' : 'hover:text-slate-900'}`}
          >
            Explore DSA
          </button>
          <button
            onClick={() => handleTabChange('color-studio')}
            className={`hover:underline transition-colors ${
              activeTab === 'color-studio' ? 'font-bold text-cyan-400' : (isDark ? 'hover:text-white' : 'hover:text-slate-900')
            }`}
          >
            Color Studio
          </button>
          <button
            onClick={() => handleTabChange('docs')}
            className={`hover:underline transition-colors ${isDark ? 'hover:text-white' : 'hover:text-slate-900'}`}
          >
            Documentation
          </button>
          <button
            onClick={() => handleTabChange('privacy')}
            className={`hover:underline transition-colors ${
              activeTab === 'privacy' ? 'font-bold text-indigo-500' : (isDark ? 'hover:text-white' : 'hover:text-slate-900')
            }`}
          >
            Privacy Policy
          </button>
          <button
            onClick={() => handleTabChange('terms')}
            className={`hover:underline transition-colors ${
              activeTab === 'terms' ? 'font-bold text-indigo-500' : (isDark ? 'hover:text-white' : 'hover:text-slate-900')
            }`}
          >
            Terms &amp; Conditions
          </button>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
          <span>Write Code. Watch It Come Alive.</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
