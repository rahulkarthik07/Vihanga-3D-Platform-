import React, { useState, useEffect } from 'react';
import { Box, Play } from 'lucide-react';
import { ThreeCanvas } from '../visualization/ThreeCanvas';
import { executeCodeAsync } from '../execution/engine';
import { ExecutionSession } from '../types/events';
import { DEFAULT_PRESETS } from './CodeStudioPage';

interface VisualizationsPageProps {
  onOpenStudio: (preset: string) => void;
  theme: string;
}

const GALLERY_PRESETS = [
  {
    id: 'array_ops',
    title: '3D Array & Index Blocks',
    type: 'Data Structure',
    desc: '1D array blocks with element values, indices, length, append, insert, and update animations.',
    code: DEFAULT_PRESETS.array_ops
  },
  {
    id: 'matrix_2d',
    title: '3D Multidimensional Matrix (2D)',
    type: 'Data Structure',
    desc: '2D row-column grid of 3D blocks with [r][c] coordinate badges and live cell updates.',
    code: DEFAULT_PRESETS.matrix_2d
  },
  {
    id: 'singly_linkedlist',
    title: '3D Singly Linked List',
    type: 'Data Structure',
    desc: 'Heap-allocated nodes connected by directional next pointers with Head, Tail, and None terminal.',
    code: DEFAULT_PRESETS.singly_linkedlist
  },
  {
    id: 'doubly_linkedlist',
    title: '3D Doubly Linked List',
    type: 'Data Structure',
    desc: 'Bidirectional nodes with distinct forward (next) and backward (prev) pointer arrows and node deletion.',
    code: DEFAULT_PRESETS.doubly_linkedlist
  },
  {
    id: 'circular_linkedlist',
    title: '3D Circular Linked List',
    type: 'Data Structure',
    desc: 'Displays the curved 3D circular return link connecting the tail node back to the head node.',
    code: DEFAULT_PRESETS.circular_linkedlist
  },
  {
    id: 'stack',
    title: '3D Stack (LIFO)',
    type: 'Data Structure',
    desc: 'Vertical 3D chamber supporting push, pop, peek, is_empty, and is_full state indicators.',
    code: DEFAULT_PRESETS.stack
  },
  {
    id: 'circular_queue',
    title: '3D Queue & Circular Ring Buffer',
    type: 'Data Structure',
    desc: 'Supports both linear FIFO conveyor and 3D circular ring buffer with front and rear pointers.',
    code: DEFAULT_PRESETS.circular_queue
  },
  {
    id: 'binary_tree',
    title: '3D Binary Search Tree (BST)',
    type: 'Data Structure',
    desc: 'Hierarchical 3D tree nodes with parent-child branches and animated search path highlighting.',
    code: DEFAULT_PRESETS.binary_tree
  },
  {
    id: 'avl_tree',
    title: '3D AVL Self-Balancing Tree',
    type: 'Data Structure',
    desc: 'Tracks node height and balance factor (BF) and animates tree rotations during rebalancing.',
    code: DEFAULT_PRESETS.avl_tree
  },
  {
    id: 'min_heap',
    title: '3D Min/Max Heap (Tree + Array)',
    type: 'Data Structure',
    desc: 'Synchronized 3D binary heap tree and underlying array bar showing heap push, pop, and sift swaps.',
    code: DEFAULT_PRESETS.min_heap
  },
  {
    id: 'hash_table',
    title: '3D Hash Table & Collision Chains',
    type: 'Data Structure',
    desc: '3D hash bucket slots with linked collision chains extending horizontally on key insertions.',
    code: DEFAULT_PRESETS.hash_table
  },
  {
    id: 'graph_bfs',
    title: '3D Graph BFS & Dijkstra',
    type: 'Algorithm',
    desc: 'Interactive 3D graph supporting directed/undirected weighted edges, BFS queue, DFS stack, and Dijkstra.',
    code: DEFAULT_PRESETS.graph_bfs
  }
];

export const VisualizationsPage: React.FC<VisualizationsPageProps> = ({ onOpenStudio, theme = 'dark' }) => {
  const [selectedGalleryItem, setSelectedGalleryItem] = useState(GALLERY_PRESETS[0]);
  const [previewSession, setPreviewSession] = useState<ExecutionSession | null>(null);
  const isDark = theme === 'dark';

  useEffect(() => {
    let active = true;
    executeCodeAsync(selectedGalleryItem.code, 'python').then(session => {
      if (active) setPreviewSession(session);
    });
    return () => { active = false; };
  }, [selectedGalleryItem]);

  const previewStep = previewSession?.steps[Math.max(0, (previewSession.steps.length || 1) - 1)];

  return (
    <div className="flex flex-col gap-8 py-8 px-4 sm:px-8 max-w-7xl mx-auto z-10 relative">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-500 dark:text-cyan-400 text-xs font-mono font-bold">
          <Box className="w-3.5 h-3.5" />
          UNIVERSAL 3D RENDERING LABORATORY
        </div>
        <h1 className={`text-3xl sm:text-5xl font-extrabold font-sans ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Interactive Visualization Gallery
        </h1>
        <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Every 3D model below is generated from real Python execution events. Click any structure to preview or launch it in Code Studio.
        </p>
      </div>

      {/* Featured Interactive Preview */}
      <div className={`grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl p-6 border shadow-xl backdrop-blur-xl ${
        isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-slate-300'
      }`}>
        <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">
          <div>
            <span className={`text-[11px] font-mono px-2.5 py-1 rounded font-bold border ${
              isDark ? 'bg-sky-500/20 text-sky-300 border-sky-500/30' : 'bg-sky-50 text-sky-700 border-sky-200'
            }`}>
              {selectedGalleryItem.type}
            </span>
            <h2 className={`text-2xl font-bold mt-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {selectedGalleryItem.title}
            </h2>
            <p className={`text-xs mt-2 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              {selectedGalleryItem.desc}
            </p>
          </div>

          <div className={`p-3 rounded-lg border font-mono text-[11px] max-h-40 overflow-y-auto ${
            isDark ? 'bg-slate-950 border-slate-800 text-cyan-300' : 'bg-slate-50 border-slate-200 text-slate-900 font-semibold'
          }`}>
            <pre>{selectedGalleryItem.code}</pre>
          </div>

          <button
            onClick={() => onOpenStudio(selectedGalleryItem.id)}
            className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-sm transition-all"
          >
            <Play className="w-4 h-4 fill-current" />
            Launch in Code Studio
          </button>
        </div>

        <div className={`lg:col-span-8 h-[400px] rounded-xl overflow-hidden border relative ${
          isDark ? 'border-slate-800 bg-slate-950' : 'border-slate-300 bg-slate-100'
        }`}>
          <ThreeCanvas
            currentStep={previewStep}
            detectedStructure={previewSession?.detectedStructure}
            is3D={true}
            theme={theme}
          />
        </div>
      </div>

      {/* Gallery Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {GALLERY_PRESETS.map((item) => (
          <div
            key={item.id}
            onClick={() => setSelectedGalleryItem(item)}
            className={`cursor-pointer p-4 rounded-xl border transition-all duration-200 backdrop-blur-md ${
              selectedGalleryItem.id === item.id
                ? (isDark ? 'bg-slate-900 border-cyan-400 shadow-md shadow-cyan-500/10' : 'bg-sky-50/80 border-sky-500 shadow-sm')
                : (isDark ? 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900' : 'bg-white border-slate-200 hover:border-slate-400 shadow-sm')
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}>
                {item.type}
              </span>
              {selectedGalleryItem.id === item.id && (
                <span className={`text-[10px] font-mono font-bold ${
                  isDark ? 'text-cyan-400' : 'text-sky-600'
                }`}>
                  ACTIVE
                </span>
              )}
            </div>
            <h3 className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
              {item.title}
            </h3>
            <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {item.desc}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
