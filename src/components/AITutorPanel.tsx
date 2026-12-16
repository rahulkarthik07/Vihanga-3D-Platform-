import React, { useState } from 'react';
import {
  Send,
  Bot,
  User,
  HelpCircle,
  Search,
  Activity,
  AlertTriangle,
  GitCommit,
  History,
  Terminal,
  ArrowRight,
  Cpu
} from 'lucide-react';
import { ExecutionStep, ComplexityMetrics, ProgramError } from '../types/events';

interface AITutorPanelProps {
  currentStep?: ExecutionStep;
  previousStep?: ExecutionStep;
  nextStep?: ExecutionStep;
  allSteps?: ExecutionStep[];
  currentCode: string;
  activeLine?: number;
  stdout?: string;
  metrics?: ComplexityMetrics;
  error?: ProgramError;
  theme?: string;
}

interface Message {
  sender: 'tutor' | 'user';
  text: string;
  time: string;
}

const TUTOR_STORAGE_KEY = 'vihanga_ai_tutor_history_v2';

export const AITutorPanel: React.FC<AITutorPanelProps> = ({
  currentStep,
  previousStep,
  nextStep,
  allSteps = [],
  currentCode,
  activeLine,
  stdout = '',
  metrics,
  error,
  theme = 'dark'
}) => {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem(TUTOR_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(-12);
      }
    } catch {}
    return [
      {
        sender: 'tutor',
        text: 'I am AI Tutor 2.0, synchronized with your live execution trace, variables, heap references, and 3D state. Select any quick action below or ask a question.',
        time: 'Ready'
      }
    ];
  });
  const [inputQuery, setInputQuery] = useState('');
  const isDark = theme === 'dark';

  const appendMessages = (newItems: Message[]) => {
    setMessages(prev => {
      const updated = [...prev, ...newItems].slice(-20);
      try {
        localStorage.setItem(TUTOR_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const getLineSource = (lineNum?: number): string => {
    const lines = currentCode.split('\n');
    const idx = Math.max(0, (lineNum || currentStep?.line || 1) - 1);
    return (lines[idx] || '').trim();
  };

  const computeVariableDiff = (): string => {
    const currVars = currentStep?.variables || {};
    const prevVars = previousStep?.variables || {};
    const changes: string[] = [];

    for (const [k, v] of Object.entries(currVars)) {
      if (!(k in prevVars)) {
        changes.push(`Created '${k}' = ${JSON.stringify(v)}`);
      } else if (JSON.stringify(prevVars[k]) !== JSON.stringify(v)) {
        changes.push(`Updated '${k}': ${JSON.stringify(prevVars[k])} → ${JSON.stringify(v)}`);
      }
    }
    for (const k of Object.keys(prevVars)) {
      if (!(k in currVars)) {
        changes.push(`Removed variable '${k}'`);
      }
    }
    return changes.length > 0
      ? changes.join('; ')
      : 'No variable bindings mutated on this exact step (control flow or read access).';
  };

  const buildStructuredResponse = (currentAction: string, reason: string, result: string): string => {
    return `Current action: ${currentAction}\nReason: ${reason}\nResult: ${result}`;
  };

  const buildContextualAnswer = (questionType: string, customQuestion?: string): { query: string; response: string } => {
    const lineNum = activeLine || currentStep?.line || 1;
    const codeLine = getLineSource(lineNum);
    const vars = currentStep?.variables || {};
    const varSummary = Object.entries(vars)
      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
      .join(', ') || 'none';
    const heapObjs = currentStep?.memory?.objects || [];
    const structure = currentStep?.structureType || 'general';

    if (questionType === 'explain_line') {
      return {
        query: 'Explain this line',
        response: buildStructuredResponse(
          `Executing Line ${lineNum}: \`${codeLine || 'statement'}\` (${currentStep?.event?.type || 'STEP'}).`,
          `${currentStep?.whatAmIDoing || currentStep?.description || 'Advancing program execution'} with active scope (${varSummary}).`,
          `${currentStep?.whatChanged || computeVariableDiff()}`
        )
      };
    }

    if (questionType === 'explain_node') {
      const activeNode = currentStep?.activeNode || currentStep?.activeData?.activeNodeId;
      const activeIdx = currentStep?.activeIndices;
      return {
        query: 'Explain this node',
        response: buildStructuredResponse(
          activeNode
            ? `Focusing active ${structure} node '${activeNode}' at Line ${lineNum}.`
            : activeIdx && activeIdx.length > 0
            ? `Focusing ${structure} index [${activeIdx.join(', ')}] at Line ${lineNum}.`
            : `Inspecting primary ${structure} elements at Line ${lineNum}.`,
          `The current statement \`${codeLine}\` reads or updates this element via pointers ${JSON.stringify(currentStep?.pointers || {})}.`,
          heapObjs.length > 0
            ? `Heap references: ${heapObjs.map(o => `${o.address}(${o.label})`).join(' → ')}.`
            : `Active structure data: ${JSON.stringify(currentStep?.activeData).slice(0, 120)}.`
        )
      };
    }

    if (questionType === 'why_changed') {
      return {
        query: 'Why did this value change?',
        response: buildStructuredResponse(
          `Transitioned from Step ${previousStep ? previousStep.stepIndex + 1 : 1} to Step ${(currentStep?.stepIndex ?? 0) + 1} on Line ${lineNum}.`,
          `Statement \`${codeLine}\` evaluated and assigned new runtime state (${currentStep?.event?.type || 'VARIABLE_UPDATE'}).`,
          computeVariableDiff()
        )
      };
    }

    if (questionType === 'what_next') {
      if (nextStep) {
        const nextLineCode = getLineSource(nextStep.line);
        return {
          query: 'What happens next?',
          response: buildStructuredResponse(
            `Next step (Step ${nextStep.stepIndex + 1}) moves to Line ${nextStep.line}: \`${nextLineCode}\`.`,
            `Following control flow from Line ${lineNum}, the interpreter will perform ${nextStep.event.type}.`,
            `${nextStep.studentFriendlyAction || nextStep.description}`
          )
        };
      }
      return {
        query: 'What happens next?',
        response: buildStructuredResponse(
          `Execution is at the final recorded step (Step ${allSteps.length} of ${allSteps.length}).`,
          `All statements in the program have completed execution.`,
          `Final console output: "${stdout.trim() || '(none)'}".`
        )
      };
    }

    if (questionType === 'explain_error') {
      if (error) {
        return {
          query: 'Explain this error',
          response: buildStructuredResponse(
            `${error.type} raised at Line ${error.line}: ${error.what}`,
            error.why,
            `How to fix: ${error.howToFix}`
          )
        };
      }
      return {
        query: 'Explain this error',
        response: buildStructuredResponse(
          `No runtime or syntax errors occurred in this execution.`,
          `All ${allSteps.length} steps completed cleanly with exit code 0.`,
          `Current variables: ${varSummary}.`
        )
      };
    }

    if (questionType === 'explain_algo') {
      return {
        query: 'Explain this algorithm',
        response: buildStructuredResponse(
          `Executing a ${structure.toUpperCase()} program across ${allSteps.length} traced steps.`,
          `At Step ${(currentStep?.stepIndex ?? 0) + 1} (Line ${lineNum}), the algorithm performs: ${currentStep?.whatAmIDoing || currentStep?.description}.`,
          `Final state produces stdout "${stdout.trim() || '(in progress)'}".`
        )
      };
    }

    if (questionType === 'compare_complexity') {
      const algoName = metrics?.algorithmName || `${structure.toUpperCase()} program`;
      const isSort = metrics?.identifiedCategory === 'sorting' || structure === 'mergesort';
      const peerNote = isSort
        ? 'Compare against peers in Algorithm Race: O(N log N) divide-and-conquer (Merge/Quick/Heap) scales far better than O(N²) (Bubble/Selection/Insertion) above ~50 elements, while Insertion Sort remains competitive on nearly-sorted or tiny arrays.'
        : structure === 'binarysearch'
        ? 'Binary Search achieves O(log N) only on already-sorted data; Linear Search costs O(N) but works on any unsorted sequence.'
        : 'Use Algorithm Race to benchmark empirical CPython runtime and operation counts on identical inputs.';
      return {
        query: 'Compare algorithms & complexity',
        response: buildStructuredResponse(
          `Analyzing ${algoName}: measured ${allSteps.length} steps, ${metrics?.comparisons || 0} comparisons, and ${metrics?.swaps || 0} swaps.`,
          `Theoretical Time: Best ${metrics?.theoreticalTime.best || 'O(1)'}, Avg ${metrics?.theoreticalTime.average || 'O(N)'}, Worst ${metrics?.theoreticalTime.worst || 'O(N)'}. Space: ${metrics?.theoreticalSpace || 'O(N)'}.`,
          peerNote
        )
      };
    }

    if (questionType === 'why_output') {
      return {
        query: 'Why did this output occur?',
        response: buildStructuredResponse(
          `Program executed ${allSteps.length} real step(s) and produced: "${stdout.trim() || '(no stdout emitted yet)'}".`,
          `Every print() call captured at runtime reflects the live variable bindings (${varSummary}) at the moment print() executed.`,
          `Check Console Output and step backward/forward in the Execution Timeline to inspect the exact line that printed each line.`
        )
      };
    }

    if (questionType === 'give_hint') {
      const hint = error
        ? `Check Line ${error.line}: ${error.howToFix}`
        : structure === 'binarysearch'
        ? 'Hint: Verify your array is sorted ascending and check whether mid moves low = mid + 1 / high = mid - 1 without skipping equality.'
        : structure === 'linkedlist'
        ? 'Hint: Always guard loop traversal with `while curr is not None` and update `.next` pointers before losing the reference.'
        : 'Hint: Step through the Timeline using Previous/Next and watch which variable changes on Line ' + lineNum + '.';
      return {
        query: 'Give me a hint',
        response: buildStructuredResponse(
          `Reviewing Line ${lineNum} (\`${codeLine || 'active statement'}\`) in ${structure} context.`,
          `Focus on loop invariants, boundary indices, and variable state transitions.`,
          hint
        )
      };
    }

    if (questionType === 'practice_question') {
      return {
        query: 'Ask a practice question',
        response: buildStructuredResponse(
          `Reflection Check for Line ${lineNum}: \`${codeLine || 'current statement'}\`.`,
          `Given current scope (${varSummary}), predict what value or control-flow branch occurs on the very next step before advancing.`,
          `Open "Practice & Challenges" in the bottom workspace to test your prediction against live execution!`
        )
      };
    }

    // Free-form user question routing
    const q = (customQuestion || '').toLowerCase();
    if (q.includes('next')) return buildContextualAnswer('what_next');
    if (q.includes('error') || q.includes('bug') || q.includes('fail')) return buildContextualAnswer('explain_error');
    if (q.includes('output') || q.includes('print')) return buildContextualAnswer('why_output');
    if (q.includes('hint') || q.includes('help') || q.includes('stuck')) return buildContextualAnswer('give_hint');
    if (q.includes('question') || q.includes('quiz')) return buildContextualAnswer('practice_question');
    if (q.includes('complex') || q.includes('big o') || q.includes('time') || q.includes('space') || q.includes('compar')) return buildContextualAnswer('compare_complexity');
    if (q.includes('node') || q.includes('pointer') || q.includes('ref')) return buildContextualAnswer('explain_node');
    if (q.includes('chang') || q.includes('why') || q.includes('diff')) return buildContextualAnswer('why_changed');
    if (q.includes('algo')) return buildContextualAnswer('explain_algo');

    return {
      query: customQuestion || 'Explain current step',
      response: buildStructuredResponse(
        `Step ${(currentStep?.stepIndex ?? 0) + 1} at Line ${lineNum}: \`${codeLine}\` (${currentStep?.event?.type || 'STEP'}).`,
        `${currentStep?.whatAmIDoing || currentStep?.description || 'Executing statement'}.`,
        `${computeVariableDiff()}`
      )
    };
  };

  const handleQuickAction = (actionType: string) => {
    const { query, response } = buildContextualAnswer(actionType);
    appendMessages([
      { sender: 'user', text: query, time: `Step ${(currentStep?.stepIndex ?? 0) + 1}` },
      { sender: 'tutor', text: response, time: `Line ${activeLine || currentStep?.line || 1}` }
    ]);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim()) return;
    const userText = inputQuery.trim();
    setInputQuery('');
    const { response } = buildContextualAnswer('custom', userText);
    appendMessages([
      { sender: 'user', text: userText, time: `Step ${(currentStep?.stepIndex ?? 0) + 1}` },
      { sender: 'tutor', text: response, time: `Line ${activeLine || currentStep?.line || 1}` }
    ]);
  };

  return (
    <div className={`flex flex-col h-full rounded-xl overflow-hidden border backdrop-blur-md shadow-sm transition-colors ${
      isDark ? 'bg-slate-950/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
    }`}>
      {/* Header */}
      <div className={`flex items-center justify-between px-3.5 py-2.5 border-b ${
        isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
            <Bot className="w-3.5 h-3.5 text-cyan-500" />
          </div>
          <span className="font-bold text-xs font-mono uppercase tracking-wider">
            AI Tutor 2.0
          </span>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
          STEP {(currentStep?.stepIndex ?? 0) + 1} • LINE {activeLine || currentStep?.line || 1}
        </span>
      </div>

      {/* Live Synchronized Step Summary Card (Current Action / Reason / Result) */}
      {currentStep && (
        <div className={`px-3 py-2 border-b text-[11px] font-mono space-y-1 ${
          isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-sky-50/60 border-slate-200'
        }`}>
          <div className="truncate">
            <span className="text-cyan-400 font-bold">Current action: </span>
            <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>
              {currentStep.whatAmIDoing || currentStep.studentFriendlyAction || currentStep.description}
            </span>
          </div>
          <div className="truncate">
            <span className="text-amber-400 font-bold">Reason: </span>
            <span className={isDark ? 'text-slate-300' : 'text-slate-700'}>
              Evaluating {currentStep.lookingAt || `Line ${currentStep.line}`} ({currentStep.event.type})
            </span>
          </div>
          <div className="truncate">
            <span className="text-emerald-400 font-bold">Result: </span>
            <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>
              {currentStep.whatChanged || 'State updated'}
            </span>
          </div>
        </div>
      )}

      {/* Phase 10 Quick Action Buttons */}
      <div className={`p-2 border-b flex flex-wrap gap-1 ${
        isDark ? 'bg-slate-900/40 border-slate-800/60' : 'bg-slate-50 border-slate-200'
      }`}>
        {[
          { id: 'explain_line', label: 'Explain this line', icon: <Search className="w-3 h-3 text-cyan-400" /> },
          { id: 'explain_node', label: 'Explain this node', icon: <GitCommit className="w-3 h-3 text-amber-400" /> },
          { id: 'why_changed', label: 'Why value changed?', icon: <History className="w-3 h-3 text-emerald-400" /> },
          { id: 'what_next', label: 'What happens next?', icon: <ArrowRight className="w-3 h-3 text-sky-400" /> },
          { id: 'why_output', label: 'Why this output?', icon: <Terminal className="w-3 h-3 text-purple-400" /> },
          { id: 'explain_error', label: 'Explain error', icon: <AlertTriangle className="w-3 h-3 text-rose-400" /> },
          { id: 'explain_algo', label: 'Explain algorithm', icon: <Activity className="w-3 h-3 text-indigo-400" /> },
          { id: 'compare_complexity', label: 'Compare complexity', icon: <Cpu className="w-3 h-3 text-teal-400" /> },
          { id: 'give_hint', label: 'Give hint', icon: <HelpCircle className="w-3 h-3 text-amber-300" /> },
          { id: 'practice_question', label: 'Practice question', icon: <Bot className="w-3 h-3 text-cyan-300" /> }
        ].map(btn => (
          <button
            key={btn.id}
            onClick={() => handleQuickAction(btn.id)}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono font-semibold border transition-all ${
              isDark
                ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
            }`}
          >
            {btn.icon}
            <span>{btn.label}</span>
          </button>
        ))}
      </div>

      {/* Message Chat Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs font-sans">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.sender === 'tutor' && (
              <div className="w-6 h-6 rounded-lg bg-cyan-600/20 border border-cyan-400/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5 text-cyan-500" />
              </div>
            )}
            <div
              className={`p-2.5 rounded-lg max-w-[88%] leading-relaxed whitespace-pre-wrap font-mono text-[11px] ${
                m.sender === 'user'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : (isDark ? 'bg-slate-900 border border-slate-800 text-slate-200 shadow-sm' : 'bg-slate-100 border border-slate-200 text-slate-800')
              }`}
            >
              <div>{m.text}</div>
              <div className={`text-[9px] mt-1 ${m.sender === 'user' ? 'text-sky-200' : 'text-slate-500'}`}>
                {m.time}
              </div>
            </div>
            {m.sender === 'user' && (
              <div className="w-6 h-6 rounded-lg bg-sky-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5 text-white" />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Query Input */}
      <form onSubmit={handleSend} className={`p-2 border-t flex gap-2 ${
        isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
      }`}>
        <input
          type="text"
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          placeholder="Ask about this line, node, value change, or complexity..."
          className={`flex-1 border rounded-lg px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-sky-500 ${
            isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
          }`}
        />
        <button
          type="submit"
          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-all shadow-sm"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
