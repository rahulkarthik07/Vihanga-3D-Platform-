import React, { useState } from 'react';
import { Shield, Lock, Trash2, CheckCircle2, ArrowLeft, Database, EyeOff, Server } from 'lucide-react';

interface PrivacyPolicyPageProps {
  onBack?: () => void;
  theme?: string;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onBack, theme = 'dark' }) => {
  const isDark = theme === 'dark';
  const [cleared, setCleared] = useState(false);

  const handleClearData = () => {
    try {
      localStorage.removeItem('vihanga_theme');
      localStorage.removeItem('vihanga_user');
      localStorage.removeItem('vihanga_code_backup');
      setCleared(true);
      setTimeout(() => setCleared(false), 3500);
    } catch (e) {
      console.error('Failed to clear local data:', e);
    }
  };

  return (
    <div className="flex flex-col gap-10 py-10 px-4 sm:px-8 max-w-4xl mx-auto z-10 relative font-sans">
      {/* Navigation & Header */}
      <div>
        {onBack && (
          <button
            onClick={onBack}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold mb-6 transition-all border ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100 shadow-sm'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Application
          </button>
        )}

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-mono font-bold border mb-3 bg-indigo-500/10 text-indigo-500 border-indigo-500/30">
          <Shield className="w-3.5 h-3.5 text-indigo-500" />
          LEGAL & DATA PROTECTION
        </div>

        <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${
          isDark ? 'text-white' : 'text-slate-900'
        }`}>
          Privacy Policy
        </h1>
        <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Effective Date: October 2026. This policy describes exactly what data Vihanga collects, how it is handled, and how you retain control.
        </p>
      </div>

      {/* Main Content Sections */}
      <div className={`space-y-8 rounded-2xl p-6 sm:p-8 border shadow-sm ${
        isDark ? 'bg-slate-900/60 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-800 shadow-slate-200/50'
      }`}>
        {/* Section 1 */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              1. Information We Actually Collect
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            Vihanga is designed with minimal data footprint principles. We collect and store only what is strictly necessary to provide the code editor, runtime feedback, and visualizer:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
            <li>
              <strong>Client-Side Preferences:</strong> Your active visual theme (Light or Dark mode), selected programming language, and editor configuration are stored locally on your device in your browser's <code>localStorage</code>.
            </li>
            <li>
              <strong>User-Submitted Source Code:</strong> Code entered into the editor and values passed into standard input (stdin) are processed exclusively for executing your program and generating trace visual events.
            </li>
            <li>
              <strong>Session Authentication Data:</strong> If you use local sign-in functionality, your display name and email are stored directly in your browser's local storage. We do not maintain advertising user profiles or sell identities.
            </li>
          </ul>
        </section>

        {/* Section 2 */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-cyan-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              2. How Code Execution Data Is Handled
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            When you click <strong>Run Code</strong>, your code is executed either:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm leading-relaxed">
            <li>
              <strong>In-Browser (Pyodide WebAssembly):</strong> Execution runs directly inside your browser sandbox on your device. No code leaves your computer.
            </li>
            <li>
              <strong>Local Execution Endpoint:</strong> When running with the local developer server, code is sent to the local endpoint (<code>/api/execute</code>) where it runs in an isolated Python subprocess, returns stdout, stderr, and variable state in volatile memory, and is immediately discarded.
            </li>
          </ul>
          <p className="text-sm leading-relaxed">
            Your source code is <strong>never</strong> permanently written to central databases, never fed into third-party artificial intelligence training models, and never shared with advertisers.
          </p>
        </section>

        {/* Section 3 */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-emerald-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              3. Cookies and Tracking
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            Vihanga does <strong>not</strong> employ third-party advertising cookies, cross-site trackers, behavioral tracking pixels, or marketing analytics scripts. We do not monetize your browsing activity.
          </p>
        </section>

        {/* Section 4 */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              4. Data Retention and Storage
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            All user settings persist solely in your browser storage until you choose to clear your browser cache or utilize the deletion button below. Server-side execution results are completely ephemeral and exist only during the active HTTP request.
          </p>
        </section>

        {/* Section 5: Deletion Request */}
        <section className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-rose-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              5. How to Request Data Deletion
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            Because your data is stored locally in your browser, you have complete and immediate autonomy over its deletion. You can clear your browser storage manually, or click the button below to purge all locally stored Vihanga data immediately:
          </p>

          <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${
            isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Purge All Stored Client Preferences
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Clears theme selection, saved user profile, and cached code states from localStorage.
              </p>
            </div>

            <button
              onClick={handleClearData}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-sm transition-all whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {cleared ? 'Data Purged Successfully' : 'Clear All Stored Data'}
            </button>
          </div>

          {cleared && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>All local Vihanga data and preferences have been purged from your browser storage.</span>
            </div>
          )}
        </section>

        {/* Section 6 */}
        <section className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
          <p>
            For privacy inquiries or technical questions regarding code execution sandboxing, please consult our documentation or open an issue on the project repository.
          </p>
        </section>
      </div>
    </div>
  );
};
