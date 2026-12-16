import React from 'react';
import { AlertOctagon, HelpCircle, CheckCircle2, MapPin } from 'lucide-react';
import { ProgramError } from '../types/events';

interface ErrorCardProps {
  error: ProgramError;
  onDismiss?: () => void;
}

export const ErrorCard: React.FC<ErrorCardProps> = ({ error, onDismiss }) => {
  return (
    <div className="bg-rose-950/40 border-2 border-rose-500/80 rounded-2xl p-4 text-xs shadow-2xl backdrop-blur-md animate-in fade-in slide-in-from-top-2">
      <div className="flex items-center justify-between pb-2 mb-3 border-b border-rose-500/30">
        <div className="flex items-center gap-2 text-rose-400 font-bold font-mono">
          <AlertOctagon className="w-4 h-4 animate-pulse" />
          <span>RUNTIME DIAGNOSTIC ENGINE: {error.type.toUpperCase()}</span>
        </div>
        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono font-bold text-[11px] border border-rose-500/40">
          Line {error.line}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono">
        {/* WHERE & WHAT */}
        <div className="space-y-2">
          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-rose-900/60">
            <div className="text-[10px] text-rose-400 font-bold uppercase flex items-center gap-1 mb-1">
              <MapPin className="w-3 h-3" />
              WHERE IT OCCURRED
            </div>
            <p className="text-slate-200">Execution halted on line {error.line}</p>
          </div>

          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-rose-900/60">
            <div className="text-[10px] text-amber-400 font-bold uppercase flex items-center gap-1 mb-1">
              <AlertOctagon className="w-3 h-3" />
              WHAT HAPPENED
            </div>
            <p className="text-rose-300 font-bold">{error.what}</p>
          </div>
        </div>

        {/* WHY & HOW TO FIX */}
        <div className="space-y-2">
          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-rose-900/60">
            <div className="text-[10px] text-cyan-400 font-bold uppercase flex items-center gap-1 mb-1">
              <HelpCircle className="w-3 h-3" />
              WHY IT OCCURRED
            </div>
            <p className="text-slate-300 leading-relaxed">{error.why}</p>
          </div>

          <div className="bg-slate-950/80 p-2.5 rounded-xl border border-emerald-900/60 bg-emerald-950/20">
            <div className="text-[10px] text-emerald-400 font-bold uppercase flex items-center gap-1 mb-1">
              <CheckCircle2 className="w-3 h-3" />
              HOW TO FIX
            </div>
            <p className="text-emerald-300 leading-relaxed font-semibold">{error.howToFix}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
