import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ExecutionStep } from '../types/events';
import { LinkedListSnapshot } from '../execution/linkedListExecution';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToThreeNumber } from '../theme/colorUtils';
import { 
  RotateCcw, 
  Maximize2, 
  Link, 
  X 
} from 'lucide-react';

interface LinkedList3DVisualizerProps {
  currentStep?: ExecutionStep;
  is3D?: boolean;
  onToggle3D?: () => void;
  theme?: string;
  onSelectNode?: (nodeId: string | null) => void;
}

export const LinkedList3DVisualizer: React.FC<LinkedList3DVisualizerProps> = ({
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
  const listGroupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const { displayTheme } = useVihangaTheme();
  const vt = displayTheme.tokens;
  const isDark = theme === 'dark';

  // Extract linked list snapshot from step
  const snapshot: LinkedListSnapshot = useMemo(() => {
    if (currentStep?.activeData && Array.isArray(currentStep.activeData.nodes)) {
      return currentStep.activeData;
    }
    return {
      nodes: [],
      isDoubly: false,
      isCircular: false,
      activeNodeId: null
    };
  }, [currentStep]);

  const activeNodeId = currentStep?.activeNode || snapshot.activeNodeId || null;

  // Adjust camera when toggling 2D / 3D
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (is3D) {
      camera.position.set(0, 11, 28);
      controls.enableRotate = true;
    } else {
      camera.position.set(0, 0, 30);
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

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 11, 28);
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
    dirLight.position.set(16, 22, 16);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(isDark ? 0x06b6d4 : 0x3b82f6, isDark ? 1.15 : 0.6, 55);
    pointLight.position.set(0, -4, 8);
    scene.add(pointLight);

    // Subtle Floor Grid (kept distinct and unobtrusive from the website dotted background)
    const floorGrid = new THREE.GridHelper(48, 24, isDark ? 0x1e3a8a : 0x94a3b8, isDark ? 0x0f172a : 0xe2e8f0);
    floorGrid.position.y = -5.0;
    const gridMat = floorGrid.material as THREE.Material;
    if (gridMat && !Array.isArray(gridMat)) {
      gridMat.transparent = true;
      gridMat.opacity = isDark ? 0.24 : 0.32;
    }
    floorGrid.name = 'floorGrid';
    scene.add(floorGrid);

    const listGroup = new THREE.Group();
    scene.add(listGroup);
    listGroupRef.current = listGroup;

    // Animation Loop
    let time = 0;
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      time += 0.03;
      controls.update();

      if (listGroupRef.current) {
        listGroupRef.current.children.forEach(child => {
          if (child.userData && child.userData.isFloating) {
            child.position.y = child.userData.baseY + Math.sin(time + (child.userData.nodeIndex || 0) * 0.8) * 0.22;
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

  // Raycasting for interactive node selection
  useEffect(() => {
    const container = mountRef.current;
    const camera = cameraRef.current;
    const listGroup = listGroupRef.current;
    if (!container || !camera || !listGroup) return;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const nodeMeshes = listGroup.children.filter(c => c.userData && c.userData.isNodeMesh);
      const intersects = raycaster.intersectObjects(nodeMeshes);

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
      const nodeMeshes = listGroup.children.filter(c => c.userData && c.userData.isNodeMesh);
      const intersects = raycaster.intersectObjects(nodeMeshes);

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
        newGrid.position.y = -5.0;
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

  // Rebuild 3D Linked List Objects
  useEffect(() => {
    const group = listGroupRef.current;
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

    const { nodes, isDoubly, isCircular, circularTargetAddress, pointers, bypassEdge } = snapshot;
    const n = nodes.length;
    if (n === 0) return;

    const spacing = Math.min(5.2, 30 / Math.max(1, n));
    const startX = -((n - 1) * spacing) / 2;
    const nodePositions = new Map<string, THREE.Vector3>();
    const addrPositions = new Map<string, THREE.Vector3>();

    // Group pointer names by node address
    const pointersByAddr: Record<string, string[]> = {};
    if (pointers) {
      for (const [ptrName, addr] of Object.entries(pointers)) {
        if (!pointersByAddr[addr]) pointersByAddr[addr] = [];
        pointersByAddr[addr].push(ptrName.toUpperCase());
      }
    }

    // 1. Position and Render Each Node Capsule / Box
    nodes.forEach((node, i) => {
      const posX = startX + i * spacing;
      const posY = 0;
      const pos = new THREE.Vector3(posX, posY, 0);
      nodePositions.set(node.id, pos);
      addrPositions.set(node.address, pos);

      const isActive = activeNodeId === node.id || activeNodeId === node.address;
      const isSelected = selectedNodeId === node.id;
      const isHovered = hoveredNodeId === node.id;

      // 3D Node compartment box (prev | value | next for Doubly, value | next for Singly)
      const boxWidth = isDoubly ? 2.85 : 2.45;
      const boxHeight = 2.0;
      const boxDepth = 1.55;
      const nodeGeo = new THREE.BoxGeometry(boxWidth, boxHeight, boxDepth);

      // Clearly visible node color (theme token)
      const baseNodeHex = hexToThreeNumber(vt.vizNode, isDark ? 0x2563eb : 0x3b82f6);
      let nodeColor = baseNodeHex;
      let emissiveColor = baseNodeHex;
      let emissiveIntensity = 0.26;

      if (isActive) {
        nodeColor = hexToThreeNumber(vt.vizActive, 0x06b6d4);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.78;
      } else if (isSelected) {
        nodeColor = hexToThreeNumber(vt.vizSelected, 0x38bdf8);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.7;
      } else if (node.isHead) {
        nodeColor = hexToThreeNumber(vt.vizCompleted, 0x0284c7);
        emissiveColor = nodeColor;
        emissiveIntensity = 0.36;
      } else if (isHovered) {
        nodeColor = hexToThreeNumber(vt.vizActive, 0x60a5fa);
        emissiveColor = baseNodeHex;
        emissiveIntensity = 0.42;
      }

      const nodeMat = new THREE.MeshStandardMaterial({
        color: nodeColor,
        emissive: emissiveColor,
        emissiveIntensity,
        metalness: isActive || isSelected ? 0.78 : 0.4,
        roughness: isActive || isSelected ? 0.18 : 0.28
      });

      const nodeMesh = new THREE.Mesh(nodeGeo, nodeMat);
      nodeMesh.position.copy(pos);
      nodeMesh.castShadow = true;
      nodeMesh.receiveShadow = true;
      nodeMesh.userData = {
        isNodeMesh: true,
        nodeId: node.id,
        nodeIndex: i,
        baseY: posY,
        isFloating: isActive || isSelected
      };
      group.add(nodeMesh);

      // Node Value, Prev/Next Pointers & Address Badge above node
      const nextShort = node.nextAddress ? node.nextAddress : 'None';
      const prevShort = node.prevAddress ? node.prevAddress : 'None';
      const labelSprite = createNodeBadgeSprite(
        String(node.value),
        node.address,
        nextShort,
        prevShort,
        isDoubly,
        isDark,
        isActive || isSelected
      );
      labelSprite.position.set(posX, posY + 2.45, 0);
      group.add(labelSprite);

      // Collect pointer tags for this node
      const nodePtrs = [...(pointersByAddr[node.address] || [])];
      if (node.isHead && !nodePtrs.includes('HEAD')) nodePtrs.unshift('HEAD');
      if (node.isTail && !nodePtrs.includes('TAIL')) nodePtrs.push('TAIL');

      if (nodePtrs.length > 0) {
        const tagText = nodePtrs.join(' • ');
        const tagColor = nodePtrs.includes('CURR') || nodePtrs.includes('CURRENT')
          ? '#f59e0b'
          : nodePtrs.includes('HEAD')
          ? '#06b6d4'
          : '#10b981';
        const tagSprite = createTagSprite(tagText, tagColor);
        tagSprite.position.set(posX, posY - 2.1, 0);
        group.add(tagSprite);
      }
    });

    const halfBox = isDoubly ? 1.38 : 1.18;

    // 2. Render Forward (next) and Backward (prev) Connection Arrows between consecutive nodes
    nodes.forEach((node, i) => {
      if (i < n - 1) {
        const nextNode = nodes[i + 1];
        const posU = nodePositions.get(node.id);
        const posV = nodePositions.get(nextNode.id);
        if (!posU || !posV) return;

        if (node.nextAddress === nextNode.address) {
          const forwardY = isDoubly ? 0.45 : 0;
          createDirectionalArrow(group, posU.x + halfBox, forwardY, posV.x - halfBox, forwardY, 0x10b981);
        }

        if (isDoubly && nextNode.prevAddress === node.address) {
          const backwardY = -0.45;
          createDirectionalArrow(group, posV.x - halfBox, backwardY, posU.x + halfBox, backwardY, 0x38bdf8);
        }
      }
    });

    // 3. Render Circular Return Connection OR Null Reference ("None") Block
    const lastNode = nodes[n - 1];
    const lastPos = nodePositions.get(lastNode.id);
    if (lastPos) {
      if (isCircular && (circularTargetAddress || lastNode.nextAddress)) {
        const targetAddr = circularTargetAddress || lastNode.nextAddress!;
        const targetPos = addrPositions.get(targetAddr) || nodePositions.get(nodes[0].id)!;

        // Draw a smooth 3D overhead/underneath return arc from lastNode back to targetNode
        const startPt = new THREE.Vector3(lastPos.x + halfBox, 0.2, 0);
        const midX = (lastPos.x + targetPos.x) / 2;
        const ctrl1 = new THREE.Vector3(lastPos.x + 1.8, -3.6, 1.8);
        const ctrl2 = new THREE.Vector3(targetPos.x - 1.8, -3.6, 1.8);
        const endPt = new THREE.Vector3(targetPos.x, -1.0, 0);

        const curve = new THREE.CubicBezierCurve3(startPt, ctrl1, ctrl2, endPt);
        const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.1, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.65,
          metalness: 0.8
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        group.add(tubeMesh);

        // Arrowhead pointing up into the target node
        const coneGeo = new THREE.ConeGeometry(0.32, 0.68, 12);
        const coneMesh = new THREE.Mesh(coneGeo, tubeMat);
        coneMesh.position.set(targetPos.x, -1.05, 0);
        group.add(coneMesh);

        const loopTag = createTagSprite('CIRCULAR NEXT ↺', '#f59e0b');
        loopTag.position.set(midX, -3.5, 1.8);
        group.add(loopTag);
      } else if (!lastNode.nextAddress) {
        // Explicit Null ("None") reference block at the end of the list
        const nullX = lastPos.x + Math.max(3.6, spacing * 0.78);
        createDirectionalArrow(group, lastPos.x + halfBox, 0, nullX - 1.0, 0, 0x64748b);
        createNullBlock(group, nullX, 0, isDark);
      }
    }

    // Doubly linked list: also show Null ("None") before Head if head.prev is None and not circular
    const firstNode = nodes[0];
    const firstPos = nodePositions.get(firstNode.id);
    if (isDoubly && firstPos && !firstNode.prevAddress && !isCircular) {
      const leftNullX = firstPos.x - Math.max(3.6, spacing * 0.78);
      createDirectionalArrow(group, firstPos.x - halfBox, -0.35, leftNullX + 1.0, -0.35, 0x64748b);
      createNullBlock(group, leftNullX, -0.35, isDark);
    }

    // 4. Render Reconnection Bypass Arrow (When deleting a middle node)
    if (bypassEdge) {
      const posFrom = nodePositions.get(bypassEdge.from);
      const posTo = nodePositions.get(bypassEdge.to);
      if (posFrom && posTo) {
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(posFrom.x + 1.2, 1.8, 0),
          new THREE.Vector3((posFrom.x + posTo.x) / 2, 4.5, 0),
          new THREE.Vector3(posTo.x - 1.2, 1.8, 0)
        );
        const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.09, 8, false);
        const bypassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.7 });
        const bypassMesh = new THREE.Mesh(tubeGeo, bypassMat);
        group.add(bypassMesh);

        const tag = createTagSprite('RECONNECT NEXT ➔', '#f59e0b');
        tag.position.set((posFrom.x + posTo.x) / 2, 5.1, 0);
        group.add(tag);
      }
    }
  }, [snapshot, activeNodeId, selectedNodeId, hoveredNodeId, isDark]);

  const createNullBlock = (group: THREE.Group, x: number, y: number, dark: boolean) => {
    const geo = new THREE.BoxGeometry(1.7, 1.1, 1.0);
    const mat = new THREE.MeshStandardMaterial({
      color: dark ? 0x0f172a : 0xf1f5f9,
      roughness: 0.5,
      metalness: 0.3
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, 0);
    group.add(mesh);

    const sprite = createTagSprite('None (NULL)', '#64748b');
    sprite.position.set(x, y + 1.35, 0);
    group.add(sprite);
  };

  // Helper Arrow Builder
  const createDirectionalArrow = (
    group: THREE.Group,
    startX: number,
    startY: number,
    endX: number,
    endY: number,
    colorHex: number
  ) => {
    const length = Math.abs(endX - startX);
    if (length <= 0.2) return;

    const dirX = endX > startX ? 1 : -1;
    const midX = (startX + endX) / 2;

    const shaftGeo = new THREE.CylinderGeometry(0.115, 0.115, Math.max(0.1, length - 0.65), 10);
    const shaftMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.55,
      metalness: 0.7
    });
    const shaftMesh = new THREE.Mesh(shaftGeo, shaftMat);
    shaftMesh.rotation.z = Math.PI / 2;
    shaftMesh.position.set(midX - dirX * 0.3, startY, 0);
    group.add(shaftMesh);

    const coneGeo = new THREE.ConeGeometry(0.34, 0.72, 14);
    const coneMesh = new THREE.Mesh(coneGeo, shaftMat);
    coneMesh.rotation.z = dirX === 1 ? -Math.PI / 2 : Math.PI / 2;
    coneMesh.position.set(endX - dirX * 0.3, startY, 0);
    group.add(coneMesh);
  };

  const createNodeBadgeSprite = (
    valText: string,
    address: string,
    nextShort: string,
    prevShort: string,
    isDoubly: boolean,
    dark: boolean,
    active: boolean
  ) => {
    const canvas = document.createElement('canvas');
    canvas.width = 340;
    canvas.height = 116;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = active
        ? (dark ? '#06b6d4' : '#0284c7')
        : (dark ? 'rgba(9, 13, 22, 0.94)' : 'rgba(255, 255, 255, 0.96)');
      ctx.roundRect(4, 4, 332, 108, 12);
      ctx.fill();

      ctx.strokeStyle = active ? '#38bdf8' : (dark ? '#3b82f6' : '#94a3b8');
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.font = 'bold 32px "JetBrains Mono", monospace';
      ctx.fillStyle = active ? (dark ? '#090d16' : '#ffffff') : (dark ? '#f8fafc' : '#0f172a');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`val: ${valText} (@${address})`, 170, 38);

      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillStyle = active ? (dark ? '#083344' : '#e0f2fe') : (dark ? '#94a3b8' : '#475569');
      const layoutLabel = isDoubly
        ? `prev:${prevShort} • next:${nextShort}`
        : `next → ${nextShort}`;
      ctx.fillText(layoutLabel, 170, 82);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.scale.set(3.55, 1.24, 1);
    return sprite;
  };

  const createTagSprite = (text: string, color: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 58;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = color;
      ctx.roundRect(4, 4, 232, 50, 8);
      ctx.fill();

      ctx.font = 'bold 21px "JetBrains Mono", monospace';
      ctx.fillStyle = '#090d16';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 120, 29);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({
      map: texture,
      depthTest: false,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 12;
    sprite.scale.set(2.4, 0.6, 1);
    return sprite;
  };

  const handleResetCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    controls.target.set(0, 0, 0);
    camera.position.set(0, 11, 28);
    controls.update();
  };

  const handleFitList = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const group = listGroupRef.current;
    if (!camera || !controls || !group || group.children.length === 0) return;

    const box = new THREE.Box3().setFromObject(group);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);

    controls.target.copy(center);
    const maxDim = Math.max(size.x, size.y, 10);
    camera.position.set(center.x, center.y + 4, maxDim * 1.45);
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

  const listTypeLabel = snapshot.isCircular
    ? snapshot.isDoubly
      ? 'Circular Doubly Linked List'
      : 'Circular Linked List'
    : snapshot.isDoubly
    ? 'Doubly Linked List'
    : 'Singly Linked List';

  return (
    <div className={`relative w-full h-full min-h-[420px] select-none overflow-hidden transition-colors ${
      isDark ? 'bg-[#090D16]' : 'bg-[#F8FAFC]'
    }`}>
      {/* Three.js Canvas */}
      <div ref={mountRef} className="w-full h-full min-h-[420px]" />

      {/* Top Left: Linked List HUD */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none font-mono">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-md shadow-sm pointer-events-auto ${
          isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <Link className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold">{listTypeLabel}</span>
          <span className="text-slate-500">•</span>
          <span className="text-xs font-bold">{snapshot.nodes.length} Nodes</span>
        </div>

        {activeNodeId && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-500 dark:text-cyan-300 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <span className="w-2 h-2 rounded-sm bg-cyan-400 animate-pulse"></span>
            <span>
              Active Node: {snapshot.nodes.find(n => n.id === activeNodeId || n.address === activeNodeId)?.value ?? activeNodeId}
            </span>
          </div>
        )}
      </div>

      {/* Top Right: Camera Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-auto">
        <button
          onClick={handleFitList}
          className={`p-2 rounded-lg border text-xs shadow-sm backdrop-blur-md transition-all active:scale-95 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
          title="Fit Linked List to Viewport"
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
            <span>Node @{hoveredNodeData.address}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
              {hoveredNodeData.isHead ? 'HEAD' : hoveredNodeData.isTail ? 'TAIL' : 'NODE'}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Value: <span className="text-emerald-400 font-bold">{JSON.stringify(hoveredNodeData.value)}</span> • Next: <span className="text-sky-400">{hoveredNodeData.nextAddress || 'None'}</span> • Click to inspect
          </div>
        </div>
      )}

      {/* Floating Node Inspector (Raycasting) */}
      {selectedNodeData && (
        <div className={`absolute bottom-3 right-3 z-10 p-3.5 rounded-lg border backdrop-blur-xl shadow-xl w-72 font-mono text-xs ${
          isDark ? 'bg-slate-900/95 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-700/50">
            <span className="font-bold text-cyan-400">Node Inspector</span>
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
              <span className="font-bold text-cyan-400">head</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Node Value:</span>
              <span className="font-bold text-emerald-400">{JSON.stringify(selectedNodeData.value)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Object Ref:</span>
              <span className="text-sky-400">{selectedNodeData.address}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Type:</span>
              <span className="text-violet-400">{listTypeLabel} Node</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Next Pointer:</span>
              <span className="font-bold text-emerald-400">{selectedNodeData.nextAddress || 'None (NULL)'}</span>
            </div>
            {snapshot.isDoubly && (
              <div className="flex justify-between">
                <span className="text-slate-400">Prev Pointer:</span>
                <span className="font-bold text-cyan-400">{selectedNodeData.prevAddress || 'None (NULL)'}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-400">Role:</span>
              <span className="font-bold text-amber-400">
                {selectedNodeData.isHead ? 'HEAD' : selectedNodeData.isTail ? 'TAIL' : 'INTERIOR'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">State:</span>
              <span className="font-bold text-cyan-300">
                {activeNodeId === selectedNodeData.id || activeNodeId === selectedNodeData.address ? 'ACTIVE' : 'LINKED'}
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
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500"></span>
          <span>Next Pointer (→)</span>
        </div>
        {snapshot.isDoubly && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-400"></span>
            <span>Prev Pointer (←)</span>
          </div>
        )}
        {snapshot.isCircular && (
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400"></span>
            <span>Circular Link (↺)</span>
          </div>
        )}
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400"></span>
          <span>Active Node</span>
        </div>
      </div>
    </div>
  );
};
