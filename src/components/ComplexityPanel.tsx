import React, { useState } from 'react';
import { Activity, Clock, HardDrive, Info, HelpCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { ComplexityMetrics } from '../types/events';
import { METRIC_DEFINITIONS } from '../algorithms/catalog';

interface ComplexityPanelProps {
  metrics: ComplexityMetrics;
  theme?: string;
}

export const ComplexityPanel: React.FC<ComplexityPanelProps> = ({ metrics, theme = 'dark' }) => {
  const isDark = theme === 'dark';
  const [activeTooltip, setActiveTooltip] = useState<string | null>(null);

  const toggleTooltip = (key: string) => {
    setActiveTooltip(current => (current === key ? null : key));
  };

  return (
    <div
      className={`flex flex-col h-full rounded-2xl p-4 overflow-hidden border backdrop-blur-md transition-colors ${
        isDark
          ? 'bg-slate-950/85 border-slate-800/80 text-slate-200'
          : 'bg-white border-slate-300 text-slate-900 shadow-sm'
      }`}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between pb-3 mb-3 border-b flex-shrink-0 ${
          isDark ? 'border-slate-800' : 'border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-500 font-bold" />
          <span
            className={`text-xs font-bold font-mono uppercase tracking-wider ${
              isDark ? 'text-slate-200' : 'text-slate-800'
            }`}
          >
            COMPLEXITY & PROFILER
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {metrics.algorithmName && (
            <span
              className={`text-[10px] font-mono px-2 py-0.5 rounded border max-w-[180px] truncate ${
                isDark
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold'
              }`}
              title={metrics.algorithmName}
            >
              {metrics.algorithmName}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 text-xs font-mono scrollbar-thin">
        {/* Step limit truncation alert if applicable */}
        {metrics.traceTruncated && (
          <div
            className={`p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
              isDark
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-amber-50 border-amber-300 text-amber-800'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
            <div>
              <strong className="font-semibold">Step Limit Reached:</strong> Tracing was capped at 10,000 steps to protect browser responsiveness. The operation counts below reflect the executed portion.
            </div>
          </div>
        )}

        {/* Algorithm Implementation Variant */}
        {metrics.variant && (
          <div
            className={`p-2.5 rounded-xl border text-[11px] ${
              isDark
                ? 'bg-slate-900/60 border-slate-800 text-slate-300'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-slate-400 mb-1">
              <CheckCircle2 className="w-3 h-3 text-cyan-400" />
              <span>Implementation Profile</span>
            </div>
            <p className="font-sans leading-relaxed">{metrics.variant}</p>
          </div>
        )}

        {/* Measured Runtime Profiling */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span
              className={`text-[10px] uppercase font-bold tracking-wider ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              Measured Operations (Current Run)
            </span>
            <span className="text-[10px] text-slate-500">Click ? for definitions</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {/* Comparisons */}
            <div
              className={`rounded-xl p-2.5 border transition-all ${
                isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-slate-400 text-[10px] uppercase">Comparisons</span>
                <button
                  type="button"
                  onClick={() => toggleTooltip('comparisons')}
                  className="text-slate-500 hover:text-cyan-400"
                  aria-label="Explain comparisons metric"
                >
                  <HelpCircle className="w-3 h-3" />
                </button>
              </div>
              <p className="text-base font-bold text-amber-400">{metrics.comparisons.toLocaleString()}</p>
              {activeTooltip === 'comparisons' && (
                <p className="mt-1.5 text-[10px] font-sans text-slate-400 border-t border-slate-800 pt-1">
                  {METRIC_DEFINITIONS.comparisons}
                </p>
              )}
            </div>

            {/* Swaps */}
            <div
              className={`rounded-xl p-2.5 border transition-all ${
                isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-slate-400 text-[10px] uppercase">Swaps</span>
                <button
                  type="button"
                  onClick={() => toggleTooltip('swaps')}
                  className="text-slate-500 hover:text-cyan-400"
                  aria-label="Explain swaps metric"
                >
                  <HelpCircle className="w-3 h-3" />
                </button>
              </div>
              <p className="text-base font-bold text-rose-400">{metrics.swaps.toLocaleString()}</p>
              {activeTooltip === 'swaps' && (
                <p className="mt-1.5 text-[10px] font-sans text-slate-400 border-t border-slate-800 pt-1">
                  {METRIC_DEFINITIONS.swaps}
                </p>
              )}
            </div>

            {/* Writes */}
            <div
              className={`rounded-xl p-2.5 border transition-all ${
                isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-slate-400 text-[10px] uppercase">Array Writes</span>
                <button
                  type="button"
                  onClick={() => toggleTooltip('writes')}
                  className="text-slate-500 hover:text-cyan-400"
                  aria-label="Explain writes metric"
                >
                  <HelpCircle className="w-3 h-3" />
                </button>
              </div>
              <p className="text-base font-bold text-pink-400">
                {(metrics.writes ?? metrics.swaps * 2).toLocaleString()}
              </p>
              {activeTooltip === 'writes' && (
                <p className="mt-1.5 text-[10px] font-sans text-slate-400 border-t border-slate-800 pt-1">
                  {METRIC_DEFINITIONS.writes}
                </p>
              )}
            </div>

            {/* Accesses */}
            <div
              className={`rounded-xl p-2.5 border transition-all ${
                isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-slate-400 text-[10px] uppercase">Accesses</span>
                <button
                  type="button"
                  onClick={() => toggleTooltip('accesses')}
                  className="text-slate-500 hover:text-cyan-400"
                  aria-label="Explain accesses metric"
                >
                  <HelpCircle className="w-3 h-3" />
                </button>
              </div>
              <p className="text-base font-bold text-cyan-400">{metrics.arrayAccesses.toLocaleString()}</p>
              {activeTooltip === 'accesses' && (
                <p className="mt-1.5 text-[10px] font-sans text-slate-400 border-t border-slate-800 pt-1">
                  Read and index accesses into list elements during iteration or evaluation.
                </p>
              )}
            </div>

            {/* Function Calls / Depth */}
            <div
              className={`rounded-xl p-2.5 border transition-all ${
                isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-slate-400 text-[10px] uppercase">Func Calls</span>
                <button
                  type="button"
                  onClick={() => toggleTooltip('functionCalls')}
                  className="text-slate-500 hover:text-cyan-400"
                  aria-label="Explain function calls metric"
                >
                  <HelpCircle className="w-3 h-3" />
                </button>
              </div>
              <p className="text-base font-bold text-purple-400">
                {metrics.functionCalls.toLocaleString()}
                {metrics.recursionDepth > 0 && (
                  <span className="text-[10px] text-slate-400 font-normal ml-1">
                    (depth {metrics.recursionDepth})
                  </span>
                )}
              </p>
              {activeTooltip === 'functionCalls' && (
                <p className="mt-1.5 text-[10px] font-sans text-slate-400 border-t border-slate-800 pt-1">
                  {METRIC_DEFINITIONS.functionCalls}
                </p>
              )}
            </div>

            {/* Total Traced Steps */}
            <div
              className={`rounded-xl p-2.5 border transition-all ${
                isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-slate-400 text-[10px] uppercase">Traced Steps</span>
                <button
                  type="button"
                  onClick={() => toggleTooltip('steps')}
                  className="text-slate-500 hover:text-cyan-400"
                  aria-label="Explain steps metric"
                >
                  <HelpCircle className="w-3 h-3" />
                </button>
              </div>
              <p className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {metrics.totalOperations.toLocaleString()}
              </p>
              {activeTooltip === 'steps' && (
                <p className="mt-1.5 text-[10px] font-sans text-slate-400 border-t border-slate-800 pt-1">
                  {METRIC_DEFINITIONS.steps}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Theoretical Asymptotic Complexity */}
        <div className={`pt-2 border-t ${isDark ? 'border-slate-800/80' : 'border-slate-200'}`}>
          <div
            className={`text-[10px] uppercase font-bold mb-2 flex items-center justify-between ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            <span>Theoretical Asymptotic Complexity</span>
            <Clock className="w-3 h-3 text-cyan-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* Time Complexity Card */}
            <div
              className={`rounded-xl p-3 border ${
                isDark ? 'bg-slate-900/90 border-cyan-500/20' : 'bg-indigo-50/70 border-indigo-200'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] text-cyan-400 font-bold mb-1.5">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>TIME COMPLEXITY</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">Bounds</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">Average:</span>
                  <strong className="text-cyan-400 text-xs font-bold">
                    {metrics.theoreticalTime.average}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">Best Case:</span>
                  <span className="text-emerald-400 text-xs font-semibold">
                    {metrics.theoreticalTime.best}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">Worst Case:</span>
                  <span className="text-rose-400 text-xs font-semibold">
                    {metrics.theoreticalTime.worst}
                  </span>
                </div>
              </div>
            </div>

            {/* Space Complexity Card */}
            <div
              className={`rounded-xl p-3 border ${
                isDark ? 'bg-slate-900/90 border-purple-500/20' : 'bg-purple-50/70 border-purple-200'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] text-purple-400 font-bold mb-1.5">
                <div className="flex items-center gap-1">
                  <HardDrive className="w-3 h-3" />
                  <span>SPACE COMPLEXITY</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">Auxiliary</span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">Aux Space:</span>
                  <strong className="text-purple-400 text-xs font-bold">
                    {metrics.spaceBounds?.auxiliary ?? metrics.theoreticalSpace}
                  </strong>
                </div>
                {metrics.spaceBounds?.auxiliaryWorst && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[11px]">Worst Aux:</span>
                    <span className="text-purple-300 text-xs font-semibold">
                      {metrics.spaceBounds.auxiliaryWorst}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">In-Place:</span>
                  <span className="text-xs text-slate-300">
                    {metrics.inPlace === true ? 'Yes' : metrics.inPlace === false ? 'No' : 'N/A'}
                  </span>
                </div>
                {metrics.stable !== undefined && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[11px]">Stability:</span>
                    <span className="text-xs text-slate-300">
                      {metrics.stable ? 'Stable' : 'Not Stable'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Assumptions & Notes */}
        {metrics.assumptions && metrics.assumptions.length > 0 && (
          <div
            className={`p-2.5 rounded-xl border text-[10px] ${
              isDark ? 'bg-slate-900/40 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}
          >
            <div className="flex items-center gap-1 font-semibold text-slate-300 mb-1">
              <Info className="w-3 h-3 text-cyan-400" />
              <span>Theoretical Assumptions</span>
            </div>
            <ul className="list-disc list-inside space-y-0.5">
              {metrics.assumptions.map((assump, i) => (
                <li key={i}>{assump}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Clarifying Footer */}
        <div
          className={`p-2.5 rounded-lg border text-[10px] flex items-start gap-1.5 font-sans ${
            isDark ? 'bg-slate-900/30 border-slate-800/80 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}
        >
          <Info className="w-3.5 h-3.5 text-cyan-500 mt-0.5 flex-shrink-0" />
          <span>
            Theoretical bounds reflect asymptotic behavior on arbitrary inputs ($N \to \infty$). Measured numbers show exact operations executed for this specific run.
          </span>
        </div>
      </div>
    </div>
  );
};
