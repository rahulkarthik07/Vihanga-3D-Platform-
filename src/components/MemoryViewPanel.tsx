import React, { useMemo, useState } from 'react';
import { MemorySnapshot, ExecutionStep } from '../types/events';
import { 
  Cpu, 
  Database, 
  Layers, 
  ArrowRight, 
  GitCommit, 
  PlusCircle, 
  Trash2 
} from 'lucide-react';

interface MemoryViewPanelProps {
  currentStep?: ExecutionStep;
  previousStep?: ExecutionStep;
  theme?: string;
}

export const MemoryViewPanel: React.FC<MemoryViewPanelProps> = ({
  currentStep,
  previousStep,
  theme = 'dark'
}) => {
  const isDark = theme === 'dark';
  const [selectedObjectAddr, setSelectedObjectAddr] = useState<string | null>(null);

  const memory: MemorySnapshot = useMemo(() => {
    if (currentStep?.memory && Array.isArray(currentStep.memory.frames)) {
      return currentStep.memory;
    }
    const vars = currentStep?.variables || {};
    const heapObj = currentStep?.heap || {};
    return {
      frames: [
        {
          frameId: 'frame_0',
          functionName: '<module>',
          line: currentStep?.line || 1,
          variables: Object.entries(vars).map(([name, val]) => ({
            name,
            value: typeof val === 'object' ? JSON.stringify(val) : String(val),
            type: Array.isArray(val) ? 'list' : typeof val,
            refAddress: null
          })),
          isCurrent: true
        }
      ],
      objects: Object.entries(heapObj).map(([id, val]) => ({
        id,
        address: id,
        type: Array.isArray(val) ? 'list' : 'object',
        className: Array.isArray(val) ? 'list' : 'object',
        label: typeof val === 'object' ? JSON.stringify(val) : String(val),
        value: val,
        references: []
      }))
    };
  }, [currentStep]);

  const prevHeapIds = useMemo(() => {
    if (!previousStep?.memory?.objects) return new Set<string>();
    return new Set(previousStep.memory.objects.map(o => o.address || o.id));
  }, [previousStep]);

  const currHeapIds = useMemo(() => {
    return new Set(memory.objects.map(o => o.address || o.id));
  }, [memory]);

  const deallocatedObjects = useMemo(() => {
    if (!previousStep?.memory?.objects) return [];
    return previousStep.memory.objects.filter(o => !currHeapIds.has(o.address || o.id));
  }, [previousStep, currHeapIds]);

  return (
    <div className={`flex flex-col h-full rounded-xl p-3.5 overflow-hidden border font-mono ${
      isDark ? 'bg-slate-950/90 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
    }`}>
      {/* Header */}
      <div className={`flex items-center justify-between pb-2.5 mb-3 border-b ${
        isDark ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-cyan-500" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Runtime Memory &amp; Object Graph
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="text-slate-400 hidden sm:inline">Logical Python Object IDs (Click object to inspect)</span>
          <span className={`px-2 py-0.5 rounded border ${
            isDark ? 'bg-slate-900 border-slate-800 text-cyan-400' : 'bg-slate-100 border-slate-200 text-cyan-700'
          }`}>
            Frames: {memory.frames.length}
          </span>
          <span className={`px-2 py-0.5 rounded border ${
            isDark ? 'bg-slate-900 border-slate-800 text-emerald-400' : 'bg-slate-100 border-slate-200 text-emerald-700'
          }`}>
            Heap Objects: {memory.objects.length}
          </span>
        </div>
      </div>

      {/* Main Split Grid: Call Stack Frames (Left) & Observable Heap Objects (Right) */}
      <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-3 pr-1 text-xs">
        {/* Left Column: Call Stack Frames & Variable Bindings */}
        <div className="space-y-2.5">
          <div className={`text-[10px] uppercase font-bold flex items-center gap-1.5 ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            <Layers className="w-3.5 h-3.5 text-sky-500" />
            <span>Call Stack Frames (Top = Active)</span>
          </div>

          {[...memory.frames].reverse().map((frame, fIdx) => {
            const isTopFrame = fIdx === 0 || frame.isCurrent;
            return (
              <div
                key={`${frame.frameId}-${fIdx}`}
                className={`rounded-lg border p-2.5 transition-all ${
                  isTopFrame
                    ? (isDark ? 'bg-slate-900/95 border-cyan-500/40' : 'bg-sky-50/60 border-sky-300')
                    : (isDark ? 'bg-slate-900/50 border-slate-800' : 'bg-slate-50 border-slate-200')
                }`}
              >
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-700/40">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-sm ${isTopFrame ? 'bg-cyan-400 animate-pulse' : 'bg-slate-500'}`} />
                    <span className="font-bold text-cyan-400">{frame.functionName}()</span>
                  </div>
                  <span className="text-[10px] text-slate-400">Line {frame.line}</span>
                </div>

                {frame.variables.length === 0 ? (
                  <div className="text-[11px] text-slate-500 italic py-1">No local bindings yet</div>
                ) : (
                  <div className="space-y-1.5">
                    {frame.variables.map((v) => (
                      <div
                        key={v.name}
                        className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded border text-[11px] ${
                          isDark ? 'bg-slate-950/90 border-slate-800/80' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-sky-400 truncate">{v.name}</span>
                          <span className="text-[9px] px-1 py-0.2 rounded bg-slate-800 text-slate-400">
                            {v.type}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 min-w-0">
                          {v.refAddress ? (
                            <>
                              <ArrowRight className="w-3 h-3 text-emerald-400 shrink-0" />
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-bold text-[10px]">
                                {v.refAddress}
                              </span>
                            </>
                          ) : (
                            <span className="text-emerald-400 font-semibold truncate max-w-[140px]">
                              {typeof v.value === 'object' ? JSON.stringify(v.value) : String(v.value)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right Column: Observable Heap Objects & Pointer References */}
        <div className="space-y-2.5">
          <div className={`text-[10px] uppercase font-bold flex items-center gap-1.5 ${
            isDark ? 'text-slate-400' : 'text-slate-600'
          }`}>
            <Database className="w-3.5 h-3.5 text-emerald-500" />
            <span>Heap Objects &amp; Reference Pointers</span>
          </div>

          {memory.objects.length === 0 ? (
            <div className={`rounded-lg border p-4 text-center text-xs ${
              isDark ? 'bg-slate-900/40 border-slate-800 text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}>
              No heap objects allocated in this step. Primitive values are bound directly in the stack frame.
            </div>
          ) : (
            <div className="space-y-2">
              {memory.objects.map((obj) => {
                const addrKey = obj.address || obj.id;
                const isNewlyCreated = previousStep && !prevHeapIds.has(addrKey);
                const isSelectedObj = selectedObjectAddr === addrKey;
                return (
                  <div
                    key={addrKey}
                    onClick={() => setSelectedObjectAddr(isSelectedObj ? null : addrKey)}
                    className={`rounded-lg border p-2.5 transition-all cursor-pointer ${
                      isSelectedObj
                        ? 'bg-cyan-950/30 border-cyan-400 shadow-sm'
                        : isNewlyCreated
                        ? (isDark ? 'bg-emerald-950/30 border-emerald-500/50' : 'bg-emerald-50 border-emerald-300')
                        : (isDark ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-slate-50 border-slate-200 hover:border-slate-300')
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 font-bold text-[10px]">
                          {addrKey}
                        </span>
                        <span className="font-bold text-slate-300 dark:text-slate-200 text-[11px]">
                          {obj.className || obj.type}
                        </span>
                      </div>
                      {isNewlyCreated && (
                        <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/30">
                          <PlusCircle className="w-2.5 h-2.5" /> NEW
                        </span>
                      )}
                    </div>

                    <div className={`text-[11px] px-2 py-1 rounded border mb-1.5 break-all ${
                      isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
                    }`}>
                      {obj.label || JSON.stringify(obj.value)}
                    </div>

                    {/* Pointer Connections (e.g. next -> 0x1040, prev -> None, left -> 0x1080) */}
                    {obj.references && obj.references.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {obj.references.map((ref, rIdx) => (
                          <div
                            key={`${ref.field}-${rIdx}`}
                            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border ${
                              ref.targetAddress
                                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                                : 'bg-slate-800/60 border-slate-700 text-slate-400'
                            }`}
                          >
                            <GitCommit className="w-2.5 h-2.5" />
                            <span className="font-semibold">.{ref.field}</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                            <span className="font-bold">{ref.targetAddress || 'None'}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {isSelectedObj && (
                      <div className="mt-2 pt-2 border-t border-cyan-500/30 text-[10px] space-y-1">
                        <div className="text-cyan-400 font-bold uppercase">Object Details ({addrKey})</div>
                        <div>Class / Type: {obj.className || obj.type}</div>
                        <div>Logical Snapshot: {JSON.stringify(obj.value)}</div>
                        <div className="text-slate-400">
                          Note: Object ID is a Python logical identity tracked by Vihanga tracer, not a raw OS hardware RAM address.
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Deallocated / Unreferenced Objects in this step */}
          {deallocatedObjects.length > 0 && (
            <div className="pt-2">
              <div className="text-[10px] uppercase font-bold text-rose-400 flex items-center gap-1 mb-1.5">
                <Trash2 className="w-3 h-3" />
                <span>Unreferenced / Deleted in this Step</span>
              </div>
              {deallocatedObjects.map(obj => (
                <div
                  key={obj.address || obj.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded border bg-rose-950/30 border-rose-500/40 text-rose-300 text-[11px] line-through opacity-80"
                >
                  <span>{obj.address || obj.id} ({obj.className || obj.type})</span>
                  <span>{obj.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
