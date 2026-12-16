import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ExecutionStep } from '../types/events';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToThreeNumber, hexToRgba } from '../theme/colorUtils';
import { 
  RotateCcw, 
  Maximize2, 
  Box, 
  Grid,
  X 
} from 'lucide-react';

interface Array3DVisualizerProps {
  currentStep?: ExecutionStep;
  is3D?: boolean;
  onToggle3D?: () => void;
  theme?: string;
  onSelectIndex?: (idx: number | null) => void;
}

export const Array3DVisualizer: React.FC<Array3DVisualizerProps> = ({
  currentStep,
  is3D = true,
  onToggle3D,
  theme = 'dark',
  onSelectIndex
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const arrayGroupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const { displayTheme } = useVihangaTheme();
  const vt = displayTheme.tokens;
  const isDark = theme === 'dark';

  // Extract 1D or 2D array data from step
  const rawData = currentStep?.activeData;

  const isMatrix = useMemo(() => {
    if (currentStep?.structureType === 'matrix') return true;
    if (rawData && typeof rawData === 'object' && !Array.isArray(rawData) && Array.isArray(rawData.matrix)) return true;
    if (Array.isArray(rawData) && rawData.length > 0 && Array.isArray(rawData[0])) return true;
    return false;
  }, [rawData, currentStep?.structureType]);

  const matrixElements: any[][] = useMemo(() => {
    if (!isMatrix) return [];
    if (rawData && typeof rawData === 'object' && Array.isArray(rawData.matrix)) return rawData.matrix;
    if (Array.isArray(rawData) && Array.isArray(rawData[0])) return rawData;
    return [];
  }, [isMatrix, rawData]);

  const activeMatrixCell: [number, number] | null = useMemo(() => {
    if (!isMatrix) return null;
    if (rawData && typeof rawData === 'object' && Array.isArray(rawData.activeCell) && rawData.activeCell.length === 2) {
      return [Number(rawData.activeCell[0]), Number(rawData.activeCell[1])];
    }
    const vars = currentStep?.variables || {};
    const r = vars.r ?? vars.row ?? vars.i;
    const c = vars.c ?? vars.col ?? vars.j;
    if (typeof r === 'number' && typeof c === 'number') {
      return [r, c];
    }
    return null;
  }, [isMatrix, rawData, currentStep?.variables]);

  const arrayVarName = useMemo(() => {
    const vars = currentStep?.variables || {};
    if (isMatrix) {
      if (rawData && typeof rawData === 'object' && typeof rawData.name === 'string') return rawData.name;
      for (const k of ['matrix', 'grid', 'board', 'dp', 'table']) {
        if (Array.isArray(vars[k])) return k;
      }
    } else {
      const evVar = currentStep?.event?.variable;
      if (evVar && Array.isArray(vars[evVar])) return evVar;
      if (Array.isArray(rawData)) {
        const rawJson = JSON.stringify(rawData);
        for (const [k, v] of Object.entries(vars)) {
          if (Array.isArray(v) && JSON.stringify(v) === rawJson) return k;
        }
      }
      for (const k of ['sorted_arr', 'sorted_list', 'merged', 'result', 'numbers', 'arr', 'nums', 'data', 'items', 'values', 'list_a']) {
        if (Array.isArray(vars[k])) return k;
      }
    }
    const anyListKey = Object.keys(vars).find(k => Array.isArray(vars[k]));
    return anyListKey || (isMatrix ? 'matrix' : 'arr');
  }, [isMatrix, rawData, currentStep?.variables, currentStep?.event?.variable]);

  const arrayElements: any[] = useMemo(() => {
    if (isMatrix) return [];
    if (Array.isArray(rawData)) return rawData;
    if (currentStep?.variables) {
      const evVar = currentStep?.event?.variable;
      if (evVar && Array.isArray(currentStep.variables[evVar])) {
        return currentStep.variables[evVar];
      }
      for (const key of ['sorted_arr', 'sorted_list', 'merged', 'result', 'numbers', 'arr', 'nums', 'data', 'items', 'values', 'list_a']) {
        if (Array.isArray(currentStep.variables[key])) {
          return currentStep.variables[key];
        }
      }
      const anyList = Object.values(currentStep.variables).find(v => Array.isArray(v));
      if (Array.isArray(anyList)) return anyList;
    }
    return [];
  }, [isMatrix, rawData, currentStep]);

  const activeIndices = useMemo(() => currentStep?.activeIndices || [], [currentStep]);
  const sortedIndices = useMemo(() => currentStep?.sortedIndices || [], [currentStep]);
  const pointers = useMemo(() => currentStep?.pointers || {}, [currentStep]);
  const eventType = currentStep?.event?.type;

  // Adjust camera position when switching 2D / 3D
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (is3D) {
      camera.position.set(0, isMatrix ? 16 : 10, isMatrix ? 24 : 26);
      controls.enableRotate = true;
    } else {
      camera.position.set(0, isMatrix ? 26 : 0, isMatrix ? 0.01 : 28);
      controls.enableRotate = false;
    }
    controls.target.set(0, 0, 0);
    controls.update();
  }, [is3D, isMatrix]);

  // Initialize Three.js Scene & Controls
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(hexToThreeNumber(vt.vizBg, isDark ? 0x090d16 : 0xf8fafc));

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 10, 26);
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

    // Studio Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 0.92 : 1.12);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.1 : 0.9);
    dirLight.position.set(14, 22, 16);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(hexToThreeNumber(vt.vizActive, isDark ? 0x06b6d4 : 0x3b82f6), isDark ? 1.25 : 0.65, 55);
    pointLight.position.set(0, -4, 8);
    scene.add(pointLight);

    // Subtle Ground Grid (non-dominant so 3D blocks and labels stand out)
    const gridHex = hexToThreeNumber(vt.vizGrid, isDark ? 0x1e293b : 0xcbd5e1);
    const floorGrid = new THREE.GridHelper(40, 20, gridHex, gridHex);
    floorGrid.position.y = -3.8;
    floorGrid.name = 'floorGrid';
    if (Array.isArray(floorGrid.material)) {
      floorGrid.material.forEach(m => { m.transparent = true; m.opacity = 0.24; });
    } else {
      (floorGrid.material as THREE.Material).transparent = true;
      (floorGrid.material as THREE.Material).opacity = 0.24;
    }
    scene.add(floorGrid);

    const arrayGroup = new THREE.Group();
    scene.add(arrayGroup);
    arrayGroupRef.current = arrayGroup;

    // Animation Loop
    let time = 0;
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      time += 0.035;
      controls.update();

      if (arrayGroupRef.current) {
        arrayGroupRef.current.children.forEach(child => {
          if (child.userData && child.userData.isFloating) {
            child.position.y = child.userData.baseY + Math.sin(time + (child.userData.index || 0) * 0.7) * 0.22;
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

  // Raycasting for interactive block selection
  useEffect(() => {
    const container = mountRef.current;
    const camera = cameraRef.current;
    const arrayGroup = arrayGroupRef.current;
    if (!container || !camera || !arrayGroup) return;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = arrayGroup.children.filter(c => c.userData && c.userData.isBlockMesh);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const uData = intersects[0].object.userData;
        if (uData.isMatrixCell) {
          setSelectedCell([uData.row, uData.col]);
          setSelectedIndex(null);
        } else {
          const clickedIdx = uData.index;
          setSelectedIndex(prev => (prev === clickedIdx ? null : clickedIdx));
          setSelectedCell(null);
          if (onSelectIndex) onSelectIndex(clickedIdx);
        }
      } else {
        setSelectedIndex(null);
        setSelectedCell(null);
        if (onSelectIndex) onSelectIndex(null);
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = arrayGroup.children.filter(c => c.userData && c.userData.isBlockMesh);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        container.style.cursor = 'pointer';
        setHoveredIndex(intersects[0].object.userData.index);
      } else {
        container.style.cursor = 'default';
        setHoveredIndex(null);
      }
    };

    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointermove', handlePointerMove);

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handlePointerMove);
    };
  }, [onSelectIndex]);

  // Rebuild 3D Array or 2D Matrix Blocks when step or data changes
  useEffect(() => {
    const group = arrayGroupRef.current;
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

    if (isMatrix) {
      const rows = matrixElements.length;
      if (rows === 0) return;
      const cols = Math.max(...matrixElements.map(r => (Array.isArray(r) ? r.length : 0)), 1);
      const spacing = Math.min(3.1, 24 / Math.max(rows, cols, 1));
      const blockSize = spacing * 0.82;
      const startX = -((cols - 1) * spacing) / 2;
      const startZ = -((rows - 1) * spacing) / 2;

      matrixElements.forEach((rowArr, r) => {
        if (!Array.isArray(rowArr)) return;
        rowArr.forEach((val, c) => {
          const flatIdx = r * cols + c;
          const isActive = activeMatrixCell !== null && activeMatrixCell[0] === r && activeMatrixCell[1] === c;
          const isSelected = selectedCell !== null && selectedCell[0] === r && selectedCell[1] === c;
          const isHovered = hoveredIndex === flatIdx;

          const numVal = typeof val === 'number' ? Math.max(1, Math.min(50, Math.abs(val))) : 10;
          const blockHeight = Math.max(1.3, Math.min(4.0, 1.1 + (numVal / 40) * 2.4));

          let blockColor = isDark ? 0x2563eb : 0x3b82f6;
          let emissiveColor = isDark ? 0x1d4ed8 : 0x2563eb;
          let emissiveIntensity = isDark ? 0.25 : 0.14;

          if (isActive) {
            blockColor = eventType === 'ARRAY_UPDATE' ? 0x10b981 : 0x06b6d4;
            emissiveColor = eventType === 'ARRAY_UPDATE' ? 0x059669 : 0x0891b2;
            emissiveIntensity = 0.85;
          } else if (isSelected) {
            blockColor = 0x14b8a6;
            emissiveColor = 0x0d9488;
            emissiveIntensity = 0.7;
          } else if (isHovered) {
            blockColor = 0x38bdf8;
            emissiveIntensity = 0.45;
          }

          const geo = new THREE.BoxGeometry(blockSize, blockHeight, blockSize);
          const mat = new THREE.MeshStandardMaterial({
            color: blockColor,
            emissive: emissiveColor,
            emissiveIntensity,
            metalness: isActive || isSelected ? 0.82 : 0.5,
            roughness: isActive || isSelected ? 0.18 : 0.3
          });

          const posX = startX + c * spacing;
          const posZ = startZ + r * spacing;
          const posY = blockHeight / 2 - 2.0;

          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(posX, posY, posZ);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData = {
            isBlockMesh: true,
            isMatrixCell: true,
            row: r,
            col: c,
            index: flatIdx,
            value: val,
            baseY: posY,
            isFloating: isActive || isSelected
          };
          group.add(mesh);

          const valSprite = createTextSprite(String(val), `${arrayVarName}[${r}][${c}]`, isDark, isActive || isSelected);
          valSprite.position.set(posX, posY + blockHeight / 2 + 1.15, posZ);
          group.add(valSprite);

          const idxSprite = createIndexSprite(`[${r}][${c}]`, isDark, isActive || isSelected);
          idxSprite.position.set(posX, -2.55, posZ + blockSize * 0.45);
          group.add(idxSprite);
        });
      });
      return;
    }

    const n = arrayElements.length;
    if (n === 0) return;

    const spacing = Math.min(3.5, 30 / Math.max(1, n));
    const blockWidth = Math.max(1.35, Math.min(2.6, spacing * 0.84));
    const blockDepth = blockWidth;
    const startX = -((n - 1) * spacing) / 2;

    // Max numeric value for proportional height scaling
    const maxNumeric = Math.max(
      10,
      ...arrayElements.map(v => (typeof v === 'number' ? Math.abs(v) : 15))
    );

    const hasSearchBounds = typeof pointers.low === 'number' && typeof pointers.high === 'number';

    arrayElements.forEach((val, i) => {
      const isActive = activeIndices.includes(i);
      const isSorted = sortedIndices.includes(i) || eventType === 'MERGE_COMPLETE';
      const isSelected = selectedIndex === i;
      const isHovered = hoveredIndex === i;

      const isCompare = isActive && eventType === 'COMPARE';
      const isSwap = isActive && eventType === 'SWAP';
      const isUpdate = isActive && (eventType === 'ARRAY_UPDATE' || eventType === 'INSERT');
      const isDelete = isActive && eventType === 'DELETE';
      const isFound = isActive && eventType === 'TARGET_FOUND';

      const inSearchRange = hasSearchBounds
        ? i >= Number(pointers.low) && i <= Number(pointers.high)
        : true;

      const numVal = typeof val === 'number' ? Math.abs(val) : 15;
      const blockHeight = Math.max(1.65, Math.min(5.6, 1.45 + (numVal / maxNumeric) * 3.8));

      // Crisp Royal Steel Blue baseline or custom theme node color
      const baseNodeHex = hexToThreeNumber(vt.vizNode, isDark ? 0x2563eb : 0x3b82f6);
      let blockColor = baseNodeHex;
      let emissiveColor = baseNodeHex;
      let emissiveIntensity = isDark ? 0.26 : 0.14;

      if (isFound) {
        blockColor = hexToThreeNumber(vt.vizCompleted, 0x10b981);
        emissiveColor = blockColor;
        emissiveIntensity = 0.85;
      } else if (isSwap) {
        blockColor = hexToThreeNumber(vt.vizSwap, 0xec4899);
        emissiveColor = blockColor;
        emissiveIntensity = 0.82;
      } else if (isCompare) {
        blockColor = hexToThreeNumber(vt.vizCompare, 0xf59e0b);
        emissiveColor = blockColor;
        emissiveIntensity = 0.8;
      } else if (isUpdate) {
        blockColor = hexToThreeNumber(vt.vizActive, 0x06b6d4);
        emissiveColor = blockColor;
        emissiveIntensity = 0.78;
      } else if (isDelete) {
        blockColor = hexToThreeNumber(vt.vizRemoved, 0xef4444);
        emissiveColor = blockColor;
        emissiveIntensity = 0.82;
      } else if (isActive) {
        blockColor = hexToThreeNumber(vt.vizActive, 0x06b6d4);
        emissiveColor = blockColor;
        emissiveIntensity = 0.75;
      } else if (isSorted) {
        blockColor = hexToThreeNumber(vt.vizCompleted, 0x10b981);
        emissiveColor = blockColor;
        emissiveIntensity = 0.5;
      } else if (isSelected) {
        blockColor = hexToThreeNumber(vt.vizSelected, 0x14b8a6);
        emissiveColor = blockColor;
        emissiveIntensity = 0.68;
      } else if (isHovered) {
        blockColor = hexToThreeNumber(vt.vizActive, 0x38bdf8);
        emissiveIntensity = 0.45;
      }

      const blockGeo = new THREE.BoxGeometry(blockWidth, blockHeight, blockDepth);
      const blockMat = new THREE.MeshStandardMaterial({
        color: blockColor,
        emissive: emissiveColor,
        emissiveIntensity,
        transparent: !inSearchRange,
        opacity: inSearchRange ? 1.0 : 0.35,
        metalness: isActive || isSelected || isSorted ? 0.82 : 0.5,
        roughness: isActive || isSelected || isSorted ? 0.18 : 0.3
      });

      const blockMesh = new THREE.Mesh(blockGeo, blockMat);
      const posX = startX + i * spacing;
      const posY = blockHeight / 2 - 2;
      blockMesh.position.set(posX, posY, 0);
      blockMesh.castShadow = true;
      blockMesh.receiveShadow = true;
      blockMesh.userData = {
        isBlockMesh: true,
        index: i,
        value: val,
        baseY: posY,
        isFloating: isActive || isSelected
      };
      group.add(blockMesh);

      // Value + Variable Label Badge (Top of Block)
      const valSprite = createTextSprite(String(val), `${arrayVarName}[${i}]`, isDark, isActive || isSelected);
      valSprite.position.set(posX, posY + blockHeight / 2 + 1.25, 0);
      group.add(valSprite);

      // Index Label Badge (Below Block)
      const idxSprite = createIndexSprite(`idx: ${i}`, isDark, isActive || isSelected);
      idxSprite.position.set(posX, -2.75, 0);
      group.add(idxSprite);

      // Render Algorithm Pointer Tags (low, mid, high, i, j, pivot, min_idx) for this index
      const matchingPointers = Object.entries(pointers)
        .filter(([, pVal]) => Number(pVal) === i)
        .map(([pName]) => pName.toUpperCase());

      if (matchingPointers.length > 0) {
        const ptrLabel = matchingPointers.join(' / ');
        const ptrColor = matchingPointers.includes('MID') || matchingPointers.includes('PIVOT')
          ? '#f59e0b'
          : matchingPointers.includes('HIGH') || matchingPointers.includes('RIGHT')
          ? '#38bdf8'
          : '#10b981';
        const ptrSprite = createPointerSprite(`${ptrLabel} ▲`, ptrColor);
        ptrSprite.position.set(posX, -3.55, 0);
        group.add(ptrSprite);
      }
    });
  }, [
    arrayElements,
    matrixElements,
    isMatrix,
    activeMatrixCell,
    activeIndices,
    sortedIndices,
    pointers,
    eventType,
    selectedIndex,
    selectedCell,
    hoveredIndex,
    isDark,
    arrayVarName,
    vt
  ]);

  // Live update 3D background & floor grid without tearing down controls
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(hexToThreeNumber(vt.vizBg, isDark ? 0x090d16 : 0xf8fafc));
      const oldGrid = sceneRef.current.getObjectByName('floorGrid') as THREE.GridHelper | undefined;
      if (oldGrid) {
        sceneRef.current.remove(oldGrid);
        const gridHex = hexToThreeNumber(vt.vizGrid, isDark ? 0x1e293b : 0xcbd5e1);
        const newGrid = new THREE.GridHelper(40, 20, gridHex, gridHex);
        newGrid.position.y = -3.8;
        newGrid.name = 'floorGrid';
        if (Array.isArray(newGrid.material)) {
          newGrid.material.forEach(m => { m.transparent = true; m.opacity = 0.24; });
        } else {
          (newGrid.material as THREE.Material).transparent = true;
          (newGrid.material as THREE.Material).opacity = 0.24;
        }
        sceneRef.current.add(newGrid);
      }
    }
  }, [vt.vizBg, vt.vizGrid, isDark]);

  const createTextSprite = (text: string, subText: string, _dark: boolean, active: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 104;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = active
        ? hexToRgba(vt.vizActive, 0.94)
        : hexToRgba(vt.vizLabelBg, 0.95);
      ctx.roundRect(4, 4, 248, 96, 12);
      ctx.fill();

      ctx.strokeStyle = active ? vt.vizActive : vt.vizNode;
      ctx.lineWidth = active ? 4 : 3;
      ctx.stroke();

      ctx.font = 'bold 34px "JetBrains Mono", Inter, monospace';
      ctx.fillStyle = active ? '#ffffff' : vt.vizLabelText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.length > 9 ? text.slice(0, 8) + '…' : text, 128, 38);

      ctx.font = 'bold 18px "JetBrains Mono", Inter, monospace';
      ctx.fillStyle = active ? '#ffffff' : vt.accent;
      ctx.fillText(subText.length > 16 ? subText.slice(0, 15) + '…' : subText, 128, 76);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.scale.set(2.75, 1.12, 1);
    return sprite;
  };

  const createIndexSprite = (text: string, dark: boolean, active: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = 180;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = active ? (dark ? '#0284c7' : '#0369a1') : (dark ? 'rgba(15, 23, 42, 0.94)' : '#f1f5f9');
      ctx.roundRect(4, 4, 172, 56, 10);
      ctx.fill();

      ctx.strokeStyle = active ? '#38bdf8' : (dark ? '#475569' : '#cbd5e1');
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.font = 'bold 24px "JetBrains Mono", monospace';
      ctx.fillStyle = active ? '#ffffff' : (dark ? '#cbd5e1' : '#334155');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 90, 32);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 11;
    sprite.scale.set(2.05, 0.72, 1);
    return sprite;
  };

  const createPointerSprite = (text: string, colorHex: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 56;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = colorHex;
      ctx.roundRect(4, 4, 184, 48, 8);
      ctx.fill();

      ctx.font = 'bold 22px "JetBrains Mono", monospace';
      ctx.fillStyle = '#090d16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 96, 28);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.scale.set(2.15, 0.62, 1);
    return sprite;
  };

  const handleResetCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    controls.target.set(0, 0, 0);
    camera.position.set(0, isMatrix ? 16 : 10, isMatrix ? 24 : 26);
    controls.update();
  };

  const handleFitArray = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const group = arrayGroupRef.current;
    if (!camera || !controls || !group || group.children.length === 0) return;

    const box = new THREE.Box3().setFromObject(group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);

    controls.target.copy(center);
    const maxDim = Math.max(size.x, size.y, size.z, 10);
    camera.position.set(center.x, center.y + (isMatrix ? 12 : 4), maxDim * 1.55);
    controls.update();
  };

  const pointerEntries = Object.entries(pointers);

  return (
    <div className={`relative w-full h-full min-h-[420px] select-none overflow-hidden transition-colors ${
      isDark ? 'bg-[#090D16]' : 'bg-[#F8FAFC]'
    }`}>
      {/* Three.js Canvas */}
      <div ref={mountRef} className="w-full h-full min-h-[420px]" />

      {/* Top Left: Array / Matrix HUD */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none font-mono">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-sm pointer-events-auto ${
          isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          {isMatrix ? <Grid className="w-3.5 h-3.5 text-cyan-400" /> : <Box className="w-3.5 h-3.5 text-cyan-400" />}
          <span className="text-xs font-bold text-cyan-400">{arrayVarName}</span>
          <span className="text-slate-500">•</span>
          {isMatrix ? (
            <>
              <span className="text-xs font-bold">2D Matrix</span>
              <span className="text-slate-500">•</span>
              <span className="text-xs font-bold">
                {matrixElements.length} × {matrixElements[0]?.length || 0}
              </span>
            </>
          ) : (
            <>
              <span className="text-xs font-bold">Length: {arrayElements.length}</span>
              <span className="text-slate-500">•</span>
              <span className="text-xs font-bold">
                {arrayElements.length > 0 ? `Indices 0..${arrayElements.length - 1}` : 'Empty Array []'}
              </span>
            </>
          )}
        </div>

        {!isMatrix && activeIndices.length > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-500 dark:text-cyan-300 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <span className="w-2 h-2 rounded-sm bg-cyan-400 animate-pulse"></span>
            <span>
              {arrayVarName}[{activeIndices.join(', ')}] = {activeIndices.map(idx => JSON.stringify(arrayElements[idx])).join(', ')}
            </span>
          </div>
        )}

        {isMatrix && activeMatrixCell && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-500 dark:text-cyan-300 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <span className="w-2 h-2 rounded-sm bg-cyan-400 animate-pulse"></span>
            <span>
              {arrayVarName}[{activeMatrixCell[0]}][{activeMatrixCell[1]}] = {JSON.stringify(matrixElements[activeMatrixCell[0]]?.[activeMatrixCell[1]])}
            </span>
          </div>
        )}

        {pointerEntries.length > 0 && (
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono backdrop-blur-md ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-amber-300' : 'bg-white/95 border-slate-300 text-amber-700'
          }`}>
            {pointerEntries.map(([k, v]) => (
              <span key={k} className="font-bold">
                {k}={v}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Hover Tooltip (1D Array) */}
      {!isMatrix && hoveredIndex !== null && hoveredIndex !== selectedIndex && arrayElements[hoveredIndex] !== undefined && (
        <div className={`absolute top-14 left-3 z-20 px-3.5 py-2.5 rounded-xl border shadow-lg backdrop-blur-md pointer-events-none font-mono text-xs space-y-1 ${
          isDark ? 'bg-slate-900/95 border-cyan-500/50 text-slate-100' : 'bg-white/95 border-indigo-300 text-slate-900'
        }`}>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400"></span>
            <span className="font-bold text-cyan-400">{arrayVarName}[{hoveredIndex}]</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">Array Element</span>
          </div>
          <div className="text-[11px]">
            Value: <strong className="text-emerald-400">{JSON.stringify(arrayElements[hoveredIndex])}</strong> • Index: <strong className="text-sky-400">{hoveredIndex}</strong> • State: <strong className="text-amber-400">{activeIndices.includes(hoveredIndex) ? 'ACTIVE' : sortedIndices.includes(hoveredIndex) ? 'SORTED' : 'IDLE'}</strong>
          </div>
        </div>
      )}

      {/* Top Right: Camera Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-auto">
        <button
          onClick={handleFitArray}
          className={`p-2 rounded-lg border text-xs shadow-sm backdrop-blur-md transition-all active:scale-95 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
          title="Fit Array to Viewport"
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

      {/* Interactive Node Inspector (1D Array Element) */}
      {!isMatrix && selectedIndex !== null && arrayElements[selectedIndex] !== undefined && (
        <div className={`absolute top-16 right-3 z-20 p-4 rounded-2xl border backdrop-blur-xl shadow-xl w-72 font-mono text-xs ${
          isDark ? 'bg-slate-900/95 border-slate-700/80 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-700/50">
            <span className="font-bold text-cyan-400">Interactive Node Inspector</span>
            <button
              onClick={() => setSelectedIndex(null)}
              className="text-slate-400 hover:text-white p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Variable:</span>
              <span className="font-bold text-cyan-400">{arrayVarName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Value:</span>
              <span className="font-bold text-emerald-400">{JSON.stringify(arrayElements[selectedIndex])}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Index:</span>
              <span className="font-bold text-sky-400">{selectedIndex} (of 0..{arrayElements.length - 1})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Type:</span>
              <span className="font-semibold text-slate-200 dark:text-slate-200">Array Element</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Prev / Next:</span>
              <span className="text-slate-300">
                {selectedIndex > 0 ? `[${selectedIndex - 1}]=${JSON.stringify(arrayElements[selectedIndex - 1])}` : 'None'} | {selectedIndex < arrayElements.length - 1 ? `[${selectedIndex + 1}]=${JSON.stringify(arrayElements[selectedIndex + 1])}` : 'None'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">State:</span>
              <span className="font-bold text-cyan-300">
                {activeIndices.includes(selectedIndex) ? 'ACTIVE' : sortedIndices.includes(selectedIndex) ? 'SORTED / COMPLETED' : 'IDLE'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Source Line:</span>
              <span className="font-bold text-amber-300">Line {currentStep?.line || 1}</span>
            </div>
          </div>
        </div>
      )}

      {/* Floating Cell Inspector (2D Matrix) */}
      {isMatrix && selectedCell !== null && matrixElements[selectedCell[0]]?.[selectedCell[1]] !== undefined && (
        <div className={`absolute top-16 right-3 z-20 p-4 rounded-2xl border backdrop-blur-xl shadow-xl w-72 font-mono text-xs ${
          isDark ? 'bg-slate-900/95 border-slate-700/80 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-700/50">
            <span className="font-bold text-cyan-400">Matrix Cell Inspector</span>
            <button
              onClick={() => setSelectedCell(null)}
              className="text-slate-400 hover:text-white p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Variable:</span>
              <span className="font-bold text-cyan-400">{arrayVarName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Coordinates:</span>
              <span className="font-bold text-sky-400">[{selectedCell[0]}][{selectedCell[1]}]</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Value:</span>
              <span className="font-bold text-emerald-400">{JSON.stringify(matrixElements[selectedCell[0]][selectedCell[1]])}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Type:</span>
              <span className="text-slate-200 dark:text-slate-200">2D Matrix Element</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Source Line:</span>
              <span className="font-bold text-amber-300">Line {currentStep?.line || 1}</span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Floating Legend */}
      <div className={`absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-3 text-[10px] font-mono px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-sm pointer-events-none ${
        isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white/90 border-slate-300 text-slate-700'
      }`}>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-blue-600"></span>
          <span>Element</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400"></span>
          <span>Access / Update</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
          <span>Compare</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-sky-400"></span>
          <span>Swap</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
          <span>Found / Sorted</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-red-500"></span>
          <span>Delete</span>
        </div>
      </div>
    </div>
  );
};
