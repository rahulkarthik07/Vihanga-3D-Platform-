import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ThreeCanvas } from '../visualization/ThreeCanvas';
import { executeCodeAsync } from '../execution/engine';
import { ExecutionSession, ExecutionStep } from '../types/events';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/colorUtils';
import {
  Play,
  Pause,
  RotateCcw,
  Zap,
  Trophy,
  Activity,
  CheckCircle2,
  Sliders,
  AlertTriangle,
  BarChart3,
  Box,
  Timer,
  Sparkles,
  Layers,
  Table2
} from 'lucide-react';

export type LifecycleStatus = 'Ready' | 'Running' | 'Paused' | 'Completed' | 'Error';
export type BarVisualState = 'comparing' | 'swapping' | 'pivot' | 'sorted' | 'inactive';

interface AlgorithmDefinition {
  id: string;
  name: string;
  category: 'sorting' | 'searching' | 'graph';
  timeComplexity: { best: string; avg: string; worst: string };
  spaceComplexity: string;
  buildCode: (inputLiteral: string, targetLiteral?: string) => string;
}

export const RACE_ALGORITHMS: Record<string, AlgorithmDefinition> = {
  bubble_sort: {
    id: 'bubble_sort',
    name: 'Bubble Sort (optimized)',
    category: 'sorting',
    timeComplexity: { best: 'O(N)', avg: 'O(N²)', worst: 'O(N²)' },
    spaceComplexity: 'O(1)',
    buildCode: (arrStr) => `arr = list(${arrStr})
n = len(arr)
for i in range(n):
    swapped = False
    for j in range(0, n - i - 1):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
            swapped = True
    if not swapped:
        break
sorted_arr = list(arr)
print("Bubble Sorted:", sorted_arr)`
  },
  bubble_sort_unoptimized: {
    id: 'bubble_sort_unoptimized',
    name: 'Bubble Sort (unoptimized)',
    category: 'sorting',
    timeComplexity: { best: 'O(N²)', avg: 'O(N²)', worst: 'O(N²)' },
    spaceComplexity: 'O(1)',
    buildCode: (arrStr) => `arr = list(${arrStr})
n = len(arr)
for i in range(n):
    for j in range(0, n - i - 1):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
sorted_arr = list(arr)
print("Unoptimized Bubble Sorted:", sorted_arr)`
  },
  selection_sort: {
    id: 'selection_sort',
    name: 'Selection Sort',
    category: 'sorting',
    timeComplexity: { best: 'O(N²)', avg: 'O(N²)', worst: 'O(N²)' },
    spaceComplexity: 'O(1)',
    buildCode: (arrStr) => `arr = list(${arrStr})
n = len(arr)
for i in range(n):
    min_idx = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_idx]:
            min_idx = j
    if min_idx != i:
        arr[i], arr[min_idx] = arr[min_idx], arr[i]
sorted_arr = list(arr)
print("Selection Sorted:", sorted_arr)`
  },
  insertion_sort: {
    id: 'insertion_sort',
    name: 'Insertion Sort',
    category: 'sorting',
    timeComplexity: { best: 'O(N)', avg: 'O(N²)', worst: 'O(N²)' },
    spaceComplexity: 'O(1)',
    buildCode: (arrStr) => `arr = list(${arrStr})
for i in range(1, len(arr)):
    key = arr[i]
    j = i - 1
    while j >= 0 and arr[j] > key:
        arr[j + 1] = arr[j]
        j -= 1
    arr[j + 1] = key
sorted_arr = list(arr)
print("Insertion Sorted:", sorted_arr)`
  },
  merge_sort: {
    id: 'merge_sort',
    name: 'Merge Sort',
    category: 'sorting',
    timeComplexity: { best: 'O(N log N)', avg: 'O(N log N)', worst: 'O(N log N)' },
    spaceComplexity: 'O(N)',
    buildCode: (arrStr) => `arr = list(${arrStr})
def merge(a, left_idx, mid_idx, right_idx):
    left = a[left_idx:mid_idx + 1]
    right = a[mid_idx + 1:right_idx + 1]
    i = 0
    j = 0
    k = left_idx
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            a[k] = left[i]
            i += 1
        else:
            a[k] = right[j]
            j += 1
        k += 1
    while i < len(left):
        a[k] = left[i]
        i += 1
        k += 1
    while j < len(right):
        a[k] = right[j]
        j += 1
        k += 1

def merge_sort(a, left_idx, right_idx):
    if left_idx < right_idx:
        mid = (left_idx + right_idx) // 2
        merge_sort(a, left_idx, mid)
        merge_sort(a, mid + 1, right_idx)
        merge(a, left_idx, mid, right_idx)

if len(arr) > 1:
    merge_sort(arr, 0, len(arr) - 1)
sorted_arr = list(arr)
print("Merge Sorted:", sorted_arr)`
  },
  quick_sort: {
    id: 'quick_sort',
    name: 'Quick Sort',
    category: 'sorting',
    timeComplexity: { best: 'O(N log N)', avg: 'O(N log N)', worst: 'O(N²)' },
    spaceComplexity: 'O(log N)',
    buildCode: (arrStr) => `arr = list(${arrStr})
def partition(a, low, high):
    pivot = high
    pivot_val = a[pivot]
    i = low - 1
    for j in range(low, high):
        if a[j] <= pivot_val:
            i += 1
            if i != j:
                a[i], a[j] = a[j], a[i]
    if i + 1 != high:
        a[i + 1], a[high] = a[high], a[i + 1]
    return i + 1

def quick_sort(a, low, high):
    if low < high:
        pi = partition(a, low, high)
        quick_sort(a, low, pi - 1)
        quick_sort(a, pi + 1, high)

if len(arr) > 1:
    quick_sort(arr, 0, len(arr) - 1)
sorted_arr = list(arr)
print("Quick Sorted:", sorted_arr)`
  },
  heap_sort: {
    id: 'heap_sort',
    name: 'Heap Sort',
    category: 'sorting',
    timeComplexity: { best: 'O(N log N)', avg: 'O(N log N)', worst: 'O(N log N)' },
    spaceComplexity: 'O(1)',
    buildCode: (arrStr) => `arr = list(${arrStr})
n = len(arr)
def sift_down(sz, root):
    largest = root
    left = 2 * root + 1
    right = 2 * root + 2
    if left < sz and arr[left] > arr[largest]:
        largest = left
    if right < sz and arr[right] > arr[largest]:
        largest = right
    if largest != root:
        arr[root], arr[largest] = arr[largest], arr[root]
        sift_down(sz, largest)

for i in range(n // 2 - 1, -1, -1):
    sift_down(n, i)
for i in range(n - 1, 0, -1):
    arr[i], arr[0] = arr[0], arr[i]
    sift_down(i, 0)
sorted_arr = list(arr)
print("Heap Sorted:", sorted_arr)`
  },
  shell_sort: {
    id: 'shell_sort',
    name: 'Shell Sort',
    category: 'sorting',
    timeComplexity: { best: 'O(N log N)', avg: 'O(N^(3/2))', worst: 'O(N²)' },
    spaceComplexity: 'O(1)',
    buildCode: (arrStr) => `arr = list(${arrStr})
n = len(arr)
gap = n // 2
while gap > 0:
    for i in range(gap, n):
        temp = arr[i]
        j = i
        while j >= gap and arr[j - gap] > temp:
            arr[j] = arr[j - gap]
            j -= gap
        arr[j] = temp
    gap //= 2
sorted_arr = list(arr)
print("Shell Sorted:", sorted_arr)`
  },
  counting_sort: {
    id: 'counting_sort',
    name: 'Counting Sort',
    category: 'sorting',
    timeComplexity: { best: 'O(N + K)', avg: 'O(N + K)', worst: 'O(N + K)' },
    spaceComplexity: 'O(K)',
    buildCode: (arrStr) => `arr = list(${arrStr})
if not arr:
    sorted_arr = []
else:
    min_v = min(arr)
    max_v = max(arr)
    count = [0] * (max_v - min_v + 1)
    for x in arr:
        count[x - min_v] += 1
    sorted_arr = []
    for offset, c in enumerate(count):
        sorted_arr.extend([offset + min_v] * c)
print("Counting Sorted:", sorted_arr)`
  },
  radix_sort: {
    id: 'radix_sort',
    name: 'Radix Sort',
    category: 'sorting',
    timeComplexity: { best: 'O(d · N)', avg: 'O(d · N)', worst: 'O(d · N)' },
    spaceComplexity: 'O(N + 10)',
    buildCode: (arrStr) => `arr = list(${arrStr})
if not arr:
    sorted_arr = []
else:
    min_v = min(arr)
    shifted = [x - min_v for x in arr]
    max_v = max(shifted)
    exp = 1
    while max_v // exp > 0:
        buckets = [[] for _ in range(10)]
        for x in shifted:
            buckets[(x // exp) % 10].append(x)
        shifted = [x for b in buckets for x in b]
        exp *= 10
    sorted_arr = [x + min_v for x in shifted]
print("Radix Sorted:", sorted_arr)`
  },
  linear_search: {
    id: 'linear_search',
    name: 'Linear Search',
    category: 'searching',
    timeComplexity: { best: 'O(1)', avg: 'O(N)', worst: 'O(N)' },
    spaceComplexity: 'O(1)',
    buildCode: (arrStr, targetStr = '43') => `arr = list(${arrStr})
target = ${targetStr}
found_idx = -1
for i in range(len(arr)):
    if arr[i] == target:
        found_idx = i
        break
print("Linear Search Index:", found_idx)`
  },
  binary_search: {
    id: 'binary_search',
    name: 'Binary Search',
    category: 'searching',
    timeComplexity: { best: 'O(1)', avg: 'O(log N)', worst: 'O(log N)' },
    spaceComplexity: 'O(1)',
    buildCode: (arrStr, targetStr = '43') => `arr = sorted(list(${arrStr}))
target = ${targetStr}
low, high = 0, len(arr) - 1
found_idx = -1
while low <= high:
    mid = (low + high) // 2
    if arr[mid] == target:
        found_idx = mid
        break
    elif arr[mid] < target:
        low = mid + 1
    else:
        high = mid - 1
print("Binary Search Index:", found_idx)`
  },
  graph_bfs: {
    id: 'graph_bfs',
    name: 'Graph BFS (Breadth-First)',
    category: 'graph',
    timeComplexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)' },
    spaceComplexity: 'O(V)',
    buildCode: () => `graph = {
    "A": ["B", "C"],
    "B": ["A", "D", "E"],
    "C": ["A", "F"],
    "D": ["B"],
    "E": ["B", "F"],
    "F": ["C", "E"]
}
visited = ["A"]
queue = ["A"]
while queue:
    node = queue.pop(0)
    for neighbor in graph[node]:
        if neighbor not in visited:
            visited.append(neighbor)
            queue.append(neighbor)
print("BFS Order:", visited)`
  },
  graph_dfs: {
    id: 'graph_dfs',
    name: 'Graph DFS (Depth-First)',
    category: 'graph',
    timeComplexity: { best: 'O(V + E)', avg: 'O(V + E)', worst: 'O(V + E)' },
    spaceComplexity: 'O(V)',
    buildCode: () => `graph = {
    "A": ["B", "C"],
    "B": ["A", "D", "E"],
    "C": ["A", "F"],
    "D": ["B"],
    "E": ["B", "F"],
    "F": ["C", "E"]
}
visited = []
def dfs(node):
    visited.append(node)
    for neighbor in graph[node]:
        if neighbor not in visited:
            dfs(neighbor)
dfs("A")
print("DFS Order:", visited)`
  }
};

/**
 * Parses and validates the shared input array string into an independent number[] copy.
 */
export function parseSharedInputArray(raw: string): { valid: boolean; array: number[]; literal: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, array: [], literal: '[]', error: 'Shared input array cannot be empty text. Use [] for an empty array.' };
  }
  const normalized = trimmed.startsWith('[') && trimmed.endsWith(']') ? trimmed : `[${trimmed}]`;
  try {
    const parsed = JSON.parse(normalized);
    if (!Array.isArray(parsed)) {
      return { valid: false, array: [], literal: '[]', error: 'Shared input must be a valid array such as [38, 27, 43, 3, 9, 82, 18].' };
    }
    const nums: number[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const val = Number(parsed[i]);
      if (!Number.isFinite(val)) {
        return {
          valid: false,
          array: [],
          literal: '[]',
          error: `Element at index ${i} ("${String(parsed[i])}") is not a valid number.`
        };
      }
      nums.push(val);
    }
    return { valid: true, array: [...nums], literal: JSON.stringify(nums) };
  } catch {
    return {
      valid: false,
      array: [],
      literal: '[]',
      error: 'Invalid array syntax. Expected comma-separated numbers inside brackets, e.g. [38, 27, 43, 3, 9, 82, 18].'
    };
  }
}

/**
 * Extracts the array snapshot for a contender at a given 1-based progress tick (0 = initial Ready state).
 */
export function extractContenderArrayAtProgress(
  session: ExecutionSession | null,
  progressSteps: number,
  initialCopy: number[]
): number[] {
  if (!session || session.steps.length === 0 || progressSteps <= 0) {
    return [...initialCopy];
  }
  const clampedIdx = Math.min(Math.max(0, progressSteps - 1), session.steps.length - 1);
  const isFinalStep = clampedIdx === session.steps.length - 1;

  // Walk backwards from clampedIdx to 0 to find the most recent full-length array snapshot
  for (let idx = clampedIdx; idx >= 0; idx--) {
    const st = session.steps[idx];
    const vars = st?.variables || {};
    if (isFinalStep && Array.isArray(vars.sorted_arr)) {
      return vars.sorted_arr.map((x: any) => Number(x));
    }
    if (Array.isArray(vars.a) && vars.a.length === initialCopy.length) {
      return vars.a.map((x: any) => Number(x));
    }
    if (Array.isArray(vars.arr) && vars.arr.length === initialCopy.length) {
      return vars.arr.map((x: any) => Number(x));
    }
    if (Array.isArray(st?.activeData) && st.activeData.length === initialCopy.length) {
      return st.activeData.map((x: any) => Number(x));
    }
  }

  if (isFinalStep) {
    const fVars = session.finalVariables || {};
    if (Array.isArray(fVars.sorted_arr)) return fVars.sorted_arr.map((x: any) => Number(x));
    if (Array.isArray(fVars.arr)) return fVars.arr.map((x: any) => Number(x));
  }

  return [...initialCopy];
}

/**
 * Computes cumulative comparisons and swaps/writes up to the current progress step.
 */
export function computeContenderMetricsAtProgress(
  session: ExecutionSession | null,
  progressSteps: number,
  initialCopy: number[]
): {
  comparisons: number;
  swaps: number;
  writes: number;
  swapsWrites: number;
  totalComparisons: number;
  totalSwaps: number;
  totalWrites: number;
  totalSwapsWrites: number;
} {
  if (!session || session.steps.length === 0) {
    return {
      comparisons: 0,
      swaps: 0,
      writes: 0,
      swapsWrites: 0,
      totalComparisons: 0,
      totalSwaps: 0,
      totalWrites: 0,
      totalSwapsWrites: 0
    };
  }

  let comparisons = 0;
  let swaps = 0;
  let writes = 0;
  let swapsWrites = 0;
  let totalComparisons = 0;
  let totalSwaps = 0;
  let totalWrites = 0;
  let totalSwapsWrites = 0;

  let prevArr = [...initialCopy];

  for (let i = 0; i < session.steps.length; i++) {
    const st = session.steps[i];
    const evType = st.event?.type;
    const lineDesc = (st.description || '').toLowerCase();

    const isCompare =
      evType === 'COMPARE' ||
      evType === 'CONDITION_CHECK' ||
      lineDesc.includes('if ') ||
      lineDesc.includes('while ') ||
      lineDesc.includes('elif ');

    const currArr = extractContenderArrayAtProgress(session, i + 1, initialCopy);
    let arrayMutated = false;
    let mutatedCount = 0;
    if (currArr.length === prevArr.length) {
      for (let k = 0; k < currArr.length; k++) {
        if (currArr[k] !== prevArr[k]) {
          arrayMutated = true;
          mutatedCount++;
        }
      }
    }
    prevArr = currArr;

    const isExplicitSwap = evType === 'SWAP';
    const isExplicitWrite =
      evType === 'ARRAY_UPDATE' ||
      evType === 'INSERT' ||
      evType === 'DELETE';

    const isSwapOrWrite = isExplicitSwap || isExplicitWrite || arrayMutated;
    const stepSwaps = isExplicitSwap ? 1 : (mutatedCount === 2 ? 1 : 0);
    const stepWrites = isExplicitSwap ? 2 : (isExplicitWrite ? 1 : Math.max(1, mutatedCount));

    if (isCompare) {
      totalComparisons++;
      if (i < progressSteps) comparisons++;
    }
    if (isSwapOrWrite) {
      totalSwapsWrites++;
      if (i < progressSteps) swapsWrites++;
    }
    if (stepSwaps > 0) {
      totalSwaps += stepSwaps;
      if (i < progressSteps) swaps += stepSwaps;
    }
    if (isSwapOrWrite) {
      totalWrites += stepWrites;
      if (i < progressSteps) writes += stepWrites;
    }
  }

  return {
    comparisons,
    swaps,
    writes,
    swapsWrites,
    totalComparisons,
    totalSwaps,
    totalWrites,
    totalSwapsWrites
  };
}

interface BarElementDescriptor {
  index: number;
  value: number;
  state: BarVisualState;
  pointers: string[];
}

/**
 * Determines the visual state (comparing, swapping, pivot, sorted, inactive) and active pointer tags for each bar.
 */
function buildBarDescriptors(
  algoId: string,
  category: 'sorting' | 'searching' | 'graph',
  currentArray: number[],
  prevArray: number[],
  step: ExecutionStep | undefined,
  status: LifecycleStatus,
  isContenderFinished: boolean
): BarElementDescriptor[] {
  const n = currentArray.length;
  if (n === 0) return [];

  const vars = step?.variables || {};
  const stepPointers = step?.pointers || {};
  const activeIndices = Array.isArray(step?.activeIndices) ? step!.activeIndices! : [];
  const evType = step?.event?.type;

  // Detect changed indices between previous step and current step
  const mutatedIndices = new Set<number>();
  if (status !== 'Ready' && !isContenderFinished && prevArray.length === n) {
    for (let idx = 0; idx < n; idx++) {
      if (prevArray[idx] !== currentArray[idx]) {
        mutatedIndices.add(idx);
      }
    }
  }
  if (!isContenderFinished && (evType === 'SWAP' || evType === 'ARRAY_UPDATE')) {
    activeIndices.forEach(idx => {
      if (idx >= 0 && idx < n) mutatedIndices.add(idx);
    });
  }

  // Collect integer pointer positions
  const pointerLabelsByIndex: Record<number, string[]> = {};
  const addPointerLabel = (idxVal: any, label: string) => {
    if (typeof idxVal === 'number' && Number.isInteger(idxVal) && idxVal >= 0 && idxVal < n) {
      if (!pointerLabelsByIndex[idxVal]) pointerLabelsByIndex[idxVal] = [];
      if (!pointerLabelsByIndex[idxVal].includes(label)) {
        pointerLabelsByIndex[idxVal].push(label);
      }
    }
  };

  if (status !== 'Ready' && !isContenderFinished && step) {
    ['i', 'j', 'k', 'low', 'high', 'mid', 'min_idx', 'pivot', 'pi', 'left_idx', 'right_idx', 'found_idx'].forEach(pk => {
      const v = vars[pk] !== undefined ? vars[pk] : stepPointers[pk];
      addPointerLabel(v, pk === 'min_idx' ? 'min' : pk === 'left_idx' ? 'L' : pk === 'right_idx' ? 'R' : pk);
    });
  }

  // Determine pivot indices
  const pivotIndices = new Set<number>();
  if (status !== 'Ready' && !isContenderFinished && step) {
    for (const pk of ['pivot', 'pi', 'min_idx', 'mid']) {
      const v = vars[pk] !== undefined ? vars[pk] : stepPointers[pk];
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < n) {
        pivotIndices.add(v);
      }
    }
  }

  // Determine comparing indices
  const comparingIndices = new Set<number>();
  if (status !== 'Ready' && !isContenderFinished && step) {
    activeIndices.forEach(idx => {
      if (idx >= 0 && idx < n) comparingIndices.add(idx);
    });
    if (algoId === 'bubble_sort' && typeof vars.j === 'number') {
      if (vars.j >= 0 && vars.j < n) comparingIndices.add(vars.j);
      if (vars.j + 1 >= 0 && vars.j + 1 < n) comparingIndices.add(vars.j + 1);
    } else if (algoId === 'selection_sort') {
      if (typeof vars.j === 'number' && vars.j >= 0 && vars.j < n) comparingIndices.add(vars.j);
      if (typeof vars.i === 'number' && vars.i >= 0 && vars.i < n) comparingIndices.add(vars.i);
    } else if (algoId === 'insertion_sort') {
      if (typeof vars.j === 'number' && vars.j >= 0 && vars.j < n) comparingIndices.add(vars.j);
      if (typeof vars.j === 'number' && vars.j + 1 >= 0 && vars.j + 1 < n) comparingIndices.add(vars.j + 1);
      if (typeof vars.i === 'number' && vars.i >= 0 && vars.i < n) comparingIndices.add(vars.i);
    } else if (algoId === 'quick_sort') {
      if (typeof vars.j === 'number' && vars.j >= 0 && vars.j < n) comparingIndices.add(vars.j);
      if (typeof vars.i === 'number' && vars.i >= 0 && vars.i < n) comparingIndices.add(vars.i);
    } else if (algoId === 'merge_sort') {
      if (typeof vars.k === 'number' && vars.k >= 0 && vars.k < n) comparingIndices.add(vars.k);
    } else if (category === 'searching') {
      if (typeof vars.i === 'number' && vars.i >= 0 && vars.i < n) comparingIndices.add(vars.i);
      if (typeof vars.mid === 'number' && vars.mid >= 0 && vars.mid < n) comparingIndices.add(vars.mid);
    }
  }

  // Determine already-settled sorted indices
  const sortedIndices = new Set<number>();
  if (isContenderFinished) {
    if (category === 'sorting') {
      for (let idx = 0; idx < n; idx++) sortedIndices.add(idx);
    } else if (category === 'searching') {
      const fIdx = typeof vars.found_idx === 'number' ? vars.found_idx : -1;
      if (fIdx >= 0 && fIdx < n) sortedIndices.add(fIdx);
    }
  } else if (status !== 'Ready' && category === 'sorting') {
    if (algoId === 'bubble_sort' && typeof vars.i === 'number' && vars.i > 0) {
      for (let idx = Math.max(0, n - vars.i); idx < n; idx++) {
        sortedIndices.add(idx);
      }
    } else if (algoId === 'selection_sort' && typeof vars.i === 'number' && vars.i > 0) {
      for (let idx = 0; idx < Math.min(n, vars.i); idx++) {
        sortedIndices.add(idx);
      }
    }
  }

  return currentArray.map((val, idx) => {
    let state: BarVisualState = 'inactive';
    if (isContenderFinished && sortedIndices.has(idx)) {
      state = 'sorted';
    } else if (mutatedIndices.has(idx)) {
      state = 'swapping';
    } else if (pivotIndices.has(idx)) {
      state = 'pivot';
    } else if (comparingIndices.has(idx)) {
      state = 'comparing';
    } else if (sortedIndices.has(idx)) {
      state = 'sorted';
    }
    return {
      index: idx,
      value: val,
      state,
      pointers: pointerLabelsByIndex[idx] || []
    };
  });
}

interface RaceArrayBarVisualizerProps {
  bars: BarElementDescriptor[];
  status: LifecycleStatus;
  errorMessage?: string;
  actionCaption: string;
  isDark: boolean;
  accentColor: 'cyan' | 'indigo';
}

const RaceArrayBarVisualizer: React.FC<RaceArrayBarVisualizerProps> = ({
  bars,
  status,
  errorMessage,
  actionCaption,
  isDark,
  accentColor
}) => {
  const { displayTheme } = useVihangaTheme();
  const vt = displayTheme.tokens;

  if (status === 'Error') {
    return (
      <div className={`h-full w-full flex flex-col items-center justify-center p-6 text-center font-mono ${
        isDark ? 'bg-slate-950/90 text-rose-300' : 'bg-rose-50/70 text-rose-800'
      }`}>
        <AlertTriangle className="w-10 h-10 text-rose-500 mb-3" />
        <p className="text-sm font-bold uppercase tracking-wider text-rose-400 mb-1">Execution Error</p>
        <p className="text-xs max-w-md leading-relaxed opacity-90">
          {errorMessage || 'Failed to execute algorithm with the provided input.'}
        </p>
      </div>
    );
  }

  if (bars.length === 0) {
    return (
      <div className={`h-full w-full flex flex-col items-center justify-between p-5 font-mono ${
        isDark ? 'bg-slate-950/80 text-slate-300' : 'bg-slate-50 text-slate-700'
      }`}>
        <div className="w-full flex items-center justify-between text-[11px] border-b border-slate-800/60 pb-2">
          <span className="text-slate-400 truncate">{actionCaption}</span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
            0 Elements
          </span>
        </div>
        <div className="my-auto flex flex-col items-center gap-2 text-center">
          <div className={`px-5 py-3 rounded-xl border border-dashed text-sm font-bold ${
            isDark ? 'border-slate-700 bg-slate-900/60 text-cyan-300' : 'border-slate-300 bg-white text-slate-800'
          }`}>
            Empty Array: [ ]
          </div>
          <p className="text-xs text-slate-400">
            An empty array has 0 elements and is trivially sorted as <code className="text-emerald-400 font-bold">[]</code>.
          </p>
        </div>
        <div className="w-full text-[10px] text-slate-500 text-center pt-2 border-t border-slate-800/50">
          Array length: 0
        </div>
      </div>
    );
  }

  const values = bars.map(b => b.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);

  const computeBarHeightPct = (val: number): number => {
    if (bars.length === 1) return 78;
    if (maxVal === minVal) return 65;
    if (minVal >= 0) {
      const denom = Math.max(1, maxVal);
      return Math.round(18 + (val / denom) * 74);
    }
    const range = Math.max(1, maxVal - minVal);
    return Math.round(18 + ((val - minVal) / range) * 74);
  };

  const getBarStyling = (state: BarVisualState) => {
    switch (state) {
      case 'comparing':
        return {
          barStyle: {
            backgroundColor: vt.vizCompare,
            borderColor: vt.vizLabelText,
            boxShadow: `0 0 16px ${hexToRgba(vt.vizCompare, 0.45)}`
          },
          barClass: '-translate-y-1',
          valStyle: {
            backgroundColor: vt.vizLabelBg,
            color: vt.vizCompare,
            borderColor: vt.vizCompare
          },
          label: 'CMP'
        };
      case 'swapping':
        return {
          barStyle: {
            backgroundColor: vt.vizSwap,
            borderColor: vt.vizLabelText,
            boxShadow: `0 0 18px ${hexToRgba(vt.vizSwap, 0.55)}`
          },
          barClass: '-translate-y-1.5 scale-[1.03]',
          valStyle: {
            backgroundColor: vt.vizLabelBg,
            color: vt.vizSwap,
            borderColor: vt.vizSwap
          },
          label: 'SWAP'
        };
      case 'pivot':
        return {
          barStyle: {
            backgroundColor: vt.vizPivot,
            borderColor: vt.vizLabelText,
            boxShadow: `0 0 16px ${hexToRgba(vt.vizPivot, 0.5)}`
          },
          barClass: '-translate-y-1',
          valStyle: {
            backgroundColor: vt.vizLabelBg,
            color: vt.vizPivot,
            borderColor: vt.vizPivot
          },
          label: 'PIVOT'
        };
      case 'sorted':
        return {
          barStyle: {
            backgroundColor: vt.vizCompleted,
            borderColor: vt.vizLabelText,
            boxShadow: `0 0 14px ${hexToRgba(vt.vizCompleted, 0.4)}`
          },
          barClass: '',
          valStyle: {
            backgroundColor: vt.vizLabelBg,
            color: vt.vizCompleted,
            borderColor: vt.vizCompleted
          },
          label: 'SORTED'
        };
      case 'inactive':
      default:
        return {
          barStyle: {
            backgroundColor: accentColor === 'cyan' ? vt.vizNode : vt.accentSecondary,
            borderColor: vt.border
          },
          barClass: '',
          valStyle: {
            backgroundColor: vt.vizLabelBg,
            color: vt.vizLabelText,
            borderColor: vt.border
          },
          label: ''
        };
    }
  };

  return (
    <div
      className={`h-full w-full flex flex-col justify-between p-4 select-none relative overflow-hidden ${
        isDark ? 'bg-slate-950/75' : 'bg-slate-50/90'
      }`}
      style={{ backgroundColor: vt.vizBg }}
    >
      {/* Top Status & Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/60 z-10 font-mono text-[11px]">
        <div className="flex items-center gap-2 truncate max-w-[55%]">
          <span className={`w-2 h-2 rounded-full shrink-0 ${
            status === 'Running'
              ? 'bg-cyan-400 animate-ping'
              : status === 'Completed'
              ? 'bg-emerald-400'
              : status === 'Paused'
              ? 'bg-amber-400'
              : 'bg-slate-400'
          }`} />
          <span className={`truncate font-semibold ${isDark ? 'text-slate-200' : 'text-slate-800'}`} title={actionCaption}>
            {actionCaption}
          </span>
        </div>

        {/* Visual State Legend (Tokens + Distinct Labels) */}
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="inline-flex items-center gap-1 vihanga-state-keep" style={{ color: vt.vizCompare }}>
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: vt.vizCompare }} /> CMP
          </span>
          <span className="inline-flex items-center gap-1 vihanga-state-keep" style={{ color: vt.vizSwap }}>
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: vt.vizSwap }} /> SWAP
          </span>
          <span className="inline-flex items-center gap-1 vihanga-state-keep" style={{ color: vt.vizPivot }}>
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: vt.vizPivot }} /> PIVOT
          </span>
          <span className="inline-flex items-center gap-1 vihanga-state-keep" style={{ color: vt.vizCompleted }}>
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: vt.vizCompleted }} /> SORTED
          </span>
          <span className="inline-flex items-center gap-1 vihanga-state-keep" style={{ color: vt.vizNode }}>
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: vt.vizNode }} /> IDLE
          </span>
        </div>
      </div>

      {/* Main Vertical Bars Area */}
      <div className="flex-1 flex items-end justify-center gap-1.5 sm:gap-2.5 pt-8 pb-2 px-2 min-h-[240px]">
        {bars.map((bar) => {
          const heightPct = computeBarHeightPct(bar.value);
          const style = getBarStyling(bar.state);
          return (
            <div
              key={bar.index}
              className="flex-1 max-w-[68px] min-w-[24px] h-full flex flex-col items-center justify-end group"
            >
              {/* Bar Column Container */}
              <div className="w-full flex-1 flex flex-col items-center justify-end relative">
                {/* Numerical Value Badge Above Bar */}
                <div
                  className="mb-1.5 px-1.5 py-0.5 rounded border font-mono font-extrabold text-xs sm:text-sm transition-all duration-200 shadow-sm"
                  style={style.valStyle}
                >
                  {bar.value}
                </div>

                {/* Vertical Bar */}
                <div
                  style={{ height: `${heightPct}%`, ...style.barStyle }}
                  className={`race-bar-element w-full rounded-t-lg border-t-2 border-x transition-all duration-200 ease-out flex flex-col items-center justify-between py-1.5 relative ${style.barClass}`}
                >
                  {style.label && (
                    <span
                      className="text-[9px] font-mono font-black tracking-tighter px-1 rounded uppercase"
                      style={{ backgroundColor: vt.vizLabelBg, color: vt.vizLabelText }}
                    >
                      {style.label}
                    </span>
                  )}
                  <span
                    className="mt-auto text-[10px] font-mono font-bold drop-shadow hidden sm:inline px-1 rounded"
                    style={{ backgroundColor: 'rgba(0,0,0,0.28)', color: '#ffffff' }}
                  >
                    {bar.value}
                  </span>
                </div>
              </div>

              {/* Array Index Below Bar */}
              <div className={`mt-1.5 text-[11px] font-mono font-bold ${
                bar.state !== 'inactive'
                  ? 'text-cyan-400'
                  : (isDark ? 'text-slate-400' : 'text-slate-600')
              }`}>
                [{bar.index}]
              </div>

              {/* Active Pointer Badges Below Index */}
              <div className="h-5 mt-0.5 flex flex-wrap items-center justify-center gap-0.5">
                {bar.pointers.map(ptr => (
                  <span
                    key={ptr}
                    className="px-1.5 py-0.2 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 font-mono text-[9px] font-bold leading-tight"
                  >
                    {ptr}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Current Array Snapshot Strip */}
      <div className={`pt-2 border-t flex items-center justify-between gap-2 font-mono text-[11px] ${
        isDark ? 'border-slate-800/80 text-slate-300' : 'border-slate-200 text-slate-700'
      }`}>
        <div className="truncate">
          <span className="text-slate-400 font-bold mr-1.5">Current Array:</span>
          <span className={status === 'Completed' ? 'text-emerald-400 font-bold' : 'text-cyan-300 font-semibold'}>
            [{bars.map(b => b.value).join(', ')}]
          </span>
        </div>
        <span className="text-[10px] text-slate-400 shrink-0">
          len = {bars.length}
        </span>
      </div>
    </div>
  );
};

interface AlgorithmRacePageProps {
  theme?: string;
}

export const AlgorithmRacePage: React.FC<AlgorithmRacePageProps> = ({ theme = 'dark' }) => {
  const isDark = theme === 'dark';

  const [category, setCategory] = useState<'sorting' | 'searching' | 'graph'>('sorting');
  const [leftAlgoId, setLeftAlgoId] = useState<string>('bubble_sort');
  const [rightAlgoId, setRightAlgoId] = useState<string>('quick_sort');

  const [inputArrayStr, setInputArrayStr] = useState<string>('[38, 27, 43, 3, 9, 82, 18]');
  const [searchTargetStr, setSearchTargetStr] = useState<string>('43');

  // Independent copies of the shared input array for Contender A and Contender B
  const [leftInitialArray, setLeftInitialArray] = useState<number[]>([38, 27, 43, 3, 9, 82, 18]);
  const [rightInitialArray, setRightInitialArray] = useState<number[]>([38, 27, 43, 3, 9, 82, 18]);

  const [leftSession, setLeftSession] = useState<ExecutionSession | null>(null);
  const [rightSession, setRightSession] = useState<ExecutionSession | null>(null);

  // Lifecycle states: Ready | Running | Paused | Completed | Error
  const [raceStatus, setRaceStatus] = useState<LifecycleStatus>('Ready');
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

  // Progress tick: 0 = Ready (initial state), 1..maxTotalSteps = active playback steps
  const [progressTick, setProgressTick] = useState<number>(0);
  const [speed, setSpeed] = useState<number>(1.5);
  const [viewMode, setViewMode] = useState<'bars' | '3d'>('bars');

  // Page mode: 'race' (visual step-by-step race) | 'benchmark' (multi-size untraced CPython benchmark)
  const [pageMode, setPageMode] = useState<'race' | 'benchmark'>('race');
  const [benchmarkDist, setBenchmarkDist] = useState<string>('random');
  const [benchmarkSizes, setBenchmarkSizes] = useState<number[]>([10, 50, 100, 500, 1000]);
  const [selectedBenchmarkAlgos, setSelectedBenchmarkAlgos] = useState<string[]>([
    'bubble_sort',
    'selection_sort',
    'insertion_sort',
    'merge_sort',
    'quick_sort',
    'heap_sort'
  ]);
  const [benchmarkRunning, setBenchmarkRunning] = useState<boolean>(false);
  const [benchmarkData, setBenchmarkData] = useState<any>(null);
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);

  const handleRunBenchmark = async () => {
    setBenchmarkRunning(true);
    setBenchmarkError(null);
    try {
      const res = await fetch('/api/benchmark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          algorithms: selectedBenchmarkAlgos,
          sizes: benchmarkSizes,
          distribution: benchmarkDist,
          repetitions: 5
        })
      });
      const data = await res.json();
      if (data.success) {
        setBenchmarkData(data);
      } else {
        setBenchmarkError(data.error || 'Benchmark run failed');
      }
    } catch (e: any) {
      setBenchmarkError(e?.message || 'Failed to reach benchmark server');
    } finally {
      setBenchmarkRunning(false);
    }
  };

  const timerRef = useRef<any>(null);
  const executionGenerationRef = useRef<number>(0);

  /**
   * Executes both selected algorithms on independent copies of the shared input array.
   * When autoPlay is true (e.g. clicking "Start Race"), playback transitions to Running and animates from 0 to totalSteps.
   * When autoPlay is false (e.g. initial load or changing algorithm selection), it pre-computes totalSteps and waits in Ready state at 0 / totalSteps.
   */
  const prepareAndExecuteRace = async (
    autoPlay: boolean,
    overrideLeftAlgo?: string,
    overrideRightAlgo?: string,
    overrideCategory?: 'sorting' | 'searching' | 'graph',
    overrideInputStr?: string,
    overrideTargetStr?: string
  ) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const activeCat = overrideCategory ?? category;
    const lAlgo = overrideLeftAlgo ?? leftAlgoId;
    const rAlgo = overrideRightAlgo ?? rightAlgoId;
    const rawArrStr = overrideInputStr ?? inputArrayStr;
    const rawTargetStr = overrideTargetStr ?? searchTargetStr;

    const currentGen = ++executionGenerationRef.current;

    if (activeCat !== 'graph') {
      const parsed = parseSharedInputArray(rawArrStr);
      if (!parsed.valid) {
        setErrorMessage(parsed.error);
        setRaceStatus('Error');
        setIsExecuting(false);
        return;
      }

      if (activeCat === 'searching' && !Number.isFinite(Number(rawTargetStr.trim()))) {
        setErrorMessage(`Invalid search target "${rawTargetStr}". Please provide a valid number.`);
        setRaceStatus('Error');
        setIsExecuting(false);
        return;
      }

      // Create two strictly independent copies of the shared input array
      const independentCopyA = [...parsed.array];
      const independentCopyB = [...parsed.array];
      setLeftInitialArray(independentCopyA);
      setRightInitialArray(independentCopyB);
    }

    setErrorMessage(undefined);
    setIsExecuting(true);
    setProgressTick(0);
    if (autoPlay) {
      setRaceStatus('Running');
    } else {
      setRaceStatus('Ready');
    }

    const leftDef = RACE_ALGORITHMS[lAlgo] || RACE_ALGORITHMS.bubble_sort;
    const rightDef = RACE_ALGORITHMS[rAlgo] || RACE_ALGORITHMS.quick_sort;

    const parsedForCode = activeCat !== 'graph' ? parseSharedInputArray(rawArrStr) : { literal: '[]', array: [] };
    const copyALiteral = JSON.stringify([...parsedForCode.array]);
    const copyBLiteral = JSON.stringify([...parsedForCode.array]);

    const leftCode = leftDef.buildCode(copyALiteral, rawTargetStr.trim() || '43');
    const rightCode = rightDef.buildCode(copyBLiteral, rawTargetStr.trim() || '43');

    try {
      const [sLeft, sRight] = await Promise.all([
        executeCodeAsync(leftCode, 'python', '', undefined, { isolated: true }),
        executeCodeAsync(rightCode, 'python', '', undefined, { isolated: true })
      ]);

      if (currentGen !== executionGenerationRef.current) return;

      if (sLeft.error || sRight.error) {
        const errText = sLeft.error?.what || sRight.error?.what || 'Algorithm execution failed.';
        setLeftSession(sLeft);
        setRightSession(sRight);
        setErrorMessage(errText);
        setRaceStatus('Error');
        setIsExecuting(false);
        return;
      }

      setLeftSession(sLeft);
      setRightSession(sRight);
      setIsExecuting(false);
      setProgressTick(0);

      const maxSteps = Math.max(sLeft.steps.length, sRight.steps.length);
      if (autoPlay) {
        if (maxSteps === 0) {
          setRaceStatus('Completed');
        } else {
          setRaceStatus('Running');
        }
      } else {
        setRaceStatus('Ready');
      }
    } catch (err: any) {
      if (currentGen !== executionGenerationRef.current) return;
      setErrorMessage(err?.message || 'Unexpected execution error.');
      setRaceStatus('Error');
      setIsExecuting(false);
    }
  };

  // Initialize race traces when page mounts
  useEffect(() => {
    prepareAndExecuteRace(false);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const leftTotalSteps = leftSession?.steps.length ?? 0;
  const rightTotalSteps = rightSession?.steps.length ?? 0;
  const maxTotalSteps = Math.max(leftTotalSteps, rightTotalSteps);

  // Drive playback timer when raceStatus === 'Running'
  useEffect(() => {
    if (raceStatus === 'Running' && !isExecuting && maxTotalSteps > 0) {
      const delay = Math.max(85, Math.round(420 / speed));
      timerRef.current = setInterval(() => {
        setProgressTick(prev => {
          if (prev < maxTotalSteps) {
            const next = prev + 1;
            if (next >= maxTotalSteps) {
              setRaceStatus('Completed');
            }
            return next;
          }
          setRaceStatus('Completed');
          return prev;
        });
      }, delay);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [raceStatus, isExecuting, speed, maxTotalSteps]);

  // Handlers for category, algorithm dropdowns, and race controls
  const handleCategoryChange = (newCat: 'sorting' | 'searching' | 'graph') => {
    setCategory(newCat);
    let nextLeft = 'bubble_sort';
    let nextRight = 'quick_sort';
    let nextInput = inputArrayStr;
    let nextTarget = searchTargetStr;

    if (newCat === 'sorting') {
      nextLeft = 'bubble_sort';
      nextRight = 'quick_sort';
      nextInput = '[38, 27, 43, 3, 9, 82, 18]';
      setViewMode('bars');
    } else if (newCat === 'searching') {
      nextLeft = 'linear_search';
      nextRight = 'binary_search';
      nextInput = '[4, 9, 15, 22, 31, 43, 58, 64, 79, 91]';
      nextTarget = '58';
      setViewMode('bars');
    } else {
      nextLeft = 'graph_bfs';
      nextRight = 'graph_dfs';
      setViewMode('3d');
    }

    setLeftAlgoId(nextLeft);
    setRightAlgoId(nextRight);
    setInputArrayStr(nextInput);
    setSearchTargetStr(nextTarget);
    prepareAndExecuteRace(false, nextLeft, nextRight, newCat, nextInput, nextTarget);
  };

  const handleLeftAlgoChange = (newAlgoId: string) => {
    setLeftAlgoId(newAlgoId);
    prepareAndExecuteRace(false, newAlgoId, rightAlgoId, category, inputArrayStr, searchTargetStr);
  };

  const handleRightAlgoChange = (newAlgoId: string) => {
    setRightAlgoId(newAlgoId);
    prepareAndExecuteRace(false, leftAlgoId, newAlgoId, category, inputArrayStr, searchTargetStr);
  };

  const handleStartRace = () => {
    prepareAndExecuteRace(true);
  };

  const handlePauseResume = () => {
    if (raceStatus === 'Running') {
      setRaceStatus('Paused');
    } else if (raceStatus === 'Paused') {
      if (progressTick >= maxTotalSteps && maxTotalSteps > 0) {
        setProgressTick(0);
      }
      setRaceStatus('Running');
    } else if (raceStatus === 'Ready' || raceStatus === 'Completed') {
      handleStartRace();
    }
  };

  const handleResetRace = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setProgressTick(0);
    if (errorMessage) {
      prepareAndExecuteRace(false);
    } else {
      setRaceStatus('Ready');
    }
  };

  const handleTimelineSeek = (newTick: number) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const clamped = Math.max(0, Math.min(newTick, maxTotalSteps));
    setProgressTick(clamped);
    if (clamped === 0) {
      setRaceStatus('Ready');
    } else if (clamped >= maxTotalSteps && maxTotalSteps > 0) {
      setRaceStatus('Completed');
    } else {
      setRaceStatus('Paused');
    }
  };

  const leftDef = RACE_ALGORITHMS[leftAlgoId] || RACE_ALGORITHMS.bubble_sort;
  const rightDef = RACE_ALGORITHMS[rightAlgoId] || RACE_ALGORITHMS.quick_sort;

  // Clamped per-contender step progress: starts at 0 / totalSteps, never exceeds totalSteps
  const leftProgress = leftTotalSteps > 0 ? Math.min(progressTick, leftTotalSteps) : 0;
  const rightProgress = rightTotalSteps > 0 ? Math.min(progressTick, rightTotalSteps) : 0;

  const leftFinished =
    raceStatus === 'Completed' ||
    (leftTotalSteps > 0 && leftProgress >= leftTotalSteps && (raceStatus === 'Running' || raceStatus === 'Paused'));
  const rightFinished =
    raceStatus === 'Completed' ||
    (rightTotalSteps > 0 && rightProgress >= rightTotalSteps && (raceStatus === 'Running' || raceStatus === 'Paused'));

  const getContenderStatus = (isFinished: boolean): LifecycleStatus => {
    if (raceStatus === 'Error') return 'Error';
    if (raceStatus === 'Ready') return 'Ready';
    if (isFinished) return 'Completed';
    if (raceStatus === 'Paused') return 'Paused';
    return 'Running';
  };

  const leftStatus = getContenderStatus(leftFinished);
  const rightStatus = getContenderStatus(rightFinished);

  const leftStep: ExecutionStep | undefined =
    leftSession && leftProgress > 0 ? leftSession.steps[Math.min(leftProgress - 1, leftTotalSteps - 1)] : leftSession?.steps[0];
  const rightStep: ExecutionStep | undefined =
    rightSession && rightProgress > 0 ? rightSession.steps[Math.min(rightProgress - 1, rightTotalSteps - 1)] : rightSession?.steps[0];

  // Current & previous arrays for smooth bar state visualization
  const leftCurrentArray = useMemo(
    () => extractContenderArrayAtProgress(leftSession, leftProgress, leftInitialArray),
    [leftSession, leftProgress, leftInitialArray]
  );
  const leftPrevArray = useMemo(
    () => extractContenderArrayAtProgress(leftSession, Math.max(0, leftProgress - 1), leftInitialArray),
    [leftSession, leftProgress, leftInitialArray]
  );

  const rightCurrentArray = useMemo(
    () => extractContenderArrayAtProgress(rightSession, rightProgress, rightInitialArray),
    [rightSession, rightProgress, rightInitialArray]
  );
  const rightPrevArray = useMemo(
    () => extractContenderArrayAtProgress(rightSession, Math.max(0, rightProgress - 1), rightInitialArray),
    [rightSession, rightProgress, rightInitialArray]
  );

  const leftFinalArray = useMemo(
    () => extractContenderArrayAtProgress(leftSession, leftTotalSteps, leftInitialArray),
    [leftSession, leftTotalSteps, leftInitialArray]
  );
  const rightFinalArray = useMemo(
    () => extractContenderArrayAtProgress(rightSession, rightTotalSteps, rightInitialArray),
    [rightSession, rightTotalSteps, rightInitialArray]
  );

  const leftBars = useMemo(
    () => buildBarDescriptors(leftAlgoId, category, leftCurrentArray, leftPrevArray, leftStep, leftStatus, leftFinished),
    [leftAlgoId, category, leftCurrentArray, leftPrevArray, leftStep, leftStatus, leftFinished]
  );
  const rightBars = useMemo(
    () => buildBarDescriptors(rightAlgoId, category, rightCurrentArray, rightPrevArray, rightStep, rightStatus, rightFinished),
    [rightAlgoId, category, rightCurrentArray, rightPrevArray, rightStep, rightStatus, rightFinished]
  );

  const leftMetrics = useMemo(
    () => computeContenderMetricsAtProgress(leftSession, leftProgress, leftInitialArray),
    [leftSession, leftProgress, leftInitialArray]
  );
  const rightMetrics = useMemo(
    () => computeContenderMetricsAtProgress(rightSession, rightProgress, rightInitialArray),
    [rightSession, rightProgress, rightInitialArray]
  );

  const availableAlgos = Object.values(RACE_ALGORITHMS).filter(a => a.category === category);

  const winnerSide =
    leftSession && rightSession && leftTotalSteps > 0 && rightTotalSteps > 0
      ? leftTotalSteps < rightTotalSteps
        ? 'left'
        : rightTotalSteps < leftTotalSteps
        ? 'right'
        : 'tie'
      : null;

  const formatLifecycleBadge = (st: LifecycleStatus) => {
    switch (st) {
      case 'Ready':
        return 'bg-slate-500/15 border-slate-500/40 text-slate-300';
      case 'Running':
        return 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 animate-pulse';
      case 'Paused':
        return 'bg-amber-500/20 border-amber-500/50 text-amber-300';
      case 'Completed':
        return 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300';
      case 'Error':
        return 'bg-rose-500/20 border-rose-500/50 text-rose-300';
    }
  };

  const buildOutputSummary = (
    st: LifecycleStatus,
    session: ExecutionSession | null,
    finalArr: number[],
    currArr: number[],
    initialArr: number[]
  ): string => {
    if (st === 'Error') {
      return errorMessage || session?.error?.what || 'Execution failed.';
    }
    if (st === 'Ready') {
      return category === 'graph'
        ? 'Ready — Click Start Race to begin graph traversal'
        : `Ready — Initial Input: [${initialArr.join(', ')}]`;
    }
    if (st === 'Completed') {
      if (category === 'sorting') {
        return `Final Sorted Array: [${finalArr.join(', ')}]`;
      }
      return session?.stdout.trim() || `Completed: [${finalArr.join(', ')}]`;
    }
    if (st === 'Paused') {
      return category === 'graph'
        ? `Paused at active traversal step`
        : `Paused — Current State: [${currArr.join(', ')}]`;
    }
    return category === 'graph'
      ? `Running traversal...`
      : `Sorting in progress: [${currArr.join(', ')}]`;
  };

  const leftActionCaption =
    leftStatus === 'Ready'
      ? `Ready (${leftTotalSteps} steps prepared) — Click Start Race`
      : leftStatus === 'Completed'
      ? `Completed in ${leftTotalSteps} steps • Final Sorted: [${leftFinalArray.join(', ')}]`
      : leftStep?.studentFriendlyAction || leftStep?.description || 'Executing step...';

  const rightActionCaption =
    rightStatus === 'Ready'
      ? `Ready (${rightTotalSteps} steps prepared) — Click Start Race`
      : rightStatus === 'Completed'
      ? `Completed in ${rightTotalSteps} steps • Final Sorted: [${rightFinalArray.join(', ')}]`
      : rightStep?.studentFriendlyAction || rightStep?.description || 'Executing step...';

  return (
    <div className="flex flex-col gap-5 py-6 px-4 sm:px-6 max-w-[1740px] mx-auto z-10 relative">
      {/* Header Banner */}
      <div className={`rounded-xl p-5 border backdrop-blur-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 ${
        isDark ? 'bg-slate-950/90 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
      }`}>
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 text-[11px] font-mono font-bold">
            <Zap className="w-3.5 h-3.5" />
            SIDE-BY-SIDE EXECUTION LABORATORY
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-sans">
            Algorithm Race Arena
          </h1>
          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Compare two real Python algorithm implementations on independent copies of the exact same input side by side. Every step, comparison, swap, and output is measured from live execution.
          </p>
        </div>

        {/* Mode & Category Selector */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {/* Page Mode Tabs: Race vs Benchmark */}
          <div className="flex items-center rounded-lg border border-slate-800 overflow-hidden mr-1">
            <button
              onClick={() => setPageMode('race')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold transition-all ${
                pageMode === 'race'
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : isDark ? 'bg-slate-900 text-slate-400' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> Interactive Race
            </button>
            <button
              onClick={() => setPageMode('benchmark')}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold transition-all ${
                pageMode === 'benchmark'
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : isDark ? 'bg-slate-900 text-slate-400' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Timer className="w-3.5 h-3.5" /> Benchmark Suite
            </button>
          </div>

          {pageMode === 'race' && (
            <>
              {(['sorting', 'searching', 'graph'] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-3 py-2 rounded-lg border font-bold uppercase transition-all ${
                    category === cat
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                      : (isDark ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-700')
                  }`}
                >
                  {cat}
                </button>
              ))}

              {category !== 'graph' && (
                <div className="flex items-center rounded-lg border border-slate-800 overflow-hidden ml-1">
                  <button
                    onClick={() => setViewMode('bars')}
                    className={`flex items-center gap-1 px-2.5 py-2 text-[11px] font-bold ${
                      viewMode === 'bars'
                        ? 'bg-cyan-600 text-white'
                        : (isDark ? 'bg-slate-900 text-slate-400' : 'bg-slate-100 text-slate-700')
                    }`}
                    title="Vertical Array Bars View"
                  >
                    <BarChart3 className="w-3.5 h-3.5" /> Bars
                  </button>
                  <button
                    onClick={() => setViewMode('3d')}
                    className={`flex items-center gap-1 px-2.5 py-2 text-[11px] font-bold ${
                      viewMode === '3d'
                        ? 'bg-cyan-600 text-white'
                        : (isDark ? 'bg-slate-900 text-slate-400' : 'bg-slate-100 text-slate-700')
                    }`}
                    title="3D Scene View"
                  >
                    <Box className="w-3.5 h-3.5" /> 3D
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {pageMode === 'benchmark' && (
        <div className={`rounded-xl p-5 border backdrop-blur-xl font-mono text-xs space-y-5 ${
          isDark ? 'bg-slate-950/85 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`}>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-cyan-400" />
                <h2 className="text-base font-bold font-sans">Multi-Size Python Performance Benchmark Suite</h2>
              </div>
              <p className="text-[11px] font-sans text-slate-400 mt-1">
                Executes untraced CPython algorithms across 5 repetitions using high-resolution <code className="text-cyan-400">time.perf_counter_ns()</code>. Excludes tracing, DOM rendering, and animation.
              </p>
            </div>
            <button
              onClick={handleRunBenchmark}
              disabled={benchmarkRunning || selectedBenchmarkAlgos.length === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold font-mono transition-all disabled:opacity-50"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>{benchmarkRunning ? 'Benchmarking in CPython...' : 'Run CPython Benchmark'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-3.5 rounded-lg border ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Input Data Distribution
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {[
                  { id: 'random', label: 'Random (Uniform)' },
                  { id: 'sorted', label: 'Already Sorted' },
                  { id: 'reverse', label: 'Reverse Sorted' },
                  { id: 'nearly_sorted', label: 'Nearly Sorted (95%)' },
                  { id: 'few_unique', label: 'Few Unique / Dups' },
                  { id: 'negatives', label: 'Negative Integers' }
                ].map(dist => (
                  <button
                    key={dist.id}
                    onClick={() => setBenchmarkDist(dist.id)}
                    className={`px-2.5 py-1.5 rounded border text-[11px] text-left transition-all ${
                      benchmarkDist === dist.id
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 font-bold'
                        : isDark ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200' : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {dist.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`p-3.5 rounded-lg border ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Sample Array Sizes (N)
              </span>
              <div className="flex flex-wrap gap-2">
                {[10, 50, 100, 500, 1000, 10000].map(sz => {
                  const active = benchmarkSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      onClick={() => {
                        setBenchmarkSizes(prev =>
                          active ? (prev.length > 1 ? prev.filter(s => s !== sz) : prev) : [...prev, sz].sort((a, b) => a - b)
                        );
                      }}
                      className={`px-3 py-1.5 rounded border text-xs font-bold transition-all ${
                        active
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-slate-300 text-slate-700'
                      }`}
                    >
                      N = {sz}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-500 mt-2">
                Tests multiple sizes to observe empirical Big-O scaling on selected distribution.
              </p>
            </div>
          </div>

          <div className={`p-3.5 rounded-lg border ${isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Select Algorithms to Benchmark
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {[
                { id: 'bubble_sort', name: 'Bubble Sort (opt)' },
                { id: 'bubble_sort_unoptimized', name: 'Bubble Sort (unopt)' },
                { id: 'selection_sort', name: 'Selection Sort' },
                { id: 'insertion_sort', name: 'Insertion Sort' },
                { id: 'merge_sort', name: 'Merge Sort' },
                { id: 'quick_sort', name: 'Quick Sort (Lomuto)' },
                { id: 'heap_sort', name: 'Heap Sort' },
                { id: 'shell_sort', name: 'Shell Sort' },
                { id: 'counting_sort', name: 'Counting Sort' },
                { id: 'radix_sort', name: 'Radix Sort' }
              ].map(algo => {
                const checked = selectedBenchmarkAlgos.includes(algo.id);
                return (
                  <label
                    key={algo.id}
                    className={`flex items-center gap-2 p-2 rounded border cursor-pointer select-none text-[11px] transition-all ${
                      checked
                        ? 'bg-slate-900 border-cyan-500/50 text-cyan-300 font-bold'
                        : isDark ? 'bg-slate-950 border-slate-800 text-slate-500' : 'bg-white border-slate-300 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setSelectedBenchmarkAlgos(prev =>
                          checked ? (prev.length > 1 ? prev.filter(k => k !== algo.id) : prev) : [...prev, algo.id]
                        );
                      }}
                      className="accent-cyan-500"
                    />
                    <span className="truncate">{algo.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {benchmarkError && (
            <div className="p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs">
              {benchmarkError}
            </div>
          )}

          {benchmarkData && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs uppercase tracking-wider text-cyan-400">
                  Median Runtime (µs) & Operations Summary
                </span>
                <span className="text-[10px] text-slate-400">{benchmarkData.methodology}</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b text-[11px] uppercase ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                      <th className="py-2 px-3">Algorithm</th>
                      {benchmarkSizes.map(sz => (
                        <th key={sz} className="py-2 px-3 text-right">N = {sz}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {benchmarkData.results.map((res: any) => (
                      <tr key={res.id}>
                        <td className="py-2 px-3 font-bold text-slate-200">{res.name}</td>
                        {benchmarkSizes.map(sz => {
                          const sizeData = res.bySize[String(sz)];
                          if (!sizeData || sizeData.skipped) {
                            return (
                              <td key={sz} className="py-2 px-3 text-right text-slate-500 text-[10px]">
                                Skipped (&gt;10k)
                              </td>
                            );
                          }
                          return (
                            <td key={sz} className="py-2 px-3 text-right font-mono">
                              <span className="text-cyan-400 font-bold">{sizeData.medianUs} µs</span>
                              <span className="block text-[10px] text-slate-500">
                                {sizeData.comparisons} comps • {sizeData.writes} writes
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* Empirical Median Runtime Visual Bar Chart (uses Color Studio Chart Tokens) */}
              {(() => {
                const validSizes = benchmarkSizes.filter(sz =>
                  benchmarkData.results.some((r: any) => r.bySize[String(sz)] && !r.bySize[String(sz)].skipped)
                );
                const largestSize = validSizes[validSizes.length - 1];
                if (!largestSize) return null;
                const rows = benchmarkData.results
                  .map((r: any) => ({ name: r.name, data: r.bySize[String(largestSize)] }))
                  .filter((x: any) => x.data && !x.data.skipped);
                const maxMedian = Math.max(1, ...rows.map((x: any) => x.data.medianUs));
                return (
                  <div className="p-4 rounded-xl border space-y-2.5" style={{ borderColor: 'var(--v-border)' }}>
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="font-bold" style={{ color: 'var(--v-chart-primary)' }}>
                        Empirical Runtime Comparison Chart (N = {largestSize})
                      </span>
                      <span className="text-slate-400">Lower bar = faster CPython execution</span>
                    </div>
                    <div className="space-y-2">
                      {rows.map((row: any, idx: number) => {
                        const pct = Math.max(3, Math.round((row.data.medianUs / maxMedian) * 100));
                        const barColor = idx % 2 === 0 ? 'var(--v-chart-primary)' : 'var(--v-chart-secondary)';
                        return (
                          <div key={row.name} className="space-y-1">
                            <div className="flex justify-between text-[11px] font-mono">
                              <span className="font-semibold">{row.name}</span>
                              <span>{row.data.medianUs} µs</span>
                            </div>
                            <div className="w-full h-2.5 rounded-full overflow-hidden bg-slate-800/40">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{ width: `${pct}%`, backgroundColor: barColor }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}

      {pageMode === 'race' && (
        <>

      {/* Shared Input & Playback Control Bar */}
      <div className={`rounded-xl p-4 border backdrop-blur-xl flex flex-wrap items-center justify-between gap-4 text-xs font-mono ${
        isDark ? 'bg-slate-900/85 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        {/* Shared Input Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {category !== 'graph' && (
            <div className="flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-bold text-slate-400">Shared Input Array:</span>
              <input
                type="text"
                value={inputArrayStr}
                onChange={(e) => setInputArrayStr(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleStartRace();
                }}
                className={`px-3 py-1.5 rounded-lg border w-64 font-mono text-xs ${
                  isDark ? 'bg-slate-950 border-slate-700 text-cyan-300' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
                placeholder="[38, 27, 43, 3, 9, 82, 18]"
              />
            </div>
          )}

          {category === 'searching' && (
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-400">Target:</span>
              <input
                type="text"
                value={searchTargetStr}
                onChange={(e) => setSearchTargetStr(e.target.value)}
                className={`px-2.5 py-1.5 rounded-lg border w-20 font-mono text-xs ${
                  isDark ? 'bg-slate-950 border-slate-700 text-amber-300' : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>
          )}

          {/* Start Race Button */}
          <button
            onClick={handleStartRace}
            disabled={isExecuting}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-sm transition-all disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isExecuting ? 'Preparing...' : 'Start Race'}</span>
          </button>

          {/* Race Lifecycle Status Indicator */}
          <span className={`px-2.5 py-1 rounded-md border text-[11px] font-bold uppercase ${formatLifecycleBadge(raceStatus)}`}>
            Status: {raceStatus}
          </span>
        </div>

        {/* Synchronized Timeline Scrubber & Speed Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Pause / Resume Button */}
          <button
            onClick={handlePauseResume}
            disabled={isExecuting || raceStatus === 'Error'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-bold transition-all disabled:opacity-40 ${
              raceStatus === 'Running'
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'bg-sky-600 hover:bg-sky-500 text-white border-sky-500'
            }`}
          >
            {raceStatus === 'Running' ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>{raceStatus === 'Paused' ? 'Resume' : 'Play'}</span>
              </>
            )}
          </button>

          {/* Reset Button */}
          <button
            onClick={handleResetRace}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-bold ${
              isDark ? 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white' : 'bg-slate-100 border-slate-300 text-slate-700'
            }`}
            title="Reset Race to Ready (0 / totalSteps)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          {/* Timeline Slider */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400">
              Step {progressTick} / {maxTotalSteps}
            </span>
            <input
              type="range"
              min={0}
              max={maxTotalSteps}
              value={progressTick}
              onChange={(e) => handleTimelineSeek(Number(e.target.value))}
              className="w-36 accent-cyan-500 cursor-pointer"
            />
          </div>

          {/* Speed Controls */}
          <div className="flex items-center gap-1">
            {[1, 1.5, 2.5].map(sp => (
              <button
                key={sp}
                onClick={() => setSpeed(sp)}
                className={`px-2 py-1 rounded border text-[10px] font-bold transition-all ${
                  speed === sp
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                    : (isDark ? 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-700')
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Side-by-Side Contender Arenas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* CONTENDER A (LEFT) */}
        <div className={`rounded-xl border overflow-hidden flex flex-col ${
          isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className={`p-3.5 border-b flex flex-wrap items-center justify-between gap-2 ${
            isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 font-mono font-bold text-xs">
                CONTENDER A
              </span>
              <select
                value={leftAlgoId}
                onChange={(e) => handleLeftAlgoChange(e.target.value)}
                className={`px-2.5 py-1 rounded border font-mono font-bold text-xs ${
                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                {availableAlgos.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${formatLifecycleBadge(leftStatus)}`}>
                {leftStatus}
              </span>
              {leftStatus === 'Completed' && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-bold text-[10px]">
                  <CheckCircle2 className="w-3 h-3" /> {leftTotalSteps} steps
                </span>
              )}
              {winnerSide === 'left' && leftStatus === 'Completed' && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-[10px]">
                  <Trophy className="w-3 h-3" /> FEWER STEPS WINNER
                </span>
              )}
            </div>
          </div>

          {/* Visualization Viewport */}
          <div className="h-[390px] relative border-b border-slate-800/80">
            {category !== 'graph' && viewMode === 'bars' ? (
              <RaceArrayBarVisualizer
                bars={leftBars}
                status={leftStatus}
                errorMessage={errorMessage || leftSession?.error?.what}
                actionCaption={leftActionCaption}
                isDark={isDark}
                accentColor="cyan"
              />
            ) : (
              <ThreeCanvas
                currentStep={leftStep}
                detectedStructure={leftSession?.detectedStructure}
                is3D={true}
                theme={theme}
              />
            )}
          </div>

          {/* Live Telemetry Footer */}
          <div className="p-3.5 font-mono text-xs space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Step Progress</span>
                <span className="text-sm font-bold text-cyan-400">
                  {leftProgress} / {leftTotalSteps}
                </span>
              </div>
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Comparisons</span>
                <span className="text-sm font-bold text-amber-400">
                  {leftStatus === 'Completed' ? leftMetrics.totalComparisons : leftMetrics.comparisons}
                  <span className="text-[10px] text-slate-500 font-normal ml-1">
                    / {leftMetrics.totalComparisons}
                  </span>
                </span>
              </div>
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Swaps</span>
                <span className="text-sm font-bold text-rose-400">
                  {leftStatus === 'Completed' ? leftMetrics.totalSwaps : leftMetrics.swaps}
                  <span className="text-[10px] text-slate-500 font-normal ml-1">
                    / {leftMetrics.totalSwaps}
                  </span>
                </span>
              </div>
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Array Writes</span>
                <span className="text-sm font-bold text-pink-400">
                  {leftStatus === 'Completed' ? leftMetrics.totalWrites : leftMetrics.writes}
                  <span className="text-[10px] text-slate-500 font-normal ml-1">
                    / {leftMetrics.totalWrites}
                  </span>
                </span>
              </div>
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Time / Space</span>
                <span className="text-xs font-bold text-sky-400">
                  {leftDef.timeComplexity.avg} • {leftDef.spaceComplexity}
                </span>
              </div>
            </div>

            <div className={`p-2.5 rounded border text-[11px] flex items-center justify-between gap-2 ${
              isDark ? 'bg-slate-900/70 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}>
              <div className="truncate">
                <strong className="text-cyan-400 mr-1.5">Output:</strong>
                <span className={leftStatus === 'Completed' ? 'text-emerald-400 font-bold' : leftStatus === 'Error' ? 'text-rose-400' : ''}>
                  {buildOutputSummary(leftStatus, leftSession, leftFinalArray, leftCurrentArray, leftInitialArray)}
                </span>
              </div>
              {leftStatus === 'Completed' && leftSession?.stdout.trim() && (
                <span className="text-[10px] text-slate-400 shrink-0 hidden sm:inline">
                  stdout: {leftSession.stdout.trim()}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* CONTENDER B (RIGHT) */}
        <div className={`rounded-xl border overflow-hidden flex flex-col ${
          isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
        }`}>
          <div className={`p-3.5 border-b flex flex-wrap items-center justify-between gap-2 ${
            isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 font-mono font-bold text-xs">
                CONTENDER B
              </span>
              <select
                value={rightAlgoId}
                onChange={(e) => handleRightAlgoChange(e.target.value)}
                className={`px-2.5 py-1 rounded border font-mono font-bold text-xs ${
                  isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              >
                {availableAlgos.map(a => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs">
              <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${formatLifecycleBadge(rightStatus)}`}>
                {rightStatus}
              </span>
              {rightStatus === 'Completed' && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 font-bold text-[10px]">
                  <CheckCircle2 className="w-3 h-3" /> {rightTotalSteps} steps
                </span>
              )}
              {winnerSide === 'right' && rightStatus === 'Completed' && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-[10px]">
                  <Trophy className="w-3 h-3" /> FEWER STEPS WINNER
                </span>
              )}
            </div>
          </div>

          {/* Visualization Viewport */}
          <div className="h-[390px] relative border-b border-slate-800/80">
            {category !== 'graph' && viewMode === 'bars' ? (
              <RaceArrayBarVisualizer
                bars={rightBars}
                status={rightStatus}
                errorMessage={errorMessage || rightSession?.error?.what}
                actionCaption={rightActionCaption}
                isDark={isDark}
                accentColor="indigo"
              />
            ) : (
              <ThreeCanvas
                currentStep={rightStep}
                detectedStructure={rightSession?.detectedStructure}
                is3D={true}
                theme={theme}
              />
            )}
          </div>

          {/* Live Telemetry Footer */}
          <div className="p-3.5 font-mono text-xs space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Step Progress</span>
                <span className="text-sm font-bold text-indigo-400">
                  {rightProgress} / {rightTotalSteps}
                </span>
              </div>
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Comparisons</span>
                <span className="text-sm font-bold text-amber-400">
                  {rightStatus === 'Completed' ? rightMetrics.totalComparisons : rightMetrics.comparisons}
                  <span className="text-[10px] text-slate-500 font-normal ml-1">
                    / {rightMetrics.totalComparisons}
                  </span>
                </span>
              </div>
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Swaps</span>
                <span className="text-sm font-bold text-rose-400">
                  {rightStatus === 'Completed' ? rightMetrics.totalSwaps : rightMetrics.swaps}
                  <span className="text-[10px] text-slate-500 font-normal ml-1">
                    / {rightMetrics.totalSwaps}
                  </span>
                </span>
              </div>
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Array Writes</span>
                <span className="text-sm font-bold text-pink-400">
                  {rightStatus === 'Completed' ? rightMetrics.totalWrites : rightMetrics.writes}
                  <span className="text-[10px] text-slate-500 font-normal ml-1">
                    / {rightMetrics.totalWrites}
                  </span>
                </span>
              </div>
              <div className={`p-2 rounded border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] text-slate-400 block">Time / Space</span>
                <span className="text-xs font-bold text-sky-400">
                  {rightDef.timeComplexity.avg} • {rightDef.spaceComplexity}
                </span>
              </div>
            </div>

            <div className={`p-2.5 rounded border text-[11px] flex items-center justify-between gap-2 ${
              isDark ? 'bg-slate-900/70 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}>
              <div className="truncate">
                <strong className="text-indigo-400 mr-1.5">Output:</strong>
                <span className={rightStatus === 'Completed' ? 'text-emerald-400 font-bold' : rightStatus === 'Error' ? 'text-rose-400' : ''}>
                  {buildOutputSummary(rightStatus, rightSession, rightFinalArray, rightCurrentArray, rightInitialArray)}
                </span>
              </div>
              {rightStatus === 'Completed' && rightSession?.stdout.trim() && (
                <span className="text-[10px] text-slate-400 shrink-0 hidden sm:inline">
                  stdout: {rightSession.stdout.trim()}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Comparative Summary Table */}
      {leftSession && rightSession && (
        <div className={`rounded-xl p-4 border backdrop-blur-xl font-mono text-xs ${
          isDark ? 'bg-slate-900/80 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800 shadow-sm'
        }`}>
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2 font-bold text-cyan-400 uppercase">
              <Activity className="w-4 h-4" />
              <span>Measured Execution Telemetry vs. Theoretical Complexity</span>
            </div>
            <span className="text-[10px] text-slate-400">
              Measured on identical shared input • Real Python 3 trace
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`border-b text-[11px] uppercase ${isDark ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                  <th className="py-2 px-3">Algorithm</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Step Progress</th>
                  <th className="py-2 px-3">Total Comparisons</th>
                  <th className="py-2 px-3">Total Swaps</th>
                  <th className="py-2 px-3">Total Writes</th>
                  <th className="py-2 px-3">Theoretical Time (Best / Avg / Worst)</th>
                  <th className="py-2 px-3">Theoretical Space</th>
                  <th className="py-2 px-3">Final Sorted Result / Output</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                <tr>
                  <td className="py-2.5 px-3 font-bold text-cyan-400">{leftDef.name}</td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${formatLifecycleBadge(leftStatus)}`}>
                      {leftStatus}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-bold">{leftProgress} / {leftTotalSteps}</td>
                  <td className="py-2.5 px-3 text-amber-400 font-bold">{leftMetrics.totalComparisons}</td>
                  <td className="py-2.5 px-3 text-rose-400 font-bold">{leftMetrics.totalSwaps}</td>
                  <td className="py-2.5 px-3 text-pink-400 font-bold">{leftMetrics.totalWrites}</td>
                  <td className="py-2.5 px-3 text-sky-400">
                    {leftDef.timeComplexity.best} / {leftDef.timeComplexity.avg} / {leftDef.timeComplexity.worst}
                  </td>
                  <td className="py-2.5 px-3">{leftDef.spaceComplexity}</td>
                  <td className="py-2.5 px-3 text-emerald-400 font-bold truncate max-w-[240px]">
                    {category === 'sorting' ? `[${leftFinalArray.join(', ')}]` : leftSession.stdout.trim()}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-indigo-400">{rightDef.name}</td>
                  <td className="py-2.5 px-3">
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${formatLifecycleBadge(rightStatus)}`}>
                      {rightStatus}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-bold">{rightProgress} / {rightTotalSteps}</td>
                  <td className="py-2.5 px-3 text-amber-400 font-bold">{rightMetrics.totalComparisons}</td>
                  <td className="py-2.5 px-3 text-rose-400 font-bold">{rightMetrics.totalSwaps}</td>
                  <td className="py-2.5 px-3 text-pink-400 font-bold">{rightMetrics.totalWrites}</td>
                  <td className="py-2.5 px-3 text-sky-400">
                    {rightDef.timeComplexity.best} / {rightDef.timeComplexity.avg} / {rightDef.timeComplexity.worst}
                  </td>
                  <td className="py-2.5 px-3">{rightDef.spaceComplexity}</td>
                  <td className="py-2.5 px-3 text-emerald-400 font-bold truncate max-w-[240px]">
                    {category === 'sorting' ? `[${rightFinalArray.join(', ')}]` : rightSession.stdout.trim()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Educational Verdict & Algorithmic Analysis */}
          {(leftStatus === 'Completed' || rightStatus === 'Completed') && (
            <div className={`mt-4 pt-3.5 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span className={`font-bold text-xs uppercase tracking-wider ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                    Pedagogical Verdict & Complexity Analysis
                  </span>
                </div>
                {winnerSide ? (
                  <span className={`px-2.5 py-0.5 rounded border text-[11px] font-bold ${
                    winnerSide === 'left'
                      ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400'
                      : 'bg-indigo-500/15 border-indigo-500/30 text-indigo-400'
                  }`}>
                    {winnerSide === 'left' ? leftDef.name : rightDef.name} executed fewer steps
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded border text-[11px] font-bold bg-slate-800 border-slate-700 text-slate-300">
                    Contenders matched in steps
                  </span>
                )}
              </div>

              <div className={`p-3 rounded-lg border text-xs font-sans space-y-2 ${
                isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}>
                <div className="space-y-1 leading-relaxed">
                  {leftMetrics.totalComparisons !== rightMetrics.totalComparisons && (
                    <p>
                      • <strong>Comparisons:</strong>{' '}
                      {leftMetrics.totalComparisons < rightMetrics.totalComparisons
                        ? `${leftDef.name} executed ${rightMetrics.totalComparisons - leftMetrics.totalComparisons} fewer comparisons (${leftMetrics.totalComparisons} vs ${rightMetrics.totalComparisons}).`
                        : `${rightDef.name} executed ${leftMetrics.totalComparisons - rightMetrics.totalComparisons} fewer comparisons (${rightMetrics.totalComparisons} vs ${leftMetrics.totalComparisons}).`}
                    </p>
                  )}
                  {leftMetrics.totalWrites !== rightMetrics.totalWrites && (
                    <p>
                      • <strong>Memory Writes & Swaps:</strong>{' '}
                      {leftMetrics.totalWrites < rightMetrics.totalWrites
                        ? `${leftDef.name} performed fewer writes to the array (${leftMetrics.totalWrites} vs ${rightMetrics.totalWrites}), reducing memory mutations.`
                        : `${rightDef.name} performed fewer writes to the array (${rightMetrics.totalWrites} vs ${leftMetrics.totalWrites}), reducing memory mutations.`}
                    </p>
                  )}
                  {category === 'sorting' && (
                    <p>
                      • <strong>Algorithmic Paradigm:</strong>{' '}
                      {leftDef.id.includes('quick') || rightDef.id.includes('quick')
                        ? 'Quick Sort recursively partitions the array around a pivot into sub-arrays, avoiding full pairwise scans.'
                        : leftDef.id.includes('merge') || rightDef.id.includes('merge')
                        ? 'Merge Sort guarantees O(N log N) runtime on all inputs via divide-and-conquer sub-array merging, requiring auxiliary buffer space.'
                        : 'Comparison-based quadratic sorts make repetitive linear passes over unsorted prefixes or suffixes.'}
                    </p>
                  )}
                </div>

                <div className={`p-2 rounded border text-[11px] font-mono flex items-start gap-1.5 ${
                  isDark ? 'bg-slate-900/80 border-slate-800 text-cyan-300' : 'bg-cyan-50 border-cyan-200 text-cyan-900'
                }`}>
                  <Zap className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0" />
                  <span>
                    Theoretical Big-O describes asymptotic trends as N becomes large. On small arrays, constant factor differences (loop condition checks, swap overhead, and branch prediction) heavily shape the live step count.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      </>
      )}
    </div>
  );
};
