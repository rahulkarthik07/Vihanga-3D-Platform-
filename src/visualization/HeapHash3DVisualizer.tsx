import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ExecutionStep } from '../types/events';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToThreeNumber } from '../theme/colorUtils';
import { 
  RotateCcw, 
  Maximize2, 
  Database, 
  Layers, 
  X 
} from 'lucide-react';

interface HeapHash3DVisualizerProps {
  currentStep?: ExecutionStep;
  mode: 'heap' | 'hashtable';
  is3D?: boolean;
  onToggle3D?: () => void;
  theme?: string;
  onSelectElement?: (info: string) => void;
}

export const HeapHash3DVisualizer: React.FC<HeapHash3DVisualizerProps> = ({
  currentStep,
  mode,
  is3D = true,
  onToggle3D,
  theme = 'dark',
  onSelectElement
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [selectedInfo, setSelectedInfo] = useState<{ title: string; details: Record<string, any> } | null>(null);

  const { displayTheme } = useVihangaTheme();
  const vt = displayTheme.tokens;
  const isDark = theme === 'dark';
  const rawData = currentStep?.activeData;
  const activeIndices = useMemo(() => currentStep?.activeIndices || [], [currentStep]);
  const eventType = currentStep?.event?.type;

  // Extract Heap Data
  const heapInfo = useMemo(() => {
    if (mode !== 'heap') return { items: [] as any[], heapType: 'min' as 'min' | 'max' };
    if (rawData && typeof rawData === 'object' && (Array.isArray(rawData.items) || Array.isArray(rawData.array))) {
      return {
        items: Array.isArray(rawData.items) ? rawData.items : rawData.array,
        heapType: (rawData.heapType === 'max' ? 'max' : 'min') as 'min' | 'max'
      };
    }
    if (Array.isArray(rawData)) {
      return { items: rawData, heapType: 'min' as const };
    }
    const vars = currentStep?.variables || {};
    const h = vars.heap ?? vars.min_heap ?? vars.max_heap ?? vars.pq ?? vars.h;
    if (Array.isArray(h)) {
      return {
        items: h,
        heapType: vars.max_heap ? ('max' as const) : ('min' as const)
      };
    }
    return { items: [], heapType: 'min' as const };
  }, [mode, rawData, currentStep?.variables]);

  // Extract Hash Table Data
  const hashInfo = useMemo(() => {
    if (mode !== 'hashtable') {
      return { buckets: [] as { index: number; chain: { key: string; value: any }[] }[], activeBucket: null as number | null, activeKey: null as string | null };
    }
    if (rawData && typeof rawData === 'object' && Array.isArray(rawData.buckets)) {
      return {
        buckets: rawData.buckets as { index: number; chain: { key: string; value: any }[] }[],
        activeBucket: typeof rawData.activeBucket === 'number' ? rawData.activeBucket : null,
        activeKey: rawData.activeKey != null ? String(rawData.activeKey) : null
      };
    }
    return { buckets: [], activeBucket: null, activeKey: null };
  }, [mode, rawData]);

  // Adjust camera when toggling 2D / 3D
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (is3D) {
      camera.position.set(0, 8, 30);
      controls.enableRotate = true;
    } else {
      camera.position.set(0, 1, 32);
      controls.enableRotate = false;
    }
    controls.target.set(0, 0, 0);
    controls.update();
  }, [is3D]);

  // Initialize Three.js Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(isDark ? 0x090d16 : 0xf8fafc);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 8, 30);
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

    const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 0.85 : 1.1);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.0 : 0.85);
    dirLight.position.set(16, 24, 16);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(isDark ? 0x06b6d4 : 0x3b82f6, isDark ? 1.1 : 0.6, 55);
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
    scene.add(floorGrid);

    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;

    let time = 0;
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      time += 0.035;
      controls.update();

      if (groupRef.current) {
        groupRef.current.children.forEach(child => {
          if (child.userData && child.userData.isFloating) {
            child.position.y = child.userData.baseY + Math.sin(time + (child.userData.idx || 0) * 0.7) * 0.18;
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

  // Raycasting for interactive inspection
  useEffect(() => {
    const container = mountRef.current;
    const camera = cameraRef.current;
    const group = groupRef.current;
    if (!container || !camera || !group) return;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = group.children.filter(c => c.userData && c.userData.isInteractive);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const u = intersects[0].object.userData;
        setSelectedInfo({ title: u.title, details: u.details });
        if (onSelectElement) onSelectElement(u.title);
      } else {
        setSelectedInfo(null);
      }
    };

    container.addEventListener('pointerdown', handlePointerDown);
    return () => container.removeEventListener('pointerdown', handlePointerDown);
  }, [onSelectElement]);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(hexToThreeNumber(vt.vizBg, isDark ? 0x090d16 : 0xf8fafc));
    }
  }, [vt.vizBg, isDark]);

  // Rebuild 3D Heap or Hash Table Scene
  useEffect(() => {
    const group = groupRef.current;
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

    if (mode === 'heap') {
      const items = heapInfo.items;
      const n = items.length;
      if (n === 0) return;

      // Compute 3D Tree coordinates for each heap index i (0..n-1)
      const nodePositions = new Map<number, THREE.Vector3>();
      for (let i = 0; i < n; i++) {
        const depth = Math.floor(Math.log2(i + 1));
        const levelStart = (1 << depth) - 1;
        const posInLevel = i - levelStart;
        const nodesInLevel = 1 << depth;
        const totalSpan = Math.max(12, nodesInLevel * 3.8);
        const stepX = totalSpan / nodesInLevel;
        const x = -totalSpan / 2 + stepX * (posInLevel + 0.5);
        const y = 6.2 - depth * 3.1;
        const z = 0;
        nodePositions.set(i, new THREE.Vector3(x, y, z));
      }

      // 1. Render Heap Parent-Child Edges
      for (let i = 0; i < n; i++) {
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        const posP = nodePositions.get(i)!;

        [left, right].forEach(childIdx => {
          if (childIdx < n) {
            const posC = nodePositions.get(childIdx)!;
            const isActiveEdge = activeIndices.includes(i) && activeIndices.includes(childIdx);
            const dist = posP.distanceTo(posC);
            const cylGeo = new THREE.CylinderGeometry(isActiveEdge ? 0.16 : 0.08, isActiveEdge ? 0.16 : 0.08, dist, 8);
            const cylMat = new THREE.MeshStandardMaterial({
              color: isActiveEdge ? 0xf59e0b : (isDark ? 0x334155 : 0x94a3b8),
              emissive: isActiveEdge ? 0xd97706 : 0x000000,
              emissiveIntensity: isActiveEdge ? 0.75 : 0.05
            });
            const cyl = new THREE.Mesh(cylGeo, cylMat);
            cyl.position.copy(new THREE.Vector3().addVectors(posP, posC).multiplyScalar(0.5));
            const dir = new THREE.Vector3().subVectors(posC, posP).normalize();
            cyl.setRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
            group.add(cyl);
          }
        });
      }

      // 2. Render Heap Tree Nodes
      for (let i = 0; i < n; i++) {
        const pos = nodePositions.get(i)!;
        const val = items[i];
        const isRoot = i === 0;
        const isActive = activeIndices.includes(i);

        const baseNodeHex = hexToThreeNumber(vt.vizNode, isDark ? 0x2563eb : 0x3b82f6);
        const rootHex = hexToThreeNumber(vt.vizCompleted, 0x10b981);
        let color = isRoot ? rootHex : baseNodeHex;
        let emissive = color;
        let intensity = isRoot ? 0.55 : 0.26;

        if (isActive) {
          color = eventType === 'SWAP'
            ? hexToThreeNumber(vt.vizCompare, 0xf59e0b)
            : hexToThreeNumber(vt.vizActive, 0x06b6d4);
          emissive = color;
          intensity = 0.85;
        }

        const sphereGeo = new THREE.SphereGeometry(1.3, 32, 32);
        const sphereMat = new THREE.MeshStandardMaterial({
          color,
          emissive,
          emissiveIntensity: intensity,
          metalness: isActive || isRoot ? 0.75 : 0.4,
          roughness: isActive || isRoot ? 0.2 : 0.28
        });
        const sphere = new THREE.Mesh(sphereGeo, sphereMat);
        sphere.position.copy(pos);
        sphere.castShadow = true;
        sphere.userData = {
          isInteractive: true,
          idx: i,
          baseY: pos.y,
          isFloating: isActive || isRoot,
          title: `Heap Node [${i}]`,
          details: {
            Variable: 'heap',
            Index: i,
            Value: val,
            Type: heapInfo.heapType === 'max' ? 'Max Heap Node' : 'Min Heap Node',
            ParentIndex: i > 0 ? Math.floor((i - 1) / 2) : 'None (Root)',
            LeftChildIdx: 2 * i + 1 < n ? 2 * i + 1 : 'None',
            RightChildIdx: 2 * i + 2 < n ? 2 * i + 2 : 'None',
            SourceLine: `Line ${currentStep?.line || 1}`
          }
        };
        group.add(sphere);

        const label = createSprite(`${val}`, `heap[${i}]`, isDark, isActive || isRoot);
        label.position.set(pos.x, pos.y + 1.85, pos.z);
        group.add(label);
      }

      // 3. Synchronized Compact Array Bar at the bottom (y = -4.8)
      const arrSpacing = Math.min(2.4, 24 / Math.max(1, n));
      const arrStartX = -((n - 1) * arrSpacing) / 2;
      for (let i = 0; i < n; i++) {
        const isActive = activeIndices.includes(i);
        const boxGeo = new THREE.BoxGeometry(arrSpacing * 0.84, 1.1, 1.1);
        const boxMat = new THREE.MeshStandardMaterial({
          color: isActive ? 0x06b6d4 : (isDark ? 0x2563eb : 0x3b82f6),
          emissive: isActive ? 0x0891b2 : (isDark ? 0x1d4ed8 : 0x1e40af),
          emissiveIntensity: isActive ? 0.7 : 0.24
        });
        const x = arrStartX + i * arrSpacing;
        const box = new THREE.Mesh(boxGeo, boxMat);
        box.position.set(x, -4.8, 0);
        group.add(box);

        const sprite = createSprite(String(items[i]), `idx ${i}`, isDark, isActive);
        sprite.scale.set(1.8, 0.7, 1);
        sprite.position.set(x, -4.8, 0.9);
        group.add(sprite);
      }
    } else {
      // ================= 3D HASH TABLE (BUCKETS + COLLISION CHAINS) =================
      const { buckets, activeBucket, activeKey } = hashInfo;
      const numBuckets = buckets.length;
      if (numBuckets === 0) return;

      const spacingY = Math.min(2.1, 16 / Math.max(1, numBuckets));
      const startY = ((numBuckets - 1) * spacingY) / 2;
      const bucketX = -7.5;

      buckets.forEach((b, idx) => {
        const y = startY - idx * spacingY;
        const isBucketActive = activeBucket === b.index;

        // Bucket Slot Box
        const bucketGeo = new THREE.BoxGeometry(2.6, spacingY * 0.78, 1.4);
        const bucketMat = new THREE.MeshStandardMaterial({
          color: isBucketActive ? 0x06b6d4 : (isDark ? 0x2563eb : 0x3b82f6),
          emissive: isBucketActive ? 0x0891b2 : (isDark ? 0x1d4ed8 : 0x1e40af),
          emissiveIntensity: isBucketActive ? 0.75 : 0.26,
          metalness: 0.45,
          roughness: 0.28
        });
        const bucketMesh = new THREE.Mesh(bucketGeo, bucketMat);
        bucketMesh.position.set(bucketX, y, 0);
        bucketMesh.userData = {
          isInteractive: true,
          idx,
          baseY: y,
          isFloating: isBucketActive,
          title: `Hash Bucket #${b.index}`,
          details: {
            Variable: 'hash_table',
            BucketIndex: b.index,
            Type: 'Hash Bucket Slot',
            ChainLength: b.chain.length,
            Entries: b.chain.map(e => `${e.key}: ${JSON.stringify(e.value)}`).join(', ') || 'Empty',
            SourceLine: `Line ${currentStep?.line || 1}`
          }
        };
        group.add(bucketMesh);

        const bSprite = createSprite(`Bucket [${b.index}]`, `${b.chain.length} item(s)`, isDark, isBucketActive);
        bSprite.scale.set(2.2, 0.78, 1);
        bSprite.position.set(bucketX, y, 1.0);
        group.add(bSprite);

        // Render Linked Collision Chain extending to the right
        b.chain.forEach((entry, cIdx) => {
          const entryX = bucketX + 4.2 + cIdx * 4.2;
          const isEntryActive = isBucketActive || (activeKey !== null && String(entry.key) === activeKey);

          // Arrow from previous slot/node to this chain node
          const prevRightX = cIdx === 0 ? bucketX + 1.35 : entryX - 4.2 + 1.5;
          const currLeftX = entryX - 1.5;
          const arrowLen = Math.max(0.2, currLeftX - prevRightX);
          const shaftGeo = new THREE.CylinderGeometry(0.1, 0.1, arrowLen, 10);
          const shaftMat = new THREE.MeshStandardMaterial({
            color: isEntryActive ? 0x10b981 : 0x38bdf8,
            emissive: isEntryActive ? 0x059669 : 0x0284c7,
            emissiveIntensity: 0.55
          });
          const shaft = new THREE.Mesh(shaftGeo, shaftMat);
          shaft.rotation.z = Math.PI / 2;
          shaft.position.set((prevRightX + currLeftX) / 2, y, 0);
          group.add(shaft);

          // Entry 3D Capsule/Box
          const entryGeo = new THREE.BoxGeometry(2.9, spacingY * 0.74, 1.3);
          const entryMat = new THREE.MeshStandardMaterial({
            color: isEntryActive ? 0x10b981 : (isDark ? 0x0284c7 : 0x38bdf8),
            emissive: isEntryActive ? 0x059669 : 0x0369a1,
            emissiveIntensity: isEntryActive ? 0.8 : 0.35,
            metalness: 0.5,
            roughness: 0.24
          });
          const entryMesh = new THREE.Mesh(entryGeo, entryMat);
          entryMesh.position.set(entryX, y, 0);
          entryMesh.userData = {
            isInteractive: true,
            idx: idx * 10 + cIdx,
            baseY: y,
            isFloating: isEntryActive,
            title: `Key "${entry.key}"`,
            details: {
              Variable: 'hash_table',
              Key: entry.key,
              Value: entry.value,
              Type: 'Hash Table Entry',
              Bucket: b.index,
              ChainPosition: cIdx,
              SourceLine: `Line ${currentStep?.line || 1}`
            }
          };
          group.add(entryMesh);

          const eSprite = createSprite(`${entry.key} : ${JSON.stringify(entry.value)}`, `hash → [${b.index}]`, isDark, isEntryActive);
          eSprite.scale.set(2.45, 0.82, 1);
          eSprite.position.set(entryX, y, 0.95);
          group.add(eSprite);
        });
      });
    }
  }, [mode, heapInfo, hashInfo, activeIndices, eventType, isDark, currentStep?.line]);

  const createSprite = (mainText: string, subText: string, dark: boolean, active: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 90;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = active
        ? (dark ? '#06b6d4' : '#0284c7')
        : (dark ? 'rgba(9, 13, 22, 0.94)' : 'rgba(255, 255, 255, 0.96)');
      ctx.roundRect(4, 4, 232, 82, 10);
      ctx.fill();

      ctx.strokeStyle = active ? '#38bdf8' : (dark ? '#3b82f6' : '#94a3b8');
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.font = 'bold 26px "JetBrains Mono", monospace';
      ctx.fillStyle = active ? (dark ? '#090d16' : '#ffffff') : (dark ? '#f8fafc' : '#0f172a');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mainText.length > 13 ? mainText.slice(0, 12) + '…' : mainText, 120, 32);

      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.fillStyle = active ? (dark ? '#083344' : '#e0f2fe') : (dark ? '#94a3b8' : '#475569');
      ctx.fillText(subText, 120, 62);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.scale.set(2.45, 0.94, 1);
    return sprite;
  };

  const handleResetCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    controls.target.set(0, 0, 0);
    camera.position.set(0, 8, 30);
    controls.update();
  };

  const handleFit = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const group = groupRef.current;
    if (!camera || !controls || !group || group.children.length === 0) return;

    const box = new THREE.Box3().setFromObject(group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);

    controls.target.copy(center);
    const maxDim = Math.max(size.x, size.y, 12);
    camera.position.set(center.x, center.y + 2, maxDim * 1.45);
    controls.update();
  };

  return (
    <div className={`relative w-full h-full min-h-[420px] select-none overflow-hidden transition-colors ${
      isDark ? 'bg-[#090D16]' : 'bg-[#F8FAFC]'
    }`}>
      <div ref={mountRef} className="w-full h-full min-h-[420px]" />

      {/* Top Left HUD */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none font-mono">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-sm pointer-events-auto ${
          isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          {mode === 'heap' ? (
            <>
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-xs font-bold">
                {heapInfo.heapType === 'max' ? 'Max Heap' : 'Min Heap'} (Tree + Array)
              </span>
              <span className="text-slate-500">•</span>
              <span className="text-xs font-bold">{heapInfo.items.length} Elements</span>
            </>
          ) : (
            <>
              <Database className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-xs font-bold">Hash Table (Buckets & Chaining)</span>
              <span className="text-slate-500">•</span>
              <span className="text-xs font-bold">{hashInfo.buckets.length} Buckets</span>
            </>
          )}
        </div>

        {mode === 'heap' && heapInfo.items.length > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <span>Root ({heapInfo.heapType === 'max' ? 'Max' : 'Min'}): {JSON.stringify(heapInfo.items[0])}</span>
          </div>
        )}

        {mode === 'hashtable' && hashInfo.activeKey && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <span>Active Key: "{hashInfo.activeKey}" {hashInfo.activeBucket !== null ? `→ Bucket [${hashInfo.activeBucket}]` : ''}</span>
          </div>
        )}
      </div>

      {/* Top Right Camera Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-auto">
        <button
          onClick={handleFit}
          className={`p-2 rounded-lg border text-xs shadow-sm backdrop-blur-md transition-all active:scale-95 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
          title="Fit to Viewport"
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

      {/* Inspector Card */}
      {selectedInfo && (
        <div className={`absolute bottom-3 right-3 z-10 p-3.5 rounded-lg border backdrop-blur-xl shadow-xl w-64 font-mono text-xs ${
          isDark ? 'bg-slate-900/95 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700/50">
            <span className="font-bold text-cyan-400">{selectedInfo.title}</span>
            <button onClick={() => setSelectedInfo(null)} className="text-slate-400 hover:text-white p-0.5 rounded">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-1.5">
            {Object.entries(selectedInfo.details).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2">
                <span className="text-slate-400">{k}:</span>
                <span className="font-bold text-emerald-400 truncate">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className={`absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-3 text-[10px] font-mono px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-sm pointer-events-none ${
        isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white/90 border-slate-300 text-slate-700'
      }`}>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400"></span>
          <span>{mode === 'heap' ? 'Active Heap Node' : 'Active Bucket'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
          <span>{mode === 'heap' ? 'Root (Min/Max)' : 'Key-Value Chain Node'}</span>
        </div>
        {mode === 'heap' && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
            <span>Heapify / Sift Swap</span>
          </div>
        )}
      </div>
    </div>
  );
};

