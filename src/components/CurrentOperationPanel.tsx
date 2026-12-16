import React from 'react';
import { Compass, PlayCircle, Layers, CheckCircle2, Info, ArrowRight } from 'lucide-react';
import { ExecutionStep } from '../types/events';

interface CurrentOperationPanelProps {
  currentStep?: ExecutionStep;
  currentStepIndex: number;
  totalSteps: number;
  theme?: string;
}

export const CurrentOperationPanel: React.FC<CurrentOperationPanelProps> = ({
  currentStep,
  currentStepIndex,
  totalSteps,
  theme = 'dark'
}) => {
  if (!currentStep) return null;

  const isDark = theme === 'dark';
  const eventType = currentStep.event?.type || 'EXECUTE';

  // Action badge colors based on semantic meaning
  let actionBg = 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400';
  if (eventType === 'COMPARE') {
    actionBg = 'bg-amber-500/15 border-amber-500/40 text-amber-500';
  } else if (eventType === 'SWAP' || eventType === 'ARRAY_ASSIGN' || eventType === 'VARIABLE_UPDATE') {
    actionBg = 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500';
  } else if (eventType === 'STACK_POP' || eventType === 'QUEUE_DEQUEUE' || eventType === 'NODE_DELETE') {
    actionBg = 'bg-rose-500/15 border-rose-500/40 text-rose-500';
  } else if (eventType === 'GRAPH_VISIT' || eventType === 'TARGET_FOUND') {
    actionBg = 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400';
  } else if (eventType === 'FUNCTION_CALL' || eventType === 'STACK_PUSH') {
    actionBg = 'bg-indigo-500/15 border-indigo-500/40 text-indigo-400';
  }

  // Derive the 3-part beginner explanation required by Section 5
  const currentAction = currentStep.studentFriendlyAction || currentStep.description || 'Execute code statement';
  const whatIsHappening = currentStep.whatAmIDoing || currentStep.description || currentStep.event?.description || 'Executing current line of code in the program';
  const resultText = currentStep.whatChanged || (currentStep.event?.value !== undefined ? `Updated value = ${JSON.stringify(currentStep.event.value)}` : 'State updated to next execution frame');

  return (
    <div className={`rounded-2xl p-4 border backdrop-blur-md shadow-sm transition-all ${
      isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
    }`}>
      {/* Header with Step Counter and Event Badge */}
      <div className={`flex items-center justify-between pb-3 mb-3 border-b ${
        isDark ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-cyan-400 font-bold" />
          <span className={`text-xs font-bold font-mono uppercase tracking-wider ${
            isDark ? 'text-slate-100' : 'text-slate-900'
          }`}>
            STEP {currentStepIndex + 1} OF {Math.max(1, totalSteps)}
          </span>
          <span className="text-slate-500 font-mono text-[11px] ml-1">
            • Line {currentStep.line}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {currentStep.lookingAt && (
            <span className={`hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono border ${
              isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-300 text-slate-600'
            }`}>
              Focus: {currentStep.lookingAt}
            </span>
          )}
          <div className={`px-2.5 py-0.5 rounded-md border text-[10px] font-mono font-bold ${actionBg}`}>
            {eventType}
          </div>
        </div>
      </div>

      {/* 3-Part Beginner Explanation Card (Section 5 Standard) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
        {/* 1. CURRENT ACTION */}
        <div className={`p-3 rounded-xl border flex flex-col justify-between ${
          isDark ? 'bg-slate-950/80 border-slate-800/90' : 'bg-slate-50 border-slate-200'
        }`}>
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <PlayCircle className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                Current action
              </span>
            </div>
            <p className={`font-semibold text-[12px] leading-relaxed ${
              isDark ? 'text-slate-100' : 'text-slate-900'
            }`}>
              {currentAction}
            </p>
          </div>
        </div>

        {/* 2. WHAT IS HAPPENING */}
        <div className={`p-3 rounded-xl border flex flex-col justify-between ${
          isDark ? 'bg-slate-950/80 border-slate-800/90' : 'bg-slate-50 border-slate-200'
        }`}>
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">
                What is happening
              </span>
            </div>
            <p className={`text-[11px] leading-relaxed ${
              isDark ? 'text-slate-300' : 'text-slate-700'
            }`}>
              {whatIsHappening}
            </p>
          </div>
        </div>

        {/* 3. RESULT */}
        <div className={`p-3 rounded-xl border flex flex-col justify-between ${
          isDark ? 'bg-slate-950/80 border-slate-800/90' : 'bg-slate-50 border-slate-200'
        }`}>
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">
                Result
              </span>
            </div>
            <p className={`font-medium text-[11px] leading-relaxed ${
              isDark ? 'text-emerald-300' : 'text-emerald-700'
            }`}>
              {resultText}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
