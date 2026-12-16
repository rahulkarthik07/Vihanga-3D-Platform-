import { ExecutionStep, ExecutionEvent, ComplexityMetrics } from '../types/events';

export function isArrayCode(code: string): boolean {
  const lower = code.toLowerCase();
  // Don't treat graph/linkedlist/stack/queue/tree as plain array
  if (
    lower.includes('class node') ||
    lower.includes('class treenode') ||
    lower.includes('prev') ||
    /\bdef\s+(?:bfs|dfs|dijkstra)\b/i.test(code) ||
    /\b(?:graph|adj|network)\s*=/i.test(code) ||
    /\bstack\s*=\s*\[/i.test(code) ||
    /\bqueue\s*=\s*\[/i.test(code)
  ) {
    return false;
  }

  return (
    /\b(?:numbers|arr|items|elements|primes|data|nums|values)\s*=\s*\[[\s\S]*?\]/i.test(code) ||
    /\b[a-zA-Z_]\w*\s*=\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]/.test(code) ||
    /\b(?:numbers|arr|items|nums)\.(?:append|insert|pop|remove)\b/i.test(code) ||
    /\bdef\s+(?:bubble_sort|selection_sort|insertion_sort|binary_search|linear_search)\b/i.test(code) ||
    /\b[a-zA-Z_]\w*\[\s*[a-zA-Z_]\w*\s*\]\s*,\s*[a-zA-Z_]\w*\[/i.test(code)
  );
}

export function generateArrayExecution(code: string): {
  steps: ExecutionStep[];
  arrayData: any[];
  metrics: ComplexityMetrics;
} {
  const steps: ExecutionStep[] = [];
  const lines = code.split('\n');
  let currentArr: any[] = [];
  let arrayVarName = 'arr';
  const variables: Record<string, any> = {};

  let comparisons = 0;
  let swaps = 0;
  let accesses = 0;
  let assignments = 0;

  // 1. Initial Scan: Find the primary array declaration
  lines.forEach((lineStr, idx) => {
    const line = lineStr.trim();
    const arrMatch = line.match(/^([a-zA-Z_]\w*)\s*=\s*(\[[^\]]*\])/);
    if (arrMatch && currentArr.length === 0) {
      arrayVarName = arrMatch[1];
      try {
        currentArr = JSON.parse(arrMatch[2].replace(/'/g, '"'));
      } catch {
        // Fallback eval
        const inner = arrMatch[2].slice(1, -1).trim();
        if (inner) {
          currentArr = inner.split(',').map(s => {
            const trimmed = s.trim().replace(/^['"]|['"]$/g, '');
            return !isNaN(Number(trimmed)) ? Number(trimmed) : trimmed;
          });
        }
      }
      variables[arrayVarName] = [...currentArr];

      steps.push({
        stepIndex: steps.length,
        line: idx + 1,
        description: `Initialize array ${arrayVarName} with ${currentArr.length} elements`,
        studentFriendlyAction: `Create array ${arrayVarName} = [${currentArr.join(', ')}]`,
        event: {
          type: 'ARRAY_CREATE',
          line: idx + 1,
          description: `${arrayVarName} = [${currentArr.join(', ')}]`,
          variable: arrayVarName,
          value: [...currentArr],
          indices: currentArr.map((_, i) => i),
          studentFriendlyText: `Allocate 3D blocks for ${currentArr.length} elements with indices 0 to ${currentArr.length - 1}`
        },
        variables: { [arrayVarName]: [...currentArr] },
        heap: {},
        activeData: [...currentArr],
        structureType: 'array',
        activeIndices: [],
        whatDoIHave: `Array [${currentArr.join(', ')}] (Length: ${currentArr.length})`,
        lookingAt: `All elements (Indices 0 to ${currentArr.length - 1})`,
        whatAmIDoing: `Allocating contiguous 3D memory blocks`,
        whatChanged: `Created ${arrayVarName} with ${currentArr.length} blocks`
      });
    }
  });

  if (currentArr.length === 0) {
    currentArr = [10, 20, 30, 40, 50];
    arrayVarName = 'numbers';
    steps.push({
      stepIndex: 0,
      line: 1,
      description: `Default array initialized`,
      studentFriendlyAction: `Create array [10, 20, 30, 40, 50]`,
      event: {
        type: 'ARRAY_CREATE',
        line: 1,
        description: `numbers = [10, 20, 30, 40, 50]`,
        variable: 'numbers',
        value: [...currentArr]
      },
      variables: { numbers: [...currentArr] },
      heap: {},
      activeData: [...currentArr],
      structureType: 'array',
      whatDoIHave: `Array [10, 20, 30, 40, 50]`,
      lookingAt: `All elements`,
      whatAmIDoing: `Initialized default array blocks`,
      whatChanged: `Created 5 blocks`
    });
  }

  // 2. Parse sequential operations (append, insert, pop, remove, index update, search, sort)
  lines.forEach((lineStr, idx) => {
    const line = lineStr.trim();
    const lineNum = idx + 1;
    if (!line || line.startsWith('#') || line.startsWith('def ') || line.startsWith('return ')) return;

    // Operation: .append(val)
    const appendMatch = line.match(/(?:[a-zA-Z_]\w*)\.append\s*\(\s*(.+?)\s*\)/);
    if (appendMatch) {
      const valStr = appendMatch[1].trim();
      const val = !isNaN(Number(valStr)) ? Number(valStr) : valStr.replace(/^['"]|['"]$/g, '');
      currentArr.push(val);
      const newIdx = currentArr.length - 1;
      assignments++;

      steps.push({
        stepIndex: steps.length,
        line: lineNum,
        description: `Append ${val} at index ${newIdx}`,
        studentFriendlyAction: `Append new element ${val} to ${arrayVarName}`,
        event: {
          type: 'INSERT',
          line: lineNum,
          description: `${arrayVarName}.append(${val})`,
          variable: arrayVarName,
          value: val,
          indices: [newIdx],
          studentFriendlyText: `Add new block ${val} at the end (Index ${newIdx})`
        },
        variables: { ...variables, [arrayVarName]: [...currentArr] },
        heap: {},
        activeData: [...currentArr],
        structureType: 'array',
        activeIndices: [newIdx],
        pointers: { appendedIndex: newIdx },
        whatDoIHave: `Array of length ${currentArr.length}`,
        lookingAt: `New element at Index ${newIdx} (Value: ${val})`,
        whatAmIDoing: `Extending array by adding a 3D block at the end`,
        whatChanged: `Added ${val} at Index ${newIdx}; length is now ${currentArr.length}`
      });
      return;
    }

    // Operation: .insert(idx, val)
    const insertMatch = line.match(/(?:[a-zA-Z_]\w*)\.insert\s*\(\s*(\d+)\s*,\s*(.+?)\s*\)/);
    if (insertMatch) {
      const insIdx = Number(insertMatch[1]);
      const valStr = insertMatch[2].trim();
      const val = !isNaN(Number(valStr)) ? Number(valStr) : valStr.replace(/^['"]|['"]$/g, '');
      currentArr.splice(insIdx, 0, val);
      assignments++;

      steps.push({
        stepIndex: steps.length,
        line: lineNum,
        description: `Insert ${val} at index ${insIdx}`,
        studentFriendlyAction: `Insert ${val} at index ${insIdx}`,
        event: {
          type: 'INSERT',
          line: lineNum,
          description: `${arrayVarName}.insert(${insIdx}, ${val})`,
          variable: arrayVarName,
          value: val,
          indices: [insIdx],
          studentFriendlyText: `Insert block ${val} at index ${insIdx}, shifting right`
        },
        variables: { ...variables, [arrayVarName]: [...currentArr] },
        heap: {},
        activeData: [...currentArr],
        structureType: 'array',
        activeIndices: [insIdx],
        pointers: { insertIndex: insIdx },
        whatDoIHave: `Array of length ${currentArr.length}`,
        lookingAt: `Index ${insIdx} (Value: ${val})`,
        whatAmIDoing: `Shifting existing elements to insert new block at index ${insIdx}`,
        whatChanged: `Inserted ${val} at index ${insIdx}`
      });
      return;
    }

    // Operation: .pop() or .pop(idx)
    const popMatch = line.match(/(?:[a-zA-Z_]\w*)\.pop\s*\(\s*(\d*)\s*\)/);
    if (popMatch) {
      const popIdx = popMatch[1] ? Number(popMatch[1]) : currentArr.length - 1;
      if (popIdx >= 0 && popIdx < currentArr.length) {
        const removedVal = currentArr.splice(popIdx, 1)[0];
        assignments++;

        steps.push({
          stepIndex: steps.length,
          line: lineNum,
          description: `Popped element ${removedVal} from index ${popIdx}`,
          studentFriendlyAction: `Remove element at index ${popIdx} (Value: ${removedVal})`,
          event: {
            type: 'DELETE',
            line: lineNum,
            description: `${arrayVarName}.pop(${popMatch[1] || ''})`,
            variable: arrayVarName,
            value: removedVal,
            indices: [popIdx],
            studentFriendlyText: `Removed block at index ${popIdx}`
          },
          variables: { ...variables, [arrayVarName]: [...currentArr] },
          heap: {},
          activeData: [...currentArr],
          structureType: 'array',
          activeIndices: [Math.min(currentArr.length - 1, popIdx)],
          whatDoIHave: `Array remaining: [${currentArr.join(', ')}]`,
          lookingAt: `Index ${popIdx}`,
          whatAmIDoing: `Removing 3D block from array`,
          whatChanged: `Removed element ${removedVal}; length is now ${currentArr.length}`
        });
      }
      return;
    }

    // Operation: arr[i] = val (Update)
    const updateMatch = line.match(/([a-zA-Z_]\w*)\[\s*(\d+)\s*\]\s*=\s*(.+)/);
    if (updateMatch && !line.includes(',')) {
      const targetIdx = Number(updateMatch[2]);
      const valStr = updateMatch[3].trim();
      const val = !isNaN(Number(valStr)) ? Number(valStr) : valStr.replace(/^['"]|['"]$/g, '');

      if (targetIdx >= 0 && targetIdx < currentArr.length) {
        const oldVal = currentArr[targetIdx];
        currentArr[targetIdx] = val;
        accesses++;
        assignments++;

        steps.push({
          stepIndex: steps.length,
          line: lineNum,
          description: `Update index ${targetIdx}: ${oldVal} → ${val}`,
          studentFriendlyAction: `Update ${arrayVarName}[${targetIdx}] = ${val}`,
          event: {
            type: 'ARRAY_UPDATE',
            line: lineNum,
            description: `${arrayVarName}[${targetIdx}] = ${val}`,
            variable: arrayVarName,
            value: val,
            indices: [targetIdx],
            studentFriendlyText: `Changed block at index ${targetIdx} from ${oldVal} to ${val}`
          },
          variables: { ...variables, [arrayVarName]: [...currentArr] },
          heap: {},
          activeData: [...currentArr],
          structureType: 'array',
          activeIndices: [targetIdx],
          pointers: { updatedIndex: targetIdx },
          whatDoIHave: `Array of length ${currentArr.length}`,
          lookingAt: `Index ${targetIdx} (Old value: ${oldVal})`,
          whatAmIDoing: `Overwriting value in 3D block ${targetIdx}`,
          whatChanged: `Index ${targetIdx} updated to ${val}`
        });
      }
      return;
    }

    // Operation: Reading arr[i]
    const readMatch = line.match(/=\s*([a-zA-Z_]\w*)\[\s*(\d+)\s*\]/);
    if (readMatch && !line.includes(',')) {
      const readIdx = Number(readMatch[2]);
      if (readIdx >= 0 && readIdx < currentArr.length) {
        accesses++;
        steps.push({
          stepIndex: steps.length,
          line: lineNum,
          description: `Read element at index ${readIdx} (Value: ${currentArr[readIdx]})`,
          studentFriendlyAction: `Access ${arrayVarName}[${readIdx}] (Value: ${currentArr[readIdx]})`,
          event: {
            type: 'ARRAY_ACCESS',
            line: lineNum,
            description: `Read ${arrayVarName}[${readIdx}]`,
            indices: [readIdx],
            value: currentArr[readIdx],
            studentFriendlyText: `Inspect block at index ${readIdx}`
          },
          variables: { ...variables, [arrayVarName]: [...currentArr] },
          heap: {},
          activeData: [...currentArr],
          structureType: 'array',
          activeIndices: [readIdx],
          whatDoIHave: `Array [${currentArr.join(', ')}]`,
          lookingAt: `Index ${readIdx} (Value: ${currentArr[readIdx]})`,
          whatAmIDoing: `Reading value at index ${readIdx}`,
          whatChanged: `Retrieved ${currentArr[readIdx]}`
        });
        return;
      }
    }

    // Direct comparison: if arr[i] > arr[j]
    const compMatch = line.match(/if\s+([a-zA-Z_]\w*)\[\s*(\d+)\s*\]\s*([><!=]=?)\s*([a-zA-Z_]\w*)\[\s*(\d+)\s*\]/);
    if (compMatch) {
      const idxA = Number(compMatch[2]);
      const op = compMatch[3];
      const idxB = Number(compMatch[5]);
      if (idxA >= 0 && idxA < currentArr.length && idxB >= 0 && idxB < currentArr.length) {
        comparisons++;
        accesses += 2;
        const valA = currentArr[idxA];
        const valB = currentArr[idxB];
        steps.push({
          stepIndex: steps.length,
          line: lineNum,
          description: `Compare indices ${idxA} and ${idxB}: ${valA} ${op} ${valB}`,
          studentFriendlyAction: `Compare ${arrayVarName}[${idxA}] (${valA}) with ${arrayVarName}[${idxB}] (${valB})`,
          event: {
            type: 'COMPARE',
            line: lineNum,
            description: `${arrayVarName}[${idxA}] ${op} ${arrayVarName}[${idxB}]`,
            indices: [idxA, idxB],
            studentFriendlyText: `Comparing elements ${valA} and ${valB}`
          },
          variables: { ...variables, [arrayVarName]: [...currentArr] },
          heap: {},
          activeData: [...currentArr],
          structureType: 'array',
          activeIndices: [idxA, idxB],
          whatDoIHave: `Array [${currentArr.join(', ')}]`,
          lookingAt: `Indices ${idxA} and ${idxB}`,
          whatAmIDoing: `Evaluating if ${valA} ${op} ${valB}`,
          whatChanged: `Comparison evaluated`
        });
      }
    }

    // Direct swap: arr[i], arr[j] = arr[j], arr[i]
    const swapMatch = line.match(/([a-zA-Z_]\w*)\[\s*(\d+)\s*\]\s*,\s*([a-zA-Z_]\w*)\[\s*(\d+)\s*\]\s*=\s*([a-zA-Z_]\w*)\[\s*(\d+)\s*\]\s*,\s*([a-zA-Z_]\w*)\[\s*(\d+)\s*\]/);
    if (swapMatch) {
      const idxA = Number(swapMatch[2]);
      const idxB = Number(swapMatch[4]);
      if (idxA >= 0 && idxA < currentArr.length && idxB >= 0 && idxB < currentArr.length) {
        swaps++;
        assignments += 2;
        const temp = currentArr[idxA];
        currentArr[idxA] = currentArr[idxB];
        currentArr[idxB] = temp;
        steps.push({
          stepIndex: steps.length,
          line: lineNum,
          description: `Swap indices ${idxA} and ${idxB} (${currentArr[idxB]} ↔ ${currentArr[idxA]})`,
          studentFriendlyAction: `Swap elements at index ${idxA} and ${idxB}`,
          event: {
            type: 'SWAP',
            line: lineNum,
            description: `Swap ${arrayVarName}[${idxA}], ${arrayVarName}[${idxB}]`,
            indices: [idxA, idxB],
            studentFriendlyText: `Swapped positions of ${currentArr[idxB]} and ${currentArr[idxA]}`
          },
          variables: { ...variables, [arrayVarName]: [...currentArr] },
          heap: {},
          activeData: [...currentArr],
          structureType: 'array',
          activeIndices: [idxA, idxB],
          whatDoIHave: `Array [${currentArr.join(', ')}]`,
          lookingAt: `Indices ${idxA} and ${idxB}`,
          whatAmIDoing: `Swapping positions in 3D scene`,
          whatChanged: `Swapped index ${idxA} and index ${idxB}`
        });
      }
    }
  });

  // 3. Algorithm Detection: If code includes sort or search logic, simulate step-by-step
  const lowerCode = code.toLowerCase();

  // Merge Sort / Quick Sort / Selection Sort / Insertion Sort / Heap Sort / Bubble Sort Simulation
  if (
    lowerCode.includes('merge_sort') ||
    lowerCode.includes('quick_sort') ||
    lowerCode.includes('selection_sort') ||
    lowerCode.includes('insertion_sort') ||
    lowerCode.includes('heap_sort') ||
    lowerCode.includes('bubble_sort') ||
    (lowerCode.includes('for ') && (lowerCode.includes('range(') || lowerCode.includes('len(')) && (lowerCode.includes('>') || lowerCode.includes('swap')))
  ) {
    const arrCopy = [...currentArr];
    const n = arrCopy.length;
    const isMerge = lowerCode.includes('merge_sort');
    const structType = isMerge ? 'mergesort' : 'array';

    steps.push({
      stepIndex: steps.length,
      line: 1,
      description: `Start Sorting Algorithm on [${arrCopy.join(', ')}]`,
      studentFriendlyAction: `Begin sorting array [${arrCopy.join(', ')}]`,
      event: {
        type: 'LOOP_START',
        line: 1,
        description: 'Initialize Sorting Algorithm',
        studentFriendlyText: 'Compare and reorder elements into ascending order'
      },
      variables: { [arrayVarName]: [...arrCopy] },
      heap: {},
      activeData: [...arrCopy],
      structureType: structType,
      whatDoIHave: `Unsorted array [${arrCopy.join(', ')}]`,
      lookingAt: `Initial elements`,
      whatAmIDoing: `Starting sorting passes`,
      whatChanged: `Beginning sort execution`
    });

    for (let pass = 0; pass < n - 1; pass++) {
      for (let j = 0; j < n - pass - 1; j++) {
        comparisons++;
        accesses += 2;
        const valA = arrCopy[j];
        const valB = arrCopy[j + 1];
        const willSwap = valA > valB;

        steps.push({
          stepIndex: steps.length,
          line: 5,
          description: `Compare indices ${j} and ${j + 1}: ${valA} vs ${valB}`,
          studentFriendlyAction: `Compare ${valA} (idx ${j}) with ${valB} (idx ${j + 1})`,
          event: {
            type: 'COMPARE',
            line: 5,
            description: `Compare ${valA} and ${valB}`,
            indices: [j, j + 1],
            value: willSwap,
            studentFriendlyText: `${valA} is ${willSwap ? 'greater than' : 'less than or equal to'} ${valB}`
          },
          variables: { [arrayVarName]: [...arrCopy] },
          heap: {},
          activeData: [...arrCopy],
          structureType: structType,
          activeIndices: [j, j + 1],
          pointers: { i: j, j: j + 1 },
          whatDoIHave: `Comparing elements at [${j}] and [${j + 1}]`,
          lookingAt: `Blocks ${j} (${valA}) and ${j + 1} (${valB})`,
          whatAmIDoing: `Evaluating if ${valA} > ${valB}`,
          whatChanged: willSwap ? `Elements out of order; reordering` : `Elements in order`
        });

        if (willSwap) {
          swaps++;
          assignments += 2;
          arrCopy[j] = valB;
          arrCopy[j + 1] = valA;

          steps.push({
            stepIndex: steps.length,
            line: 6,
            description: `Reorder indices ${j} and ${j + 1}: [${valB}, ${valA}]`,
            studentFriendlyAction: `Place ${valB} at index ${j} and ${valA} at index ${j + 1}`,
            event: {
              type: 'SWAP',
              line: 6,
              description: `Swap indices ${j} and ${j + 1}`,
              indices: [j, j + 1],
              value: [valB, valA],
              studentFriendlyText: `Updated order of ${valA} and ${valB}`
            },
            variables: { [arrayVarName]: [...arrCopy], sorted_arr: [...arrCopy] },
            heap: {},
            activeData: [...arrCopy],
            structureType: structType,
            activeIndices: [j, j + 1],
            pointers: { i: j, j: j + 1 },
            whatDoIHave: `Array state: [${arrCopy.join(', ')}]`,
            lookingAt: `Updated blocks at [${j}] and [${j + 1}]`,
            whatAmIDoing: `Updating array order`,
            whatChanged: `Block ${j} is now ${valB}; Block ${j + 1} is now ${valA}`
          });
        }
      }
    }

    currentArr = arrCopy;
    const outVarName = lowerCode.includes('sorted_arr') ? 'sorted_arr' : arrayVarName;
    steps.push({
      stepIndex: steps.length,
      line: lines.length,
      description: `Sort Complete! Sorted array: [${arrCopy.join(', ')}]`,
      studentFriendlyAction: `Sorting complete! Final array: [${arrCopy.join(', ')}]`,
      event: {
        type: 'VARIABLE_UPDATE',
        line: lines.length,
        variable: outVarName,
        description: `Array fully sorted`,
        indices: arrCopy.map((_, i) => i),
        studentFriendlyText: `All elements are now in ascending order`
      },
      variables: { [arrayVarName]: [...arrCopy], [outVarName]: [...arrCopy] },
      heap: {},
      activeData: [...arrCopy],
      structureType: structType,
      activeIndices: [],
      sortedIndices: arrCopy.map((_, i) => i),
      whatDoIHave: `Sorted array [${arrCopy.join(', ')}]`,
      lookingAt: `All sorted elements`,
      whatAmIDoing: `Completed sorting`,
      whatChanged: `Array is fully sorted: [${arrCopy.join(', ')}]`
    });
  }

  // Linear / Binary Search Simulation
  else if (lowerCode.includes('search') || lowerCode.includes('target =')) {
    const targetMatch = code.match(/target\s*=\s*(\d+)/);
    const target = targetMatch ? Number(targetMatch[1]) : 30;
    let found = false;

    steps.push({
      stepIndex: steps.length,
      line: 1,
      description: `Start Search for target ${target}`,
      studentFriendlyAction: `Search array for target value ${target}`,
      event: {
        type: 'SEARCH',
        line: 1,
        description: `Searching for target = ${target}`,
        value: target,
        studentFriendlyText: `Scan elements to find target value ${target}`
      },
      variables: { [arrayVarName]: [...currentArr], target },
      heap: {},
      activeData: [...currentArr],
      structureType: 'array',
      whatDoIHave: `Array [${currentArr.join(', ')}], Target: ${target}`,
      lookingAt: `Array blocks`,
      whatAmIDoing: `Beginning search`,
      whatChanged: `Target set to ${target}`
    });

    for (let k = 0; k < currentArr.length; k++) {
      comparisons++;
      accesses++;
      const val = currentArr[k];
      const isTarget = val === target;

      steps.push({
        stepIndex: steps.length,
        line: 3,
        description: `Check index ${k}: ${val} == ${target} (${isTarget ? 'MATCH!' : 'No match'})`,
        studentFriendlyAction: `Inspect index ${k}: Value is ${val} (${isTarget ? 'Found target!' : 'Not a match'})`,
        event: {
          type: isTarget ? 'TARGET_FOUND' : 'COMPARE',
          line: 3,
          description: `Compare arr[${k}] == ${target}`,
          indices: [k],
          value: isTarget,
          studentFriendlyText: isTarget ? `Target ${target} located at index ${k}!` : `${val} does not match ${target}`
        },
        variables: { ...variables, [arrayVarName]: [...currentArr], target },
        heap: {},
        activeData: [...currentArr],
        structureType: 'array',
        activeIndices: [k],
        pointers: { currentIndex: k },
        whatDoIHave: `Inspecting index ${k}`,
        lookingAt: `Block ${k} (Value: ${val})`,
        whatAmIDoing: isTarget ? `Target found at index ${k}!` : `Checking next element`,
        whatChanged: isTarget ? `Target found!` : `Advance search cursor`
      });

      if (isTarget) {
        found = true;
        break;
      }
    }
  }

  const metrics: ComplexityMetrics = {
    comparisons: Math.max(comparisons, steps.length),
    arrayAccesses: Math.max(accesses, currentArr.length),
    assignments: Math.max(assignments, currentArr.length),
    swaps,
    functionCalls: 1,
    recursionDepth: 0,
    totalOperations: Math.max(1, steps.length),
    theoreticalTime: { best: 'O(1)', average: 'O(N)', worst: 'O(N^2)' },
    theoreticalSpace: 'O(1)'
  };

  return {
    steps,
    arrayData: currentArr,
    metrics
  };
}
