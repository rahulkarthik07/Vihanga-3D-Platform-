import React, { useState } from 'react';
import { Terminal, Trash2, Copy, Check, CheckCircle2 } from 'lucide-react';
import { useVihangaTheme } from '../theme/ThemeContext';

interface OutputPanelProps {
  stdout: string;
  onClear?: () => void;
  theme?: string;
  executionStatus?: 'idle' | 'running' | 'completed' | 'failed';
}

export const OutputPanel: React.FC<OutputPanelProps> = ({ 
  stdout, 
  onClear, 
  theme = 'dark',
  executionStatus = 'completed'
}) => {
  const [copied, setCopied] = useState(false);
  const isDark = theme === 'dark';
  const { displayTheme } = useVihangaTheme();
  const tokens = displayTheme.tokens;

  const handleCopy = () => {
    if (stdout) {
      navigator.clipboard.writeText(stdout);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className={`flex flex-col h-full rounded-2xl overflow-hidden border backdrop-blur-md transition-colors ${
      isDark ? 'bg-[#0B0F19] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
    }`}>
      {/* Distinct Clean OUTPUT Header */}
      <div className={`flex items-center justify-between px-4 py-2.5 border-b select-none ${
        isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
      }`}>
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-emerald-500 font-bold" />
          <span className={`text-xs font-bold font-mono uppercase tracking-wider ${
            isDark ? 'text-slate-200' : 'text-slate-900'
          }`}>
            OUTPUT
          </span>
        </div>

        <div className="flex items-center gap-2">
          {stdout && (
            <button
              onClick={handleCopy}
              className={`px-2 py-1 rounded-lg text-xs font-mono flex items-center gap-1 transition-all ${
                isDark 
                  ? 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700' 
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
              }`}
              title="Copy Output"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="text-[10px] hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}

          {onClear && (
            <button
              onClick={onClear}
              className={`p-1.5 rounded-lg text-xs transition-all ${
                isDark 
                  ? 'bg-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-700' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
              }`}
              title="Clear terminal"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Stdout Console Content */}
      <div
        className={`flex-1 overflow-y-auto p-4 font-mono text-xs whitespace-pre-wrap leading-relaxed select-text ${
          isDark ? 'bg-[#0B0F19] text-emerald-400' : 'bg-white text-slate-900 font-semibold'
        }`}
        style={{
          backgroundColor: tokens.consoleBg,
          color: tokens.consoleText
        }}
      >
        {stdout ? (
          <div>
            <div>{stdout}</div>
            <div className={`mt-3 pt-2 border-t flex items-center gap-1 text-[11px] font-sans ${
              isDark ? 'border-slate-800/80 text-emerald-500/80' : 'border-slate-100 text-emerald-600'
            }`}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>✓ Execution completed</span>
            </div>
          </div>
        ) : (
          <span className={`italic ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Click 'Run Code' to execute your program and view stdout...
          </span>
        )}
      </div>
    </div>
  );
};
