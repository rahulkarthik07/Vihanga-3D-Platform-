import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ExecutionStep } from '../types/events';
import { TreeSnapshot, TreeNodeData } from '../execution/treeExecution';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToThreeNumber } from '../theme/colorUtils';
import { 
  RotateCcw, 
  Maximize2, 
  GitBranch, 
  RefreshCw,
  X 
} from 'lucide-react';

interface Tree3DVisualizerProps {
  currentStep?: ExecutionStep;
  is3D?: boolean;
  onToggle3D?: () => void;
  theme?: string;
  onSelectNode?: (nodeId: string | null) => void;
}

export const Tree3DVisualizer: React.FC<Tree3DVisualizerProps> = ({
  currentStep,
  is3D = true,
  onToggle3D,
  theme = 'dark',
  onSelectNode
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const treeGroupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const { displayTheme } = useVihangaTheme();
  const vt = displayTheme.tokens;
  const isDark = theme === 'dark';

  // Extract tree snapshot from step
  const snapshot: TreeSnapshot = useMemo(() => {
    if (currentStep?.activeData && Array.isArray(currentStep.activeData.nodes)) {
      return currentStep.activeData;
    }
    return {
      nodes: [],
      rootId: null,
      isAVL: false,
      activeNodeId: null,
      pathNodeIds: []
    };
  }, [currentStep]);

  const activeNodeId = currentStep?.activeNode || snapshot.activeNodeId || null;
  const pathNodeIds = snapshot.pathNodeIds || [];
  const eventType = currentStep?.event?.type;
  const isRotationStep = eventType === 'AVL_ROTATE';

  // Adjust camera when toggling 2D / 3D
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (is3D) {
      camera.position.set(0, 7, 30);
      controls.enableRotate = true;
    } else {
      camera.position.set(0, 2, 32);
      controls.enableRotate = false;
    }
    controls.target.set(0, 0, 0);
    controls.update();
  }, [is3D]);

  // Initialize Three.js Scene, Camera, Lights, OrbitControls
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(isDark ? 0x090d16 : 0xf8fafc);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 7, 30);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.minDistance = 6;
    controls.maxDistance = 85;
    controlsRef.current = controls;

    // Atmospheric Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 0.85 : 1.1);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.0 : 0.85);
    dirLight.position.set(16, 24, 16);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(isDark ? 0x06b6d4 : 0x3b82f6, isDark ? 1.15 : 0.6, 55);
    pointLight.position.set(0, -2, 8);
    scene.add(pointLight);

    // Subtle Floor Grid (kept distinct and unobtrusive from the website dotted background)
    const floorGrid = new THREE.GridHelper(48, 24, isDark ? 0x1e3a8a : 0x94a3b8, isDark ? 0x0f172a : 0xe2e8f0);
    floorGrid.position.y = -6.8;
    const gridMat = floorGrid.material as THREE.Material;
    if (gridMat && !Array.isArray(gridMat)) {
      gridMat.transparent = true;
      gridMat.opacity = isDark ? 0.24 : 0.32;
    }
    floorGrid.name = 'floorGrid';
    scene.add(floorGrid);

    const treeGroup = new THREE.Group();
    scene.add(treeGroup);
    treeGroupRef.current = treeGroup;

    // Animation Loop
    let time = 0;
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      time += 0.03;
      controls.update();

      if (treeGroupRef.current) {
        treeGroupRef.current.children.forEach(child => {
          if (child.userData && child.userData.isFloating) {
            child.position.y = child.userData.baseY + Math.sin(time + (Number(child.userData.nodeValue) || 1) * 0.5) * 0.2;
          }
        });
      }

      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);
    const ro = new ResizeObserver(() => handleResize());
    ro.observe(container);
    requestAnimationFrame(handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      ro.disconnect();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      controls.dispose();
      renderer.dispose();
    };
  }, [isDark]);

  // Raycasting for interactive tree node selection
  useEffect(() => {
    const container = mountRef.current;
    const camera = cameraRef.current;
    const treeGroup = treeGroupRef.current;
    if (!container || !camera || !treeGroup) return;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = treeGroup.children.filter(c => c.userData && c.userData.isNodeMesh);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const clickedId = intersects[0].object.userData.nodeId;
        setSelectedNodeId(prev => (prev === clickedId ? null : clickedId));
        if (onSelectNode) onSelectNode(clickedId);
      } else {
        setSelectedNodeId(null);
        if (onSelectNode) onSelectNode(null);
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = treeGroup.children.filter(c => c.userData && c.userData.isNodeMesh);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        container.style.cursor = 'pointer';
        setHoveredNodeId(intersects[0].object.userData.nodeId);
      } else {
        container.style.cursor = 'default';
        setHoveredNodeId(null);
      }
    };

    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointermove', handlePointerMove);

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handlePointerMove);
    };
  }, [onSelectNode]);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(hexToThreeNumber(vt.vizBg, isDark ? 0x090d16 : 0xf8fafc));
      const oldGrid = sceneRef.current.getObjectByName('floorGrid') as THREE.GridHelper | undefined;
      if (oldGrid) {
        sceneRef.current.remove(oldGrid);
        const gridHex = hexToThreeNumber(vt.vizGrid, isDark ? 0x1e3a8a : 0x94a3b8);
        const newGrid = new THREE.GridHelper(48, 24, gridHex, gridHex);
        newGrid.position.y = -6.8;
        newGrid.name = 'floorGrid';
        const gMat = newGrid.material as THREE.Material;
        if (gMat && !Array.isArray(gMat)) {
          gMat.transparent = true;
          gMat.opacity = isDark ? 0.24 : 0.32;
        }
        sceneRef.current.add(newGrid);
      }
    }
  }, [vt.vizBg, vt.vizGrid, isDark]);

  // Rebuild 3D Tree Nodes & Branches
  useEffect(() => {
    const group = treeGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const obj = group.children[0];
      group.remove(obj);
      if ((obj as any).geometry) (obj as any).geometry.dispose();
      if ((obj as any).material) {
        if (Array.isArray((obj as any).material)) (obj as any).material.forEach((m: any) => m.dispose());
        else (obj as any).material.dispose();
      }
    }

    const { nodes } = snapshot;
    if (nodes.length === 0) return;

    const nodeMap = new Map<string, TreeNodeData>();
    nodes.forEach(n => nodeMap.set(n.id, n));

    // 1. Render Parent-Child Connecting Branch Cylinders + Directional Cones
    nodes.forEach(node => {
      const renderBranch = (childId: string | null, isLeft: boolean) => {
        if (!childId) return;
        const child = nodeMap.get(childId);
        if (!child) return;

        const posP = new THREE.Vector3(node.x, node.y, node.z);
        const posC = new THREE.Vector3(child.x, child.y, child.z);

        const isPathBranch = pathNodeIds.includes(node.id) && pathNodeIds.includes(child.id);
        const dist = posP.distanceTo(posC);

        const branchGeo = new THREE.CylinderGeometry(
          isPathBranch ? 0.22 : 0.13,
          isPathBranch ? 0.22 : 0.13,
          dist,
          12
        );

        let branchColor = isPathBranch
          ? hexToThreeNumber(vt.vizCompare, 0xf59e0b)
          : isLeft
          ? hexToThreeNumber(vt.vizActive, 0x06b6d4)
          : hexToThreeNumber(vt.vizCompleted, 0x10b981);

        const branchMat = new THREE.MeshStandardMaterial({
          color: branchColor,
          emissive: isPathBranch ? 0xd97706 : branchColor,
          emissiveIntensity: isPathBranch ? 0.8 : 0.28,
          metalness: 0.7,
          roughness: 0.25
        });

        const branchMesh = new THREE.Mesh(branchGeo, branchMat);
        const midpoint = new THREE.Vector3().addVectors(posP, posC).multiplyScalar(0.5);
        branchMesh.position.copy(midpoint);

        const dir = new THREE.Vector3().subVectors(posC, posP).normalize();
        const up = new THREE.Vector3(0, 1, 0);
        const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir);
        branchMesh.setRotationFromQuaternion(quaternion);
        group.add(branchMesh);
      };

      renderBranch(node.leftId, true);
      renderBranch(node.rightId, false);
    });

    // 2. Render Tree Spheres and Value / Balance Factor Labels
    nodes.forEach(node => {
      const pos = new THREE.Vector3(node.x, node.y, node.z);
      const isActive = activeNodeId === node.id;
      const isPath = pathNodeIds.includes(node.id);
      const isSelected = selectedNodeId === node.id;
      const isHovered = hoveredNodeId === node.id;
      const bf = node.balanceFactor ?? 0;
      const isImbalanced = Math.abs(bf) > 1;

      const sphereGeo = new THREE.SphereGeometry(1.45, 36, 36);

      // Theme-driven tree node material
      const baseNodeHex = hexToThreeNumber(vt.vizNode, isDark ? 0x2563eb : 0x3b82f6);
      let nodeColor = baseNodeHex;
      let emissiveColor = baseNodeHex;
      let emissiveIntensity = 0.26;

      if (isImbalanced) {
        nodeColor = hexToThreeNumber(vt.vizRemoved, 0xef4444);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.82;
      } else if (isRotationStep && isActive) {
        nodeColor = hexToThreeNumber(vt.vizCompleted, 0x10b981);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.85;
      } else if (isActive) {
        nodeColor = hexToThreeNumber(vt.vizActive, 0x06b6d4);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.85;
      } else if (isPath) {
        nodeColor = hexToThreeNumber(vt.vizCompare, 0xf59e0b);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.7;
      } else if (isSelected) {
        nodeColor = hexToThreeNumber(vt.vizSelected, 0x38bdf8);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.7;
      } else if (node.id === snapshot.rootId) {
        nodeColor = hexToThreeNumber(vt.vizPivot, 0x0284c7);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.36;
      } else if (isHovered) {
        nodeColor = hexToThreeNumber(vt.vizActive, 0x60a5fa);
        emissiveColor = 0x2563eb;
        emissiveIntensity = 0.42;
      }

      const sphereMat = new THREE.MeshStandardMaterial({
        color: nodeColor,
        emissive: emissiveColor,
        emissiveIntensity,
        metalness: isActive || isSelected || isPath ? 0.78 : 0.38,
        roughness: isActive || isSelected || isPath ? 0.18 : 0.28
      });

      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      sphereMesh.position.copy(pos);
      sphereMesh.castShadow = true;
      sphereMesh.userData = {
        isNodeMesh: true,
        nodeId: node.id,
        nodeValue: node.value,
        baseY: pos.y,
        isFloating: isActive || isSelected
      };
      group.add(sphereMesh);

      // Value + Height/Balance Badge Sprite
      const subText = (snapshot.isAVL || node.balanceFactor !== undefined)
        ? `h=${node.height ?? 1} | BF=${bf >= 0 ? '+' + bf : bf}`
        : node.id === snapshot.rootId
        ? 'ROOT NODE'
        : 'BST NODE';

      const sprite = createTreeNodeSprite(
        String(node.value),
        subText,
        isImbalanced,
        isDark,
        isActive || isSelected || isPath
      );
      sprite.position.set(pos.x, pos.y + 2.25, pos.z);
      group.add(sprite);
    });
  }, [snapshot, activeNodeId, pathNodeIds, selectedNodeId, hoveredNodeId, isRotationStep, isDark]);

  const createTreeNodeSprite = (
    text: string,
    subText: string,
    isImbalanced: boolean,
    dark: boolean,
    active: boolean
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = subText ? 96 : 72;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = isImbalanced
        ? '#ef4444'
        : active
        ? (dark ? '#06b6d4' : '#0284c7')
        : (dark ? 'rgba(9, 13, 22, 0.94)' : 'rgba(255, 255, 255, 0.96)');
      ctx.roundRect(4, 4, 232, canvas.height - 8, 12);
      ctx.fill();

      ctx.strokeStyle = isImbalanced ? '#fca5a5' : active ? '#38bdf8' : (dark ? '#3b82f6' : '#94a3b8');
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.font = 'bold 32px "JetBrains Mono", monospace';
      ctx.fillStyle = (active || isImbalanced) ? (dark ? '#090d16' : '#ffffff') : (dark ? '#f8fafc' : '#0f172a');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 120, subText ? 34 : 36);

      if (subText) {
        ctx.font = 'bold 17px "JetBrains Mono", monospace';
        ctx.fillStyle = (active || isImbalanced) ? (dark ? '#082f49' : '#e0f2fe') : (dark ? '#94a3b8' : '#475569');
        ctx.fillText(subText, 120, 68);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.scale.set(2.85, subText ? 1.15 : 0.9, 1);
    return sprite;
  };

  const handleResetCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    controls.target.set(0, 0, 0);
    camera.position.set(0, 7, 30);
    controls.update();
  };

  const handleFitTree = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const group = treeGroupRef.current;
    if (!camera || !controls || !group || group.children.length === 0) return;

    const box = new THREE.Box3().setFromObject(group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);

    controls.target.copy(center);
    const maxDim = Math.max(size.x, size.y, 10);
    camera.position.set(center.x, center.y + 2, maxDim * 1.55);
    controls.update();
  };

  const selectedNodeData = useMemo(() => {
    if (!selectedNodeId) return null;
    return snapshot.nodes.find(n => n.id === selectedNodeId) || null;
  }, [selectedNodeId, snapshot]);

  const hoveredNodeData = useMemo(() => {
    if (!hoveredNodeId) return null;
    return snapshot.nodes.find(n => n.id === hoveredNodeId) || null;
  }, [hoveredNodeId, snapshot]);

  return (
    <div className={`relative w-full h-full min-h-[420px] select-none overflow-hidden transition-colors ${
      isDark ? 'bg-[#090D16]' : 'bg-[#F8FAFC]'
    }`}>
      {/* Three.js Canvas */}
      <div ref={mountRef} className="w-full h-full min-h-[420px]" />

      {/* Top Left: Tree HUD */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none font-mono">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-sm pointer-events-auto ${
          isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <GitBranch className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold">
            {snapshot.isAVL ? 'AVL Self-Balancing Tree' : 'Binary Search Tree (BST)'}
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-xs font-bold">{snapshot.nodes.length} Nodes</span>
        </div>

        {activeNodeId && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-500 dark:text-cyan-300 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <span className="w-2 h-2 rounded-sm bg-cyan-400 animate-pulse"></span>
            <span>Focus: {snapshot.nodes.find(n => n.id === activeNodeId)?.value ?? activeNodeId}</span>
          </div>
        )}

        {isRotationStep && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>AVL Tree Rotation Rebalancing</span>
          </div>
        )}

        {pathNodeIds.length > 1 && (
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono backdrop-blur-md ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-amber-300' : 'bg-white/95 border-slate-300 text-amber-700'
          }`}>
            <span>Path: {pathNodeIds.map(id => snapshot.nodes.find(n => n.id === id)?.value).filter(v => v !== undefined).join(' → ')}</span>
          </div>
        )}
      </div>

      {/* Top Right: Camera Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-auto">
        <button
          onClick={handleFitTree}
          className={`p-2 rounded-lg border text-xs shadow-sm backdrop-blur-md transition-all active:scale-95 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
          title="Fit Tree to Viewport"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        <button
          onClick={handleResetCamera}
          className={`p-2 rounded-lg border text-xs shadow-sm backdrop-blur-md transition-all active:scale-95 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
          title="Reset Camera View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {onToggle3D && (
          <button
            onClick={onToggle3D}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-mono font-semibold shadow-sm backdrop-blur-md transition-all active:scale-95 ${
              is3D 
                ? 'bg-sky-600 border-sky-500 text-white shadow-sky-600/20' 
                : (isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white/95 border-slate-300 text-slate-700')
            }`}
          >
            <span>{is3D ? '3D' : '2D'}</span>
          </button>
        )}
      </div>

      {/* Hover Tooltip */}
      {hoveredNodeData && hoveredNodeId !== selectedNodeId && (
        <div className={`absolute top-14 left-3 z-20 px-3 py-2 rounded-lg border backdrop-blur-md shadow-lg font-mono text-xs pointer-events-none transition-all ${
          isDark ? 'bg-slate-900/95 border-cyan-500/40 text-slate-100' : 'bg-white/95 border-cyan-500/50 text-slate-900'
        }`}>
          <div className="flex items-center gap-2 font-bold text-cyan-400">
            <span>Tree Node: {JSON.stringify(hoveredNodeData.value)}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
              {hoveredNodeData.id === snapshot.rootId ? 'ROOT' : 'CHILD'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Height: <span className="text-amber-400 font-bold">{hoveredNodeData.height ?? 1}</span> • BF: <span className="text-emerald-400 font-bold">{hoveredNodeData.balanceFactor ?? 0}</span> • Click to inspect
          </div>
        </div>
      )}

      {/* Floating Node Inspector (Raycasting) */}
      {selectedNodeData && (
        <div className={`absolute bottom-3 right-3 z-10 p-3.5 rounded-lg border backdrop-blur-xl shadow-xl w-72 font-mono text-xs ${
          isDark ? 'bg-slate-900/95 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700/50">
            <span className="font-bold text-cyan-400">Tree Node Inspector</span>
            <button
              onClick={() => setSelectedNodeId(null)}
              className="text-slate-400 hover:text-white p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Variable:</span>
              <span className="font-bold text-cyan-400">root</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Node Key:</span>
              <span className="font-bold text-emerald-400">{JSON.stringify(selectedNodeData.value)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Type:</span>
              <span className="text-violet-400">{snapshot.isAVL ? 'AVL Tree Node' : 'BST Node'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Height / Balance:</span>
              <span className="font-bold text-amber-400">
                h={selectedNodeData.height ?? 1}, BF={selectedNodeData.balanceFactor ?? 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Parent Key:</span>
              <span className="text-sky-400">
                {selectedNodeData.parentId ? snapshot.nodes.find(n => n.id === selectedNodeData.parentId)?.value : 'None (Root)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Left Child:</span>
              <span className="text-cyan-300">
                {selectedNodeData.leftId ? snapshot.nodes.find(n => n.id === selectedNodeData.leftId)?.value : 'None'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Right Child:</span>
              <span className="text-emerald-300">
                {selectedNodeData.rightId ? snapshot.nodes.find(n => n.id === selectedNodeData.rightId)?.value : 'None'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">State:</span>
              <span className="font-bold text-cyan-300">
                {activeNodeId === selectedNodeData.id ? 'ACTIVE' : pathNodeIds.includes(selectedNodeData.id) ? 'TRAVERSED' : 'BALANCED'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Source Line:</span>
              <span className="font-bold text-amber-300">Line {currentStep?.line || 1}</span>
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className={`absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-3 text-[10px] font-mono px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-sm pointer-events-none ${
        isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white/90 border-slate-300 text-slate-700'
      }`}>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400"></span>
          <span>Active Node / Left Branch</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
          <span>Right Branch / Rotation</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
          <span>Traversal Path</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-red-500"></span>
          <span>Imbalanced (|BF| &gt; 1)</span>
        </div>
      </div>
    </div>
  );
};
