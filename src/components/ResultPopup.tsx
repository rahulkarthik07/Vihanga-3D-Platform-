import React, { useState } from 'react';
import { 
  Terminal, 
  Check, 
  Copy, 
  X, 
  AlertTriangle, 
  Clock, 
  Maximize2, 
  Minimize2, 
  Sparkles,
  Info,
  Layers,
  CheckCircle2
} from 'lucide-react';
import { ExecutionSession } from '../types/events';

interface ResultPopupProps {
  session: ExecutionSession | null;
  isOpen: boolean;
  onClose: () => void;
  isExecuting?: boolean;
  onOpenVisualization?: () => void;
  theme?: string;
}

export const ResultPopup: React.FC<ResultPopupProps> = ({
  session,
  isOpen,
  onClose,
  isExecuting = false,
  onOpenVisualization,
  theme = 'dark'
}) => {
  const [copied, setCopied] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  if (!isOpen && !isExecuting) return null;

  const isDark = theme === 'dark';
  const hasError = !!session?.error || (session?.exitCode !== undefined && session.exitCode !== 0);
  const stdout = session?.stdout || '';
  const executionTime = session?.executionTimeMs ?? 0;
  const exitCode = session?.exitCode ?? (hasError ? 1 : 0);
  const hasVis = session?.hasMeaningfulVisualization;

  const handleCopy = () => {
    if (stdout) {
      navigator.clipboard.writeText(stdout);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div 
      className={`fixed z-50 transition-all duration-300 ease-out shadow-2xl rounded-2xl border ${
        isMaximized 
          ? 'inset-4 max-w-none max-h-none' 
          : 'bottom-6 right-6 w-[92vw] sm:w-[520px] max-h-[75vh]'
      } ${
        isDark 
          ? 'bg-[#0B0F19] border-slate-700/80 text-slate-100 shadow-black/60' 
          : 'bg-white border-slate-300 text-slate-900 shadow-slate-400/40'
      } flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6`}
    >
      {/* Header */}
      <div className={`flex items-center justify-between px-5 py-3 border-b select-none ${
        isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          </div>
          
          <div className="flex items-center gap-2 ml-1">
            <Terminal className={`w-4 h-4 ${hasError ? 'text-rose-500' : 'text-emerald-500'}`} />
            <span className="font-mono font-bold text-xs uppercase tracking-wider">
              {isExecuting ? 'RUNNING' : 'OUTPUT'}
            </span>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-1.5">
          {stdout && (
            <button
              onClick={handleCopy}
              className={`p-1.5 rounded-lg text-xs font-mono flex items-center gap-1 transition-all ${
                isDark 
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white' 
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
              title="Copy Output"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="text-[10px] hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          )}

          <button
            onClick={() => setIsMaximized(!isMaximized)}
            className={`p-1.5 rounded-lg text-xs transition-all ${
              isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-white' : 'hover:bg-slate-200 text-slate-600'
            }`}
            title={isMaximized ? 'Restore' : 'Maximize'}
          >
            {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg text-xs transition-all ${
              isDark ? 'hover:bg-rose-500/20 text-slate-400 hover:text-rose-400' : 'hover:bg-rose-100 text-slate-600 hover:text-rose-600'
            }`}
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Execution Status Banner */}
      <div className={`px-5 py-2 text-xs font-mono flex items-center justify-between border-b ${
        isExecuting 
          ? (isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-900')
          : hasError
          ? (isDark ? 'bg-rose-500/10 border-rose-500/20 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-900')
          : (isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-900')
      }`}>
        <div className="flex items-center gap-2">
          {isExecuting ? (
            <>
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
              <span className="font-bold">● Running your program...</span>
            </>
          ) : hasError ? (
            <>
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
              <span className="font-bold">✕ Execution failed (exit code {exitCode})</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span className="font-bold">✓ Execution completed</span>
            </>
          )}
        </div>

        {!isExecuting && (
          <div className="flex items-center gap-3 text-[11px] text-slate-400 font-mono">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {executionTime}ms
            </span>
          </div>
        )}
      </div>

      {/* Output Body */}
      <div className="flex-1 p-4 overflow-y-auto min-h-[120px] max-h-[48vh] font-mono text-sm leading-relaxed">
        {isExecuting ? (
          <div className="h-full flex flex-col items-center justify-center py-6 text-center gap-2 text-slate-400">
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-mono">Executing in isolated Python runtime...</p>
          </div>
        ) : hasError && session?.error ? (
          <div className="space-y-3">
            <div className={`p-3 rounded-xl border ${
              isDark ? 'bg-rose-950/40 border-rose-800 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}>
              <div className="flex items-center gap-2 font-bold text-rose-500 mb-1">
                <span>{session.error.type}</span>
                <span className="text-xs px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40">
                  Line {session.error.line}
                </span>
              </div>
              <p className="text-xs font-semibold">{session.error.what}</p>
              <p className="text-xs mt-1 opacity-85">{session.error.why}</p>
              <div className="mt-2 pt-2 border-t border-rose-800/40 text-[11px] font-sans flex items-start gap-1">
                <Info className="w-3.5 h-3.5 text-rose-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong>How to fix:</strong> {session.error.howToFix}
                </div>
              </div>
            </div>

            {stdout && (
              <pre className={`p-3 rounded-lg font-mono text-xs overflow-x-auto whitespace-pre-wrap ${
                isDark ? 'bg-slate-900 text-slate-300 border border-slate-800' : 'bg-slate-100 text-slate-800 border border-slate-200'
              }`}>
                {stdout}
              </pre>
            )}
          </div>
        ) : stdout ? (
          <pre className={`p-3.5 rounded-lg font-mono text-xs sm:text-sm overflow-x-auto whitespace-pre-wrap select-text leading-6 font-medium ${
            isDark ? 'bg-slate-950 text-emerald-400 border border-slate-800' : 'bg-slate-50 text-slate-900 border border-slate-200 font-semibold'
          }`}>
            {stdout}
          </pre>
        ) : (
          <div className="py-5 text-center text-xs text-slate-400 italic font-mono">
            Program completed with empty output.
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className={`px-5 py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-2 text-xs ${
        isDark ? 'bg-slate-900/90 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
      }`}>
        <div className="flex items-center gap-1.5 text-[11px]">
          {hasVis ? (
            <span className="flex items-center gap-1 text-cyan-400 font-bold font-mono">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              {session?.detectedStructure?.toUpperCase()} model detected
            </span>
          ) : (
            <span className="flex items-center gap-1 text-slate-400">
              <Info className="w-3.5 h-3.5" />
              Standard output. No 3D visualization needed.
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasVis && onOpenVisualization && (
            <button
              onClick={() => {
                onOpenVisualization();
                onClose();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] shadow-sm transition-all"
            >
              <Layers className="w-3.5 h-3.5" />
              Open Visualizer
            </button>
          )}

          <button
            onClick={onClose}
            className={`px-3 py-1.5 rounded-lg font-semibold text-[11px] transition-all ${
              isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
            }`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
