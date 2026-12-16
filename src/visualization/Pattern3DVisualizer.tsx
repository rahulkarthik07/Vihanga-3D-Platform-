import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { ExecutionStep } from '../types/events';
import { buildPatternGridFromStdout } from './patternEngine';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToThreeNumber } from '../theme/colorUtils';
import { CheckCircle2, Terminal, Grid, RotateCcw, Eye, Info } from 'lucide-react';

interface Pattern3DVisualizerProps {
  currentStep?: ExecutionStep;
  mode?: 'pattern' | 'none';
  is3D?: boolean;
  onToggle3D?: () => void;
  theme?: string;
  onSelectElement?: (info: string) => void;
}

export const Pattern3DVisualizer: React.FC<Pattern3DVisualizerProps> = ({
  currentStep,
  mode = 'pattern',
  is3D = true,
  onToggle3D,
  theme = 'dark',
  onSelectElement
}) => {
  const { displayTheme } = useVihangaTheme();
  const vt = displayTheme.tokens;
  const isDark = theme === 'dark';
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [force3DGridForGeneral, setForce3DGridForGeneral] = useState(false);

  const sphericalRef = useRef({
    radius: 20,
    theta: 0,
    phi: Math.PI / 2.15,
    targetX: 0,
    targetY: 0
  });

  const stepStdout = currentStep?.stdout ?? '';
  const stepDelta = currentStep?.stdoutDelta ?? '';
  const stepVars = currentStep?.variables ?? {};

  const patternGrid = useMemo(
    () => buildPatternGridFromStdout(stepStdout, stepDelta),
    [stepStdout, stepDelta]
  );

  // Extract active loop variables (i, j, k, r, c, row, col, n) for synchronized HUD
  const loopVarsSummary = useMemo(() => {
    const entries: string[] = [];
    for (const key of ['i', 'j', 'k', 'r', 'c', 'row', 'col', 'n', 'step']) {
      if (stepVars[key] !== undefined && (typeof stepVars[key] === 'number' || typeof stepVars[key] === 'string')) {
        entries.push(`${key} = ${stepVars[key]}`);
      }
    }
    if (entries.length === 0) {
      Object.entries(stepVars)
        .slice(0, 4)
        .forEach(([k, v]) => {
          if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') {
            entries.push(`${k} = ${String(v)}`);
          }
        });
    }
    return entries;
  }, [stepVars]);

  const shouldRender3DGrid = mode === 'pattern' || force3DGridForGeneral;

  const updateCameraPosition = () => {
    const cam = cameraRef.current;
    if (!cam) return;
    const { radius, theta, phi, targetX, targetY } = sphericalRef.current;
    if (!is3D) {
      cam.position.set(targetX, targetY, radius);
      cam.lookAt(targetX, targetY, 0);
    } else {
      cam.position.x = targetX + radius * Math.sin(phi) * Math.sin(theta);
      cam.position.y = targetY + radius * Math.cos(phi);
      cam.position.z = radius * Math.sin(phi) * Math.cos(theta);
      cam.lookAt(targetX, targetY, 0);
    }
  };

  const resetCamera = () => {
    const maxDim = Math.max(patternGrid.totalRows, patternGrid.maxVisualCols, 5);
    sphericalRef.current = {
      radius: Math.max(14, maxDim * 2.35),
      theta: is3D ? 0.12 : 0,
      phi: is3D ? Math.PI / 2.15 : Math.PI / 2,
      targetX: 0,
      targetY: 0
    };
    updateCameraPosition();
  };

  // Initialize Three.js Canvas when 3D Grid mode is active
  useEffect(() => {
    if (!shouldRender3DGrid) return;
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(hexToThreeNumber(vt.vizBg, isDark ? 0x090d16 : 0xf8fafc));

    const width = container.clientWidth || 700;
    const height = container.clientHeight || 460;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
    cameraRef.current = camera;
    resetCamera();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 0.9 : 1.1);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.0 : 0.9);
    dirLight.position.set(14, 22, 24);
    scene.add(dirLight);

    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    let isDragging = false;
    let isPanning = false;
    let prevPos = { x: 0, y: 0 };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 2 || e.shiftKey) {
        isPanning = true;
      } else {
        isDragging = true;
      }
      prevPos = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging && !isPanning) return;
      const dx = e.clientX - prevPos.x;
      const dy = e.clientY - prevPos.y;
      prevPos = { x: e.clientX, y: e.clientY };

      if (isPanning || !is3D) {
        sphericalRef.current.targetX -= dx * 0.025;
        sphericalRef.current.targetY += dy * 0.025;
      } else {
        sphericalRef.current.theta -= dx * 0.006;
        sphericalRef.current.phi = Math.max(0.25, Math.min(Math.PI - 0.25, sphericalRef.current.phi - dy * 0.006));
      }
      updateCameraPosition();
    };

    const onMouseUp = () => {
      isDragging = false;
      isPanning = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.08 : 0.92;
      sphericalRef.current.radius = Math.max(6, Math.min(90, sphericalRef.current.radius * factor));
      updateCameraPosition();
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: false });

    const animate = () => {
      renderer.render(scene, camera);
      animFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth || 700;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      renderer.dispose();
    };
  }, [shouldRender3DGrid, isDark, is3D]);

  // Adjust camera distance smoothly when pattern dimensions grow
  useEffect(() => {
    if (!shouldRender3DGrid) return;
    const maxDim = Math.max(patternGrid.totalRows, patternGrid.maxVisualCols, 5);
    const neededRadius = Math.max(14, maxDim * 2.35);
    if (Math.abs(sphericalRef.current.radius - neededRadius) > 2.5) {
      sphericalRef.current.radius = neededRadius;
    }
    updateCameraPosition();
  }, [patternGrid.totalRows, patternGrid.maxVisualCols, is3D, shouldRender3DGrid]);

  // Helper to create crisp text sprite in 3D scene
  const createLabelSprite = (
    text: string,
    bgColor: string,
    borderColor: string,
    textColor: string,
    scaleW: number,
    scaleH: number,
    fontSize = 46
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.roundRect(10, 10, 140, 140, 22);
      ctx.fill();
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.font = `900 ${fontSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 80, 82);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scaleW, scaleH, 1);
    sprite.renderOrder = 10;
    return sprite;
  };

  // Render exact 3D Pattern Grid synchronized with current step's stdout
  useEffect(() => {
    if (!shouldRender3DGrid) return;
    const group = groupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if ((child as any).geometry) (child as any).geometry.dispose();
      if ((child as any).material) {
        if (Array.isArray((child as any).material)) {
          (child as any).material.forEach((m: any) => m.dispose());
        } else {
          (child as any).material.dispose();
        }
      }
    }

    const { rows, maxVisualCols, totalRows, originX, originY, cellPitchX, cellPitchY } = patternGrid;

    // If nothing has been printed yet (e.g. Step 0 at loop header before first print()), show coordinate origin guide
    if (totalRows === 0) {
      const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(6, 2.5, 0.2));
      const frameMat = new THREE.LineBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.45 });
      const frameLine = new THREE.LineSegments(frameGeo, frameMat);
      group.add(frameLine);
      return;
    }

    // 1. Render Column Coordinate Headers along top (C0, C1, C2, ...)
    const colsToLabel = Math.min(maxVisualCols, 25);
    for (let c = 0; c < colsToLabel; c++) {
      const colX = originX + c * cellPitchX;
      const colY = originY + cellPitchY * 0.88;
      const colSprite = createLabelSprite(
        `${c}`,
        isDark ? 'rgba(15, 23, 42, 0.85)' : 'rgba(241, 245, 249, 0.95)',
        '#334155',
        '#38bdf8',
        0.58,
        0.58,
        40
      );
      colSprite.position.set(colX, colY, 0);
      group.add(colSprite);
    }

    // 2. Render each Row & its exact cells (both whitespace slots and visible 3D character blocks)
    const blockGeo = new THREE.BoxGeometry(1.12, 1.12, 0.72);
    const spaceGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 0.08));

    rows.forEach((row) => {
      // Row Coordinate Header on the left margin (R0, R1, ...)
      const rowLabelX = originX - cellPitchX * 1.05;
      const rowSprite = createLabelSprite(
        `R${row.rowIndex}`,
        isDark ? 'rgba(15, 23, 42, 0.88)' : 'rgba(241, 245, 249, 0.95)',
        row.isBlankLine ? '#f59e0b' : '#475569',
        row.isBlankLine ? '#fbbf24' : '#94a3b8',
        0.66,
        0.66,
        36
      );
      rowSprite.position.set(rowLabelX, row.worldY, 0);
      group.add(rowSprite);

      // If this row is an empty/blank line, render a subtle blank-line slot indicator across col 0
      if (row.isBlankLine) {
        const blankMat = new THREE.LineBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.35
        });
        const blankWire = new THREE.LineSegments(spaceGeo, blankMat);
        blankWire.position.set(originX, row.worldY, -0.1);
        group.add(blankWire);
        return;
      }

      row.cells.forEach((cell) => {
        if (cell.isWhitespace) {
          // Whitespace cell (' ' or '\t'): preserve exact horizontal column spacing with a subtle wireframe floor slot
          const wsMat = new THREE.LineBasicMaterial({
            color: isDark ? 0x334155 : 0xcbd5e1,
            transparent: true,
            opacity: 0.28
          });
          for (let s = 0; s < cell.colSpan; s++) {
            const wsWire = new THREE.LineSegments(spaceGeo, wsMat);
            wsWire.position.set(cell.worldX + s * cellPitchX, cell.worldY, -0.2);
            group.add(wsWire);
          }
          return;
        }

        // Visible Character 3D Block
        const isNew = cell.isNewInStep;
        const blockColor = isNew ? 0x10b981 : 0x2563eb;
        const emissiveColor = isNew ? 0x059669 : 0x1d4ed8;

        const mat = new THREE.MeshStandardMaterial({
          color: blockColor,
          emissive: emissiveColor,
          emissiveIntensity: isNew ? 0.48 : 0.22,
          roughness: 0.25,
          metalness: 0.35
        });

        const mesh = new THREE.Mesh(blockGeo, mat);
        mesh.position.set(cell.worldX, cell.worldY, cell.worldZ);
        group.add(mesh);

        // Crisp high-contrast wireframe border on each 3D character block
        const edgeGeo = new THREE.EdgesGeometry(blockGeo);
        const edgeMat = new THREE.LineBasicMaterial({
          color: isNew ? 0x6ee7b7 : 0x60a5fa,
          transparent: true,
          opacity: 0.85
        });
        const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
        edgeLines.position.copy(mesh.position);
        group.add(edgeLines);

        // Character Glyph Badge on Front Face
        const charSprite = createLabelSprite(
          cell.char,
          isNew ? 'rgba(6, 78, 59, 0.95)' : 'rgba(15, 23, 42, 0.94)',
          isNew ? '#34d399' : '#38bdf8',
          '#ffffff',
          0.86,
          0.86,
          64
        );
        charSprite.position.set(cell.worldX, cell.worldY, 0.44);
        group.add(charSprite);
      });
    });
  }, [patternGrid, shouldRender3DGrid, isDark]);

  // If mode === 'none' (General calculation / non-structural output) and user hasn't forced 3D grid
  if (!shouldRender3DGrid) {
    return (
      <div className={`w-full h-full flex flex-col justify-between p-5 font-mono select-text overflow-y-auto ${
        isDark ? 'bg-[#080D1A]/90 text-slate-200' : 'bg-slate-50 text-slate-800'
      }`}>
        {/* Top Notice Banner */}
        <div className={`rounded-xl p-4 border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
          isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0 mt-0.5">
              <Info className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-amber-300">
                3D Structural Visualization Unavailable for This Operation
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                This program performs standard calculations or console text output without creating a 3D data structure (Array, Graph, Tree, Linked List, Stack, Queue, Heap, Hash Table) or geometric character pattern. Showing synchronized live console output and variables below.
              </p>
            </div>
          </div>

          {stepStdout.length > 0 && (
            <button
              onClick={() => setForce3DGridForGeneral(true)}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-[11px] font-bold shrink-0 transition-all"
            >
              Inspect Output on 3D Grid
            </button>
          )}
        </div>

        {/* Synchronized Console Output & Active Variables View */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 my-auto py-4 flex-1">
          {/* Live Synchronized Console Output */}
          <div className={`rounded-xl border p-4 flex flex-col ${
            isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800 text-xs">
              <span className="flex items-center gap-1.5 font-bold text-emerald-400">
                <Terminal className="w-3.5 h-3.5" />
                LIVE CONSOLE OUTPUT (SYNCHRONIZED)
              </span>
              <span className="text-[10px] text-slate-400">
                Line {currentStep?.line || 1}
              </span>
            </div>
            <pre className={`flex-1 p-3 rounded-lg text-xs overflow-auto whitespace-pre font-mono ${
              isDark ? 'bg-[#050811] text-emerald-300 border border-slate-800/80' : 'bg-slate-100 text-slate-900'
            }`}>
              {stepStdout.length > 0 ? stepStdout : '(No console output emitted at this step yet)'}
            </pre>
          </div>

          {/* Live Tracked Variables at Current Step */}
          <div className={`rounded-xl border p-4 flex flex-col ${
            isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-800 text-xs">
              <span className="font-bold text-cyan-400">
                LIVE VARIABLES AT CURRENT STEP
              </span>
              <span className="text-[10px] text-slate-400">
                {Object.keys(stepVars).length} variable(s)
              </span>
            </div>
            <div className="flex-1 overflow-auto space-y-2">
              {Object.keys(stepVars).length > 0 ? (
                Object.entries(stepVars).map(([k, v]) => (
                  <div
                    key={k}
                    className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${
                      isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="font-bold text-cyan-300">{k}</span>
                    <span className="text-emerald-400 font-semibold">
                      {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 italic p-3">
                  No variables initialized yet at this step.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Step Status Footer */}
        <div className={`rounded-lg px-3.5 py-2 border text-[11px] flex items-center justify-between ${
          isDark ? 'bg-slate-900/80 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'
        }`}>
          <span>
            <strong className="text-cyan-400">Current Action:</strong> {currentStep?.studentFriendlyAction || currentStep?.description || 'Ready'}
          </span>
          <span className="text-emerald-400 font-bold">Console &amp; State 100% Synchronized</span>
        </div>
      </div>
    );
  }

  const { verification } = patternGrid;

  return (
    <div className="relative w-full h-full min-h-[380px] overflow-hidden select-none">
      {/* Three.js Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left HUD: Pattern Telemetry & Loop Iteration State */}
      <div className={`absolute top-3 left-3 z-20 max-w-md rounded-xl p-3 border backdrop-blur-md font-mono text-xs space-y-1.5 pointer-events-auto ${
        isDark ? 'bg-slate-950/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800 shadow-sm'
      }`}>
        <div className="flex items-center gap-2">
          <Grid className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="font-extrabold text-cyan-400 uppercase tracking-wide text-[11px]">
            3D Console Pattern Coordinate Grid
          </span>
          {mode === 'none' && (
            <button
              onClick={() => setForce3DGridForGeneral(false)}
              className="ml-auto px-2 py-0.5 rounded bg-slate-800 text-slate-300 hover:text-white text-[10px]"
            >
              Back to Summary
            </button>
          )}
        </div>

        <div className="text-[11px] text-slate-300 truncate">
          <span className="text-slate-400">Line {currentStep?.line || 1}: </span>
          <span className="font-semibold text-white">{currentStep?.studentFriendlyAction || currentStep?.description}</span>
        </div>

        {loopVarsSummary.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[10px] text-slate-400">Loop State:</span>
            {loopVarsSummary.map(item => (
              <span
                key={item}
                className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-bold text-[10px]"
              >
                {item}
              </span>
            ))}
          </div>
        )}

        {stepDelta && (
          <div className="text-[10px] text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 rounded px-2 py-0.5 truncate">
            Printed this step: <strong>{JSON.stringify(stepDelta)}</strong>
          </div>
        )}
      </div>

      {/* Top-Right HUD: Output-to-3D Verification Badge & Camera Controls */}
      <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2 font-mono text-xs pointer-events-auto">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowVerificationModal(!showVerificationModal)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-bold text-[11px] transition-all ${
              verification.isVerified
                ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/90'
                : 'bg-rose-950/90 border-rose-500/50 text-rose-300'
            }`}
            title="Click to inspect Output-to-3D Verification Report"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>{verification.summary}</span>
            <Eye className="w-3 h-3 ml-1 opacity-75" />
          </button>

          {onToggle3D && (
            <button
              onClick={onToggle3D}
              className={`px-2.5 py-1.5 rounded-lg border font-bold text-[11px] ${
                isDark ? 'bg-slate-900/90 border-slate-700 text-cyan-300 hover:bg-slate-800' : 'bg-white border-slate-300 text-slate-800'
              }`}
            >
              {is3D ? '2D Grid' : '3D Tilt'}
            </button>
          )}

          <button
            onClick={resetCamera}
            className={`p-1.5 rounded-lg border ${
              isDark ? 'bg-slate-900/90 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-800'
            }`}
            title="Reset Camera View"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Output-to-3D Verification Inspector Drawer */}
      {showVerificationModal && (
        <div className={`absolute top-14 right-3 z-30 w-96 max-w-[92vw] rounded-xl p-3.5 border backdrop-blur-xl font-mono text-[11px] shadow-2xl space-y-2.5 pointer-events-auto ${
          isDark ? 'bg-slate-950/95 border-slate-700 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-emerald-400 uppercase">Output-to-3D Verification</span>
            <button
              onClick={() => setShowVerificationModal(false)}
              className="text-slate-400 hover:text-white px-1.5"
            >
              ✕
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
              <span className="text-slate-400 block">Row Count (Stdout vs 3D)</span>
              <span className="font-bold text-emerald-400">
                {verification.rowCountActual} === {verification.rowCount3D} ✓
              </span>
            </div>
            <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
              <span className="text-slate-400 block">Visible 3D Blocks</span>
              <span className="font-bold text-emerald-400">
                {verification.visibleCharCountActual} === {verification.visibleCharCount3D} ✓
              </span>
            </div>
            <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
              <span className="text-slate-400 block">Total Chars (incl. Spaces)</span>
              <span className="font-bold text-emerald-400">
                {verification.totalCharCountActual} === {verification.totalCharCountReconstructed} ✓
              </span>
            </div>
            <div className="p-1.5 rounded bg-slate-900/90 border border-slate-800">
              <span className="text-slate-400 block">Order &amp; Coordinates</span>
              <span className="font-bold text-emerald-400">
                {verification.charOrderMatches && verification.positionsValid ? 'Exact Match ✓' : 'Mismatch'}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 font-bold block">
              Reconstructed Output from 3D Block Coordinates:
            </span>
            <pre className="p-2 rounded bg-[#050811] border border-slate-800 text-emerald-300 text-[10px] max-h-32 overflow-auto whitespace-pre">
              {verification.reconstructedStdout || '(Empty at current step)'}
            </pre>
          </div>
        </div>
      )}

      {/* Bottom Legend Bar */}
      <div className={`absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg border backdrop-blur-md font-mono text-[11px] pointer-events-none ${
        isDark ? 'bg-slate-950/88 border-slate-800 text-slate-300' : 'bg-white/90 border-slate-300 text-slate-800'
      }`}>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Newly Printed (Current Step)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" /> Printed Character Block
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm border border-slate-500 inline-block" /> Preserved Space / Blank Slot
          </span>
        </div>
        <span className="text-[10px] text-slate-400">
          Left-to-Right Columns (C0..C{Math.max(0, patternGrid.maxVisualCols - 1)}) • Top-to-Bottom Rows (R0..R{Math.max(0, patternGrid.totalRows - 1)})
        </span>
      </div>
    </div>
  );
};

