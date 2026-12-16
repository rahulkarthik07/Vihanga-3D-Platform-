import React from 'react';
import { ExecutionStep } from '../types/events';

interface TimelineBarProps {
  steps: ExecutionStep[];
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}

export const TimelineBar: React.FC<TimelineBarProps> = ({
  steps,
  currentStepIndex,
  onSelectStep
}) => {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 p-3 bg-slate-900/90 border border-slate-800/80 rounded-2xl backdrop-blur-md">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono text-slate-400 font-bold uppercase tracking-wider text-[10px]">EXECUTION TIMELINE</span>
          <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-mono font-bold">
            Step {currentStepIndex + 1} of {steps.length}
          </span>
        </div>
        <span className="text-slate-400 font-mono text-[11px] truncate max-w-[400px]">
          {steps[currentStepIndex]?.description}
        </span>
      </div>

      {/* Track & Dots */}
      <div className="relative flex items-center h-8 px-2 select-none">
        {/* Connecting Background Line */}
        <div className="absolute left-4 right-4 h-1 bg-slate-800 rounded-full" />
        
        {/* Active Progress Line */}
        <div
          className="absolute left-4 h-1 bg-cyan-500 rounded-full transition-all duration-200"
          style={{
            width: steps.length > 1 ? `${(currentStepIndex / (steps.length - 1)) * 96}%` : '100%'
          }}
        />

        {/* Step Nodes */}
        <div className="relative w-full flex justify-between items-center z-10">
          {steps.map((step, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isPassed = idx < currentStepIndex;

            return (
              <button
                key={idx}
                onClick={() => onSelectStep(idx)}
                className={`group relative flex flex-col items-center justify-center transition-all ${
                  isCurrent ? 'scale-125' : 'hover:scale-110'
                }`}
                title={`Step ${idx + 1} (Line ${step.line}): ${step.description}`}
              >
                <span
                  className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-200 ${
                    isCurrent
                      ? 'bg-cyan-400 border-white shadow-lg shadow-cyan-500/50 ring-4 ring-cyan-500/20'
                      : isPassed
                      ? 'bg-indigo-500 border-indigo-400'
                      : 'bg-slate-900 border-slate-700 group-hover:border-slate-500'
                  }`}
                />
                <span
                  className={`text-[9px] font-mono mt-1 ${
                    isCurrent ? 'text-cyan-400 font-bold' : 'text-slate-500'
                  }`}
                >
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
