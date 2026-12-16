// Automated Verification Suite for Algorithm Race Page (Section 7 Validation)
const API_URL = 'http://localhost:3000/api/execute';

const RACE_CODE_BUILDERS = {
  bubble_sort: (arrStr) => `arr = list(${arrStr})
n = len(arr)
for i in range(n):
    for j in range(0, n - i - 1):
        if arr[j] > arr[j + 1]:
            arr[j], arr[j + 1] = arr[j + 1], arr[j]
sorted_arr = list(arr)
print("Bubble Sorted:", sorted_arr)`,

  selection_sort: (arrStr) => `arr = list(${arrStr})
n = len(arr)
for i in range(n):
    min_idx = i
    for j in range(i + 1, n):
        if arr[j] < arr[min_idx]:
            min_idx = j
    if min_idx != i:
        arr[i], arr[min_idx] = arr[min_idx], arr[i]
sorted_arr = list(arr)
print("Selection Sorted:", sorted_arr)`,

  insertion_sort: (arrStr) => `arr = list(${arrStr})
for i in range(1, len(arr)):
    key = arr[i]
    j = i - 1
    while j >= 0 and arr[j] > key:
        arr[j + 1] = arr[j]
        j -= 1
    arr[j + 1] = key
sorted_arr = list(arr)
print("Insertion Sorted:", sorted_arr)`,

  merge_sort: (arrStr) => `arr = list(${arrStr})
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
print("Merge Sorted:", sorted_arr)`,

  quick_sort: (arrStr) => `arr = list(${arrStr})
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
};

async function runPython(code, id) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      language: 'python',
      stdin: '',
      executionId: id,
      isolated: true
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

function extractContenderVisualArray(apiResult, progressSteps, initialCopy) {
  const trace = Array.isArray(apiResult.trace) ? apiResult.trace : [];
  if (trace.length === 0 || progressSteps <= 0) {
    return [...initialCopy];
  }
  const clampedIdx = Math.min(Math.max(0, progressSteps - 1), trace.length - 1);
  const isFinalStep = clampedIdx === trace.length - 1;

  for (let idx = clampedIdx; idx >= 0; idx--) {
    const st = trace[idx];
    const vars = st?.variables || {};
    if (isFinalStep && Array.isArray(vars.sorted_arr)) {
      return vars.sorted_arr.map(Number);
    }
    if (Array.isArray(vars.a) && vars.a.length === initialCopy.length) {
      return vars.a.map(Number);
    }
    if (Array.isArray(vars.arr) && vars.arr.length === initialCopy.length) {
      return vars.arr.map(Number);
    }
    if (Array.isArray(st?.activeData) && st.activeData.length === initialCopy.length) {
      return st.activeData.map(Number);
    }
  }
  return [...initialCopy];
}

const RACE_TEST_CASES = [
  {
    name: '1. Bubble Sort vs Quick Sort (Default Shared Input [38, 27, 43, 3, 9, 82, 18])',
    leftAlgo: 'bubble_sort',
    rightAlgo: 'quick_sort',
    input: [38, 27, 43, 3, 9, 82, 18]
  },
  {
    name: '2. Merge Sort vs Quick Sort ([38, 27, 43, 3, 9, 82, 18])',
    leftAlgo: 'merge_sort',
    rightAlgo: 'quick_sort',
    input: [38, 27, 43, 3, 9, 82, 18]
  },
  {
    name: '3. Insertion Sort vs Bubble Sort ([38, 27, 43, 3, 9, 82, 18])',
    leftAlgo: 'insertion_sort',
    rightAlgo: 'bubble_sort',
    input: [38, 27, 43, 3, 9, 82, 18]
  },
  {
    name: '4. Already Sorted Input ([1, 2, 3, 4, 5, 6, 7])',
    leftAlgo: 'bubble_sort',
    rightAlgo: 'quick_sort',
    input: [1, 2, 3, 4, 5, 6, 7]
  },
  {
    name: '5. Reverse Sorted Input ([90, 75, 60, 45, 30, 15, 0])',
    leftAlgo: 'merge_sort',
    rightAlgo: 'insertion_sort',
    input: [90, 75, 60, 45, 30, 15, 0]
  },
  {
    name: '6. Duplicate Values ([5, 2, 5, 1, 2, 5, 1])',
    leftAlgo: 'quick_sort',
    rightAlgo: 'selection_sort',
    input: [5, 2, 5, 1, 2, 5, 1]
  },
  {
    name: '7. Negative Numbers ([-15, 0, -3, 8, -22, 4, -1])',
    leftAlgo: 'merge_sort',
    rightAlgo: 'quick_sort',
    input: [-15, 0, -3, 8, -22, 4, -1]
  },
  {
    name: '8. Empty Array ([])',
    leftAlgo: 'bubble_sort',
    rightAlgo: 'quick_sort',
    input: []
  },
  {
    name: '9. Single-Element Array ([42])',
    leftAlgo: 'merge_sort',
    rightAlgo: 'quick_sort',
    input: [42]
  }
];

async function main() {
  let passed = 0;
  let failed = 0;

  console.log('=== VIHANGA ALGORITHM RACE VERIFICATION SUITE ===\n');

  for (const tc of RACE_TEST_CASES) {
    const copyA = [...tc.input];
    const copyB = [...tc.input];
    const expectedSorted = [...tc.input].sort((a, b) => a - b);

    const codeA = RACE_CODE_BUILDERS[tc.leftAlgo](JSON.stringify(copyA));
    const codeB = RACE_CODE_BUILDERS[tc.rightAlgo](JSON.stringify(copyB));

    // Execute both contenders concurrently via Promise.all just like AlgorithmRacePage
    const [resA, resB] = await Promise.all([
      runPython(codeA, `race_A_${Date.now()}`),
      runPython(codeB, `race_B_${Date.now()}`)
    ]);

    const totalStepsA = Array.isArray(resA.trace) ? resA.trace.length : 0;
    const totalStepsB = Array.isArray(resB.trace) ? resB.trace.length : 0;

    // Ready state (0 / totalSteps) visual array must equal initial input
    const readyVisualA = extractContenderVisualArray(resA, 0, copyA);
    const readyVisualB = extractContenderVisualArray(resB, 0, copyB);

    // Completed state (totalSteps / totalSteps) visual array
    const finalVisualA = extractContenderVisualArray(resA, totalStepsA, copyA);
    const finalVisualB = extractContenderVisualArray(resB, totalStepsB, copyB);

    // Actual algorithm result from finalVariables.sorted_arr
    const actualResultA = resA.variables?.sorted_arr ?? resA.variables?.arr ?? [];
    const actualResultB = resB.variables?.sorted_arr ?? resB.variables?.arr ?? [];

    const expectedJson = JSON.stringify(expectedSorted);
    const initialJson = JSON.stringify(tc.input);

    const okReady =
      JSON.stringify(readyVisualA) === initialJson &&
      JSON.stringify(readyVisualB) === initialJson;

    const okA =
      !resA.error &&
      totalStepsA > 0 &&
      JSON.stringify(finalVisualA) === expectedJson &&
      JSON.stringify(actualResultA) === expectedJson &&
      resA.stdout.includes(JSON.stringify(expectedSorted).replace(/,/g, ', '));

    const okB =
      !resB.error &&
      totalStepsB > 0 &&
      JSON.stringify(finalVisualB) === expectedJson &&
      JSON.stringify(actualResultB) === expectedJson &&
      resB.stdout.includes(JSON.stringify(expectedSorted).replace(/,/g, ', '));

    if (okReady && okA && okB) {
      passed++;
      console.log(`PASS: ${tc.name}`);
      console.log(`      Contender A (${tc.leftAlgo}): 0/${totalStepsA} -> ${totalStepsA}/${totalStepsA} steps | Final: ${JSON.stringify(finalVisualA)}`);
      console.log(`      Contender B (${tc.rightAlgo}): 0/${totalStepsB} -> ${totalStepsB}/${totalStepsB} steps | Final: ${JSON.stringify(finalVisualB)}`);
    } else {
      failed++;
      console.error(`FAIL: ${tc.name}`);
      console.error('  Expected:', expectedSorted);
      console.error('  Contender A:', { error: resA.error, totalStepsA, finalVisualA, actualResultA, stdout: resA.stdout });
      console.error('  Contender B:', { error: resB.error, totalStepsB, finalVisualB, actualResultB, stdout: resB.stdout });
    }
  }

  console.log(`\n=== SUMMARY: ${passed}/${RACE_TEST_CASES.length} PASSED, ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
