import { ExecutionStep, ExecutionEvent, ComplexityMetrics } from '../types/events';

export function isStackCode(code: string): boolean {
  const lower = code.toLowerCase();
  return (
    /\bstack\s*=\s*\[/i.test(code) ||
    /\bstack\.(?:append|pop)\b/i.test(code) ||
    /\bdef\s+(?:push|pop)\b/i.test(code) ||
    (lower.includes('stack') && (lower.includes('push') || lower.includes('pop') || lower.includes('lifo')))
  );
}

export function isQueueCode(code: string): boolean {
  const lower = code.toLowerCase();
  return (
    /\bqueue\s*=\s*\[/i.test(code) ||
    /\bqueue\.(?:append|pop)\b/i.test(code) ||
    /\bdef\s+(?:enqueue|dequeue)\b/i.test(code) ||
    (lower.includes('queue') && (lower.includes('enqueue') || lower.includes('dequeue') || lower.includes('fifo') || lower.includes('pop(0)')))
  );
}

export function generateStackExecution(code: string): {
  steps: ExecutionStep[];
  stackData: any[];
  metrics: ComplexityMetrics;
} {
  const steps: ExecutionStep[] = [];
  const lines = code.split(/[\r\n;]+/);
  const currentStack: any[] = [];

  // Parse lines sequentially
  lines.forEach((lineStr, idx) => {
    const line = lineStr.trim();
    const lineNum = idx + 1;
    if (!line || line.startsWith('#')) return;

    // stack = [10, 20]
    const initMatch = line.match(/^stack\s*=\s*(\[[^\]]*\])/i);
    if (initMatch) {
      try {
        const parsed = JSON.parse(initMatch[1].replace(/'/g, '"'));
        parsed.forEach((item: any) => currentStack.push(item));
      } catch {
        const inner = initMatch[1].slice(1, -1).trim();
        if (inner) {
          inner.split(',').forEach(s => {
            const raw = s.trim().replace(/^['"]|['"]$/g, '');
            currentStack.push(!isNaN(Number(raw)) ? Number(raw) : raw);
          });
        }
      }

      steps.push({
        stepIndex: steps.length,
        line: lineNum,
        description: `Initialize stack with ${currentStack.length} elements`,
        studentFriendlyAction: `Initialize Stack = [${currentStack.join(', ')}]`,
        event: {
          type: 'STACK_PUSH',
          line: lineNum,
          description: `stack = [${currentStack.join(', ')}]`,
          variable: 'stack',
          value: [...currentStack],
          studentFriendlyText: `Created 3D stack chamber with ${currentStack.length} items`
        },
        variables: { stack: [...currentStack], top: currentStack[currentStack.length - 1] },
        heap: {},
        activeData: [...currentStack],
        structureType: 'stack',
        pointers: { top: currentStack.length - 1 },
        whatDoIHave: `Stack: [${currentStack.join(', ')}] (LIFO)`,
        lookingAt: `Top of stack: ${currentStack[currentStack.length - 1] || 'Empty'}`,
        whatAmIDoing: `Setting up initial stack chamber`,
        whatChanged: `Stack initialized with ${currentStack.length} blocks`
      });
      return;
    }

    // stack.append(val) or push(val)
    const pushMatch = line.match(/(?:stack\.append|push)\s*\(\s*(.+?)\s*\)/i);
    if (pushMatch) {
      const valStr = pushMatch[1].trim();
      const val = !isNaN(Number(valStr)) ? Number(valStr) : valStr.replace(/^['"]|['"]$/g, '');
      currentStack.push(val);
      const topIdx = currentStack.length - 1;

      steps.push({
        stepIndex: steps.length,
        line: lineNum,
        description: `Push ${val} onto stack (TOP = ${val})`,
        studentFriendlyAction: `Current action: Push ${val} onto top of Stack`,
        event: {
          type: 'STACK_PUSH',
          line: lineNum,
          description: `stack.append(${val})`,
          variable: 'stack',
          value: val,
          indices: [topIdx],
          studentFriendlyText: `Added 3D block ${val} onto top of stack`
        },
        variables: { stack: [...currentStack], top: val },
        heap: {},
        activeData: [...currentStack],
        structureType: 'stack',
        pointers: { top: topIdx },
        whatDoIHave: `Stack count: ${currentStack.length}`,
        lookingAt: `Top block: ${val}`,
        whatAmIDoing: `Pushing block ${val} into glass chamber`,
        whatChanged: `Stack height is now ${currentStack.length}; Top = ${val}`
      });
      return;
    }

    // stack.pop() or pop()
    const popMatch = line.match(/(?:stack\.pop|pop)\s*\(\s*\)/i);
    if (popMatch && currentStack.length > 0) {
      const popped = currentStack.pop();
      const newTop = currentStack[currentStack.length - 1];

      steps.push({
        stepIndex: steps.length,
        line: lineNum,
        description: `Pop top element ${popped} from stack`,
        studentFriendlyAction: `Current action: Pop element ${popped} from top of Stack`,
        event: {
          type: 'STACK_POP',
          line: lineNum,
          description: `popped = stack.pop()`,
          variable: 'stack',
          value: popped,
          studentFriendlyText: `Removed top block ${popped}`
        },
        variables: { stack: [...currentStack], popped, top: newTop },
        heap: {},
        activeData: [...currentStack],
        structureType: 'stack',
        pointers: { top: currentStack.length - 1 },
        whatDoIHave: `Stack remaining: [${currentStack.join(', ')}]`,
        lookingAt: `Popped block: ${popped}`,
        whatAmIDoing: `Extracting top element according to LIFO order`,
        whatChanged: `Removed ${popped}; New Top is ${newTop || 'None'}`
      });
      return;
    }
  });

  if (steps.length === 0) {
    currentStack.push(10, 20, 30);
    steps.push({
      stepIndex: 0,
      line: 1,
      description: 'Default Stack Initialized',
      studentFriendlyAction: 'Initialize Stack with [10, 20, 30]',
      event: { type: 'STACK_PUSH', line: 1, description: 'stack = [10, 20, 30]', value: [...currentStack] },
      variables: { stack: [...currentStack], top: 30 },
      heap: {},
      activeData: [...currentStack],
      structureType: 'stack',
      pointers: { top: 2 },
      whatDoIHave: `Stack: [10, 20, 30]`,
      lookingAt: `Top = 30`,
      whatAmIDoing: `Ready for push/pop operations`,
      whatChanged: `Stack initialized`
    });
  }

  const metrics: ComplexityMetrics = {
    comparisons: 0,
    arrayAccesses: steps.length,
    assignments: currentStack.length,
    swaps: 0,
    functionCalls: steps.length,
    recursionDepth: 0,
    totalOperations: steps.length,
    theoreticalTime: { best: 'O(1)', average: 'O(1)', worst: 'O(1)' },
    theoreticalSpace: 'O(N)'
  };

  return { steps, stackData: currentStack, metrics };
}

export function generateQueueExecution(code: string): {
  steps: ExecutionStep[];
  queueData: any[];
  metrics: ComplexityMetrics;
} {
  const steps: ExecutionStep[] = [];
  const lines = code.split(/[\r\n;]+/);
  const currentQueue: any[] = [];

  lines.forEach((lineStr, idx) => {
    const line = lineStr.trim();
    const lineNum = idx + 1;
    if (!line || line.startsWith('#')) return;

    // queue = ["Song 1", "Song 2"]
    const initMatch = line.match(/^queue\s*=\s*(\[[^\]]*\])/i);
    if (initMatch) {
      try {
        const parsed = JSON.parse(initMatch[1].replace(/'/g, '"'));
        parsed.forEach((item: any) => currentQueue.push(item));
      } catch {
        const inner = initMatch[1].slice(1, -1).trim();
        if (inner) {
          inner.split(',').forEach(s => {
            const raw = s.trim().replace(/^['"]|['"]$/g, '');
            currentQueue.push(!isNaN(Number(raw)) ? Number(raw) : raw);
          });
        }
      }

      steps.push({
        stepIndex: steps.length,
        line: lineNum,
        description: `Initialize queue with ${currentQueue.length} items`,
        studentFriendlyAction: `Initialize Queue = [${currentQueue.join(', ')}]`,
        event: {
          type: 'QUEUE_ENQUEUE',
          line: lineNum,
          description: `queue = [${currentQueue.join(', ')}]`,
          variable: 'queue',
          value: [...currentQueue],
          studentFriendlyText: `Setup 3D queue rail with ${currentQueue.length} items`
        },
        variables: { queue: [...currentQueue], front: currentQueue[0], rear: currentQueue[currentQueue.length - 1] },
        heap: {},
        activeData: [...currentQueue],
        structureType: 'queue',
        pointers: { front: 0, rear: currentQueue.length - 1 },
        whatDoIHave: `Queue: [${currentQueue.join(', ')}] (FIFO)`,
        lookingAt: `Front: ${currentQueue[0]}, Rear: ${currentQueue[currentQueue.length - 1]}`,
        whatAmIDoing: `Setting up queue on horizontal rail`,
        whatChanged: `Queue initialized with ${currentQueue.length} elements`
      });
      return;
    }

    // queue.append(val) or enqueue(val)
    const enqueueMatch = line.match(/(?:queue\.append|enqueue)\s*\(\s*(.+?)\s*\)/i);
    if (enqueueMatch) {
      const valStr = enqueueMatch[1].trim();
      const val = !isNaN(Number(valStr)) ? Number(valStr) : valStr.replace(/^['"]|['"]$/g, '');
      currentQueue.push(val);
      const rearIdx = currentQueue.length - 1;

      steps.push({
        stepIndex: steps.length,
        line: lineNum,
        description: `Enqueue ${val} at REAR of queue`,
        studentFriendlyAction: `Current action: Enqueue ${val} at REAR of Queue`,
        event: {
          type: 'QUEUE_ENQUEUE',
          line: lineNum,
          description: `queue.append(${val})`,
          variable: 'queue',
          value: val,
          indices: [rearIdx],
          studentFriendlyText: `Enqueued ${val} at rear`
        },
        variables: { queue: [...currentQueue], front: currentQueue[0], rear: val },
        heap: {},
        activeData: [...currentQueue],
        structureType: 'queue',
        pointers: { front: 0, rear: rearIdx },
        whatDoIHave: `Queue length: ${currentQueue.length}`,
        lookingAt: `Rear: ${val}`,
        whatAmIDoing: `Adding new 3D block to the back of the queue (FIFO)`,
        whatChanged: `Added ${val} at Rear; queue size is ${currentQueue.length}`
      });
      return;
    }

    // queue.pop(0) or dequeue()
    const dequeueMatch = line.match(/(?:queue\.pop\s*\(\s*0\s*\)|dequeue\s*\(\s*\))/i);
    if (dequeueMatch && currentQueue.length > 0) {
      const dequeued = currentQueue.shift();

      steps.push({
        stepIndex: steps.length,
        line: lineNum,
        description: `Dequeue ${dequeued} from FRONT of queue`,
        studentFriendlyAction: `Current action: Dequeue ${dequeued} from FRONT of Queue`,
        event: {
          type: 'QUEUE_DEQUEUE',
          line: lineNum,
          description: `dequeued = queue.pop(0)`,
          variable: 'queue',
          value: dequeued,
          indices: [0],
          studentFriendlyText: `Removed front block ${dequeued}`
        },
        variables: { queue: [...currentQueue], dequeued, front: currentQueue[0] },
        heap: {},
        activeData: [...currentQueue],
        structureType: 'queue',
        pointers: { front: 0, rear: Math.max(0, currentQueue.length - 1) },
        whatDoIHave: `Queue remaining: [${currentQueue.join(', ')}]`,
        lookingAt: `Dequeued item: ${dequeued}`,
        whatAmIDoing: `Removing front element according to FIFO order`,
        whatChanged: `Removed ${dequeued}; New Front is ${currentQueue[0] || 'Empty'}`
      });
      return;
    }
  });

  if (steps.length === 0) {
    currentQueue.push('Song 1', 'Song 2', 'Song 3');
    steps.push({
      stepIndex: 0,
      line: 1,
      description: 'Default Queue Initialized',
      studentFriendlyAction: 'Initialize Queue with ["Song 1", "Song 2", "Song 3"]',
      event: { type: 'QUEUE_ENQUEUE', line: 1, description: 'queue init', value: [...currentQueue] },
      variables: { queue: [...currentQueue], front: 'Song 1', rear: 'Song 3' },
      heap: {},
      activeData: [...currentQueue],
      structureType: 'queue',
      pointers: { front: 0, rear: 2 },
      whatDoIHave: `Queue: [${currentQueue.join(', ')}]`,
      lookingAt: `Front = ${currentQueue[0]}`,
      whatAmIDoing: `Ready for enqueue/dequeue operations`,
      whatChanged: `Queue initialized`
    });
  }

  const metrics: ComplexityMetrics = {
    comparisons: 0,
    arrayAccesses: steps.length,
    assignments: currentQueue.length,
    swaps: 0,
    functionCalls: steps.length,
    recursionDepth: 0,
    totalOperations: steps.length,
    theoreticalTime: { best: 'O(1)', average: 'O(1)', worst: 'O(1)' },
    theoreticalSpace: 'O(N)'
  };

  return { steps, queueData: currentQueue, metrics };
}
