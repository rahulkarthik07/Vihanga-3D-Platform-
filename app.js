/**
 * VIHANGA PLATFORM - MASTER TECHNICAL DOCUMENTATION & 3D SIMULATOR
 * Fully Interactive JavaScript Engine
 */

// Global State
let currentTheme = localStorage.getItem('vihanga_theme') || 'dark';
let searchIndex = [];
let simState = {
    preset: 'mergesort',
    stepIndex: 0,
    isPlaying: false,
    timer: null,
    speed: 3,
    steps: []
};

// 3D Scene Variables
let scene, camera, renderer, controls;
let threeObjects = [];

// Initialize upon DOM load
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    buildSearchIndex();
    initSidebar();
    initScrollSpy();
    initReadingProgress();
    initThreeSimulator();
    loadAlgorithmPreset('mergesort');
    setupEventListeners();
});

/* ==========================================================================
   Theme Management (Light / Dark)
   ========================================================================== */
function initTheme() {
    document.documentElement.setAttribute('data-theme', currentTheme);
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        themeBtn.addEventListener('click', toggleTheme);
    }
}

function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', currentTheme);
    localStorage.setItem('vihanga_theme', currentTheme);
    showToast(`Switched to ${currentTheme.toUpperCase()} mode`);
    
    // Update Three.js lighting & background if initialized
    if (scene) {
        const isDark = currentTheme === 'dark';
        scene.background = new THREE.Color(isDark ? 0x090d16 : 0xdde3ea);
    }
}

/* ==========================================================================
   Search Engine & Indexing
   ========================================================================== */
function buildSearchIndex() {
    const sections = document.querySelectorAll('.doc-section');
    searchIndex = [];
    sections.forEach(sec => {
        const title = sec.getAttribute('data-title') || '';
        const category = sec.getAttribute('data-category') || '';
        const id = sec.id;
        const textContent = sec.innerText.substring(0, 400).replace(/\s+/g, ' ');
        searchIndex.push({ id, title, category, text: textContent });
    });
}

function setupEventListeners() {
    const searchInput = document.getElementById('global-search');
    const searchPopup = document.getElementById('search-results-popup');

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim().toLowerCase();
            if (query.length < 2) {
                searchPopup.classList.add('hidden');
                return;
            }
            renderSearchResults(query, searchPopup);
        });

        // Global hotkey Ctrl+K / Cmd+K
        window.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                searchInput.focus();
                searchInput.select();
            }
            if (e.key === 'Escape') {
                searchPopup.classList.add('hidden');
            }
        });

        // Close search popup on click outside
        document.addEventListener('click', (e) => {
            if (!searchInput.contains(e.target) && !searchPopup.contains(e.target)) {
                searchPopup.classList.add('hidden');
            }
        });
    }

    // Sidebar filter
    const sidebarFilter = document.getElementById('sidebar-filter');
    if (sidebarFilter) {
        sidebarFilter.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            const navItems = document.querySelectorAll('.nav-item');
            navItems.forEach(item => {
                const text = item.innerText.toLowerCase();
                if (text.includes(val)) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    }

    // Font size controls
    let currentFontSize = 15;
    document.getElementById('font-increase')?.addEventListener('click', () => {
        if (currentFontSize < 20) {
            currentFontSize += 1;
            document.documentElement.style.fontSize = currentFontSize + 'px';
            showToast(`Font size: ${currentFontSize}px`);
        }
    });
    document.getElementById('font-decrease')?.addEventListener('click', () => {
        if (currentFontSize > 12) {
            currentFontSize -= 1;
            document.documentElement.style.fontSize = currentFontSize + 'px';
            showToast(`Font size: ${currentFontSize}px`);
        }
    });

    // Print button
    document.getElementById('print-btn')?.addEventListener('click', () => {
        window.print();
    });

    // Mobile sidebar toggle
    document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
        document.getElementById('app-sidebar')?.classList.toggle('open');
    });

    // Preset selection in Simulator
    document.getElementById('demo-select')?.addEventListener('change', (e) => {
        loadAlgorithmPreset(e.target.value);
    });

    // Simulator Controls
    document.getElementById('sim-play-btn')?.addEventListener('click', togglePlay);
    document.getElementById('sim-step-btn')?.addEventListener('click', stepForward);
    document.getElementById('sim-back-btn')?.addEventListener('click', stepBackward);
    document.getElementById('sim-reset-btn')?.addEventListener('click', resetSimulation);
    document.getElementById('sim-speed')?.addEventListener('input', (e) => {
        simState.speed = parseInt(e.target.value);
        if (simState.isPlaying) {
            pauseSimulation();
            playSimulation();
        }
    });

    // Back to top button
    const backToTop = document.getElementById('back-to-top');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 400) {
            backToTop?.classList.add('visible');
        } else {
            backToTop?.classList.remove('visible');
        }
    });
    backToTop?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Visualizer launcher
    document.getElementById('visualizer-toggle-btn')?.addEventListener('click', () => {
        scrollToSimulator();
    });
}

function scrollToSimulator() {
    const el = document.getElementById('interactive-simulator-anchor');
    if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        showToast('🎮 Interactive 3D Simulator active');
    }
}

function renderSearchResults(query, popup) {
    const results = searchIndex.filter(item => 
        item.title.toLowerCase().includes(query) || item.text.toLowerCase().includes(query)
    ).slice(0, 8);

    if (results.length === 0) {
        popup.innerHTML = '<div class="search-result-item" style="color:var(--text-muted);">No matching sections found.</div>';
        popup.classList.remove('hidden');
        return;
    }

    popup.innerHTML = results.map(r => `
        <div class="search-result-item" onclick="jumpToSection('${r.id}')">
            <div class="search-result-title">
                <span>${highlightQuery(r.title, query)}</span>
                <span class="search-result-cat">${r.category}</span>
            </div>
            <div class="search-result-snippet">${highlightQuery(r.text, query)}</div>
        </div>
    `).join('');
    popup.classList.remove('hidden');
}

function highlightQuery(text, query) {
    const regex = new RegExp(`(${query})`, 'gi');
    return text.replace(regex, '<mark style="background:var(--accent-glow);color:var(--text-accent);border-radius:2px;">$1</mark>');
}

function jumpToSection(id) {
    document.getElementById('search-results-popup')?.classList.add('hidden');
    const sec = document.getElementById(id);
    if (sec) {
        sec.scrollIntoView({ behavior: 'smooth' });
    }
}

/* ==========================================================================
   Sidebar & ScrollSpy
   ========================================================================== */
function initSidebar() {
    // Categories are expanded by default
}

function toggleCategory(catId) {
    const el = document.getElementById(catId);
    const parent = el?.closest('.nav-category');
    if (parent) {
        parent.classList.toggle('collapsed');
    }
}

function navigateSection(e, secId) {
    e.preventDefault();
    const target = document.getElementById(secId);
    if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        if (window.innerWidth <= 900) {
            document.getElementById('app-sidebar')?.classList.remove('open');
        }
    }
}

function initScrollSpy() {
    const sections = document.querySelectorAll('.doc-section');
    const navItems = document.querySelectorAll('.nav-item');

    window.addEventListener('scroll', () => {
        let currentSecId = '';
        const scrollPos = window.scrollY + 120;

        sections.forEach(sec => {
            if (sec.offsetTop <= scrollPos) {
                currentSecId = sec.id;
            }
        });

        if (currentSecId) {
            navItems.forEach(item => {
                if (item.getAttribute('data-id') === currentSecId) {
                    item.classList.add('active');
                } else {
                    item.classList.remove('active');
                }
            });
        }
    });
}

function initReadingProgress() {
    const bar = document.getElementById('reading-progress');
    window.addEventListener('scroll', () => {
        const winScroll = document.documentElement.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const scrolled = (winScroll / height) * 100;
        if (bar) bar.style.width = scrolled + '%';
    });
}

/* ==========================================================================
   Toast Notification & Clipboard
   ========================================================================== */
function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.innerText = msg;
    toast.classList.remove('hidden');
    setTimeout(() => {
        toast.classList.add('hidden');
    }, 2400);
}

function copyCode(btn) {
    const wrapper = btn.closest('.code-block-wrapper');
    const code = wrapper ? wrapper.querySelector('code')?.innerText : '';
    if (code) {
        navigator.clipboard.writeText(code).then(() => {
            const originalText = btn.innerHTML;
            btn.innerHTML = '✅ Copied!';
            showToast('Code copied to clipboard');
            setTimeout(() => {
                btn.innerHTML = originalText;
            }, 2000);
        });
    }
}

/* ==========================================================================
   Universal 3D Visualizer Simulation Engine
   ========================================================================== */
const PRESETS = {
    mergesort: {
        title: "Merge Sort Algorithm",
        lang: "Python 3.12",
        code: [
            "def merge_sort(arr):",
            "    if len(arr) <= 1:",
            "        return arr",
            "    mid = len(arr) // 2",
            "    left = merge_sort(arr[:mid])",
            "    right = merge_sort(arr[mid:])",
            "    return merge(left, right)",
            "",
            "arr = [38, 27, 43, 3, 9, 82, 10]",
            "sorted_arr = merge_sort(arr)"
        ],
        steps: [
            { line: 8, desc: "Initialize array arr = [38, 27, 43, 3, 9, 82, 10] in 3D memory space.", data: [38, 27, 43, 3, 9, 82, 10], event: { type: "ARRAY_ALLOC", id: "arr_1", len: 7 }, vars: { arr: "[38, 27, 43, 3, 9, 82, 10]" }, activeIndices: [] },
            { line: 9, desc: "Calling merge_sort(arr). Pushing frame #1 to stack.", data: [38, 27, 43, 3, 9, 82, 10], event: { type: "FUNC_CALL", func: "merge_sort", frame: 1 }, vars: { "arr[:mid]": "[38, 27, 43]", "arr[mid:]": "[3, 9, 82, 10]" }, activeIndices: [0, 1, 2, 3, 4, 5, 6] },
            { line: 4, desc: "Calculate mid = 3. Dividing array into Left and Right sub-branches.", data: [38, 27, 43, 3, 9, 82, 10], event: { type: "ARRAY_SPLIT", mid: 3 }, vars: { mid: 3, left: "[38, 27, 43]" }, activeIndices: [0, 1, 2] },
            { line: 5, desc: "Recursing on Left sub-array: [38, 27, 43]. Frame #2 pushed.", data: [38, 27, 43, 3, 9, 82, 10], event: { type: "FUNC_CALL", func: "merge_sort", frame: 2 }, vars: { arr_left: "[38, 27, 43]" }, activeIndices: [0, 1] },
            { line: 6, desc: "Comparing elements: 38 > 27 -> Swap elements into order [27, 38, 43].", data: [27, 38, 43, 3, 9, 82, 10], event: { type: "ARRAY_SWAP", i: 0, j: 1 }, vars: { left_sorted: "[27, 38, 43]" }, activeIndices: [0, 1] },
            { line: 5, desc: "Recursing on Right sub-array: [3, 9, 82, 10]. Frame #3 pushed.", data: [27, 38, 43, 3, 9, 82, 10], event: { type: "FUNC_CALL", func: "merge_sort", frame: 3 }, vars: { arr_right: "[3, 9, 82, 10]" }, activeIndices: [3, 4, 5, 6] },
            { line: 6, desc: "Sorting right sub-arrays -> [3, 9, 10, 82].", data: [27, 38, 43, 3, 9, 10, 82], event: { type: "ARRAY_MUTATE", id: "arr_right" }, vars: { right_sorted: "[3, 9, 10, 82]" }, activeIndices: [3, 4, 5, 6] },
            { line: 7, desc: "Executing 3D Two-Pointer Merge: [27, 38, 43] + [3, 9, 10, 82] -> [3, 9, 10, 27, 38, 43, 82].", data: [3, 9, 10, 27, 38, 43, 82], event: { type: "MERGE_COMPLETE", result: "[3, 9, 10, 27, 38, 43, 82]" }, vars: { sorted_arr: "[3, 9, 10, 27, 38, 43, 82]" }, activeIndices: [0, 1, 2, 3, 4, 5, 6] }
        ]
    },
    binarysearch: {
        title: "Binary Search in 3D Space",
        lang: "Python 3.12",
        code: [
            "def binary_search(arr, target):",
            "    low, high = 0, len(arr) - 1",
            "    while low <= high:",
            "        mid = (low + high) // 2",
            "        if arr[mid] == target:",
            "            return mid",
            "        elif arr[mid] < target:",
            "            low = mid + 1",
            "        else:",
            "            high = mid - 1",
            "    return -1",
            "",
            "primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29]",
            "idx = binary_search(primes, 17)"
        ],
        steps: [
            { line: 13, desc: "Initialize sorted array primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], target = 17.", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "ARRAY_INIT", target: 17 }, vars: { target: 17, len: 10 }, activeIndices: [] },
            { line: 2, desc: "Pointers initialized: low = 0 (2), high = 9 (29). Search window: entire array.", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "POINTER_SET", low: 0, high: 9 }, vars: { low: 0, high: 9 }, activeIndices: [0, 9] },
            { line: 4, desc: "Calculate mid = (0 + 9) // 2 = 4 (value = 11).", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "POINTER_MID", mid: 4, val: 11 }, vars: { low: 0, mid: 4, high: 9, "arr[mid]": 11 }, activeIndices: [4] },
            { line: 7, desc: "arr[4] (11) < 17 -> Target is in right half. Adjust low = mid + 1 = 5.", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "RANGE_PRUNE", leftPruned: [0, 1, 2, 3, 4] }, vars: { low: 5, high: 9 }, activeIndices: [5, 9] },
            { line: 4, desc: "Calculate new mid = (5 + 9) // 2 = 7 (value = 19).", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "POINTER_MID", mid: 7, val: 19 }, vars: { low: 5, mid: 7, high: 9, "arr[mid]": 19 }, activeIndices: [7] },
            { line: 9, desc: "arr[7] (19) > 17 -> Target is in left sub-window. Adjust high = mid - 1 = 6.", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "RANGE_PRUNE", rightPruned: [7, 8, 9] }, vars: { low: 5, high: 6 }, activeIndices: [5, 6] },
            { line: 4, desc: "Calculate new mid = (5 + 6) // 2 = 5 (value = 13).", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "POINTER_MID", mid: 5, val: 13 }, vars: { low: 5, mid: 5, high: 6, "arr[mid]": 13 }, activeIndices: [5] },
            { line: 7, desc: "arr[5] (13) < 17 -> Adjust low = 6. Window now single element: index 6.", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "POINTER_SET", low: 6, high: 6 }, vars: { low: 6, high: 6 }, activeIndices: [6] },
            { line: 5, desc: "MATCH FOUND! arr[6] == 17. Returning index 6 in O(log N) time.", data: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29], event: { type: "TARGET_FOUND", index: 6, value: 17 }, vars: { result: 6, target: 17 }, activeIndices: [6] }
        ]
    },
    recursion: {
        title: "Recursion & Call Stack Frames",
        lang: "Python 3.12",
        code: [
            "def factorial(n):",
            "    if n <= 1:",
            "        return 1",
            "    sub_ans = factorial(n - 1)",
            "    return n * sub_ans",
            "",
            "ans = factorial(4)",
            "print('Result:', ans)"
        ],
        steps: [
            { line: 7, desc: "Calling factorial(4). Pushing Stack Frame 1.", data: [4], event: { type: "STACK_PUSH", frame: "factorial(4)" }, vars: { n: 4 }, activeIndices: [0] },
            { line: 4, desc: "factorial(4) calls factorial(3). Pushing Stack Frame 2.", data: [4, 3], event: { type: "STACK_PUSH", frame: "factorial(3)" }, vars: { "frame_2.n": 3 }, activeIndices: [1] },
            { line: 4, desc: "factorial(3) calls factorial(2). Pushing Stack Frame 3.", data: [4, 3, 2], event: { type: "STACK_PUSH", frame: "factorial(2)" }, vars: { "frame_3.n": 2 }, activeIndices: [2] },
            { line: 4, desc: "factorial(2) calls factorial(1). Pushing Stack Frame 4.", data: [4, 3, 2, 1], event: { type: "STACK_PUSH", frame: "factorial(1)" }, vars: { "frame_4.n": 1 }, activeIndices: [3] },
            { line: 2, desc: "Base condition reached (n <= 1). factorial(1) returns 1. Popping Frame 4.", data: [4, 3, 2, 1], event: { type: "STACK_POP", ret: 1 }, vars: { "return_val": 1 }, activeIndices: [3] },
            { line: 5, desc: "factorial(2) computes 2 * 1 = 2. Popping Frame 3.", data: [4, 3, 2], event: { type: "STACK_POP", ret: 2 }, vars: { "return_val": 2 }, activeIndices: [2] },
            { line: 5, desc: "factorial(3) computes 3 * 2 = 6. Popping Frame 2.", data: [4, 3], event: { type: "STACK_POP", ret: 6 }, vars: { "return_val": 6 }, activeIndices: [1] },
            { line: 5, desc: "factorial(4) computes 4 * 6 = 24. Popping Frame 1.", data: [24], event: { type: "STACK_POP", ret: 24 }, vars: { "final_ans": 24 }, activeIndices: [0] }
        ]
    },
    linkedlist: {
        title: "Linked List Nodes & Pointers",
        lang: "Python 3.12",
        code: [
            "class Node:",
            "    def __init__(self, val, next=None):",
            "        self.val = val",
            "        self.next = next",
            "",
            "head = Node(10, Node(20, Node(30, Node(40))))",
            "curr = head",
            "while curr:",
            "    curr = curr.next"
        ],
        steps: [
            { line: 6, desc: "Allocating 4 Node objects in Heap space: 10 -> 20 -> 30 -> 40.", data: [10, 20, 30, 40], event: { type: "HEAP_ALLOC_CHAIN", count: 4 }, vars: { head: "Node(10)" }, activeIndices: [0] },
            { line: 7, desc: "curr pointer initialized to head (Node 10).", data: [10, 20, 30, 40], event: { type: "POINTER_VISIT", val: 10 }, vars: { "curr.val": 10 }, activeIndices: [0] },
            { line: 9, desc: "Traversing to next node: curr = curr.next (Node 20).", data: [10, 20, 30, 40], event: { type: "POINTER_ADVANCE", to: 20 }, vars: { "curr.val": 20 }, activeIndices: [1] },
            { line: 9, desc: "Traversing to next node: curr = curr.next (Node 30).", data: [10, 20, 30, 40], event: { type: "POINTER_ADVANCE", to: 30 }, vars: { "curr.val": 30 }, activeIndices: [2] },
            { line: 9, desc: "Traversing to next node: curr = curr.next (Node 40).", data: [10, 20, 30, 40], event: { type: "POINTER_ADVANCE", to: 40 }, vars: { "curr.val": 40 }, activeIndices: [3] },
            { line: 8, desc: "curr.next is None. Linked list traversal completed.", data: [10, 20, 30, 40], event: { type: "TRAVERSAL_END" }, vars: { curr: "None" }, activeIndices: [] }
        ]
    },
    memory: {
        title: "Heap & Stack Object Allocation",
        lang: "Python 3.12",
        code: [
            "user_data = {'name': 'Alice', 'role': 'Admin'}",
            "scores = [95, 88, 92]",
            "cache = {'user': user_data, 'scores': scores}",
            "scores.append(99)"
        ],
        steps: [
            { line: 1, desc: "Allocating Dict object in Heap: {'name': 'Alice', 'role': 'Admin'}.", data: [15, 25], event: { type: "HEAP_DICT_ALLOC", id: "0x7f01" }, vars: { user_data: "{...}" }, activeIndices: [0] },
            { line: 2, desc: "Allocating List in Heap: scores = [95, 88, 92].", data: [95, 88, 92], event: { type: "HEAP_LIST_ALLOC", id: "0x7f02" }, vars: { scores: "[95, 88, 92]" }, activeIndices: [1] },
            { line: 3, desc: "Creating composite Cache Dict pointing to user_data & scores references.", data: [15, 25, 95, 88, 92], event: { type: "HEAP_REF_LINK" }, vars: { cache: "{user: ->0x7f01, scores: ->0x7f02}" }, activeIndices: [0, 1] },
            { line: 4, desc: "Mutating scores list in-place: scores.append(99). Cache reflects change.", data: [15, 25, 95, 88, 92, 99], event: { type: "HEAP_MUTATE", item: 99 }, vars: { scores: "[95, 88, 92, 99]" }, activeIndices: [5] }
        ]
    }
};

function initThreeSimulator() {
    const container = document.getElementById('three-canvas-container');
    if (!container || !window.THREE) return;

    // Create Scene, Camera, Renderer
    scene = new THREE.Scene();
    scene.background = new THREE.Color(currentTheme === 'dark' ? 0x090d16 : 0xdde3ea);

    camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 15, 28);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    // Orbit Controls
    if (window.THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.05;
        controls.maxPolarAngle = Math.PI / 2 + 0.1;
    }

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(10, 25, 15);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(0x6366f1, 1.2, 50);
    pointLight.position.set(0, 10, 0);
    scene.add(pointLight);

    // Grid Plane
    const grid = new THREE.GridHelper(30, 30, 0x6366f1, 0x1e293b);
    grid.position.y = -2;
    scene.add(grid);

    // Animation Loop
    function animate() {
        requestAnimationFrame(animate);
        if (controls) controls.update();
        
        // Gentle floating animation for 3D elements
        threeObjects.forEach((obj, idx) => {
            if (obj.userData && obj.userData.isFloating) {
                obj.position.y = obj.userData.baseY + Math.sin(Date.now() * 0.003 + idx) * 0.3;
            }
        });

        renderer.render(scene, camera);
    }
    animate();

    // Resize handler
    window.addEventListener('resize', () => {
        if (!container || !renderer || !camera) return;
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });
}

function setCameraView(mode) {
    if (!camera) return;
    document.querySelectorAll('.cam-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');

    if (mode === 'top') {
        camera.position.set(0, 32, 0.1);
        camera.lookAt(0, 0, 0);
    } else if (mode === 'front') {
        camera.position.set(0, 5, 30);
        camera.lookAt(0, 0, 0);
    } else {
        camera.position.set(0, 15, 28);
        camera.lookAt(0, 0, 0);
    }
}

function loadAlgorithmPreset(presetKey) {
    pauseSimulation();
    const preset = PRESETS[presetKey] || PRESETS.mergesort;
    simState.preset = presetKey;
    simState.stepIndex = 0;
    simState.steps = preset.steps;

    // Render Code Studio
    const codeContent = document.getElementById('sim-code-content');
    const lineNumbers = document.getElementById('sim-line-numbers');
    const langBadge = document.getElementById('sim-lang-badge');

    if (langBadge) langBadge.innerText = preset.lang;
    if (lineNumbers) {
        lineNumbers.innerHTML = preset.code.map((_, i) => `<div>${i + 1}</div>`).join('');
    }
    if (codeContent) {
        codeContent.innerHTML = preset.code.map((line, i) => `<span class="sim-code-line" id="sim-line-${i + 1}">${escapeHtml(line)}</span>`).join('\n');
    }

    // Reset event logs & output
    const eventStream = document.getElementById('sim-event-stream');
    if (eventStream) {
        eventStream.innerHTML = `<div class="log-entry log-init">[SYSTEM] Loaded ${preset.title} (${preset.steps.length} execution frames)</div>`;
    }
    const stdout = document.getElementById('sim-stdout-view');
    if (stdout) stdout.innerText = `[VIHANGA 3D RUNTIME]\nReady to execute ${preset.title}\n`;

    renderSimulationStep(0);
}

function renderSimulationStep(index) {
    if (!simState.steps || !simState.steps[index]) return;
    const step = simState.steps[index];

    // Highlight code line
    document.querySelectorAll('.sim-code-line').forEach(el => el.classList.remove('code-line-highlight'));
    const activeLineEl = document.getElementById(`sim-line-${step.line}`);
    if (activeLineEl) activeLineEl.classList.add('code-line-highlight');

    // Update step info
    const stepDesc = document.getElementById('sim-step-desc');
    if (stepDesc) {
        stepDesc.innerHTML = `<strong>Step ${index + 1}/${simState.steps.length} (Line ${step.line}):</strong> ${step.desc}`;
    }

    // Update Variables panel
    const stackVars = document.getElementById('sim-stack-vars');
    if (stackVars) {
        stackVars.innerHTML = Object.entries(step.vars || {}).map(([k, v]) => `
            <div class="var-card">
                <span class="var-name">${k}</span>
                <span class="var-val">${v}</span>
            </div>
        `).join('') || '<div class="var-empty">No active variables</div>';
    }

    const heapVars = document.getElementById('sim-heap-vars');
    if (heapVars) {
        heapVars.innerHTML = `
            <div class="var-card">
                <span class="var-name">Heap Object Ref</span>
                <span class="var-val">0x${(1000 + index * 42).toString(16)}</span>
            </div>
        `;
    }

    // Append to Event Stream
    const eventStream = document.getElementById('sim-event-stream');
    if (eventStream && step.event) {
        const entry = document.createElement('div');
        entry.className = 'log-entry log-event';
        entry.innerText = `EVENT #${index + 1}: ${JSON.stringify(step.event)}`;
        eventStream.appendChild(entry);
        eventStream.scrollTop = eventStream.scrollHeight;
    }

    // Update 3D Canvas Elements
    render3DObjects(step.data, step.activeIndices);
}

function render3DObjects(dataArray, activeIndices = []) {
    if (!scene || !window.THREE) return;

    // Clear old 3D objects
    threeObjects.forEach(obj => scene.remove(obj));
    threeObjects = [];

    const spacing = 2.4;
    const startX = -((dataArray.length - 1) * spacing) / 2;

    dataArray.forEach((val, i) => {
        const height = Math.max(1, (val / 10) * 1.6);
        const geometry = new THREE.BoxGeometry(1.6, height, 1.6);
        
        const isActive = activeIndices.includes(i);
        const material = new THREE.MeshStandardMaterial({
            color: isActive ? 0x06b6d4 : 0x6366f1,
            emissive: isActive ? 0x0284c7 : 0x1e1b4b,
            roughness: 0.2,
            metalness: 0.8
        });

        const cube = new THREE.Mesh(geometry, material);
        cube.position.set(startX + i * spacing, height / 2 - 2, 0);
        cube.castShadow = true;
        cube.receiveShadow = true;
        
        cube.userData = {
            baseY: height / 2 - 2,
            isFloating: isActive
        };

        scene.add(cube);
        threeObjects.push(cube);
    });
}

function stepForward() {
    if (simState.stepIndex < simState.steps.length - 1) {
        simState.stepIndex++;
        renderSimulationStep(simState.stepIndex);
    } else {
        pauseSimulation();
        showToast('Execution reached end of program.');
    }
}

function stepBackward() {
    if (simState.stepIndex > 0) {
        simState.stepIndex--;
        renderSimulationStep(simState.stepIndex);
    }
}

function togglePlay() {
    if (simState.isPlaying) {
        pauseSimulation();
    } else {
        playSimulation();
    }
}

function playSimulation() {
    simState.isPlaying = true;
    const btn = document.getElementById('sim-play-btn');
    if (btn) btn.innerText = '⏸ Pause';

    const interval = Math.max(300, 1600 - simState.speed * 280);
    simState.timer = setInterval(() => {
        if (simState.stepIndex < simState.steps.length - 1) {
            stepForward();
        } else {
            pauseSimulation();
        }
    }, interval);
}

function pauseSimulation() {
    simState.isPlaying = false;
    const btn = document.getElementById('sim-play-btn');
    if (btn) btn.innerText = '▶ Play';
    if (simState.timer) clearInterval(simState.timer);
}

function resetSimulation() {
    pauseSimulation();
    simState.stepIndex = 0;
    renderSimulationStep(0);
    showToast('Simulation reset to start.');
}

function switchSimTab(tabKey) {
    document.querySelectorAll('.pane-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.sim-tab-content').forEach(c => c.classList.remove('active'));

    event.target.classList.add('active');
    const target = document.getElementById(`tab-${tabKey}`);
    if (target) target.classList.add('active');
}

function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
