import React from 'react';
import { 
  Play, 
  Sparkles, 
  ArrowRight,
  Layers,
  Music,
  Network,
  Search,
  GitMerge,
  Repeat,
  Link2,
  Box
} from 'lucide-react';
import { DSATopic } from '../types/events';

interface TheoryCardProps {
  topic: DSATopic;
  onLaunchStudio: (topic: DSATopic) => void;
  theme?: string;
}

const renderTopicIcon = (iconKey: string) => {
  switch (iconKey) {
    case 'layers': return <Layers className="w-4 h-4 text-cyan-500" />;
    case 'music': return <Music className="w-4 h-4 text-emerald-500" />;
    case 'network': return <Network className="w-4 h-4 text-indigo-500" />;
    case 'search': return <Search className="w-4 h-4 text-amber-500" />;
    case 'git-merge': return <GitMerge className="w-4 h-4 text-rose-500" />;
    case 'repeat': return <Repeat className="w-4 h-4 text-cyan-500" />;
    case 'link': return <Link2 className="w-4 h-4 text-emerald-500" />;
    default: return <Box className="w-4 h-4 text-indigo-500" />;
  }
};

export const TheoryCard: React.FC<TheoryCardProps> = ({ topic, onLaunchStudio, theme = 'dark' }) => {
  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col rounded-2xl p-5 border transition-all duration-300 shadow-sm hover:shadow-md backdrop-blur-md group ${
      isDark 
        ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-100' 
        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-900 shadow-slate-200/60'
    }`}>
      {/* Analogy Badge & Title */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <div className={`w-7 h-7 rounded-lg border flex items-center justify-center ${
              isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}>
              {renderTopicIcon(topic.analogyIcon)}
            </div>
            <h3 className={`text-base font-bold transition-colors ${
              isDark ? 'text-slate-100 group-hover:text-cyan-400' : 'text-slate-900 group-hover:text-indigo-600'
            }`}>
              {topic.title}
            </h3>
          </div>
          <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
            isDark ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-indigo-50 text-indigo-700 border-indigo-200'
          }`}>
            {topic.category}
          </span>
        </div>

        <button
          onClick={() => onLaunchStudio(topic)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm transition-all"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Launch 3D</span>
        </button>
      </div>

      {/* Real-World Analogy Highlight Box */}
      <div className={`mb-4 p-3.5 rounded-lg border text-xs ${
        isDark 
          ? 'bg-slate-950/70 border-slate-800 text-slate-200' 
          : 'bg-indigo-50/70 border-indigo-200 text-slate-800'
      }`}>
        <div className={`flex items-center gap-1.5 font-bold mb-1 font-mono text-[11px] ${
          isDark ? 'text-cyan-400' : 'text-indigo-700'
        }`}>
          <Sparkles className="w-3.5 h-3.5" />
          <span>REAL-WORLD ANALOGY: {topic.analogyTitle}</span>
        </div>
        <p className="leading-relaxed">{topic.analogyDesc}</p>
      </div>

      {/* Definition & Why It Exists */}
      <div className="space-y-2.5 text-xs mb-4 flex-1">
        <div>
          <span className={`font-bold font-mono text-[10px] uppercase ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Definition:
          </span>
          <p className={`mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-800 font-medium'}`}>
            {topic.definition}
          </p>
        </div>

        <div>
          <span className={`font-bold font-mono text-[10px] uppercase ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Why It Exists:
          </span>
          <p className={`mt-0.5 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
            {topic.whyItExists}
          </p>
        </div>
      </div>

      {/* Code Snippet Preview */}
      <div className={`rounded-xl p-3 border font-mono text-[11px] mb-4 overflow-x-auto max-h-28 ${
        isDark 
          ? 'bg-slate-950 border-slate-800 text-cyan-300' 
          : 'bg-slate-50 border-slate-200 text-indigo-900 font-semibold'
      }`}>
        <pre>{topic.sampleCode}</pre>
      </div>

      {/* Footer Complexity & Action */}
      <div className={`flex items-center justify-between pt-3 border-t text-[11px] font-mono ${
        isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'
      }`}>
        <div className="flex items-center gap-3">
          <span>Time: <strong className={isDark ? 'text-emerald-400' : 'text-emerald-700'}>{topic.complexity.time}</strong></span>
          <span>Space: <strong className={isDark ? 'text-purple-400' : 'text-purple-700'}>{topic.complexity.space}</strong></span>
        </div>

        <button
          onClick={() => onLaunchStudio(topic)}
          className={`flex items-center gap-1 font-semibold group-hover:translate-x-0.5 transition-all ${
            isDark ? 'text-cyan-400 hover:text-cyan-300' : 'text-indigo-600 hover:text-indigo-800'
          }`}
        >
          <span>Visual Studio</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
