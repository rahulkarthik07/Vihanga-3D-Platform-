import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Editor } from '../components/Editor';
import { ThreeCanvas } from '../visualization/ThreeCanvas';
import { ExecutionControls } from '../components/ExecutionControls';
import { CurrentOperationPanel } from '../components/CurrentOperationPanel';
import { TimelineBar } from '../components/TimelineBar';
import { VariablesPanel } from '../components/VariablesPanel';
import { MemoryViewPanel } from '../components/MemoryViewPanel';
import { PracticeModePanel } from '../components/PracticeModePanel';
import { CodeFlowMapPanel } from '../components/CodeFlowMapPanel';
import { ComplexityPanel } from '../components/ComplexityPanel';
import { OutputPanel } from '../components/OutputPanel';
import { ErrorCard } from '../components/ErrorCard';
import { AITutorPanel } from '../components/AITutorPanel';
import { ResultPopup } from '../components/ResultPopup';
import { executeCodeAsync, generateSessionId, cancelActiveExecution } from '../execution/engine';
import { ExecutionSession } from '../types/events';
import { 
  Sparkles, 
  Terminal, 
  Cpu, 
  Database, 
  Target, 
  Bookmark, 
  History, 
  PanelLeftClose, 
  PanelLeftOpen, 
  ChevronDown, 
  ChevronUp, 
  Trash2, 
  Save,
  GitBranch
} from 'lucide-react';

interface CodeStudioPageProps {
  initialPreset?: string;
  language: 'python' | 'java';
  theme: string;
  initialShowAITutor?: boolean;
}

interface SavedSnippet {
  id: string;
  title: string;
  code: string;
  structure: string;
  savedAt: string;
}

interface ExecutionHistoryRecord {
  id: string;
  timestamp: string;
  structure: string;
  stepsCount: number;
  status: 'completed' | 'failed';
  codePreview: string;
  code: string;
}

const SNIPPETS_KEY = 'vihanga_saved_snippets_v2';
const HISTORY_KEY = 'vihanga_exec_history_v2';

export const DEFAULT_PRESETS: { [key: string]: string } = {
  custom: `# Vihanga Code Studio
# Write any Python code below and click 'Run Code'

a = 10
b = 20
print("Sum:", a + b)

for i in range(1, 4):
    print(f"Loop iteration {i}")
`,
  array_ops: `# 3D Array: Creation, Updates & Appends
# Watch individual 3D blocks and their index labels update!

numbers = [10, 20, 30]
numbers.append(40)
numbers[1] = 50
print(numbers)
`,
  matrix_2d: `# 3D Multidimensional Array (2D Matrix)
# Renders a 3D grid of [row][col] blocks and highlights active cell updates!

matrix = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9]
]

# Update diagonal elements in 2D matrix
for r in range(3):
    for c in range(3):
        if r == c:
            matrix[r][c] = matrix[r][c] * 10
            print(f"Updated diagonal cell [{r}][{c}] -> {matrix[r][c]}")

print("Final Matrix:", matrix)
`,
  array_sort: `# 3D Bubble Sort: Comparisons & Swaps
arr = [40, 10, 30, 20]
print("Unsorted:", arr)

n = len(arr)
for i in range(n):
    for j in range(0, n - i - 1):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
            print("Swapped:", arr)

print("Sorted:", arr)
`,
  selection_sort: `# 3D Selection Sort: Find Minimum & Swap
arr = [29, 10, 14, 37, 13]
n = len(arr)

for i in range(n):
    min_idx = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_idx]:
            min_idx = j
    if min_idx != i:
        arr[i], arr[min_idx] = arr[min_idx], arr[i]
        print(f"Pass {i}: swapped index {i} and {min_idx} -> {arr}")

print("Sorted:", arr)
`,
  insertion_sort: `# 3D Insertion Sort: Shift & Insert into Sorted Prefix
arr = [25, 17, 31, 13, 2]

for i in range(1, len(arr)):
    key = arr[i]
    j = i - 1
    while j >= 0 and arr[j] > key:
        arr[j + 1] = arr[j]
        j -= 1
    arr[j + 1] = key
    print(f"Inserted {key}: {arr}")

print("Sorted:", arr)
`,
  quick_sort: `# 3D Quick Sort: Pivot Partitioning in-place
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
        print(f"Pivot placed at [{pi}]: {a}")
        quick_sort(a, low, pi - 1)
        quick_sort(a, pi + 1, high)

quick_sort(arr, 0, len(arr) - 1)
print("Sorted:", arr)
`,
  heap_sort: `# 3D Heap Sort: Max-Heapify & Extract
arr = [12, 11, 13, 5, 6, 7]

def heapify(a, n, i):
    largest = i
    left = 2 * i + 1
    right = 2 * i + 2
    if left < n and a[left] > a[largest]:
        largest = left
    if right < n and a[right] > a[largest]:
        largest = right
    if largest != i:
        a[i], a[largest] = a[largest], a[i]
        heapify(a, n, largest)

n = len(arr)
for i in range(n // 2 - 1, -1, -1):
    heapify(arr, n, i)

for i in range(n - 1, 0, -1):
    arr[0], arr[i] = arr[i], arr[0]
    heapify(arr, i, 0)

print("Heap Sorted:", arr)
`,
  linear_search: `# 3D Linear Search: Sequential Element Inspection
arr = [14, 28, 9, 42, 19, 33]
target = 42
found_index = -1

for i in range(len(arr)):
    print(f"Checking index {i}: value {arr[i]}")
    if arr[i] == target:
        found_index = i
        print(f"Target {target} found at index {i}!")
        break

print("Result index:", found_index)
`,
  singly_linkedlist: `# 3D Singly Linked List: Nodes & Directional Next Pointers
class Node:
    def __init__(self, value):
        self.value = value
        self.next = None

head = Node(10)
head.next = Node(20)
head.next.next = Node(30)
print("Created list: 10 -> 20 -> 30 -> None")

curr = head
while curr:
    print(f"Visiting node: {curr.value}")
    curr = curr.next
`,
  doubly_linkedlist: `# 3D Doubly Linked List: Next & Prev Pointers with Deletion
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
print("Initial: None <- 10 <=> 20 <=> 30 -> None")

# Delete middle node (20): reconnect 10 and 30
n1.next = n3
n3.prev = n1
del n2
print("After deleting 20: 10 <=> 30")
`,
  circular_linkedlist: `# 3D Circular Linked List: Last Node Links Back to Head
class Node:
    def __init__(self, value):
        self.value = value
        self.next = None

head = Node(10)
n2 = Node(20)
n3 = Node(30)

head.next = n2
n2.next = n3
n3.next = head  # Circular link back to head!

print("Circular list created: 10 -> 20 -> 30 -> (back to 10)")

# Traverse 1 full cycle
curr = head
for step in range(3):
    print(f"Visited {curr.value}, next is {curr.next.value}")
    curr = curr.next
`,
  binary_tree: `# 3D Binary Search Tree (BST): Insert & Search Path
class TreeNode:
    def __init__(self, val):
        self.val = val
        self.left = None
        self.right = None

root = TreeNode(50)
root.left = TreeNode(30)
root.right = TreeNode(70)
root.left.left = TreeNode(20)
root.left.right = TreeNode(40)

target = 40
curr = root
path = []
while curr:
    path.append(curr.val)
    if curr.val == target:
        print(f"Found target {target}!")
        break
    elif target < curr.val:
        curr = curr.left
    else:
        curr = curr.right

print("Search path:", path)
`,
  avl_tree: `# 3D AVL Self-Balancing Tree: Right Rotation on Left-Left Imbalance
class AVLNode:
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

# Unbalanced Left-Left tree: 30 -> 20 -> 10
root = AVLNode(30)
root.left = AVLNode(20)
root.left.left = AVLNode(10)
print("Before rotation, root is:", root.val)

# Perform AVL right rotation
root = rotate_right(root)
print("After AVL right rotation, balanced root is:", root.val)
print("Left child:", root.left.val, "| Right child:", root.right.val)
`,
  min_heap: `# 3D Min Heap: Heap Push & Extract Min
import heapq

min_heap = []
for val in [25, 10, 40, 5, 15]:
    heapq.heappush(min_heap, val)
    print(f"Pushed {val} -> Min Heap: {min_heap}")

smallest = heapq.heappop(min_heap)
print(f"Extracted min ({smallest}) -> Remaining Heap: {min_heap}")
`,
  hash_table: `# 3D Hash Table: Buckets & Collision Chaining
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
        print(f"Inserted ({key}: {value}) into Bucket [{idx}]")

ht = HashTable(5)
ht.put("apple", 120)
ht.put("banana", 80)
ht.put("grape", 150)
ht.put("melon", 95)
ht.put("peach", 110)
`,
  math_calc: `# Arithmetic & Calculations
a = 100
b = 200
sum_val = a + b
product = a * b
print("A:", a)
print("B:", b)
print("A + B =", sum_val)
print("A * B =", product)
`,
  pattern_triangle: `# Pattern Printing
for i in range(1, 6):
    print("* " * i)
`,
  pattern_pyramid: `# Centered Pyramid Pattern
n = 5
for i in range(1, n + 1):
    spaces = " " * (n - i)
    stars = "* " * i
    print(spaces + stars)
`,
  graph: `# 3D Graph: Adjacency Network
graph = {
    "A": ["B", "C"],
    "B": ["D", "E"],
    "C": ["F"],
    "D": [],
    "E": ["F"],
    "F": []
}

print("Graph Nodes:", list(graph.keys()))
for node, neighbors in graph.items():
    print(f"Node {node} -> {neighbors}")
`,
  graph_bfs: `# 3D Graph: Breadth-First Search (BFS)
graph = {
    "A": ["B", "C"],
    "B": ["A", "D", "E"],
    "C": ["A", "F"],
    "D": ["B"],
    "E": ["B", "F"],
    "F": ["C", "E"]
}

def bfs(start):
    visited = []
    queue = [start]
    print(f"Starting BFS from {start}")
    
    while queue:
        node = queue.pop(0)
        if node not in visited:
            visited.append(node)
            print(f"Visited: {node}")
            for neighbor in graph[node]:
                if neighbor not in visited and neighbor not in queue:
                    queue.append(neighbor)
                    print(f"  Enqueued: {neighbor}")
    return visited

traversal = bfs("A")
print("BFS Traversal Order:", traversal)
`,
  graph_dfs: `# 3D Graph: Depth-First Search (DFS)
graph = {
    "A": ["B", "C"],
    "B": ["D", "E"],
    "C": ["F"],
    "D": [],
    "E": ["F"],
    "F": []
}

def dfs(node, visited=None):
    if visited is None:
        visited = []
    visited.append(node)
    print(f"Visited: {node}")
    
    for neighbor in graph[node]:
        if neighbor not in visited:
            print(f"Traverse edge {node} -> {neighbor}")
            dfs(neighbor, visited)
    return visited

traversal = dfs("A")
print("DFS Traversal Order:", traversal)
`,
  graph_dijkstra: `# 3D Graph: Dijkstra's Shortest Path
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
    print(f"Visiting {current} (Distance: {distances[current]})")
    
    if current == target:
        break
        
    for neighbor, weight in graph[current].items():
        if neighbor in unvisited:
            new_dist = distances[current] + weight
            if new_dist < distances[neighbor]:
                distances[neighbor] = new_dist
                previous[neighbor] = current
                print(f"  Relaxed {current} -> {neighbor}: new dist = {new_dist}")

path = []
curr = target
while curr is not None:
    path.insert(0, curr)
    curr = previous[curr]

print(f"Shortest path {start} -> {target}:", " -> ".join(path))
print("Total distance:", distances[target])
`,
  graph_creation: `# 3D Graph: Dynamic Graph Construction
graph = {}

def add_node(node):
    if node not in graph:
        graph[node] = []

def add_edge(u, v):
    add_node(u)
    add_node(v)
    if v not in graph[u]:
        graph[u].append(v)
    if u not in graph[v]:
        graph[v].append(u)
    print(f"Connected edge: {u} <-> {v}")

add_edge("Core", "Gateway")
add_edge("Gateway", "Database")
add_edge("Gateway", "AuthServer")
add_edge("AuthServer", "Cache")
add_edge("Database", "Cache")
print("Final Network:", graph)
`,
  stack: `# 3D Stack Data Structure (LIFO)
stack = []
capacity = 5

# Push elements
stack.append(10)
stack.append(20)
stack.append(30)
print("Stack after pushes:", stack)

# Peek top element
top_val = stack[-1]
print("Peek top:", top_val)

# Pop top element
popped = stack.pop()
print("Popped element:", popped)
print("Stack remaining:", stack)
`,
  queue: `# 3D Queue Data Structure (FIFO)
queue = []

# Enqueue elements
queue.append("Job 1")
queue.append("Job 2")
queue.append("Job 3")
print("Queue:", queue)

# Dequeue front element
processed = queue.pop(0)
print("Processed:", processed)
print("Queue remaining:", queue)
`,
  circular_queue: `# 3D Circular Queue (Fixed-Capacity Ring Buffer)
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
    print(f"Enqueued {val} at slot [{rear}]")

def dequeue():
    global front, count
    val = circular_queue[front]
    circular_queue[front] = None
    front = (front + 1) % capacity
    count -= 1
    print(f"Dequeued {val}, new front is [{front}]")

enqueue(10)
enqueue(20)
enqueue(30)
dequeue()
enqueue(40)
enqueue(50)
print("Circular Buffer State:", circular_queue)
`,
  binarysearch: `# 3D Binary Search Algorithm
def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        print(f"Checking mid index {mid} (value: {arr[mid]})")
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
print(f"Target {target} found at index: {result_idx}")
`,
  mergesort: `# 3D Merge Sort (Divide & Conquer)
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
print("Sorted array:  ", sorted_arr)
`,
  recursion: `# Recursion (Call Stack Frames)
def factorial(n):
    print(f"Call factorial({n})")
    if n <= 1:
        return 1
    result = n * factorial(n - 1)
    print(f"Return factorial({n}) = {result}")
    return result

ans = factorial(4)
print("4! =", ans)
`,
  string_ops: `# String Reversal & Palindrome Check
text = "RACECAR"
print("Original String:", text)
print("Length:", len(text))
is_pal = (text == text[::-1])
print("Is Palindrome:", is_pal)
`,
  error_demo: `# Error Demonstration
numbers = [10, 20, 30]
print("Accessing index 5:")
print(numbers[5])
`
};

export const CodeStudioPage: React.FC<CodeStudioPageProps> = ({
  initialPreset = 'graph_bfs',
  language,
  theme,
  initialShowAITutor = false
}) => {
  const [currentPresetKey, setCurrentPresetKey] = useState<string>(initialPreset || 'graph_bfs');
  const [code, setCode] = useState(DEFAULT_PRESETS[initialPreset] || DEFAULT_PRESETS.graph_bfs);
  
  // Execution Session State
  const [currentSession, setCurrentSession] = useState<ExecutionSession | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAutoMode, setIsAutoMode] = useState(true);
  const [isExecuting, setIsExecuting] = useState(false);
  const [executionStatus, setExecutionStatus] = useState<'idle' | 'running' | 'completed' | 'failed'>('idle');
  const [stdinInput, setStdinInput] = useState('');
  const [speed, setSpeed] = useState(1);
  const [is3D, setIs3D] = useState(true);
  
  // Workspace Panel Layout Controls
  const [showVisualizer, setShowVisualizer] = useState(true);
  const [editorCollapsed, setEditorCollapsed] = useState(false);
  const [bottomCollapsed, setBottomCollapsed] = useState(false);
  const [bottomHeight, setBottomHeight] = useState<'normal' | 'tall'>('normal');
  const [isFullscreen3D, setIsFullscreen3D] = useState(false);
  const [showResultPopup, setShowResultPopup] = useState(false);
  const [bottomTab, setBottomTab] = useState<'output' | 'vars' | 'memory' | 'flow' | 'practice' | 'complexity' | 'events' | 'saved'>('output');
  const [showAITutor, setShowAITutor] = useState(initialShowAITutor);
  const [selectedVarName, setSelectedVarName] = useState<string | null>(null);

  // Saved Snippets & Execution History State
  const [savedSnippets, setSavedSnippets] = useState<SavedSnippet[]>(() => {
    try {
      const raw = localStorage.getItem(SNIPPETS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [snippetTitle, setSnippetTitle] = useState('');

  const [execHistory, setExecHistory] = useState<ExecutionHistoryRecord[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const timerRef = useRef<any>(null);
  const abortSessionRef = useRef<string>('');

  const isDark = theme === 'dark';

  // Persist snippets and history
  useEffect(() => {
    try {
      localStorage.setItem(SNIPPETS_KEY, JSON.stringify(savedSnippets));
    } catch {}
  }, [savedSnippets]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(execHistory));
    } catch {}
  }, [execHistory]);

  // Stop active animation timer
  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const recordSessionInHistory = useCallback((session: ExecutionSession, executedCode: string) => {
    const firstNonComment = executedCode
      .split('\n')
      .map(l => l.trim())
      .find(l => l.length > 0 && !l.startsWith('#')) || 'Python Program';

    const record: ExecutionHistoryRecord = {
      id: session.sessionId,
      timestamp: new Date().toLocaleTimeString(),
      structure: session.detectedStructure,
      stepsCount: session.steps.length,
      status: session.error ? 'failed' : 'completed',
      codePreview: firstNonComment.slice(0, 50),
      code: executedCode
    };
    setExecHistory(prev => [record, ...prev.slice(0, 19)]);
  }, []);

  // Run execution from CURRENT editor code
  const handleRunExecution = useCallback(async () => {
    stopPlayback();
    cancelActiveExecution();
    setIsExecuting(true);
    setExecutionStatus('running');

    // Clear stale session state immediately so old output/animations never linger
    setCurrentSession(null);
    setCurrentStepIndex(0);

    const newSessionId = generateSessionId();
    abortSessionRef.current = newSessionId;
    
    try {
      const newSession = await executeCodeAsync(code, language, stdinInput, newSessionId);
      
      if (abortSessionRef.current !== newSessionId) return;

      setCurrentSession(newSession);
      setCurrentStepIndex(0);
      setIsExecuting(false);
      setExecutionStatus(newSession.error ? 'failed' : 'completed');
      recordSessionInHistory(newSession, code);

      setShowVisualizer(true);
      if (isAutoMode && newSession.steps.length > 1) {
        setIsPlaying(true);
      }
    } catch {
      if (abortSessionRef.current !== newSessionId) return;
      setIsExecuting(false);
      setExecutionStatus('failed');
    }
  }, [code, language, stdinInput, isAutoMode, stopPlayback, recordSessionInHistory]);

  // Auto-run preset on initial mount and when initialPreset prop changes
  useEffect(() => {
    const preset = initialPreset || 'graph_bfs';
    const targetCode = DEFAULT_PRESETS[preset] || DEFAULT_PRESETS.graph_bfs;
    setCode(targetCode);
    setCurrentPresetKey(preset);
    stopPlayback();
    cancelActiveExecution();
    setIsExecuting(true);
    setExecutionStatus('running');

    const initSessionId = generateSessionId();
    abortSessionRef.current = initSessionId;

    executeCodeAsync(targetCode, language, stdinInput, initSessionId).then((session) => {
      if (abortSessionRef.current !== initSessionId) return;
      setCurrentSession(session);
      setCurrentStepIndex(0);
      setIsExecuting(false);
      setExecutionStatus(session.error ? 'failed' : 'completed');
      setShowVisualizer(true);
      if (isAutoMode && session.steps.length > 1) {
        setIsPlaying(true);
      }
    }).catch(() => {
      if (abortSessionRef.current !== initSessionId) return;
      setIsExecuting(false);
      setExecutionStatus('failed');
    });
  }, [initialPreset, language]);

  // Load Preset and IMMEDIATELY execute it so visualization updates instantly
  const handleLoadPreset = async (presetKey: string) => {
    stopPlayback();
    cancelActiveExecution();
    const newCode = DEFAULT_PRESETS[presetKey] || DEFAULT_PRESETS.custom;
    setCode(newCode);
    setCurrentPresetKey(presetKey);
    setShowResultPopup(false);
    setCurrentSession(null);
    setCurrentStepIndex(0);
    setIsExecuting(true);
    setExecutionStatus('running');

    const newSessionId = generateSessionId();
    abortSessionRef.current = newSessionId;

    try {
      const newSession = await executeCodeAsync(newCode, language, stdinInput, newSessionId);
      if (abortSessionRef.current !== newSessionId) return;
      setCurrentSession(newSession);
      setCurrentStepIndex(0);
      setIsExecuting(false);
      setExecutionStatus(newSession.error ? 'failed' : 'completed');
      recordSessionInHistory(newSession, newCode);
      setShowVisualizer(true);
      if (isAutoMode && newSession.steps.length > 1) {
        setIsPlaying(true);
      }
    } catch {
      if (abortSessionRef.current !== newSessionId) return;
      setIsExecuting(false);
      setExecutionStatus('failed');
    }
  };

  // Clear code and reset state
  const handleClearCode = () => {
    stopPlayback();
    cancelActiveExecution();
    setCode('');
    setCurrentSession(null);
    setCurrentStepIndex(0);
    setExecutionStatus('idle');
    setShowResultPopup(false);
  };

  // Reset current execution to start
  const handleReset = () => {
    stopPlayback();
    setCurrentStepIndex(0);
  };

  // Replay animation from Step 1
  const handleReplay = () => {
    stopPlayback();
    setCurrentStepIndex(0);
    setIsPlaying(true);
  };

  const handleSaveCurrentSnippet = () => {
    if (!code.trim()) return;
    const title = snippetTitle.trim() || `${currentSession?.detectedStructure || 'python'}_${savedSnippets.length + 1}`;
    const item: SavedSnippet = {
      id: `snip_${Date.now()}`,
      title,
      code,
      structure: currentSession?.detectedStructure || 'general',
      savedAt: new Date().toLocaleString()
    };
    setSavedSnippets(prev => [item, ...prev]);
    setSnippetTitle('');
  };

  // Playback timer loop for visualizer timeline
  useEffect(() => {
    if (isPlaying && currentSession && currentSession.steps.length > 0) {
      const delay = Math.max(180, 1200 / speed);
      timerRef.current = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev < currentSession.steps.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            if (timerRef.current) clearInterval(timerRef.current);
            return prev;
          }
        });
      }, delay);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, speed, currentSession]);

  const currentStep = currentSession?.steps[currentStepIndex];
  const previousStep = currentStepIndex > 0 ? currentSession?.steps[currentStepIndex - 1] : undefined;
  const nextStep = currentSession && currentStepIndex < currentSession.steps.length - 1
    ? currentSession.steps[currentStepIndex + 1]
    : undefined;

  // Live step variables (fixing stale finalVariables bug!)
  const liveStepVariables = currentStep?.variables || currentSession?.finalVariables || {};
  // Live console output strictly synchronized with the current execution step
  const liveStdout = currentStep?.stdout !== undefined
    ? currentStep.stdout
    : (currentSession?.stdout || '');

  return (
    <div className="flex flex-col gap-3.5 p-3 sm:p-5 max-w-[1740px] mx-auto min-h-[calc(100vh-5rem)] z-10 relative">
      {/* Top Visualizer Controls Bar */}
      {showVisualizer && currentSession && (
        <div className="flex flex-col gap-2.5">
          <ExecutionControls
            isPlaying={isPlaying}
            onPlayToggle={() => setIsPlaying(!isPlaying)}
            onStop={stopPlayback}
            onReplay={handleReplay}
            onStepForward={() => {
              stopPlayback();
              setCurrentStepIndex((p) => Math.min(currentSession.steps.length - 1, p + 1));
            }}
            onStepBackward={() => {
              stopPlayback();
              setCurrentStepIndex((p) => Math.max(0, p - 1));
            }}
            onSeekStep={(idx) => {
              stopPlayback();
              setCurrentStepIndex(idx);
            }}
            onReset={handleReset}
            speed={speed}
            onSpeedChange={setSpeed}
            isAutoMode={isAutoMode}
            onToggleAutoMode={() => setIsAutoMode(!isAutoMode)}
            is3D={is3D}
            onToggle3D={() => setIs3D(!is3D)}
            isFullscreen={isFullscreen3D}
            onToggleFullscreen={() => setIsFullscreen3D(!isFullscreen3D)}
            currentStepIndex={currentStepIndex}
            totalSteps={currentSession.steps.length}
            theme={theme}
          />

          {/* Current Operation Explanation Panel */}
          <CurrentOperationPanel
            currentStep={currentStep}
            currentStepIndex={currentStepIndex}
            totalSteps={currentSession.steps.length}
            theme={theme}
          />
        </div>
      )}

      {/* Workspace Panel Layout Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setEditorCollapsed(!editorCollapsed)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-700'
            }`}
            title={editorCollapsed ? 'Expand Code Editor' : 'Collapse Code Editor'}
          >
            {editorCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5 text-cyan-400" /> : <PanelLeftClose className="w-3.5 h-3.5 text-cyan-400" />}
            <span>{editorCollapsed ? 'Show Editor' : 'Collapse Editor'}</span>
          </button>

          <button
            onClick={() => setBottomCollapsed(!bottomCollapsed)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
              isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white' : 'bg-white border-slate-300 text-slate-700'
            }`}
          >
            {bottomCollapsed ? <ChevronUp className="w-3.5 h-3.5 text-emerald-400" /> : <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />}
            <span>{bottomCollapsed ? 'Expand Output & Memory' : 'Collapse Output Panel'}</span>
          </button>
        </div>

        {currentSession && (
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span>Session ID: <strong className="text-cyan-400">{currentSession.sessionId.slice(0, 14)}</strong></span>
            <span>•</span>
            <span>Structure: <strong className="text-emerald-400 uppercase">{currentSession.detectedStructure}</strong></span>
          </div>
        )}
      </div>

      {/* Main Studio Workspace */}
      <div className={`grid grid-cols-1 gap-4 flex-1 ${
        isFullscreen3D ? 'grid-cols-1' : 'lg:grid-cols-12'
      }`}>
        {/* Code Editor Panel */}
        {!editorCollapsed && !isFullscreen3D && (
          <div className={`${
            showVisualizer 
              ? (showAITutor ? 'lg:col-span-4' : 'lg:col-span-5') 
              : (showAITutor ? 'lg:col-span-8' : 'lg:col-span-12')
          } flex flex-col h-[520px] lg:h-[540px]`}>
            <Editor
              code={code}
              onChange={(newCode) => setCode(newCode)}
              activeLine={showVisualizer ? currentStep?.line : undefined}
              errorLine={currentSession?.error?.line}
              onRun={handleRunExecution}
              onStop={() => {
                cancelActiveExecution();
                setIsExecuting(false);
                stopPlayback();
              }}
              onClear={handleClearCode}
              onReset={handleReset}
              onLoadPreset={handleLoadPreset}
              currentPreset={currentPresetKey}
              language={language}
              isRunning={isPlaying}
              isExecuting={isExecuting}
              executionStatus={executionStatus}
              stdin={stdinInput}
              onStdinChange={setStdinInput}
              theme={theme}
              showVisualizer={showVisualizer}
              onToggleVisualizer={() => setShowVisualizer(!showVisualizer)}
              hasVisualizerData={!!currentSession?.hasMeaningfulVisualization}
            />
          </div>
        )}

        {/* 2D/3D Visualization Canvas */}
        {showVisualizer && (
          <div className={`${
            isFullscreen3D
              ? 'col-span-12 h-[74vh]'
              : editorCollapsed
              ? (showAITutor ? 'lg:col-span-8' : 'lg:col-span-12')
              : (showAITutor ? 'lg:col-span-5' : 'lg:col-span-7')
          } flex flex-col h-[520px] lg:h-[540px] gap-2.5`}>
            <div className={`relative flex-1 rounded-xl overflow-hidden border shadow-sm backdrop-blur-xl ${
              isDark ? 'border-slate-800 bg-[#0B0F19]' : 'border-slate-200 bg-[#F8FAFC]'
            }`}>
              <ThreeCanvas
                currentStep={currentStep}
                detectedStructure={currentSession?.detectedStructure}
                is3D={is3D}
                onToggle3D={() => setIs3D(!is3D)}
                theme={theme}
              />
            </div>

            {/* Timeline Bar */}
            {currentSession && currentSession.steps.length > 1 && (
              <TimelineBar
                steps={currentSession.steps}
                currentStepIndex={currentStepIndex}
                onSelectStep={(idx) => {
                  stopPlayback();
                  setCurrentStepIndex(idx);
                }}
              />
            )}
          </div>
        )}

        {/* AI Tutor 2.0 Drawer */}
        {showAITutor && !isFullscreen3D && (
          <div className={`${
            showVisualizer
              ? (editorCollapsed ? 'lg:col-span-4' : 'lg:col-span-3')
              : 'lg:col-span-4'
          } flex flex-col h-[520px] lg:h-[540px]`}>
            <AITutorPanel
              currentStep={currentStep}
              previousStep={previousStep}
              nextStep={nextStep}
              allSteps={currentSession?.steps || []}
              currentCode={code}
              activeLine={currentStep?.line}
              stdout={currentSession?.stdout || ''}
              metrics={currentSession?.metrics || {
                comparisons: 0,
                arrayAccesses: 0,
                assignments: 0,
                swaps: 0,
                functionCalls: 0,
                recursionDepth: 0,
                totalOperations: 0,
                theoreticalTime: { best: 'O(1)', average: 'O(N)', worst: 'O(N)' },
                theoreticalSpace: 'O(N)'
              }}
              error={currentSession?.error}
              theme={theme}
            />
          </div>
        )}
      </div>

      {/* Error Card Banner (If runtime or syntax error occurred) */}
      {currentSession?.error && (
        <ErrorCard error={currentSession.error} />
      )}

      {/* Bottom Output, Variables, Memory View, Code Flow Map, Practice Mode & Saved Snippets Panel */}
      {!bottomCollapsed && (
        <div className={`flex flex-col rounded-xl overflow-hidden border shadow-sm backdrop-blur-md transition-colors ${
          isDark ? 'bg-[#0E1526] border-slate-800/90' : 'bg-white border-slate-200 shadow-slate-200/50'
        }`}>
          {/* Panel Tabs */}
          <div className={`flex flex-wrap items-center justify-between px-3 border-b text-xs select-none ${
            isDark ? 'bg-[#0B0F19] border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setBottomTab('output')}
                className={`px-3 py-2.5 font-mono font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  bottomTab === 'output'
                    ? 'border-emerald-500 text-emerald-500 dark:text-emerald-400 bg-emerald-500/10'
                    : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-600 hover:text-slate-900')
                }`}
              >
                <Terminal className="w-3.5 h-3.5 text-emerald-500" />
                <span>Console Output</span>
              </button>

              <button
                onClick={() => setBottomTab('vars')}
                className={`px-3 py-2.5 font-mono font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  bottomTab === 'vars'
                    ? 'border-cyan-500 text-cyan-500 bg-cyan-500/10'
                    : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-600 hover:text-slate-900')
                }`}
              >
                <Database className="w-3.5 h-3.5 text-cyan-500" />
                <span>Variables ({Object.keys(liveStepVariables).length})</span>
              </button>

              <button
                onClick={() => setBottomTab('memory')}
                className={`px-3 py-2.5 font-mono font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  bottomTab === 'memory'
                    ? 'border-sky-500 text-sky-400 bg-sky-500/10'
                    : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-600 hover:text-slate-900')
                }`}
              >
                <Cpu className="w-3.5 h-3.5 text-sky-400" />
                <span>Memory Universe</span>
              </button>

              <button
                onClick={() => setBottomTab('flow')}
                className={`px-3 py-2.5 font-mono font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  bottomTab === 'flow'
                    ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10'
                    : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-600 hover:text-slate-900')
                }`}
              >
                <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
                <span>Code Flow Map</span>
              </button>

              <button
                onClick={() => setBottomTab('practice')}
                className={`px-3 py-2.5 font-mono font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  bottomTab === 'practice'
                    ? 'border-amber-500 text-amber-400 bg-amber-500/10'
                    : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-600 hover:text-slate-900')
                }`}
              >
                <Target className="w-3.5 h-3.5 text-amber-400" />
                <span>Practice &amp; Challenges</span>
              </button>

              <button
                onClick={() => setBottomTab('complexity')}
                className={`px-3 py-2.5 font-mono font-bold transition-all border-b-2 ${
                  bottomTab === 'complexity'
                    ? 'border-sky-500 text-sky-400 bg-sky-500/10'
                    : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-600 hover:text-slate-900')
                }`}
              >
                Complexity
              </button>

              <button
                onClick={() => setBottomTab('events')}
                className={`px-3 py-2.5 font-mono font-bold transition-all border-b-2 ${
                  bottomTab === 'events'
                    ? 'border-sky-500 text-sky-400 bg-sky-500/10'
                    : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-600 hover:text-slate-900')
                }`}
              >
                Timeline ({currentSession?.steps.length || 0})
              </button>

              <button
                onClick={() => setBottomTab('saved')}
                className={`px-3 py-2.5 font-mono font-bold transition-all border-b-2 flex items-center gap-1.5 ${
                  bottomTab === 'saved'
                    ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                    : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-600 hover:text-slate-900')
                }`}
              >
                <Bookmark className="w-3.5 h-3.5 text-emerald-400" />
                <span>Saved &amp; History</span>
              </button>
            </div>

            <div className="flex items-center gap-2 py-1">
              <button
                onClick={() => setBottomHeight(bottomHeight === 'normal' ? 'tall' : 'normal')}
                className={`px-2 py-1 rounded border text-[11px] font-mono ${
                  isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-300 text-slate-700'
                }`}
                title="Resize Bottom Inspector Height"
              >
                {bottomHeight === 'normal' ? 'Expand Height' : 'Compact Height'}
              </button>

              <button
                onClick={() => setShowAITutor(!showAITutor)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  showAITutor
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : (isDark ? 'bg-slate-900 hover:bg-slate-800 text-cyan-400 border border-slate-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200')
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{showAITutor ? 'Hide AI Tutor' : 'AI Tutor 2.0'}</span>
              </button>
            </div>
          </div>

          {/* Tab Content Body */}
          <div className={`${bottomHeight === 'tall' ? 'h-80' : 'h-56'} p-2.5 transition-all`}>
            {bottomTab === 'output' && (
              <OutputPanel 
                stdout={liveStdout} 
                onClear={() => {
                  if (currentSession) {
                    setCurrentSession({ ...currentSession, stdout: '' });
                  }
                }}
                theme={theme}
                executionStatus={executionStatus}
              />
            )}

            {bottomTab === 'vars' && (
              <VariablesPanel
                variables={liveStepVariables}
                previousVariables={previousStep?.variables}
                allSteps={currentSession?.steps || []}
                currentStepIndex={currentStepIndex}
                activeLine={currentStep?.line || 1}
                heap={currentStep?.heap || {}}
                structureType={currentSession?.detectedStructure}
                theme={theme}
                selectedVariableName={selectedVarName}
                onSelectVariable={setSelectedVarName}
              />
            )}

            {bottomTab === 'memory' && (
              <MemoryViewPanel
                currentStep={currentStep}
                previousStep={previousStep}
                theme={theme}
              />
            )}

            {bottomTab === 'flow' && (
              <CodeFlowMapPanel
                code={code}
                steps={currentSession?.steps || []}
                currentStepIndex={currentStepIndex}
                onSelectStep={(idx) => {
                  stopPlayback();
                  setCurrentStepIndex(idx);
                }}
                theme={theme}
              />
            )}

            {bottomTab === 'practice' && (
              <PracticeModePanel
                currentStep={currentStep}
                nextStep={nextStep}
                currentCode={code}
                stdout={currentSession?.stdout || ''}
                error={currentSession?.error}
                savedSnippetsCount={savedSnippets.length}
                recentExecutionsCount={execHistory.length}
                onLoadCode={(c) => setCode(c)}
                onRunCode={handleRunExecution}
                theme={theme}
              />
            )}

            {bottomTab === 'complexity' && (
              <ComplexityPanel 
                metrics={currentSession?.metrics || {
                  comparisons: 0,
                  arrayAccesses: 0,
                  assignments: 0,
                  swaps: 0,
                  functionCalls: 0,
                  recursionDepth: 0,
                  totalOperations: 0,
                  theoreticalTime: { best: 'O(1)', average: 'O(N)', worst: 'O(N)' },
                  theoreticalSpace: 'O(N)'
                }} 
                theme={theme}
              />
            )}

            {bottomTab === 'events' && (
              <div className={`h-full overflow-y-auto p-3 font-mono text-xs rounded-xl space-y-1.5 ${
                isDark ? 'bg-[#0B0F19] text-slate-300' : 'bg-slate-50 text-slate-800 border border-slate-200'
              }`}>
                {currentSession && currentSession.steps.length > 0 ? (
                  currentSession.steps.map((step, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        stopPlayback();
                        setCurrentStepIndex(idx);
                      }}
                      className={`p-2 rounded-lg border text-[11px] flex items-center justify-between cursor-pointer transition-all ${
                        idx === currentStepIndex
                          ? (isDark ? 'bg-sky-950/70 border-cyan-500/80 text-cyan-300' : 'bg-sky-50 border-sky-400 text-sky-900 font-bold')
                          : (isDark ? 'bg-slate-900/40 border-slate-800 text-slate-400 hover:bg-slate-900' : 'bg-white border-slate-200 text-slate-700')
                      }`}
                    >
                      <div>
                        <span className="text-sky-400 font-bold mr-2">[{idx + 1}] Line {step.line}:</span>
                        <span>{step.studentFriendlyAction || step.description}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400">
                        {step.event.type}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-slate-400 italic py-6 text-center">
                    Run a program to inspect step-by-step execution trace events.
                  </div>
                )}
              </div>
            )}

            {bottomTab === 'saved' && (
              <div className="h-full overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-3 font-mono text-xs pr-1">
                {/* Left: Save & Manage Code Snippets */}
                <div className={`p-3 rounded-lg border space-y-2.5 ${
                  isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <Bookmark className="w-3.5 h-3.5" /> Saved Code Snippets
                    </span>
                    <span className="text-[10px] text-slate-400">{savedSnippets.length} saved</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={snippetTitle}
                      onChange={(e) => setSnippetTitle(e.target.value)}
                      placeholder="Snippet name (e.g. My AVL Tree)"
                      className={`flex-1 px-2.5 py-1 rounded border text-xs ${
                        isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-800'
                      }`}
                    />
                    <button
                      onClick={handleSaveCurrentSnippet}
                      className="flex items-center gap-1 px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Current
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {savedSnippets.length === 0 ? (
                      <div className="text-slate-500 italic py-2">No saved snippets yet.</div>
                    ) : (
                      savedSnippets.map(s => (
                        <div
                          key={s.id}
                          className={`flex items-center justify-between p-2 rounded border ${
                            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <span className="font-bold text-cyan-400">{s.title}</span>
                            <span className="text-[10px] text-slate-500 ml-2">({s.structure})</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => setCode(s.code)}
                              className="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px] font-bold"
                            >
                              Load
                            </button>
                            <button
                              onClick={() => setSavedSnippets(prev => prev.filter(x => x.id !== s.id))}
                              className="p-1 text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right: Execution History */}
                <div className={`p-3 rounded-lg border space-y-2.5 ${
                  isDark ? 'bg-slate-950/90 border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-400 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5" /> Recent Execution History
                    </span>
                    {execHistory.length > 0 && (
                      <button
                        onClick={() => setExecHistory([])}
                        className="text-[10px] text-slate-400 hover:text-rose-400"
                      >
                        Clear History
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {execHistory.length === 0 ? (
                      <div className="text-slate-500 italic py-2">No executions recorded yet.</div>
                    ) : (
                      execHistory.map(h => (
                        <div
                          key={h.id}
                          onClick={() => setCode(h.code)}
                          className={`flex items-center justify-between p-2 rounded border cursor-pointer ${
                            isDark ? 'bg-slate-900 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <span className={`inline-block w-2 h-2 rounded-sm mr-2 ${h.status === 'completed' ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                            <span className="text-slate-200 dark:text-slate-200">{h.codePreview}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 shrink-0">
                            {h.structure} • {h.stepsCount} steps • {h.timestamp}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Result Pop-up Drawer */}
      <ResultPopup
        session={currentSession}
        isOpen={showResultPopup}
        onClose={() => setShowResultPopup(false)}
        isExecuting={isExecuting}
        onOpenVisualization={() => setShowVisualizer(true)}
        theme={theme}
      />
    </div>
  );
};
