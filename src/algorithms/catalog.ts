/**
 * Vihanga Algorithm Catalog — the single source of truth for theoretical complexity
 * and explanations. Every value here describes the *specific implementation Vihanga runs*
 * (see `variant`), not a generic textbook ideal. When an implementation choice changes a
 * bound (e.g. list.pop(0) vs deque), the entry says so.
 *
 * Conventions
 * - N = number of elements, V = vertices, E = edges, K = key range (max - min + 1),
 *   d = number of base-10 digits of the largest shifted key, h = tree height.
 * - "Auxiliary space" excludes the input itself and includes recursion-stack space.
 * - Theoretical complexity is NEVER a measurement. Measured values come from execution
 *   traces and the benchmark harness only.
 */

export type AlgorithmCategory = 'sorting' | 'searching' | 'graph' | 'data-structure' | 'recursion';

export interface ComplexityBounds {
  best: string;
  average: string;
  worst: string;
}

export interface SpaceBounds {
  /** Typical / average auxiliary space including recursion stack. */
  auxiliary: string;
  /** Worst-case auxiliary space when it differs from the typical value. */
  auxiliaryWorst?: string;
  notes: string;
}

export interface OperationComplexity {
  operation: string;
  time: string;
  notes?: string;
}

export interface AlgorithmInfo {
  id: string;
  name: string;
  category: AlgorithmCategory;
  /** Exact implementation the bounds describe. */
  variant: string;
  time: ComplexityBounds;
  space: SpaceBounds;
  /** Assumptions behind the bounds. */
  assumptions: string[];
  bestCaseInput?: string;
  worstCaseInput?: string;
  stable?: boolean;
  inPlace?: boolean;
  comparisonBased?: boolean;
  summary: string;
  steps: string[];
  advantages: string[];
  disadvantages: string[];
  useCases: string[];
  performanceFactors: string[];
  operations?: OperationComplexity[];
}

const SORTING: AlgorithmInfo[] = [
  {
    id: 'bubble_sort',
    name: 'Bubble Sort (optimized)',
    category: 'sorting',
    variant: 'Adjacent-swap passes with a shrinking unsorted range and an early-exit `swapped` flag.',
    time: { best: 'O(N)', average: 'O(N²)', worst: 'O(N²)' },
    space: { auxiliary: 'O(1)', notes: 'Sorts in place using a few loop variables.' },
    assumptions: [
      'The O(N) best case depends on the early-exit flag. Without it (unoptimized Bubble Sort) every case is O(N²).',
      'Each comparison and swap costs O(1).'
    ],
    bestCaseInput: 'Already sorted: one pass of N−1 comparisons, 0 swaps, then early exit.',
    worstCaseInput: 'Reverse sorted: N(N−1)/2 comparisons and N(N−1)/2 swaps.',
    stable: true,
    inPlace: true,
    comparisonBased: true,
    summary: 'Repeatedly walks the list, swapping neighbours that are out of order, so the largest remaining value "bubbles" to the end on each pass.',
    steps: [
      'Compare each adjacent pair a[j] and a[j+1] in the unsorted range.',
      'Swap them if a[j] > a[j+1].',
      'After pass i, the last i+1 positions hold their final values, so the next pass stops earlier.',
      'If a whole pass makes no swaps, the list is sorted and the algorithm stops.'
    ],
    advantages: ['Very simple to understand and implement.', 'Stable and in place.', 'Detects an already-sorted list in one pass.'],
    disadvantages: ['Quadratic on random or reversed data.', 'Performs many more writes than Selection Sort.'],
    useCases: ['Teaching sorting fundamentals.', 'Tiny or almost-sorted lists where simplicity matters.'],
    performanceFactors: ['Number of inversions: the swap count equals the number of out-of-order pairs.', 'Early exit makes nearly-sorted data fast.']
  },
  {
    id: 'bubble_sort_unoptimized',
    name: 'Bubble Sort (unoptimized)',
    category: 'sorting',
    variant: 'Classic nested loops with no early-exit flag.',
    time: { best: 'O(N²)', average: 'O(N²)', worst: 'O(N²)' },
    space: { auxiliary: 'O(1)', notes: 'Sorts in place.' },
    assumptions: ['Without an early-exit check, every pass runs even when the list is already sorted, so the best case is also O(N²).'],
    bestCaseInput: 'None. All inputs perform N(N−1)/2 comparisons.',
    worstCaseInput: 'Reverse sorted (most swaps).',
    stable: true,
    inPlace: true,
    comparisonBased: true,
    summary: 'Bubble Sort without the early-exit optimisation.',
    steps: ['Run N passes of adjacent compare-and-swap regardless of whether the list is already sorted.'],
    advantages: ['Simplest possible sorting code.'],
    disadvantages: ['Wastes work on sorted input.'],
    useCases: ['Teaching only.'],
    performanceFactors: ['The comparison count is always N(N−1)/2. Only the swap count depends on the input.']
  },
  {
    id: 'selection_sort',
    name: 'Selection Sort',
    category: 'sorting',
    variant: 'Find the minimum of the unsorted suffix and swap it into position i (swap skipped when already in place).',
    time: { best: 'O(N²)', average: 'O(N²)', worst: 'O(N²)' },
    space: { auxiliary: 'O(1)', notes: 'Sorts in place.' },
    assumptions: ['Always scans the entire unsorted suffix, so it performs exactly N(N−1)/2 comparisons for every input.'],
    bestCaseInput: 'No input changes the comparison count. Sorted input needs 0 swaps.',
    worstCaseInput: 'Any input: N(N−1)/2 comparisons, at most N−1 swaps.',
    stable: false,
    inPlace: true,
    comparisonBased: true,
    summary: 'Grows a sorted prefix by repeatedly selecting the smallest remaining value.',
    steps: [
      'For position i, scan positions i+1 … N−1 and remember the index of the minimum (min_idx).',
      'Swap a[i] with a[min_idx] if they differ.',
      'Advance i. The prefix a[0..i] is now final.'
    ],
    advantages: ['At most N−1 swaps, which helps when writes are expensive.', 'Predictable running time.'],
    disadvantages: ['Never faster than O(N²), even on sorted input.', 'Not stable.'],
    useCases: ['Situations where minimising writes matters more than comparisons.'],
    performanceFactors: ['Comparisons are fixed. Only swaps vary with the input.']
  },
  {
    id: 'insertion_sort',
    name: 'Insertion Sort',
    category: 'sorting',
    variant: 'Shift larger elements of the sorted prefix right, then write the key into the gap.',
    time: { best: 'O(N)', average: 'O(N²)', worst: 'O(N²)' },
    space: { auxiliary: 'O(1)', notes: 'Sorts in place.' },
    assumptions: ['Running time is O(N + I), where I is the number of inversions in the input.'],
    bestCaseInput: 'Already sorted: N−1 comparisons, 0 shifts.',
    worstCaseInput: 'Reverse sorted: N(N−1)/2 comparisons and shifts.',
    stable: true,
    inPlace: true,
    comparisonBased: true,
    summary: 'Builds a sorted prefix by inserting each new element into its correct place, like sorting playing cards in your hand.',
    steps: [
      'Take key = a[i].',
      'Move left through the sorted prefix while elements are greater than key, shifting each one right.',
      'Write key into the gap that opens up.'
    ],
    advantages: ['Excellent on small or nearly-sorted data.', 'Stable, in place, and online (can sort as data arrives).'],
    disadvantages: ['Quadratic on random or reversed data.'],
    useCases: ['Small arrays (used as the base case inside hybrid sorts like Timsort).', 'Nearly-sorted streams.'],
    performanceFactors: ['The shift count equals the number of inversions exactly.']
  },
  {
    id: 'merge_sort',
    name: 'Merge Sort',
    category: 'sorting',
    variant: 'Top-down recursive merge sort. Each merge copies the two halves into temporary lists and writes back into the array.',
    time: { best: 'O(N log N)', average: 'O(N log N)', worst: 'O(N log N)' },
    space: {
      auxiliary: 'O(N)',
      notes: 'O(N) for the temporary merge buffers plus O(log N) recursion stack. Peak buffer size is N because only one merge is active at a time.'
    },
    assumptions: ['The split is always balanced (halves differ by at most one), so recursion depth is ⌈log₂ N⌉ for every input.'],
    bestCaseInput: 'Already sorted reduces comparisons (about N/2 per merge level) but the bound is still O(N log N).',
    worstCaseInput: 'Interleaved values that force a comparison for almost every element.',
    stable: true,
    inPlace: false,
    comparisonBased: true,
    summary: 'Divide and conquer: split the array in half, sort each half recursively, then merge the two sorted halves.',
    steps: [
      'If the range has 0 or 1 elements it is already sorted.',
      'Split at mid = (lo + hi) // 2 and recursively sort both halves.',
      'Merge: repeatedly take the smaller front element of the two halves (ties take the left one for stability).',
      'Copy any leftover elements.'
    ],
    advantages: ['Guaranteed O(N log N) regardless of input order.', 'Stable.', 'Well suited to linked lists and external (on-disk) sorting.'],
    disadvantages: ['Needs O(N) extra memory for arrays.', 'Higher constant overhead than Quick Sort on in-memory arrays.'],
    useCases: ['When worst-case guarantees or stability are required.', 'Sorting linked lists or data too large for memory.'],
    performanceFactors: ['Memory allocation for temporary lists.', 'Recursion overhead (significant in Python for small N).']
  },
  {
    id: 'quick_sort',
    name: 'Quick Sort (Lomuto, last-element pivot)',
    category: 'sorting',
    variant: 'Recursive Quick Sort with Lomuto partitioning. The pivot is always the last element of the range.',
    time: { best: 'O(N log N)', average: 'O(N log N)', worst: 'O(N²)' },
    space: {
      auxiliary: 'O(log N)',
      auxiliaryWorst: 'O(N)',
      notes: 'In place. The only extra memory is the recursion stack: O(log N) deep for balanced partitions, O(N) deep when partitions are maximally unbalanced.'
    },
    assumptions: [
      'The average case assumes all input orderings are equally likely (random data).',
      'With a last-element pivot, already-sorted, reverse-sorted and all-equal inputs produce the O(N²) worst case.',
      'Randomised or median-of-three pivots make the worst case unlikely but do not remove it.'
    ],
    bestCaseInput: 'Each pivot lands near the middle of its range.',
    worstCaseInput: 'Already sorted, reverse sorted, or many equal keys (Lomuto with `<=`): N(N−1)/2 comparisons.',
    stable: false,
    inPlace: true,
    comparisonBased: true,
    summary: 'Divide and conquer: pick a pivot, partition the range so smaller values come before it and larger after it, then recurse on both sides.',
    steps: [
      'Pivot selection: pivot_idx = high, pivot_val = a[high].',
      'Partitioning: scan j from low to high−1. Every a[j] <= pivot_val is swapped into the growing "small" region ending at i.',
      'Place the pivot at i+1. It is now in its final sorted position.',
      'Recursive calls: sort the left part (low … i) and the right part (i+2 … high).'
    ],
    advantages: ['Very fast on random in-memory data thanks to good cache behaviour and low overhead.', 'In place (O(log N) average stack).'],
    disadvantages: ['O(N²) worst case, which this pivot rule hits on sorted input.', 'Not stable.', 'Deep recursion on bad inputs (O(N) stack).'],
    useCases: ['General-purpose in-memory sorting on random data (most standard libraries use hybrids built on it).'],
    performanceFactors: ['Pivot quality, which determines how balanced the partitions are.', 'Duplicate keys (Lomuto handles them poorly).', 'Recursion depth.']
  },
  {
    id: 'heap_sort',
    name: 'Heap Sort',
    category: 'sorting',
    variant: 'Bottom-up max-heap construction followed by repeated extract-max with an iterative sift-down.',
    time: { best: 'O(N log N)', average: 'O(N log N)', worst: 'O(N log N)' },
    space: { auxiliary: 'O(1)', notes: 'Iterative sift-down, so there is no recursion stack. A recursive heapify would add O(log N).' },
    assumptions: [
      'Building the heap costs O(N). Each of the N−1 extractions costs O(log N).',
      'Best case O(N log N) assumes distinct keys. If all keys are equal, sift-down stops immediately and the sort runs in O(N).'
    ],
    bestCaseInput: 'All keys equal (O(N)). Otherwise O(N log N).',
    worstCaseInput: 'Any typical input: O(N log N).',
    stable: false,
    inPlace: true,
    comparisonBased: true,
    summary: 'Turns the array into a max-heap, then repeatedly moves the maximum to the end and restores the heap.',
    steps: [
      'Heapify: sift down every internal node from the last parent to the root.',
      'Swap the root (maximum) with the last element of the heap.',
      'Shrink the heap by one and sift the new root down to restore the heap property.',
      'Repeat until the heap has one element.'
    ],
    advantages: ['Guaranteed O(N log N) with O(1) extra space.'],
    disadvantages: ['Not stable.', 'Poor cache locality, so it is often slower in practice than Quick Sort or Merge Sort.'],
    useCases: ['Memory-constrained systems that need worst-case guarantees.', 'Fallback in introsort.'],
    performanceFactors: ['Cache misses from jumping between parent and child indices.']
  },
  {
    id: 'shell_sort',
    name: 'Shell Sort (gaps N/2, N/4, …, 1)',
    category: 'sorting',
    variant: "Gapped insertion sort using Shell's original halving gap sequence.",
    time: { best: 'O(N log N)', average: 'Depends on gap sequence', worst: 'O(N²)' },
    space: { auxiliary: 'O(1)', notes: 'Sorts in place.' },
    assumptions: [
      "Bounds are for Shell's original sequence. Better sequences improve the worst case (e.g. Knuth's gaps give O(N^1.5)).",
      'There is no proven tight average-case bound for this sequence. It is sub-quadratic on random data in practice.',
      'The best case (sorted input) does O(N) work per gap level across about log₂ N levels.'
    ],
    bestCaseInput: 'Already sorted.',
    worstCaseInput: 'Specially constructed inputs where the halving gaps never mix odd and even positions until gap 1.',
    stable: false,
    inPlace: true,
    comparisonBased: true,
    summary: 'Insertion sort over elements that are `gap` apart, shrinking the gap until it reaches 1, so far-away elements move quickly.',
    steps: ['Start with gap = N // 2.', 'Run insertion sort on each gap-separated sub-sequence.', 'Halve the gap and repeat. The final pass (gap = 1) is a normal insertion sort on nearly-sorted data.'],
    advantages: ['Much faster than Insertion Sort on medium-sized arrays.', 'In place with no recursion.'],
    disadvantages: ['Performance depends heavily on the gap sequence.', 'Not stable.'],
    useCases: ['Embedded systems and medium-sized arrays where code size and memory matter.'],
    performanceFactors: ['Choice of gap sequence.']
  },
  {
    id: 'counting_sort',
    name: 'Counting Sort (stable)',
    category: 'sorting',
    variant: 'Count occurrences over the key range [min, max], take prefix sums, then place elements stably into an output buffer.',
    time: { best: 'O(N + K)', average: 'O(N + K)', worst: 'O(N + K)' },
    space: { auxiliary: 'O(N + K)', notes: 'A count array of size K and an output array of size N.' },
    assumptions: ['Keys must be integers.', 'Efficient only when K (max − min + 1) is not much larger than N.', 'Negative keys are supported by offsetting with the minimum.'],
    bestCaseInput: 'Small key range.',
    worstCaseInput: 'Huge key range (e.g. two values a billion apart), where K dominates.',
    stable: true,
    inPlace: false,
    comparisonBased: false,
    summary: 'A non-comparison sort: counts how many times each key appears, then uses those counts to place every element directly.',
    steps: ['Find min and max.', 'Count each key.', 'Convert counts to prefix sums (final positions).', 'Walk the input backwards, placing each element at its position (backwards keeps it stable).', 'Copy the output back.'],
    advantages: ['Linear time when K = O(N).', 'Stable. Used as the digit sort inside Radix Sort.'],
    disadvantages: ['Integer keys only.', 'Memory proportional to the key range.'],
    useCases: ['Grades, ages, bytes, or other small-range integer keys.'],
    performanceFactors: ['Key range K.']
  },
  {
    id: 'radix_sort',
    name: 'Radix Sort (LSD, base 10)',
    category: 'sorting',
    variant: 'Least-significant-digit radix sort with 10 buckets per digit. Keys are shifted by the minimum so negatives work.',
    time: { best: 'O(d·(N + b))', average: 'O(d·(N + b))', worst: 'O(d·(N + b))' },
    space: { auxiliary: 'O(N + b)', notes: 'Buckets hold all N elements during each pass. b = 10 buckets.' },
    assumptions: ['Integer keys.', 'd = number of base-10 digits of (max − min). For fixed-width keys d is constant, so the sort is linear in N.'],
    bestCaseInput: 'Few digits (small range).',
    worstCaseInput: 'Keys with many digits.',
    stable: true,
    inPlace: false,
    comparisonBased: false,
    summary: 'Sorts integers digit by digit, from least to most significant, using a stable bucket pass for each digit.',
    steps: ['Shift keys by the minimum so all are ≥ 0.', 'For each digit position: distribute elements into 10 buckets by that digit, then read the buckets back in order.', 'After the most significant digit the array is sorted.'],
    advantages: ['Linear in N for fixed-width integer keys.', 'Stable.'],
    disadvantages: ['Integer (or fixed-width) keys only.', 'Extra memory for buckets.', 'Constant factors are high in Python because of list appends.'],
    useCases: ['Large sets of fixed-width integers (IDs, IP addresses, dates).'],
    performanceFactors: ['Number of digits d.', 'Bucket allocation overhead.']
  }
];

const SEARCHING: AlgorithmInfo[] = [
  {
    id: 'linear_search',
    name: 'Linear Search',
    category: 'searching',
    variant: 'Scan left to right and stop at the first match.',
    time: { best: 'O(1)', average: 'O(N)', worst: 'O(N)' },
    space: { auxiliary: 'O(1)', notes: 'One index variable.' },
    assumptions: ['Average case assumes the target is equally likely to be at any position (about N/2 comparisons).'],
    bestCaseInput: 'Target is the first element.',
    worstCaseInput: 'Target is last or absent (N comparisons).',
    comparisonBased: true,
    summary: 'Checks every element in order until it finds the target.',
    steps: ['For i from 0 to N−1: if a[i] == target, return i.', 'Return −1 if no element matched.'],
    advantages: ['Works on unsorted data.', 'No preprocessing.'],
    disadvantages: ['Slow for large collections.'],
    useCases: ['Small or unsorted lists. One-off searches.'],
    performanceFactors: ['Position of the target.']
  },
  {
    id: 'binary_search',
    name: 'Binary Search (iterative)',
    category: 'searching',
    variant: 'Iterative low/high/mid search on a sorted array.',
    time: { best: 'O(1)', average: 'O(log N)', worst: 'O(log N)' },
    space: { auxiliary: 'O(1)', notes: 'Iterative. A recursive version would use O(log N) stack.' },
    assumptions: [
      'The input must already be sorted. Sorting first costs O(N log N), which dominates a single search.',
      'Indexing is O(1) (arrays, not linked lists).'
    ],
    bestCaseInput: 'Target sits at the first midpoint.',
    worstCaseInput: 'Target absent or found at the last probe (⌊log₂ N⌋ + 1 probes).',
    comparisonBased: true,
    summary: 'Repeatedly halves a sorted search window by comparing the target with the middle element.',
    steps: ['low = 0, high = N−1.', 'mid = (low + high) // 2.', 'If a[mid] == target, done. If a[mid] < target, set low = mid + 1. Otherwise set high = mid − 1.', 'Stop when low > high (not found).'],
    advantages: ['About 20 probes for 1,000,000 elements.'],
    disadvantages: ['Requires sorted data and random access.'],
    useCases: ['Repeated lookups in sorted arrays. Searching monotonic answer spaces.'],
    performanceFactors: ['Whether the data is already sorted.']
  }
];

const GRAPH: AlgorithmInfo[] = [
  {
    id: 'bfs',
    name: 'Breadth-First Search',
    category: 'graph',
    variant: 'Adjacency list, collections.deque queue, and a set for visited checks.',
    time: { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)' },
    space: { auxiliary: 'O(V)', notes: 'Queue plus visited set. The adjacency list itself is O(V + E) storage.' },
    assumptions: [
      'O(V + E) needs O(1) enqueue/dequeue and O(1) visited checks.',
      'Using list.pop(0) (O(V) per dequeue) or `in` on a list (O(V)) raises the cost to O(V² + V·E) in the worst case.',
      'Best case is O(V + E) for a full traversal. An early-exit target search can stop sooner.'
    ],
    comparisonBased: false,
    summary: 'Explores the graph level by level: first all neighbours of the start, then their neighbours, and so on.',
    steps: ['Enqueue the start node and mark it visited.', 'Dequeue a node and examine each neighbour.', 'Enqueue every neighbour not yet visited and mark it.', 'Repeat until the queue is empty.'],
    advantages: ['Finds shortest paths (fewest edges) in unweighted graphs.'],
    disadvantages: ['The queue can hold a whole level, which uses a lot of memory on wide graphs.'],
    useCases: ['Shortest paths in unweighted graphs, level-order traversal, web crawling.'],
    performanceFactors: ['Data structures used for the queue and visited set.']
  },
  {
    id: 'dfs',
    name: 'Depth-First Search (recursive)',
    category: 'graph',
    variant: 'Recursive DFS over an adjacency list with set-based visited checks.',
    time: { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)' },
    space: { auxiliary: 'O(V)', notes: 'Recursion stack up to V frames deep (a path-shaped graph) plus the visited set.' },
    assumptions: ['O(1) visited checks. With a list instead of a set, each check is O(V).', "Deep graphs can exceed Python's default recursion limit (1000)."],
    comparisonBased: false,
    summary: 'Follows one path as deep as possible before backtracking to try the next branch.',
    steps: ['Mark the node visited.', 'For each neighbour not yet visited, recurse into it.', 'Return (backtrack) when all neighbours are done.'],
    advantages: ['Simple recursive code.', 'Basis for cycle detection, topological sort and connected components.'],
    disadvantages: ['Does not find shortest paths.', 'Recursion depth limits.'],
    useCases: ['Cycle detection, topological ordering, maze solving, connectivity.'],
    performanceFactors: ['Graph depth (recursion), visited-set implementation.']
  },
  {
    id: 'dijkstra_array',
    name: "Dijkstra's Algorithm (linear-scan selection)",
    category: 'graph',
    variant: 'Selects the next vertex with min() over a list of unvisited vertices. No priority queue. This is the version used in Vihanga presets.',
    time: { best: 'O(V² + E)', average: 'O(V² + E)', worst: 'O(V² + E)' },
    space: { auxiliary: 'O(V)', notes: 'Distance, previous and unvisited tables.' },
    assumptions: [
      'Non-negative edge weights.',
      'Each of up to V selections scans up to V vertices, giving O(V²). Each edge is relaxed once, giving O(E).',
      'A target-based early exit can finish sooner, but the bound is unchanged.'
    ],
    comparisonBased: false,
    summary: 'Greedy single-source shortest paths: always finalise the unvisited vertex with the smallest tentative distance, then relax its edges.',
    steps: ['Set dist[start] = 0 and every other distance to ∞.', 'Pick the unvisited vertex u with minimum dist (linear scan).', 'For each edge (u, v, w): if dist[u] + w < dist[v], update dist[v] and previous[v].', 'Mark u visited and repeat.'],
    advantages: ['Optimal for dense graphs (E ≈ V²) and simple to implement.'],
    disadvantages: ['Slower than the heap version on sparse graphs.', 'Fails with negative weights.'],
    useCases: ['Dense graphs, small networks, teaching.'],
    performanceFactors: ['Graph density.']
  },
  {
    id: 'dijkstra_heap',
    name: "Dijkstra's Algorithm (binary heap)",
    category: 'graph',
    variant: 'heapq priority queue with lazy deletion of stale entries.',
    time: { best: 'O((V + E) log V)', average: 'O((V + E) log V)', worst: 'O((V + E) log V)' },
    space: { auxiliary: 'O(V + E)', notes: 'With lazy deletion the heap can hold up to E entries.' },
    assumptions: ['Non-negative edge weights.', 'Binary heap push and pop cost O(log V).'],
    comparisonBased: false,
    summary: 'Dijkstra using a min-heap to find the closest unvisited vertex in O(log V).',
    steps: ['Push (0, start).', 'Pop the smallest (dist, u). Skip it if stale.', 'Relax the edges of u, pushing improved (dist, v) pairs.'],
    advantages: ['Fast on sparse graphs.'],
    disadvantages: ['Heap overhead on dense graphs.', 'No negative weights.'],
    useCases: ['Road networks, routing protocols (OSPF).'],
    performanceFactors: ['Edge count, heap implementation.']
  }
];

const DATA_STRUCTURES: AlgorithmInfo[] = [
  {
    id: 'python_list',
    name: 'Array (Python list)',
    category: 'data-structure',
    variant: 'CPython dynamic array of object references.',
    time: { best: 'O(1)', average: 'O(1) index / O(N) search', worst: 'O(N)' },
    space: { auxiliary: 'O(N)', notes: 'Over-allocates capacity so appends are amortised O(1).' },
    assumptions: ['Append is amortised O(1). An individual append can be O(N) when the list resizes.'],
    summary: 'A contiguous, resizable sequence with constant-time indexing.',
    steps: ['Elements are stored in consecutive slots, so a[i] is computed directly from the base address.'],
    advantages: ['O(1) random access.', 'Cache friendly.'],
    disadvantages: ['Insert or delete in the middle shifts elements (O(N)).'],
    useCases: ['Default sequence container.'],
    performanceFactors: ['Position of inserts and deletes.'],
    operations: [
      { operation: 'Access a[i] / update a[i] = x', time: 'O(1)' },
      { operation: 'append(x)', time: 'O(1) amortised' },
      { operation: 'pop() from end', time: 'O(1)' },
      { operation: 'insert(i, x) / pop(i) / del a[i]', time: 'O(N − i)' },
      { operation: 'x in a (search)', time: 'O(N)' }
    ]
  },
  {
    id: 'matrix_2d',
    name: '2D Array (list of lists)',
    category: 'data-structure',
    variant: 'R rows × C columns stored as a list of row lists.',
    time: { best: 'O(1)', average: 'O(1) cell access', worst: 'O(R·C) full traversal' },
    space: { auxiliary: 'O(R·C)', notes: 'One list per row.' },
    assumptions: ['m[r][c] is two O(1) index operations.'],
    summary: 'A grid of values addressed by row and column.',
    steps: ['m[r] selects a row list. [c] selects the cell within it.'],
    advantages: ['Natural model for grids, images and boards.'],
    disadvantages: ['Rows are separate objects, so locality is weaker than a flat array.'],
    useCases: ['Grids, game boards, dynamic-programming tables.'],
    performanceFactors: ['Traversal order (row-major is faster).'],
    operations: [
      { operation: 'Access/update m[r][c]', time: 'O(1)' },
      { operation: 'Full traversal', time: 'O(R·C)' }
    ]
  },
  {
    id: 'string',
    name: 'String (immutable)',
    category: 'data-structure',
    variant: 'Python str, which is immutable.',
    time: { best: 'O(1)', average: 'O(1) index / O(N) scan', worst: 'O(N)' },
    space: { auxiliary: 'O(N)', notes: 'Every modification creates a new string.' },
    assumptions: ['Concatenating in a loop is O(N²) total. Use "".join(parts) for O(N).'],
    summary: 'An immutable sequence of characters.',
    steps: ['Indexing reads one character. Slicing and reversing build new strings.'],
    advantages: ['Safe to share (immutable), hashable.'],
    disadvantages: ['Repeated concatenation is costly.'],
    useCases: ['Text processing.'],
    performanceFactors: ['Copying on every modification.'],
    operations: [
      { operation: 's[i]', time: 'O(1)' },
      { operation: 's[a:b] slice', time: 'O(b − a)' },
      { operation: 's[::-1] reverse / s == t compare', time: 'O(N)' },
      { operation: 's + t', time: 'O(len(s) + len(t))' }
    ]
  },
  {
    id: 'singly_linked_list',
    name: 'Singly Linked List',
    category: 'data-structure',
    variant: 'Nodes with value and next. Only a head pointer is kept.',
    time: { best: 'O(1)', average: 'O(N)', worst: 'O(N)' },
    space: { auxiliary: 'O(N)', notes: 'One node object (value + pointer) per element.' },
    assumptions: ['Insert or delete is O(1) only once you hold a reference to the predecessor. Finding it is O(N).', 'Without a tail pointer, appending is O(N).'],
    summary: 'A chain of nodes where each node points to the next.',
    steps: ['Traverse from head following next pointers until next is None.'],
    advantages: ['O(1) insert/delete at the head.', 'No shifting of elements.'],
    disadvantages: ['O(N) access by index.', 'Extra memory per node and poor cache locality.'],
    useCases: ['Stacks, adjacency lists, building blocks for other structures.'],
    performanceFactors: ['Pointer chasing (cache misses).'],
    operations: [
      { operation: 'Insert/delete at head', time: 'O(1)' },
      { operation: 'Insert/delete after a known node', time: 'O(1)' },
      { operation: 'Append (no tail pointer)', time: 'O(N)' },
      { operation: 'Access k-th / search', time: 'O(N)' }
    ]
  },
  {
    id: 'doubly_linked_list',
    name: 'Doubly Linked List',
    category: 'data-structure',
    variant: 'Nodes with value, next and prev.',
    time: { best: 'O(1)', average: 'O(N)', worst: 'O(N)' },
    space: { auxiliary: 'O(N)', notes: 'Two pointers per node.' },
    assumptions: ['Deleting a known node is O(1) because its predecessor is reachable via prev.'],
    summary: 'A linked list that can be traversed in both directions.',
    steps: ['To delete node x: x.prev.next = x.next and x.next.prev = x.prev.'],
    advantages: ['O(1) removal of a known node.', 'Bidirectional traversal.'],
    disadvantages: ['More memory and more pointer updates than a singly linked list.'],
    useCases: ['LRU caches, browser history, deques.'],
    performanceFactors: ['Pointer maintenance.'],
    operations: [
      { operation: 'Insert/delete at a known node', time: 'O(1)' },
      { operation: 'Access k-th / search', time: 'O(N)' }
    ]
  },
  {
    id: 'circular_linked_list',
    name: 'Circular Linked List',
    category: 'data-structure',
    variant: 'Singly linked list whose last node points back to the head.',
    time: { best: 'O(1)', average: 'O(N)', worst: 'O(N)' },
    space: { auxiliary: 'O(N)', notes: 'One node per element.' },
    assumptions: ['Traversal must stop on returning to the start node, otherwise it loops forever.'],
    summary: 'A linked list with no end: the tail links back to the head.',
    steps: ['Traverse with a counter or stop when the current node is the head again.'],
    advantages: ['Natural round-robin iteration.'],
    disadvantages: ['Easy to write infinite loops.'],
    useCases: ['Round-robin schedulers, circular buffers.'],
    performanceFactors: ['Same as a singly linked list.'],
    operations: [
      { operation: 'Insert after a known node', time: 'O(1)' },
      { operation: 'Full cycle traversal', time: 'O(N)' }
    ]
  },
  {
    id: 'stack',
    name: 'Stack (Python list)',
    category: 'data-structure',
    variant: 'append() to push, pop() to pop, a[-1] to peek.',
    time: { best: 'O(1)', average: 'O(1)', worst: 'O(N) on resize' },
    space: { auxiliary: 'O(N)', notes: 'Stores N elements.' },
    assumptions: ['Push is amortised O(1). A single push that triggers a resize is O(N).'],
    summary: 'Last-In-First-Out (LIFO) collection.',
    steps: ['Push adds to the top. Pop removes the top.'],
    advantages: ['O(1) push, pop and peek.'],
    disadvantages: ['Only the top is accessible.'],
    useCases: ['Call stacks, undo, expression parsing, DFS.'],
    performanceFactors: ['None significant.'],
    operations: [
      { operation: 'push / append', time: 'O(1) amortised' },
      { operation: 'pop / peek', time: 'O(1)' }
    ]
  },
  {
    id: 'queue',
    name: 'Queue',
    category: 'data-structure',
    variant: 'Vihanga samples use a Python list with append() and pop(0).',
    time: { best: 'O(1) enqueue', average: 'O(N) dequeue (list.pop(0))', worst: 'O(N)' },
    space: { auxiliary: 'O(N)', notes: 'Stores N elements.' },
    assumptions: [
      'list.pop(0) shifts every remaining element, so it costs O(N).',
      'collections.deque gives O(1) for both append() and popleft(). Use it in real code.'
    ],
    summary: 'First-In-First-Out (FIFO) collection.',
    steps: ['Enqueue at the rear. Dequeue from the front.'],
    advantages: ['Preserves arrival order.'],
    disadvantages: ['A list-based queue makes dequeue O(N).'],
    useCases: ['BFS, task scheduling, buffering.'],
    performanceFactors: ['Underlying container (list vs deque).'],
    operations: [
      { operation: 'enqueue (append)', time: 'O(1) amortised' },
      { operation: 'dequeue with list.pop(0)', time: 'O(N)' },
      { operation: 'dequeue with deque.popleft()', time: 'O(1)' }
    ]
  },
  {
    id: 'circular_queue',
    name: 'Circular Queue (fixed ring buffer)',
    category: 'data-structure',
    variant: 'Fixed-capacity array with front/rear indices advanced modulo capacity.',
    time: { best: 'O(1)', average: 'O(1)', worst: 'O(1)' },
    space: { auxiliary: 'O(capacity)', notes: 'Pre-allocated slots.' },
    assumptions: ['Capacity is fixed. A full buffer must reject or overwrite.'],
    summary: 'A queue stored in a fixed array whose indices wrap around.',
    steps: ['rear = (rear + 1) % capacity on enqueue. front = (front + 1) % capacity on dequeue.'],
    advantages: ['True O(1) enqueue and dequeue with no shifting.'],
    disadvantages: ['Fixed capacity.'],
    useCases: ['Streaming buffers, OS and network queues.'],
    performanceFactors: ['None significant.'],
    operations: [
      { operation: 'enqueue / dequeue / peek', time: 'O(1)' }
    ]
  },
  {
    id: 'hash_table',
    name: 'Hash Table (separate chaining)',
    category: 'data-structure',
    variant: 'Fixed number of buckets, each a list of [key, value] pairs. No resizing in the Vihanga sample.',
    time: { best: 'O(1)', average: 'O(1 + α)', worst: 'O(N)' },
    space: { auxiliary: 'O(N + B)', notes: 'B buckets plus N stored pairs.' },
    assumptions: ['α = N / B is the load factor. Without resizing, average cost grows with N.', 'Worst case: every key lands in the same bucket.'],
    summary: 'Maps keys to buckets with a hash function. Collisions are chained in per-bucket lists.',
    steps: ['index = hash(key) % B.', 'Scan that bucket for the key. Update it, or append a new pair.'],
    advantages: ['Average O(1) insert and lookup with a good hash function and resizing.'],
    disadvantages: ['Worst case O(N). No ordering.'],
    useCases: ['Dictionaries, caches, sets, counting.'],
    performanceFactors: ['Hash quality and load factor.'],
    operations: [
      { operation: 'put / get / delete (average)', time: 'O(1 + α)' },
      { operation: 'put / get / delete (worst)', time: 'O(N)' }
    ]
  },
  {
    id: 'bst',
    name: 'Binary Search Tree (unbalanced)',
    category: 'data-structure',
    variant: 'Plain BST with no rebalancing.',
    time: { best: 'O(1)', average: 'O(log N)', worst: 'O(N)' },
    space: { auxiliary: 'O(N)', notes: 'N nodes. Recursive operations add O(h) stack, which is O(N) when degenerate.' },
    assumptions: ['The average case assumes keys inserted in random order (expected height O(log N)).', 'Inserting sorted keys degenerates the tree into a linked list (h = N).'],
    summary: 'Each node has smaller keys in its left subtree and larger keys in its right subtree.',
    steps: ['Search: compare with the node and go left if smaller, right if larger.', 'Traversals (in/pre/post/level order) visit all N nodes in O(N).'],
    advantages: ['Ordered data with O(h) search, insert and delete.'],
    disadvantages: ['Degenerates to O(N) on sorted insertions.'],
    useCases: ['Ordered maps when the input is random.'],
    performanceFactors: ['Tree height h.'],
    operations: [
      { operation: 'search / insert / delete', time: 'O(h): O(log N) avg, O(N) worst' },
      { operation: 'any full traversal', time: 'O(N)' }
    ]
  },
  {
    id: 'avl_tree',
    name: 'AVL Tree',
    category: 'data-structure',
    variant: 'Self-balancing BST. Child heights differ by at most 1.',
    time: { best: 'O(1)', average: 'O(log N)', worst: 'O(log N)' },
    space: { auxiliary: 'O(N)', notes: 'N nodes. Recursion is O(log N) deep.' },
    assumptions: ['Height is at most about 1.44 log₂ N, so the worst case is logarithmic.', 'Each rotation is O(1) pointer updates.'],
    summary: 'A BST that rotates nodes after inserts and deletes to stay balanced.',
    steps: ['Insert as in a BST.', 'Walk back up updating heights.', 'If a balance factor reaches ±2, apply a single or double rotation.'],
    advantages: ['Guaranteed O(log N) operations.'],
    disadvantages: ['More complex. Rotations add overhead on writes.'],
    useCases: ['Read-heavy ordered maps that need guarantees.'],
    performanceFactors: ['Rotation frequency.'],
    operations: [
      { operation: 'search / insert / delete', time: 'O(log N)' },
      { operation: 'single rotation', time: 'O(1)' }
    ]
  },
  {
    id: 'binary_heap',
    name: 'Binary Heap / Priority Queue (heapq)',
    category: 'data-structure',
    variant: 'Python heapq min-heap stored in a list.',
    time: { best: 'O(1)', average: 'O(log N)', worst: 'O(log N)' },
    space: { auxiliary: 'O(N)', notes: 'Stored in a single list.' },
    assumptions: ['Peek is O(1). Push and pop sift through at most log₂ N levels. heapify(list) is O(N).'],
    summary: 'A complete binary tree in an array where every parent ≤ its children.',
    steps: ['Push: append, then sift up.', 'Pop: move the last element to the root, then sift down.'],
    advantages: ['Fast access to the minimum.'],
    disadvantages: ['Searching for an arbitrary element is O(N).'],
    useCases: ['Priority queues, Dijkstra, scheduling, top-k.'],
    performanceFactors: ['Heap height.'],
    operations: [
      { operation: 'peek min', time: 'O(1)' },
      { operation: 'heappush / heappop', time: 'O(log N)' },
      { operation: 'heapify', time: 'O(N)' }
    ]
  },
  {
    id: 'graph_adjacency',
    name: 'Graph (adjacency list)',
    category: 'data-structure',
    variant: 'dict mapping each vertex to a list of neighbours.',
    time: { best: 'O(1)', average: 'O(deg(v)) neighbour scan', worst: 'O(V)' },
    space: { auxiliary: 'O(V + E)', notes: 'One entry per vertex and one per edge (two for undirected).' },
    assumptions: ['Edge-existence checks scan a neighbour list (O(deg v)). An adjacency matrix gives O(1) but uses O(V²) space.'],
    summary: 'Stores, for each vertex, the list of vertices it connects to.',
    steps: ['graph[u] lists the neighbours of u.'],
    advantages: ['Space-efficient for sparse graphs.'],
    disadvantages: ['Slow edge lookup compared with a matrix.'],
    useCases: ['Road maps, social networks, dependency graphs.'],
    performanceFactors: ['Graph density.'],
    operations: [
      { operation: 'add vertex', time: 'O(1)' },
      { operation: 'add edge (with duplicate check)', time: 'O(deg(u))' },
      { operation: 'iterate neighbours of u', time: 'O(deg(u))' }
    ]
  }
];

const RECURSION: AlgorithmInfo[] = [
  {
    id: 'recursion_factorial',
    name: 'Recursive Factorial',
    category: 'recursion',
    variant: 'factorial(n) = n * factorial(n − 1), with base case n <= 1.',
    time: { best: 'O(N)', average: 'O(N)', worst: 'O(N)' },
    space: { auxiliary: 'O(N)', notes: 'One stack frame per pending call (N frames deep).' },
    assumptions: ['Multiplication treated as O(1). For huge N, big-integer multiplication grows with the number of digits.'],
    summary: 'Computes n! by reducing to a smaller instance of the same problem.',
    steps: ['Call factorial(n).', 'Each call waits on factorial(n − 1) until the base case returns 1.', 'Frames unwind, multiplying on the way back.'],
    advantages: ['Mirrors the mathematical definition.'],
    disadvantages: ["O(N) stack and Python's recursion limit. An iterative loop uses O(1) space."],
    useCases: ['Teaching recursion and the call stack.'],
    performanceFactors: ['Function-call overhead.']
  }
];

export const ALGORITHM_CATALOG: AlgorithmInfo[] = [...SORTING, ...SEARCHING, ...GRAPH, ...DATA_STRUCTURES, ...RECURSION];

const BY_ID: Record<string, AlgorithmInfo> = Object.fromEntries(ALGORITHM_CATALOG.map(a => [a.id, a]));

export function getAlgorithmInfo(id: string | null | undefined): AlgorithmInfo | undefined {
  return id ? BY_ID[id] : undefined;
}

/** Formats space bounds, e.g. "O(log N) avg, O(N) worst". */
export function formatSpace(info: AlgorithmInfo): string {
  return info.space.auxiliaryWorst ? `${info.space.auxiliary} avg, ${info.space.auxiliaryWorst} worst` : info.space.auxiliary;
}

/**
 * Classifies a user program into a catalog entry by inspecting its source code and the
 * structure the tracer detected. Returns null when the program does not match a known
 * algorithm. Callers must then show "Not classified" instead of inventing bounds.
 */
export function classifyProgram(code: string, detectedStructure?: string): string | null {
  const src = code.toLowerCase();
  const has = (re: RegExp) => re.test(src);

  // Sorting (check the most specific names first)
  if (has(/radix/)) return 'radix_sort';
  if (has(/counting_sort|def\s+count_sort/)) return 'counting_sort';
  if (has(/shell_sort|\bgap\b\s*\/\/=?\s*2|gap\s*=\s*n\s*\/\/\s*2/)) return 'shell_sort';
  if (has(/merge_sort/)) return 'merge_sort';
  if (has(/quick_sort|def\s+partition/)) return 'quick_sort';
  if (has(/heap_sort|def\s+heapify|def\s+sift_down/) && !has(/import\s+heapq/)) return 'heap_sort';
  if (has(/bubble/) || has(/\[\s*j\s*\]\s*>\s*\w+\s*\[\s*j\s*\+\s*1\s*\]/)) {
    return has(/swapped/) ? 'bubble_sort' : 'bubble_sort_unoptimized';
  }
  if (has(/min_idx|selection_sort/)) return 'selection_sort';
  if (has(/insertion_sort/) || (has(/key\s*=\s*\w+\s*\[\s*i\s*\]/) && has(/while\s+j\s*>=\s*0/))) return 'insertion_sort';

  // Graph algorithms
  if (has(/dijkstra|distances\s*\[|dist\s*\[/)) return has(/heapq/) ? 'dijkstra_heap' : 'dijkstra_array';
  if (has(/def\s+bfs|breadth/)) return 'bfs';
  if (has(/def\s+dfs|depth-first/)) return 'dfs';

  // Searching
  if (has(/binary_search/) || (has(/\bmid\b/) && has(/\blow\b/) && has(/\bhigh\b/))) return 'binary_search';
  if (has(/linear_search/) || (has(/==\s*target/) && has(/for\s+\w+\s+in\s+range/))) return 'linear_search';

  // Data structures (by detected structure, refined by source)
  switch (detectedStructure) {
    case 'linkedlist':
      if (has(/\.prev\b/)) return 'doubly_linked_list';
      if (has(/\.next\s*=\s*head\b/)) return 'circular_linked_list';
      return 'singly_linked_list';
    case 'stack':
      return 'stack';
    case 'queue':
      return has(/circular|%\s*capacity/) ? 'circular_queue' : 'queue';
    case 'hashtable':
      return 'hash_table';
    case 'tree':
      return has(/rotate|avl|balance/) ? 'avl_tree' : 'bst';
    case 'heap':
      return 'binary_heap';
    case 'graph':
      return 'graph_adjacency';
    case 'matrix':
      return 'matrix_2d';
    case 'array':
      return 'python_list';
    case 'string':
      return 'string';
    case 'recursion':
      return has(/factorial/) ? 'recursion_factorial' : null;
    default:
      return null;
  }
}

/** Plain-language definitions of every measured metric, shown next to the numbers. */
export const METRIC_DEFINITIONS: Record<string, string> = {
  comparisons: 'Element comparisons: one value of the data compared with another (or with the pivot, key or target). Loop-bound and index checks are not counted.',
  swaps: 'Swaps: exchanges of two array elements in a single statement. Each swap is also counted as 2 writes.',
  writes: 'Writes: every assignment into a slot of the array being sorted, including the 2 writes inside each swap, insertion-sort shifts, and merge write-backs.',
  auxWrites: 'Auxiliary writes: writes into temporary buffers (merge halves, count arrays, radix buckets), not the main array.',
  conditionEvaluations: 'Condition evaluations: executions of traced if / elif / while lines. This counts control-flow checks, not element comparisons.',
  steps: 'Steps: traced source-line executions recorded by the Python tracer.',
  functionCalls: 'Function calls: actual calls to user-defined functions (recursive calls included).',
  executionTime: 'Execution time: median wall-clock time of the untraced algorithm in CPython (time.perf_counter_ns). Excludes tracing, rendering and animation.'
};

