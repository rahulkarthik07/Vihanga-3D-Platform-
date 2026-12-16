import React, { useState, useRef, useMemo } from 'react';
import { 
  Play, 
  Square, 
  RotateCcw, 
  Copy, 
  Check, 
  Terminal, 
  AlertTriangle, 
  Trash2,
  Layers,
  Code
} from 'lucide-react';
import { useVihangaTheme } from '../theme/ThemeContext';
import { VihangaThemeTokens } from '../theme/themeSystem';

const PY_KEYWORDS = new Set([
  'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not',
  'and', 'or', 'import', 'from', 'as', 'break', 'continue', 'pass', 'True',
  'False', 'None', 'global', 'nonlocal', 'lambda', 'with', 'try', 'except',
  'finally', 'raise', 'yield', 'print', 'len', 'range', 'list', 'sorted', 'min', 'max',
  'public', 'static', 'void', 'int', 'double', 'boolean', 'String', 'new'
]);

function renderHighlightedLine(line: string, tokens: VihangaThemeTokens, lineIdx: number): React.ReactNode {
  if (!line) return ' ';
  const commentIdx = line.indexOf('#');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const parts: React.ReactNode[] = [];
  const regex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let seg = 0;

  while ((match = regex.exec(codePart)) !== null) {
    if (match.index > lastIndex) {
      parts.push(codePart.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('"') || token.startsWith("'")) {
      parts.push(
        <span key={`${lineIdx}-${seg++}`} style={{ color: tokens.editorSyntaxString }}>
          {token}
        </span>
      );
    } else if (/^\d/.test(token)) {
      parts.push(
        <span key={`${lineIdx}-${seg++}`} style={{ color: tokens.editorSyntaxNumber }}>
          {token}
        </span>
      );
    } else if (PY_KEYWORDS.has(token)) {
      parts.push(
        <span key={`${lineIdx}-${seg++}`} style={{ color: tokens.editorSyntaxKeyword, fontWeight: 600 }}>
          {token}
        </span>
      );
    } else {
      parts.push(token);
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < codePart.length) {
    parts.push(codePart.slice(lastIndex));
  }
  if (commentPart) {
    parts.push(
      <span key={`${lineIdx}-c`} style={{ color: tokens.editorSyntaxComment, fontStyle: 'italic' }}>
        {commentPart}
      </span>
    );
  }
  return parts;
}

interface EditorProps {
  code: string;
  onChange: (newCode: string) => void;
  activeLine?: number;
  errorLine?: number;
  onRun: () => void;
  onStop?: () => void;
  onClear: () => void;
  onReset: () => void;
  onLoadPreset: (presetKey: string) => void;
  currentPreset?: string;
  language: 'python' | 'java';
  isRunning: boolean;
  isExecuting?: boolean;
  executionStatus?: 'idle' | 'running' | 'completed' | 'failed';
  stdin?: string;
  onStdinChange?: (val: string) => void;
  theme?: string;
  showVisualizer?: boolean;
  onToggleVisualizer?: () => void;
  hasVisualizerData?: boolean;
}

export const Editor: React.FC<EditorProps> = ({
  code,
  onChange,
  activeLine,
  errorLine,
  onRun,
  onStop,
  onClear,
  onReset,
  onLoadPreset,
  currentPreset = 'graph_bfs',
  language,
  isRunning,
  isExecuting = false,
  executionStatus = 'idle',
  stdin = '',
  onStdinChange,
  theme = 'dark',
  showVisualizer = false,
  onToggleVisualizer,
  hasVisualizerData = false
}) => {
  const [copied, setCopied] = useState(false);
  const [showStdin, setShowStdin] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);

  const { displayTheme } = useVihangaTheme();
  const themeTokens = displayTheme.tokens;

  const isDark = theme === 'dark';
  const lines = code.split('\n');

  const highlightedLines = useMemo(
    () => lines.map((line, i) => renderHighlightedLine(line, themeTokens, i)),
    [code, themeTokens]
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={`flex flex-col h-full rounded-2xl overflow-hidden border shadow-sm transition-colors ${
        isDark 
          ? 'bg-[#0E1526] border-slate-800/90 text-slate-100' 
          : 'bg-white border-slate-200 text-slate-900 shadow-slate-200/60'
      }`}
      style={{
        backgroundColor: themeTokens.editorBg,
        borderColor: themeTokens.border,
        color: themeTokens.editorText
      }}
    >
      {/* Editor Header Toolbar */}
      <div className={`flex flex-wrap items-center justify-between px-4 py-2.5 border-b text-xs select-none gap-2 ${
        isDark ? 'bg-[#0B0F19] border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
      }`}>
        {/* Left: Window Dots & File Title */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          </div>

          <div className="flex items-center gap-1.5 font-mono font-bold text-xs">
            <Code className="w-3.5 h-3.5 text-indigo-500" />
            <span>main.{language === 'python' ? 'py' : 'java'}</span>
          </div>
          
          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
            isDark ? 'bg-slate-800/80 text-cyan-400 border-slate-700' : 'bg-slate-200 text-indigo-700 border-slate-300'
          }`}>
            {language.toUpperCase()}
          </span>

          {/* Execution Status Badge */}
          {executionStatus === 'running' && (
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-500/15 text-amber-500 border border-amber-500/30 text-[10px] font-mono font-bold animate-pulse">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
              Executing...
            </span>
          )}
          {executionStatus === 'completed' && (
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold">
              Ready
            </span>
          )}
          {executionStatus === 'failed' && (
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-500/15 text-rose-500 border border-rose-500/30 text-[10px] font-mono font-bold">
              Error
            </span>
          )}
        </div>

        {/* Right: Presets, Stdin Toggle, Secondary Actions, and Primary RUN */}
        <div className="flex items-center gap-2">
          {/* Preset Selector */}
          <select
            value={currentPreset}
            onChange={(e) => onLoadPreset(e.target.value)}
            className={`border rounded-lg px-2.5 py-1 text-xs font-medium focus:outline-none focus:border-sky-500 font-mono ${
              isDark 
                ? 'bg-slate-900 border-slate-700 text-slate-200' 
                : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            <optgroup label="Arrays & Matrices">
              <option value="array_ops">3D Array: Append, Insert &amp; Update</option>
              <option value="matrix_2d">3D Matrix: 2D Grid Traversal &amp; Update</option>
            </optgroup>
            <optgroup label="Linked Lists">
              <option value="singly_linkedlist">3D Singly Linked List (Next Pointers)</option>
              <option value="doubly_linkedlist">3D Doubly Linked List (Next &amp; Prev)</option>
              <option value="circular_linkedlist">3D Circular Linked List (Loop Ring)</option>
            </optgroup>
            <optgroup label="Stacks & Queues">
              <option value="stack">3D Stack: Push, Peek &amp; Pop (LIFO)</option>
              <option value="queue">3D Queue: Enqueue &amp; Dequeue (FIFO)</option>
              <option value="circular_queue">3D Circular Queue (Ring Buffer)</option>
            </optgroup>
            <optgroup label="Trees, Heaps & Hash Tables">
              <option value="binary_tree">3D Binary Search Tree (BST Insert &amp; Search)</option>
              <option value="avl_tree">3D AVL Tree (Self-Balancing Rotation)</option>
              <option value="min_heap">3D Min Heap (Insert &amp; Extract Min)</option>
              <option value="hash_table">3D Hash Table (Buckets &amp; Collision Chaining)</option>
            </optgroup>
            <optgroup label="Graphs">
              <option value="graph_bfs">3D Graph: BFS Traversal (Queue)</option>
              <option value="graph_dfs">3D Graph: DFS Traversal (Stack/Backtracking)</option>
              <option value="graph_dijkstra">3D Graph: Shortest Path (Dijkstra)</option>
              <option value="graph_creation">3D Graph: Dynamic Construction</option>
              <option value="graph">3D Graph: Adjacency Network</option>
            </optgroup>
            <optgroup label="Sorting & Searching">
              <option value="array_sort">Sorting: Bubble Sort</option>
              <option value="selection_sort">Sorting: Selection Sort</option>
              <option value="insertion_sort">Sorting: Insertion Sort</option>
              <option value="mergesort">Sorting: Merge Sort</option>
              <option value="quick_sort">Sorting: Quick Sort</option>
              <option value="heap_sort">Sorting: Heap Sort</option>
              <option value="linear_search">Searching: Linear Search</option>
              <option value="binarysearch">Searching: Binary Search</option>
            </optgroup>
            <optgroup label="General Python & Diagnostics">
              <option value="custom">Scratchpad (Custom Code)</option>
              <option value="math_calc">Calculations (Variables &amp; Math)</option>
              <option value="pattern_triangle">Pattern (Star Triangle)</option>
              <option value="pattern_pyramid">Pattern (Pyramid)</option>
              <option value="recursion">Recursion (Call Stack)</option>
              <option value="string_ops">String Manipulation</option>
              <option value="error_demo">Error Diagnostic Demo</option>
            </optgroup>
          </select>

          {/* Stdin Drawer Toggle */}
          <button
            onClick={() => setShowStdin(!showStdin)}
            className={`px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1 font-mono transition-all ${
              showStdin || stdin
                ? (isDark ? 'bg-indigo-600/30 border-indigo-500 text-cyan-300 font-bold' : 'bg-indigo-50 border-indigo-300 text-indigo-700 font-bold')
                : (isDark ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200')
            }`}
            title="Toggle Standard Input (stdin)"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>STDIN</span>
          </button>

          {/* Copy Code */}
          <button
            onClick={handleCopy}
            className={`p-1.5 rounded-lg border text-xs transition-all ${
              isDark 
                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800' 
                : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
            }`}
            title="Copy Code"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {/* Clear Code */}
          <button
            onClick={onClear}
            className={`p-1.5 rounded-lg border text-xs transition-all ${
              isDark 
                ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-rose-400 hover:bg-slate-800' 
                : 'bg-slate-100 border-slate-300 text-slate-600 hover:text-rose-600 hover:bg-slate-200'
            }`}
            title="Clear Code"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Visualizer Panel Toggle */}
          {onToggleVisualizer && (
            <button
              onClick={onToggleVisualizer}
              className={`px-3 py-1 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                showVisualizer
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                  : (isDark 
                      ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' 
                      : 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200')
              }`}
              title="Toggle Visualizer Panel"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">{showVisualizer ? 'Hide Visualizer' : 'Visualizer'}</span>
              {hasVisualizerData && !showVisualizer && (
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
              )}
            </button>
          )}

          {/* Primary Action Button: RUN (Rectangular, professional) vs Danger: STOP */}
          {isExecuting ? (
            <button
              onClick={onStop}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-sm transition-all"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              onClick={onRun}
              className="flex items-center gap-1.5 px-5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-sm hover:scale-[1.01] active:scale-[0.99] transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Run Code
            </button>
          )}
        </div>
      </div>

      {/* Optional STDIN Drawer */}
      {showStdin && onStdinChange && (
        <div className={`px-4 py-2 flex items-center gap-3 border-b ${
          isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-800'
        }`}>
          <span className="text-[11px] font-mono text-cyan-500 font-bold whitespace-nowrap flex items-center gap-1">
            <Terminal className="w-3 h-3" />
            Standard Input (stdin for input()):
          </span>
          <input
            type="text"
            value={stdin}
            onChange={(e) => onStdinChange(e.target.value)}
            placeholder="e.g. Rahul (passed when input() is executed)"
            className={`flex-1 border rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:border-indigo-500 ${
              isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-900'
            }`}
          />
        </div>
      )}

      {/* Editor Body with JetBrains Mono Typography & Comfortable Line Height */}
      <div className="relative flex-1 flex overflow-hidden font-mono text-sm min-h-[320px]">
        {/* Line Numbers */}
        <div className={`w-12 py-3 border-r text-right pr-3 select-none text-xs leading-[26px] font-mono ${
          isDark ? 'bg-[#090D17] border-slate-800 text-slate-600' : 'bg-slate-50 border-slate-200 text-slate-400 font-medium'
        }`}>
          {lines.map((_, i) => {
            const lineNum = i + 1;
            const isActive = activeLine === lineNum;
            const isError = errorLine === lineNum;
            return (
              <div 
                key={i} 
                className={`transition-colors flex items-center justify-end gap-1 ${
                  isError ? 'text-rose-500 font-bold' : isActive ? 'text-cyan-400 font-bold' : ''
                }`}
              >
                {isError && <AlertTriangle className="w-2.5 h-2.5 text-rose-500 inline" />}
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Code TextArea with Syntax Highlighting Overlay */}
        <div
          className="relative flex-1 overflow-hidden"
          style={{ backgroundColor: themeTokens.editorBg }}
        >
          {/* Currently Executing Line Subtle Highlight */}
          {activeLine && (
            <div
              className={`absolute left-0 right-0 pointer-events-none transition-all duration-200 border-l-4 ${
                isDark ? 'bg-indigo-500/15 border-cyan-400' : 'bg-indigo-500/10 border-indigo-600'
              }`}
              style={{
                top: `${(activeLine - 1) * 26 + 12}px`,
                height: '26px'
              }}
            />
          )}

          {/* Error Line Highlight */}
          {errorLine && (
            <div
              className={`absolute left-0 right-0 pointer-events-none border-l-4 ${
                isDark ? 'bg-rose-500/20 border-rose-500' : 'bg-rose-500/15 border-rose-600'
              }`}
              style={{
                top: `${(errorLine - 1) * 26 + 12}px`,
                height: '26px'
              }}
            />
          )}

          {/* Syntax Highlighted Pre Layer */}
          <pre
            ref={preRef}
            aria-hidden="true"
            className="absolute inset-0 m-0 p-3 overflow-hidden pointer-events-none font-mono text-sm leading-[26px] whitespace-pre"
            style={{
              tabSize: 4,
              color: themeTokens.editorText
            }}
          >
            {highlightedLines.map((node, i) => (
              <div key={i} className="leading-[26px]">
                {node}
              </div>
            ))}
          </pre>

          <textarea
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onScroll={(e) => {
              if (preRef.current) {
                preRef.current.scrollTop = e.currentTarget.scrollTop;
                preRef.current.scrollLeft = e.currentTarget.scrollLeft;
              }
            }}
            spellCheck={false}
            className="relative z-10 w-full h-full p-3 bg-transparent resize-none outline-none font-mono text-sm leading-[26px] whitespace-pre overflow-auto"
            style={{
              tabSize: 4,
              color: 'transparent',
              caretColor: themeTokens.editorText
            }}
            placeholder="# Write your Python code here..."
          />
        </div>
      </div>

      {/* Editor Status Bar */}
      <div className={`flex items-center justify-between px-4 py-2 border-t text-[11px] font-mono ${
        isDark ? 'bg-[#090D17] border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
      }`}>
        <div className="flex items-center gap-3">
          <span>Lines: {lines.length}</span>
          <span>Chars: {code.length}</span>
          {activeLine && (
            <span className="text-cyan-400 font-bold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
              Tracing Line: {activeLine}
            </span>
          )}
        </div>
        <div className="text-slate-500">
          UTF-8 | JetBrains Mono | Python 3 Subprocess
        </div>
      </div>
    </div>
  );
};
