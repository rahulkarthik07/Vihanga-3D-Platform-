import React from 'react';
import { Play, BookOpen, Cpu, Sparkles, CheckCircle, Terminal } from 'lucide-react';
import { ThreeCanvas } from '../visualization/ThreeCanvas';
import { executeCode } from '../execution/engine';

interface HomePageProps {
  onStartCoding: (preset?: string) => void;
  onExploreDSA: () => void;
  theme: string;
}

export const HomePage: React.FC<HomePageProps> = ({ onStartCoding, onExploreDSA, theme }) => {
  const isDark = theme === 'dark';
  const heroCode = `stack = []\nstack.append(10)\nstack.append(20)\nstack.pop()`;
  const heroExecution = executeCode(heroCode);
  const [heroStepIdx, setHeroStepIdx] = React.useState(1);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setHeroStepIdx((prev) => (prev + 1) % heroExecution.steps.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [heroExecution.steps.length]);

  return (
    <div className="flex flex-col gap-14 py-8 px-4 sm:px-8 max-w-7xl mx-auto z-10 relative">
      {/* Hero Section */}
      <section className="flex flex-col lg:flex-row items-center justify-between gap-12 pt-4">
        <div className="flex-1 space-y-6 text-left">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-md border font-mono font-bold text-xs ${
            isDark 
              ? 'bg-indigo-500/10 border-indigo-500/30 text-cyan-400' 
              : 'bg-indigo-50 border-indigo-200 text-indigo-700'
          }`}>
            <Terminal className="w-3.5 h-3.5" />
            INTERACTIVE PROGRAMMING ENVIRONMENT
          </div>

          <h1 className={`text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight font-sans ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Write Code. <br />
            <span className={isDark ? "text-cyan-400" : "text-indigo-600"}>
              Watch It Come Alive.
            </span>
          </h1>

          <p className={`text-base sm:text-lg leading-relaxed max-w-xl ${
            isDark ? 'text-slate-300' : 'text-slate-700 font-medium'
          }`}>
            An interactive programming environment where students write real Python code, observe exact execution output, and visually inspect algorithms and data structures when useful.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              onClick={() => onStartCoding('graph_bfs')}
              className="flex items-center gap-2.5 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-sm transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Coding
            </button>

            <button
              onClick={onExploreDSA}
              className={`flex items-center gap-2.5 px-6 py-3 rounded-lg border font-bold text-sm transition-all ${
                isDark 
                  ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200' 
                  : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800 shadow-sm'
              }`}
            >
              <BookOpen className="w-4 h-4 text-cyan-500" />
              Explore DSA
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-3 text-xs font-mono text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span>Real Python Execution</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span>Standard Input & Output</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-500" />
              <span>Optional Visualizer</span>
            </div>
          </div>
        </div>

        {/* Live Hero Split Screen Preview */}
        <div className="flex-1 w-full max-w-xl">
          <div className={`relative rounded-2xl p-4 shadow-xl border backdrop-blur-xl ${
            isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-white border-slate-200 shadow-slate-200'
          }`}>
            <div className={`flex items-center justify-between pb-3 mb-3 border-b text-xs ${
              isDark ? 'border-slate-800' : 'border-slate-200'
            }`}>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                <span className="font-mono font-bold ml-2">demo_stack.py</span>
              </div>
              <span className={`font-mono text-[10px] px-2 py-0.5 rounded-md border font-bold ${
                isDark ? 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' : 'text-indigo-700 bg-indigo-50 border-indigo-200'
              }`}>
                LIVE EXECUTION
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-64">
              {/* Left Code Editor Preview */}
              <div className={`rounded-xl p-3 font-mono text-xs flex flex-col justify-center space-y-1.5 border ${
                isDark ? 'bg-slate-900/80 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}>
                {heroCode.split('\n').map((line, i) => (
                  <div
                    key={i}
                    className={`px-2 py-1 rounded transition-colors ${
                      heroExecution.steps[heroStepIdx]?.line === i + 1
                        ? (isDark ? 'bg-cyan-500/20 text-cyan-300 font-bold border-l-2 border-cyan-400' : 'bg-indigo-100 text-indigo-900 font-bold border-l-2 border-indigo-600')
                        : 'text-slate-400'
                    }`}
                  >
                    {line}
                  </div>
                ))}
              </div>

              {/* Right 3D Visualizer Canvas */}
              <div className={`rounded-xl overflow-hidden border relative ${
                isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-100'
              }`}>
                <ThreeCanvas
                  currentStep={heroExecution.steps[heroStepIdx]}
                  is3D={true}
                  theme={theme}
                />
              </div>
            </div>

            <div className={`mt-3 pt-2 border-t flex items-center justify-between text-[11px] font-mono ${
              isDark ? 'border-slate-800/80 text-slate-400' : 'border-slate-200 text-slate-600'
            }`}>
              <span className="text-cyan-600 dark:text-cyan-400 font-semibold">
                Event: {heroExecution.steps[heroStepIdx]?.event.type}
              </span>
              <span>Step {heroStepIdx + 1} of {heroExecution.steps.length}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Core Principle Flow */}
      <section className={`rounded-2xl p-8 border backdrop-blur-xl text-center space-y-6 shadow-sm ${
        isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200 shadow-slate-200/50'
      }`}>
        <div className={`inline-block px-3 py-1 rounded-md text-xs font-mono font-bold border ${
          isDark ? 'bg-indigo-500/10 text-cyan-400 border-indigo-500/20' : 'bg-indigo-50 text-indigo-700 border-indigo-200'
        }`}>
          CORE PRODUCT PRINCIPLE
        </div>
        <h2 className={`text-2xl sm:text-3xl font-extrabold font-sans ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Write Code. Run. Show Actual Output. Visualize When Useful.
        </h2>
        <p className={`max-w-2xl mx-auto text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Every result originates directly from real execution events. Execution is mandatory, while visualization appears dynamically when meaningful data structures or algorithms are detected.
        </p>

        {/* Step Flow Pipeline */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 pt-4 font-mono text-xs">
          <div className={`p-3 rounded-lg border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className="text-indigo-500 font-bold block mb-1">01. WRITE</span>
            <span className="text-slate-600 dark:text-slate-300 text-[11px]">Python in Clean IDE</span>
          </div>
          <div className={`p-3 rounded-lg border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className="text-indigo-500 font-bold block mb-1">02. INPUT</span>
            <span className="text-slate-600 dark:text-slate-300 text-[11px]">Interactive Stdin</span>
          </div>
          <div className={`p-3 rounded-lg border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className="text-cyan-500 font-bold block mb-1">03. EXECUTE</span>
            <span className="text-slate-600 dark:text-slate-300 text-[11px]">Real Python Runtime</span>
          </div>
          <div className={`p-3 rounded-lg border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className="text-cyan-500 font-bold block mb-1">04. OUTPUT</span>
            <span className="text-slate-600 dark:text-slate-300 text-[11px]">Exact Stdout & Time</span>
          </div>
          <div className={`p-3 rounded-lg border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className="text-emerald-500 font-bold block mb-1">05. DETECT</span>
            <span className="text-slate-600 dark:text-slate-300 text-[11px]">Graphs, Stacks, Arrays</span>
          </div>
          <div className={`p-3 rounded-lg border ${isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className="text-emerald-500 font-bold block mb-1">06. VISUALIZE</span>
            <span className="text-slate-600 dark:text-slate-300 text-[11px]">Dynamic 3D Models</span>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`p-6 rounded-2xl border transition-all space-y-3 ${
          isDark ? 'bg-slate-900/60 border-slate-800/80 hover:border-indigo-500/40' : 'bg-white border-slate-200 hover:border-indigo-400 shadow-sm'
        }`}>
          <div className="w-10 h-10 rounded-lg bg-indigo-500/20 text-indigo-500 flex items-center justify-center font-bold">
            <Cpu className="w-5 h-5" />
          </div>
          <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Real Custom Code Execution</h3>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Every Run executes your exact code in a real isolated runtime environment with live standard input and genuine formatting.
          </p>
        </div>

        <div className={`p-6 rounded-2xl border transition-all space-y-3 ${
          isDark ? 'bg-slate-900/60 border-slate-800/80 hover:border-cyan-500/40' : 'bg-white border-slate-200 hover:border-cyan-400 shadow-sm'
        }`}>
          <div className="w-10 h-10 rounded-lg bg-cyan-500/20 text-cyan-500 flex items-center justify-center font-bold">
            <BookOpen className="w-5 h-5" />
          </div>
          <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Intuitive Theory & Analogies</h3>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Connect complex DSA concepts to intuition: playlists for FIFO queues, browser back button for LIFO stacks, train coaches for linked lists.
          </p>
        </div>

        <div className={`p-6 rounded-2xl border transition-all space-y-3 ${
          isDark ? 'bg-slate-900/60 border-slate-800/80 hover:border-emerald-500/40' : 'bg-white border-slate-200 hover:border-emerald-400 shadow-sm'
        }`}>
          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-500 flex items-center justify-center font-bold">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Optional Dynamic 3D Models</h3>
          <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            When you define graphs, stacks, queues, or arrays, Vihanga can dynamically render 3D physical models directly from your active variables.
          </p>
        </div>
      </section>
    </div>
  );
};
