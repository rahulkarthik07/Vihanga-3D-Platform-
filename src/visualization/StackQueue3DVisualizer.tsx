import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ExecutionStep } from '../types/events';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToThreeNumber } from '../theme/colorUtils';
import { 
  RotateCcw, 
  Maximize2, 
  Layers, 
  RefreshCw,
  X 
} from 'lucide-react';

interface StackQueue3DVisualizerProps {
  currentStep?: ExecutionStep;
  isQueue?: boolean;
  is3D?: boolean;
  onToggle3D?: () => void;
  theme?: string;
  onSelectElement?: (idx: number | null) => void;
}

export const StackQueue3DVisualizer: React.FC<StackQueue3DVisualizerProps> = ({
  currentStep,
  isQueue = false,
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
  const itemsGroupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [forceCircularRing, setForceCircularRing] = useState<boolean>(false);

  const { displayTheme } = useVihangaTheme();
  const vt = displayTheme.tokens;
  const isDark = theme === 'dark';

  // Extract items from step without fake fallback when empty
  const items: any[] = useMemo(() => {
    if (Array.isArray(currentStep?.activeData)) return currentStep.activeData;
    if (currentStep?.activeData && Array.isArray(currentStep.activeData.items)) return currentStep.activeData.items;
    if (currentStep?.variables) {
      const vars = currentStep.variables;
      if (isQueue) {
        const q = vars.queue ?? vars.q ?? vars.circular_queue ?? vars.cq ?? vars.buffer;
        if (Array.isArray(q)) return q;
        if (q && typeof q === 'object' && Array.isArray(q.queue || q.items || q.buffer)) {
          return q.queue || q.items || q.buffer;
        }
      } else {
        const s = vars.stack ?? vars.s ?? vars.st ?? vars.history;
        if (Array.isArray(s)) return s;
        if (s && typeof s === 'object' && Array.isArray(s.stack || s.items)) {
          return s.stack || s.items;
        }
      }
      const anyList = Object.values(vars).find(v => Array.isArray(v));
      if (Array.isArray(anyList)) return anyList;
    }
    return [];
  }, [currentStep, isQueue]);

  // Detect capacity / circular queue properties from variables
  const capacity: number | null = useMemo(() => {
    const vars = currentStep?.variables || {};
    for (const k of ['capacity', 'max_size', 'maxsize', 'size_limit', 'k']) {
      if (typeof vars[k] === 'number' && vars[k] > 0) return vars[k];
    }
    for (const val of Object.values(vars)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const cap = (val as any).capacity ?? (val as any).max_size ?? (val as any).size;
        if (typeof cap === 'number' && cap > 0) return cap;
      }
    }
    return null;
  }, [currentStep?.variables]);

  const isCircularQueue = useMemo(() => {
    if (!isQueue) return false;
    if (forceCircularRing) return true;
    const vars = currentStep?.variables || {};
    if (vars.circular_queue || vars.cq || vars.is_circular) return true;
    if (typeof vars.front === 'number' && typeof vars.rear === 'number') return true;
    for (const val of Object.values(vars)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        if ('front' in val && 'rear' in val) return true;
      }
    }
    return false;
  }, [isQueue, forceCircularRing, currentStep?.variables]);

  const queuePointers = useMemo(() => {
    const vars = currentStep?.variables || {};
    let frontIdx = 0;
    let rearIdx = Math.max(0, items.length - 1);
    if (typeof vars.front === 'number') frontIdx = vars.front;
    if (typeof vars.rear === 'number') rearIdx = vars.rear;
    for (const val of Object.values(vars)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        if (typeof (val as any).front === 'number') frontIdx = (val as any).front;
        if (typeof (val as any).rear === 'number') rearIdx = (val as any).rear;
      }
    }
    return { frontIdx, rearIdx };
  }, [currentStep?.variables, items.length]);

  const nonNullCount = useMemo(() => items.filter(x => x !== null && x !== undefined).length, [items]);
  const isEmpty = nonNullCount === 0;
  const isFull = capacity !== null ? nonNullCount >= capacity : false;

  const eventType = currentStep?.event?.type;

  // Adjust camera when toggling 2D / 3D
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (is3D) {
      camera.position.set(0, isCircularQueue ? 16 : isQueue ? 9 : 11, isCircularQueue ? 22 : isQueue ? 25 : 27);
      controls.enableRotate = true;
    } else {
      camera.position.set(0, isCircularQueue ? 26 : 0, isCircularQueue ? 0.01 : 28);
      controls.enableRotate = false;
    }
    controls.target.set(0, 0, 0);
    controls.update();
  }, [is3D, isQueue, isCircularQueue]);

  // Initialize Three.js Scene, Camera, Lights, OrbitControls
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(isDark ? 0x090d16 : 0xf8fafc);

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, isQueue ? 9 : 11, isQueue ? 25 : 27);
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
    controls.maxDistance = 75;
    controlsRef.current = controls;

    // Atmospheric Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 0.85 : 1.1);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.0 : 0.85);
    dirLight.position.set(16, 22, 16);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(isDark ? 0x06b6d4 : 0x3b82f6, isDark ? 1.15 : 0.6, 50);
    pointLight.position.set(0, -2, 8);
    scene.add(pointLight);

    // Subtle Floor Grid (kept distinct and unobtrusive from the website dotted background)
    const floorGrid = new THREE.GridHelper(42, 24, isDark ? 0x1e3a8a : 0x94a3b8, isDark ? 0x0f172a : 0xe2e8f0);
    floorGrid.position.y = -4.5;
    const gridMat = floorGrid.material as THREE.Material;
    if (gridMat && !Array.isArray(gridMat)) {
      gridMat.transparent = true;
      gridMat.opacity = isDark ? 0.24 : 0.32;
    }
    floorGrid.name = 'floorGrid';
    scene.add(floorGrid);

    const itemsGroup = new THREE.Group();
    scene.add(itemsGroup);
    itemsGroupRef.current = itemsGroup;

    // Animation Loop
    let time = 0;
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      time += 0.03;
      controls.update();

      if (itemsGroupRef.current) {
        itemsGroupRef.current.children.forEach(child => {
          if (child.userData && child.userData.isFloating) {
            child.position.y = child.userData.baseY + Math.sin(time + (child.userData.itemIndex || 0) * 0.8) * 0.2;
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
  }, [isDark, isQueue]);

  // Raycasting for interactive element selection
  useEffect(() => {
    const container = mountRef.current;
    const camera = cameraRef.current;
    const itemsGroup = itemsGroupRef.current;
    if (!container || !camera || !itemsGroup) return;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = itemsGroup.children.filter(c => c.userData && c.userData.isItemMesh);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        const clickedIdx = intersects[0].object.userData.itemIndex;
        setSelectedIdx(prev => (prev === clickedIdx ? null : clickedIdx));
        if (onSelectElement) onSelectElement(clickedIdx);
      } else {
        setSelectedIdx(null);
        if (onSelectElement) onSelectElement(null);
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const meshes = itemsGroup.children.filter(c => c.userData && c.userData.isItemMesh);
      const intersects = raycaster.intersectObjects(meshes);

      if (intersects.length > 0) {
        container.style.cursor = 'pointer';
        setHoveredIdx(intersects[0].object.userData.itemIndex);
      } else {
        container.style.cursor = 'default';
        setHoveredIdx(null);
      }
    };

    container.addEventListener('pointerdown', handlePointerDown);
    container.addEventListener('pointermove', handlePointerMove);

    return () => {
      container.removeEventListener('pointerdown', handlePointerDown);
      container.removeEventListener('pointermove', handlePointerMove);
    };
  }, [onSelectElement]);

  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(hexToThreeNumber(vt.vizBg, isDark ? 0x090d16 : 0xf8fafc));
      const oldGrid = sceneRef.current.getObjectByName('floorGrid') as THREE.GridHelper | undefined;
      if (oldGrid) {
        sceneRef.current.remove(oldGrid);
        const gridHex = hexToThreeNumber(vt.vizGrid, isDark ? 0x1e3a8a : 0x94a3b8);
        const newGrid = new THREE.GridHelper(42, 24, gridHex, gridHex);
        newGrid.position.y = -4.5;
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

  // Rebuild 3D Stack, Linear Queue, or Circular Queue Objects
  useEffect(() => {
    const group = itemsGroupRef.current;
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

    const n = items.length;

    if (!isQueue) {
      // ================= STACK 3D RENDERING =================
      const tubeHeight = Math.max(9.5, (capacity || Math.max(n, 4)) * 1.65 + 2.5);
      const tubeGeo = new THREE.CylinderGeometry(3.2, 3.2, tubeHeight, 32, 1, true);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: isFull ? 0xf59e0b : 0x0284c7,
        transparent: true,
        opacity: isDark ? 0.16 : 0.2,
        roughness: 0.15,
        metalness: 0.8,
        side: THREE.DoubleSide
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      tubeMesh.position.set(0, tubeHeight / 2 - 3.8, 0);
      group.add(tubeMesh);

      // Pedestal Base
      const baseGeo = new THREE.CylinderGeometry(4.2, 4.4, 0.6, 32);
      const baseMat = new THREE.MeshStandardMaterial({ color: isDark ? 0x1e293b : 0xcbd5e1, metalness: 0.8 });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.set(0, -3.9, 0);
      group.add(baseMesh);

      if (n === 0) {
        const emptyTag = createTagSprite('STACK EMPTY (is_empty = True)', '#64748b');
        emptyTag.position.set(0, 0, 0);
        group.add(emptyTag);
        return;
      }

      items.forEach((val, i) => {
        const isTop = i === n - 1;
        const isSelected = selectedIdx === i;
        const isHovered = hoveredIdx === i;
        const isPop = isTop && eventType === 'STACK_POP';
        const isPush = isTop && eventType === 'STACK_PUSH';
        const isPeek = isTop && (eventType === 'STACK_PEEK' || eventType === 'ARRAY_ACCESS');

        const baseNodeHex = hexToThreeNumber(vt.vizNode, isDark ? 0x2563eb : 0x3b82f6);
        let blockColor = baseNodeHex;
        let emissiveColor = baseNodeHex;
        let emissiveIntensity = 0.26;

        if (isPop) {
          blockColor = hexToThreeNumber(vt.vizRemoved, 0xef4444);
          emissiveColor = blockColor;
          emissiveIntensity = 0.85;
        } else if (isPush) {
          blockColor = hexToThreeNumber(vt.vizCompleted, 0x10b981);
          emissiveColor = blockColor;
          emissiveIntensity = 0.82;
        } else if (isPeek) {
          blockColor = hexToThreeNumber(vt.vizCompare, 0xf59e0b);
          emissiveColor = blockColor;
          emissiveIntensity = 0.82;
        } else if (isTop) {
          blockColor = hexToThreeNumber(vt.vizActive, 0x06b6d4);
          emissiveColor = blockColor;
          emissiveIntensity = 0.75;
        } else if (isSelected) {
          blockColor = hexToThreeNumber(vt.vizSelected, 0x38bdf8);
          emissiveColor = blockColor;
          emissiveIntensity = 0.7;
        } else if (isHovered) {
          blockColor = hexToThreeNumber(vt.vizActive, 0x60a5fa);
          emissiveColor = baseNodeHex;
          emissiveIntensity = 0.42;
        }

        const blockGeo = new THREE.CylinderGeometry(2.4, 2.4, 1.3, 32);
        const blockMat = new THREE.MeshStandardMaterial({
          color: blockColor,
          emissive: emissiveColor,
          emissiveIntensity,
          metalness: isTop || isSelected ? 0.82 : 0.45,
          roughness: isTop || isSelected ? 0.18 : 0.35
        });

        const blockMesh = new THREE.Mesh(blockGeo, blockMat);
        const yPos = -3.0 + i * 1.55;
        blockMesh.position.set(0, yPos, 0);
        blockMesh.castShadow = true;
        blockMesh.userData = {
          isItemMesh: true,
          itemIndex: i,
          itemValue: val,
          baseY: yPos,
          isFloating: isTop || isSelected
        };
        group.add(blockMesh);

        // Value Label
        const labelSprite = createBadgeSprite(String(val), isDark, isTop || isSelected);
        labelSprite.position.set(0, yPos, 2.8);
        group.add(labelSprite);

        // TOP Indicator Tag
        if (isTop) {
          const topLabel = isPeek ? 'PEEK TOP ◄' : isPush ? 'PUSH TOP ◄' : 'TOP ◄';
          const topColor = isPeek ? '#f59e0b' : isPush ? '#10b981' : '#06b6d4';
          const topTag = createTagSprite(topLabel, topColor);
          topTag.position.set(4.6, yPos, 0);
          group.add(topTag);
        }
      });
    } else if (isCircularQueue) {
      // ================= CIRCULAR QUEUE 3D RING RENDERING =================
      const ringSlots = Math.max(capacity || n, 5);
      const ringRadius = Math.max(5.5, ringSlots * 0.92);

      // Torus base ring
      const torusGeo = new THREE.TorusGeometry(ringRadius, 0.35, 16, 64);
      const torusMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x1e293b : 0x94a3b8,
        metalness: 0.8,
        roughness: 0.25
      });
      const torusMesh = new THREE.Mesh(torusGeo, torusMat);
      torusMesh.rotation.x = Math.PI / 2;
      torusMesh.position.y = -1.8;
      group.add(torusMesh);

      const { frontIdx, rearIdx } = queuePointers;

      for (let i = 0; i < ringSlots; i++) {
        const angle = (i / ringSlots) * Math.PI * 2 - Math.PI / 2;
        const posX = Math.cos(angle) * ringRadius;
        const posZ = Math.sin(angle) * ringRadius;
        const val = i < items.length ? items[i] : null;
        const isOccupied = val !== null && val !== undefined;

        const isFront = isOccupied && i === frontIdx;
        const isRear = isOccupied && i === rearIdx;
        const isSelected = selectedIdx === i;

        let blockColor = isOccupied ? (isDark ? 0x2563eb : 0x3b82f6) : (isDark ? 0x0f172a : 0xe2e8f0);
        let emissiveColor = isOccupied ? (isDark ? 0x1d4ed8 : 0x1e40af) : 0x000000;
        let emissiveIntensity = isOccupied ? 0.26 : 0.05;

        if (isFront) {
          blockColor = 0x06b6d4;
          emissiveColor = 0x0891b2;
          emissiveIntensity = 0.78;
        } else if (isRear) {
          blockColor = 0x10b981;
          emissiveColor = 0x059669;
          emissiveIntensity = 0.78;
        } else if (isSelected) {
          blockColor = 0x38bdf8;
          emissiveColor = 0x0284c7;
          emissiveIntensity = 0.65;
        }

        const slotGeo = new THREE.BoxGeometry(2.1, isOccupied ? 2.0 : 0.7, 2.1);
        const slotMat = new THREE.MeshStandardMaterial({
          color: blockColor,
          emissive: emissiveColor,
          emissiveIntensity,
          transparent: !isOccupied,
          opacity: isOccupied ? 1.0 : 0.35,
          metalness: isOccupied ? 0.65 : 0.3,
          roughness: 0.25
        });

        const posY = isOccupied ? -0.6 : -1.3;
        const slotMesh = new THREE.Mesh(slotGeo, slotMat);
        slotMesh.position.set(posX, posY, posZ);
        slotMesh.userData = {
          isItemMesh: true,
          itemIndex: i,
          itemValue: val,
          baseY: posY,
          isFloating: isFront || isRear || isSelected
        };
        group.add(slotMesh);

        const badgeText = isOccupied ? String(val) : `[${i}] Empty`;
        const badgeSprite = createBadgeSprite(badgeText, isDark, isFront || isRear || isSelected);
        badgeSprite.position.set(posX, posY + 1.7, posZ);
        group.add(badgeSprite);

        if (isFront || isRear) {
          const ptrLabel = isFront && isRear ? `FRONT & REAR [${i}]` : isFront ? `FRONT [${i}]` : `REAR [${i}]`;
          const ptrColor = isFront ? '#06b6d4' : '#10b981';
          const tagSprite = createTagSprite(ptrLabel, ptrColor);
          tagSprite.position.set(posX * 1.28, posY + 2.8, posZ * 1.28);
          group.add(tagSprite);
        }
      }
    } else {
      // ================= LINEAR QUEUE 3D RENDERING =================
      const railLength = Math.max(20, n * 3.4 + 8);
      const railGeo = new THREE.BoxGeometry(railLength, 0.3, 3.4);
      const railMat = new THREE.MeshStandardMaterial({ color: isDark ? 0x1e293b : 0x94a3b8, metalness: 0.85 });
      const railMesh = new THREE.Mesh(railGeo, railMat);
      railMesh.position.set(0, -2.4, 0);
      group.add(railMesh);

      // FRONT & REAR Directional Floating Badges
      const frontTag = createTagSprite('FRONT (DEQUEUE) ◄', '#06b6d4');
      frontTag.position.set(-railLength / 2 + 3.2, 2.4, 0);
      group.add(frontTag);

      const rearTag = createTagSprite('► REAR (ENQUEUE)', '#10b981');
      rearTag.position.set(railLength / 2 - 3.2, 2.4, 0);
      group.add(rearTag);

      if (n === 0) {
        const emptyTag = createTagSprite('QUEUE EMPTY (is_empty = True)', '#64748b');
        emptyTag.position.set(0, -0.5, 0);
        group.add(emptyTag);
        return;
      }

      const spacing = 3.2;
      const startX = -((n - 1) * spacing) / 2;

      items.forEach((val, i) => {
        const isFront = i === 0;
        const isRear = i === n - 1;
        const isSelected = selectedIdx === i;
        const isHovered = hoveredIdx === i;

        const isDequeue = isFront && eventType === 'QUEUE_DEQUEUE';
        const isEnqueue = isRear && eventType === 'QUEUE_ENQUEUE';

        let blockColor = isDark ? 0x2563eb : 0x3b82f6;
        let emissiveColor = isDark ? 0x1d4ed8 : 0x1e40af;
        let emissiveIntensity = 0.26;

        if (isDequeue) {
          blockColor = 0xef4444; // Red
          emissiveColor = 0xb91c1c;
          emissiveIntensity = 0.85;
        } else if (isEnqueue) {
          blockColor = 0x10b981; // Emerald
          emissiveColor = 0x059669;
          emissiveIntensity = 0.82;
        } else if (isFront) {
          blockColor = 0x06b6d4; // Cyan Front
          emissiveColor = 0x0891b2;
          emissiveIntensity = 0.75;
        } else if (isRear) {
          blockColor = 0x10b981; // Emerald Rear
          emissiveColor = 0x047857;
          emissiveIntensity = 0.65;
        } else if (isSelected) {
          blockColor = 0x38bdf8;
          emissiveColor = 0x0284c7;
          emissiveIntensity = 0.7;
        } else if (isHovered) {
          blockColor = 0x60a5fa;
          emissiveColor = 0x2563eb;
          emissiveIntensity = 0.42;
        }

        const blockGeo = new THREE.BoxGeometry(2.4, 2.2, 2.4);
        const blockMat = new THREE.MeshStandardMaterial({
          color: blockColor,
          emissive: emissiveColor,
          emissiveIntensity,
          metalness: isFront || isRear || isSelected ? 0.78 : 0.4,
          roughness: isFront || isRear || isSelected ? 0.18 : 0.28
        });

        const blockMesh = new THREE.Mesh(blockGeo, blockMat);
        const posX = startX + i * spacing;
        const posY = -1.2;
        blockMesh.position.set(posX, posY, 0);
        blockMesh.castShadow = true;
        blockMesh.userData = {
          isItemMesh: true,
          itemIndex: i,
          itemValue: val,
          baseY: posY,
          isFloating: isFront || isRear || isSelected
        };
        group.add(blockMesh);

        // Value Label Badge
        const labelSprite = createBadgeSprite(String(val), isDark, isFront || isRear || isSelected);
        labelSprite.position.set(posX, posY + 1.8, 0);
        group.add(labelSprite);
      });
    }
  }, [items, isQueue, isCircularQueue, capacity, isFull, queuePointers, selectedIdx, hoveredIdx, eventType, isDark]);

  const createBadgeSprite = (text: string, dark: boolean, active: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.width = 216;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = active
        ? (dark ? '#06b6d4' : '#0284c7')
        : (dark ? 'rgba(9, 13, 22, 0.94)' : 'rgba(255, 255, 255, 0.96)');
      ctx.roundRect(4, 4, 208, 72, 12);
      ctx.fill();

      ctx.strokeStyle = active ? '#38bdf8' : (dark ? '#3b82f6' : '#94a3b8');
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.font = 'bold 28px "JetBrains Mono", monospace';
      ctx.fillStyle = active ? (dark ? '#090d16' : '#ffffff') : (dark ? '#f8fafc' : '#0f172a');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.length > 9 ? text.slice(0, 8) + '…' : text, 108, 40);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.scale.set(2.55, 0.96, 1);
    return sprite;
  };

  const createTagSprite = (text: string, color: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 260;
    canvas.height = 56;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = color;
      ctx.roundRect(4, 4, 252, 48, 8);
      ctx.fill();

      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillStyle = '#090d16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 130, 28);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.scale.set(2.6, 0.6, 1);
    return sprite;
  };

  const handleResetCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    controls.target.set(0, 0, 0);
    camera.position.set(0, isCircularQueue ? 16 : isQueue ? 9 : 11, isCircularQueue ? 22 : isQueue ? 25 : 27);
    controls.update();
  };

  const handleFit = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const group = itemsGroupRef.current;
    if (!camera || !controls || !group || group.children.length === 0) return;

    const box = new THREE.Box3().setFromObject(group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);

    controls.target.copy(center);
    const maxDim = Math.max(size.x, size.y, size.z, 10);
    camera.position.set(center.x, center.y + 3, maxDim * 1.5);
    controls.update();
  };

  return (
    <div className={`relative w-full h-full min-h-[420px] select-none overflow-hidden transition-colors ${
      isDark ? 'bg-[#090D16]' : 'bg-[#F8FAFC]'
    }`}>
      {/* Three.js Canvas */}
      <div ref={mountRef} className="w-full h-full min-h-[420px]" />

      {/* Top Left: Stack/Queue HUD */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none font-mono">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-sm pointer-events-auto ${
          isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <Layers className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold">
            {isCircularQueue ? 'Circular Queue' : isQueue ? 'FIFO Queue' : 'LIFO Stack'}
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-xs font-bold">
            {nonNullCount}{capacity ? ` / ${capacity}` : ''} Elements
          </span>
        </div>

        {/* Status Badges: Is Empty / Is Full / Top / Front & Rear */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold backdrop-blur-md ${
          isEmpty
            ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
            : isFull
            ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
            : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
        }`}>
          <span>is_empty: {isEmpty ? 'True' : 'False'}</span>
          {capacity !== null && (
            <>
              <span>•</span>
              <span>is_full: {isFull ? 'True' : 'False'}</span>
            </>
          )}
        </div>

        {!isEmpty && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-500 dark:text-cyan-300 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <span className="w-2 h-2 rounded-sm bg-cyan-400 animate-pulse"></span>
            {isQueue ? (
              <span>
                Front: {JSON.stringify(items[queuePointers.frontIdx] ?? items[0])} | Rear: {JSON.stringify(items[queuePointers.rearIdx] ?? items[items.length - 1])}
              </span>
            ) : (
              <span>Top (Peek): {JSON.stringify(items[items.length - 1])}</span>
            )}
          </div>
        )}
      </div>

      {/* Top Right: Camera & Mode Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-auto">
        {isQueue && (
          <button
            onClick={() => setForceCircularRing(prev => !prev)}
            className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-mono font-semibold shadow-sm backdrop-blur-md transition-all ${
              isCircularQueue
                ? 'bg-cyan-600 border-cyan-500 text-white'
                : (isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700')
            }`}
            title="Toggle Linear vs Circular Queue Ring"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isCircularQueue ? 'Ring' : 'Linear'}</span>
          </button>
        )}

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

      {/* Hover Tooltip */}
      {hoveredIdx !== null && hoveredIdx !== selectedIdx && items[hoveredIdx] !== undefined && (
        <div className={`absolute top-14 left-3 z-20 px-3 py-2 rounded-lg border backdrop-blur-md shadow-lg font-mono text-xs pointer-events-none transition-all ${
          isDark ? 'bg-slate-900/95 border-cyan-500/40 text-slate-100' : 'bg-white/95 border-cyan-500/50 text-slate-900'
        }`}>
          <div className="flex items-center gap-2 font-bold text-cyan-400">
            <span>{isQueue ? `queue[${hoveredIdx}]` : `stack[${hoveredIdx}]`}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
              {isQueue ? 'Queue Item' : 'Stack Item'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Value: <span className="text-emerald-400 font-bold">{JSON.stringify(items[hoveredIdx])}</span> • Click to inspect
          </div>
        </div>
      )}

      {/* Element Inspector */}
      {selectedIdx !== null && items[selectedIdx] !== undefined && (
        <div className={`absolute bottom-3 right-3 z-10 p-3.5 rounded-lg border backdrop-blur-xl shadow-xl w-72 font-mono text-xs ${
          isDark ? 'bg-slate-900/95 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700/50">
            <span className="font-bold text-cyan-400">Element Inspector</span>
            <button
              onClick={() => setSelectedIdx(null)}
              className="text-slate-400 hover:text-white p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Variable:</span>
              <span className="font-bold text-cyan-400">{isQueue ? 'queue' : 'stack'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Value:</span>
              <span className="font-bold text-emerald-400">{JSON.stringify(items[selectedIdx])}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">{isQueue ? 'Position:' : 'Stack Level:'}</span>
              <span className="font-bold text-sky-400">
                {isQueue
                  ? `[${selectedIdx}] (${selectedIdx === queuePointers.frontIdx ? 'FRONT' : selectedIdx === queuePointers.rearIdx ? 'REAR' : 'INTERIOR'})`
                  : `Level ${selectedIdx} (${selectedIdx === items.length - 1 ? 'TOP' : 'BOTTOM'})`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Type:</span>
              <span className="text-violet-400">{isCircularQueue ? 'Circular Queue Slot' : isQueue ? 'FIFO Queue Item' : 'LIFO Stack Item'}</span>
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
          <span>{isQueue ? 'Front Item' : 'Top Item'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
          <span>{isQueue ? 'Enqueue / Rear' : 'Push'}</span>
        </div>
        {!isQueue && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
            <span>Peek</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span>
          <span>{isQueue ? 'Dequeue' : 'Pop'}</span>
        </div>
      </div>
    </div>
  );
};
