import React, { useState, useEffect, useMemo } from 'react';
import { ExecutionStep, ProgramError } from '../types/events';
import { executeCodeAsync } from '../execution/engine';
import { getCurrentAuthScope } from '../theme/themeSystem';
import {
  Target,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Play,
  HelpCircle,
  BarChart2,
  ArrowRight,
  Flame,
  Award,
  Lock,
  Bookmark,
  History,
  Lightbulb
} from 'lucide-react';

type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

interface HiddenTestCase {
  stdinOrCall: string;
  expectedStdout: string;
}

interface ChallengeItem {
  id: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
  points: number;
  prompt: string;
  exampleInput: string;
  exampleOutput: string;
  starterCode: string;
  hint: string;
  explanation: string;
  /** Runs student function / code on unseen hidden assertions via isolated Python execution */
  buildHiddenVerificationCode: (userCode: string) => HiddenTestCase[];
}

const CHALLENGES: ChallengeItem[] = [
  {
    id: 'array_reverse_update',
    title: '1. Array Sum & Target Filter',
    topic: 'Arrays',
    difficulty: 'Beginner',
    points: 20,
    prompt: 'Write `def filter_greater(nums, threshold):` returning a new list of numbers strictly greater than `threshold`.',
    exampleInput: 'nums=[10, 25, 5, 40], threshold=15',
    exampleOutput: '[25, 40]',
    starterCode: `def filter_greater(nums, threshold):
    result = []
    for x in nums:
        if x > threshold:
            result.append(x)
    return result

print(filter_greater([10, 25, 5, 40], 15))`,
    hint: 'Loop through `nums` and append each element where `x > threshold` to a new list.',
    explanation: 'Using a single linear pass costs O(N) time and builds a filtered list without mutating the original input.',
    buildHiddenVerificationCode: (userCode) => [
      { stdinOrCall: `${userCode}\nprint(filter_greater([1, 2, 3, 4], 2))`, expectedStdout: '[3, 4]' },
      { stdinOrCall: `${userCode}\nprint(filter_greater([-5, 0, 5], -1))`, expectedStdout: '[0, 5]' },
      { stdinOrCall: `${userCode}\nprint(filter_greater([], 10))`, expectedStdout: '[]' }
    ]
  },
  {
    id: 'stack_valid_parens',
    title: '2. Balanced Parentheses (Stack)',
    topic: 'Stacks',
    difficulty: 'Beginner',
    points: 25,
    prompt: 'Write `def is_balanced(s):` using a stack to return `True` if parentheses `()` in string `s` are balanced, else `False`.',
    exampleInput: 's="(()())"',
    exampleOutput: 'True',
    starterCode: `def is_balanced(s):
    stack = []
    for ch in s:
        if ch == '(':
            stack.append(ch)
        elif ch == ')':
            if not stack:
                return False
            stack.pop()
    return len(stack) == 0

print(is_balanced("(()())"))`,
    hint: 'Push "(" onto `stack`; on ")", return False if `stack` is empty, otherwise pop. Finally check `len(stack) == 0`.',
    explanation: 'LIFO stack matching guarantees every closing bracket matches the most recent unclosed opening bracket in O(N) time.',
    buildHiddenVerificationCode: (userCode) => [
      { stdinOrCall: `${userCode}\nprint(is_balanced("(())"))`, expectedStdout: 'True' },
      { stdinOrCall: `${userCode}\nprint(is_balanced("(()"))`, expectedStdout: 'False' },
      { stdinOrCall: `${userCode}\nprint(is_balanced(")("))`, expectedStdout: 'False' }
    ]
  },
  {
    id: 'binary_search_idx',
    title: '3. Binary Search Index',
    topic: 'Searching',
    difficulty: 'Intermediate',
    points: 40,
    prompt: 'Write `def binary_search(arr, target):` returning the 0-based index of `target` in sorted `arr`, or `-1` if absent.',
    exampleInput: 'arr=[2, 5, 8, 12, 16, 23, 38], target=16',
    exampleOutput: '4',
    starterCode: `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = (low + high) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

print(binary_search([2, 5, 8, 12, 16, 23, 38], 16))`,
    hint: 'Halve the window using `mid = (low + high) // 2` while `low <= high`.',
    explanation: 'Discarding half the search space each iteration achieves O(log N) worst-case time and O(1) space.',
    buildHiddenVerificationCode: (userCode) => [
      { stdinOrCall: `${userCode}\nprint(binary_search([1, 3, 5, 7, 9], 7))`, expectedStdout: '3' },
      { stdinOrCall: `${userCode}\nprint(binary_search([1, 3, 5, 7, 9], 4))`, expectedStdout: '-1' },
      { stdinOrCall: `${userCode}\nprint(binary_search([], 5))`, expectedStdout: '-1' }
    ]
  },
  {
    id: 'linked_list_length',
    title: '4. Linked List Node Counter',
    topic: 'Linked Lists',
    difficulty: 'Intermediate',
    points: 45,
    prompt: 'Implement `Node(val, next=None)` and `def count_nodes(head):` to return the total number of nodes in the linked list.',
    exampleInput: 'head = Node(10, Node(20, Node(30)))',
    exampleOutput: '3',
    starterCode: `class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

def count_nodes(head):
    count = 0
    curr = head
    while curr is not None:
        count += 1
        curr = curr.next
    return count

head = Node(10, Node(20, Node(30)))
print(count_nodes(head))`,
    hint: 'Start `curr = head`, increment `count`, and advance `curr = curr.next` until `None`.',
    explanation: 'Traversing pointer references touches every node once in O(N) time and O(1) auxiliary space.',
    buildHiddenVerificationCode: (userCode) => [
      { stdinOrCall: `${userCode}\nh = Node(1, Node(2))\nprint(count_nodes(h))`, expectedStdout: '2' },
      { stdinOrCall: `${userCode}\nprint(count_nodes(None))`, expectedStdout: '0' }
    ]
  },
  {
    id: 'merge_two_sorted',
    title: '5. Merge Two Sorted Lists',
    topic: 'Sorting',
    difficulty: 'Intermediate',
    points: 50,
    prompt: 'Write `def merge_sorted(a, b):` merging two sorted lists `a` and `b` into one sorted list in linear time.',
    exampleInput: 'a=[1, 4, 7], b=[2, 5, 6]',
    exampleOutput: '[1, 2, 4, 5, 6, 7]',
    starterCode: `def merge_sorted(a, b):
    res = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            res.append(a[i])
            i += 1
        else:
            res.append(b[j])
            j += 1
    res.extend(a[i:])
    res.extend(b[j:])
    return res

print(merge_sorted([1, 4, 7], [2, 5, 6]))`,
    hint: 'Use two pointers `i` and `j`, append the smaller element, then extend the remaining tail.',
    explanation: 'Two-pointer merge runs in O(N + M) time and forms the core merge step of Merge Sort.',
    buildHiddenVerificationCode: (userCode) => [
      { stdinOrCall: `${userCode}\nprint(merge_sorted([1, 3], [2, 4, 5]))`, expectedStdout: '[1, 2, 3, 4, 5]' },
      { stdinOrCall: `${userCode}\nprint(merge_sorted([], [-3, 0, 2]))`, expectedStdout: '[-3, 0, 2]' }
    ]
  },
  {
    id: 'bfs_shortest_hops',
    title: '6. Graph BFS Shortest Hops',
    topic: 'Graphs',
    difficulty: 'Advanced',
    points: 75,
    prompt: 'Write `def shortest_hops(graph, start, goal):` returning the minimum edge count from `start` to `goal` using BFS, or `-1` if unreachable.',
    exampleInput: 'graph={"A":["B","C"],"B":["D"],"C":[],"D":[]}, start="A", goal="D"',
    exampleOutput: '2',
    starterCode: `def shortest_hops(graph, start, goal):
    if start == goal:
        return 0
    visited = {start}
    queue = [(start, 0)]
    while queue:
        node, dist = queue.pop(0)
        for neighbor in graph.get(node, []):
            if neighbor == goal:
                return dist + 1
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append((neighbor, dist + 1))
    return -1

g = {"A": ["B", "C"], "B": ["D"], "C": [], "D": []}
print(shortest_hops(g, "A", "D"))`,
    hint: 'Store `(node, dist)` tuples in your FIFO queue and mark nodes visited upon enqueue.',
    explanation: 'Because BFS expands vertices in strictly increasing distance order, the first encounter of `goal` guarantees minimum hop count in O(V + E).',
    buildHiddenVerificationCode: (userCode) => [
      {
        stdinOrCall: `${userCode}\ng2 = {"S":["A"],"A":["B"],"B":["T"],"T":[]}\nprint(shortest_hops(g2, "S", "T"))`,
        expectedStdout: '3'
      },
      {
        stdinOrCall: `${userCode}\ng3 = {"A":["B"],"B":[],"C":["D"],"D":[]}\nprint(shortest_hops(g3, "A", "D"))`,
        expectedStdout: '-1'
      }
    ]
  }
];

interface PracticeHistoryEntry {
  id: string;
  challengeId: string;
  title: string;
  topic: string;
  passed: boolean;
  timestamp: string;
}

interface PracticeProgress {
  completedChallenges: string[];
  attempts: number;
  correctSubmissions: number;
  correctPredictions: number;
  score: number;
  streakDays: number;
  lastActiveDate: string;
  topicAttempts: Record<string, number>;
  topicPasses: Record<string, number>;
  history: PracticeHistoryEntry[];
}

function getScopedProgressKey(): string {
  return `vihanga_learning_progress_v3_${getCurrentAuthScope()}`;
}

interface PracticeModePanelProps {
  currentStep?: ExecutionStep;
  nextStep?: ExecutionStep;
  currentCode?: string;
  stdout: string;
  error?: ProgramError;
  savedSnippetsCount?: number;
  recentExecutionsCount?: number;
  onLoadCode: (code: string) => void;
  onRunCode: () => void;
  theme?: string;
}

export const PracticeModePanel: React.FC<PracticeModePanelProps> = ({
  currentStep,
  nextStep,
  currentCode = '',
  stdout,
  error,
  savedSnippetsCount = 0,
  recentExecutionsCount = 0,
  onLoadCode,
  onRunCode,
  theme = 'dark'
}) => {
  const isDark = theme === 'dark';
  const [subTab, setSubTab] = useState<'challenges' | 'predict_out' | 'predict_step' | 'visual_quiz' | 'progress'>('challenges');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>('All');
  const [showHint, setShowHint] = useState(false);
  const [isVerifyingHidden, setIsVerifyingHidden] = useState(false);

  const [predictedOutput, setPredictedOutput] = useState('');
  const [outputFeedback, setOutputFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [selectedNextChoice, setSelectedNextChoice] = useState<number | null>(null);
  const [stepFeedback, setStepFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [selectedQuizChoice, setSelectedQuizChoice] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const [activeChallengeId, setActiveChallengeId] = useState<string>(CHALLENGES[0].id);
  const [challengeFeedback, setChallengeFeedback] = useState<{ ok: boolean; msg: string; detail?: string } | null>(null);

  const loadProgress = (): PracticeProgress => {
    const today = new Date().toISOString().slice(0, 10);
    try {
      const raw = localStorage.getItem(getScopedProgressKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          completedChallenges: parsed.completedChallenges || [],
          attempts: parsed.attempts || 0,
          correctSubmissions: parsed.correctSubmissions || 0,
          correctPredictions: parsed.correctPredictions || 0,
          score: parsed.score || 0,
          streakDays: parsed.streakDays || 1,
          lastActiveDate: parsed.lastActiveDate || today,
          topicAttempts: parsed.topicAttempts || {},
          topicPasses: parsed.topicPasses || {},
          history: Array.isArray(parsed.history) ? parsed.history : []
        };
      }
    } catch {}
    return {
      completedChallenges: [],
      attempts: 0,
      correctSubmissions: 0,
      correctPredictions: 0,
      score: 0,
      streakDays: 1,
      lastActiveDate: today,
      topicAttempts: {},
      topicPasses: {},
      history: []
    };
  };

  const [progress, setProgress] = useState<PracticeProgress>(loadProgress);

  useEffect(() => {
    const syncAuth = () => setProgress(loadProgress());
    window.addEventListener('vihanga-auth-changed', syncAuth);
    return () => window.removeEventListener('vihanga-auth-changed', syncAuth);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(getScopedProgressKey(), JSON.stringify(progress));
    } catch {}
  }, [progress]);

  const filteredChallenges = useMemo(
    () => (difficultyFilter === 'All' ? CHALLENGES : CHALLENGES.filter((c) => c.difficulty === difficultyFilter)),
    [difficultyFilter]
  );

  const activeChallenge = CHALLENGES.find((c) => c.id === activeChallengeId) || CHALLENGES[0];

  const handleCheckOutputPrediction = () => {
    const actual = stdout.trim();
    const expected = predictedOutput.trim();
    setProgress((p) => ({ ...p, attempts: p.attempts + 1 }));

    if (!actual && !error) {
      setOutputFeedback({
        ok: false,
        msg: 'Click RUN first so Vihanga executes your code before comparing predictions.'
      });
      return;
    }

    if (actual === expected) {
      setProgress((p) => ({
        ...p,
        correctPredictions: p.correctPredictions + 1,
        score: p.score + 5
      }));
      setOutputFeedback({
        ok: true,
        msg: `Exact Match (+5 pts)! Your predicted output "${expected}" matches actual stdout.`
      });
    } else {
      setOutputFeedback({
        ok: false,
        msg: `Mismatch: Predicted "${expected || '(empty)'}", actual stdout was "${actual || '(empty)'}". Check Line ${currentStep?.line || 1}.`
      });
    }
  };

  const nextStepOptions = useMemo(() => {
    if (!nextStep) return [];
    const correctDesc = `Line ${nextStep.line}: ${nextStep.studentFriendlyAction || nextStep.description}`;
    const distractor1 = `Line ${Math.max(1, (nextStep.line || 1) + 2)}: Terminate execution immediately and clear variables`;
    const distractor2 = `Line ${currentStep?.line || 1}: Repeat previous operation without advancing program counter`;
    return [correctDesc, distractor1, distractor2];
  }, [nextStep, currentStep]);

  const handleCheckNextStep = () => {
    if (selectedNextChoice === null || !nextStep) return;
    setProgress((p) => ({ ...p, attempts: p.attempts + 1 }));
    if (selectedNextChoice === 0) {
      setProgress((p) => ({ ...p, correctPredictions: p.correctPredictions + 1, score: p.score + 5 }));
      setStepFeedback({
        ok: true,
        msg: `Correct (+5 pts)! Next step executes Line ${nextStep.line}: ${nextStep.studentFriendlyAction || nextStep.description}.`
      });
    } else {
      setStepFeedback({
        ok: false,
        msg: `Not quite. Execution actually proceeds to Line ${nextStep.line}: ${nextStep.studentFriendlyAction || nextStep.description}.`
      });
    }
  };

  const visualQuiz = useMemo(() => {
    const struct = currentStep?.structureType || 'general';
    const data = currentStep?.activeData;

    if (Array.isArray(data) && data.length > 0 && !Array.isArray(data[0])) {
      return {
        question: `In the 3D ${struct.toUpperCase()} scene at Step ${(currentStep?.stepIndex ?? 0) + 1}, what is element [0] and the array length?`,
        options: [
          `Index [0] = ${JSON.stringify(data[0])}, Length = ${data.length}`,
          `Index [0] = ${JSON.stringify(data[data.length - 1])}, Length = ${data.length + 2}`,
          `Index [0] = None, Length = 0`
        ],
        correctIdx: 0,
        explanation: `Active array holds ${JSON.stringify(data)} (length ${data.length}, index [0] = ${JSON.stringify(data[0])}).`
      };
    }

    if (data && Array.isArray(data.nodes) && data.nodes.length > 0) {
      const firstVal = data.nodes[0].value ?? data.nodes[0].label ?? data.nodes[0].id;
      return {
        question: `In the 3D ${struct.toUpperCase()} scene at Step ${(currentStep?.stepIndex ?? 0) + 1}, how many nodes are rendered and what is the primary node?`,
        options: [
          `${data.nodes.length} nodes rendered (Primary = ${firstVal})`,
          `${data.nodes.length + 3} nodes rendered (Primary = None)`,
          `1 isolated node rendered`
        ],
        correctIdx: 0,
        explanation: `The 3D scene currently renders ${data.nodes.length} nodes starting with ${firstVal}.`
      };
    }

    const varKeys = Object.keys(currentStep?.variables || {});
    return {
      question: `At Step ${(currentStep?.stepIndex ?? 0) + 1} (Line ${currentStep?.line || 1}), what event type and variable count are active?`,
      options: [
        `Event: ${currentStep?.event?.type || 'VARIABLE_UPDATE'} (${varKeys.length} variables)`,
        `Event: SYNTAX_ERROR (0 variables)`,
        `Event: UNINITIALIZED`
      ],
      correctIdx: 0,
      explanation: `Line ${currentStep?.line || 1} emitted ${currentStep?.event?.type || 'VARIABLE_UPDATE'} with ${varKeys.length} variables.`
    };
  }, [currentStep]);

  const handleCheckVisualQuiz = () => {
    if (selectedQuizChoice === null) return;
    setProgress((p) => ({ ...p, attempts: p.attempts + 1 }));
    if (selectedQuizChoice === visualQuiz.correctIdx) {
      setProgress((p) => ({ ...p, correctPredictions: p.correctPredictions + 1, score: p.score + 5 }));
      setQuizFeedback({ ok: true, msg: `Correct (+5 pts)! ${visualQuiz.explanation}` });
    } else {
      setQuizFeedback({ ok: false, msg: `Incorrect. ${visualQuiz.explanation}` });
    }
  };

  /**
   * Executes user's editor code against unseen hidden test cases in isolated Python sandbox.
   */
  const handleVerifyChallenge = async () => {
    const codeToTest = currentCode.trim() ? currentCode : activeChallenge.starterCode;
    setIsVerifyingHidden(true);
    setChallengeFeedback(null);

    const hiddenCases = activeChallenge.buildHiddenVerificationCode(codeToTest);
    let passedCount = 0;
    let firstFailureDetail = '';

    try {
      for (let i = 0; i < hiddenCases.length; i++) {
        const tc = hiddenCases[i];
        const session = await executeCodeAsync(tc.stdinOrCall, 'python', '', undefined, { isolated: true });
        if (session.error) {
          firstFailureDetail = `Hidden test #${i + 1} raised ${session.error.type} (Line ${session.error.line}): ${session.error.what}`;
          break;
        }
        const lines = (session.stdout || '').trim().split(/\r?\n/);
        const lastLine = (lines[lines.length - 1] || '').trim();
        if (lastLine === tc.expectedStdout.trim()) {
          passedCount++;
        } else {
          firstFailureDetail = `Hidden test #${i + 1} failed: expected last output line "${tc.expectedStdout}", got "${lastLine || '(empty)'}".`;
          break;
        }
      }
    } catch (e: any) {
      firstFailureDetail = e?.message || 'Error executing verification suite.';
    }

    setIsVerifyingHidden(false);
    const allPassed = passedCount === hiddenCases.length && !firstFailureDetail;
    const today = new Date().toISOString().slice(0, 10);

    setProgress((prev) => {
      const alreadySolved = prev.completedChallenges.includes(activeChallenge.id);
      const nextCompleted = allPassed && !alreadySolved ? [...prev.completedChallenges, activeChallenge.id] : prev.completedChallenges;
      const nextTopicAttempts = {
        ...prev.topicAttempts,
        [activeChallenge.topic]: (prev.topicAttempts[activeChallenge.topic] || 0) + 1
      };
      const nextTopicPasses = {
        ...prev.topicPasses,
        [activeChallenge.topic]: (prev.topicPasses[activeChallenge.topic] || 0) + (allPassed ? 1 : 0)
      };

      let nextStreak = prev.streakDays || 1;
      if (prev.lastActiveDate !== today) {
        nextStreak += 1;
      }

      const newEntry: PracticeHistoryEntry = {
        id: `hist_${Date.now()}`,
        challengeId: activeChallenge.id,
        title: activeChallenge.title,
        topic: activeChallenge.topic,
        passed: allPassed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      return {
        ...prev,
        completedChallenges: nextCompleted,
        attempts: prev.attempts + 1,
        correctSubmissions: prev.correctSubmissions + (allPassed ? 1 : 0),
        score: prev.score + (allPassed && !alreadySolved ? activeChallenge.points : 0),
        streakDays: nextStreak,
        lastActiveDate: today,
        topicAttempts: nextTopicAttempts,
        topicPasses: nextTopicPasses,
        history: [newEntry, ...prev.history].slice(0, 12)
      };
    });

    if (allPassed) {
      setChallengeFeedback({
        ok: true,
        msg: `All ${hiddenCases.length}/${hiddenCases.length} hidden test cases passed! (+${activeChallenge.points} pts)`,
        detail: `Explanation: ${activeChallenge.explanation}`
      });
    } else {
      setChallengeFeedback({
        ok: false,
        msg: `Passed ${passedCount}/${hiddenCases.length} hidden test cases. ${firstFailureDetail}`,
        detail: `Hint: ${activeChallenge.hint}`
      });
    }
  };

  // Derived Dashboard Stats
  const accuracyPct = progress.attempts > 0
    ? Math.round(((progress.correctSubmissions + progress.correctPredictions) / progress.attempts) * 100)
    : 100;

  const weakTopics = Object.entries(progress.topicAttempts)
    .filter(([topic, att]) => {
      const passes = progress.topicPasses[topic] || 0;
      return att > 0 && passes / att < 0.7;
    })
    .map(([topic]) => topic);

  const achievements = [
    { id: 'first', label: 'First Solve', unlocked: progress.completedChallenges.length >= 1 },
    { id: 'pred', label: 'Prediction Pro', unlocked: progress.correctPredictions >= 2 },
    { id: 'inter', label: 'Intermediate Solver', unlocked: progress.completedChallenges.some(id => CHALLENGES.find(c => c.id === id)?.difficulty === 'Intermediate') },
    { id: 'adv', label: 'Graph Master', unlocked: progress.completedChallenges.some(id => CHALLENGES.find(c => c.id === id)?.difficulty === 'Advanced') },
    { id: 'all', label: '100% Complete', unlocked: progress.completedChallenges.length === CHALLENGES.length }
  ];

  return (
    <div
      className={`flex flex-col h-full rounded-xl p-3.5 overflow-hidden border font-sans ${
        isDark ? 'bg-slate-950/90 border-slate-800 text-slate-200' : 'bg-white border-slate-300 text-slate-900 shadow-sm'
      }`}
    >
      {/* Sub-navigation bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b ${
          isDark ? 'border-slate-800' : 'border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'challenges', label: 'Challenges' },
            { id: 'predict_out', label: 'Predict Output' },
            { id: 'predict_step', label: 'Predict Step' },
            { id: 'visual_quiz', label: 'Visual Quiz' },
            { id: 'progress', label: 'Learning Dashboard' }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id as any)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                subTab === t.id
                  ? 'bg-sky-600 text-white'
                  : isDark
                  ? 'bg-slate-900 text-slate-400 hover:text-slate-200'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 font-mono text-[10px]">
          <span className="text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30 font-bold">
            {progress.score} pts
          </span>
          <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30 font-bold">
            {progress.completedChallenges.length}/{CHALLENGES.length} Solved
          </span>
        </div>
      </div>

      {/* Body Content */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs">
        {subTab === 'challenges' && (
          <div className="space-y-3">
            {/* Difficulty Filter */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((diff) => (
                  <button
                    key={diff}
                    onClick={() => setDifficultyFilter(diff)}
                    className={`px-2.5 py-1 rounded border text-[10px] font-mono font-bold ${
                      difficultyFilter === diff
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-400'
                        : 'bg-slate-100 border-slate-300 text-slate-700'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
              <span className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
                <Lock className="w-3 h-3 text-cyan-400" /> Hidden tests verified on submit
              </span>
            </div>

            {/* Challenge Selector Pills */}
            <div className="flex flex-wrap gap-1.5">
              {filteredChallenges.map((c) => {
                const isDone = progress.completedChallenges.includes(c.id);
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setActiveChallengeId(c.id);
                      setChallengeFeedback(null);
                      setShowHint(false);
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold ${
                      activeChallengeId === c.id
                        ? 'bg-sky-600 border-sky-500 text-white'
                        : isDark
                        ? 'bg-slate-900 border-slate-800 text-slate-300'
                        : 'bg-slate-100 border-slate-300 text-slate-700'
                    }`}
                  >
                    {isDone && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                    <span>{c.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Challenge Card */}
            <div
              className={`p-3 rounded-lg border space-y-2.5 ${
                isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-cyan-400 font-mono">{activeChallenge.title}</span>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                      activeChallenge.difficulty === 'Beginner'
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : activeChallenge.difficulty === 'Intermediate'
                        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                        : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                    }`}
                  >
                    {activeChallenge.difficulty} (+{activeChallenge.points} pts)
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/15 text-sky-400 border border-sky-500/30">
                    {activeChallenge.topic}
                  </span>
                </div>
              </div>

              <p className="leading-relaxed">{activeChallenge.prompt}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="p-2 rounded border border-slate-800/70 bg-slate-950/50">
                  <span className="text-slate-400 block text-[10px]">Public Example Input:</span>
                  <span className="text-cyan-300">{activeChallenge.exampleInput}</span>
                </div>
                <div className="p-2 rounded border border-slate-800/70 bg-slate-950/50">
                  <span className="text-slate-400 block text-[10px]">Expected Public Output:</span>
                  <span className="text-emerald-400 font-bold">{activeChallenge.exampleOutput}</span>
                </div>
              </div>

              {showHint && (
                <div className="p-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-300 text-[11px] flex items-start gap-2">
                  <Lightbulb className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{activeChallenge.hint}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={() => {
                    onLoadCode(activeChallenge.starterCode);
                    setChallengeFeedback(null);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>Load Starter Code</span>
                </button>
                <button
                  onClick={() => setShowHint((h) => !h)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/40 text-amber-400 font-mono text-xs"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                </button>
                <button
                  onClick={handleVerifyChallenge}
                  disabled={isVerifyingHidden}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-bold text-xs disabled:opacity-50"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>{isVerifyingHidden ? 'Running Hidden Tests...' : 'Submit & Run Hidden Tests'}</span>
                </button>
              </div>
            </div>

            {challengeFeedback && (
              <div
                className={`p-3 rounded-lg border space-y-1.5 ${
                  challengeFeedback.ok
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                }`}
              >
                <div className="flex items-start gap-2 font-semibold">
                  {challengeFeedback.ok ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{challengeFeedback.msg}</span>
                </div>
                {challengeFeedback.detail && (
                  <div className="text-[11px] opacity-90 pl-6">{challengeFeedback.detail}</div>
                )}
              </div>
            )}
          </div>
        )}

        {subTab === 'predict_out' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-mono font-bold">
              <Target className="w-4 h-4" />
              <span>Predict the Final Program Output Before Running</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Read your code in the editor, type the exact output you expect `print()` to produce, then click Run &amp; Verify.
            </p>
            <textarea
              rows={3}
              value={predictedOutput}
              onChange={(e) => setPredictedOutput(e.target.value)}
              placeholder="e.g. [10, 50, 30, 40]"
              className={`w-full rounded-lg border p-2.5 font-mono text-xs focus:outline-none focus:border-sky-500 ${
                isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-900'
              }`}
            />
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onRunCode();
                  setTimeout(handleCheckOutputPrediction, 350);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Check Prediction</span>
              </button>
            </div>
            {outputFeedback && (
              <div
                className={`p-3 rounded-lg border flex items-start gap-2 ${
                  outputFeedback.ok
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                }`}
              >
                {outputFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{outputFeedback.msg}</span>
              </div>
            )}
          </div>
        )}

        {subTab === 'predict_step' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-mono font-bold">
              <HelpCircle className="w-4 h-4" />
              <span>What Will Happen on the Next Execution Step?</span>
            </div>
            {!nextStep ? (
              <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/50 text-slate-400">
                Execution is currently at the final step. Step backward or Reset the timeline to test your next-step prediction!
              </div>
            ) : (
              <>
                <div
                  className={`p-2.5 rounded-lg border font-mono text-[11px] ${
                    isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  Current Step {(currentStep?.stepIndex ?? 0) + 1} (Line {currentStep?.line || 1}):{' '}
                  {currentStep?.studentFriendlyAction || currentStep?.description}
                </div>
                <div className="space-y-2">
                  {nextStepOptions.map((opt, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setSelectedNextChoice(idx);
                        setStepFeedback(null);
                      }}
                      className={`w-full text-left p-2.5 rounded-lg border font-mono text-[11px] transition-all ${
                        selectedNextChoice === idx
                          ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                          : isDark
                          ? 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-900'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <button
                  onClick={handleCheckNextStep}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs"
                >
                  Submit Next-Step Prediction
                </button>
                {stepFeedback && (
                  <div
                    className={`p-3 rounded-lg border flex items-start gap-2 ${
                      stepFeedback.ok
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                        : 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                    }`}
                  >
                    {stepFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                    <span>{stepFeedback.msg}</span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {subTab === 'visual_quiz' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-cyan-400 font-mono font-bold">
              <HelpCircle className="w-4 h-4" />
              <span>Visual Scene Quiz (Synchronized with Current 3D State)</span>
            </div>
            <div
              className={`p-2.5 rounded-lg border font-mono text-[11px] ${
                isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              {visualQuiz.question}
            </div>
            <div className="space-y-2">
              {visualQuiz.options.map((opt, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedQuizChoice(idx);
                    setQuizFeedback(null);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border font-mono text-[11px] transition-all ${
                    selectedQuizChoice === idx
                      ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                      : isDark
                      ? 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-900'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
            <button
              onClick={handleCheckVisualQuiz}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold text-xs"
            >
              Submit Visual Quiz Answer
            </button>
            {quizFeedback && (
              <div
                className={`p-3 rounded-lg border flex items-start gap-2 ${
                  quizFeedback.ok
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                }`}
              >
                {quizFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                <span>{quizFeedback.msg}</span>
              </div>
            )}
          </div>
        )}

        {/* Phase 9: Comprehensive Student Learning Dashboard */}
        {subTab === 'progress' && (
          <div className="space-y-3 font-mono">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-cyan-400 font-bold">
                <BarChart2 className="w-4 h-4" />
                <span>Student Learning Dashboard</span>
              </div>
              <span className="text-[10px] text-slate-400">
                Profile Scope: {getCurrentAuthScope().replace('user_', '')}
              </span>
            </div>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <div className="text-[10px] text-slate-400">Solved</div>
                <div className="text-base font-bold text-emerald-400">
                  {progress.completedChallenges.length}/{CHALLENGES.length}
                </div>
              </div>
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <div className="text-[10px] text-slate-400">Score</div>
                <div className="text-base font-bold text-amber-400">{progress.score} pts</div>
              </div>
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <div className="text-[10px] text-slate-400">Accuracy</div>
                <div className="text-base font-bold text-cyan-400">{accuracyPct}%</div>
              </div>
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-orange-400" /> Streak
                </div>
                <div className="text-base font-bold text-orange-400">{progress.streakDays}d</div>
              </div>
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Bookmark className="w-3 h-3 text-sky-400" /> Saved Code
                </div>
                <div className="text-base font-bold text-sky-400">{savedSnippetsCount}</div>
              </div>
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                  <History className="w-3 h-3 text-purple-400" /> Runs
                </div>
                <div className="text-base font-bold text-purple-400">{recentExecutionsCount}</div>
              </div>
            </div>

            {/* Weak Topics & Achievements Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className={`p-3 rounded-lg border space-y-2 ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Topics Needing Practice &amp; Recommendations
                </span>
                {weakTopics.length === 0 ? (
                  <p className="text-[11px] text-emerald-400">
                    No weak topics flagged yet — keep solving Beginner, Intermediate, and Advanced challenges!
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {weakTopics.map((wt) => (
                      <span
                        key={wt}
                        className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px]"
                      >
                        Review: {wt}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className={`p-3 rounded-lg border space-y-2 ${isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-400" /> Achievements
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {achievements.map((a) => (
                    <span
                      key={a.id}
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                        a.unlocked
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-slate-950/50 border-slate-800 text-slate-500 opacity-60'
                      }`}
                    >
                      {a.unlocked ? '★ ' : ''}{a.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Practice History */}
            <div className={`p-3 rounded-lg border space-y-1.5 ${isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Recent Practice Submissions</span>
              {progress.history.length === 0 ? (
                <p className="text-[11px] text-slate-500 italic">Submit any coding challenge to track your submission history.</p>
              ) : (
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {progress.history.map((h) => (
                    <div key={h.id} className="flex items-center justify-between text-[11px]">
                      <span className="truncate">{h.title} ({h.topic})</span>
                      <span className={h.passed ? 'text-emerald-400 font-bold' : 'text-rose-400'}>
                        {h.passed ? 'PASSED' : 'FAILED'} • {h.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
