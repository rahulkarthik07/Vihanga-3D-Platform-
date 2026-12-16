import { ExecutionStep, ExecutionEvent, ComplexityMetrics, ProgramError, ExecutionSession, EventType, StructureType } from '../types/events';
import { isGraphCode, generateGraphExecution } from './graphExecution';
import { isArrayCode, generateArrayExecution } from './arrayExecution';
import { isLinkedListCode, generateLinkedListExecution } from './linkedListExecution';
import { isTreeCode, generateTreeExecution } from './treeExecution';
import { isStackCode, isQueueCode, generateStackExecution, generateQueueExecution } from './stackQueueExecution';
import { buildPythonTracerScript } from './pythonTracer';
import { classifyProgram, getAlgorithmInfo } from '../algorithms/catalog';

let executionCounter = 0;
let latestActiveExecutionId: string = '';

export function computeCodeHash(code: string, language: string): string {
  const normalized = `${language}::${code.trim().replace(/\r\n/g, '\n')}`;
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${Math.abs(hash).toString(16)}_${normalized.length}`;
}

export function generateSessionId(): string {
  executionCounter += 1;
  const pad = String(executionCounter).padStart(3, '0');
  return `execution-${pad}`;
}

// Student-friendly descriptions for technical execution events
export function getStudentFriendlyAction(type: EventType, detail?: string): string {
  switch (type) {
    case 'VARIABLE_CREATE':
      return detail ? `Create variable: ${detail}` : 'Create variable in memory';
    case 'VARIABLE_UPDATE':
      return detail ? `Update variable: ${detail}` : 'Update variable value';
    case 'ARRAY_CREATE':
    case 'ARRAY_ALLOC':
      return detail ? `Create list: ${detail}` : 'Allocate list in memory';
    case 'ARRAY_ACCESS':
      return detail ? `Access list: ${detail}` : 'Read list element';
    case 'ARRAY_UPDATE':
    case 'ARRAY_ASSIGN':
      return detail ? `Update list: ${detail}` : 'Assign new value in list';
    case 'DICTIONARY_CREATE':
      return detail ? `Create dictionary: ${detail}` : 'Create dictionary';
    case 'DICTIONARY_ACCESS':
      return detail ? `Access dictionary key: ${detail}` : 'Read dictionary value';
    case 'LOOP_START':
      return detail ? `Start loop: ${detail}` : 'Begin loop iteration';
    case 'LOOP_ITERATION':
      return detail ? `Loop iteration: ${detail}` : 'Next loop step';
    case 'CONDITION_CHECK':
      return detail ? `Check condition: ${detail}` : 'Evaluate condition';
    case 'BRANCH_TRUE':
      return detail ? `Condition is True: ${detail}` : 'Take True branch';
    case 'BRANCH_FALSE':
      return detail ? `Condition is False: ${detail}` : 'Take False branch';
    case 'FUNCTION_CALL':
      return detail ? `Call function ${detail}()` : 'Push new call frame';
    case 'FUNCTION_RETURN':
      return detail ? `Return from function: ${detail}` : 'Return value & pop stack frame';
    case 'RECURSION_ENTER':
      return detail ? `Enter recursion: ${detail}` : 'Enter recursive frame';
    case 'RECURSION_EXIT':
      return detail ? `Exit recursion: ${detail}` : 'Exit recursive frame';
    case 'STACK_PUSH':
      return detail ? `Push onto stack: ${detail}` : 'Push new item onto stack top';
    case 'STACK_POP':
      return detail ? `Pop from stack: ${detail}` : 'Remove top item from stack';
    case 'QUEUE_ENQUEUE':
      return detail ? `Enqueue: ${detail}` : 'Add item to rear of queue';
    case 'QUEUE_DEQUEUE':
      return detail ? `Dequeue: ${detail}` : 'Remove item from front of queue';
    case 'GRAPH_VISIT':
    case 'NODE_VISIT':
      return detail ? `Visit node: ${detail}` : 'Visit graph node';
    case 'NODE_CREATE':
      return detail ? `Create node: ${detail}` : 'Create graph/linked node';
    case 'EDGE_CREATE':
      return detail ? `Connect edge: ${detail}` : 'Create edge between nodes';
    case 'COMPARE':
      return detail ? `Compare: ${detail}` : 'Compare elements';
    case 'SWAP':
      return detail ? `Swap elements: ${detail}` : 'Swap element positions';
    case 'PRINT':
      return detail ? `Print: ${detail}` : 'Output to stdout';
    case 'INPUT':
      return detail ? `Prompt input: ${detail}` : 'Read user input';
    case 'TARGET_FOUND':
      return detail ? `Found target: ${detail}` : 'Target found';
    case 'PATTERN_LAYER':
      return detail ? `Render pattern: ${detail}` : 'Generate pattern layer';
    case 'RETURN':
      return detail ? `Return: ${detail}` : 'Return result';
    default:
      return detail || 'Execute statement';
  }
}

let pyodideInstance: any = null;
let pyodideLoadingPromise: Promise<any> | null = null;
let activeAbortController: AbortController | null = null;

export function cancelActiveExecution(): void {
  latestActiveExecutionId = `cancelled_${Date.now()}`;
  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {}
    activeAbortController = null;
  }
}

export async function runWithPyodide(code: string, stdinInput: string = '', executionId: string = 'pyodide_exec'): Promise<any> {
  if (typeof window === 'undefined') return null;
  try {
    if (!pyodideInstance && !pyodideLoadingPromise) {
      if ((window as any).loadPyodide) {
        pyodideLoadingPromise = (window as any).loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'
        }).then((py: any) => {
          pyodideInstance = py;
          return py;
        }).catch((e: any) => {
          console.warn('Pyodide load failed:', e);
          return null;
        });
      }
    }
    if (!pyodideInstance && pyodideLoadingPromise) {
      await pyodideLoadingPromise;
    }
    if (!pyodideInstance) return null;

    const tracerScript = buildPythonTracerScript(code, stdinInput, executionId, 400);
    // Capture the final print(json.dumps(output_meta)) from tracerScript
    const wrappedScript = `
import sys as _sys, io as _io
_tracer_out = _io.StringIO()
_orig_stdout_outer = _sys.stdout
_sys.stdout = _tracer_out
try:
${tracerScript.split('\n').map(l => '    ' + l).join('\n')}
finally:
    _sys.stdout = _orig_stdout_outer
_tracer_out.getvalue()
`;
    const resultJson = await pyodideInstance.runPythonAsync(wrappedScript);
    const lines = String(resultJson).trim().split('\n');
    return JSON.parse(lines[lines.length - 1]);
  } catch (err) {
    console.warn('Pyodide execution error:', err);
    return null;
  }
}

export async function executeCodeAsync(
  code: string,
  language: 'python' | 'java' = 'python',
  stdinInput: string = '',
  providedSessionId?: string,
  options?: { isolated?: boolean }
): Promise<ExecutionSession> {
  const isIsolated = options?.isolated === true;
  if (!isIsolated && activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {}
  }
  const abortController = new AbortController();
  if (!isIsolated) {
    activeAbortController = abortController;
  }

  const sessionId = providedSessionId || generateSessionId();
  if (!isIsolated) {
    latestActiveExecutionId = sessionId;
  }
  const codeHash = computeCodeHash(code, language);

  let apiResult: any = null;

  try {
    const res = await fetch('/api/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        language,
        stdin: stdinInput,
        executionId: sessionId,
        isolated: isIsolated
      }),
      signal: abortController.signal
    });
    if (res.ok) {
      apiResult = await res.json();
    }
  } catch (e: any) {
    if (e?.name === 'AbortError') {
      throw new Error('Execution cancelled');
    }
    console.warn('Backend execution API unreachable, falling back to in-browser Pyodide engine', e);
  }

  // If backend unreachable, try in-browser WebAssembly Pyodide
  if (!apiResult && typeof window !== 'undefined') {
    try {
      apiResult = await runWithPyodide(code, stdinInput, sessionId);
    } catch (e) {
      console.warn('Pyodide engine unavailable, falling back to client interpreter', e);
    }
  }

  if (apiResult) {
    return parseBackendExecutionResult(apiResult, code, language, sessionId, codeHash);
  }

  // Fallback to client interpreter only if both backend and Pyodide failed
  return executeClientSimulation(code, language, sessionId, codeHash, stdinInput);
}

// Convert real Python runtime response into standard ExecutionSession using ACTUAL execution events
function parseBackendExecutionResult(
  apiResult: any,
  code: string,
  language: string,
  sessionId: string,
  codeHash: string
): ExecutionSession {
  const stdout = apiResult.stdout ?? '';
  const stderr = apiResult.stderr ?? '';
  const exitCode = apiResult.exitCode ?? 0;
  const executionTimeMs = apiResult.executionTimeMs ?? 0;
  const finalVariables = apiResult.variables ?? {};
  const finalMemory = apiResult.finalMemory ?? undefined;
  const trace = Array.isArray(apiResult.trace) ? apiResult.trace : [];
  const detectedStructure: StructureType = (apiResult.detectedStructure as StructureType) ?? 'none';
  const graphData = apiResult.graphData ?? null;
  const patternLines = apiResult.patternLines ?? [];

  const hasMeaningfulVisualization =
    detectedStructure !== 'none' ||
    trace.some((t: any) =>
      (t.structureType && t.structureType !== 'none') ||
      t.eventType === 'RECURSION_ENTER' ||
      t.eventType === 'GRAPH_VISIT' ||
      (t.callDepth && t.callDepth > 0)
    );

  // Classify program using the verified catalog
  const catalogId = classifyProgram(code, detectedStructure);
  const catalogEntry = catalogId ? getAlgorithmInfo(catalogId) : undefined;

  let theoreticalTime = catalogEntry?.time ?? { best: 'O(1)', average: 'O(N)', worst: 'O(N)' };
  let theoreticalSpace = catalogEntry?.space.auxiliary ?? 'O(N)';
  if (!catalogEntry) {
    const lowerCode = code.toLowerCase();
    if (detectedStructure === 'binarysearch' || lowerCode.includes('binary_search')) {
      theoreticalTime = { best: 'O(1)', average: 'O(log N)', worst: 'O(log N)' };
      theoreticalSpace = 'O(1)';
    } else if (detectedStructure === 'mergesort' || lowerCode.includes('merge_sort') || lowerCode.includes('quick_sort') || lowerCode.includes('heap_sort')) {
      theoreticalTime = { best: 'O(N log N)', average: 'O(N log N)', worst: 'O(N log N)' };
      theoreticalSpace = 'O(N)';
    } else if (lowerCode.includes('bubble') || lowerCode.includes('selection') || lowerCode.includes('insertion')) {
      theoreticalTime = { best: 'O(N)', average: 'O(N²)', worst: 'O(N²)' };
      theoreticalSpace = 'O(1)';
    } else if (detectedStructure === 'graph') {
      theoreticalTime = lowerCode.includes('dijkstra')
        ? { best: 'O((V + E) log V)', average: 'O((V + E) log V)', worst: 'O(V²)' }
        : { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)' };
      theoreticalSpace = 'O(V + E)';
    } else if (detectedStructure === 'tree' || detectedStructure === 'heap') {
      theoreticalTime = { best: 'O(log N)', average: 'O(log N)', worst: 'O(N)' };
      theoreticalSpace = 'O(N)';
    } else if (detectedStructure === 'hashtable' || detectedStructure === 'stack' || detectedStructure === 'queue') {
      theoreticalTime = { best: 'O(1)', average: 'O(1)', worst: 'O(N)' };
      theoreticalSpace = 'O(N)';
    }
  }

  const comparisons = trace.filter((t: any) => t.eventType === 'COMPARE' || t.eventType === 'CONDITION_CHECK').length;
  const conditionEvaluations = trace.filter((t: any) =>
    t.eventType === 'CONDITION_CHECK' ||
    (t.lineCode && (/^\s*(if|elif|while)\b/).test(t.lineCode))
  ).length;
  const swaps = trace.filter((t: any) => t.eventType === 'SWAP').length;
  const arrayUpdates = trace.filter((t: any) =>
    t.eventType === 'ARRAY_UPDATE' ||
    t.eventType === 'INSERT' ||
    t.eventType === 'DELETE' ||
    t.eventType === 'MERGE_STEP'
  ).length;
  const writes = swaps * 2 + arrayUpdates;
  const auxWrites = trace.filter((t: any) => t.eventType === 'MERGE_STEP' || t.eventType === 'ARRAY_SPLIT').length;
  const functionCalls = apiResult.userFunctionCalls ?? trace.filter((t: any) =>
    t.eventType === 'FUNCTION_CALL' ||
    t.eventType === 'RECURSION_ENTER' ||
    (t.callDepth && t.callDepth > 0)
  ).length;

  const metrics: ComplexityMetrics = {
    comparisons,
    arrayAccesses: trace.filter((t: any) =>
      t.eventType === 'ARRAY_ACCESS' ||
      t.eventType === 'ARRAY_UPDATE' ||
      t.eventType === 'INSERT' ||
      t.eventType === 'DELETE' ||
      t.eventType === 'SWAP' ||
      (Array.isArray(t.activeIndices) && t.activeIndices.length > 0)
    ).length,
    assignments: trace.filter((t: any) =>
      t.eventType === 'VARIABLE_CREATE' ||
      t.eventType === 'VARIABLE_UPDATE' ||
      t.eventType === 'ARRAY_CREATE' ||
      t.eventType === 'ARRAY_UPDATE'
    ).length || Object.keys(finalVariables).length,
    swaps,
    writes,
    auxWrites,
    conditionEvaluations,
    functionCalls,
    recursionDepth: Math.max(0, ...trace.map((t: any) => t.callDepth || 0)),
    totalOperations: Math.max(1, trace.length),
    theoreticalTime,
    theoreticalSpace,
    algorithmId: catalogEntry?.id,
    algorithmName: catalogEntry?.name,
    identifiedCategory: catalogEntry?.category,
    variant: catalogEntry?.variant,
    spaceBounds: catalogEntry?.space,
    assumptions: catalogEntry?.assumptions,
    bestCaseInput: catalogEntry?.bestCaseInput,
    worstCaseInput: catalogEntry?.worstCaseInput,
    stable: catalogEntry?.stable,
    inPlace: catalogEntry?.inPlace,
    comparisonBased: catalogEntry?.comparisonBased,
    traceTruncated: Boolean(apiResult.traceTruncated)
  };

  const steps: ExecutionStep[] = [];
  const lines = code.split('\n');

  if (trace.length > 0) {
    trace.forEach((t: any, idx: number) => {
      const lineNum = t.line || 1;
      const lineCode = t.lineCode || lines[lineNum - 1]?.trim() || '';
      const stepVars = t.variables || finalVariables;
      const stepStruct: StructureType =
        t.structureType && t.structureType !== 'none'
          ? (t.structureType as StructureType)
          : detectedStructure;

      const eventType: EventType = (t.eventType as EventType) || 'VARIABLE_UPDATE';
      const studentAction = t.whatAmIDoing || getStudentFriendlyAction(eventType, lineCode);

      let activeData: any = t.activeData;
      if (activeData === undefined || activeData === null) {
        if (stepStruct === 'graph') activeData = graphData;
        else if (stepStruct === 'stack') activeData = stepVars.stack || finalVariables.stack || [];
        else if (stepStruct === 'queue') activeData = stepVars.queue || finalVariables.queue || [];
        else if (stepStruct === 'pattern') activeData = t.stdout !== undefined ? t.stdout : (idx === trace.length - 1 ? stdout : '');
        else if (stepStruct === 'array' || stepStruct === 'binarysearch' || stepStruct === 'mergesort') {
          activeData = apiResult.arrayData;
        } else if (stepStruct === 'recursion') {
          activeData = t.callStack && t.callStack.length > 0 ? t.callStack : ['<module>'];
        }
      }

      // Build heap lookup from memory snapshot objects if present
      const stepHeap: { [id: string]: any } = {};
      if (t.memory && Array.isArray(t.memory.objects)) {
        t.memory.objects.forEach((obj: any) => {
          stepHeap[obj.address] = `${obj.label}: ${typeof obj.value === 'object' ? JSON.stringify(obj.value) : obj.value}`;
        });
      }

      steps.push({
        stepIndex: idx,
        line: lineNum,
        description: `Line ${lineNum}: ${lineCode}`,
        studentFriendlyAction: studentAction,
        event: {
          type: eventType,
          line: lineNum,
          description: lineCode,
          studentFriendlyText: studentAction,
          variable: t.variable,
          value: t.value,
          indices: t.activeIndices,
          pointers: t.pointers,
          whatDoIHave: t.whatDoIHave,
          lookingAt: t.lookingAt,
          whatAmIDoing: t.whatAmIDoing,
          whatChanged: t.whatChanged
        },
        variables: stepVars,
        heap: stepHeap,
        memory: t.memory,
        stdout: t.stdout !== undefined ? t.stdout : (idx === trace.length - 1 ? stdout : ''),
        stdoutDelta: t.stdoutDelta,
        activeData: activeData ?? (hasMeaningfulVisualization ? finalVariables : null),
        structureType: stepStruct,
        activeIndices: t.activeIndices || [],
        pointers: t.pointers || {},
        activeNode: t.activeNode,
        activeEdge: t.activeEdge || null,
        activeQueue: t.activeQueue || [],
        activeStack: t.activeStack || [],
        shortestPath: t.shortestPath || [],
        nodeDistances: t.nodeDistances || {},
        traversalOrder: t.traversalOrder || [],
        graphAlgorithm: t.graphAlgorithm,
        graphOperation: t.graphOperation,
        visitedNodes: t.visitedNodes || [],
        callStack: t.callStack || [],
        whatDoIHave: t.whatDoIHave,
        lookingAt: t.lookingAt,
        whatAmIDoing: t.whatAmIDoing,
        whatChanged: t.whatChanged
      });
    });
  } else {
    // If trace is empty (e.g., SyntaxError before execution), create 1 diagnostic step
    steps.push({
      stepIndex: 0,
      line: apiResult.error?.line || 1,
      description: apiResult.error ? `${apiResult.error.type}: ${apiResult.error.what}` : 'Program execution completed',
      studentFriendlyAction: apiResult.error ? `Error at line ${apiResult.error.line}` : 'Execution completed',
      event: {
        type: apiResult.error ? 'ERROR_OCCURRED' : 'VARIABLE_UPDATE',
        line: apiResult.error?.line || 1,
        description: apiResult.error ? apiResult.error.what : 'Executed program',
        studentFriendlyText: apiResult.error ? apiResult.error.what : 'Completed program execution'
      },
      variables: finalVariables,
      heap: {},
      memory: finalMemory,
      stdout: stdout,
      activeData: graphData || apiResult.arrayData || (hasMeaningfulVisualization ? finalVariables : null),
      structureType: detectedStructure,
      whatDoIHave: apiResult.error ? 'Execution halted due to error' : 'Program execution finished',
      lookingAt: apiResult.error ? `Line ${apiResult.error.line}` : 'Output',
      whatAmIDoing: apiResult.error ? apiResult.error.type : 'Completed',
      whatChanged: apiResult.error ? apiResult.error.what : 'Output displayed'
    });
  }

  return {
    sessionId,
    codeHash,
    sourceCode: code,
    language,
    timestamp: Date.now(),
    steps,
    metrics,
    error: apiResult.error || undefined,
    stdout,
    stderr,
    exitCode,
    executionTimeMs,
    hasMeaningfulVisualization,
    detectedStructure,
    graphData,
    patternLines,
    finalVariables,
    finalMemory
  };
}

export function executeCode(
  code: string,
  language: 'python' | 'java' = 'python',
  providedSessionId?: string,
  stdinInput: string = ''
): ExecutionSession {
  const sessionId = providedSessionId || generateSessionId();
  const codeHash = computeCodeHash(code, language);
  return executeClientSimulation(code, language, sessionId, codeHash, stdinInput);
}

function executeClientSimulation(
  code: string,
  language: string,
  sessionId: string,
  codeHash: string,
  stdinInput: string = ''
): ExecutionSession {
  const printMatches = code.match(/print\s*\(([\s\S]*?)\)/g);
  let simStdout = '';
  if (printMatches) {
    simStdout = printMatches.map(p => {
      const inner = p.replace(/^print\s*\(/, '').replace(/\)$/, '').trim();
      return inner.replace(/^['"]|['"]$/g, '');
    }).join('\n') + '\n';
  }

  // Dedicated simulation for Graph data structure and algorithms (BFS, DFS, Dijkstra, Creation)
  if (isGraphCode(code)) {
    const graphExec = generateGraphExecution(code);
    if (graphExec.steps.length > 0) {
      graphExec.steps[graphExec.steps.length - 1].stdout = simStdout;
    }
    return {
      sessionId,
      codeHash,
      sourceCode: code,
      language,
      timestamp: Date.now(),
      steps: graphExec.steps,
      metrics: graphExec.metrics,
      stdout: simStdout,
      exitCode: 0,
      executionTimeMs: 4,
      hasMeaningfulVisualization: true,
      detectedStructure: 'graph',
      graphData: graphExec.graphData,
      patternLines: [],
      finalVariables: { graph: graphExec.graphData }
    };
  }

  // Dedicated simulation for Binary Search Tree / Binary Tree
  if (isTreeCode(code)) {
    const treeExec = generateTreeExecution(code);
    if (treeExec.steps.length > 0) {
      treeExec.steps[treeExec.steps.length - 1].stdout = simStdout;
    }
    return {
      sessionId,
      codeHash,
      sourceCode: code,
      language,
      timestamp: Date.now(),
      steps: treeExec.steps,
      metrics: treeExec.metrics,
      stdout: simStdout,
      exitCode: 0,
      executionTimeMs: 4,
      hasMeaningfulVisualization: true,
      detectedStructure: 'tree',
      patternLines: [],
      finalVariables: { tree: treeExec.snapshot }
    };
  }

  // Dedicated simulation for Singly & Doubly Linked List
  if (isLinkedListCode(code)) {
    const llExec = generateLinkedListExecution(code);
    if (llExec.steps.length > 0) {
      llExec.steps[llExec.steps.length - 1].stdout = simStdout;
    }
    return {
      sessionId,
      codeHash,
      sourceCode: code,
      language,
      timestamp: Date.now(),
      steps: llExec.steps,
      metrics: llExec.metrics,
      stdout: simStdout,
      exitCode: 0,
      executionTimeMs: 4,
      hasMeaningfulVisualization: true,
      detectedStructure: 'linkedlist',
      patternLines: [],
      finalVariables: { linkedList: llExec.snapshot }
    };
  }

  // Dedicated simulation for Stack
  if (isStackCode(code)) {
    const stackExec = generateStackExecution(code);
    if (stackExec.steps.length > 0) {
      stackExec.steps[stackExec.steps.length - 1].stdout = simStdout;
    }
    return {
      sessionId,
      codeHash,
      sourceCode: code,
      language,
      timestamp: Date.now(),
      steps: stackExec.steps,
      metrics: stackExec.metrics,
      stdout: simStdout,
      exitCode: 0,
      executionTimeMs: 4,
      hasMeaningfulVisualization: true,
      detectedStructure: 'stack',
      patternLines: [],
      finalVariables: { stack: stackExec.stackData }
    };
  }

  // Dedicated simulation for Queue
  if (isQueueCode(code)) {
    const queueExec = generateQueueExecution(code);
    if (queueExec.steps.length > 0) {
      queueExec.steps[queueExec.steps.length - 1].stdout = simStdout;
    }
    return {
      sessionId,
      codeHash,
      sourceCode: code,
      language,
      timestamp: Date.now(),
      steps: queueExec.steps,
      metrics: queueExec.metrics,
      stdout: simStdout,
      exitCode: 0,
      executionTimeMs: 4,
      hasMeaningfulVisualization: true,
      detectedStructure: 'queue',
      patternLines: [],
      finalVariables: { queue: queueExec.queueData }
    };
  }

  // Dedicated simulation for Array (Blocks, Comparisons, Swaps)
  if (isArrayCode(code)) {
    const arrExec = generateArrayExecution(code);
    if (arrExec.steps.length > 0) {
      arrExec.steps[arrExec.steps.length - 1].stdout = simStdout;
    }
    return {
      sessionId,
      codeHash,
      sourceCode: code,
      language,
      timestamp: Date.now(),
      steps: arrExec.steps,
      metrics: arrExec.metrics,
      stdout: simStdout,
      exitCode: 0,
      executionTimeMs: 4,
      hasMeaningfulVisualization: true,
      detectedStructure: 'array',
      patternLines: [],
      finalVariables: { arr: arrExec.arrayData }
    };
  }

  const lines = code.split('\n');
  const variables: { [key: string]: any } = {};
  const stdoutLines: string[] = [];
  let error: ProgramError | undefined = undefined;
  const steps: ExecutionStep[] = [];
  let detectedStructure: any = 'none';
  let graphData: any = null;
  const patternLines: string[] = [];

  const stdinTokens = stdinInput ? stdinInput.split('\n') : [];
  let stdinIdx = 0;

  // Track function definitions: { [name: string]: { params: string[], bodyLines: { line: string, lineNum: number }[] } }
  const functions: { [key: string]: { params: string[], body: { text: string, lineNum: number }[] } } = {};

  const cleanEvalExpr = (exprStr: string, localScope: { [key: string]: any }): any => {
    let expr = exprStr.trim();
    if (!expr) return '';

    // Handle input()
    if (/^input\s*\(/.test(expr)) {
      if (stdinIdx < stdinTokens.length) {
        return stdinTokens[stdinIdx++];
      }
      return '';
    }

    // String literal
    if ((expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
      return expr.slice(1, -1);
    }

    // Number literal
    if (!isNaN(Number(expr)) && expr !== '') {
      return Number(expr);
    }

    // Boolean / None
    if (expr === 'True') return true;
    if (expr === 'False') return false;
    if (expr === 'None') return null;

    // String multiplication pattern: "* " * i or i * "* "
    const mulMatch = expr.match(/^(['"][^'"]*['"])\s*\*\s*(.+)$/) || expr.match(/^(.+)\s*\*\s*(['"][^'"]*['"])$/);
    if (mulMatch) {
      const strPart = mulMatch[1].startsWith('"') || mulMatch[1].startsWith("'") ? mulMatch[1].slice(1, -1) : mulMatch[2].slice(1, -1);
      const countExpr = mulMatch[1].startsWith('"') || mulMatch[1].startsWith("'") ? mulMatch[2] : mulMatch[1];
      const countVal = cleanEvalExpr(countExpr, localScope);
      if (typeof countVal === 'number' && countVal >= 0) {
        return strPart.repeat(Math.min(200, Math.floor(countVal)));
      }
    }

    // Python string slicing: text[::-1]
    const sliceMatch = expr.match(/^([a-zA-Z_]\w*)\[\s*:\s*:\s*-1\s*\]$/);
    if (sliceMatch && localScope[sliceMatch[1]] !== undefined) {
      const val = String(localScope[sliceMatch[1]]);
      return val.split('').reverse().join('');
    }

    // List slicing / indexing: arr[index]
    const indexMatch = expr.match(/^([a-zA-Z_]\w*)\[([^\]]+)\]$/);
    if (indexMatch) {
      const targetVar = localScope[indexMatch[1]];
      const idxVal = cleanEvalExpr(indexMatch[2], localScope);
      if (targetVar !== undefined && targetVar[idxVal] !== undefined) {
        return targetVar[idxVal];
      }
    }

    // Function call: func(arg1, arg2)
    const callMatch = expr.match(/^([a-zA-Z_]\w*)\s*\((.*)\)$/);
    if (callMatch) {
      const fnName = callMatch[1];
      const rawArgs = callMatch[2].trim() ? callMatch[2].split(',').map(a => cleanEvalExpr(a, localScope)) : [];

      if (fnName === 'len' && rawArgs.length === 1) {
        return rawArgs[0]?.length ?? 0;
      }
      if (fnName === 'list' && rawArgs.length === 1) {
        return typeof rawArgs[0] === 'object' ? Object.keys(rawArgs[0]) : Array.from(rawArgs[0] || []);
      }
      if (fnName === 'range') {
        const start = rawArgs.length === 1 ? 0 : Number(rawArgs[0]);
        const stop = rawArgs.length === 1 ? Number(rawArgs[0]) : Number(rawArgs[1]);
        const step = rawArgs.length >= 3 ? Number(rawArgs[2]) : 1;
        const res = [];
        for (let r = start; step > 0 ? r < stop : r > stop; r += step) {
          res.push(r);
        }
        return res;
      }

      if (functions[fnName]) {
        const fnDef = functions[fnName];
        const fnScope = { ...localScope };
        fnDef.params.forEach((param, pIdx) => {
          fnScope[param] = rawArgs[pIdx];
        });
        // Execute function body
        let retVal: any = undefined;
        for (const bLine of fnDef.body) {
          const trimmed = bLine.text.trim();
          if (trimmed.startsWith('return ')) {
            retVal = cleanEvalExpr(trimmed.slice(7), fnScope);
            break;
          }
        }
        return retVal;
      }
    }

    // Javascript evaluation fallback with safe scope keys
    try {
      const scopeKeys = Object.keys(localScope);
      const scopeVals = Object.values(localScope);
      const jsExpr = expr
        .replace(/\bTrue\b/g, 'true')
        .replace(/\bFalse\b/g, 'false')
        .replace(/\bNone\b/g, 'null')
        .replace(/\band\b/g, '&&')
        .replace(/\bor\b/g, '||')
        .replace(/\bnot\b/g, '!')
        .replace(/\/\//g, '/');
      return new Function(...scopeKeys, `"use strict"; return (${jsExpr})`)(...scopeVals);
    } catch {
      return localScope[expr] !== undefined ? localScope[expr] : expr;
    }
  };

  let i = 0;
  let opCount = 0;

  while (i < lines.length && opCount < 500) {
    opCount++;
    const rawLine = lines[i];
    const line = rawLine.trim();
    const lineNum = i + 1;

    if (!line || line.startsWith('#')) {
      i++;
      continue;
    }

    try {
      // 1. Function definition: def name(a, b):
      const defMatch = line.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:/);
      if (defMatch) {
        const fnName = defMatch[1];
        const params = defMatch[2].split(',').map(p => p.trim()).filter(Boolean);
        const bodyLines: { text: string, lineNum: number }[] = [];
        i++;
        while (i < lines.length && (lines[i].startsWith('    ') || lines[i].startsWith('\t') || lines[i].trim() === '')) {
          if (lines[i].trim() !== '') {
            bodyLines.push({ text: lines[i].trim(), lineNum: i + 1 });
          }
          i++;
        }
        functions[fnName] = { params, body: bodyLines };
        continue;
      }

      // 2. For loop: for var in range(...) or for var in list:
      const forMatch = line.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+)\s*:/);
      if (forMatch) {
        const loopVar = forMatch[1];
        const iterExpr = forMatch[2];
        const iterable = cleanEvalExpr(iterExpr, variables);

        // Collect indented loop body
        const bodyLines: { text: string, lineNum: number }[] = [];
        let j = i + 1;
        while (j < lines.length && (lines[j].startsWith('    ') || lines[j].startsWith('\t') || lines[j].trim() === '')) {
          if (lines[j].trim() !== '') {
            bodyLines.push({ text: lines[j].trim(), lineNum: j + 1 });
          }
          j++;
        }

        if (Array.isArray(iterable)) {
          for (const item of iterable) {
            variables[loopVar] = item;
            steps.push({
              stepIndex: steps.length,
              line: lineNum,
              description: `Loop: ${loopVar} = ${item}`,
              studentFriendlyAction: `Iteration with ${loopVar} = ${item}`,
              event: {
                type: 'LOOP_ITERATION',
                line: lineNum,
                description: `for ${loopVar} in ${iterExpr}`,
                variable: loopVar,
                value: item,
                studentFriendlyText: `Advance loop: ${loopVar} = ${item}`
              },
              variables: { ...variables },
              heap: {},
              stdout: stdoutLines.join('\n'),
              activeData: null,
              structureType: detectedStructure
            });

            // Execute loop body statements
            for (const bLine of bodyLines) {
              const bText = bLine.text;
              if (bText.startsWith('print(')) {
                const pArgs = bText.slice(6, -1);
                const outVal = cleanEvalExpr(pArgs, variables);
                stdoutLines.push(String(outVal));
              } else {
                const bAssign = bText.match(/^([a-zA-Z_]\w*)\s*([+\-*]?=)\s*(.+)$/);
                if (bAssign) {
                  const bVar = bAssign[1];
                  const bOp = bAssign[2];
                  const bVal = cleanEvalExpr(bAssign[3], variables);
                  if (bOp === '=') variables[bVar] = bVal;
                  else if (bOp === '+=') variables[bVar] = (variables[bVar] ?? 0) + bVal;
                  else if (bOp === '-=') variables[bVar] = (variables[bVar] ?? 0) - bVal;
                  else if (bOp === '*=') variables[bVar] = (variables[bVar] ?? 1) * bVal;
                }
              }
            }
          }
        }
        i = j;
        continue;
      }

      // 3. Print statement: print(...)
      const printMatch = line.match(/^print\s*\((.*)\)$/);
      if (printMatch) {
        const rawArgs = printMatch[1].trim();
        let printedVal = '';

        if (!rawArgs) {
          printedVal = '';
        } else if (rawArgs.includes(',')) {
          const parts = rawArgs.split(',').map(p => cleanEvalExpr(p, variables));
          printedVal = parts.map(p => typeof p === 'object' && p !== null ? JSON.stringify(p) : String(p)).join(' ');
        } else {
          const evaluated = cleanEvalExpr(rawArgs, variables);
          printedVal = typeof evaluated === 'object' && evaluated !== null ? JSON.stringify(evaluated) : String(evaluated);
        }

        stdoutLines.push(printedVal);
        steps.push({
          stepIndex: steps.length,
          line: lineNum,
          description: `Print: ${printedVal}`,
          studentFriendlyAction: `Output: ${printedVal}`,
          event: {
            type: 'PRINT',
            line: lineNum,
            description: `Print output`,
            value: printedVal,
            studentFriendlyText: `Output "${printedVal}"`
          },
          variables: { ...variables },
          heap: {},
          stdout: stdoutLines.join('\n') + '\n',
          activeData: null,
          structureType: detectedStructure
        });
        i++;
        continue;
      }

      // 4. Method calls: stack.append(...), stack.pop(), queue.append(...), queue.pop(0)
      const methodMatch = line.match(/^([a-zA-Z_]\w*)\.(append|pop)\s*\((.*)\)$/);
      if (methodMatch) {
        const varName = methodMatch[1];
        const methodName = methodMatch[2];
        const argStr = methodMatch[3].trim();
        const targetList = variables[varName];

        if (Array.isArray(targetList)) {
          if (methodName === 'append') {
            const addedVal = cleanEvalExpr(argStr, variables);
            targetList.push(addedVal);
            steps.push({
              stepIndex: steps.length,
              line: lineNum,
              description: `Append ${addedVal} to ${varName}`,
              studentFriendlyAction: `Push ${addedVal} into ${varName}`,
              event: {
                type: varName.toLowerCase() === 'stack' ? 'STACK_PUSH' : 'ARRAY_UPDATE',
                line: lineNum,
                description: `${varName}.append(${addedVal})`,
                variable: varName,
                value: addedVal,
                studentFriendlyText: `Added ${addedVal} to ${varName}`
              },
              variables: { ...variables },
              heap: {},
              stdout: stdoutLines.join('\n'),
              activeData: targetList,
              structureType: detectedStructure
            });
          } else if (methodName === 'pop') {
            const poppedVal = argStr === '0' ? targetList.shift() : targetList.pop();
            steps.push({
              stepIndex: steps.length,
              line: lineNum,
              description: `Popped ${poppedVal} from ${varName}`,
              studentFriendlyAction: `Remove ${poppedVal} from ${varName}`,
              event: {
                type: varName.toLowerCase() === 'stack' ? 'STACK_POP' : (varName.toLowerCase() === 'queue' ? 'QUEUE_DEQUEUE' : 'ARRAY_UPDATE'),
                line: lineNum,
                description: `${varName}.pop()`,
                variable: varName,
                value: poppedVal,
                studentFriendlyText: `Popped ${poppedVal} from ${varName}`
              },
              variables: { ...variables },
              heap: {},
              stdout: stdoutLines.join('\n'),
              activeData: targetList,
              structureType: detectedStructure
            });
          }
        }
        i++;
        continue;
      }

      // 5. Variable assignment: a = ...
      const assignMatch = line.match(/^([a-zA-Z_]\w*)\s*([+\-*]?=)\s*(.+)$/);
      if (assignMatch) {
        const varName = assignMatch[1];
        const op = assignMatch[2];
        const rhs = assignMatch[3].trim();
        let val: any;

        if (rhs.startsWith('{') && rhs.endsWith('}')) {
          try {
            val = JSON.parse(rhs.replace(/'/g, '"'));
          } catch {
            val = {};
          }
          if (varName.toLowerCase() === 'graph') {
            detectedStructure = 'graph';
            graphData = val;
          }
        } else if (rhs.startsWith('[') && rhs.endsWith(']')) {
          try {
            val = JSON.parse(rhs.replace(/'/g, '"'));
          } catch {
            val = [];
          }
          if (varName.toLowerCase() === 'stack') detectedStructure = 'stack';
          else if (varName.toLowerCase() === 'queue') detectedStructure = 'queue';
          else if (detectedStructure === 'none') detectedStructure = 'array';
        } else {
          val = cleanEvalExpr(rhs, variables);
        }

        if (op === '=') variables[varName] = val;
        else if (op === '+=') variables[varName] = (variables[varName] ?? 0) + val;
        else if (op === '-=') variables[varName] = (variables[varName] ?? 0) - val;
        else if (op === '*=') variables[varName] = (variables[varName] ?? 1) * val;

        steps.push({
          stepIndex: steps.length,
          line: lineNum,
          description: `Assigned ${varName} = ${JSON.stringify(variables[varName])}`,
          studentFriendlyAction: `Update ${varName} = ${JSON.stringify(variables[varName])}`,
          event: {
            type: 'VARIABLE_UPDATE',
            line: lineNum,
            description: `Set ${varName}`,
            variable: varName,
            value: variables[varName],
            studentFriendlyText: `Set ${varName} = ${JSON.stringify(variables[varName])}`
          },
          variables: { ...variables },
          heap: {},
          stdout: stdoutLines.join('\n'),
          activeData: val,
          structureType: detectedStructure
        });
        i++;
        continue;
      }

      i++;
    } catch (e: any) {
      error = {
        line: lineNum,
        type: 'RuntimeError',
        what: e.message || 'Execution error',
        why: `Error executing line ${lineNum}: '${line}'`,
        howToFix: 'Check syntax and variable names in your code.'
      };
      break;
    }
  }

  const finalStdout = stdoutLines.join('\n') + (stdoutLines.length > 0 ? '\n' : '');
  const hasMeaningfulVisualization =
    detectedStructure === 'graph' ||
    detectedStructure === 'stack' ||
    detectedStructure === 'queue' ||
    (detectedStructure === 'array' && Array.isArray(variables['arr'] || variables['numbers']) && (variables['arr'] || variables['numbers']).length > 1);

  return {
    sessionId,
    codeHash,
    sourceCode: code,
    language,
    timestamp: Date.now(),
    steps: steps.length > 0 ? steps : [{
      stepIndex: 0,
      line: 1,
      description: 'Program execution',
      event: { type: 'VARIABLE_UPDATE', line: 1, description: 'Executed program' },
      variables,
      heap: {},
      stdout: finalStdout,
      activeData: null,
      structureType: detectedStructure
    }],
    metrics: (() => {
      const clientCatalogId = classifyProgram(code, detectedStructure);
      const clientEntry = clientCatalogId ? getAlgorithmInfo(clientCatalogId) : undefined;
      const clientComparisons = steps.filter(s => s.event.type === 'COMPARE' || s.event.type === 'CONDITION_CHECK').length;
      const clientSwaps = steps.filter(s => s.event.type === 'SWAP').length;
      return {
        comparisons: clientComparisons,
        arrayAccesses: steps.filter(s => s.event.type === 'ARRAY_ACCESS' || s.event.type === 'ARRAY_UPDATE').length,
        assignments: Object.keys(variables).length,
        swaps: clientSwaps,
        writes: clientSwaps * 2 + steps.filter(s => s.event.type === 'ARRAY_UPDATE').length,
        functionCalls: Object.keys(functions).length,
        recursionDepth: 0,
        totalOperations: Math.max(1, steps.length),
        theoreticalTime: clientEntry?.time ?? { best: 'O(1)', average: 'O(N)', worst: 'O(N)' },
        theoreticalSpace: clientEntry?.space.auxiliary ?? 'O(N)',
        algorithmId: clientEntry?.id,
        algorithmName: clientEntry?.name,
        identifiedCategory: clientEntry?.category,
        variant: clientEntry?.variant,
        spaceBounds: clientEntry?.space,
        assumptions: clientEntry?.assumptions,
        bestCaseInput: clientEntry?.bestCaseInput,
        worstCaseInput: clientEntry?.worstCaseInput,
        stable: clientEntry?.stable,
        inPlace: clientEntry?.inPlace,
        comparisonBased: clientEntry?.comparisonBased
      };
    })(),
    error,
    stdout: error ? `${finalStdout}\n${error.type}: ${error.what}` : finalStdout,
    exitCode: error ? 1 : 0,
    executionTimeMs: 5,
    hasMeaningfulVisualization,
    detectedStructure,
    graphData,
    patternLines,
    finalVariables: variables
  };
}
