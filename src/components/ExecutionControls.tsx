import React from 'react';
import { 
  Play, 
  Pause, 
  Square,
  RotateCcw, 
  Repeat,
  ChevronLeft, 
  ChevronRight, 
  Box, 
  Grid2X2,
  Gauge,
  Maximize2,
  Minimize2,
  Compass,
  Zap,
  Footprints
} from 'lucide-react';

interface ExecutionControlsProps {
  isPlaying: boolean;
  onPlayToggle: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onReset: () => void;
  onStop?: () => void;
  onReplay?: () => void;
  onRun?: () => void;
  onSeekStep?: (stepIdx: number) => void;
  speed: number;
  onSpeedChange: (newSpeed: number) => void;
  isAutoMode?: boolean;
  onToggleAutoMode?: () => void;
  is3D: boolean;
  onToggle3D: () => void;
  onResetCamera?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  currentStepIndex: number;
  totalSteps: number;
  theme?: string;
}

export const ExecutionControls: React.FC<ExecutionControlsProps> = ({
  isPlaying,
  onPlayToggle,
  onStepForward,
  onStepBackward,
  onReset,
  onStop,
  onReplay,
  onSeekStep,
  speed,
  onSpeedChange,
  isAutoMode = true,
  onToggleAutoMode,
  is3D,
  onToggle3D,
  onResetCamera,
  isFullscreen = false,
  onToggleFullscreen,
  currentStepIndex,
  totalSteps,
  theme = 'dark'
}) => {
  const isDark = theme === 'dark';

  return (
    <div className={`flex flex-col gap-2.5 p-3 rounded-xl border backdrop-blur-md shadow-sm transition-colors ${
      isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
    }`}>
      {/* Interactive Execution Timeline Scrubber */}
      <div className="flex items-center gap-3">
        <span className="text-[11px] font-mono font-bold text-cyan-500 shrink-0">
          STEP {currentStepIndex + 1} / {Math.max(1, totalSteps)}
        </span>
        <input
          type="range"
          min={0}
          max={Math.max(0, totalSteps - 1)}
          value={Math.min(currentStepIndex, Math.max(0, totalSteps - 1))}
          onChange={(e) => {
            if (onSeekStep) onSeekStep(Number(e.target.value));
          }}
          className="flex-1 h-1.5 rounded-lg appearance-none cursor-pointer bg-slate-700 accent-cyan-500"
          title="Scrub through recorded execution events"
        />
        <span className="text-[10px] font-mono text-slate-400 shrink-0">
          {totalSteps > 1 ? `${Math.round(((currentStepIndex + 1) / totalSteps) * 100)}%` : '100%'}
        </span>
      </div>

      {/* Main Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: Playback, Step, Stop, Reset, Replay */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={onPlayToggle}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-bold text-xs shadow-sm transition-all active:scale-95 ${
              isPlaying 
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' 
                : 'bg-sky-600 hover:bg-sky-500 text-white'
            }`}
            title={isPlaying ? 'Pause execution playback' : currentStepIndex > 0 && currentStepIndex < totalSteps - 1 ? 'Resume playback' : 'Play timeline'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span className="font-mono">
              {isPlaying ? 'PAUSE' : currentStepIndex > 0 && currentStepIndex < totalSteps - 1 ? 'RESUME' : 'PLAY'}
            </span>
          </button>

          {onStop && (
            <button
              onClick={onStop}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-all ${
                isDark
                  ? 'bg-slate-800/80 border-slate-700 text-rose-400 hover:bg-rose-950/50 hover:border-rose-500/40'
                  : 'bg-slate-100 border-slate-200 text-rose-600 hover:bg-rose-50'
              }`}
              title="Stop Playback"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>STOP</span>
            </button>
          )}

          <button
            onClick={onStepBackward}
            disabled={currentStepIndex <= 0}
            className={`p-1.5 rounded-lg border text-xs disabled:opacity-40 disabled:pointer-events-none transition-all ${
              isDark 
                ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white' 
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
            title="Previous Step"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            onClick={onStepForward}
            disabled={currentStepIndex >= totalSteps - 1}
            className={`p-1.5 rounded-lg border text-xs disabled:opacity-40 disabled:pointer-events-none transition-all ${
              isDark 
                ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white' 
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
            title="Next Step"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            onClick={onReset}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono transition-all ${
              isDark 
                ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white' 
                : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
            title="Reset to Step 1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">RESET</span>
          </button>

          {onReplay && (
            <button
              onClick={onReplay}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono transition-all ${
                isDark 
                  ? 'bg-slate-800/80 border-slate-700 text-cyan-400 hover:bg-slate-700 hover:text-cyan-300' 
                  : 'bg-slate-100 border-slate-200 text-cyan-700 hover:bg-slate-200'
              }`}
              title="Replay Animation from Beginning"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">REPLAY</span>
            </button>
          )}
        </div>

        {/* Center: Mode Toggle (Auto vs Step-by-Step) & Speed Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {onToggleAutoMode && (
            <button
              onClick={onToggleAutoMode}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all ${
                isAutoMode
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
              }`}
              title="Switch between Automatic Animation and Step-by-Step Mode"
            >
              {isAutoMode ? <Zap className="w-3.5 h-3.5" /> : <Footprints className="w-3.5 h-3.5" />}
              <span>{isAutoMode ? 'AUTO MODE' : 'STEP MODE'}</span>
            </button>
          )}

          <div className={`flex items-center gap-1 p-1 rounded-lg border text-xs ${
            isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-100 border-slate-200'
          }`}>
            <span className="text-[10px] text-slate-400 font-mono px-1.5 flex items-center gap-1">
              <Gauge className="w-3 h-3 text-cyan-500" />
            </span>
            {[0.25, 0.5, 1, 2, 4].map((s) => (
              <button
                key={s}
                onClick={() => onSpeedChange(s)}
                className={`px-2 py-0.5 rounded font-mono text-[11px] font-bold transition-all ${
                  speed === s
                    ? 'bg-sky-600 text-white shadow-sm'
                    : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>

        {/* Right: 2D / 3D Switch, Reset Camera, Fullscreen */}
        <div className="flex items-center gap-1.5">
          <div className={`flex items-center gap-1 p-1 rounded-lg border text-xs ${
            isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-100 border-slate-200'
          }`}>
            <button
              onClick={() => { if (!is3D) onToggle3D(); }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded font-semibold text-xs transition-all ${
                is3D 
                  ? 'bg-sky-600 text-white shadow-sm' 
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>3D</span>
            </button>
            <button
              onClick={() => { if (is3D) onToggle3D(); }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded font-semibold text-xs transition-all ${
                !is3D 
                  ? 'bg-sky-600 text-white shadow-sm' 
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              <span>2D</span>
            </button>
          </div>

          {onResetCamera && (
            <button
              onClick={onResetCamera}
              className={`p-1.5 rounded-lg border text-xs transition-all ${
                isDark
                  ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
              title="Reset 3D Camera Position"
            >
              <Compass className="w-4 h-4" />
            </button>
          )}

          {onToggleFullscreen && (
            <button
              onClick={onToggleFullscreen}
              className={`p-1.5 rounded-lg border text-xs transition-all ${
                isDark
                  ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700 hover:text-white'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
              title={isFullscreen ? 'Exit Full-Screen View' : 'Full-Screen View'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
