import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { ExecutionStep } from '../types/events';
import { Graph3DVisualizer } from './Graph3DVisualizer';
import { Array3DVisualizer } from './Array3DVisualizer';
import { LinkedList3DVisualizer } from './LinkedList3DVisualizer';
import { Tree3DVisualizer } from './Tree3DVisualizer';
import { StackQueue3DVisualizer } from './StackQueue3DVisualizer';
import { HeapHash3DVisualizer } from './HeapHash3DVisualizer';
import { Pattern3DVisualizer } from './Pattern3DVisualizer';

interface ThreeCanvasProps {
  currentStep?: ExecutionStep;
  detectedStructure?: string;
  is3D?: boolean;
  theme?: string;
  onSelectElement?: (info: string) => void;
  onToggle3D?: () => void;
}

// Visual Hierarchy Color Palette Constants
const COLOR_NORMAL = 0x3b82f6; // Indigo / Blue (muted baseline)
const COLOR_NORMAL_DARK = 0x1e293b;
const COLOR_SELECTED = 0x06b6d4; // Cyan (currently selected / looking at)
const COLOR_EXECUTING = 0x8b5cf6; // Violet (currently executing)
const COLOR_COMPARED = 0xf59e0b; // Amber (compared elements)
const COLOR_UPDATED = 0x10b981; // Green (changed / updated)
const COLOR_REMOVED = 0xef4444; // Red (removed / popped)
const COLOR_VISITED = 0x06b6d4; // Cyan/Blue (visited graph node)

export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  currentStep,
  detectedStructure,
  is3D = true,
  theme = 'dark',
  onSelectElement,
  onToggle3D
}) => {
  const structure = currentStep?.structureType || detectedStructure;

  // 1. Interactive 3D Graph Visualizer (BFS, DFS, Dijkstra, Topologies)
  if (structure === 'graph') {
    return (
      <Graph3DVisualizer
        currentStep={currentStep}
        is3D={is3D}
        onToggle3D={onToggle3D}
        theme={theme}
        onSelectNode={(nodeId) => {
          if (onSelectElement) onSelectElement(nodeId ? `Selected Node: ${nodeId}` : '');
        }}
      />
    );
  }

  // 2. Interactive 3D Array & 2D Matrix Visualizer (Blocks, Indices, Comparisons, Swaps, Appends, 2D Grids)
  if (structure === 'array' || structure === 'matrix' || structure === 'binarysearch' || structure === 'mergesort') {
    return (
      <Array3DVisualizer
        currentStep={currentStep}
        is3D={is3D}
        onToggle3D={onToggle3D}
        theme={theme}
        onSelectIndex={(idx) => {
          if (onSelectElement) onSelectElement(idx !== null ? `Selected Index [${idx}]` : '');
        }}
      />
    );
  }

  // 2b. Interactive 3D Heap & Hash Table Visualizer
  if (structure === 'heap' || structure === 'hashtable') {
    return (
      <HeapHash3DVisualizer
        currentStep={currentStep}
        mode={structure}
        is3D={is3D}
        onToggle3D={onToggle3D}
        theme={theme}
        onSelectElement={onSelectElement}
      />
    );
  }

  // 3. Interactive 3D Linked List Visualizer (Singly & Doubly with pointer arrows & reconnection)
  if (structure === 'linkedlist') {
    return (
      <LinkedList3DVisualizer
        currentStep={currentStep}
        is3D={is3D}
        onToggle3D={onToggle3D}
        theme={theme}
        onSelectNode={(nodeId) => {
          if (onSelectElement) onSelectElement(nodeId ? `Selected Node: ${nodeId}` : '');
        }}
      />
    );
  }

  // 4. Interactive 3D Binary Search Tree Visualizer (BST Insertions & Search Path)
  if (structure === 'tree') {
    return (
      <Tree3DVisualizer
        currentStep={currentStep}
        is3D={is3D}
        onToggle3D={onToggle3D}
        theme={theme}
        onSelectNode={(nodeId) => {
          if (onSelectElement) onSelectElement(nodeId ? `Selected Node: ${nodeId}` : '');
        }}
      />
    );
  }

  // 5. Interactive 3D Stack (Vertical glass chamber with TOP)
  if (structure === 'stack') {
    return (
      <StackQueue3DVisualizer
        currentStep={currentStep}
        isQueue={false}
        is3D={is3D}
        onToggle3D={onToggle3D}
        theme={theme}
        onSelectElement={(idx) => {
          if (onSelectElement) onSelectElement(idx !== null ? `Selected Stack Level ${idx}` : '');
        }}
      />
    );
  }

  // 6. Interactive 3D Queue (Horizontal conveyor rail with FRONT & REAR)
  if (structure === 'queue') {
    return (
      <StackQueue3DVisualizer
        currentStep={currentStep}
        isQueue={true}
        is3D={is3D}
        onToggle3D={onToggle3D}
        theme={theme}
        onSelectElement={(idx) => {
          if (onSelectElement) onSelectElement(idx !== null ? `Selected Queue Index ${idx}` : '');
        }}
      />
    );
  }

  // 7. Interactive 3D Pattern & Synchronized Console Coordinate Visualizer (plus general non-structural programs)
  if (structure === 'pattern' || structure === 'none' || !structure) {
    return (
      <Pattern3DVisualizer
        currentStep={currentStep}
        mode={structure === 'pattern' ? 'pattern' : 'none'}
        is3D={is3D}
        onToggle3D={onToggle3D}
        theme={theme}
        onSelectElement={onSelectElement}
      />
    );
  }

  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const objectsGroupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const isDraggingRef = useRef(false);
  const previousMousePositionRef = useRef({ x: 0, y: 0 });

  const isDark = theme === 'dark';

  // Initialize Three.js Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(isDark ? 0x0b0f19 : 0xf8fafc);

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 13, 25);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    rendererRef.current = renderer;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 0.75 : 1.05);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, isDark ? 0.9 : 0.85);
    dirLight.position.set(12, 22, 16);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(0x4f46e5, isDark ? 1.4 : 0.9, 45);
    pointLight.position.set(0, 9, 0);
    scene.add(pointLight);

    // Clean Subtle Floor Grid
    const grid = new THREE.GridHelper(28, 28, isDark ? 0x4f46e5 : 0x6366f1, isDark ? 0x1e293b : 0xe2e8f0);
    grid.position.y = -2;
    scene.add(grid);

    const objectsGroup = new THREE.Group();
    scene.add(objectsGroup);
    objectsGroupRef.current = objectsGroup;

    // Orbit Controls via mouse drag
    const handleMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !cameraRef.current) return;
      const deltaX = e.clientX - previousMousePositionRef.current.x;
      const deltaY = e.clientY - previousMousePositionRef.current.y;

      const cam = cameraRef.current;
      const radius = cam.position.length();
      let theta = Math.atan2(cam.position.x, cam.position.z) - deltaX * 0.0055;
      let phi = Math.acos(Math.max(-1, Math.min(1, cam.position.y / radius))) - deltaY * 0.0055;
      phi = Math.max(0.1, Math.min(Math.PI / 2 + 0.15, phi));

      cam.position.x = radius * Math.sin(phi) * Math.sin(theta);
      cam.position.y = radius * Math.cos(phi);
      cam.position.z = radius * Math.sin(phi) * Math.cos(theta);
      cam.lookAt(0, 0, 0);

      previousMousePositionRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current) return;
      const factor = e.deltaY > 0 ? 1.08 : 0.92;
      cameraRef.current.position.multiplyScalar(factor);
      cameraRef.current.position.clampLength(6, 60);
    };

    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('wheel', handleWheel, { passive: false });

    // Animation Loop with subtle floating for the active element
    let time = 0;
    const animate = () => {
      time += 0.025;
      if (objectsGroupRef.current) {
        objectsGroupRef.current.children.forEach((child, idx) => {
          if (child.userData && child.userData.isFloating) {
            child.position.y = child.userData.baseY + Math.sin(time + idx * 0.8) * 0.22;
          }
        });
      }

      renderer.render(scene, camera);
      animFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (rendererRef.current && rendererRef.current.domElement) {
        rendererRef.current.dispose();
      }
    };
  }, [isDark]);

  // Update theme background dynamically
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(isDark ? 0x0b0f19 : 0xf8fafc);
    }
  }, [isDark]);

  // Render Data Structure Representation based on Current Execution Step
  useEffect(() => {
    const group = objectsGroupRef.current;
    if (!group) return;

    // Clear previous step objects completely
    while (group.children.length > 0) {
      const obj = group.children[0];
      group.remove(obj);
      if ((obj as any).geometry) (obj as any).geometry.dispose();
      if ((obj as any).material) {
        if (Array.isArray((obj as any).material)) {
          (obj as any).material.forEach((m: any) => m.dispose());
        } else {
          (obj as any).material.dispose();
        }
      }
    }

    if (!currentStep) return;

    const structure = currentStep.structureType;
    let data = currentStep.activeData;
    const activeIndices = currentStep.activeIndices || [];
    const pointers = currentStep.pointers || {};
    const vars = currentStep.variables || {};
    const eventType = currentStep.event?.type;

    // Fallbacks to extract real variable values if activeData is unset
    if (!data) {
      if (structure === 'stack' && vars.stack) data = vars.stack;
      else if (structure === 'queue' && vars.queue) data = vars.queue;
      else if (structure === 'graph' && vars.graph) data = vars.graph;
      else if (structure === 'array' && (vars.arr || vars.numbers || vars.primes)) {
        data = vars.arr || vars.numbers || vars.primes;
      }
    }

    if (structure === 'stack') {
      renderPhysicalStack(group, data || [10, 20, 30], pointers.top !== undefined ? Number(pointers.top) : undefined, eventType);
    } else if (structure === 'queue') {
      renderPhysicalQueue(group, data || [10, 20, 30], pointers.front !== undefined ? Number(pointers.front) : undefined, pointers.rear !== undefined ? Number(pointers.rear) : undefined, eventType);
    } else if (structure === 'linkedlist') {
      renderPhysicalLinkedList(group, data || [10, 20, 30, 40], activeIndices, eventType);
    } else if (structure === 'binarysearch') {
      renderBinarySearch3D(group, data || [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], pointers, activeIndices, eventType);
    } else if (structure === 'mergesort') {
      renderMergeSort3D(group, data || [38, 27, 43, 3, 9, 82, 10], activeIndices, eventType);
    } else if (structure === 'recursion') {
      renderRecursionFrames3D(group, data || [4, 3, 2, 1], activeIndices, eventType);
    } else if (structure === 'string') {
      renderPhysicalString3D(group, data || 'VIHANGA', activeIndices, eventType);
    } else if (structure === 'graph') {
      renderPhysicalGraph3D(group, data, activeIndices, pointers, currentStep.activeNode, currentStep.visitedNodes, eventType);
    } else if (structure === 'pattern') {
      renderPattern3D(group, data);
    } else if (Array.isArray(data) && data.length > 0) {
      renderGenericArray3D(group, data, activeIndices, eventType);
    } else {
      renderDefaultExecutionWorld(group, currentStep);
    }
  }, [currentStep, isDark]);

  // STACK RENDERER
  const renderPhysicalStack = (group: THREE.Group, stackData: any[], topIdx?: number, eventType?: string) => {
    const arr = Array.isArray(stackData) ? stackData : [10, 20, 30];
    
    // Glass Housing
    const containerGeo = new THREE.BoxGeometry(4.6, 9.2, 4.6);
    const containerMat = new THREE.MeshStandardMaterial({
      color: 0x4f46e5,
      transparent: true,
      opacity: isDark ? 0.15 : 0.2,
      roughness: 0.1,
      metalness: 0.8
    });
    const containerMesh = new THREE.Mesh(containerGeo, containerMat);
    containerMesh.position.set(0, 2.5, 0);
    group.add(containerMesh);

    // Base
    const baseGeo = new THREE.BoxGeometry(5.2, 0.5, 5.2);
    const baseMat = new THREE.MeshStandardMaterial({ color: isDark ? 0x1e293b : 0xcbd5e1, metalness: 0.8 });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.set(0, -2, 0);
    group.add(baseMesh);

    createFloatingBadge(group, `STACK MEMORY (LIFO) • ${arr.length} ITEMS`, 0, 7.8, 0);

    arr.forEach((val, i) => {
      const isTop = i === (topIdx ?? arr.length - 1);
      const isPop = isTop && eventType === 'STACK_POP';
      const isPush = isTop && eventType === 'STACK_PUSH';

      // Colors: normal is muted indigo, top/executing is violet/cyan, popping is red
      let blockColor = isDark ? 0x312e81 : 0x6366f1;
      let emissiveColor = 0x000000;

      if (isPop) {
        blockColor = COLOR_REMOVED; // Red
        emissiveColor = 0x991b1b;
      } else if (isPush) {
        blockColor = COLOR_UPDATED; // Green
        emissiveColor = 0x065f46;
      } else if (isTop) {
        blockColor = COLOR_SELECTED; // Cyan
        emissiveColor = 0x0891b2;
      }

      const blockGeo = new THREE.BoxGeometry(3.6, 1.4, 3.6);
      const blockMat = new THREE.MeshStandardMaterial({
        color: blockColor,
        emissive: emissiveColor,
        emissiveIntensity: (isTop || isPop || isPush) ? 0.6 : 0.1,
        roughness: isTop ? 0.15 : 0.35,
        metalness: isTop ? 0.8 : 0.5
      });
      const blockMesh = new THREE.Mesh(blockGeo, blockMat);
      const yPos = -1.2 + i * 1.6;
      blockMesh.position.set(0, yPos, 0);
      blockMesh.castShadow = true;
      blockMesh.userData = { baseY: yPos, isFloating: isTop };
      group.add(blockMesh);

      createDataBadge(group, `${val}`, 0, yPos, 2.1, isTop);

      if (isTop) {
        createFloatingBadge(group, 'TOP ◄', 3.8, yPos, 0, '#06B6D4');
      }
    });
  };

  // QUEUE RENDERER
  const renderPhysicalQueue = (group: THREE.Group, queueData: any[], frontIdx?: number, rearIdx?: number, eventType?: string) => {
    const arr = Array.isArray(queueData) ? queueData : [10, 20, 30];

    const railGeo = new THREE.BoxGeometry(20, 0.4, 3.5);
    const railMat = new THREE.MeshStandardMaterial({ color: isDark ? 0x1e293b : 0x94a3b8, metalness: 0.8 });
    const railMesh = new THREE.Mesh(railGeo, railMat);
    railMesh.position.set(0, -1.8, 0);
    group.add(railMesh);

    createFloatingBadge(group, 'FRONT (DEQUEUE) ◄', -8, 2.2, 0, '#06B6D4');
    createFloatingBadge(group, '► REAR (ENQUEUE)', 8, 2.2, 0, '#8B5CF6');

    const spacing = 2.8;
    const startX = -((arr.length - 1) * spacing) / 2;

    arr.forEach((val, i) => {
      const isFront = i === 0;
      const isRear = i === arr.length - 1;
      const isDequeue = isFront && eventType === 'QUEUE_DEQUEUE';
      const isEnqueue = isRear && eventType === 'QUEUE_ENQUEUE';

      let blockColor = isDark ? 0x312e81 : 0x6366f1;
      let emissiveColor = 0x000000;

      if (isDequeue) {
        blockColor = COLOR_REMOVED;
        emissiveColor = 0x991b1b;
      } else if (isEnqueue) {
        blockColor = COLOR_UPDATED;
        emissiveColor = 0x065f46;
      } else if (isFront) {
        blockColor = COLOR_SELECTED; // Cyan
        emissiveColor = 0x0891b2;
      } else if (isRear) {
        blockColor = COLOR_EXECUTING; // Violet
        emissiveColor = 0x6d28d9;
      }

      const blockGeo = new THREE.BoxGeometry(2.2, 2.0, 2.2);
      const blockMat = new THREE.MeshStandardMaterial({
        color: blockColor,
        emissive: emissiveColor,
        emissiveIntensity: (isFront || isRear) ? 0.5 : 0.1,
        roughness: (isFront || isRear) ? 0.2 : 0.4,
        metalness: 0.7
      });

      const blockMesh = new THREE.Mesh(blockGeo, blockMat);
      blockMesh.position.set(startX + i * spacing, -0.6, 0);
      blockMesh.userData = { baseY: -0.6, isFloating: isFront || isRear };
      group.add(blockMesh);

      createDataBadge(group, `${val}`, startX + i * spacing, -0.6, 1.4, isFront || isRear);
    });
  };

  // DYNAMIC GRAPH RENDERER
  const renderPhysicalGraph3D = (
    group: THREE.Group,
    graphData: any,
    activeIndices: number[],
    pointers?: any,
    activeNodeProp?: string,
    visitedNodesProp?: string[],
    eventType?: string
  ) => {
    let nodes: string[] = [];
    let edges: [string, string][] = [];
    let activeNode = activeNodeProp || null;
    let visited = visitedNodesProp || [];

    if (graphData && typeof graphData === 'object') {
      if (Array.isArray(graphData.nodes)) {
        nodes = graphData.nodes.map(String);
        if (Array.isArray(graphData.edges)) edges = graphData.edges;
      } else {
        nodes = Object.keys(graphData);
        for (const [u, neighbors] of Object.entries(graphData)) {
          if (Array.isArray(neighbors)) {
            for (const v of neighbors) {
              const vStr = String(v);
              if (!edges.some(([e1, e2]) => (e1 === u && e2 === vStr) || (e1 === vStr && e2 === u))) {
                edges.push([u, vStr]);
              }
            }
          }
        }
      }
    }

    if (nodes.length === 0) {
      nodes = ['A', 'B', 'C'];
      edges = [['A', 'B'], ['B', 'C']];
    }

    createFloatingBadge(group, `GRAPH TOPOLOGY • ${nodes.length} NODES, ${edges.length} EDGES`, 0, 8.5, 0);

    const radius = Math.max(5.5, nodes.length * 1.4);
    const nodePositions = new Map<string, THREE.Vector3>();

    nodes.forEach((node, i) => {
      const theta = (i / nodes.length) * Math.PI * 2;
      const x = radius * Math.sin(theta);
      const z = radius * Math.cos(theta);
      const y = Math.sin(i * 1.5) * 1.2;
      nodePositions.set(node, new THREE.Vector3(x, y, z));
    });

    // Render Edges
    edges.forEach(([u, v]) => {
      const posU = nodePositions.get(u);
      const posV = nodePositions.get(v);
      if (!posU || !posV) return;

      const isEdgeActive = (u === activeNode && visited.includes(v)) || (v === activeNode && visited.includes(u));
      const dist = posU.distanceTo(posV);
      const edgeGeo = new THREE.CylinderGeometry(0.12, 0.12, dist, 8);
      const edgeMat = new THREE.MeshStandardMaterial({
        color: isEdgeActive ? COLOR_SELECTED : (isDark ? 0x334155 : 0x94a3b8),
        emissive: isEdgeActive ? 0x0891b2 : 0x000000,
        emissiveIntensity: isEdgeActive ? 0.6 : 0.0,
        transparent: true,
        opacity: isEdgeActive ? 0.95 : 0.55,
        metalness: 0.8
      });

      const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
      const midpoint = new THREE.Vector3().addVectors(posU, posV).multiplyScalar(0.5);
      edgeMesh.position.copy(midpoint);

      const dir = new THREE.Vector3().subVectors(posV, posU).normalize();
      const up = new THREE.Vector3(0, 1, 0);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir);
      edgeMesh.setRotationFromQuaternion(quaternion);
      group.add(edgeMesh);
    });

    // Render Nodes
    nodes.forEach((node, i) => {
      const pos = nodePositions.get(node);
      if (!pos) return;

      const isCurrent = activeNode === node || activeIndices.includes(i);
      const isVisited = visited.includes(node);

      let nodeColor = isDark ? 0x1e293b : 0x64748b; // Muted normal baseline
      let emissiveColor = 0x000000;

      if (isCurrent) {
        nodeColor = COLOR_EXECUTING; // Violet / Cyan
        emissiveColor = 0x6d28d9;
      } else if (isVisited) {
        nodeColor = COLOR_VISITED; // Cyan / Green
        emissiveColor = 0x047857;
      }

      const sphereGeo = new THREE.SphereGeometry(1.3, 32, 32);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: nodeColor,
        emissive: emissiveColor,
        emissiveIntensity: isCurrent ? 0.7 : (isVisited ? 0.35 : 0.05),
        metalness: isCurrent ? 0.85 : 0.4,
        roughness: isCurrent ? 0.15 : 0.45
      });

      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      sphereMesh.position.copy(pos);
      sphereMesh.userData = { baseY: pos.y, isFloating: isCurrent };
      group.add(sphereMesh);

      const statusText = isCurrent ? `${node} (ACTIVE)` : isVisited ? `✓ ${node}` : `${node}`;
      const badgeBorder = isCurrent ? '#8B5CF6' : isVisited ? '#10B981' : '#475569';
      createFloatingBadge(group, statusText, pos.x, pos.y + 2.0, pos.z, badgeBorder);
    });
  };

  // 3D PATTERN VOXEL PYRAMID
  const renderPattern3D = (group: THREE.Group, patternData: any) => {
    const lines = Array.isArray(patternData) ? patternData : ['* ', '* * ', '* * * '];
    createFloatingBadge(group, '3D PATTERN GEOMETRY', 0, 7.5, 0, '#8B5CF6');

    lines.forEach((lineStr, rowIdx) => {
      const chars = String(lineStr).trim().split(/\s+/);
      const count = chars.length;
      const spacing = 1.6;
      const startX = -((count - 1) * spacing) / 2;
      const y = (lines.length - rowIdx) * 1.4 - 2;

      for (let c = 0; c < count; c++) {
        const geo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
        const mat = new THREE.MeshStandardMaterial({
          color: COLOR_SELECTED,
          emissive: 0x0891b2,
          emissiveIntensity: 0.4,
          metalness: 0.8,
          roughness: 0.2
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(startX + c * spacing, y, 0);
        mesh.userData = { baseY: y, isFloating: true };
        group.add(mesh);
      }
    });
  };

  // LINKED LIST RENDERER
  const renderPhysicalLinkedList = (group: THREE.Group, nodes: any[], activeIndices: number[], eventType?: string) => {
    const arr = Array.isArray(nodes) ? nodes : [10, 20, 30];
    const spacing = 4.2;
    const startX = -((arr.length - 1) * spacing) / 2;

    createFloatingBadge(group, 'LINKED LIST POINTER CHAINS', 0, 4.2, 0);

    arr.forEach((val, i) => {
      const isActive = activeIndices.includes(i);
      const sphereGeo = new THREE.CylinderGeometry(1.2, 1.2, 1.0, 16);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: isActive ? COLOR_EXECUTING : (isDark ? 0x312e81 : 0x6366f1),
        emissive: isActive ? 0x6d28d9 : 0x000000,
        emissiveIntensity: isActive ? 0.6 : 0.05,
        metalness: 0.8,
        roughness: 0.2
      });

      const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
      sphereMesh.position.set(startX + i * spacing, 0, 0);
      sphereMesh.rotation.x = Math.PI / 2;
      group.add(sphereMesh);

      createDataBadge(group, `[ ${val} | 0x${(i+2)*100} ]`, startX + i * spacing, 0, 1.2, isActive);

      if (i < arr.length - 1) {
        const arrowGeo = new THREE.CylinderGeometry(0.12, 0.12, 1.8, 8);
        const arrowMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.3 });
        const arrowMesh = new THREE.Mesh(arrowGeo, arrowMat);
        arrowMesh.rotation.z = -Math.PI / 2;
        arrowMesh.position.set(startX + i * spacing + 2.1, 0, 0);
        group.add(arrowMesh);

        const coneGeo = new THREE.ConeGeometry(0.35, 0.6, 8);
        const coneMesh = new THREE.Mesh(coneGeo, arrowMat);
        coneMesh.rotation.z = -Math.PI / 2;
        coneMesh.position.set(startX + i * spacing + 3.0, 0, 0);
        group.add(coneMesh);
      }
    });
  };

  // BINARY SEARCH RENDERER
  const renderBinarySearch3D = (group: THREE.Group, arr: number[], pointers: any, activeIndices: number[], eventType?: string) => {
    if (!Array.isArray(arr)) return;
    const spacing = 2.2;
    const startX = -((arr.length - 1) * spacing) / 2;

    createFloatingBadge(group, 'BINARY SEARCH SPACE PRUNING', 0, 6.5, 0, '#06B6D4');

    arr.forEach((val, i) => {
      const isMid = pointers?.mid === i;
      const isLow = pointers?.low === i;
      const isHigh = pointers?.high === i;
      const inRange = i >= (pointers?.low ?? 0) && i <= (pointers?.high ?? arr.length - 1);

      const height = 1.4 + (val / 30) * 2.5;
      const geo = new THREE.BoxGeometry(1.6, height, 1.6);
      
      let barColor = isDark ? 0x1e293b : 0x94a3b8; // Out of range
      let barEmissive = 0x000000;

      if (isMid) {
        barColor = COLOR_COMPARED; // Amber mid
        barEmissive = 0xb45309;
      } else if (inRange) {
        barColor = isDark ? 0x312e81 : 0x6366f1; // In active range
      }

      const mat = new THREE.MeshStandardMaterial({
        color: barColor,
        emissive: barEmissive,
        emissiveIntensity: isMid ? 0.6 : 0.05,
        transparent: !inRange,
        opacity: inRange ? 1.0 : 0.28,
        metalness: 0.75
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(startX + i * spacing, height / 2 - 2, 0);
      mesh.userData = { baseY: height / 2 - 2, isFloating: isMid };
      group.add(mesh);

      createDataBadge(group, `${val}`, startX + i * spacing, -2.6, 0, isMid);

      if (isMid) {
        createFloatingBadge(group, 'MID', startX + i * spacing, height / 2 + 0.8, 0, '#F59E0B');
      } else if (isLow) {
        createFloatingBadge(group, 'LOW', startX + i * spacing, height / 2 + 0.8, 0, '#06B6D4');
      } else if (isHigh) {
        createFloatingBadge(group, 'HIGH', startX + i * spacing, height / 2 + 0.8, 0, '#8B5CF6');
      }
    });
  };

  // MERGE SORT RENDERER
  const renderMergeSort3D = (group: THREE.Group, arr: number[], activeIndices: number[], eventType?: string) => {
    if (!Array.isArray(arr)) return;
    const spacing = 2.4;
    const startX = -((arr.length - 1) * spacing) / 2;

    createFloatingBadge(group, 'MERGE SORT DIVIDE & CONQUER', 0, 6.5, 0, '#8B5CF6');

    arr.forEach((val, i) => {
      const isActive = activeIndices.includes(i);
      const isCompare = isActive && eventType === 'COMPARE';
      const isSwap = isActive && eventType === 'SWAP';

      let barColor = isDark ? 0x1e293b : 0x6366f1;
      let barEmissive = 0x000000;

      if (isCompare) {
        barColor = COLOR_COMPARED;
        barEmissive = 0xb45309;
      } else if (isSwap) {
        barColor = COLOR_UPDATED;
        barEmissive = 0x047857;
      } else if (isActive) {
        barColor = COLOR_SELECTED;
        barEmissive = 0x0891b2;
      }

      const height = 1.2 + (val / 80) * 3.5;
      const geo = new THREE.BoxGeometry(1.8, height, 1.8);
      const mat = new THREE.MeshStandardMaterial({
        color: barColor,
        emissive: barEmissive,
        emissiveIntensity: isActive ? 0.6 : 0.05,
        metalness: 0.8,
        roughness: 0.2
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(startX + i * spacing, height / 2 - 2, 0);
      mesh.userData = { baseY: height / 2 - 2, isFloating: isActive };
      group.add(mesh);

      createDataBadge(group, `${val}`, startX + i * spacing, -2.6, 0, isActive);
    });
  };

  // RECURSION FRAMES
  const renderRecursionFrames3D = (group: THREE.Group, frames: number[], activeIndices: number[], eventType?: string) => {
    if (!Array.isArray(frames)) return;
    createFloatingBadge(group, 'CALL STACK FRAMES', 0, 7.5, 0, '#8B5CF6');

    frames.forEach((n, i) => {
      const isActive = activeIndices.includes(i) || i === frames.length - 1;
      const frameGeo = new THREE.BoxGeometry(7.0, 1.6, 5.0);
      const frameMat = new THREE.MeshStandardMaterial({
        color: isActive ? COLOR_EXECUTING : (isDark ? 0x1e293b : 0x6366f1),
        emissive: isActive ? 0x6d28d9 : 0x000000,
        emissiveIntensity: isActive ? 0.4 : 0.05,
        transparent: true,
        opacity: 0.85,
        metalness: 0.6,
        roughness: 0.2
      });

      const frameMesh = new THREE.Mesh(frameGeo, frameMat);
      frameMesh.position.set(0, -1.5 + i * 2.2, 0);
      group.add(frameMesh);

      createFloatingBadge(group, `Frame #${i+1}: factorial(n=${n})`, 0, -1.5 + i * 2.2, 2.8, isActive ? '#8B5CF6' : '#475569');
    });
  };

  // STRING CHARACTERS
  const renderPhysicalString3D = (group: THREE.Group, strData: any, activeIndices: number[], eventType?: string) => {
    let chars: string[] = [];
    if (typeof strData === 'string') chars = strData.split('');
    else if (Array.isArray(strData)) chars = strData.map(String);
    if (chars.length === 0) chars = ['V', 'I', 'H', 'A', 'N', 'G', 'A'];

    const spacing = 2.4;
    const startX = -((chars.length - 1) * spacing) / 2;

    createFloatingBadge(group, `STRING MEMORY • ${chars.length} CHARS`, 0, 4.5, 0);

    chars.forEach((char, i) => {
      const isActive = activeIndices.includes(i);
      const geo = new THREE.BoxGeometry(1.9, 1.9, 0.9);
      const mat = new THREE.MeshStandardMaterial({
        color: isActive ? COLOR_SELECTED : (isDark ? 0x1e293b : 0x6366f1),
        emissive: isActive ? 0x0891b2 : 0x000000,
        emissiveIntensity: isActive ? 0.5 : 0.05,
        metalness: 0.75,
        roughness: 0.2
      });

      const mesh = new THREE.Mesh(geo, mat);
      const yPos = isActive ? 0.5 : 0;
      mesh.position.set(startX + i * spacing, yPos, 0);
      mesh.userData = { baseY: yPos, isFloating: isActive };
      group.add(mesh);

      createDataBadge(group, `'${char}'`, startX + i * spacing, yPos + 0.1, 0.8, isActive);
      createFloatingBadge(group, `[${i}]`, startX + i * spacing, yPos - 1.8, 0, '#475569');
    });
  };

  // GENERIC ARRAY
  const renderGenericArray3D = (group: THREE.Group, arr: any[], activeIndices: number[], eventType?: string) => {
    const spacing = 2.4;
    const startX = -((arr.length - 1) * spacing) / 2;

    createFloatingBadge(group, `ARRAY MEMORY • ${arr.length} SLOTS`, 0, 5.5, 0);

    arr.forEach((val, i) => {
      const isActive = activeIndices.includes(i);
      const numVal = typeof val === 'number' ? val : 10;
      const height = Math.max(1.2, Math.min(6, (numVal / 15) * 1.5));
      const geo = new THREE.BoxGeometry(1.8, height, 1.8);
      const mat = new THREE.MeshStandardMaterial({
        color: isActive ? COLOR_SELECTED : (isDark ? 0x1e293b : 0x6366f1),
        emissive: isActive ? 0x0891b2 : 0x000000,
        emissiveIntensity: isActive ? 0.5 : 0.05,
        metalness: 0.8
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(startX + i * spacing, height / 2 - 2, 0);
      mesh.userData = { baseY: height / 2 - 2, isFloating: isActive };
      group.add(mesh);
      createDataBadge(group, `${val}`, startX + i * spacing, -2.6, 0, isActive);
    });
  };

  const renderDefaultExecutionWorld = (group: THREE.Group, step: ExecutionStep) => {
    createFloatingBadge(group, 'VIHANGA EXECUTION ENGINE', 0, 2.5, 0, '#4F46E5');
    createFloatingBadge(group, step.studentFriendlyAction || 'Program Executed Successfully', 0, 0, 0, '#06B6D4');
  };

  // JetBrains Mono Floating Data Label
  const createDataBadge = (group: THREE.Group, text: string, x: number, y: number, z: number, isActive = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = isActive ? (isDark ? '#06B6D4' : '#4F46E5') : (isDark ? 'rgba(15, 23, 42, 0.90)' : 'rgba(255, 255, 255, 0.95)');
      ctx.roundRect(4, 4, 248, 56, 10);
      ctx.fill();
      ctx.strokeStyle = isActive ? '#38BDF8' : (isDark ? '#334155' : '#CBD5E1');
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = 'bold 26px "JetBrains Mono", monospace';
      ctx.fillStyle = isActive ? (isDark ? '#0B0F19' : '#FFFFFF') : (isDark ? '#FFFFFF' : '#0F172A');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 128, 32);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(2.4, 0.6, 1);
    sprite.position.set(x, y, z);
    group.add(sprite);
  };

  const createFloatingBadge = (group: THREE.Group, text: string, x: number, y: number, z: number, customBorder?: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 72;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = isDark ? 'rgba(11, 15, 25, 0.92)' : 'rgba(255, 255, 255, 0.96)';
      ctx.roundRect(6, 6, 372, 60, 12);
      ctx.fill();
      ctx.strokeStyle = customBorder || (isDark ? '#4F46E5' : '#6366F1');
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.font = 'bold 20px "JetBrains Mono", Inter, sans-serif';
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 192, 36);
    }

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(3.6, 0.8, 1);
    sprite.position.set(x, y, z);
    group.add(sprite);
  };

  return (
    <div className={`relative w-full h-full min-h-[360px] overflow-hidden select-none ${
      isDark ? 'bg-[#0B0F19]' : 'bg-[#F8FAFC]'
    }`} ref={mountRef}>
      <div className={`absolute bottom-3 left-3 backdrop-blur-md border text-xs px-3.5 py-1.5 rounded-lg pointer-events-none flex items-center gap-2 shadow-sm font-mono ${
        isDark ? 'bg-slate-900/85 border-slate-700/60 text-slate-300' : 'bg-white/90 border-slate-300 text-slate-800'
      }`}>
        <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
        <span>Drag to rotate | Scroll to zoom | {is3D ? '3D Physical Model' : '2D Plane'}</span>
      </div>
    </div>
  );
};
