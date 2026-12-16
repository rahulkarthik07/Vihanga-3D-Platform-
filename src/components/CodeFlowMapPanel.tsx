import React, { useMemo, useState } from 'react';
import { ExecutionStep } from '../types/events';
import {
  GitBranch,
  PlayCircle,
  Repeat,
  HelpCircle,
  CornerDownRight,
  CheckCircle2,
  Code2,
  ArrowRight,
  Cpu
} from 'lucide-react';

interface FlowBlock {
  id: string;
  kind: 'start' | 'function' | 'call' | 'condition' | 'loop' | 'return' | 'io' | 'statement' | 'end';
  label: string;
  codeSnippet: string;
  startLine: number;
  endLine: number;
  indent: number;
}

interface CodeFlowMapPanelProps {
  code: string;
  steps: ExecutionStep[];
  currentStepIndex: number;
  onSelectStep?: (stepIndex: number) => void;
  theme?: string;
}

export const CodeFlowMapPanel: React.FC<CodeFlowMapPanelProps> = ({
  code,
  steps,
  currentStepIndex,
  onSelectStep,
  theme = 'dark'
}) => {
  const isDark = theme === 'dark';
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);

  const currentStep = steps[currentStepIndex];
  const activeLine = currentStep?.line || 1;

  // Parse actual Python source lines into structured control-flow blocks
  const flowBlocks: FlowBlock[] = useMemo(() => {
    const rawLines = code.split('\n');
    const blocks: FlowBlock[] = [
      {
        id: 'block_start',
        kind: 'start',
        label: 'Program Entry (<module>)',
        codeSnippet: rawLines.find(l => l.trim() && !l.trim().startsWith('#'))?.trim() || 'Start Execution',
        startLine: 1,
        endLine: 1,
        indent: 0
      }
    ];

    rawLines.forEach((raw, idx) => {
      const lineNo = idx + 1;
      const trimmed = raw.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const indent = raw.search(/\S|$/);

      if (trimmed.startsWith('def ') || trimmed.startsWith('class ')) {
        const fnName = trimmed.replace(/^(def|class)\s+/, '').replace(/:$/, '');
        blocks.push({
          id: `line_${lineNo}`,
          kind: 'function',
          label: trimmed.startsWith('class ') ? `Class ${fnName}` : `Function ${fnName}`,
          codeSnippet: trimmed,
          startLine: lineNo,
          endLine: lineNo,
          indent
        });
      } else if (trimmed.startsWith('for ') || trimmed.startsWith('while ')) {
        blocks.push({
          id: `line_${lineNo}`,
          kind: 'loop',
          label: `Loop: ${trimmed.replace(/:$/, '')}`,
          codeSnippet: trimmed,
          startLine: lineNo,
          endLine: lineNo,
          indent
        });
      } else if (trimmed.startsWith('if ') || trimmed.startsWith('elif ') || trimmed.startsWith('else:')) {
        blocks.push({
          id: `line_${lineNo}`,
          kind: 'condition',
          label: `Branch: ${trimmed.replace(/:$/, '')}`,
          codeSnippet: trimmed,
          startLine: lineNo,
          endLine: lineNo,
          indent
        });
      } else if (trimmed.startsWith('return')) {
        blocks.push({
          id: `line_${lineNo}`,
          kind: 'return',
          label: `Return: ${trimmed}`,
          codeSnippet: trimmed,
          startLine: lineNo,
          endLine: lineNo,
          indent
        });
      } else if (trimmed.startsWith('print(')) {
        blocks.push({
          id: `line_${lineNo}`,
          kind: 'io',
          label: `Output: ${trimmed}`,
          codeSnippet: trimmed,
          startLine: lineNo,
          endLine: lineNo,
          indent
        });
      } else if (/[a-zA-Z_]\w*\s*\(.*\)/.test(trimmed) && !trimmed.includes('.append(') && !trimmed.includes('len(') && !trimmed.includes('range(')) {
        blocks.push({
          id: `line_${lineNo}`,
          kind: 'call',
          label: `Call: ${trimmed}`,
          codeSnippet: trimmed,
          startLine: lineNo,
          endLine: lineNo,
          indent
        });
      } else {
        blocks.push({
          id: `line_${lineNo}`,
          kind: 'statement',
          label: trimmed.length > 42 ? `${trimmed.slice(0, 42)}...` : trimmed,
          codeSnippet: trimmed,
          startLine: lineNo,
          endLine: lineNo,
          indent
        });
      }
    });

    blocks.push({
      id: 'block_end',
      kind: 'end',
      label: 'Program End',
      codeSnippet: 'Execution Completed',
      startLine: rawLines.length,
      endLine: rawLines.length,
      indent: 0
    });

    return blocks;
  }, [code]);

  // Map each block to how many times it was executed up to currentStepIndex, and which step indices hit it
  const blockExecutionStats = useMemo(() => {
    const map = new Map<number, { count: number; stepIndices: number[] }>();
    const limit = Math.min(steps.length - 1, currentStepIndex);
    for (let i = 0; i <= limit; i++) {
      const s = steps[i];
      if (!s) continue;
      const entry = map.get(s.line) || { count: 0, stepIndices: [] };
      entry.count += 1;
      entry.stepIndices.push(i);
      map.set(s.line, entry);
    }
    return map;
  }, [steps, currentStepIndex]);

  // High-level summary pipeline (e.g., Start → Function Call → Loop → Condition → Return → End)
  const highLevelPipeline = useMemo(() => {
    const stages: { label: string; active: boolean }[] = [
      { label: 'Start', active: currentStepIndex === 0 },
      { label: 'Declarations', active: currentStep?.event?.type?.includes('CREATE') || false },
      { label: 'Function / Call', active: (currentStep?.callStack?.length || 0) > 0 },
      { label: 'Loop Iteration', active: currentStep?.event?.type?.includes('LOOP') || false },
      { label: 'Condition / Compare', active: currentStep?.event?.type === 'COMPARE' || currentStep?.event?.type === 'CONDITION_CHECK' },
      { label: 'Return / Output', active: currentStep?.event?.type === 'RETURN' || currentStep?.event?.type === 'PRINT' },
      { label: 'End', active: steps.length > 0 && currentStepIndex === steps.length - 1 }
    ];
    return stages;
  }, [currentStep, currentStepIndex, steps.length]);

  const selectedBlock = flowBlocks.find(b => b.id === selectedBlockId) || flowBlocks.find(b => b.startLine === activeLine) || flowBlocks[0];

  const getBadgeStyle = (kind: FlowBlock['kind'], isCurrent: boolean, isVisited: boolean) => {
    if (isCurrent) {
      return isDark
        ? 'bg-cyan-950/80 border-cyan-400 text-cyan-200 shadow-sm shadow-cyan-500/20'
        : 'bg-sky-100 border-sky-500 text-sky-950 font-bold';
    }
    if (isVisited) {
      return isDark
        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
        : 'bg-emerald-50 border-emerald-300 text-emerald-900';
    }
    return isDark
      ? 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300';
  };

  const renderKindIcon = (kind: FlowBlock['kind']) => {
    switch (kind) {
      case 'start':
      case 'end':
        return <PlayCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      case 'function':
      case 'call':
        return <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
      case 'loop':
        return <Repeat className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
      case 'condition':
        return <HelpCircle className="w-3.5 h-3.5 text-violet-400 shrink-0" />;
      case 'return':
        return <CornerDownRight className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
      default:
        return <Code2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />;
    }
  };

  return (
    <div className={`flex flex-col h-full rounded-xl p-3.5 overflow-hidden border font-mono ${
      isDark ? 'bg-slate-950/90 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
    }`}>
      {/* Top Pipeline Banner */}
      <div className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b ${
        isDark ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <div className="flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Interactive Code Flow Map
          </span>
        </div>

        {/* Dynamic Path Breadcrumb */}
        <div className="flex flex-wrap items-center gap-1 text-[10px]">
          {highLevelPipeline.map((st, idx) => (
            <React.Fragment key={st.label}>
              <span className={`px-2 py-0.5 rounded border transition-all ${
                st.active
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-bold'
                  : (isDark ? 'bg-slate-900 border-slate-800 text-slate-500' : 'bg-slate-100 border-slate-200 text-slate-500')
              }`}>
                {st.label}
              </span>
              {idx < highLevelPipeline.length - 1 && (
                <ArrowRight className="w-3 h-3 text-slate-600" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Main Split View: Control-Flow Graph Nodes (Left) & Block Inspector (Right) */}
      <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-3 pr-1 text-xs">
        {/* Left: Live Execution Flow Nodes */}
        <div className="lg:col-span-8 space-y-1.5 overflow-y-auto max-h-full pr-1">
          {flowBlocks.map((block) => {
            const stats = blockExecutionStats.get(block.startLine);
            const isCurrent =
              (block.id === 'block_start' && currentStepIndex === 0) ||
              (block.id === 'block_end' && steps.length > 0 && currentStepIndex === steps.length - 1) ||
              (block.id !== 'block_start' && block.id !== 'block_end' && block.startLine === activeLine);
            const isVisited = !!stats && stats.count > 0;
            const indentPx = Math.min(48, Math.floor(block.indent / 2) * 10);

            return (
              <div
                key={block.id}
                style={{ marginLeft: `${indentPx}px` }}
                onClick={() => {
                  setSelectedBlockId(block.id);
                  if (stats && stats.stepIndices.length > 0 && onSelectStep) {
                    onSelectStep(stats.stepIndices[stats.stepIndices.length - 1]);
                  }
                }}
                className={`p-2 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-all ${getBadgeStyle(
                  block.kind,
                  isCurrent,
                  isVisited
                )}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {renderKindIcon(block.kind)}
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-950/60 border border-slate-800 text-slate-400 shrink-0">
                    L{block.startLine}
                  </span>
                  <span className="truncate font-semibold">{block.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isCurrent && (
                    <span className="px-1.5 py-0.5 rounded bg-cyan-500 text-slate-950 text-[9px] font-extrabold uppercase">
                      ACTIVE
                    </span>
                  )}
                  {stats && stats.count > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
                      {stats.count}× ran
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Selected Execution Block Inspector */}
        <div className={`lg:col-span-4 rounded-lg border p-3 flex flex-col justify-between ${
          isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
        }`}>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="font-bold text-cyan-400 uppercase text-[11px]">
                Block Inspector
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30 uppercase font-bold">
                {selectedBlock?.kind}
              </span>
            </div>

            <div>
              <div className="text-[10px] text-slate-400 uppercase mb-1">Source Line {selectedBlock?.startLine}</div>
              <div className={`p-2 rounded border text-[11px] break-all ${
                isDark ? 'bg-slate-950 border-slate-800 text-cyan-300' : 'bg-white border-slate-200 text-slate-900'
              }`}>
                {selectedBlock?.codeSnippet}
              </div>
            </div>

            <div>
              <div className="text-[10px] text-slate-400 uppercase mb-1">Execution Trace Status</div>
              {blockExecutionStats.get(selectedBlock?.startLine || 1) ? (
                <div className="space-y-1 text-[11px]">
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      Executed {blockExecutionStats.get(selectedBlock!.startLine)!.count} time(s) up to Step {currentStepIndex + 1}
                    </span>
                  </div>
                  <div className="text-slate-400 text-[10px]">
                    Click any step badge below to jump directly to that execution moment:
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1 max-h-24 overflow-y-auto">
                    {blockExecutionStats.get(selectedBlock!.startLine)!.stepIndices.map(sIdx => (
                      <button
                        key={sIdx}
                        onClick={() => onSelectStep && onSelectStep(sIdx)}
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold transition-all ${
                          sIdx === currentStepIndex
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : (isDark ? 'bg-slate-950 border-slate-800 text-sky-400 hover:border-sky-500' : 'bg-white border-slate-300 text-sky-700')
                        }`}
                      >
                        Step {sIdx + 1}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-slate-500 italic text-[11px]">
                  Not yet reached at Step {currentStepIndex + 1} (or skipped by branch condition).
                </div>
              )}
            </div>
          </div>

          {currentStep && (
            <div className={`mt-3 pt-2.5 border-t text-[11px] ${
              isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'
            }`}>
              <span className="text-sky-400 font-bold">Active Call Stack: </span>
              <span>
                {currentStep.callStack && currentStep.callStack.length > 0
                  ? `<module> → ${currentStep.callStack.join(' → ')}`
                  : '<module> (top-level)'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

