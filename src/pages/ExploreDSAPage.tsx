import React, { useState } from 'react';
import { TheoryCard } from '../components/TheoryCard';
import { DSATopic } from '../types/events';
import { Search, Sparkles, Filter } from 'lucide-react';

interface ExploreDSAPageProps {
  onLaunchTopic: (preset: string) => void;
  theme?: string;
}

export const DSA_TOPICS: DSATopic[] = [
  // --- SORTING ALGORITHMS ---
  {
    id: 'array_sort',
    title: 'Bubble Sort (Optimized)',
    category: 'Algorithms',
    analogyIcon: 'layers',
    analogyTitle: 'Air Bubbles Rising to the Surface',
    analogyDesc: 'Lighter elements bubble to the end on each pass. An early-exit flag stops the sort immediately if no swaps occur, achieving O(N) best case on sorted data.',
    definition: 'A simple comparison-based sorting algorithm that repeatedly steps through the list, compares adjacent elements, and swaps them if they are in the wrong order.',
    whyItExists: 'Fundamental educational tool for teaching algorithm analysis, stability, and invariant loops.',
    howItWorks: 'Compares a[j] and a[j+1]. Swaps if out of order. Stops early if an entire pass makes zero swaps.',
    complexity: { time: 'Best: O(N) • Avg: O(N²) • Worst: O(N²)', space: 'Aux: O(1)' },
    sampleCode: `arr = [40, 10, 30, 20]\nn = len(arr)\nfor i in range(n):\n    swapped = False\n    for j in range(0, n - i - 1):\n        if arr[j] > arr[j + 1]:\n            arr[j], arr[j + 1] = arr[j + 1], arr[j]\n            swapped = True\n    if not swapped: break`,
    structureType: 'array'
  },
  {
    id: 'selection_sort',
    title: 'Selection Sort',
    category: 'Algorithms',
    analogyIcon: 'search',
    analogyTitle: 'Selecting the Smallest Card',
    analogyDesc: 'Scan through all unsorted cards, pick out the smallest one, and place it at the front. Repeat for each remaining card.',
    definition: 'An in-place comparison sort that divides the input into a sorted prefix and an unsorted suffix, repeatedly finding the minimum element from the unsorted part.',
    whyItExists: 'Minimizes memory writes: makes at most N swaps total, which is optimal when write operations are physically expensive.',
    howItWorks: 'Finds min_idx in unsorted suffix arr[i:n], then swaps arr[i] with arr[min_idx].',
    complexity: { time: 'Best: O(N²) • Avg: O(N²) • Worst: O(N²)', space: 'Aux: O(1)' },
    sampleCode: `arr = [29, 10, 14, 37, 13]\nn = len(arr)\nfor i in range(n):\n    min_idx = i\n    for j in range(i + 1, n):\n        if arr[j] < arr[min_idx]: min_idx = j\n    arr[i], arr[min_idx] = arr[min_idx], arr[i]`,
    structureType: 'array'
  },
  {
    id: 'insertion_sort',
    title: 'Insertion Sort',
    category: 'Algorithms',
    analogyIcon: 'layers',
    analogyTitle: 'Arranging Playing Cards in Hand',
    analogyDesc: 'Pick one new card at a time from the table and slide it backwards into its correct position among the cards already sorted in your hand.',
    definition: 'An incremental sorting algorithm that builds the final sorted array one item at a time by shifting larger elements to the right.',
    whyItExists: 'Extremely fast for tiny lists (N ≤ 16) and nearly-sorted arrays ($O(N)$ adaptive). Used inside production hybrid sorts (Timsort).',
    howItWorks: 'Extracts key = arr[i], shifts arr[j] right while arr[j] > key, and inserts key into the vacated slot.',
    complexity: { time: 'Best: O(N) • Avg: O(N²) • Worst: O(N²)', space: 'Aux: O(1)' },
    sampleCode: `arr = [25, 17, 31, 13, 2]\nfor i in range(1, len(arr)):\n    key = arr[i]\n    j = i - 1\n    while j >= 0 and arr[j] > key:\n        arr[j + 1] = arr[j]\n        j -= 1\n    arr[j + 1] = key`,
    structureType: 'array'
  },
  {
    id: 'mergesort',
    title: 'Merge Sort (Divide & Conquer)',
    category: 'Algorithms',
    analogyIcon: 'git-merge',
    analogyTitle: 'Splitting & Zipping Two Sorted Piles',
    analogyDesc: 'Divide a stack of test papers in half until each pile has only 1 paper, then zip two sorted piles together by taking the smaller top card.',
    definition: 'An efficient, comparison-based, stable divide-and-conquer algorithm with guaranteed O(N log N) worst-case time.',
    whyItExists: 'Guarantees consistent performance with no pathological worst cases; stable sort essential for multi-key databases.',
    howItWorks: 'Recursively splits array in half down to single items, then merges sorted halves using two pointers.',
    complexity: { time: 'Best: O(N log N) • Avg: O(N log N) • Worst: O(N log N)', space: 'Aux: O(N)' },
    sampleCode: `def merge_sort(arr):\n    if len(arr) <= 1: return arr\n    mid = len(arr) // 2\n    left = merge_sort(arr[:mid])\n    right = merge_sort(arr[mid:])\n    return merge(left, right)`,
    structureType: 'mergesort'
  },
  {
    id: 'quick_sort',
    title: 'Quick Sort (Lomuto Partition)',
    category: 'Algorithms',
    analogyIcon: 'layers',
    analogyTitle: 'Organizing a Crowd by Height Pivot',
    analogyDesc: 'Pick a reference person (pivot). Send everyone shorter to the left and everyone taller to the right. Then repeat for both groups.',
    definition: 'An in-place divide-and-conquer sorting algorithm that partitions an array around a chosen pivot element.',
    whyItExists: 'Superb cache locality and small constant factors make Quick Sort one of the fastest practical sorting algorithms for random data.',
    howItWorks: 'Lomuto partition places elements ≤ pivot to the left, swaps pivot into position, and recurses on both partitions.',
    complexity: { time: 'Best: O(N log N) • Avg: O(N log N) • Worst: O(N²)', space: 'Aux: O(log N) stack' },
    sampleCode: `def quick_sort(arr, low, high):\n    if low < high:\n        pi = partition(arr, low, high)\n        quick_sort(arr, low, pi - 1)\n        quick_sort(arr, pi + 1, high)`,
    structureType: 'array'
  },
  {
    id: 'heap_sort',
    title: 'Heap Sort (In-Place)',
    category: 'Algorithms',
    analogyIcon: 'network',
    analogyTitle: 'Tournament Extraction of the Champion',
    analogyDesc: 'Build a hierarchy where the highest value is on top. Remove the top element to the end of the array, rebuild the pyramid, and repeat.',
    definition: 'A comparison-based sort that builds a max-heap from the array and repeatedly extracts the maximum to the sorted end.',
    whyItExists: 'Combines the O(N log N) worst-case guarantee of Merge Sort with the O(1) in-place auxiliary space of Selection Sort.',
    howItWorks: 'Heapifies array in O(N). Swaps root with last element and runs sift_down on the reduced heap.',
    complexity: { time: 'Best: O(N log N) • Avg: O(N log N) • Worst: O(N log N)', space: 'Aux: O(1)' },
    sampleCode: `def heap_sort(arr):\n    n = len(arr)\n    for i in range(n // 2 - 1, -1, -1):\n        sift_down(arr, n, i)\n    for i in range(n - 1, 0, -1):\n        arr[i], arr[0] = arr[0], arr[i]\n        sift_down(arr, i, 0)`,
    structureType: 'array'
  },

  // --- SEARCHING ALGORITHMS ---
  {
    id: 'linear_search',
    title: 'Linear Search',
    category: 'Algorithms',
    analogyIcon: 'search',
    analogyTitle: 'Scanning Books on a Shelf One by One',
    analogyDesc: 'Walk down the shelf checking every book cover from left to right until you find the title or reach the end.',
    definition: 'A sequential search algorithm that checks each element in a list one by one until a match is found or the end is reached.',
    whyItExists: 'Works on unsorted data where no pre-indexing or sorting has been performed.',
    howItWorks: 'Loops index i from 0 to n-1. If arr[i] == target, returns i immediately; else returns -1.',
    complexity: { time: 'Best: O(1) • Avg: O(N) • Worst: O(N)', space: 'Aux: O(1)' },
    sampleCode: `def linear_search(arr, target):\n    for i in range(len(arr)):\n        if arr[i] == target: return i\n    return -1`,
    structureType: 'array'
  },
  {
    id: 'binarysearch',
    title: 'Binary Search',
    category: 'Algorithms',
    analogyIcon: 'search',
    analogyTitle: 'Looking Up a Word in a Dictionary',
    analogyDesc: 'Open the book at the middle page. If your word comes alphabetically before, discard the entire second half and repeat.',
    definition: 'A divide-and-conquer search algorithm that locates the index of a target key in an already-sorted array.',
    whyItExists: 'Exponential speedup: can search 1,000,000 sorted elements in at most 20 comparisons.',
    howItWorks: 'Calculates mid = (low + high) // 2. If arr[mid] < target, adjusts low = mid + 1; else high = mid - 1.',
    complexity: { time: 'Best: O(1) • Avg: O(log N) • Worst: O(log N)', space: 'Aux: O(1)' },
    sampleCode: `def binary_search(arr, target):\n    low, high = 0, len(arr) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if arr[mid] == target: return mid\n        elif arr[mid] < target: low = mid + 1\n        else: high = mid - 1\n    return -1`,
    structureType: 'binarysearch'
  },

  // --- DATA STRUCTURES ---
  {
    id: 'array_ops',
    title: 'Arrays & Dynamic Lists',
    category: 'Data Structures',
    analogyIcon: 'layers',
    analogyTitle: 'Numbered Lockers in a Hallway',
    analogyDesc: 'Each locker has a consecutive integer number (index). Opening locker #3 gives instant O(1) access without touching #0, #1, or #2.',
    definition: 'A contiguous block of memory holding elements indexed by sequential integers from 0 to N-1.',
    whyItExists: 'Hardware-level fundamental structure providing constant-time O(1) random indexing and maximum CPU cache efficiency.',
    howItWorks: 'Memory address is calculated directly via base + index * element_size.',
    complexity: { time: 'Index: O(1) • Append: O(1) amortized • Insert/Delete: O(N)', space: 'Aux: O(1)' },
    sampleCode: `numbers = [10, 20, 30]\nnumbers.append(40)\nnumbers[1] = 50\nprint(numbers)`,
    structureType: 'array'
  },
  {
    id: 'matrix_2d',
    title: '2D Matrix (Grid)',
    category: 'Data Structures',
    analogyIcon: 'layers',
    analogyTitle: 'Chessboard Coordinate System',
    analogyDesc: 'Every square on a board is identified by a row and column (r, c), allowing two-dimensional spatial mapping.',
    definition: 'A multidimensional array structured as a grid of rows and columns, implemented as an array of array references.',
    whyItExists: 'Essential for image processing, game boards, spreadsheet engines, linear algebra, and dynamic programming tables.',
    howItWorks: 'Row index selects the inner list; column index accesses the specific cell value.',
    complexity: { time: 'Cell Access: O(1) • Full Traversal: O(R · C)', space: 'Aux: O(1)' },
    sampleCode: `matrix = [\n    [1, 2, 3],\n    [4, 5, 6],\n    [7, 8, 9]\n]\nmatrix[1][2] = 99`,
    structureType: 'matrix'
  },
  {
    id: 'singly_linkedlist',
    title: 'Singly Linked List',
    category: 'Data Structures',
    analogyIcon: 'link',
    analogyTitle: 'Scavenger Hunt Clues',
    analogyDesc: 'Each clue tells you where to find the prize and includes the address of the next clue. You can only move forward.',
    definition: 'A linear data structure of nodes where each node stores a data value and a next reference to the subsequent node.',
    whyItExists: 'Enables constant-time O(1) insertions and deletions at the head without reallocating or shifting memory.',
    howItWorks: 'Traverses by following node.next pointers until reaching None (null pointer).',
    complexity: { time: 'Prepend: O(1) • Append: O(N) • Access: O(N)', space: 'Aux: O(N) pointer overhead' },
    sampleCode: `class Node:\n    def __init__(self, val, next=None):\n        self.val = val\n        self.next = next\nhead = Node(10, Node(20, Node(30)))`,
    structureType: 'linkedlist'
  },
  {
    id: 'doubly_linkedlist',
    title: 'Doubly Linked List',
    category: 'Data Structures',
    analogyIcon: 'link',
    analogyTitle: 'Passenger Train Coaches with Two-Way Couplers',
    analogyDesc: 'Each coach is hooked to the coach ahead (next) and the coach behind (prev). Conductors can walk forward and backward.',
    definition: 'A linked sequence of nodes where each node holds references to both its successor (.next) and its predecessor (.prev).',
    whyItExists: 'Allows bidirectional traversal and O(1) node removal when a pointer to the node is already available (LRU caches).',
    howItWorks: 'Updates both node.prev.next and node.next.prev when removing or inserting a node.',
    complexity: { time: 'Insert/Delete with pointer: O(1) • Search: O(N)', space: 'Aux: O(N) double pointers' },
    sampleCode: `class DNode:\n    def __init__(self, val):\n        self.val = val\n        self.prev = None\n        self.next = None`,
    structureType: 'linkedlist'
  },
  {
    id: 'circular_linkedlist',
    title: 'Circular Linked List',
    category: 'Data Structures',
    analogyIcon: 'repeat',
    analogyTitle: 'Round-Robin Board Game Turns',
    analogyDesc: 'Players sit in a circle. After the last player takes their turn, play immediately loops back to player 1.',
    definition: 'A linked list variant where the last node points back to the first node (head), forming an unbroken closed ring.',
    whyItExists: 'Ideal for round-robin CPU scheduling, looping media players, and continuous ring buffers.',
    howItWorks: 'Tail.next == head instead of None. Traversals require a stop condition to prevent infinite loops.',
    complexity: { time: 'Insert at head/tail: O(1) with tail pointer • Search: O(N)', space: 'Aux: O(N)' },
    sampleCode: `class CNode:\n    def __init__(self, val):\n        self.val = val\n        self.next = None\nn1 = CNode(1); n2 = CNode(2)\nn1.next = n2; n2.next = n1`,
    structureType: 'linkedlist'
  },
  {
    id: 'stack',
    title: 'Stack (LIFO)',
    category: 'Data Structures',
    analogyIcon: 'layers',
    analogyTitle: 'Browser Back Button & Undo Buffer',
    analogyDesc: 'When you visit Page A -> B -> C, clicking Back returns to Page B first. The most recently added action is undone first.',
    definition: 'A linear collection following the Last-In, First-Out (LIFO) protocol for insertions and deletions.',
    whyItExists: 'Essential for runtime call stacks, syntax parsing, bracket matching, backtracking, and DFS.',
    howItWorks: 'Push appends to top. Pop removes the uppermost item. Both operate in O(1) constant time.',
    complexity: { time: 'Push: O(1) • Pop: O(1) • Peek: O(1)', space: 'Aux: O(N)' },
    sampleCode: `stack = []\nstack.append(10)  # push\nstack.append(20)\ntop = stack[-1]   # peek\npopped = stack.pop() # pop`,
    structureType: 'stack'
  },
  {
    id: 'queue',
    title: 'Queue (FIFO)',
    category: 'Data Structures',
    analogyIcon: 'music',
    analogyTitle: 'Supermarket Checkout Line',
    analogyDesc: 'Customers are served in the exact order they arrive. The first person in line is the first person served.',
    definition: 'A linear collection adhering to the First-In, First-Out (FIFO) principle: elements enter at the rear and exit at the front.',
    whyItExists: 'Powers printer job spoolers, BFS graph traversal, web server request dispatchers, and messaging queues.',
    howItWorks: 'Enqueue adds to rear; dequeue removes from front.',
    complexity: { time: 'Enqueue: O(1) • Dequeue: O(1) via deque (O(N) on list.pop(0))', space: 'Aux: O(N)' },
    sampleCode: `from collections import deque\nq = deque()\nq.append("Task A")\nq.append("Task B")\nserved = q.popleft()`,
    structureType: 'queue'
  },
  {
    id: 'circular_queue',
    title: 'Circular Queue (Ring Buffer)',
    category: 'Data Structures',
    analogyIcon: 'repeat',
    analogyTitle: 'Fixed-Capacity Airport Luggage Carousel',
    analogyDesc: 'Bags travel on a continuous oval track. As bags are picked up from the front, new bags can fill the vacated slots behind.',
    definition: 'A fixed-capacity queue implemented in a static array where indices wrap around using modulo arithmetic.',
    whyItExists: 'Prevents memory waste in static array queues without shifting elements, ideal for audio streaming and hardware I/O.',
    howItWorks: 'rear = (rear + 1) % capacity; front = (front + 1) % capacity.',
    complexity: { time: 'Enqueue: O(1) • Dequeue: O(1)', space: 'Aux: O(capacity)' },
    sampleCode: `cap = 5\nbuffer = [None] * cap\nfront = 0; rear = -1\ndef enqueue(val):\n    global rear\n    rear = (rear + 1) % cap\n    buffer[rear] = val`,
    structureType: 'queue'
  },
  {
    id: 'hash_table',
    title: 'Hash Table (Collision Chaining)',
    category: 'Data Structures',
    analogyIcon: 'search',
    analogyTitle: 'Post Office Mail Sorting Slots',
    analogyDesc: 'Mail is sorted into slots based on zip code. If multiple letters share a zip code, they stack in that slot.',
    definition: 'An associative data structure that maps keys to values using a mathematical hash function to compute array bucket indices.',
    whyItExists: 'Achieves average O(1) lookup, insertion, and deletion across millions of entries.',
    howItWorks: 'bucket_idx = hash(key) % num_buckets. Collisions are handled via separate chaining (linked list / list of pairs in the bucket).',
    complexity: { time: 'Average: O(1) get/put • Worst: O(N) when all keys collide', space: 'Aux: O(N)' },
    sampleCode: `buckets = [[] for _ in range(5)]\ndef put(key, val):\n    idx = hash(key) % 5\n    for pair in buckets[idx]:\n        if pair[0] == key: pair[1] = val; return\n    buckets[idx].append([key, val])`,
    structureType: 'hashtable'
  },
  {
    id: 'binary_tree',
    title: 'Binary Search Tree (BST)',
    category: 'Data Structures',
    analogyIcon: 'network',
    analogyTitle: 'Decision Fork on a Forest Trail',
    analogyDesc: 'At every signpost, choose left if your target number is smaller, or right if it is larger.',
    definition: 'A node-based binary tree where each node has at most two children, maintaining the invariant: left < node < right.',
    whyItExists: 'Maintains sorted data dynamically while supporting logarithmic search, insertion, and deletion.',
    howItWorks: 'Compares target to node.val: recurses left if smaller, recurses right if larger.',
    complexity: { time: 'Search/Insert: Best O(log N) • Worst O(N) on skewed tree', space: 'Aux: O(N)' },
    sampleCode: `class BSTNode:\n    def __init__(self, val):\n        self.val = val\n        self.left = None\n        self.right = None`,
    structureType: 'tree'
  },
  {
    id: 'avl_tree',
    title: 'AVL Self-Balancing Tree',
    category: 'Data Structures',
    analogyIcon: 'repeat',
    analogyTitle: 'Self-Balancing Gyroscope',
    analogyDesc: 'When one side gets too heavy, the mechanism rotates to restore perfect equilibrium and maintain flat height.',
    definition: 'A self-balancing binary search tree where the heights of the two child subtrees of any node differ by at most one.',
    whyItExists: 'Guarantees strictly logarithmic O(log N) search times by eliminating linear skewed worst-case trees.',
    howItWorks: 'Calculates balance factor = height(left) - height(right). Restores balance via single or double tree rotations.',
    complexity: { time: 'Search/Insert/Delete: strictly O(log N) all cases', space: 'Aux: O(N)' },
    sampleCode: `def rotate_right(y):\n    x = y.left\n    T2 = x.right\n    x.right = y\n    y.left = T2\n    return x`,
    structureType: 'tree'
  },
  {
    id: 'min_heap',
    title: 'Binary Min-Heap / Priority Queue',
    category: 'Data Structures',
    analogyIcon: 'network',
    analogyTitle: 'Hospital Emergency Triage',
    analogyDesc: 'Patients with the highest urgency are treated first, regardless of when they walked through the hospital doors.',
    definition: 'A complete binary tree that satisfies the min-heap property: the key at the root is ≤ the keys of its children.',
    whyItExists: 'Supports O(1) peek at the minimum element and O(log N) insertions and extractions (used in Dijkstra and A*).',
    howItWorks: 'Implemented compactly in a flat array where parent(i) = (i-1)//2 and left(i) = 2*i + 1.',
    complexity: { time: 'Peek: O(1) • Push: O(log N) • Pop: O(log N)', space: 'Aux: O(N)' },
    sampleCode: `import heapq\nheap = []\nheapq.heappush(heap, 25)\nheapq.heappush(heap, 10)\nsmallest = heapq.heappop(heap)`,
    structureType: 'heap'
  },

  // --- GRAPH ALGORITHMS ---
  {
    id: 'graph',
    title: 'Graph & Adjacency Networks',
    category: 'Data Structures',
    analogyIcon: 'network',
    analogyTitle: 'Airline Flight Routes & Connecting Cities',
    analogyDesc: 'Airports are vertices (nodes) and non-stop flights between them are edges. Finding connecting paths requires graph networks.',
    definition: 'A non-linear network of vertices connected by directional or bidirectional edges.',
    whyItExists: 'Models real-world relationships: social networks, road maps, internet packet routing, and neural connections.',
    howItWorks: 'Represented using an adjacency dictionary where each node key maps to a list of its directly connected neighbor nodes.',
    complexity: { time: 'Edge Lookup: O(degree) • Storage: O(V + E)', space: 'Aux: O(V + E)' },
    sampleCode: `graph = {\n    "A": ["B", "C"],\n    "B": ["D", "E"],\n    "C": ["F"],\n    "D": [], "E": [], "F": []\n}`,
    structureType: 'graph'
  },
  {
    id: 'graph_bfs',
    title: 'Breadth-First Search (BFS)',
    category: 'Algorithms',
    analogyIcon: 'network',
    analogyTitle: 'Water Ripple Spreading Concentrically',
    analogyDesc: 'Dropping a pebble in a pond creates expanding circular ripples. BFS visits all immediate distance-1 neighbors before distance-2.',
    definition: 'A graph traversal algorithm that explores all neighbor nodes at the present depth before moving to nodes at the next depth level.',
    whyItExists: 'Guarantees the shortest path (fewest edges) on unweighted graphs and explores connected components level-by-level.',
    howItWorks: 'Uses a FIFO Queue: enqueues start, dequeues front, marks visited, and enqueues unvisited neighbors.',
    complexity: { time: 'O(V + E)', space: 'Aux: O(V) queue & visited set' },
    sampleCode: `def bfs(graph, start):\n    visited = [start]\n    queue = [start]\n    while queue:\n        node = queue.pop(0)\n        for n in graph[node]:\n            if n not in visited:\n                visited.append(n); queue.append(n)\n    return visited`,
    structureType: 'graph'
  },
  {
    id: 'graph_dfs',
    title: 'Depth-First Search (DFS)',
    category: 'Algorithms',
    analogyIcon: 'network',
    analogyTitle: 'Exploring a Maze by Following One Wall',
    analogyDesc: 'Walk as far down a corridor as you can. When you hit a dead end, backtrack to the last intersection and try the other corridor.',
    definition: 'A graph traversal algorithm that explores as deep as possible along each branch before backtracking.',
    whyItExists: 'Essential for topological sorting, cycle detection, maze solving, and strongly connected components.',
    howItWorks: 'Explores recursively using the system call stack or an explicit LIFO Stack.',
    complexity: { time: 'O(V + E)', space: 'Aux: O(V) recursion stack' },
    sampleCode: `def dfs(graph, node, visited=None):\n    if visited is None: visited = []\n    visited.append(node)\n    for neighbor in graph[node]:\n        if neighbor not in visited:\n            dfs(graph, neighbor, visited)\n    return visited`,
    structureType: 'graph'
  },
  {
    id: 'graph_dijkstra',
    title: "Dijkstra's Shortest Path",
    category: 'Algorithms',
    analogyIcon: 'network',
    analogyTitle: 'GPS Navigation Fastest Route',
    analogyDesc: 'GPS maps calculate toll distances and road delays, greedily selecting the lowest accumulated distance to reach your destination.',
    definition: 'A greedy graph search algorithm that finds the shortest path between nodes in a graph with non-negative edge weights.',
    whyItExists: 'Powers internet routing protocols (OSPF), satellite navigation, ride-share dispatching, and logistics planning.',
    howItWorks: 'Maintains tentative distance table. Greedily extracts the closest unvisited vertex and relaxes its outgoing edges.',
    complexity: { time: 'O((V + E) log V) with min-heap • O(V²) with array scan', space: 'Aux: O(V)' },
    sampleCode: `distances = {node: float('inf') for node in graph}\ndistances[start] = 0\n# Greedily relax neighbors of min-distance node`,
    structureType: 'graph'
  },
  {
    id: 'recursion',
    title: 'Recursion & Call Stack Frames',
    category: 'Algorithms',
    analogyIcon: 'repeat',
    analogyTitle: 'Russian Nesting Dolls (Matryoshka)',
    analogyDesc: 'Open a doll to find a smaller doll inside. Repeat until you reach the solid baby doll (base case), then assemble back up.',
    definition: 'A computational method where a function solves a problem by calling smaller instances of itself until reaching a termination base case.',
    whyItExists: 'Natural paradigm for divide-and-conquer, tree traversals, inductive proofs, and backtracking.',
    howItWorks: 'Each recursive call pushes an isolated stack frame onto the memory call stack. Returns pop frames.',
    complexity: { time: 'O(N) for linear recursion • O(2^N) for naive Fibonacci', space: 'Aux: O(depth) stack memory' },
    sampleCode: `def factorial(n):\n    if n <= 1: return 1\n    return n * factorial(n - 1)`,
    structureType: 'recursion'
  },
  {
    id: 'string_ops',
    title: 'String Operations & Palindromes',
    category: 'Data Structures',
    analogyIcon: 'layers',
    analogyTitle: 'Two-Way Mirror Word Check',
    analogyDesc: 'Read a word from left-to-right, then right-to-left. If both directions read identical characters (like RACECAR), it is a palindrome.',
    definition: 'Immutable sequence of characters in memory with contiguous byte representations.',
    whyItExists: 'Core primitive for text processing, lexical analysis, compilers, search engines, and pattern matching.',
    howItWorks: 'Two-pointer technique tests whether text[i] == text[len - 1 - i].',
    complexity: { time: 'Length: O(1) • Slice/Reverse: O(N) • Palindrome Check: O(N)', space: 'Aux: O(N) for slices' },
    sampleCode: `text = "RACECAR"\nis_pal = (text == text[::-1])\nprint("Is Palindrome:", is_pal)`,
    structureType: 'string'
  }
];

export const ExploreDSAPage: React.FC<ExploreDSAPageProps> = ({ onLaunchTopic, theme = 'dark' }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<'all' | 'Data Structures' | 'Algorithms'>('all');

  const isDark = theme === 'dark';

  const filteredTopics = DSA_TOPICS.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.analogyTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.definition.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.whyItExists.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCat === 'all' || t.category === selectedCat;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="flex flex-col gap-8 py-8 px-4 sm:px-8 max-w-7xl mx-auto z-10 relative">
      {/* Header */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-mono font-bold text-xs">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          INTERACTIVE DSA THEORY & ANALOGIES
        </div>
        <h1 className={`text-3xl sm:text-5xl font-extrabold font-sans ${isDark ? 'text-white' : 'text-slate-900'}`}>
          Master Algorithms Through Real-World Intuition
        </h1>
        <p className={`text-sm sm:text-base leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Explore the complete inventory of 26 implemented data structures and algorithms. Connect each topic to intuitive real-world analogies, verified mathematical complexities, and launch straight into live code execution and 3D visualization.
        </p>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-4">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search concepts, analogies, data structures, or algorithms..."
              className={`w-full rounded-xl pl-10 pr-4 py-2.5 text-xs border focus:outline-none focus:border-indigo-500 font-sans ${
                isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
              }`}
            />
          </div>

          <div className={`flex items-center gap-1 border p-1 rounded-xl text-xs font-semibold ${
            isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-100 border-slate-300'
          }`}>
            <button
              onClick={() => setSelectedCat('all')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCat === 'all' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              All Topics ({DSA_TOPICS.length})
            </button>
            <button
              onClick={() => setSelectedCat('Data Structures')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCat === 'Data Structures' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              Data Structures ({DSA_TOPICS.filter(t => t.category === 'Data Structures').length})
            </button>
            <button
              onClick={() => setSelectedCat('Algorithms')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedCat === 'Algorithms' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')
              }`}
            >
              Algorithms ({DSA_TOPICS.filter(t => t.category === 'Algorithms').length})
            </button>
          </div>
        </div>
      </div>

      {/* Grid of Theory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
        {filteredTopics.map((topic) => (
          <TheoryCard
            key={topic.id}
            topic={topic}
            onLaunchStudio={(t) => onLaunchTopic(t.id)}
            theme={theme}
          />
        ))}
      </div>
    </div>
  );
};
