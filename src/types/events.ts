export type EventType =
  | 'VARIABLE_CREATE'
  | 'VARIABLE_UPDATE'
  | 'ARRAY_CREATE'
  | 'ARRAY_ALLOC'
  | 'ARRAY_ACCESS'
  | 'ARRAY_UPDATE'
  | 'ARRAY_ASSIGN'
  | 'ARRAY_INSERT'
  | 'ARRAY_DELETE'
  | 'MATRIX_CREATE'
  | 'MATRIX_ACCESS'
  | 'MATRIX_UPDATE'
  | 'DICTIONARY_CREATE'
  | 'DICTIONARY_ACCESS'
  | 'HASH_INSERT'
  | 'HASH_SEARCH'
  | 'HASH_DELETE'
  | 'HASH_COLLISION'
  | 'HEAP_INSERT'
  | 'HEAP_EXTRACT'
  | 'HEAP_SIFT'
  | 'LOOP_START'
  | 'LOOP_ITERATION'
  | 'CONDITION_CHECK'
  | 'BRANCH_TRUE'
  | 'BRANCH_FALSE'
  | 'BRANCH'
  | 'FUNCTION_CALL'
  | 'FUNCTION_RETURN'
  | 'RECURSION_ENTER'
  | 'RECURSION_EXIT'
  | 'PRINT'
  | 'INPUT'
  | 'COMPARE'
  | 'SWAP'
  | 'PARTITION'
  | 'INSERT'
  | 'DELETE'
  | 'SEARCH'
  | 'VISIT'
  | 'NODE_CREATE'
  | 'NODE_DELETE'
  | 'NODE_VISIT'
  | 'EDGE_CREATE'
  | 'STACK_PUSH'
  | 'STACK_POP'
  | 'STACK_PEEK'
  | 'QUEUE_ENQUEUE'
  | 'QUEUE_DEQUEUE'
  | 'RETURN'
  | 'EXCEPTION'
  | 'LINK_CREATE'
  | 'LINK_REMOVE'
  | 'POINTER_RECONNECT'
  | 'AVL_ROTATE'
  | 'MEMORY_ALLOCATE'
  | 'MEMORY_FREE'
  | 'POINTER_SET'
  | 'POINTER_ADVANCE'
  | 'RANGE_PRUNE'
  | 'TARGET_FOUND'
  | 'ARRAY_SPLIT'
  | 'MERGE_STEP'
  | 'MERGE_COMPLETE'
  | 'PATTERN_LAYER'
  | 'GRAPH_VISIT'
  | 'GRAPH_ADD_NODE'
  | 'GRAPH_ADD_EDGE'
  | 'GRAPH_REMOVE_NODE'
  | 'GRAPH_REMOVE_EDGE'
  | 'GRAPH_BFS_ENQUEUE'
  | 'GRAPH_BFS_DEQUEUE'
  | 'GRAPH_DFS_PUSH'
  | 'GRAPH_DFS_POP'
  | 'GRAPH_EDGE_TRAVERSE'
  | 'GRAPH_RELAX_EDGE'
  | 'GRAPH_BACKTRACK'
  | 'GRAPH_SHORTEST_PATH_FOUND'
  | 'ERROR_OCCURRED';

export type StructureType =
  | 'stack'
  | 'queue'
  | 'array'
  | 'matrix'
  | 'linkedlist'
  | 'tree'
  | 'graph'
  | 'hashtable'
  | 'heap'
  | 'binarysearch'
  | 'mergesort'
  | 'recursion'
  | 'memory'
  | 'string'
  | 'pattern'
  | 'none';

export interface MemoryVariableBinding {
  name: string;
  value: any;
  type: string;
  refAddress?: string | null;
}

export interface MemoryStackFrame {
  frameId: string;
  functionName: string;
  line: number;
  variables: MemoryVariableBinding[];
  isCurrent?: boolean;
}

export interface MemoryHeapObject {
  id: string;
  address: string;
  type: 'list' | 'dict' | 'set' | 'tuple' | 'node' | 'tree_node' | 'object' | 'primitive';
  className: string;
  label: string;
  value: any;
  attributes?: { [key: string]: any };
  references?: { field: string; targetAddress: string; targetLabel?: string }[];
  referencedBy?: string[];
}

export interface MemorySnapshot {
  frames: MemoryStackFrame[];
  objects: MemoryHeapObject[];
}

export interface ExecutionEvent {
  type: EventType;
  line: number;
  timestamp?: number;
  data?: any;
  value?: any;
  variable?: string;
  indices?: number[];
  pointers?: { [key: string]: number | string };
  frame?: number | string;
  description: string;
  studentFriendlyText?: string;
  whatDoIHave?: string;
  lookingAt?: string;
  whatAmIDoing?: string;
  whatChanged?: string;
}

export interface ExecutionStep {
  stepIndex: number;
  line: number;
  description: string;
  studentFriendlyAction?: string;
  event: ExecutionEvent;
  variables: { [key: string]: any };
  heap: { [id: string]: any };
  memory?: MemorySnapshot;
  stdout?: string;
  stdoutDelta?: string;
  activeData: any;
  structureType: StructureType;
  activeIndices?: number[];
  sortedIndices?: number[];
  pointers?: { [key: string]: number | string };
  activeNode?: string;
  visitedNodes?: string[];
  callStack?: string[];
  activeEdge?: [string, string] | null;
  activeQueue?: string[];
  activeStack?: string[];
  shortestPath?: string[];
  nodeDistances?: { [node: string]: number | string };
  traversalOrder?: string[];
  graphAlgorithm?: 'bfs' | 'dfs' | 'dijkstra' | 'creation' | 'traversal';
  graphOperation?: string;
  whatDoIHave?: string;
  lookingAt?: string;
  whatAmIDoing?: string;
  whatChanged?: string;
}

export interface ComplexityMetrics {
  comparisons: number;
  arrayAccesses: number;
  assignments: number;
  swaps: number;
  functionCalls: number;
  recursionDepth: number;
  totalOperations: number;
  theoreticalTime: {
    best: string;
    average: string;
    worst: string;
  };
  theoreticalSpace: string;
  algorithmId?: string;
  algorithmName?: string;
  identifiedCategory?: string;
  variant?: string;
  spaceBounds?: {
    auxiliary: string;
    auxiliaryWorst?: string;
    notes?: string;
  };
  assumptions?: string[];
  bestCaseInput?: string;
  worstCaseInput?: string;
  stable?: boolean;
  inPlace?: boolean;
  comparisonBased?: boolean;
  writes?: number;
  auxWrites?: number;
  conditionEvaluations?: number;
  traceTruncated?: boolean;
}

export interface ProgramError {
  line: number;
  type: string;
  what: string;
  why: string;
  howToFix: string;
  traceback?: string;
}

export interface ExecutionSession {
  sessionId: string;
  codeHash: string;
  sourceCode: string;
  language: string;
  timestamp: number;
  steps: ExecutionStep[];
  metrics: ComplexityMetrics;
  error?: ProgramError;
  stdout: string;
  stderr?: string;
  exitCode?: number;
  executionTimeMs?: number;
  hasMeaningfulVisualization: boolean;
  detectedStructure: StructureType;
  graphData?: any;
  patternLines?: string[];
  finalVariables: { [key: string]: any };
  finalMemory?: MemorySnapshot;
}

export interface DSATopic {
  id: string;
  title: string;
  category: 'Data Structures' | 'Algorithms';
  analogyTitle: string;
  analogyDesc: string;
  analogyIcon: string;
  definition: string;
  whyItExists: string;
  howItWorks: string;
  complexity: {
    time: string;
    space: string;
  };
  sampleCode: string;
  structureType: StructureType;
}
