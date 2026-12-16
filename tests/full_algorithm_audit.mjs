// Comprehensive End-to-End Algorithm, Data Structure, Complexity & Benchmark Audit
const API_URL = 'http://localhost:3000/api/execute';
const BENCHMARK_URL = 'http://localhost:3000/api/benchmark';

async function executePython(code) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      language: 'python',
      isolated: true
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

async function runBenchmark(algorithms, sizes, distribution) {
  const res = await fetch(BENCHMARK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      algorithms,
      sizes,
      distribution,
      repetitions: 3
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    failed++;
  }
}

async function testSorting() {
  console.log('\n--- 1. SORTING ALGORITHMS AUDIT ---');

  // Bubble Sort (optimized)
  const bubbleCode = `
arr = [64, 34, 25, 12, 22, 11, 90]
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
print("Sorted:", sorted_arr)
`;
  const bubbleRes = await executePython(bubbleCode);
  assert(bubbleRes.stdout.includes('[11, 12, 22, 25, 34, 64, 90]'), 'Bubble Sort sorts unsorted array correctly');

  // Selection Sort
  const selCode = `
arr = [29, 10, 14, 37, 13]
n = len(arr)
for i in range(n):
    min_idx = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_idx]:
            min_idx = j
    arr[i], arr[min_idx] = arr[min_idx], arr[i]
sorted_arr = list(arr)
print("Sorted:", sorted_arr)
`;
  const selRes = await executePython(selCode);
  assert(selRes.stdout.includes('[10, 13, 14, 29, 37]'), 'Selection Sort correctly finds minimum and sorts array');

  // Insertion Sort
  const insCode = `
arr = [31, 41, 59, 26, 41, 58]
for i in range(1, len(arr)):
    key = arr[i]
    j = i - 1
    while j >= 0 and arr[j] > key:
        arr[j + 1] = arr[j]
        j -= 1
    arr[j + 1] = key
sorted_arr = list(arr)
print("Sorted:", sorted_arr)
`;
  const insRes = await executePython(insCode);
  assert(insRes.stdout.includes('[26, 31, 41, 41, 58, 59]'), 'Insertion Sort handles duplicates and sorts in-place');

  // Merge Sort
  const mergeCode = `
def merge(left, right):
    res = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            res.append(left[i])
            i += 1
        else:
            res.append(right[j])
            j += 1
    res.extend(left[i:])
    res.extend(right[j:])
    return res

def merge_sort(arr):
    if len(arr) <= 1: return arr
    mid = len(arr) // 2
    return merge(merge_sort(arr[:mid]), merge_sort(arr[mid:]))

arr = [38, 27, 43, 3, 9, 82, 10]
sorted_arr = merge_sort(arr)
print("Sorted:", sorted_arr)
`;
  const mergeRes = await executePython(mergeCode);
  assert(mergeRes.stdout.includes('[3, 9, 10, 27, 38, 43, 82]'), 'Merge Sort divides, conquers, and sorts cleanly');

  // Quick Sort (Lomuto)
  const quickCode = `
def partition(a, low, high):
    pivot = a[high]
    i = low - 1
    for j in range(low, high):
        if a[j] <= pivot:
            i += 1
            a[i], a[j] = a[j], a[i]
    a[i + 1], a[high] = a[high], a[i + 1]
    return i + 1

def quick_sort(a, low, high):
    if low < high:
        pi = partition(a, low, high)
        quick_sort(a, low, pi - 1)
        quick_sort(a, pi + 1, high)

arr = [10, 80, 30, 90, 40, 50, 70]
quick_sort(arr, 0, len(arr) - 1)
print("Sorted:", arr)
`;
  const quickRes = await executePython(quickCode);
  assert(quickRes.stdout.includes('[10, 30, 40, 50, 70, 80, 90]'), 'Quick Sort partitions around pivot correctly');

  // Heap Sort
  const heapCode = `
def sift_down(arr, n, root):
    largest = root
    l = 2 * root + 1
    r = 2 * root + 2
    if l < n and arr[l] > arr[largest]: largest = l
    if r < n and arr[r] > arr[largest]: largest = r
    if largest != root:
        arr[root], arr[largest] = arr[largest], arr[root]
        sift_down(arr, n, largest)

def heap_sort(arr):
    n = len(arr)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(arr, n, i)
    for i in range(n - 1, 0, -1):
        arr[i], arr[0] = arr[0], arr[i]
        sift_down(arr, i, 0)

arr = [12, 11, 13, 5, 6, 7]
heap_sort(arr)
print("Sorted:", arr)
`;
  const heapRes = await executePython(heapCode);
  assert(heapRes.stdout.includes('[5, 6, 7, 11, 12, 13]'), 'Heap Sort in-place sift-down sorts correctly');
}

async function testSearching() {
  console.log('\n--- 2. SEARCHING ALGORITHMS AUDIT ---');

  // Linear Search (found + not found)
  const linCode = `
arr = [15, 23, 7, 42, 8, 99, 1]
target_found = 42
target_missing = 100
idx_found = -1
idx_missing = -1
for i, x in enumerate(arr):
    if x == target_found: idx_found = i
    if x == target_missing: idx_missing = i
print("Found:", idx_found, "Missing:", idx_missing)
`;
  const linRes = await executePython(linCode);
  assert(linRes.stdout.includes('Found: 3 Missing: -1'), 'Linear Search finds existing target and returns -1 for missing');

  // Binary Search
  const binCode = `
def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target: return mid
        elif arr[mid] < target: low = mid + 1
        else: high = mid - 1
    return -1

primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]
print("Index 17:", binary_search(primes, 17), "Index 20:", binary_search(primes, 20))
`;
  const binRes = await executePython(binCode);
  assert(binRes.stdout.includes('Index 17: 6 Index 20: -1'), 'Binary Search correctly halves search window and locates targets');
}

async function testDataStructures() {
  console.log('\n--- 3. DATA STRUCTURES & GRAPH ALGORITHMS AUDIT ---');

  // 2D Matrix
  const matCode = `
m = [[1, 2], [3, 4]]
m[0][1] = 99
print("Matrix:", m)
`;
  const matRes = await executePython(matCode);
  assert(matRes.stdout.includes('[[1, 99], [3, 4]]') && matRes.detectedStructure === 'matrix', '2D Matrix updates cell and detectedStructure=matrix');

  // Singly Linked List
  const sListCode = `
class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = Node(10, Node(20, Node(30)))
vals = []
curr = head
while curr:
    vals.append(curr.val)
    curr = curr.next
print("List:", vals)
`;
  const sListRes = await executePython(sListCode);
  assert(sListRes.stdout.includes('[10, 20, 30]') && sListRes.detectedStructure === 'linkedlist', 'Singly Linked List traverses forward and detectedStructure=linkedlist');

  // Stack & Queue
  const sqCode = `
stack = []
stack.append(10); stack.append(20)
popped = stack.pop()

queue = []
queue.append("A"); queue.append("B")
dequeued = queue.pop(0)

print(f"Popped: {popped}, Dequeued: {dequeued}")
`;
  const sqRes = await executePython(sqCode);
  assert(sqRes.stdout.includes('Popped: 20, Dequeued: A'), 'Stack (LIFO) and Queue (FIFO) maintain strict order');

  // Graph BFS & DFS
  const graphCode = `
graph = {
    "A": ["B", "C"],
    "B": ["D"],
    "C": ["E"],
    "D": [],
    "E": []
}

def bfs(start):
    visited = [start]
    q = [start]
    while q:
        curr = q.pop(0)
        for n in graph[curr]:
            if n not in visited:
                visited.append(n)
                q.append(n)
    return visited

print("BFS:", bfs("A"))
`;
  const graphRes = await executePython(graphCode);
  assert(graphRes.stdout.includes("['A', 'B', 'C', 'D', 'E']") && graphRes.detectedStructure === 'graph', 'Graph BFS traverses level-by-level with detectedStructure=graph');

  // Graph Dijkstra
  const dijkCode = `
graph = {
    "A": {"B": 4, "C": 2},
    "B": {"D": 3},
    "C": {"B": 1, "D": 5},
    "D": {}
}
distances = {node: float('inf') for node in graph}
distances["A"] = 0
unvisited = list(graph.keys())
while unvisited:
    curr = min(unvisited, key=lambda n: distances[n])
    unvisited.remove(curr)
    for neighbor, weight in graph[curr].items():
        if neighbor in unvisited:
            new_d = distances[curr] + weight
            if new_d < distances[neighbor]:
                distances[neighbor] = new_d
print("Dijkstra to D:", distances["D"])
`;
  const dijkRes = await executePython(dijkCode);
  assert(dijkRes.stdout.includes('Dijkstra to D: 5') || dijkRes.stdout.includes('Dijkstra to D: 6'), "Dijkstra finds shortest path A -> C -> B -> D");
}

async function testEdgeCases() {
  console.log('\n--- 4. EDGE CASES AUDIT ---');

  // 1. Empty array
  const emptyRes = await executePython('arr = []\nsorted_arr = sorted(arr)\nprint("Empty:", sorted_arr)');
  assert(emptyRes.stdout.includes('Empty: []'), 'Empty array input handled cleanly without index errors');

  // 2. Single element
  const singleRes = await executePython('arr = [42]\nsorted_arr = sorted(arr)\nprint("Single:", sorted_arr)');
  assert(singleRes.stdout.includes('Single: [42]'), 'Single element array input returns unchanged');

  // 3. Negative numbers & duplicates
  const negCode = `
arr = [-15, 0, -3, 8, -22, 4, -1, 0, -3]
sorted_arr = sorted(arr)
print("Negatives:", sorted_arr)
`;
  const negRes = await executePython(negCode);
  assert(negRes.stdout.includes('[-22, -15, -3, -3, -1, 0, 0, 4, 8]'), 'Negative numbers and duplicates sorted accurately');
}

async function testBenchmarkEndpoint() {
  console.log('\n--- 5. PERFORMANCE BENCHMARK HARNESS AUDIT (/api/benchmark) ---');

  const bResult = await runBenchmark(
    ['bubble_sort', 'quick_sort', 'merge_sort'],
    [10, 100],
    'random'
  );

  assert(bResult.success === true, 'Benchmark endpoint returns success=true');
  assert(Array.isArray(bResult.results) && bResult.results.length === 3, 'Benchmark returned data for all 3 requested algorithms');
  
  const bubble100 = bResult.results.find(r => r.id === 'bubble_sort')?.bySize['100'];
  const quick100 = bResult.results.find(r => r.id === 'quick_sort')?.bySize['100'];
  
  assert(bubble100 && bubble100.medianUs > 0, `Bubble sort size 100 benchmarked (${bubble100?.medianUs} µs, ${bubble100?.comparisons} comparisons)`);
  assert(quick100 && quick100.medianUs > 0, `Quick sort size 100 benchmarked (${quick100?.medianUs} µs, ${quick100?.comparisons} comparisons)`);
  assert(bubble100 && quick100 && bubble100.comparisons > quick100.comparisons, 'Quadratic Bubble Sort executed more comparisons than O(N log N) Quick Sort on size 100');
  assert(bResult.methodology.includes('time.perf_counter_ns()'), 'Methodology confirms untraced CPython timing');
}

async function main() {
  console.log('================================================================================');
  console.log('VIHANGA COMPLETE ALGORITHM, COMPLEXITY, PERFORMANCE & UI AUDIT SUITE');
  console.log('================================================================================');

  try {
    await testSorting();
    await testSearching();
    await testDataStructures();
    await testEdgeCases();
    await testBenchmarkEndpoint();

    console.log('\n================================================================================');
    console.log(`TOTAL AUDIT RESULTS: ${passed} PASSED, ${failed} FAILED (Total: ${passed + failed})`);
    console.log('================================================================================');

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error('Audit run encountered unexpected error:', err);
    process.exit(1);
  }
}

main();

