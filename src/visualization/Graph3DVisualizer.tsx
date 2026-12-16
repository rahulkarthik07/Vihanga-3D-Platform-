import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ExecutionStep } from '../types/events';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToThreeNumber, hexToRgba } from '../theme/colorUtils';
import { 
  RotateCcw, 
  Maximize2, 
  Box, 
  Grid2X2, 
  Eye, 
  Compass, 
  Info, 
  X, 
  Sparkles, 
  Network, 
  Layers, 
  ArrowRight,
  CheckCircle2,
  ListOrdered
} from 'lucide-react';

export interface GraphNode {
  id: string;
  label?: string;
  weight?: number;
  data?: any;
}

export interface GraphEdge {
  from: string;
  to: string;
  weight?: number;
  directed?: boolean;
}

export interface ParsedGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  isDirected: boolean;
  isWeighted: boolean;
}

interface Graph3DVisualizerProps {
  currentStep?: ExecutionStep;
  is3D?: boolean;
  onToggle3D?: () => void;
  theme?: string;
  onSelectNode?: (nodeId: string | null) => void;
}

// Visual Palette constants
const PALETTE = {
  dark: {
    bg: 0x090d16,
    floorGridPrimary: 0x1e293b,
    floorGridSecondary: 0x0f172a,
    nodeUnvisited: 0x2563eb, // Crisp Royal Steel Blue (clearly visible on dark bg)
    nodeUnvisitedEmissive: 0x1d4ed8,
    nodeUnvisitedBorder: 0x60a5fa,
    nodeActive: 0x06b6d4, // Cyan
    nodeActiveEmissive: 0x0891b2,
    nodeVisited: 0x10b981, // Emerald / Teal
    nodeVisitedEmissive: 0x059669,
    nodeQueue: 0x38bdf8, // Sky
    nodeQueueEmissive: 0x0284c7,
    nodeStack: 0x8b5cf6, // Violet / Indigo
    nodeStackEmissive: 0x6d28d9,
    nodeShortestPath: 0xf59e0b, // Warm Amber
    nodeShortestPathEmissive: 0xd97706,
    nodeSelected: 0x14b8a6,
    edgeDefault: 0x475569,
    edgeActive: 0x06b6d4,
    edgeShortestPath: 0xf59e0b,
    edgeVisited: 0x10b981,
    edgeHighlight: 0x38bdf8,
    textPillBg: 'rgba(11, 15, 25, 0.94)',
    textPillBorder: '#60a5fa',
    textPillColor: '#f8fafc',
  },
  light: {
    bg: 0xf8fafc,
    floorGridPrimary: 0xcbd5e1,
    floorGridSecondary: 0xe2e8f0,
    nodeUnvisited: 0x3b82f6, // Vibrant Blue
    nodeUnvisitedEmissive: 0x2563eb,
    nodeUnvisitedBorder: 0x2563eb,
    nodeActive: 0x0891b2,
    nodeActiveEmissive: 0x0e7490,
    nodeVisited: 0x0d9488,
    nodeVisitedEmissive: 0x047857,
    nodeQueue: 0x0284c7,
    nodeQueueEmissive: 0x0369a1,
    nodeStack: 0x4f46e5,
    nodeStackEmissive: 0x4338ca,
    nodeShortestPath: 0xd97706,
    nodeShortestPathEmissive: 0xb45309,
    nodeSelected: 0x0d9488,
    edgeDefault: 0x94a3b8,
    edgeActive: 0x0891b2,
    edgeShortestPath: 0xd97706,
    edgeVisited: 0x0d9488,
    edgeHighlight: 0x0284c7,
    textPillBg: 'rgba(255, 255, 255, 0.96)',
    textPillBorder: '#3b82f6',
    textPillColor: '#0f172a',
  }
};

export function parseGraphFromStep(step?: ExecutionStep): ParsedGraph {
  const nodesMap = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];
  let isDirected = false;
  let isWeighted = false;

  let raw = step?.activeData;
  if (!raw && step?.variables) {
    raw = step.variables.graph || step.variables.adj || step.variables.network || step.variables.g;
  }

  if (raw && typeof raw === 'object') {
    if (Array.isArray(raw.nodes)) {
      raw.nodes.forEach((n: any) => {
        const id = typeof n === 'object' ? String(n.id || n.name) : String(n);
        nodesMap.set(id, { id, label: n.label || id, weight: n.weight });
      });
      if (Array.isArray(raw.edges)) {
        raw.edges.forEach((e: any) => {
          if (Array.isArray(e) && e.length >= 2) {
            edges.push({ from: String(e[0]), to: String(e[1]), weight: e[2] });
            if (e[2] !== undefined) isWeighted = true;
          } else if (e.from && e.to) {
            edges.push({ from: String(e.from), to: String(e.to), weight: e.weight, directed: e.directed });
            if (e.weight !== undefined) isWeighted = true;
            if (e.directed) isDirected = true;
          }
        });
      }
    } else {
      // Adjacency dictionary format: { "A": ["B", "C"] } or { "A": {"B": 4, "C": 2} } or { "A": [("B", 4)] }
      for (const [u, val] of Object.entries(raw)) {
        const uStr = String(u);
        if (!nodesMap.has(uStr)) nodesMap.set(uStr, { id: uStr, label: uStr });

        if (Array.isArray(val)) {
          val.forEach((item: any) => {
            if (Array.isArray(item) && item.length >= 2) {
              const vStr = String(item[0]);
              const w = Number(item[1]);
              if (!nodesMap.has(vStr)) nodesMap.set(vStr, { id: vStr, label: vStr });
              edges.push({ from: uStr, to: vStr, weight: w });
              isWeighted = true;
            } else {
              const vStr = String(item);
              if (!nodesMap.has(vStr)) nodesMap.set(vStr, { id: vStr, label: vStr });
              edges.push({ from: uStr, to: vStr });
            }
          });
        } else if (val && typeof val === 'object') {
          for (const [v, w] of Object.entries(val)) {
            const vStr = String(v);
            if (!nodesMap.has(vStr)) nodesMap.set(vStr, { id: vStr, label: vStr });
            const weightNum = typeof w === 'number' ? w : undefined;
            edges.push({ from: uStr, to: vStr, weight: weightNum });
            if (weightNum !== undefined) isWeighted = true;
          }
        }
      }
    }
  }

  // Fallback defaults if no graph data is present in active step
  if (nodesMap.size === 0) {
    ['A', 'B', 'C', 'D', 'E', 'F'].forEach(id => nodesMap.set(id, { id, label: id }));
    edges.push(
      { from: 'A', to: 'B' },
      { from: 'A', to: 'C' },
      { from: 'B', to: 'D' },
      { from: 'B', to: 'E' },
      { from: 'C', to: 'F' },
      { from: 'E', to: 'F' }
    );
  }

  // Deduplicate undirected edges for clean rendering if not explicitly directed
  const uniqueEdges: GraphEdge[] = [];
  const edgeSeen = new Set<string>();

  edges.forEach(e => {
    const key1 = `${e.from}->${e.to}`;
    const key2 = `${e.to}->${e.from}`;
    if (!edgeSeen.has(key1)) {
      uniqueEdges.push(e);
      edgeSeen.add(key1);
      if (!e.directed) edgeSeen.add(key2);
    }
  });

  return {
    nodes: Array.from(nodesMap.values()),
    edges: uniqueEdges,
    isDirected,
    isWeighted
  };
}

export const Graph3DVisualizer: React.FC<Graph3DVisualizerProps> = ({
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
  const graphGroupRef = useRef<THREE.Group | null>(null);
  const pulseGroupRef = useRef<THREE.Group | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Layout positions cache to maintain stable 3D coordinates between steps
  const nodePositionsRef = useRef<Map<string, THREE.Vector3>>(new Map());
  const nodeVelocitiesRef = useRef<Map<string, THREE.Vector3>>(new Map());

  // Interactive UI State
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [showLegend, setShowLegend] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);

  const { displayTheme } = useVihangaTheme();
  const vt = displayTheme.tokens;
  const isDark = theme === 'dark';

  const colors = useMemo(() => {
    const base = isDark ? PALETTE.dark : PALETTE.light;
    return {
      ...base,
      bg: hexToThreeNumber(vt.vizBg, base.bg),
      floorGridPrimary: hexToThreeNumber(vt.vizGrid, base.floorGridPrimary),
      floorGridSecondary: hexToThreeNumber(vt.vizGrid, base.floorGridSecondary),
      nodeUnvisited: hexToThreeNumber(vt.vizNode, base.nodeUnvisited),
      nodeUnvisitedEmissive: hexToThreeNumber(vt.vizNode, base.nodeUnvisitedEmissive),
      nodeActive: hexToThreeNumber(vt.vizActive, base.nodeActive),
      nodeActiveEmissive: hexToThreeNumber(vt.vizActive, base.nodeActiveEmissive),
      nodeVisited: hexToThreeNumber(vt.vizCompleted, base.nodeVisited),
      nodeVisitedEmissive: hexToThreeNumber(vt.vizCompleted, base.nodeVisitedEmissive),
      nodeStack: hexToThreeNumber(vt.vizPivot, base.nodeStack),
      nodeStackEmissive: hexToThreeNumber(vt.vizPivot, base.nodeStackEmissive),
      nodeShortestPath: hexToThreeNumber(vt.vizCompare, base.nodeShortestPath),
      nodeShortestPathEmissive: hexToThreeNumber(vt.vizCompare, base.nodeShortestPathEmissive),
      nodeSelected: hexToThreeNumber(vt.vizSelected, base.nodeSelected),
      edgeDefault: hexToThreeNumber(vt.vizEdge, base.edgeDefault),
      edgeActive: hexToThreeNumber(vt.vizActive, base.edgeActive),
      edgeShortestPath: hexToThreeNumber(vt.vizCompare, base.edgeShortestPath),
      edgeVisited: hexToThreeNumber(vt.vizCompleted, base.edgeVisited),
      edgeHighlight: hexToThreeNumber(vt.vizSelected, base.edgeHighlight),
      textPillBg: hexToRgba(vt.vizLabelBg, 0.95),
      textPillBorder: vt.vizNode,
      textPillColor: vt.vizLabelText
    };
  }, [isDark, vt]);

  const parsedGraph = useMemo(() => parseGraphFromStep(currentStep), [currentStep]);

  // Identify actual Python variable name holding the graph
  const graphVarName = useMemo(() => {
    const vars = currentStep?.variables || {};
    for (const k of ['graph', 'adj', 'network', 'g', 'edges', 'routes']) {
      if (vars[k] !== undefined) return k;
    }
    const dictKey = Object.keys(vars).find(
      k => vars[k] && typeof vars[k] === 'object' && !Array.isArray(vars[k])
    );
    return dictKey || 'graph';
  }, [currentStep?.variables]);

  // Extract execution state from current step
  const activeNode = currentStep?.activeNode || null;
  const visitedNodes = useMemo(() => currentStep?.visitedNodes || [], [currentStep]);
  const activeQueue = useMemo(() => currentStep?.activeQueue || [], [currentStep]);
  const activeStack = useMemo(() => currentStep?.activeStack || [], [currentStep]);
  const activeEdge = currentStep?.activeEdge || null;
  const shortestPath = useMemo(() => currentStep?.shortestPath || [], [currentStep]);
  const nodeDistances = useMemo(() => currentStep?.nodeDistances || {}, [currentStep]);
  const traversalOrder = useMemo(() => currentStep?.traversalOrder || [], [currentStep]);

  // Compute 3D Force-Directed Layout
  const updateNodePositions = useCallback((nodes: GraphNode[], edges: GraphEdge[], planar2D: boolean) => {
    const posMap = nodePositionsRef.current;
    const velMap = nodeVelocitiesRef.current;
    const nodeCount = nodes.length;
    if (nodeCount === 0) return;

    // Initialize newly added nodes with smooth spherical/circular layout
    const radius = Math.max(7.8, Math.sqrt(nodeCount) * 4.2);
    nodes.forEach((node, i) => {
      if (!posMap.has(node.id)) {
        if (planar2D) {
          const angle = (i / nodeCount) * Math.PI * 2;
          posMap.set(node.id, new THREE.Vector3(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius,
            0
          ));
        } else {
          // Fibonacci sphere distribution for uniform initial 3D spacing
          const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
          const theta = Math.PI * (1 + Math.sqrt(5)) * (i + 0.5);
          posMap.set(node.id, new THREE.Vector3(
            radius * Math.sin(phi) * Math.cos(theta),
            radius * Math.cos(phi) * 0.75,
            radius * Math.sin(phi) * Math.sin(theta)
          ));
        }
        velMap.set(node.id, new THREE.Vector3(0, 0, 0));
      }
    });

    // Remove deleted nodes
    for (const key of Array.from(posMap.keys())) {
      if (!nodes.some(n => n.id === key)) {
        posMap.delete(key);
        velMap.delete(key);
      }
    }

    // Run force-directed relaxation iterations
    const idealDist = Math.max(7.2, 36 / Math.sqrt(Math.max(4, nodeCount)));
    const kRep = idealDist * idealDist * 1.65;
    const kSpring = 0.055;
    const damping = 0.78;

    for (let iter = 0; iter < 15; iter++) {
      const forces = new Map<string, THREE.Vector3>();
      nodes.forEach(n => forces.set(n.id, new THREE.Vector3(0, 0, 0)));

      // 1. Coulomb Repulsion between all node pairs
      for (let i = 0; i < nodeCount; i++) {
        const uId = nodes[i].id;
        const posU = posMap.get(uId)!;
        const forceU = forces.get(uId)!;

        for (let j = i + 1; j < nodeCount; j++) {
          const vId = nodes[j].id;
          const posV = posMap.get(vId)!;
          const forceV = forces.get(vId)!;

          const delta = new THREE.Vector3().subVectors(posU, posV);
          if (planar2D) delta.z = 0;
          let dist = delta.length();
          if (dist < 0.1) {
            delta.set(Math.random() - 0.5, Math.random() - 0.5, planar2D ? 0 : Math.random() - 0.5).normalize();
            dist = 0.5;
          }

          const rep = kRep / (dist * dist);
          const repVec = delta.normalize().multiplyScalar(rep);

          forceU.add(repVec);
          forceV.sub(repVec);
        }
      }

      // 2. Hooke Spring Attraction along edges
      edges.forEach(e => {
        const posU = posMap.get(e.from);
        const posV = posMap.get(e.to);
        if (!posU || !posV) return;

        const delta = new THREE.Vector3().subVectors(posV, posU);
        if (planar2D) delta.z = 0;
        const dist = delta.length();
        const displacement = dist - idealDist;
        const springForce = delta.normalize().multiplyScalar(displacement * kSpring);

        forces.get(e.from)!.add(springForce);
        forces.get(e.to)!.sub(springForce);
      });

      // 3. Centering force & update positions
      nodes.forEach(n => {
        const pos = posMap.get(n.id)!;
        const vel = velMap.get(n.id)!;
        const force = forces.get(n.id)!;

        // Centering pull
        force.sub(pos.clone().multiplyScalar(0.015));

        vel.add(force).multiplyScalar(damping);
        pos.add(vel);

        if (planar2D) {
          pos.z = 0;
          vel.z = 0;
        }
      });
    }
  }, []);

  // Initialize Three.js Scene, Camera, Controls, Lights
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(colors.bg);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 14, 28);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Orbit Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.0;
    controls.panSpeed = 0.8;
    controls.minDistance = 6;
    controls.maxDistance = 85;
    controlsRef.current = controls;

    // Atmospheric Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 0.92 : 1.12);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.15 : 0.95);
    dirLight.position.set(16, 26, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    const fillLight = new THREE.PointLight(isDark ? 0x38bdf8 : 0x3b82f6, isDark ? 1.4 : 0.7, 70);
    fillLight.position.set(-10, 8, 14);
    scene.add(fillLight);

    // Subtle Ground Grid Helper (kept separate & non-dominant)
    const floorGrid = new THREE.GridHelper(44, 22, colors.floorGridPrimary, colors.floorGridSecondary);
    floorGrid.position.y = -8.5;
    floorGrid.name = 'floorGrid';
    if (Array.isArray(floorGrid.material)) {
      floorGrid.material.forEach(m => { m.transparent = true; m.opacity = 0.24; });
    } else {
      (floorGrid.material as THREE.Material).transparent = true;
      (floorGrid.material as THREE.Material).opacity = 0.24;
    }
    scene.add(floorGrid);

    // Main Graph Group & Dynamic Pulse Particles Group
    const graphGroup = new THREE.Group();
    graphGroup.name = 'graphGroup';
    scene.add(graphGroup);
    graphGroupRef.current = graphGroup;

    const pulseGroup = new THREE.Group();
    pulseGroup.name = 'pulseGroup';
    scene.add(pulseGroup);
    pulseGroupRef.current = pulseGroup;

    // Animation & Render Loop
    let clock = new THREE.Clock();
    let pulseT = 0;

    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      pulseT += delta * 2.2;

      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 0.8;
      controls.update();

      // Animate active edge pulse particles
      if (pulseGroupRef.current && pulseGroupRef.current.children.length > 0) {
        pulseGroupRef.current.children.forEach(child => {
          if (child.userData && child.userData.curve) {
            const t = (pulseT % 1.0);
            const point = child.userData.curve.getPoint(t);
            child.position.copy(point);
          }
        });
      }

      // Animate active node pulsing halo
      if (graphGroupRef.current) {
        const activeHalo = graphGroupRef.current.getObjectByName('activeHalo');
        if (activeHalo) {
          const scale = 1.0 + Math.sin(pulseT * 3.5) * 0.12;
          activeHalo.scale.set(scale, scale, scale);
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    // Resize Handler with ResizeObserver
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
    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    // Initial resize trigger after DOM layout settle
    requestAnimationFrame(handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver.disconnect();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      controls.dispose();
      renderer.dispose();
    };
  }, [isDark]);

  // Update Scene Background and Grid on theme change
  useEffect(() => {
    if (sceneRef.current) {
      sceneRef.current.background = new THREE.Color(colors.bg);
      const grid = sceneRef.current.getObjectByName('floorGrid') as THREE.GridHelper;
      if (grid) {
        sceneRef.current.remove(grid);
        const newGrid = new THREE.GridHelper(44, 22, colors.floorGridPrimary, colors.floorGridSecondary);
        newGrid.position.y = -8.5;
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
  }, [isDark, colors]);

  // Handle 2D / 3D Perspective Toggle with smooth camera positioning
  useEffect(() => {
    const controls = controlsRef.current;
    const camera = cameraRef.current;
    if (!controls || !camera) return;

    if (!is3D) {
      // 2D Mode: Camera looks perpendicular to XY plane
      controls.enableRotate = false;
      controls.target.set(0, 0, 0);
      camera.position.set(0, 0, 32);
      camera.lookAt(0, 0, 0);
    } else {
      // 3D Mode: Full orbital rotation enabled
      controls.enableRotate = true;
      if (camera.position.z > 30 && Math.abs(camera.position.x) < 2) {
        camera.position.set(0, 14, 28);
        camera.lookAt(0, 0, 0);
      }
    }
  }, [is3D]);

  // Raycasting for interactive node selection and hover
  useEffect(() => {
    const container = mountRef.current;
    const camera = cameraRef.current;
    const graphGroup = graphGroupRef.current;
    if (!container || !camera || !graphGroup) return;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const nodeMeshes = graphGroup.children.filter(c => c.userData && c.userData.isNodeMesh);
      const intersects = raycaster.intersectObjects(nodeMeshes);

      if (intersects.length > 0) {
        const clickedNodeId = intersects[0].object.userData.nodeId;
        setSelectedNodeId(prev => (prev === clickedNodeId ? null : clickedNodeId));
        if (onSelectNode) onSelectNode(clickedNodeId);
      } else {
        // Click on background deselects
        setSelectedNodeId(null);
        if (onSelectNode) onSelectNode(null);
      }
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const nodeMeshes = graphGroup.children.filter(c => c.userData && c.userData.isNodeMesh);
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

  // Construct 3D Scene Objects from Graph Data & Execution Step
  useEffect(() => {
    const graphGroup = graphGroupRef.current;
    const pulseGroup = pulseGroupRef.current;
    if (!graphGroup || !pulseGroup) return;

    // Clear previous graph objects and dispose geometries/materials
    while (graphGroup.children.length > 0) {
      const obj = graphGroup.children[0];
      graphGroup.remove(obj);
      if ((obj as any).geometry) (obj as any).geometry.dispose();
      if ((obj as any).material) {
        if (Array.isArray((obj as any).material)) {
          (obj as any).material.forEach((m: any) => m.dispose());
        } else {
          (obj as any).material.dispose();
        }
      }
    }

    while (pulseGroup.children.length > 0) {
      const obj = pulseGroup.children[0];
      pulseGroup.remove(obj);
      if ((obj as any).geometry) (obj as any).geometry.dispose();
      if ((obj as any).material) (obj as any).material.dispose();
    }

    const { nodes, edges, isDirected, isWeighted } = parsedGraph;
    if (nodes.length === 0) return;

    // Compute updated force layout coordinates
    updateNodePositions(nodes, edges, !is3D);
    const posMap = nodePositionsRef.current;

    // Shared Node Geometries (Larger, clearly readable 3D spheres)
    const nodeSphereGeo = new THREE.SphereGeometry(1.72, 36, 36);

    // 1. Render Connecting Edges
    edges.forEach((edge) => {
      const posU = posMap.get(edge.from);
      const posV = posMap.get(edge.to);
      if (!posU || !posV) return;

      const isShortestPathEdge = 
        shortestPath.length > 1 &&
        shortestPath.some((node, idx) => {
          if (idx === shortestPath.length - 1) return false;
          const next = shortestPath[idx + 1];
          return (edge.from === node && edge.to === next) || (!edge.directed && edge.from === next && edge.to === node);
        });

      const isActiveEdge = activeEdge && (
        (activeEdge[0] === edge.from && activeEdge[1] === edge.to) ||
        (!edge.directed && activeEdge[0] === edge.to && activeEdge[1] === edge.from)
      );

      const isConnectedToSelected = selectedNodeId && (edge.from === selectedNodeId || edge.to === selectedNodeId);
      const isVisitedEdge = visitedNodes.includes(edge.from) && visitedNodes.includes(edge.to);

      let edgeColor = colors.edgeDefault;
      let edgeOpacity = isDark ? 0.72 : 0.78;
      let edgeThickness = 0.14;

      if (isShortestPathEdge) {
        edgeColor = colors.edgeShortestPath;
        edgeOpacity = 1.0;
        edgeThickness = 0.28;
      } else if (isActiveEdge) {
        edgeColor = colors.edgeActive;
        edgeOpacity = 1.0;
        edgeThickness = 0.26;
      } else if (isConnectedToSelected) {
        edgeColor = colors.edgeHighlight;
        edgeOpacity = 0.95;
        edgeThickness = 0.22;
      } else if (isVisitedEdge) {
        edgeColor = colors.edgeVisited;
        edgeOpacity = 0.85;
        edgeThickness = 0.18;
      }

      const dist = posU.distanceTo(posV);
      const edgeGeo = new THREE.CylinderGeometry(edgeThickness, edgeThickness, dist, 14);
      const edgeMat = new THREE.MeshStandardMaterial({
        color: edgeColor,
        emissive: (isActiveEdge || isShortestPathEdge || isConnectedToSelected) ? edgeColor : 0x000000,
        emissiveIntensity: (isActiveEdge || isShortestPathEdge) ? 0.75 : (isConnectedToSelected ? 0.35 : 0.0),
        transparent: true,
        opacity: edgeOpacity,
        roughness: 0.22,
        metalness: 0.75
      });

      const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
      const midpoint = new THREE.Vector3().addVectors(posU, posV).multiplyScalar(0.5);
      edgeMesh.position.copy(midpoint);

      const dir = new THREE.Vector3().subVectors(posV, posU).normalize();
      const up = new THREE.Vector3(0, 1, 0);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir);
      edgeMesh.setRotationFromQuaternion(quaternion);
      graphGroup.add(edgeMesh);

      // Directed Edge Arrowhead Indicator (Larger and clearly visible near target node surface)
      if (isDirected || edge.directed) {
        const arrowDist = Math.max(dist * 0.5, dist - 2.35);
        const arrowPos = posU.clone().add(dir.clone().multiplyScalar(arrowDist));
        const coneGeo = new THREE.ConeGeometry(0.52, 1.15, 16);
        const coneMat = new THREE.MeshStandardMaterial({
          color: edgeColor,
          emissive: (isActiveEdge || isShortestPathEdge) ? edgeColor : 0x000000,
          emissiveIntensity: (isActiveEdge || isShortestPathEdge) ? 0.85 : 0.2,
          metalness: 0.75,
          roughness: 0.2
        });
        const coneMesh = new THREE.Mesh(coneGeo, coneMat);
        coneMesh.position.copy(arrowPos);
        coneMesh.setRotationFromQuaternion(quaternion);
        graphGroup.add(coneMesh);
      }

      // Edge Weight Label Badge
      if (isWeighted && edge.weight !== undefined) {
        const badge = createWeightBadgeSprite(
          String(edge.weight),
          colors.textPillBg,
          isShortestPathEdge ? '#f59e0b' : isActiveEdge ? '#06b6d4' : '#38bdf8'
        );
        badge.position.copy(midpoint.clone().add(new THREE.Vector3(0, 0.85, 0)));
        graphGroup.add(badge);
      }

      // Active Edge Traversal Pulse Packet
      if (isActiveEdge) {
        const curve = new THREE.LineCurve3(posU, posV);
        const pulseGeo = new THREE.SphereGeometry(0.42, 16, 16);
        const pulseMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
        pulseMesh.userData = { curve };
        pulseGroup.add(pulseMesh);
      }
    });

    // 2. Render Graph Nodes
    nodes.forEach((node) => {
      const pos = posMap.get(node.id);
      if (!pos) return;

      const isCurrentActive = activeNode === node.id;
      const isVisited = visitedNodes.includes(node.id);
      const isInQueue = activeQueue.includes(node.id);
      const isInStack = activeStack.includes(node.id);
      const isShortestPathNode = shortestPath.includes(node.id);
      const isSelected = selectedNodeId === node.id;
      const isHovered = hoveredNodeId === node.id;

      // Color Coding per execution state (Inactive nodes use bright Royal Steel Blue so they are never dark/invisible)
      let nodeColor = colors.nodeUnvisited;
      let emissiveColor = colors.nodeUnvisitedEmissive;
      let emissiveIntensity = isDark ? 0.28 : 0.15;
      let metalness = 0.55;
      let roughness = 0.28;

      if (isShortestPathNode) {
        nodeColor = colors.nodeShortestPath;
        emissiveColor = colors.nodeShortestPathEmissive;
        emissiveIntensity = 0.8;
        metalness = 0.85;
        roughness = 0.15;
      } else if (isCurrentActive) {
        nodeColor = colors.nodeActive;
        emissiveColor = colors.nodeActiveEmissive;
        emissiveIntensity = 0.88;
        metalness = 0.9;
        roughness = 0.12;
      } else if (isInQueue) {
        nodeColor = colors.nodeQueue;
        emissiveColor = colors.nodeQueueEmissive;
        emissiveIntensity = 0.6;
        metalness = 0.8;
        roughness = 0.2;
      } else if (isInStack) {
        nodeColor = colors.nodeStack;
        emissiveColor = colors.nodeStackEmissive;
        emissiveIntensity = 0.6;
        metalness = 0.8;
        roughness = 0.2;
      } else if (isVisited) {
        nodeColor = colors.nodeVisited;
        emissiveColor = colors.nodeVisitedEmissive;
        emissiveIntensity = 0.52;
        metalness = 0.75;
        roughness = 0.22;
      } else if (isSelected) {
        nodeColor = colors.nodeSelected;
        emissiveColor = colors.nodeSelected;
        emissiveIntensity = 0.65;
      } else if (isHovered) {
        emissiveIntensity = 0.45;
      }

      const nodeMat = new THREE.MeshStandardMaterial({
        color: nodeColor,
        emissive: emissiveColor,
        emissiveIntensity,
        metalness,
        roughness
      });

      const sphereMesh = new THREE.Mesh(nodeSphereGeo, nodeMat);
      sphereMesh.position.copy(pos);
      sphereMesh.castShadow = true;
      sphereMesh.receiveShadow = true;
      sphereMesh.userData = { isNodeMesh: true, nodeId: node.id };

      if (isHovered || isSelected) {
        sphereMesh.scale.set(1.16, 1.16, 1.16);
      }

      graphGroup.add(sphereMesh);

      // Pulsing Glow Ring for the Currently Active Node
      if (isCurrentActive) {
        const ringGeo = new THREE.TorusGeometry(2.35, 0.11, 16, 48);
        const ringMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.88 });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.copy(pos);
        ringMesh.name = 'activeHalo';
        graphGroup.add(ringMesh);
      }

      // Selection Wireframe Bracket for the Selected Node
      if (isSelected) {
        const bracketGeo = new THREE.BoxGeometry(3.8, 3.8, 3.8);
        const wireGeo = new THREE.WireframeGeometry(bracketGeo);
        const wireMat = new THREE.LineBasicMaterial({ color: 0x14b8a6, linewidth: 2 });
        const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
        wireMesh.position.copy(pos);
        graphGroup.add(wireMesh);
      }

      // Node Label Sprite Billboard (Always faces the camera, never clipped)
      const degCount = edges.filter(
        e => e.from === node.id || (!e.directed && e.to === node.id)
      ).length;
      let statusSubtitle = `${graphVarName}['${node.id}'] • deg:${degCount}`;
      let badgeBorder = colors.textPillBorder;

      if (isCurrentActive) {
        statusSubtitle = `${graphVarName}['${node.id}'] • ACTIVE`;
        badgeBorder = '#06b6d4';
      } else if (isShortestPathNode) {
        statusSubtitle = `${graphVarName}['${node.id}'] • PATH`;
        badgeBorder = '#f59e0b';
      } else if (isInQueue) {
        const qPos = activeQueue.indexOf(node.id);
        statusSubtitle = `${graphVarName}['${node.id}'] • Q[${qPos}]`;
        badgeBorder = '#38bdf8';
      } else if (isInStack) {
        const sPos = activeStack.indexOf(node.id);
        statusSubtitle = `${graphVarName}['${node.id}'] • STK[${sPos}]`;
        badgeBorder = '#818cf8';
      } else if (isVisited) {
        statusSubtitle = `${graphVarName}['${node.id}'] • VISITED`;
        badgeBorder = '#10b981';
      }

      // Add distance tag if in shortest path algorithm
      let titleText = `Node ${node.label || node.id}`;
      if (nodeDistances[node.id] !== undefined) {
        const d = nodeDistances[node.id];
        const distStr = d === Infinity || d === 'inf' ? '∞' : String(d);
        titleText = `Node ${node.label || node.id} (d=${distStr})`;
      }

      const labelSprite = createNodeLabelSprite(
        titleText,
        statusSubtitle,
        isDark,
        badgeBorder,
        isCurrentActive || isShortestPathNode || isSelected
      );
      labelSprite.position.set(pos.x, pos.y + 2.85, pos.z);
      graphGroup.add(labelSprite);
    });

  }, [parsedGraph, graphVarName, activeNode, visitedNodes, activeQueue, activeStack, activeEdge, shortestPath, nodeDistances, selectedNodeId, hoveredNodeId, is3D, isDark, colors, updateNodePositions]);

  // Camera Helpers
  const handleResetCamera = () => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    controls.target.set(0, 0, 0);
    camera.position.set(0, 14, 28);
    controls.update();
  };

  const handleFitGraph = useCallback(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const graphGroup = graphGroupRef.current;
    if (!camera || !controls || !graphGroup || graphGroup.children.length === 0) return;

    const box = new THREE.Box3().setFromObject(graphGroup);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z, 12);
    const fov = camera.fov * (Math.PI / 180);
    const cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.38;

    controls.target.copy(center);
    if (!is3D) {
      camera.position.set(center.x, center.y, Math.max(22, cameraZ));
    } else {
      camera.position.set(center.x, center.y + cameraZ * 0.35, Math.max(22, cameraZ * 0.95));
    }
    controls.update();
  }, [is3D]);

  // Auto-frame when graph node topology changes
  const topologyKey = useMemo(() => parsedGraph.nodes.map(n => n.id).join(','), [parsedGraph.nodes]);
  useEffect(() => {
    const timer = setTimeout(() => {
      handleFitGraph();
    }, 60);
    return () => clearTimeout(timer);
  }, [topologyKey, handleFitGraph]);

  // Helper to build inspection details for any node ID (used by both Hover Tooltip and Click Inspector)
  const buildNodeDetails = useCallback((targetId: string | null) => {
    if (!targetId) return null;
    const node = parsedGraph.nodes.find(n => n.id === targetId);
    if (!node) return null;

    const outNeighbors: { id: string; weight?: number }[] = [];
    const inNeighbors: string[] = [];

    parsedGraph.edges.forEach(e => {
      if (e.from === targetId) outNeighbors.push({ id: e.to, weight: e.weight });
      if (e.to === targetId) inNeighbors.push(e.from);
      if (!e.directed) {
        if (e.to === targetId && !outNeighbors.some(o => o.id === e.from)) {
          outNeighbors.push({ id: e.from, weight: e.weight });
        }
        if (e.from === targetId && !inNeighbors.includes(e.to)) {
          inNeighbors.push(e.to);
        }
      }
    });

    const isVisited = visitedNodes.includes(targetId);
    const isActive = activeNode === targetId;
    const isInQueue = activeQueue.includes(targetId);
    const isInStack = activeStack.includes(targetId);
    const isShortestPath = shortestPath.includes(targetId);
    const distance = nodeDistances[targetId];

    const stateLabel = isShortestPath
      ? 'SHORTEST PATH (COMPLETED)'
      : isActive
      ? 'ACTIVE (EXECUTING)'
      : isInQueue
      ? `IN QUEUE (Q[${activeQueue.indexOf(targetId)}])`
      : isInStack
      ? `IN CALL STACK (STK[${activeStack.indexOf(targetId)}])`
      : isVisited
      ? 'VISITED (COMPLETED)'
      : 'UNVISITED (IDLE)';

    const rawGraphObj = currentStep?.variables?.[graphVarName];
    const rawNodeValue =
      rawGraphObj && typeof rawGraphObj === 'object' && targetId in rawGraphObj
        ? rawGraphObj[targetId]
        : outNeighbors.map(o => o.id);

    return {
      node,
      varName: graphVarName,
      rawNodeValue,
      outNeighbors,
      inNeighbors: Array.from(new Set(inNeighbors)),
      isVisited,
      isActive,
      isInQueue,
      isInStack,
      isShortestPath,
      distance,
      stateLabel,
      sourceLine: currentStep?.line || 1
    };
  }, [parsedGraph, visitedNodes, activeNode, activeQueue, activeStack, shortestPath, nodeDistances, currentStep, graphVarName]);

  const selectedNodeData = useMemo(() => buildNodeDetails(selectedNodeId), [selectedNodeId, buildNodeDetails]);
  const hoveredNodeData = useMemo(
    () => (hoveredNodeId && hoveredNodeId !== selectedNodeId ? buildNodeDetails(hoveredNodeId) : null),
    [hoveredNodeId, selectedNodeId, buildNodeDetails]
  );

  return (
    <div className={`relative w-full h-full min-h-[420px] select-none overflow-hidden transition-colors ${
      isDark ? 'bg-[#090D16]' : 'bg-[#F8FAFC]'
    }`}>
      {/* Three.js Canvas Container */}
      <div ref={mountRef} className="w-full h-full min-h-[420px]" />

      {/* Top Left: Graph Stats HUD */}
      <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-none font-mono">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border backdrop-blur-md shadow-sm pointer-events-auto ${
          isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
        }`}>
          <Network className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-bold text-cyan-400">{graphVarName}</span>
          <span className="text-slate-500">•</span>
          <span className="text-xs font-bold">{parsedGraph.nodes.length} Nodes</span>
          <span className="text-slate-500">•</span>
          <span className="text-xs font-bold">{parsedGraph.edges.length} Edges</span>
        </div>

        {activeNode && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-500 dark:text-cyan-300 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
            <span>Active: {activeNode} (Line {currentStep?.line || 1})</span>
          </div>
        )}

        {shortestPath.length > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-500 dark:text-amber-300 text-xs font-mono font-bold shadow-sm backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Path: {shortestPath.join(' → ')}</span>
          </div>
        )}
      </div>

      {/* Top Right: Camera & 3D Mode Toolbar */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-auto">
        <button
          onClick={handleFitGraph}
          className={`p-2 rounded-xl border text-xs shadow-sm backdrop-blur-md transition-all active:scale-95 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
          title="Fit Graph to Screen"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        <button
          onClick={handleResetCamera}
          className={`p-2 rounded-xl border text-xs shadow-sm backdrop-blur-md transition-all active:scale-95 ${
            isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
          }`}
          title="Reset Camera View"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {onToggle3D && (
          <button
            onClick={onToggle3D}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-mono font-semibold shadow-sm backdrop-blur-md transition-all active:scale-95 ${
              is3D 
                ? 'bg-indigo-600 border-indigo-500 text-white shadow-indigo-600/20' 
                : (isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white/95 border-slate-300 text-slate-700')
            }`}
            title="Toggle between 3D Orbital and 2D Plane"
          >
            {is3D ? <Box className="w-3.5 h-3.5" /> : <Grid2X2 className="w-3.5 h-3.5" />}
            <span>{is3D ? '3D' : '2D'}</span>
          </button>
        )}
      </div>

      {/* Hover Tooltip (Non-intrusive informative preview when hovering a node) */}
      {hoveredNodeData && (
        <div className={`absolute top-14 left-3 z-20 px-3.5 py-2.5 rounded-xl border shadow-lg backdrop-blur-md pointer-events-none font-mono text-xs space-y-1 ${
          isDark ? 'bg-slate-900/95 border-cyan-500/50 text-slate-100' : 'bg-white/95 border-indigo-300 text-slate-900'
        }`}>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
            <span className="font-bold text-cyan-400">
              {hoveredNodeData.varName}['{hoveredNodeData.node.id}']
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
              Graph Vertex
            </span>
          </div>
          <div className="text-[11px] text-slate-300 dark:text-slate-300">
            Neighbors: <strong className="text-emerald-400">{hoveredNodeData.outNeighbors.map(o => o.id).join(', ') || 'None'}</strong> • State: <strong className="text-amber-400">{hoveredNodeData.stateLabel}</strong>
          </div>
          <div className="text-[10px] text-slate-400">Click node to open full Interactive Inspector</div>
        </div>
      )}

      {/* Live Traversal Ribbons: Queue (BFS) / Call Stack (DFS) / Order */}
      {(activeQueue.length > 0 || activeStack.length > 0 || traversalOrder.length > 0) && (
        <div className="absolute bottom-14 left-3 right-3 sm:right-auto z-10 flex flex-col gap-1.5 max-w-md pointer-events-none font-mono">
          {/* Active Queue Ribbon (BFS) */}
          {activeQueue.length > 0 && (
            <div className={`p-2.5 rounded-xl border backdrop-blur-md shadow-sm pointer-events-auto flex items-center gap-2 ${
              isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
            }`}>
              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">QUEUE (FIFO):</span>
              <div className="flex items-center gap-1 overflow-x-auto text-xs font-bold">
                {activeQueue.map((item, idx) => (
                  <span key={idx} className={`px-2 py-0.5 rounded-md border text-[11px] ${
                    idx === 0 
                      ? 'bg-sky-500/20 border-sky-400 text-sky-300 animate-pulse' 
                      : (isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700')
                  }`}>
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Active Stack Ribbon (DFS) */}
          {activeStack.length > 0 && (
            <div className={`p-2.5 rounded-xl border backdrop-blur-md shadow-sm pointer-events-auto flex items-center gap-2 ${
              isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
            }`}>
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">CALL STACK:</span>
              <div className="flex items-center gap-1 overflow-x-auto text-xs font-bold">
                {activeStack.map((item, idx) => (
                  <span key={idx} className={`px-2 py-0.5 rounded-md border text-[11px] ${
                    idx === activeStack.length - 1 
                      ? 'bg-indigo-500/20 border-indigo-400 text-indigo-300 animate-pulse' 
                      : (isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700')
                  }`}>
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Traversal Order Stream */}
          {traversalOrder.length > 0 && (
            <div className={`p-2 rounded-xl border backdrop-blur-md shadow-sm pointer-events-auto flex items-center gap-2 text-[11px] ${
              isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white/95 border-slate-300 text-slate-700'
            }`}>
              <span className="text-[10px] font-bold text-teal-400">VISITED ORDER:</span>
              <span className="font-semibold text-slate-200 dark:text-slate-100 truncate">
                {traversalOrder.join(' → ')}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Interactive Node Inspector Panel (When a node is clicked) */}
      {selectedNodeData && (
        <div className={`absolute top-16 right-3 z-20 w-80 p-4 rounded-2xl border shadow-xl backdrop-blur-xl animate-in fade-in slide-in-from-right-3 ${
          isDark ? 'bg-slate-900/95 border-slate-700/80 text-slate-100' : 'bg-white/95 border-slate-300 text-slate-900 shadow-slate-300/60'
        }`}>
          <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-700/60">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-teal-400"></span>
              <h4 className="font-mono font-bold text-sm">Node Inspector: "{selectedNodeData.node.id}"</h4>
            </div>
            <button
              onClick={() => setSelectedNodeId(null)}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Variable:</span>
              <span className="font-bold text-cyan-400">{selectedNodeData.varName}['{selectedNodeData.node.id}']</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400">Node ID / Key:</span>
              <span className="font-bold text-sky-400">{selectedNodeData.node.id}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400 shrink-0">Value / Adj:</span>
              <span className="font-bold text-emerald-400 truncate">
                {JSON.stringify(selectedNodeData.rawNodeValue)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400">Structure Type:</span>
              <span className="text-slate-200 dark:text-slate-200 font-semibold">
                {parsedGraph.isDirected ? 'Directed Graph Vertex' : 'Graph Vertex'}
              </span>
            </div>

            {/* Execution State Badge */}
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Execution State:</span>
              <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] border ${
                selectedNodeData.isShortestPath ? 'bg-amber-500/20 border-amber-500/40 text-amber-400' :
                selectedNodeData.isActive ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' :
                selectedNodeData.isInQueue ? 'bg-sky-500/20 border-sky-500/40 text-sky-400' :
                selectedNodeData.isInStack ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400' :
                selectedNodeData.isVisited ? 'bg-teal-500/20 border-teal-500/40 text-teal-400' :
                'bg-blue-500/20 border-blue-500/40 text-blue-300'
              }`}>
                {selectedNodeData.stateLabel}
              </span>
            </div>

            {/* Distance (if shortest path) */}
            {selectedNodeData.distance !== undefined && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Shortest Dist:</span>
                <span className="font-bold text-amber-400">
                  {selectedNodeData.distance === Infinity || selectedNodeData.distance === 'inf' ? '∞ (Unreachable)' : selectedNodeData.distance}
                </span>
              </div>
            )}

            {/* Source Line Responsible */}
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Source Line:</span>
              <span className="font-bold text-amber-300">Line {selectedNodeData.sourceLine}</span>
            </div>

            {/* Connected Outgoing Neighbors (Next references) */}
            <div className="pt-1 border-t border-slate-800/80">
              <span className="text-slate-400 block mb-1">
                Outgoing / Next Connections ({selectedNodeData.outNeighbors.length}):
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                {selectedNodeData.outNeighbors.length > 0 ? (
                  selectedNodeData.outNeighbors.map(n => (
                    <button
                      key={n.id}
                      onClick={() => setSelectedNodeId(n.id)}
                      className={`px-2 py-1 rounded-lg border text-[11px] font-bold transition-all hover:scale-105 ${
                        isDark ? 'bg-slate-800/90 border-slate-700 text-cyan-300 hover:border-cyan-400' : 'bg-slate-100 border-slate-300 text-slate-800 hover:border-indigo-400'
                      }`}
                    >
                      {n.id}{n.weight !== undefined ? ` (w:${n.weight})` : ''}
                    </button>
                  ))
                ) : (
                  <span className="text-slate-500 text-[11px] italic">None (Sink Vertex)</span>
                )}
              </div>
            </div>

            {/* Incoming Neighbors (Previous references) */}
            <div>
              <span className="text-slate-400 block mb-1">
                Incoming / Prev Connections ({selectedNodeData.inNeighbors.length}):
              </span>
              <div className="text-[11px] text-slate-300">
                {selectedNodeData.inNeighbors.length > 0 ? selectedNodeData.inNeighbors.join(', ') : 'None (Source Vertex)'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Collapsible Legend */}
      <div className="absolute bottom-3 right-3 z-10 font-mono">
        {showLegend ? (
          <div className={`p-3 rounded-2xl border shadow-lg backdrop-blur-xl text-xs space-y-1.5 transition-all animate-in fade-in ${
            isDark ? 'bg-slate-950/90 border-slate-800 text-slate-200' : 'bg-white/95 border-slate-300 text-slate-800'
          }`}>
            <div className="flex items-center justify-between gap-4 pb-1 border-b border-slate-700/40 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <span>VISUAL LEGEND</span>
              <button
                onClick={() => setShowLegend(false)}
                className="hover:text-white p-0.5"
                title="Hide Legend"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
                <span>Unvisited</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                <span>Active Node</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
                <span>In Queue</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                <span>Call Stack</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-400"></span>
                <span>Visited</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                <span>Shortest Path</span>
              </div>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowLegend(true)}
            className={`p-2 rounded-xl border shadow-sm backdrop-blur-md text-xs font-mono flex items-center gap-1.5 transition-all ${
              isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300 hover:text-white' : 'bg-white/95 border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Legend</span>
          </button>
        )}
      </div>

      {/* Bottom Left Navigation Tip */}
      <div className={`absolute bottom-3 left-3 backdrop-blur-md border text-[11px] px-3 py-1.5 rounded-xl pointer-events-none flex items-center gap-2 shadow-sm font-mono ${
        isDark ? 'bg-slate-900/85 border-slate-800 text-slate-400' : 'bg-white/90 border-slate-300 text-slate-600'
      }`}>
        <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
        <span>Left-click: Rotate | Right-click: Pan | Scroll: Zoom | Click node: Inspect</span>
      </div>
    </div>
  );
};

// High-Contrast Camera-Facing Sprite Generator for Node Billboard Labels
function createNodeLabelSprite(
  title: string,
  subtitle: string,
  isDark: boolean,
  borderColor: string,
  isHighlighted: boolean
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = subtitle ? 128 : 84;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const bgFill = isHighlighted 
      ? (isDark ? 'rgba(8, 145, 178, 0.96)' : 'rgba(14, 116, 144, 0.96)')
      : (isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.97)');

    ctx.fillStyle = bgFill;
    ctx.roundRect(6, 6, canvas.width - 12, canvas.height - 12, 16);
    ctx.fill();

    ctx.strokeStyle = borderColor || (isDark ? '#60a5fa' : '#2563eb');
    ctx.lineWidth = isHighlighted ? 4.5 : 3;
    ctx.stroke();

    // Node Title (Large Bold JetBrains Mono)
    ctx.font = 'bold 34px "JetBrains Mono", monospace';
    ctx.fillStyle = isHighlighted ? '#FFFFFF' : (isDark ? '#F8FAFC' : '#0F172A');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (subtitle) {
      ctx.fillText(title, canvas.width / 2, 44);
      // Subtitle / Variable & Status tag
      ctx.font = 'bold 21px "JetBrains Mono", Inter, sans-serif';
      ctx.fillStyle = isHighlighted ? '#E0F2FE' : (isDark ? '#93C5FD' : '#1E40AF');
      ctx.fillText(subtitle, canvas.width / 2, 90);
    } else {
      ctx.fillText(title, canvas.width / 2, canvas.height / 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const spriteMat = new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.renderOrder = 12;
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(1.22 * aspect, 1.22, 1);
  return sprite;
}

// High-Contrast Canvas Sprite Generator for Edge Weight Badges
function createWeightBadgeSprite(weight: string, bgColor: string, borderColor: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 76;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = bgColor;
    ctx.roundRect(5, 5, 150, 66, 12);
    ctx.fill();

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.font = 'bold 30px "JetBrains Mono", monospace';
    ctx.fillStyle = borderColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`w:${weight}`, 80, 38);
  }

  const texture = new THREE.CanvasTexture(canvas);
  const spriteMat = new THREE.SpriteMaterial({ map: texture, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.renderOrder = 11;
  sprite.scale.set(1.6, 0.76, 1);
  return sprite;
}
