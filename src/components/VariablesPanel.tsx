import React, { useState, useMemo } from 'react';
import { ExecutionStep } from '../types/events';
import {
  Database,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  Crosshair,
  History,
  Layers,
  Cpu,
  CheckCircle2
} from 'lucide-react';

interface VariablesPanelProps {
  variables: { [key: string]: any };
  previousVariables?: { [key: string]: any };
  allSteps?: ExecutionStep[];
  currentStepIndex?: number;
  activeLine?: number;
  heap: { [key: string]: any };
  structureType?: string;
  theme?: string;
  selectedVariableName?: string | null;
  onSelectVariable?: (varName: string | null) => void;
}

function inferPythonType(val: any): string {
  if (val === null || val === undefined) return 'NoneType';
  if (Array.isArray(val)) {
    if (val.length > 0 && Array.isArray(val[0])) return `list[list] (${val.length}×${val[0].length})`;
    return `list (len=${val.length})`;
  }
  if (typeof val === 'boolean') return 'bool';
  if (typeof val === 'number') return Number.isInteger(val) ? 'int' : 'float';
  if (typeof val === 'string') return `str (len=${val.length})`;
  if (typeof val === 'object') {
    if (val._type === 'LinkedListNode') return 'LinkedListNode';
    if (val._type === 'TreeNode') return 'TreeNode';
    return `dict (keys=${Object.keys(val).length})`;
  }
  return typeof val;
}

function formatCompactValue(val: any): string {
  if (val === null || val === undefined) return 'None';
  if (typeof val === 'object') {
    if (val._type === 'LinkedListNode') {
      return `Node(val=${val.value}, addr=${val.address}, next=${val.next || 'None'})`;
    }
    if (val._type === 'TreeNode') {
      return `TreeNode(val=${val.value}, addr=${val.address})`;
    }
    return JSON.stringify(val);
  }
  if (typeof val === 'string') return `"${val}"`;
  return String(val);
}

export const VariablesPanel: React.FC<VariablesPanelProps> = ({
  variables,
  previousVariables,
  allSteps = [],
  currentStepIndex = 0,
  activeLine = 1,
  heap,
  structureType,
  theme = 'dark',
  selectedVariableName,
  onSelectVariable
}) => {
  const isDark = theme === 'dark';
  const [expandedVars, setExpandedVars] = useState<Record<string, boolean>>({});
  const [historyVar, setHistoryVar] = useState<string | null>(null);

  const varEntries = Object.entries(variables || {});
  const prevVars = previousVariables || {};
  const heapEntries = Object.entries(heap || {});

  const toggleExpand = (k: string) => {
    setExpandedVars(prev => ({ ...prev, [k]: !prev[k] }));
  };

  // Compute variable change history across recorded execution steps up to currentStepIndex
  const variableHistory = useMemo(() => {
    if (!historyVar || allSteps.length === 0) return [];
    const timeline: { step: number; line: number; value: string }[] = [];
    let lastSerialized = '__UNSET__';
    const limit = Math.min(allSteps.length - 1, currentStepIndex);

    for (let i = 0; i <= limit; i++) {
      const st = allSteps[i];
      if (st?.variables && historyVar in st.variables) {
        const ser = formatCompactValue(st.variables[historyVar]);
        if (ser !== lastSerialized) {
          timeline.push({
            step: i + 1,
            line: st.line,
            value: ser
          });
          lastSerialized = ser;
        }
      }
    }
    return timeline;
  }, [historyVar, allSteps, currentStepIndex]);

  return (
    <div className={`flex flex-col h-full rounded-xl p-3.5 overflow-hidden border font-mono ${
      isDark ? 'bg-slate-950/90 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
    }`}>
      {/* Header */}
      <div className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b ${
        isDark ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-cyan-500" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Advanced Variables Inspector
          </span>
          <span className={`text-[10px] px-2 py-0.5 rounded border ${
            isDark ? 'bg-slate-900 border-slate-800 text-cyan-400' : 'bg-slate-100 border-slate-200 text-cyan-700'
          }`}>
            Line {activeLine}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-2 h-2 rounded-sm bg-emerald-400 inline-block" /> Changed in step
          </span>
          <span className={`px-2 py-0.5 rounded border ${
            isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-700'
          }`}>
            STRUCTURE: {structureType?.toUpperCase() || 'GENERAL'}
          </span>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-3 pr-1 text-xs">
        {/* Variables Table / Expandable Cards */}
        <div className={`${historyVar ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-2`}>
          {varEntries.length === 0 ? (
            <div className={`rounded-lg border p-6 text-center text-xs ${
              isDark ? 'bg-slate-900/40 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}>
              No active variables in scope at this execution step.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {varEntries.map(([k, v]) => {
                const pyType = inferPythonType(v);
                const currStr = formatCompactValue(v);
                const hadPrev = k in prevVars;
                const prevStr = hadPrev ? formatCompactValue(prevVars[k]) : null;
                const isNew = previousVariables !== undefined && !hadPrev;
                const isModified = hadPrev && prevStr !== currStr;
                const isExpandable = Array.isArray(v) || (v && typeof v === 'object');
                const isExpanded = !!expandedVars[k];
                const isSelected = selectedVariableName === k;

                return (
                  <div
                    key={k}
                    className={`rounded-lg border p-2.5 transition-all ${
                      isSelected
                        ? (isDark ? 'bg-cyan-950/40 border-cyan-400' : 'bg-sky-50 border-sky-500')
                        : isNew || isModified
                        ? (isDark ? 'bg-emerald-950/25 border-emerald-500/50' : 'bg-emerald-50/70 border-emerald-300')
                        : (isDark ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-slate-50 border-slate-200')
                    }`}
                  >
                    {/* Top Row: Variable Name, Type Badge, Actions */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {isExpandable ? (
                          <button
                            onClick={() => toggleExpand(k)}
                            className="p-0.5 rounded hover:bg-slate-800 text-slate-400"
                            title={isExpanded ? 'Collapse structure' : 'Expand structure'}
                          >
                            {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-cyan-400" /> : <ChevronRight className="w-3.5 h-3.5" />}
                          </button>
                        ) : (
                          <Cpu className="w-3 h-3 text-cyan-500 shrink-0" />
                        )}
                        <span
                          onClick={() => onSelectVariable && onSelectVariable(isSelected ? null : k)}
                          className="font-bold text-cyan-400 cursor-pointer hover:underline truncate"
                          title="Click to highlight in 3D scene"
                        >
                          {k}
                        </span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded border ${
                          isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-600'
                        }`}>
                          {pyType}
                        </span>
                        {isNew && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                            NEW
                          </span>
                        )}
                        {isModified && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                            UPDATED
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {onSelectVariable && (
                          <button
                            onClick={() => onSelectVariable(isSelected ? null : k)}
                            className={`p-1 rounded border text-[10px] transition-colors ${
                              isSelected
                                ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                                : (isDark ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-cyan-300' : 'bg-white border-slate-200 text-slate-600')
                            }`}
                            title="Highlight corresponding node/element in 3D Visualization"
                          >
                            <Crosshair className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          onClick={() => setHistoryVar(historyVar === k ? null : k)}
                          className={`p-1 rounded border text-[10px] transition-colors ${
                            historyVar === k
                              ? 'bg-sky-600 text-white border-sky-400'
                              : (isDark ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-sky-300' : 'bg-white border-slate-200 text-slate-600')
                          }`}
                          title="Inspect value change history across execution steps"
                        >
                          <History className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Value & Previous Value Comparison */}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      {isModified && prevStr !== null ? (
                        <div className="flex items-center gap-1.5 text-[11px] min-w-0 max-w-full">
                          <span className="line-through text-slate-500 truncate max-w-[110px]" title={prevStr}>
                            {prevStr}
                          </span>
                          <ArrowRight className="w-3 h-3 text-amber-400 shrink-0" />
                          <span className="font-bold text-emerald-400 truncate max-w-[180px]" title={currStr}>
                            {currStr}
                          </span>
                        </div>
                      ) : (
                        <div className={`text-[11px] font-semibold truncate max-w-full ${
                          isDark ? 'text-emerald-400' : 'text-emerald-700'
                        }`} title={currStr}>
                          {currStr}
                        </div>
                      )}
                    </div>

                    {/* Expandable Nested Inspector for Lists, Matrices, Dicts & Node Objects */}
                    {isExpandable && isExpanded && (
                      <div className={`mt-2 pt-2 border-t text-[11px] space-y-1 max-h-36 overflow-y-auto ${
                        isDark ? 'border-slate-800' : 'border-slate-200'
                      }`}>
                        {Array.isArray(v) ? (
                          <div className="flex flex-wrap gap-1.5">
                            {v.map((item, idx) => (
                              <div
                                key={idx}
                                className={`px-2 py-1 rounded border flex items-center gap-1 ${
                                  isDark ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200'
                                }`}
                              >
                                <span className="text-slate-500">[{idx}]</span>
                                <span className="font-bold text-cyan-400">{formatCompactValue(item)}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="space-y-1">
                            {Object.entries(v).map(([subK, subV]) => (
                              <div key={subK} className="flex items-center justify-between px-2 py-0.5 rounded bg-slate-950/60">
                                <span className="text-sky-400">.{subK}</span>
                                <span className="text-emerald-400 font-semibold">{formatCompactValue(subV)}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Heap Reference Summary */}
          {heapEntries.length > 0 && (
            <div className={`pt-2 border-t ${isDark ? 'border-slate-800/60' : 'border-slate-200'}`}>
              <div className="text-[10px] uppercase font-bold mb-1.5 flex items-center gap-1 text-slate-400">
                <Layers className="w-3 h-3 text-sky-400" />
                <span>Observable Object References ({heapEntries.length})</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                {heapEntries.map(([addr, desc]) => (
                  <span
                    key={addr}
                    className={`px-2 py-1 rounded border ${
                      isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <strong className="text-cyan-400">{addr}</strong> → {typeof desc === 'object' ? JSON.stringify(desc) : String(desc)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Drawer: Variable Change History Timeline */}
        {historyVar && (
          <div className={`lg:col-span-4 rounded-lg border p-2.5 flex flex-col h-full overflow-y-auto ${
            isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800">
              <div className="flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-sky-400" />
                <span className="font-bold text-cyan-400">History: {historyVar}</span>
              </div>
              <button
                onClick={() => setHistoryVar(null)}
                className="text-[10px] text-slate-400 hover:text-white px-1.5 py-0.5 rounded border border-slate-700"
              >
                Close
              </button>
            </div>

            {variableHistory.length === 0 ? (
              <div className="text-slate-500 italic text-[11px] py-4 text-center">
                No changes recorded for `{historyVar}` up to Step {currentStepIndex + 1}.
              </div>
            ) : (
              <div className="space-y-1.5">
                {variableHistory.map((h, i) => (
                  <div
                    key={i}
                    className={`p-2 rounded border text-[11px] flex items-center justify-between gap-2 ${
                      i === variableHistory.length - 1
                        ? (isDark ? 'bg-cyan-950/40 border-cyan-500/50 text-cyan-200' : 'bg-sky-50 border-sky-300 text-sky-900')
                        : (isDark ? 'bg-slate-950/80 border-slate-800 text-slate-300' : 'bg-white border-slate-200')
                    }`}
                  >
                    <div className="flex items-center gap-1.5 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      <span className="text-sky-400 font-bold">Step {h.step}</span>
                      <span className="text-[10px] text-slate-500">(L{h.line})</span>
                    </div>
                    <span className="font-bold text-emerald-400 truncate max-w-[140px]" title={h.value}>
                      {h.value}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
