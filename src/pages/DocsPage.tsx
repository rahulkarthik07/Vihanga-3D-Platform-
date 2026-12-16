import React, { useState } from 'react';
import { Search, BookOpen, Hash, Check } from 'lucide-react';
import siteSections from '../../site_data.json';

interface DocsPageProps {
  theme?: string;
}

export const DocsPage: React.FC<DocsPageProps> = ({ theme = 'dark' }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isDark = theme === 'dark';

  const categories = ['All', ...Array.from(new Set(siteSections.map((s: any) => s.category || 'General')))];

  const filteredSections = siteSections.filter((s: any) => {
    const matchesCategory = selectedCategory === 'All' || s.category === selectedCategory;
    const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.items.some((item: any) => item.plain && item.plain.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleCopyLink = (secId: string) => {
    const url = `${window.location.origin}#${secId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(secId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex flex-col gap-6 py-8 px-4 sm:px-8 max-w-7xl mx-auto z-10 relative">
      {/* Header */}
      <div className="text-center space-y-3 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-indigo-500/10 border border-indigo-500/30 text-indigo-500 font-mono font-bold text-xs">
          <BookOpen className="w-3.5 h-3.5" />
          MASTER TECHNICAL SPECIFICATION DOCUMENTATION
        </div>
        <h1 className={`text-3xl sm:text-5xl font-extrabold font-sans ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Complete Platform Specifications
        </h1>
        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          All 92 sections, AST execution pipelines, polyglot architecture, limitation matrices, and verification status.
        </p>
      </div>

      {/* Search & Category Filter */}
      <div className={`flex flex-col md:flex-row gap-4 items-center justify-between p-4 rounded-2xl border backdrop-blur-xl ${
        isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search across all 92 sections, keywords, AST events, or limitations..."
            className={`w-full rounded-xl pl-10 pr-4 py-2 text-xs border focus:outline-none focus:border-indigo-500 ${
              isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-900'
            }`}
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1 text-xs">
          {categories.slice(0, 5).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-all ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white font-bold shadow-sm'
                  : (isDark ? 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300')
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Sections List */}
      <div className="space-y-6">
        {filteredSections.map((sec: any) => (
          <div
            key={sec.id}
            id={sec.id}
            className={`rounded-2xl p-6 border transition-all shadow-md ${
              isDark 
                ? 'bg-slate-900/70 border-slate-800/80 hover:border-slate-700 text-slate-300' 
                : 'bg-white border-slate-200 hover:border-slate-400 text-slate-800'
            }`}
          >
            <div className={`flex items-center justify-between pb-3 mb-4 border-b ${
              isDark ? 'border-slate-800' : 'border-slate-200'
            }`}>
              <div className="flex items-center gap-3">
                <span className={`px-2.5 py-1 rounded-md font-mono font-bold text-xs border ${
                  isDark ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}>
                  {sec.number > 0 ? `SECTION ${sec.number}` : 'OVERVIEW'}
                </span>
                <h2 className={`text-xl font-bold font-sans ${isDark ? 'text-white' : 'text-slate-900'}`}>{sec.title}</h2>
              </div>
              <button
                onClick={() => handleCopyLink(sec.id)}
                className={`p-1.5 rounded-lg text-xs flex items-center gap-1 ${
                  isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
                title="Copy section link"
              >
                {copiedId === sec.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Hash className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Section Content Items */}
            <div className="space-y-3 text-xs leading-relaxed font-sans">
              {sec.items.map((item: any, idx: number) => {
                if (item.type === 'bullet') {
                  return (
                    <div key={idx} className="flex items-start gap-2 pl-2">
                      <span className="text-cyan-500 mt-1 font-bold">•</span>
                      <span dangerouslySetInnerHTML={{ __html: item.html }} />
                    </div>
                  );
                } else if (item.type === 'callout') {
                  return (
                    <div key={idx} className={`p-3.5 rounded-xl border-l-4 ${
                      isDark ? 'bg-amber-500/10 border-amber-500 text-amber-200' : 'bg-amber-50 border-amber-500 text-amber-900'
                    }`}>
                      <div dangerouslySetInnerHTML={{ __html: item.html }} />
                    </div>
                  );
                } else if (item.type === 'code') {
                  return (
                    <div key={idx} className={`p-3 rounded-xl border font-mono text-[11px] overflow-x-auto ${
                      isDark ? 'bg-slate-950 border-slate-800 text-cyan-300' : 'bg-slate-50 border-slate-200 text-indigo-900 font-semibold'
                    }`}>
                      <pre dangerouslySetInnerHTML={{ __html: item.html }} />
                    </div>
                  );
                } else if (item.type === 'table') {
                  return (
                    <div key={idx} className={`overflow-x-auto my-3 rounded-xl border ${
                      isDark ? 'border-slate-800' : 'border-slate-200'
                    }`}>
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className={`border-b ${
                            isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-900'
                          }`}>
                            {item.rows[0]?.map((col: string, cIdx: number) => (
                              <th key={cIdx} className="p-3 font-bold" dangerouslySetInnerHTML={{ __html: col }} />
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {item.rows.slice(1).map((row: string[], rIdx: number) => (
                            <tr key={rIdx} className={`border-b ${
                              isDark ? 'border-slate-800/60 hover:bg-slate-950/40' : 'border-slate-200 hover:bg-slate-50'
                            }`}>
                              {row.map((col: string, cIdx: number) => (
                                <td key={cIdx} className="p-3" dangerouslySetInnerHTML={{ __html: col }} />
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                } else {
                  return (
                    <p key={idx} dangerouslySetInnerHTML={{ __html: item.html }} />
                  );
                }
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
