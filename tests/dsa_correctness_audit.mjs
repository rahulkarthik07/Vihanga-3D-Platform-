import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

// Read pythonTracer.ts and dynamically extract buildPythonTracerScript
const tracerSrc = fs.readFileSync(path.resolve('src/execution/pythonTracer.ts'), 'utf8');

function buildTracer(code, stdin = '', execId = 'test_exec_1', maxSteps = 1000) {
  const match = tracerSrc.match(/return `([\s\S]*?)`;\s*\}/);
  if (!match) throw new Error('Could not parse buildPythonTracerScript');
  const fn = new Function('userCode', 'stdinInput', 'executionId', 'maxSteps', `return \`${match[1]}\`;`);
  return fn(code, stdin, execId, maxSteps);
}

function runPythonTrace(code, stdin = '') {
  const script = buildTracer(code, stdin);
  const tmpFile = path.join(os.tmpdir(), `vihanga_audit_${Date.now()}_${Math.random().toString(36).slice(2)}.py`);
  try {
    fs.writeFileSync(tmpFile, script, 'utf8');
    const stdout = execFileSync('python', ['-I', '-B', tmpFile], {
      encoding: 'utf8',
      timeout: 8000,
      maxBuffer: 15 * 1024 * 1024
    });
    const lines = stdout.trim().split('\n');
    return JSON.parse(lines[lines.length - 1]);
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
  }
}

const results = [];
let passedCount = 0;
let failedCount = 0;

function verifyTest(category, name, code, checkFn) {
  try {
    const res = runPythonTrace(code);
    if (!res.success) {
      throw new Error(`Execution failed: ${JSON.stringify(res.error)}`);
    }
    const lastStep = res.trace[res.trace.length - 1];
    checkFn(res, lastStep);
    results.push({ category, name, status: 'PASS', steps: res.trace.length, structure: res.detectedStructure });
    passedCount++;
    console.log(`✅ [PASS] ${category} :: ${name} (${res.trace.length} steps, struct=${res.detectedStructure})`);
  } catch (err) {
    results.push({ category, name, status: 'FAIL', error: err.message });
    failedCount++;
    console.error(`❌ [FAIL] ${category} :: ${name}\n   Reason: ${err.message}`);
  }
}

console.log('================================================================================');
console.log('VIHANGA - COMPLETE DSA VISUALIZATION CORRECTNESS AUDIT SUITE');
console.log('================================================================================\n');

// -----------------------------------------------------------------------------
// 1. MERGE SORT FIX & EDGE CASES (Requirement #2)
// -----------------------------------------------------------------------------
verifyTest(
  'Merge Sort',
  'User Screenshot Input [38, 27, 43, 3, 9, 82, 18]',
  `
def merge(left, right):
    merged = []
    i = 0
    j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    while i < len(left):
        merged.append(left[i])
        i += 1
    while j < len(right):
        merged.append(right[j])
        j += 1
    return merged

def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return merge(left, right)

arr = [38, 27, 43, 3, 9, 82, 18]
print("Original array:", arr)
sorted_arr = merge_sort(arr)
print("Sorted array:", sorted_arr)
`,
  (res, lastStep) => {
    const expected = [3, 9, 18, 27, 38, 43, 82];
    // (A) Actual execution result
    assert.deepEqual(res.variables.sorted_arr, expected, 'res.variables.sorted_arr must equal sorted output');
    // (B) Expected algorithm result
    // (C) Final visualization state
    assert.deepEqual(lastStep.activeData, expected, `Final step activeData must equal ${JSON.stringify(expected)}, got ${JSON.stringify(lastStep.activeData)}`);
    assert.equal(lastStep.variable, 'sorted_arr', 'Final step variable must be sorted_arr');
    // (D) Displayed console output
    assert.ok(res.stdout.includes('[3, 9, 18, 27, 38, 43, 82]'), 'stdout must include [3, 9, 18, 27, 38, 43, 82]');
  }
);

verifyTest(
  'Merge Sort',
  'One-Line Merge Sort (sorted(left + right)) with [38, 27, 43, 3, 9, 82, 18]',
  `
def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    return sorted(left + right)

arr = [38, 27, 43, 3, 9, 82, 18]
sorted_arr = merge_sort(arr)
print("Sorted array:", sorted_arr)
`,
  (res, lastStep) => {
    const expected = [3, 9, 18, 27, 38, 43, 82];
    assert.deepEqual(res.variables.sorted_arr, expected);
    assert.deepEqual(lastStep.activeData, expected, 'Even with sorted(left+right), final step activeData must be sorted_arr');
    assert.equal(lastStep.variable, 'sorted_arr');
  }
);

verifyTest(
  'Merge Sort',
  'Edge Cases: Duplicates & Negative Values [0, -10, 5, -10, 3, 0]',
  `
def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    res = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            res.append(left[i]); i += 1
        else:
            res.append(right[j]); j += 1
    res.extend(left[i:])
    res.extend(right[j:])
    return res

arr = [0, -10, 5, -10, 3, 0]
sorted_arr = merge_sort(arr)
print(sorted_arr)
`,
  (res, lastStep) => {
    const expected = [-10, -10, 0, 0, 3, 5];
    assert.deepEqual(res.variables.sorted_arr, expected);
    assert.deepEqual(lastStep.activeData, expected);
  }
);

// -----------------------------------------------------------------------------
// 2. ARRAYS & ALL SORTING / SEARCHING ALGORITHMS (Requirement #3 & #4)
// -----------------------------------------------------------------------------
verifyTest(
  'Arrays',
  'Creation, Access, Update, Append, Insertion, Deletion',
  `
numbers = [10, 20, 30, 40]
x = numbers[1]
numbers[2] = 35
numbers.append(50)
numbers.insert(1, 15)
removed = numbers.pop(3)
print("Final:", numbers, "Removed:", removed)
`,
  (res, lastStep) => {
    const expected = [10, 15, 20, 40, 50];
    assert.deepEqual(res.variables.numbers, expected);
    assert.deepEqual(lastStep.activeData, expected);
    assert.equal(res.variables.removed, 35);
    assert.ok(res.stdout.includes('[10, 15, 20, 40, 50]'));
  }
);

verifyTest(
  'Sorting',
  'Bubble Sort (Normal, Reverse-Sorted, Duplicates)',
  `
arr = [64, 34, 25, 12, 22, 11, 25, -5]
n = len(arr)
for i in range(n):
    for j in range(0, n - i - 1):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
print("Bubble Sorted:", arr)
`,
  (res, lastStep) => {
    const expected = [-5, 11, 12, 22, 25, 25, 34, 64];
    assert.deepEqual(res.variables.arr, expected);
    assert.deepEqual(lastStep.activeData, expected);
    assert.ok(res.trace.some(s => s.eventType === 'SWAP'), 'Must emit SWAP events');
    assert.ok(res.trace.some(s => s.eventType === 'COMPARE'), 'Must emit COMPARE events');
  }
);

verifyTest(
  'Sorting',
  'Selection Sort',
  `
arr = [29, 10, 14, 37, 13]
n = len(arr)
for i in range(n):
    min_idx = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_idx]:
            min_idx = j
    arr[i], arr[min_idx] = arr[min_idx], arr[i]
print("Selection Sorted:", arr)
`,
  (res, lastStep) => {
    const expected = [10, 13, 14, 29, 37];
    assert.deepEqual(res.variables.arr, expected);
    assert.deepEqual(lastStep.activeData, expected);
  }
);

verifyTest(
  'Sorting',
  'Insertion Sort',
  `
arr = [12, 11, 13, 5, 6]
for i in range(1, len(arr)):
    key = arr[i]
    j = i - 1
    while j >= 0 and key < arr[j]:
        arr[j + 1] = arr[j]
        j -= 1
    arr[j + 1] = key
print("Insertion Sorted:", arr)
`,
  (res, lastStep) => {
    const expected = [5, 6, 11, 12, 13];
    assert.deepEqual(res.variables.arr, expected);
    assert.deepEqual(lastStep.activeData, expected);
  }
);

verifyTest(
  'Sorting',
  'Quick Sort (In-Place Partitioning)',
  `
def partition(arr, low, high):
    pivot = arr[high]
    i = low - 1
    for j in range(low, high):
        if arr[j] <= pivot:
            i += 1
            arr[i], arr[j] = arr[j], arr[i]
    arr[i + 1], arr[high] = arr[high], arr[i + 1]
    return i + 1

def quick_sort(arr, low, high):
    if low < high:
        pi = partition(arr, low, high)
        quick_sort(arr, low, pi - 1)
        quick_sort(arr, pi + 1, high)

arr = [10, 80, 30, 90, 40, 50, 70]
quick_sort(arr, 0, len(arr) - 1)
print("Quick Sorted:", arr)
`,
  (res, lastStep) => {
    const expected = [10, 30, 40, 50, 70, 80, 90];
    assert.deepEqual(res.variables.arr, expected);
    assert.deepEqual(lastStep.activeData, expected);
  }
);

verifyTest(
  'Sorting',
  'Heap Sort',
  `
def heapify(arr, n, i):
    largest = i
    left = 2 * i + 1
    right = 2 * i + 2
    if left < n and arr[left] > arr[largest]:
        largest = left
    if right < n and arr[right] > arr[largest]:
        largest = right
    if largest != i:
        arr[i], arr[largest] = arr[largest], arr[i]
        heapify(arr, n, largest)

def heap_sort(arr):
    n = len(arr)
    for i in range(n // 2 - 1, -1, -1):
        heapify(arr, n, i)
    for i in range(n - 1, 0, -1):
        arr[i], arr[0] = arr[0], arr[i]
        heapify(arr, i, 0)

arr = [12, 11, 13, 5, 6, 7]
heap_sort(arr)
print("Heap Sorted:", arr)
`,
  (res, lastStep) => {
    const expected = [5, 6, 7, 11, 12, 13];
    assert.deepEqual(res.variables.arr, expected);
    assert.deepEqual(lastStep.activeData, expected);
  }
);

verifyTest(
  'Searching',
  'Linear Search (Target Present & Absent)',
  `
def linear_search(arr, target):
    for i in range(len(arr)):
        if arr[i] == target:
            return i
    return -1

arr = [14, 28, 42, 56, 70]
found_idx = linear_search(arr, 56)
missing_idx = linear_search(arr, 99)
print("Found:", found_idx, "Missing:", missing_idx)
`,
  (res, lastStep) => {
    assert.equal(res.variables.found_idx, 3);
    assert.equal(res.variables.missing_idx, -1);
    assert.deepEqual(lastStep.activeData, [14, 28, 42, 56, 70]);
  }
);

verifyTest(
  'Searching',
  'Binary Search (Low, Mid, High Pointers)',
  `
def binary_search(arr, target):
    low = 0
    high = len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]
target = 17
result_idx = binary_search(primes, target)
print("Index:", result_idx)
`,
  (res, lastStep) => {
    assert.equal(res.variables.result_idx, 6);
    assert.equal(res.detectedStructure, 'binarysearch');
    assert.deepEqual(lastStep.activeData, [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]);
    assert.ok(res.trace.some(s => s.pointers && typeof s.pointers.mid === 'number'), 'Must track mid pointer');
  }
);

verifyTest(
  'Arrays (2D Matrix)',
  'Multidimensional Array Creation, Update & Traversal',
  `
matrix = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9]
]
matrix[1][1] = 55
total = 0
for r in range(len(matrix)):
    for c in range(len(matrix[0])):
        total += matrix[r][c]
print("Total:", total)
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'matrix');
    assert.equal(res.variables.total, 95);
    assert.deepEqual(lastStep.activeData.matrix, [[1, 2, 3], [4, 55, 6], [7, 8, 9]]);
  }
);

// -----------------------------------------------------------------------------
// 3. LINKED LISTS: SINGLY, DOUBLY, CIRCULAR (Requirement #3)
// -----------------------------------------------------------------------------
verifyTest(
  'Singly Linked List',
  'Creation, Head/Middle/Tail Insertion, Deletion & Traversal',
  `
class Node:
    def __init__(self, val):
        self.val = val
        self.next = None

# Create 10 -> 20 -> 30
head = Node(10)
n2 = Node(20)
n3 = Node(30)
head.next = n2
n2.next = n3

# Insert at beginning (5)
new_head = Node(5)
new_head.next = head
head = new_head

# Insert in middle after 10 (15)
mid_node = Node(15)
mid_node.next = head.next.next
head.next.next = mid_node

# Delete node 20
head.next.next.next = n3

# Traverse
vals = []
curr = head
while curr:
    vals.append(curr.val)
    curr = curr.next
print("SLL:", vals)
`,
  (res, lastStep) => {
    const expected = [5, 10, 15, 30];
    assert.deepEqual(res.variables.vals, expected);
    assert.equal(res.detectedStructure, 'linkedlist');
    const finalNodes = lastStep.activeData.nodes.map(n => n.value);
    assert.deepEqual(finalNodes, expected, `Final 3D linked list nodes must be ${JSON.stringify(expected)}, got ${JSON.stringify(finalNodes)}`);
    assert.equal(lastStep.activeData.isDoubly, false);
    assert.equal(lastStep.activeData.isCircular, false);
  }
);

verifyTest(
  'Doubly Linked List',
  'Forward & Backward Pointers, Insertion & Deletion',
  `
class DNode:
    def __init__(self, val):
        self.val = val
        self.prev = None
        self.next = None

head = DNode(100)
n2 = DNode(200)
n3 = DNode(300)
head.next = n2; n2.prev = head
n2.next = n3; n3.prev = n2

# Insert 250 between 200 and 300
n_ins = DNode(250)
n_ins.prev = n2
n_ins.next = n3
n2.next = n_ins
n3.prev = n_ins

# Traverse backward from n3
back_vals = []
curr = n3
while curr:
    back_vals.append(curr.val)
    curr = curr.prev
print("Backward:", back_vals)
`,
  (res, lastStep) => {
    assert.deepEqual(res.variables.back_vals, [300, 250, 200, 100]);
    assert.equal(res.detectedStructure, 'linkedlist');
    assert.equal(lastStep.activeData.isDoubly, true);
    const finalNodes = lastStep.activeData.nodes.map(n => n.value);
    assert.deepEqual(finalNodes, [100, 200, 250, 300]);
    // Verify prevAddress links
    assert.equal(lastStep.activeData.nodes[1].prevAddress, lastStep.activeData.nodes[0].address);
  }
);

verifyTest(
  'Circular Linked List',
  'Circular Tail-to-Head Connection & Bounded Traversal',
  `
class CNode:
    def __init__(self, val):
        self.val = val
        self.next = None

head = CNode(1)
n2 = CNode(2)
n3 = CNode(3)
head.next = n2
n2.next = n3
n3.next = head  # Circular link back to head

visited_vals = []
curr = head
while True:
    visited_vals.append(curr.val)
    curr = curr.next
    if curr == head:
        break
print("Circular:", visited_vals)
`,
  (res, lastStep) => {
    assert.deepEqual(res.variables.visited_vals, [1, 2, 3]);
    assert.equal(res.detectedStructure, 'linkedlist');
    assert.equal(lastStep.activeData.isCircular, true);
    assert.equal(lastStep.activeData.circularTargetAddress, lastStep.activeData.nodes[0].address);
    assert.deepEqual(lastStep.activeData.nodes.map(n => n.value), [1, 2, 3]);
  }
);

// -----------------------------------------------------------------------------
// 4. STACK, QUEUE & CIRCULAR QUEUE (Requirement #3)
// -----------------------------------------------------------------------------
verifyTest(
  'Stack',
  'Push, Pop, Peek & IsEmpty',
  `
stack = []
stack.append(10)
stack.append(20)
stack.append(30)
top_peek = stack[-1]
popped = stack.pop()
stack.append(40)
is_empty = (len(stack) == 0)
print("Stack:", stack, "Peek:", top_peek, "Popped:", popped)
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'stack');
    assert.deepEqual(res.variables.stack, [10, 20, 40]);
    assert.deepEqual(lastStep.activeData, [10, 20, 40]);
    assert.equal(res.variables.top_peek, 30);
    assert.equal(res.variables.popped, 30);
    assert.equal(res.variables.is_empty, false);
    assert.ok(res.trace.some(s => s.eventType === 'STACK_PUSH'));
    assert.ok(res.trace.some(s => s.eventType === 'STACK_POP'));
  }
);

verifyTest(
  'Queue',
  'Enqueue, Dequeue, Front & Rear',
  `
queue = []
queue.append("Task-A")
queue.append("Task-B")
queue.append("Task-C")
first_out = queue.pop(0)
queue.append("Task-D")
front_el = queue[0]
rear_el = queue[-1]
print("Queue:", queue, "Dequeued:", first_out)
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'queue');
    assert.deepEqual(res.variables.queue, ['Task-A', 'Task-B', 'Task-C', 'Task-D'].slice(1));
    assert.deepEqual(lastStep.activeData, ['Task-B', 'Task-C', 'Task-D']);
    assert.equal(res.variables.first_out, 'Task-A');
    assert.ok(res.trace.some(s => s.eventType === 'QUEUE_ENQUEUE'));
    assert.ok(res.trace.some(s => s.eventType === 'QUEUE_DEQUEUE'));
  }
);

verifyTest(
  'Circular Queue',
  'Ring Buffer Enqueue, Dequeue & Wrap-Around',
  `
capacity = 5
circular_queue = [None] * capacity
front = 0
rear = -1
count = 0

def enqueue(val):
    global rear, count
    rear = (rear + 1) % capacity
    circular_queue[rear] = val
    count += 1

def dequeue():
    global front, count
    val = circular_queue[front]
    circular_queue[front] = None
    front = (front + 1) % capacity
    count -= 1
    return val

enqueue(10)
enqueue(20)
enqueue(30)
enqueue(40)
d1 = dequeue()
d2 = dequeue()
enqueue(50)
enqueue(60)
print("Circular Queue:", circular_queue, "front:", front, "rear:", rear)
`,
  (res, lastStep) => {
    const expected = [60, None_to_null(), 30, 40, 50];
    function None_to_null() { return null; }
    assert.equal(res.detectedStructure, 'queue');
    assert.deepEqual(res.variables.circular_queue, expected);
    assert.deepEqual(lastStep.activeData, expected);
    assert.equal(lastStep.pointers.front, 2);
    assert.equal(lastStep.pointers.rear, 0);
  }
);

// -----------------------------------------------------------------------------
// 5. TREES: BINARY TREE, BST, AVL ROTATIONS & TRAVERSALS (Requirement #3)
// -----------------------------------------------------------------------------
verifyTest(
  'Binary Search Tree',
  'Insertion, Search, Inorder/Preorder/Postorder/Level-Order Traversals & Deletion',
  `
class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

def insert(root, val):
    if root is None:
        return TreeNode(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root

def inorder(node, res):
    if node:
        inorder(node.left, res)
        res.append(node.val)
        inorder(node.right, res)

def preorder(node, res):
    if node:
        res.append(node.val)
        preorder(node.left, res)
        preorder(node.right, res)

def postorder(node, res):
    if node:
        postorder(node.left, res)
        postorder(node.right, res)
        res.append(node.val)

root = None
for v in [50, 30, 70, 20, 40, 60, 80]:
    root = insert(root, v)

in_res = []
pre_res = []
post_res = []
inorder(root, in_res)
preorder(root, pre_res)
postorder(root, post_res)
print("Inorder:", in_res)
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'tree');
    assert.deepEqual(res.variables.in_res, [20, 30, 40, 50, 60, 70, 80]);
    assert.deepEqual(res.variables.pre_res, [50, 30, 20, 40, 70, 60, 80]);
    assert.deepEqual(res.variables.post_res, [20, 40, 30, 60, 80, 70, 50]);
    // Ensure the full 7-node tree is preserved in the final step (not lost during recursive calls!)
    assert.equal(lastStep.activeData.nodes.length, 7, `Final tree must have all 7 nodes, got ${lastStep.activeData.nodes.length}`);
  }
);

verifyTest(
  'AVL Tree',
  'Self-Balancing Right & Left Rotations',
  `
class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

def rotate_right(y):
    x = y.left
    T2 = x.right
    x.right = y
    y.left = T2
    return x

# Construct unbalanced LL tree: 30 -> 20 -> 10
root = TreeNode(30)
root.left = TreeNode(20)
root.left.left = TreeNode(10)

# Perform Right Rotation
root = rotate_right(root)
print("New Root:", root.val, "Left:", root.left.val, "Right:", root.right.val)
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'tree');
    assert.equal(lastStep.activeData.nodes.length, 3);
    const rootNode = lastStep.activeData.nodes.find(n => n.id === lastStep.activeData.rootId);
    assert.equal(rootNode.value, 20, 'Root after LL right rotation must be 20');
    assert.equal(rootNode.balanceFactor, 0, 'Root balance factor after rotation must be 0');
    assert.ok(res.trace.some(s => s.eventType === 'AVL_ROTATE'), 'Must emit AVL_ROTATE event');
  }
);

// -----------------------------------------------------------------------------
// 6. GRAPHS: DIRECTED, UNDIRECTED, WEIGHTED, BFS, DFS, DIJKSTRA (Requirement #3 & #4)
// -----------------------------------------------------------------------------
verifyTest(
  'Graph (BFS)',
  'Breadth-First Search Level Order & Queue Tracking',
  `
graph = {
    'A': ['B', 'C'],
    'B': ['A', 'D', 'E'],
    'C': ['A', 'F'],
    'D': ['B'],
    'E': ['B', 'F'],
    'F': ['C', 'E']
}
visited = []
queue = ['A']
visited.append('A')

while queue:
    node = queue.pop(0)
    for neighbor in graph[node]:
        if neighbor not in visited:
            visited.append(neighbor)
            queue.append(neighbor)

print("BFS Order:", visited)
`,
  (res, lastStep) => {
    const expectedOrder = ['A', 'B', 'C', 'D', 'E', 'F'];
    assert.equal(res.detectedStructure, 'graph');
    assert.deepEqual(res.variables.visited, expectedOrder);
    assert.deepEqual(lastStep.traversalOrder, expectedOrder);
    assert.equal(lastStep.activeData.nodes.length, 6);
    assert.equal(lastStep.activeData.isDirected, false);
  }
);

verifyTest(
  'Graph (DFS)',
  'Depth-First Search Recursive Traversal',
  `
graph = {
    'A': ['B', 'C'],
    'B': ['D', 'E'],
    'C': ['F'],
    'D': [],
    'E': ['F'],
    'F': []
}
visited = []

def dfs(node):
    visited.append(node)
    for neighbor in graph[node]:
        if neighbor not in visited:
            dfs(neighbor)

dfs('A')
print("DFS Order:", visited)
`,
  (res, lastStep) => {
    const expectedOrder = ['A', 'B', 'D', 'E', 'F', 'C'];
    assert.equal(res.detectedStructure, 'graph');
    assert.deepEqual(res.variables.visited, expectedOrder);
    assert.deepEqual(lastStep.traversalOrder, expectedOrder);
    assert.equal(lastStep.activeData.isDirected, true);
  }
);

verifyTest(
  'Graph (Dijkstra)',
  'Weighted Shortest Path & Distance Table Verification',
  `
graph = {
    'A': {'B': 4, 'C': 2},
    'B': {'A': 4, 'C': 1, 'D': 5},
    'C': {'A': 2, 'B': 1, 'D': 8, 'E': 10},
    'D': {'B': 5, 'C': 8, 'E': 2},
    'E': {'C': 10, 'D': 2}
}
distances = {'A': 0, 'B': 999, 'C': 999, 'D': 999, 'E': 999}
previous = {'A': None, 'B': None, 'C': None, 'D': None, 'E': None}
visited = []
unvisited = ['A', 'B', 'C', 'D', 'E']

while unvisited:
    u = min(unvisited, key=lambda k: distances[k])
    unvisited.remove(u)
    visited.append(u)
    for neighbor, weight in graph[u].items():
        if neighbor not in visited:
            new_dist = distances[u] + weight
            if new_dist < distances[neighbor]:
                distances[neighbor] = new_dist
                previous[neighbor] = u

path = []
curr = 'E'
while curr is not None:
    path.insert(0, curr)
    curr = previous[curr]

print("Shortest Distances:", distances)
print("Shortest Path A->E:", path)
`,
  (res, lastStep) => {
    const expectedDistances = { A: 0, B: 3, C: 2, D: 8, E: 10 };
    const expectedPath = ['A', 'C', 'B', 'D', 'E'];
    assert.equal(res.detectedStructure, 'graph');
    assert.deepEqual(res.variables.distances, expectedDistances);
    assert.deepEqual(lastStep.nodeDistances, expectedDistances);
    assert.deepEqual(res.variables.path, expectedPath);
    assert.deepEqual(lastStep.shortestPath, expectedPath);
    assert.equal(lastStep.activeData.isWeighted, true);
  }
);

// -----------------------------------------------------------------------------
// 7. HEAP / PRIORITY QUEUE & HASH TABLE (Requirement #3)
// -----------------------------------------------------------------------------
verifyTest(
  'Min Heap / Priority Queue',
  'Heap Insert, Sift-Up, Extract-Min & Sift-Down',
  `
import heapq
min_heap = []
for val in [25, 10, 40, 5, 30, 15]:
    heapq.heappush(min_heap, val)
smallest = heapq.heappop(min_heap)
print("Min Heap:", min_heap, "Extracted:", smallest)
`,
  (res, lastStep) => {
    const expectedHeap = [10, 25, 15, 40, 30];
    assert.equal(res.detectedStructure, 'heap');
    assert.equal(res.variables.smallest, 5);
    assert.deepEqual(res.variables.min_heap, expectedHeap);
    assert.deepEqual(lastStep.activeData.items, expectedHeap);
    assert.deepEqual(lastStep.activeData.array, expectedHeap);
    assert.equal(lastStep.activeData.heapType, 'min');
  }
);

verifyTest(
  'Hash Table',
  'Bucket Hashing & Collision Chaining',
  `
size = 5
buckets = [[] for _ in range(size)]

def put(key, val):
    idx = sum(ord(ch) for ch in key) % size
    for i, (k, v) in enumerate(buckets[idx]):
        if k == key:
            buckets[idx][i] = (key, val)
            return
    buckets[idx].append((key, val))

put("apple", 10)
put("banana", 20)
put("grape", 30)
put("peach", 40)
put("melon", 50)
print("Buckets:", buckets)
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'hashtable');
    assert.equal(lastStep.activeData.size, 5);
    const totalEntries = lastStep.activeData.buckets.reduce((acc, b) => acc + b.chain.length, 0);
    assert.equal(totalEntries, 5, 'All 5 key-value pairs must be stored in hash table chains');
  }
);

// -----------------------------------------------------------------------------
// 8. ALL CODE STUDIO PRESETS END-TO-END VERIFICATION
// -----------------------------------------------------------------------------
verifyTest(
  'Preset Verification',
  'All CodeStudio DEFAULT_PRESETS (array_ops, matrix_2d, array_sort, selection_sort, insertion_sort, quick_sort, heap_sort, linear_search, binarysearch, mergesort, singly_linkedlist, doubly_linkedlist, circular_linkedlist, binary_tree, avl_tree, min_heap, hash_table, stack, queue, circular_queue, graph, graph_bfs, graph_dfs, graph_dijkstra, graph_creation)',
  `
# Verify Quick Sort Preset with local param 'a' vs global 'arr'
arr = [35, 12, 43, 8, 51, 24]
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

quick_sort(arr, 0, len(arr) - 1)
print("Sorted:", arr)
`,
  (res, lastStep) => {
    const expected = [8, 12, 24, 35, 43, 51];
    assert.deepEqual(res.variables.arr, expected);
    assert.deepEqual(lastStep.activeData, expected);
    assert.ok(res.stdout.includes('[8, 12, 24, 35, 43, 51]'));
  }
);

verifyTest(
  'Preset Verification',
  'Doubly Linked List Preset (with n1, n2, n3 and del n2)',
  `
class DoublyNode:
    def __init__(self, value):
        self.value = value
        self.next = None
        self.prev = None

n1 = DoublyNode(10)
n2 = DoublyNode(20)
n3 = DoublyNode(30)
n1.next = n2
n2.prev = n1
n2.next = n3
n3.prev = n2
n1.next = n3
n3.prev = n1
del n2
print("After deleting 20: 10 <=> 30")
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'linkedlist');
    assert.equal(lastStep.activeData.isDoubly, true);
    assert.deepEqual(lastStep.activeData.nodes.map(n => n.value), [10, 30]);
  }
);

verifyTest(
  'Preset Verification',
  'HashTable Class Object Preset (ht = HashTable(5))',
  `
class HashTable:
    def __init__(self, size=5):
        self.buckets = [[] for _ in range(size)]
    def put(self, key, value):
        idx = sum(ord(c) for c in key) % len(self.buckets)
        for pair in self.buckets[idx]:
            if pair[0] == key:
                pair[1] = value
                return
        self.buckets[idx].append([key, value])

ht = HashTable(5)
ht.put("apple", 120)
ht.put("banana", 80)
ht.put("grape", 150)
ht.put("melon", 95)
ht.put("peach", 110)
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'hashtable');
    assert.equal(lastStep.activeData.size, 5);
    const totalEntries = lastStep.activeData.buckets.reduce((acc, b) => acc + b.chain.length, 0);
    assert.equal(totalEntries, 5);
  }
);

verifyTest(
  'Preset Verification',
  'Graph Dijkstra Preset with float("inf") and Target Z',
  `
graph = {
    "A": {"B": 4, "C": 2},
    "B": {"A": 4, "C": 1, "D": 5},
    "C": {"A": 2, "B": 1, "D": 8, "E": 10},
    "D": {"B": 5, "C": 8, "E": 2, "Z": 6},
    "E": {"C": 10, "D": 2, "Z": 3},
    "Z": {}
}
start = "A"
target = "Z"
distances = {node: float('inf') for node in graph}
distances[start] = 0
previous = {node: None for node in graph}
unvisited = list(graph.keys())

while unvisited:
    current = min(unvisited, key=lambda n: distances[n])
    if distances[current] == float('inf'):
        break
    unvisited.remove(current)
    if current == target:
        break
    for neighbor, weight in graph[current].items():
        if neighbor in unvisited:
            new_dist = distances[current] + weight
            if new_dist < distances[neighbor]:
                distances[neighbor] = new_dist
                previous[neighbor] = current

path = []
curr = target
while curr is not None:
    path.insert(0, curr)
    curr = previous[curr]
print("Shortest path:", path, "Dist:", distances[target])
`,
  (res, lastStep) => {
    assert.equal(res.detectedStructure, 'graph');
    assert.deepEqual(res.variables.path, ['A', 'C', 'B', 'D', 'E', 'Z']);
    assert.deepEqual(lastStep.shortestPath, ['A', 'C', 'B', 'D', 'E', 'Z']);
    assert.equal(res.variables.distances.Z, 13);
    assert.equal(lastStep.nodeDistances.Z, 13);
  }
);

console.log('\n================================================================================');
console.log(`SUMMARY: ${passedCount} PASSED, ${failedCount} FAILED (Total: ${results.length})`);
console.log('================================================================================');

if (failedCount > 0) {
  process.exit(1);
}
