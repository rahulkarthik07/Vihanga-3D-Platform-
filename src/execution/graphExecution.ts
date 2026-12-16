import { ExecutionStep, ExecutionEvent, ComplexityMetrics } from '../types/events';

export interface ExtractedGraphData {
  nodes: { id: string; label?: string }[];
  edges: { from: string; to: string; weight?: number; directed?: boolean }[];
  adjacency: Record<string, { neighbor: string; weight?: number }[]>;
  isWeighted: boolean;
  isDirected: boolean;
  startNode?: string;
  targetNode?: string;
  dynamicOperations?: { type: 'node' | 'edge'; u: string; v?: string; weight?: number; line: number }[];
}

export function isGraphCode(code: string): boolean {
  const lower = code.toLowerCase();
  return (
    /\b(?:graph|adj|adj_list|network|g)\s*=\s*\{/i.test(code) ||
    /\bdef\s+bfs\b/i.test(code) ||
    /\bdef\s+dfs\b/i.test(code) ||
    /\bdef\s+dijkstra\b/i.test(code) ||
    /\badd_edge\s*\(/i.test(code) ||
    /\badd_node\s*\(/i.test(code) ||
    /\b(?:graph|adj|network)\[/i.test(code) ||
    lower.includes('shortest_path') ||
    lower.includes('dijkstra') ||
    (lower.includes('graph') && (lower.includes('neighbor') || lower.includes('nodes') || lower.includes('edges') || lower.includes('visited')))
  );
}

export function detectGraphAlgorithm(code: string, isWeighted?: boolean): 'bfs' | 'dfs' | 'dijkstra' | 'creation' | 'traversal' {
  const lower = code.toLowerCase();
  if (
    lower.includes('dijkstra') || 
    (lower.includes('distances') && lower.includes('min(')) || 
    lower.includes('shortest_path') ||
    (isWeighted && (lower.includes('start') || lower.includes('target') || lower.includes('cost') || lower.includes('dist')))
  ) {
    return 'dijkstra';
  }
  if (lower.includes('bfs') || lower.includes('pop(0)') || lower.includes('queue.append')) {
    return 'bfs';
  }
  if (lower.includes('dfs') || lower.includes('backtrack') || (lower.includes('def') && lower.includes('visited') && lower.includes('recursive'))) {
    return 'dfs';
  }
  if (code.includes('add_edge(') || code.includes('add_node(')) {
    return 'creation';
  }
  return 'traversal';
}

// Parse dictionary literal or edge additions from Python code
export function extractGraphFromCode(code: string): ExtractedGraphData {
  const nodesSet = new Set<string>();
  const edges: { from: string; to: string; weight?: number; directed?: boolean }[] = [];
  const adjacency: Record<string, { neighbor: string; weight?: number }[]> = {};
  const dynamicOperations: { type: 'node' | 'edge'; u: string; v?: string; weight?: number; line: number }[] = [];
  let isWeighted = false;
  let isDirected = false;

  const lines = code.split('\n');

  // 1. Look for graph dictionary literal with balanced brace matching: graph = { ... }
  const assignRegex = /\b(?:graph|adj|adj_list|network|g)\s*=\s*\{/i;
  const assignMatch = assignRegex.exec(code);
  if (assignMatch) {
    const startBraceIdx = assignMatch.index + assignMatch[0].length - 1;
    let depth = 0;
    let endBraceIdx = -1;
    for (let k = startBraceIdx; k < code.length; k++) {
      if (code[k] === '{') depth++;
      else if (code[k] === '}') {
        depth--;
        if (depth === 0) {
          endBraceIdx = k;
          break;
        }
      }
    }
    const rawDictStr = endBraceIdx !== -1 ? code.slice(startBraceIdx, endBraceIdx + 1) : code.slice(startBraceIdx);
    parsePythonDictString(rawDictStr, nodesSet, edges, adjacency, () => { isWeighted = true; });
  }

  // 2. Look for dynamic add_edge / add_node function calls or append operations
  lines.forEach((lineStr, idx) => {
    const line = lineStr.trim();
    const lineNum = idx + 1;

    // e.g. add_edge("A", "B") or add_edge('A', 'B', 4)
    const addEdgeMatch = line.match(/add_edge\s*\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"](?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)/);
    if (addEdgeMatch) {
      const u = addEdgeMatch[1];
      const v = addEdgeMatch[2];
      const w = addEdgeMatch[3] !== undefined ? Number(addEdgeMatch[3]) : undefined;
      if (w !== undefined) isWeighted = true;

      nodesSet.add(u);
      nodesSet.add(v);
      edges.push({ from: u, to: v, weight: w });
      if (!adjacency[u]) adjacency[u] = [];
      adjacency[u].push({ neighbor: v, weight: w });
      if (!adjacency[v]) adjacency[v] = [];
      adjacency[v].push({ neighbor: u, weight: w });

      dynamicOperations.push({ type: 'edge', u, v, weight: w, line: lineNum });
    }

    // e.g. add_node("A")
    const addNodeMatch = line.match(/add_node\s*\(\s*['"]([^'"]+)['"]\s*\)/);
    if (addNodeMatch) {
      const u = addNodeMatch[1];
      nodesSet.add(u);
      if (!adjacency[u]) adjacency[u] = [];
      dynamicOperations.push({ type: 'node', u, line: lineNum });
    }
  });

  // Check if graph is directed (any edge u->v without v->u)
  const pairSet = new Set(edges.map(e => `${e.from}->${e.to}`));
  for (const e of edges) {
    if (e.from !== e.to && !pairSet.has(`${e.to}->${e.from}`)) {
      isDirected = true;
      break;
    }
  }
  edges.forEach(e => { e.directed = isDirected; });

  // Extract start and target nodes if specified in code
  let startNode: string | undefined = undefined;
  let targetNode: string | undefined = undefined;

  const startMatch = code.match(/(?:start|source)\s*=\s*['"]([^'"]+)['"]/i) || code.match(/bfs\s*\(\s*['"]([^'"]+)['"]\s*\)/) || code.match(/dfs\s*\(\s*['"]([^'"]+)['"]\s*\)/);
  if (startMatch) startNode = startMatch[1];

  const targetMatch = code.match(/(?:target|dest|goal|end)\s*=\s*['"]([^'"]+)['"]/i);
  if (targetMatch) targetNode = targetMatch[1];

  // Default start to first node if unset
  const allNodes = Array.from(nodesSet);
  if (!startNode && allNodes.length > 0) startNode = allNodes[0];
  if (!targetNode && allNodes.length > 1) targetNode = allNodes[allNodes.length - 1];

  return {
    nodes: allNodes.map(id => ({ id, label: id })),
    edges,
    adjacency,
    isWeighted,
    isDirected,
    startNode,
    targetNode,
    dynamicOperations
  };
}

function parsePythonDictString(
  rawStr: string,
  nodesSet: Set<string>,
  edges: { from: string; to: string; weight?: number; directed?: boolean }[],
  adjacency: Record<string, { neighbor: string; weight?: number }[]>,
  onWeighted: () => void
) {
  // Regex pattern for key: value entries (handles "A": ..., 'A': ..., 1: ...)
  const entryRegex = /(?:['"]([^'"]+)['"]|([a-zA-Z0-9_-]+))\s*:\s*(\[[^\]]*\]|\{[^}]*\})/g;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(rawStr)) !== null) {
    const u = match[1] || match[2];
    const valStr = match[3].trim();
    nodesSet.add(u);
    if (!adjacency[u]) adjacency[u] = [];

    if (valStr.startsWith('{')) {
      // Weighted dictionary: { 'B': 4, 'C': 2 } or { 1: 4 }
      const innerRegex = /(?:['"]([^'"]+)['"]|([a-zA-Z0-9_-]+))\s*:\s*(\d+(?:\.\d+)?)/g;
      let innerMatch: RegExpExecArray | null;
      while ((innerMatch = innerRegex.exec(valStr)) !== null) {
        const v = innerMatch[1] || innerMatch[2];
        const w = Number(innerMatch[3]);
        nodesSet.add(v);
        edges.push({ from: u, to: v, weight: w });
        adjacency[u].push({ neighbor: v, weight: w });
        onWeighted();
      }
    } else if (valStr.startsWith('[')) {
      // List of neighbors or tuples: ['B', 'C'] or [('B', 4), ('C', 2)]
      const tupleRegex = /\(\s*(?:['"]([^'"]+)['"]|([a-zA-Z0-9_-]+))\s*,\s*(\d+(?:\.\d+)?)\s*\)/g;
      let hasTuples = false;
      let tupleMatch: RegExpExecArray | null;

      while ((tupleMatch = tupleRegex.exec(valStr)) !== null) {
        hasTuples = true;
        const v = tupleMatch[1] || tupleMatch[2];
        const w = Number(tupleMatch[3]);
        nodesSet.add(v);
        edges.push({ from: u, to: v, weight: w });
        adjacency[u].push({ neighbor: v, weight: w });
        onWeighted();
      }

      if (!hasTuples) {
        // Standard list of neighbor identifiers: ['B', 'C'] or [1, 2]
        const stringItemRegex = /(?:['"]([^'"]+)['"]|([a-zA-Z0-9_-]+))/g;
        let itemMatch: RegExpExecArray | null;
        while ((itemMatch = stringItemRegex.exec(valStr)) !== null) {
          const v = itemMatch[1] || itemMatch[2];
          if (v) {
            nodesSet.add(v);
            edges.push({ from: u, to: v });
            adjacency[u].push({ neighbor: v });
          }
        }
      }
    }
  }
}

// Generate genuine step-by-step Execution Steps for Graph Algorithms
export function generateGraphExecution(code: string): {
  steps: ExecutionStep[];
  graphData: any;
  algorithm: 'bfs' | 'dfs' | 'dijkstra' | 'creation' | 'traversal';
  metrics: ComplexityMetrics;
} {
  const extracted = extractGraphFromCode(code);
  const algorithm = detectGraphAlgorithm(code, extracted.isWeighted);

  const steps: ExecutionStep[] = [];
  const lines = code.split('\n');

  let comparisons = 0;
  let assignments = 0;
  let functionCalls = 0;
  let recursionDepth = 0;

  const initialGraphData = {
    nodes: extracted.nodes,
    edges: extracted.edges,
    isDirected: extracted.isDirected,
    isWeighted: extracted.isWeighted
  };

  // Dispatch based on detected algorithm
  if (algorithm === 'bfs') {
    generateBFSSteps(extracted, lines, steps, () => { comparisons++; }, () => { assignments++; });
  } else if (algorithm === 'dfs') {
    generateDFSSteps(extracted, lines, steps, () => { comparisons++; }, () => { functionCalls++; }, (depth) => { recursionDepth = Math.max(recursionDepth, depth); });
  } else if (algorithm === 'dijkstra') {
    generateDijkstraSteps(extracted, lines, steps, () => { comparisons++; }, () => { assignments++; });
  } else if (algorithm === 'creation') {
    generateCreationSteps(extracted, lines, steps, () => { assignments++; });
  } else {
    generateTraversalSteps(extracted, lines, steps);
  }

  const metrics: ComplexityMetrics = {
    comparisons: Math.max(comparisons, steps.length),
    arrayAccesses: steps.length * 2,
    assignments: Math.max(assignments, extracted.nodes.length),
    swaps: 0,
    functionCalls: Math.max(functionCalls, algorithm === 'dfs' ? extracted.nodes.length : 1),
    recursionDepth,
    totalOperations: steps.length,
    theoreticalTime: {
      best: algorithm === 'dijkstra' ? 'O((V + E) log V)' : 'O(V + E)',
      average: algorithm === 'dijkstra' ? 'O((V + E) log V)' : 'O(V + E)',
      worst: algorithm === 'dijkstra' ? 'O(V²)' : 'O(V + E)'
    },
    theoreticalSpace: 'O(V + E)'
  };

  return {
    steps,
    graphData: initialGraphData,
    algorithm,
    metrics
  };
}

// 1. BREADTH-FIRST SEARCH (BFS) STEP GENERATOR
function generateBFSSteps(
  extracted: ExtractedGraphData,
  lines: string[],
  steps: ExecutionStep[],
  incComp: () => void,
  incAssign: () => void
) {
  const start = extracted.startNode || (extracted.nodes[0]?.id ?? 'A');
  const queue: string[] = [start];
  const visited: string[] = [];
  const traversalOrder: string[] = [];

  const graphData = {
    nodes: extracted.nodes,
    edges: extracted.edges,
    isDirected: extracted.isDirected,
    isWeighted: extracted.isWeighted
  };

  // Find line of BFS function or start
  let startLine = 1;
  lines.forEach((l, i) => {
    if (l.includes('def bfs') || l.includes('queue = [') || l.includes('visited =')) startLine = i + 1;
  });

  // Step 0: BFS Initialization
  steps.push({
    stepIndex: steps.length,
    line: startLine,
    description: `Initialize BFS from start node '${start}'`,
    studentFriendlyAction: `Initialize BFS at starting node '${start}'`,
    event: {
      type: 'GRAPH_BFS_ENQUEUE',
      line: startLine,
      description: `queue = ['${start}']`,
      variable: 'queue',
      value: [start],
      studentFriendlyText: `Enqueue start node '${start}' into FIFO Queue`
    },
    variables: { graph: extracted.adjacency, queue: [...queue], visited: [...visited] },
    heap: {},
    activeData: graphData,
    structureType: 'graph',
    activeNode: start,
    activeQueue: [...queue],
    visitedNodes: [...visited],
    traversalOrder: [...traversalOrder],
    graphAlgorithm: 'bfs',
    graphOperation: 'enqueue',
    whatDoIHave: `Queue: [${queue.join(', ')}], Visited: []`,
    lookingAt: `Node '${start}'`,
    whatAmIDoing: `Enqueue starting node '${start}' into the exploration queue`,
    whatChanged: `Queue initialized with ['${start}']`
  });

  let safetyCount = 0;
  while (queue.length > 0 && safetyCount < 100) {
    safetyCount++;
    incComp();

    // Dequeue Front Node
    const curr = queue.shift()!;
    incAssign();

    steps.push({
      stepIndex: steps.length,
      line: startLine + 2,
      description: `node = queue.pop(0) -> '${curr}'`,
      studentFriendlyAction: `Dequeue node '${curr}' from front of queue`,
      event: {
        type: 'GRAPH_BFS_DEQUEUE',
        line: startLine + 2,
        description: `node = queue.pop(0)`,
        variable: 'node',
        value: curr,
        studentFriendlyText: `Dequeued '${curr}' from FIFO Queue`
      },
      variables: { node: curr, queue: [...queue], visited: [...visited] },
      heap: {},
      activeData: graphData,
      structureType: 'graph',
      activeNode: curr,
      activeQueue: [...queue],
      visitedNodes: [...visited],
      traversalOrder: [...traversalOrder],
      graphAlgorithm: 'bfs',
      graphOperation: 'dequeue',
      whatDoIHave: `Queue: [${queue.join(', ')}], Visited: [${visited.join(', ')}]`,
      lookingAt: `Node '${curr}'`,
      whatAmIDoing: `Pop next node from front of Queue to inspect its connections`,
      whatChanged: `Node '${curr}' removed from queue for processing`
    });

    // Mark as Visited
    if (!visited.includes(curr)) {
      visited.push(curr);
      traversalOrder.push(curr);

      steps.push({
        stepIndex: steps.length,
        line: startLine + 3,
        description: `visited.append('${curr}')`,
        studentFriendlyAction: `Mark node '${curr}' as VISITED (Step #${visited.length})`,
        event: {
          type: 'GRAPH_VISIT',
          line: startLine + 3,
          description: `visited.append('${curr}')`,
          variable: 'visited',
          value: [...visited],
          studentFriendlyText: `Mark node '${curr}' as visited`
        },
        variables: { node: curr, queue: [...queue], visited: [...visited], traversal: [...traversalOrder] },
        heap: {},
        activeData: graphData,
        structureType: 'graph',
        activeNode: curr,
        activeQueue: [...queue],
        visitedNodes: [...visited],
        traversalOrder: [...traversalOrder],
        graphAlgorithm: 'bfs',
        graphOperation: 'visit_node',
        whatDoIHave: `Queue: [${queue.join(', ')}], Visited: [${visited.join(', ')}]`,
        lookingAt: `Node '${curr}'`,
        whatAmIDoing: `Record '${curr}' in visited list and explore its neighbors`,
        whatChanged: `Node '${curr}' marked as Visited ✓`
      });

      // Inspect Neighbors
      const neighbors = extracted.adjacency[curr] || [];
      for (const edgeInfo of neighbors) {
        const neighbor = edgeInfo.neighbor;
        incComp();

        // Check edge connection
        steps.push({
          stepIndex: steps.length,
          line: startLine + 4,
          description: `Inspect edge: ${curr} -> ${neighbor}`,
          studentFriendlyAction: `Inspect connection from node '${curr}' to '${neighbor}'`,
          event: {
            type: 'GRAPH_EDGE_TRAVERSE',
            line: startLine + 4,
            description: `Check neighbor ${neighbor}`,
            studentFriendlyText: `Inspect edge ${curr} → ${neighbor}`
          },
          variables: { node: curr, neighbor, queue: [...queue], visited: [...visited] },
          heap: {},
          activeData: graphData,
          structureType: 'graph',
          activeNode: curr,
          activeEdge: [curr, neighbor],
          activeQueue: [...queue],
          visitedNodes: [...visited],
          traversalOrder: [...traversalOrder],
          graphAlgorithm: 'bfs',
          graphOperation: 'traverse_edge',
          whatDoIHave: `Current node: '${curr}', Queue: [${queue.join(', ')}]`,
          lookingAt: `Edge ${curr} → ${neighbor}`,
          whatAmIDoing: `Check if neighbor '${neighbor}' is unvisited and needs exploration`,
          whatChanged: `Evaluated edge connection to '${neighbor}'`
        });

        if (!visited.includes(neighbor) && !queue.includes(neighbor)) {
          queue.push(neighbor);
          incAssign();

          steps.push({
            stepIndex: steps.length,
            line: startLine + 5,
            description: `queue.append('${neighbor}')`,
            studentFriendlyAction: `Enqueue unvisited neighbor '${neighbor}' into Queue`,
            event: {
              type: 'GRAPH_BFS_ENQUEUE',
              line: startLine + 5,
              description: `queue.append('${neighbor}')`,
              variable: 'queue',
              value: [...queue],
              studentFriendlyText: `Enqueued '${neighbor}'`
            },
            variables: { node: curr, neighbor, queue: [...queue], visited: [...visited] },
            heap: {},
            activeData: graphData,
            structureType: 'graph',
            activeNode: neighbor,
            activeEdge: [curr, neighbor],
            activeQueue: [...queue],
            visitedNodes: [...visited],
            traversalOrder: [...traversalOrder],
            graphAlgorithm: 'bfs',
            graphOperation: 'enqueue',
            whatDoIHave: `Queue: [${queue.join(', ')}], Visited: [${visited.join(', ')}]`,
            lookingAt: `Node '${neighbor}'`,
            whatAmIDoing: `Add unvisited '${neighbor}' to rear of queue for next level`,
            whatChanged: `Node '${neighbor}' added to queue (Position ${queue.length})`
          });
        }
      }
    }
  }

  // Final BFS Completion Step
  steps.push({
    stepIndex: steps.length,
    line: startLine + 7,
    description: `BFS complete! Traversal order: ${traversalOrder.join(' -> ')}`,
    studentFriendlyAction: `BFS Traversal Finished: ${traversalOrder.join(' → ')}`,
    event: {
      type: 'RETURN',
      line: startLine + 7,
      description: `return visited`,
      value: traversalOrder,
      studentFriendlyText: `BFS complete: all reachable nodes explored`
    },
    variables: { visited: [...visited], traversal: [...traversalOrder] },
    heap: {},
    activeData: graphData,
    structureType: 'graph',
    activeQueue: [],
    visitedNodes: [...visited],
    traversalOrder: [...traversalOrder],
    graphAlgorithm: 'bfs',
    graphOperation: 'complete',
    whatDoIHave: `All reachable nodes visited: ${traversalOrder.join(' → ')}`,
    lookingAt: `Complete Graph Network`,
    whatAmIDoing: `BFS algorithm finished`,
    whatChanged: `Final traversal order: [${traversalOrder.join(', ')}]`
  });
}

// 2. DEPTH-FIRST SEARCH (DFS) STEP GENERATOR WITH BACKTRACKING
function generateDFSSteps(
  extracted: ExtractedGraphData,
  lines: string[],
  steps: ExecutionStep[],
  incComp: () => void,
  incCalls: () => void,
  trackDepth: (depth: number) => void
) {
  const start = extracted.startNode || (extracted.nodes[0]?.id ?? 'A');
  const visited: string[] = [];
  const callStack: string[] = [];
  const traversalOrder: string[] = [];

  const graphData = {
    nodes: extracted.nodes,
    edges: extracted.edges,
    isDirected: extracted.isDirected,
    isWeighted: extracted.isWeighted
  };

  let dfsLine = 1;
  lines.forEach((l, i) => {
    if (l.includes('def dfs') || l.includes('visited.append')) dfsLine = i + 1;
  });

  function dfsRecursive(u: string, parent?: string) {
    incCalls();
    callStack.push(u);
    trackDepth(callStack.length);

    // Enter node
    visited.push(u);
    traversalOrder.push(u);

    steps.push({
      stepIndex: steps.length,
      line: dfsLine,
      description: `dfs('${u}') - Enter node (Call Stack depth: ${callStack.length})`,
      studentFriendlyAction: `Visit node '${u}' (Recursion Stack depth ${callStack.length})`,
      event: {
        type: 'GRAPH_DFS_PUSH',
        line: dfsLine,
        description: `dfs('${u}')`,
        variable: 'callStack',
        value: [...callStack],
        studentFriendlyText: `Enter dfs('${u}')`
      },
      variables: { node: u, callStack: [...callStack], visited: [...visited] },
      heap: {},
      activeData: graphData,
      structureType: 'graph',
      activeNode: u,
      activeEdge: parent ? [parent, u] : null,
      activeStack: [...callStack],
      visitedNodes: [...visited],
      traversalOrder: [...traversalOrder],
      graphAlgorithm: 'dfs',
      graphOperation: 'push',
      whatDoIHave: `Call Stack: ${callStack.join(' → ')}, Visited: [${visited.join(', ')}]`,
      lookingAt: `Node '${u}'`,
      whatAmIDoing: `Push '${u}' onto call stack and mark as visited`,
      whatChanged: `Node '${u}' added to active recursion stack`
    });

    const neighbors = extracted.adjacency[u] || [];
    for (const edgeInfo of neighbors) {
      const v = edgeInfo.neighbor;
      incComp();

      steps.push({
        stepIndex: steps.length,
        line: dfsLine + 2,
        description: `Check neighbor edge: ${u} -> ${v}`,
        studentFriendlyAction: `Explore edge from node '${u}' to '${v}'`,
        event: {
          type: 'GRAPH_EDGE_TRAVERSE',
          line: dfsLine + 2,
          description: `Check neighbor ${v}`,
          studentFriendlyText: `Check neighbor ${v}`
        },
        variables: { current: u, neighbor: v, callStack: [...callStack], visited: [...visited] },
        heap: {},
        activeData: graphData,
        structureType: 'graph',
        activeNode: u,
        activeEdge: [u, v],
        activeStack: [...callStack],
        visitedNodes: [...visited],
        traversalOrder: [...traversalOrder],
        graphAlgorithm: 'dfs',
        graphOperation: 'traverse_edge',
        whatDoIHave: `Exploring branch at '${u}'`,
        lookingAt: `Edge ${u} → ${v}`,
        whatAmIDoing: `Inspect connection to '${v}'`,
        whatChanged: `Checked edge ${u} → ${v}`
      });

      if (!visited.includes(v)) {
        dfsRecursive(v, u);
      }
    }

    // Backtrack from u
    callStack.pop();

    if (callStack.length > 0) {
      const returnTo = callStack[callStack.length - 1];
      steps.push({
        stepIndex: steps.length,
        line: dfsLine + 4,
        description: `Backtrack: return from '${u}' to '${returnTo}'`,
        studentFriendlyAction: `Backtrack from node '${u}' to '${returnTo}' (All branches explored)`,
        event: {
          type: 'GRAPH_BACKTRACK',
          line: dfsLine + 4,
          description: `Backtrack to ${returnTo}`,
          studentFriendlyText: `Backtracking from ${u} to ${returnTo}`
        },
        variables: { returningFrom: u, activeNode: returnTo, callStack: [...callStack], visited: [...visited] },
        heap: {},
        activeData: graphData,
        structureType: 'graph',
        activeNode: returnTo,
        activeStack: [...callStack],
        visitedNodes: [...visited],
        traversalOrder: [...traversalOrder],
        graphAlgorithm: 'dfs',
        graphOperation: 'backtrack',
        whatDoIHave: `Call Stack: ${callStack.join(' → ')}`,
        lookingAt: `Node '${returnTo}'`,
        whatAmIDoing: `Unwind stack frame of '${u}' and return to '${returnTo}'`,
        whatChanged: `Backtracked up to '${returnTo}'`
      });
    }
  }

  dfsRecursive(start);

  // Final DFS Completion Step
  steps.push({
    stepIndex: steps.length,
    line: dfsLine + 6,
    description: `DFS traversal complete! Order: ${traversalOrder.join(' -> ')}`,
    studentFriendlyAction: `DFS Traversal Finished: ${traversalOrder.join(' → ')}`,
    event: {
      type: 'RETURN',
      line: dfsLine + 6,
      description: `DFS completed`,
      value: traversalOrder,
      studentFriendlyText: `DFS complete`
    },
    variables: { visited: [...visited], traversal: [...traversalOrder] },
    heap: {},
    activeData: graphData,
    structureType: 'graph',
    activeStack: [],
    visitedNodes: [...visited],
    traversalOrder: [...traversalOrder],
    graphAlgorithm: 'dfs',
    graphOperation: 'complete',
    whatDoIHave: `All reachable vertices explored: ${traversalOrder.join(' → ')}`,
    lookingAt: `Complete Graph Network`,
    whatAmIDoing: `Depth-First Search traversal finished`,
    whatChanged: `Final traversal order: [${traversalOrder.join(', ')}]`
  });
}

// 3. DIJKSTRA SHORTEST PATH STEP GENERATOR
function generateDijkstraSteps(
  extracted: ExtractedGraphData,
  lines: string[],
  steps: ExecutionStep[],
  incComp: () => void,
  incAssign: () => void
) {
  const start = extracted.startNode || (extracted.nodes[0]?.id ?? 'A');
  const target = extracted.targetNode || (extracted.nodes[extracted.nodes.length - 1]?.id ?? 'Z');

  const distances: Record<string, number> = {};
  const previous: Record<string, string | null> = {};
  const unvisited: string[] = [];
  const visited: string[] = [];

  extracted.nodes.forEach(n => {
    distances[n.id] = Infinity;
    previous[n.id] = null;
    unvisited.push(n.id);
  });
  distances[start] = 0;

  const graphData = {
    nodes: extracted.nodes,
    edges: extracted.edges,
    isDirected: extracted.isDirected,
    isWeighted: extracted.isWeighted
  };

  let dijkstraLine = 1;
  lines.forEach((l, i) => {
    if (l.includes('distances =') || l.includes('float(\'inf\')') || l.includes('def dijkstra')) dijkstraLine = i + 1;
  });

  // Step 0: Initialize Distances
  steps.push({
    stepIndex: steps.length,
    line: dijkstraLine,
    description: `Initialize Dijkstra: distances[${start}] = 0, all others = ∞`,
    studentFriendlyAction: `Initialize distances: Start node '${start}' = 0, others = ∞`,
    event: {
      type: 'VARIABLE_UPDATE',
      line: dijkstraLine,
      description: `distances[${start}] = 0`,
      variable: 'distances',
      value: { ...distances },
      studentFriendlyText: `Distances initialized`
    },
    variables: { distances: { ...distances }, start, target },
    heap: {},
    activeData: graphData,
    structureType: 'graph',
    activeNode: start,
    shortestPath: [start],
    nodeDistances: { ...distances },
    visitedNodes: [],
    graphAlgorithm: 'dijkstra',
    graphOperation: 'init',
    whatDoIHave: `Tentative distances: ${start}=0, others=∞`,
    lookingAt: `Start node '${start}'`,
    whatAmIDoing: `Prepare distance array and unvisited set for greedy exploration`,
    whatChanged: `Set start node '${start}' distance to 0`
  });

  let safety = 0;
  while (unvisited.length > 0 && safety < 80) {
    safety++;

    // Pick unvisited node with minimal distance
    let minNode = unvisited[0];
    let minDist = distances[minNode];
    for (const u of unvisited) {
      incComp();
      if (distances[u] < minDist) {
        minDist = distances[u];
        minNode = u;
      }
    }

    if (minDist === Infinity) break;

    // Remove from unvisited and mark visited
    const uIdx = unvisited.indexOf(minNode);
    unvisited.splice(uIdx, 1);
    visited.push(minNode);

    // Reconstruct current candidate path to minNode
    const currentPath: string[] = [];
    let curP: string | null = minNode;
    while (curP) {
      currentPath.unshift(curP);
      curP = previous[curP];
    }

    steps.push({
      stepIndex: steps.length,
      line: dijkstraLine + 3,
      description: `Visit node '${minNode}' with minimum tentative distance (${minDist})`,
      studentFriendlyAction: `Select unvisited node '${minNode}' with lowest distance (${minDist})`,
      event: {
        type: 'GRAPH_VISIT',
        line: dijkstraLine + 3,
        description: `Visit ${minNode}`,
        variable: 'current',
        value: minNode,
        studentFriendlyText: `Visiting node '${minNode}'`
      },
      variables: { current: minNode, distance: minDist, distances: { ...distances } },
      heap: {},
      activeData: graphData,
      structureType: 'graph',
      activeNode: minNode,
      shortestPath: currentPath,
      nodeDistances: { ...distances },
      visitedNodes: [...visited],
      graphAlgorithm: 'dijkstra',
      graphOperation: 'visit_node',
      whatDoIHave: `Path so far: ${currentPath.join(' → ')} (Distance: ${minDist})`,
      lookingAt: `Node '${minNode}'`,
      whatAmIDoing: `Process node '${minNode}' and relax its outgoing edges`,
      whatChanged: `Node '${minNode}' confirmed visited with optimal distance ${minDist}`
    });

    if (minNode === target) break;

    // Relax neighbors
    const neighbors = extracted.adjacency[minNode] || [];
    for (const edgeInfo of neighbors) {
      const v = edgeInfo.neighbor;
      const weight = edgeInfo.weight ?? 1;
      incComp();

      if (unvisited.includes(v)) {
        const alt = distances[minNode] + weight;

        steps.push({
          stepIndex: steps.length,
          line: dijkstraLine + 5,
          description: `Examine edge ${minNode} -> ${v} (weight ${weight}). Tentative dist: ${minDist} + ${weight} = ${alt}`,
          studentFriendlyAction: `Check edge ${minNode} → ${v} (weight ${weight}). Tentative distance = ${alt}`,
          event: {
            type: 'GRAPH_EDGE_TRAVERSE',
            line: dijkstraLine + 5,
            description: `Edge ${minNode} -> ${v}`,
            studentFriendlyText: `Inspect edge ${minNode} → ${v}`
          },
          variables: { current: minNode, neighbor: v, weight, tentativeDist: alt },
          heap: {},
          activeData: graphData,
          structureType: 'graph',
          activeNode: minNode,
          activeEdge: [minNode, v],
          shortestPath: currentPath,
          nodeDistances: { ...distances },
          visitedNodes: [...visited],
          graphAlgorithm: 'dijkstra',
          graphOperation: 'traverse_edge',
          whatDoIHave: `Current distance to '${v}' is ${distances[v] === Infinity ? '∞' : distances[v]}`,
          lookingAt: `Edge ${minNode} → ${v}`,
          whatAmIDoing: `Compare candidate path through '${minNode}' against current shortest distance to '${v}'`,
          whatChanged: `Evaluating alternative path of cost ${alt}`
        });

        if (alt < distances[v]) {
          const oldDist = distances[v];
          distances[v] = alt;
          previous[v] = minNode;
          incAssign();

          // Reconstruct updated candidate path to v
          const newPathToV: string[] = [];
          let temp: string | null = v;
          while (temp) {
            newPathToV.unshift(temp);
            temp = previous[temp];
          }

          steps.push({
            stepIndex: steps.length,
            line: dijkstraLine + 7,
            description: `Relax edge ${minNode} -> ${v}: found shorter path to '${v}' (new distance ${alt}, was ${oldDist === Infinity ? '∞' : oldDist})!`,
            studentFriendlyAction: `Relax edge ${minNode} → ${v}: Found SHORTER path to '${v}' (${alt})!`,
            event: {
              type: 'GRAPH_RELAX_EDGE',
              line: dijkstraLine + 7,
              description: `distances[${v}] = ${alt}`,
              variable: `distances[${v}]`,
              value: alt,
              studentFriendlyText: `Shorter distance found to '${v}'`
            },
            variables: { neighbor: v, newDistance: alt, distances: { ...distances }, previous: { ...previous } },
            heap: {},
            activeData: graphData,
            structureType: 'graph',
            activeNode: v,
            activeEdge: [minNode, v],
            shortestPath: newPathToV,
            nodeDistances: { ...distances },
            visitedNodes: [...visited],
            graphAlgorithm: 'dijkstra',
            graphOperation: 'relax_edge',
            whatDoIHave: `New best path to '${v}': ${newPathToV.join(' → ')}`,
            lookingAt: `Node '${v}'`,
            whatAmIDoing: `Update distance and predecessor pointer for '${v}'`,
            whatChanged: `Distance to '${v}' relaxed: ${oldDist === Infinity ? '∞' : oldDist} → ${alt}`
          });
        }
      }
    }
  }

  // Final Shortest Path Reconstruction
  const finalPath: string[] = [];
  let curr: string | null = target;
  while (curr) {
    finalPath.unshift(curr);
    curr = previous[curr];
  }

  const finalCost = distances[target];

  steps.push({
    stepIndex: steps.length,
    line: dijkstraLine + 10,
    description: `Shortest path discovered: ${finalPath.join(' -> ')} (Total distance: ${finalCost})`,
    studentFriendlyAction: `Shortest Path Found: ${finalPath.join(' → ')} (Cost: ${finalCost})`,
    event: {
      type: 'GRAPH_SHORTEST_PATH_FOUND',
      line: dijkstraLine + 10,
      description: `Path found: ${finalPath.join(' -> ')}`,
      value: finalPath,
      studentFriendlyText: `Optimal path discovered`
    },
    variables: { shortestPath: finalPath, totalCost: finalCost, distances: { ...distances } },
    heap: {},
    activeData: graphData,
    structureType: 'graph',
    activeNode: target,
    shortestPath: finalPath,
    nodeDistances: { ...distances },
    visitedNodes: [...visited],
    graphAlgorithm: 'dijkstra',
    graphOperation: 'path_found',
    whatDoIHave: `Final path: ${finalPath.join(' → ')}`,
    lookingAt: `Shortest Path route from '${start}' to '${target}'`,
    whatAmIDoing: `Highlight optimal shortest path`,
    whatChanged: `Discovered optimal path of cost ${finalCost}`
  });
}

// 4. DYNAMIC GRAPH CREATION STEP GENERATOR
function generateCreationSteps(
  extracted: ExtractedGraphData,
  lines: string[],
  steps: ExecutionStep[],
  incAssign: () => void
) {
  const currentNodes: { id: string; label?: string }[] = [];
  const currentEdges: { from: string; to: string; weight?: number; directed?: boolean }[] = [];

  const ops = extracted.dynamicOperations || [];

  ops.forEach(op => {
    incAssign();

    if (op.type === 'node') {
      if (!currentNodes.some(n => n.id === op.u)) {
        currentNodes.push({ id: op.u, label: op.u });
      }

      const currentGraph = {
        nodes: [...currentNodes],
        edges: [...currentEdges],
        isDirected: extracted.isDirected,
        isWeighted: extracted.isWeighted
      };

      steps.push({
        stepIndex: steps.length,
        line: op.line,
        description: `Add node: '${op.u}'`,
        studentFriendlyAction: `Create new node '${op.u}' in 3D space`,
        event: {
          type: 'GRAPH_ADD_NODE',
          line: op.line,
          description: `add_node('${op.u}')`,
          variable: 'node',
          value: op.u,
          studentFriendlyText: `Added node '${op.u}'`
        },
        variables: { nodeCount: currentNodes.length, latestNode: op.u },
        heap: {},
        activeData: currentGraph,
        structureType: 'graph',
        activeNode: op.u,
        graphAlgorithm: 'creation',
        graphOperation: 'create_node',
        whatDoIHave: `Graph: ${currentNodes.length} Nodes, ${currentEdges.length} Edges`,
        lookingAt: `Node '${op.u}'`,
        whatAmIDoing: `Allocate node '${op.u}' in topological graph`,
        whatChanged: `Node '${op.u}' added to graph`
      });
    } else if (op.type === 'edge' && op.v) {
      if (!currentNodes.some(n => n.id === op.u)) currentNodes.push({ id: op.u, label: op.u });
      if (!currentNodes.some(n => n.id === op.v)) currentNodes.push({ id: op.v!, label: op.v! });

      currentEdges.push({ from: op.u, to: op.v, weight: op.weight });

      const currentGraph = {
        nodes: [...currentNodes],
        edges: [...currentEdges],
        isDirected: extracted.isDirected,
        isWeighted: extracted.isWeighted
      };

      steps.push({
        stepIndex: steps.length,
        line: op.line,
        description: `Connect edge: ${op.u} <-> ${op.v}`,
        studentFriendlyAction: `Connect edge between '${op.u}' and '${op.v}'`,
        event: {
          type: 'GRAPH_ADD_EDGE',
          line: op.line,
          description: `add_edge('${op.u}', '${op.v}')`,
          variable: 'edge',
          value: [op.u, op.v],
          studentFriendlyText: `Connected ${op.u} ↔ ${op.v}`
        },
        variables: { edgeCount: currentEdges.length },
        heap: {},
        activeData: currentGraph,
        structureType: 'graph',
        activeNode: op.v,
        activeEdge: [op.u, op.v],
        graphAlgorithm: 'creation',
        graphOperation: 'create_edge',
        whatDoIHave: `Graph: ${currentNodes.length} Nodes, ${currentEdges.length} Edges`,
        lookingAt: `Edge ${op.u} ↔ ${op.v}`,
        whatAmIDoing: `Establish topological connection between '${op.u}' and '${op.v}'`,
        whatChanged: `Connected edge ${op.u} ↔ ${op.v}`
      });
    }
  });

  if (steps.length === 0) {
    generateTraversalSteps(extracted, lines, steps);
  }
}

// 5. DEFAULT TOPOLOGICAL TRAVERSAL STEP GENERATOR
function generateTraversalSteps(
  extracted: ExtractedGraphData,
  lines: string[],
  steps: ExecutionStep[]
) {
  const graphData = {
    nodes: extracted.nodes,
    edges: extracted.edges,
    isDirected: extracted.isDirected,
    isWeighted: extracted.isWeighted
  };

  const visited: string[] = [];

  // Step for each node iteration
  extracted.nodes.forEach((node, idx) => {
    visited.push(node.id);
    const neighbors = (extracted.adjacency[node.id] || []).map(e => e.neighbor);

    steps.push({
      stepIndex: steps.length,
      line: Math.min(lines.length, idx + 2),
      description: `Node '${node.id}' -> Neighbors: [${neighbors.join(', ')}]`,
      studentFriendlyAction: `Inspect node '${node.id}' and connections [${neighbors.join(', ')}]`,
      event: {
        type: 'GRAPH_VISIT',
        line: Math.min(lines.length, idx + 2),
        description: `Node ${node.id}`,
        variable: 'node',
        value: node.id,
        studentFriendlyText: `Visited node '${node.id}'`
      },
      variables: { node: node.id, neighbors, visited: [...visited] },
      heap: {},
      activeData: graphData,
      structureType: 'graph',
      activeNode: node.id,
      visitedNodes: [...visited],
      traversalOrder: [...visited],
      graphAlgorithm: 'traversal',
      graphOperation: 'inspect',
      whatDoIHave: `Graph topology: ${extracted.nodes.length} nodes, ${extracted.edges.length} edges`,
      lookingAt: `Node '${node.id}'`,
      whatAmIDoing: `Inspect node '${node.id}' and its neighbor connections`,
      whatChanged: `Node '${node.id}' highlighted with active degree ${neighbors.length}`
    });
  });
}
