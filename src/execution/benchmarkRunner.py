"""
Vihanga Real Performance Benchmarking Harness
Executes real algorithm implementations in CPython using time.perf_counter_ns().
Runs multiple repetitions, takes the median, excludes tracing & DOM overhead,
and also tracks exact comparisons, swaps, and writes.
"""

import sys
import json
import time
import random
import statistics

# --- Pure Implementations for High-Speed Timing (Uninstrumented) ---

def bubble_sort_uninstrumented(arr):
    a = list(arr)
    n = len(a)
    for i in range(n):
        for j in range(0, n - i - 1):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
    return a

def bubble_sort_optimized_uninstrumented(arr):
    a = list(arr)
    n = len(a)
    for i in range(n):
        swapped = False
        for j in range(0, n - i - 1):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break
    return a

def selection_sort_uninstrumented(arr):
    a = list(arr)
    n = len(a)
    for i in range(n):
        min_idx = i
        for j in range(i + 1, n):
            if a[j] < a[min_idx]:
                min_idx = j
        if min_idx != i:
            a[i], a[min_idx] = a[min_idx], a[i]
    return a

def insertion_sort_uninstrumented(arr):
    a = list(arr)
    n = len(a)
    for i in range(1, n):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key
    return a

def merge_sort_uninstrumented(arr):
    a = list(arr)
    def _sort(lst):
        if len(lst) <= 1:
            return lst
        mid = len(lst) // 2
        left = _sort(lst[:mid])
        right = _sort(lst[mid:])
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
    return _sort(a)

def quick_sort_uninstrumented(arr):
    a = list(arr)
    def _quick(low, high):
        if low < high:
            pivot = a[high]
            i = low - 1
            for j in range(low, high):
                if a[j] <= pivot:
                    i += 1
                    a[i], a[j] = a[j], a[i]
            a[i + 1], a[high] = a[high], a[i + 1]
            p = i + 1
            _quick(low, p - 1)
            _quick(p + 1, high)
    _quick(0, len(a) - 1)
    return a

def heap_sort_uninstrumented(arr):
    a = list(arr)
    n = len(a)
    def sift_down(sz, root):
        largest = root
        left = 2 * root + 1
        right = 2 * root + 2
        if left < sz and a[left] > a[largest]:
            largest = left
        if right < sz and a[right] > a[largest]:
            largest = right
        if largest != root:
            a[root], a[largest] = a[largest], a[root]
            sift_down(sz, largest)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(n, i)
    for i in range(n - 1, 0, -1):
        a[i], a[0] = a[0], a[i]
        sift_down(i, 0)
    return a

def shell_sort_uninstrumented(arr):
    a = list(arr)
    n = len(a)
    gap = n // 2
    while gap > 0:
        for i in range(gap, n):
            temp = a[i]
            j = i
            while j >= gap and a[j - gap] > temp:
                a[j] = a[j - gap]
                j -= gap
            a[j] = temp
        gap //= 2
    return a

def counting_sort_uninstrumented(arr):
    a = list(arr)
    if not a:
        return a
    min_v = min(a)
    max_v = max(a)
    rng = max_v - min_v + 1
    # Guard against huge memory allocation on vast key ranges
    if rng > 1_000_000:
        return sorted(a)
    count = [0] * rng
    for x in a:
        count[x - min_v] += 1
    out = []
    for val_offset, c in enumerate(count):
        out.extend([val_offset + min_v] * c)
    return out

def radix_sort_uninstrumented(arr):
    a = list(arr)
    if not a:
        return a
    min_val = min(a)
    shifted = [x - min_val for x in a]
    max_val = max(shifted)
    exp = 1
    while max_val // exp > 0:
        buckets = [[] for _ in range(10)]
        for x in shifted:
            digit = (x // exp) % 10
            buckets[digit].append(x)
        shifted = [item for b in buckets for item in b]
        exp *= 10
    return [x + min_val for x in shifted]


# --- Instrumented Counter Class for Exact Operation Measurement ---

class OpCounter:
    def __init__(self):
        self.comparisons = 0
        self.swaps = 0
        self.writes = 0
        self.aux_writes = 0

def bubble_sort_instrumented(arr, counter):
    a = list(arr)
    n = len(a)
    for i in range(n):
        swapped = False
        for j in range(0, n - i - 1):
            counter.comparisons += 1
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                counter.swaps += 1
                counter.writes += 2
                swapped = True
        if not swapped:
            break
    return a

def selection_sort_instrumented(arr, counter):
    a = list(arr)
    n = len(a)
    for i in range(n):
        min_idx = i
        for j in range(i + 1, n):
            counter.comparisons += 1
            if a[j] < a[min_idx]:
                min_idx = j
        if min_idx != i:
            a[i], a[min_idx] = a[min_idx], a[i]
            counter.swaps += 1
            counter.writes += 2
    return a

def insertion_sort_instrumented(arr, counter):
    a = list(arr)
    n = len(a)
    for i in range(1, n):
        key = a[i]
        j = i - 1
        while j >= 0:
            counter.comparisons += 1
            if a[j] > key:
                a[j + 1] = a[j]
                counter.writes += 1
                j -= 1
            else:
                break
        a[j + 1] = key
        counter.writes += 1
    return a

def merge_sort_instrumented(arr, counter):
    def _sort(lst):
        if len(lst) <= 1:
            return lst
        mid = len(lst) // 2
        left = _sort(lst[:mid])
        right = _sort(lst[mid:])
        res = []
        i = j = 0
        while i < len(left) and j < len(right):
            counter.comparisons += 1
            if left[i] <= right[j]:
                res.append(left[i])
                counter.aux_writes += 1
                i += 1
            else:
                res.append(right[j])
                counter.aux_writes += 1
                j += 1
        while i < len(left):
            res.append(left[i])
            counter.aux_writes += 1
            i += 1
        while j < len(right):
            res.append(right[j])
            counter.aux_writes += 1
            j += 1
        return res
    sorted_res = _sort(list(arr))
    counter.writes = counter.aux_writes
    return sorted_res

def quick_sort_instrumented(arr, counter):
    a = list(arr)
    def _quick(low, high):
        if low < high:
            pivot = a[high]
            i = low - 1
            for j in range(low, high):
                counter.comparisons += 1
                if a[j] <= pivot:
                    i += 1
                    a[i], a[j] = a[j], a[i]
                    counter.swaps += 1
                    counter.writes += 2
            a[i + 1], a[high] = a[high], a[i + 1]
            counter.swaps += 1
            counter.writes += 2
            p = i + 1
            _quick(low, p - 1)
            _quick(p + 1, high)
    _quick(0, len(a) - 1)
    return a

def heap_sort_instrumented(arr, counter):
    a = list(arr)
    n = len(a)
    def sift_down(sz, root):
        largest = root
        left = 2 * root + 1
        right = 2 * root + 2
        if left < sz:
            counter.comparisons += 1
            if a[left] > a[largest]:
                largest = left
        if right < sz:
            counter.comparisons += 1
            if a[right] > a[largest]:
                largest = right
        if largest != root:
            a[root], a[largest] = a[largest], a[root]
            counter.swaps += 1
            counter.writes += 2
            sift_down(sz, largest)
    for i in range(n // 2 - 1, -1, -1):
        sift_down(n, i)
    for i in range(n - 1, 0, -1):
        a[i], a[0] = a[0], a[i]
        counter.swaps += 1
        counter.writes += 2
        sift_down(i, 0)
    return a

def shell_sort_instrumented(arr, counter):
    a = list(arr)
    n = len(a)
    gap = n // 2
    while gap > 0:
        for i in range(gap, n):
            temp = a[i]
            j = i
            while j >= gap:
                counter.comparisons += 1
                if a[j - gap] > temp:
                    a[j] = a[j - gap]
                    counter.writes += 1
                    j -= gap
                else:
                    break
            a[j] = temp
            counter.writes += 1
        gap //= 2
    return a

def counting_sort_instrumented(arr, counter):
    a = list(arr)
    if not a:
        return a
    min_v = min(a)
    max_v = max(a)
    rng = max_v - min_v + 1
    if rng > 1_000_000:
        return sorted(a)
    count = [0] * rng
    for x in a:
        count[x - min_v] += 1
        counter.writes += 1
    out = []
    for val_offset, c in enumerate(count):
        for _ in range(c):
            out.append(val_offset + min_v)
            counter.writes += 1
    return out

def radix_sort_instrumented(arr, counter):
    a = list(arr)
    if not a:
        return a
    min_val = min(a)
    shifted = [x - min_val for x in a]
    max_val = max(shifted)
    exp = 1
    while max_val // exp > 0:
        buckets = [[] for _ in range(10)]
        for x in shifted:
            digit = (x // exp) % 10
            buckets[digit].append(x)
            counter.aux_writes += 1
        shifted = [item for b in buckets for item in b]
        counter.writes += len(shifted)
        exp *= 10
    return [x + min_val for x in shifted]


REGISTRY = {
    'bubble_sort': (bubble_sort_optimized_uninstrumented, bubble_sort_instrumented, 'Bubble Sort (optimized)'),
    'bubble_sort_unoptimized': (bubble_sort_uninstrumented, bubble_sort_instrumented, 'Bubble Sort (unoptimized)'),
    'selection_sort': (selection_sort_uninstrumented, selection_sort_instrumented, 'Selection Sort'),
    'insertion_sort': (insertion_sort_uninstrumented, insertion_sort_instrumented, 'Insertion Sort'),
    'merge_sort': (merge_sort_uninstrumented, merge_sort_instrumented, 'Merge Sort'),
    'quick_sort': (quick_sort_uninstrumented, quick_sort_instrumented, 'Quick Sort (Lomuto)'),
    'heap_sort': (heap_sort_uninstrumented, heap_sort_instrumented, 'Heap Sort'),
    'shell_sort': (shell_sort_uninstrumented, shell_sort_instrumented, 'Shell Sort'),
    'counting_sort': (counting_sort_uninstrumented, counting_sort_instrumented, 'Counting Sort'),
    'radix_sort': (radix_sort_uninstrumented, radix_sort_instrumented, 'Radix Sort')
}

def generate_data(size, distribution, seed=42):
    rng = random.Random(seed + size)
    if distribution == 'sorted':
        return list(range(1, size + 1))
    elif distribution == 'reverse':
        return list(range(size, 0, -1))
    elif distribution == 'nearly_sorted':
        arr = list(range(1, size + 1))
        # swap ~5% of elements
        num_swaps = max(1, size // 20)
        for _ in range(num_swaps):
            i = rng.randint(0, size - 1)
            j = rng.randint(0, size - 1)
            arr[i], arr[j] = arr[j], arr[i]
        return arr
    elif distribution == 'few_unique':
        palette = [rng.randint(1, 50) for _ in range(min(4, size))]
        return [rng.choice(palette) for _ in range(size)]
    elif distribution == 'negatives':
        return [rng.randint(-5000, 5000) for _ in range(size)]
    else:  # random
        return [rng.randint(1, 10000) for _ in range(size)]

def run_benchmarks(config):
    algo_keys = config.get('algorithms', ['bubble_sort', 'quick_sort'])
    sizes = config.get('sizes', [10, 50, 100, 500, 1000])
    distribution = config.get('distribution', 'random')
    repetitions = max(1, min(10, int(config.get('repetitions', 5))))

    results = []

    for key in algo_keys:
        if key not in REGISTRY:
            continue
        uninstrumented_fn, instrumented_fn, name = REGISTRY[key]
        by_size = {}

        for size in sizes:
            # Skip quadratic sorts on sizes >= 10,000 to prevent timeouts
            if size >= 10000 and key in ('bubble_sort', 'bubble_sort_unoptimized', 'selection_sort', 'insertion_sort'):
                by_size[str(size)] = {
                    'skipped': True,
                    'reason': 'Skipped for quadratic algorithms to prevent excessive runtime (>10k elements)'
                }
                continue

            test_data = generate_data(size, distribution)

            # Untraced wall-clock timing using time.perf_counter_ns
            timings_us = []
            for _ in range(repetitions):
                # Copy array
                c = list(test_data)
                t0 = time.perf_counter_ns()
                sorted_c = uninstrumented_fn(c)
                t1 = time.perf_counter_ns()
                timings_us.append((t1 - t0) / 1000.0)

            median_us = statistics.median(timings_us)
            min_us = min(timings_us)
            max_us = max(timings_us)

            # Instrumented single run for exact operation counts
            counter = OpCounter()
            instrumented_fn(test_data, counter)

            by_size[str(size)] = {
                'medianUs': round(median_us, 2),
                'minUs': round(min_us, 2),
                'maxUs': round(max_us, 2),
                'repetitions': repetitions,
                'comparisons': counter.comparisons,
                'swaps': counter.swaps,
                'writes': counter.writes,
                'auxWrites': counter.aux_writes
            }

        results.append({
            'id': key,
            'name': name,
            'bySize': by_size
        })

    return {
        'success': True,
        'distribution': distribution,
        'sizes': sizes,
        'results': results,
        'methodology': (
            'Median wall-clock runtime measured with time.perf_counter_ns() across '
            f'{repetitions} repetitions in pure CPython. Excludes tracing, DOM rendering, '
            'and animation overhead.'
        )
    }

def main():
    try:
        raw_input = sys.stdin.read()
        config = json.loads(raw_input) if raw_input.strip() else {}
        output = run_benchmarks(config)
        print(json.dumps(output))
    except Exception as e:
        print(json.dumps({'success': False, 'error': str(e)}))

if __name__ == '__main__':
    main()

