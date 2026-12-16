import { ExecutionStep, ExecutionEvent, ComplexityMetrics } from '../types/events';

export interface TreeNodeData {
  id: string;
  value: any;
  x: number;
  y: number;
  z: number;
  leftId: string | null;
  rightId: string | null;
  parentId: string | null;
  height?: number;
  balanceFactor?: number;
  isVisited?: boolean;
  isActive?: boolean;
  isPath?: boolean;
}

export interface TreeSnapshot {
  nodes: TreeNodeData[];
  rootId: string | null;
  isAVL?: boolean;
  activeNodeId?: string | null;
  pathNodeIds?: string[];
}

export function isTreeCode(code: string): boolean {
  const lower = code.toLowerCase();
  return (
    lower.includes('class treenode') ||
    lower.includes('class bst') ||
    lower.includes('binary_tree') ||
    lower.includes('binarysearchtree') ||
    (lower.includes('.left') && lower.includes('.right') && (lower.includes('root') || lower.includes('tree'))) ||
    /\bdef\s+(?:insert_bst|search_bst|inorder|preorder|postorder)\b/i.test(code)
  );
}

export function generateTreeExecution(code: string): {
  steps: ExecutionStep[];
  snapshot: TreeSnapshot;
  metrics: ComplexityMetrics;
} {
  const steps: ExecutionStep[] = [];
  const lines = code.split('\n');
  const lowerCode = code.toLowerCase();

  // Extract inserted values from code: e.g. bst.insert(50), bst.insert(30), or values = [50, 30, 70, ...]
  const insertedValues: number[] = [];
  const insertMatches = code.match(/\.insert\s*\(\s*(\d+)\s*\)/g) || code.match(/TreeNode\s*\(\s*(\d+)\s*\)/g);
  if (insertMatches) {
    insertMatches.forEach(m => {
      const match = m.match(/\(\s*(\d+)\s*\)/);
      if (match) insertedValues.push(Number(match[1]));
    });
  }

  if (insertedValues.length === 0) {
    const listMatch = code.match(/\[\s*([0-9,\s]+)\s*\]/);
    if (listMatch) {
      listMatch[1].split(',').forEach(s => {
        const num = Number(s.trim());
        if (!isNaN(num)) insertedValues.push(num);
      });
    }
  }

  if (insertedValues.length === 0) {
    insertedValues.push(50, 30, 70, 20, 40, 60, 80);
  }

  // De-duplicate initial root to ensure clear BST
  const uniqueVals = Array.from(new Set(insertedValues)).slice(0, 9);

  // In-memory BST structure
  interface InternalNode {
    id: string;
    value: number;
    left: InternalNode | null;
    right: InternalNode | null;
    parent: InternalNode | null;
    depth: number;
    col: number; // Column position for clean layout
  }

  let rootNode: InternalNode | null = null;
  const allNodes: InternalNode[] = [];
  let nodeCounter = 1;

  // Layout calculator
  const compute3DCoordinates = (node: InternalNode | null, minX: number, maxX: number, y: number, z: number, result: TreeNodeData[]) => {
    if (!node) return;
    const x = (minX + maxX) / 2;
    result.push({
      id: node.id,
      value: node.value,
      x,
      y,
      z,
      leftId: node.left ? node.left.id : null,
      rightId: node.right ? node.right.id : null,
      parentId: node.parent ? node.parent.id : null
    });

    const spread = (maxX - minX) / 2;
    if (node.left) {
      compute3DCoordinates(node.left, minX, x, y - 3.2, z + 0.4, result);
    }
    if (node.right) {
      compute3DCoordinates(node.right, x, maxX, y - 3.2, z - 0.4, result);
    }
  };

  const getSnapshot = (activeId?: string | null, pathIds?: string[]): TreeSnapshot => {
    const nodes: TreeNodeData[] = [];
    if (rootNode) {
      compute3DCoordinates(rootNode, -14, 14, 6, 0, nodes);
    }
    return {
      nodes,
      rootId: rootNode ? rootNode.id : null,
      activeNodeId: activeId || null,
      pathNodeIds: pathIds || []
    };
  };

  let comparisons = 0;

  // Step-by-step BST Insertions
  uniqueVals.forEach((val, valIdx) => {
    if (!rootNode) {
      rootNode = {
        id: `tree_node_${nodeCounter++}`,
        value: val,
        left: null,
        right: null,
        parent: null,
        depth: 0,
        col: 0
      };
      allNodes.push(rootNode);

      steps.push({
        stepIndex: steps.length,
        line: 2,
        description: `Create root node with value ${val}`,
        studentFriendlyAction: `Insert ${val} as Root of Binary Search Tree`,
        event: {
          type: 'NODE_CREATE',
          line: 2,
          description: `root = TreeNode(${val})`,
          value: val,
          studentFriendlyText: `Created Root node (${val})`
        },
        variables: { root: val },
        heap: {},
        activeData: getSnapshot(rootNode.id, [rootNode.id]),
        structureType: 'tree',
        activeNode: rootNode.id,
        whatDoIHave: `Empty Tree`,
        lookingAt: `Root position`,
        whatAmIDoing: `Allocating root node with value ${val}`,
        whatChanged: `Root node established: ${val}`
      });
      return;
    }

    // Traverse down BST to find insert position
    let curr: InternalNode | null = rootNode;
    const pathIds: string[] = [];

    while (curr) {
      comparisons++;
      pathIds.push(curr.id);

      if (val < curr.value) {
        steps.push({
          stepIndex: steps.length,
          line: 5,
          description: `Compare: ${val} < ${curr.value} → Branch LEFT`,
          studentFriendlyAction: `Compare: ${val} < ${curr.value} → Move to left child of node ${curr.value}`,
          event: {
            type: 'COMPARE',
            line: 5,
            description: `if ${val} < ${curr.value}: branch left`,
            value: [val, curr.value],
            studentFriendlyText: `${val} is smaller than ${curr.value}, proceed left`
          },
          variables: { current: curr.value, inserting: val },
          heap: {},
          activeData: getSnapshot(curr.id, [...pathIds]),
          structureType: 'tree',
          activeNode: curr.id,
          whatDoIHave: `Tree with root ${rootNode.value}`,
          lookingAt: `Node ${curr.value}`,
          whatAmIDoing: `Checking left subtree: ${val} < ${curr.value}`,
          whatChanged: `Traversed left branch from ${curr.value}`
        });

        if (!curr.left) {
          const newNode: InternalNode = {
            id: `tree_node_${nodeCounter++}`,
            value: val,
            left: null,
            right: null,
            parent: curr,
            depth: curr.depth + 1,
            col: curr.col * 2 - 1
          };
          curr.left = newNode;
          allNodes.push(newNode);
          pathIds.push(newNode.id);

          steps.push({
            stepIndex: steps.length,
            line: 6,
            description: `Insert node ${val} as LEFT child of ${curr.value}`,
            studentFriendlyAction: `Current action: Insert node ${val}. Result: Connected as LEFT child of node ${curr.value}`,
            event: {
              type: 'LINK_CREATE',
              line: 6,
              description: `node(${curr.value}).left = TreeNode(${val})`,
              value: val,
              studentFriendlyText: `Connected left branch: ${curr.value} ↙ ${val}`
            },
            variables: { parent: curr.value, newChild: val },
            heap: {},
            activeData: getSnapshot(newNode.id, [...pathIds]),
            structureType: 'tree',
            activeNode: newNode.id,
            whatDoIHave: `Slot found: left child of ${curr.value}`,
            lookingAt: `New node ${val}`,
            whatAmIDoing: `Attaching node ${val} to ${curr.value}'s left pointer`,
            whatChanged: `Node ${val} inserted as left child of ${curr.value}`
          });
          break;
        } else {
          curr = curr.left;
        }
      } else {
        steps.push({
          stepIndex: steps.length,
          line: 8,
          description: `Compare: ${val} > ${curr.value} → Branch RIGHT`,
          studentFriendlyAction: `Compare: ${val} > ${curr.value} → Move to right child of node ${curr.value}`,
          event: {
            type: 'COMPARE',
            line: 8,
            description: `if ${val} > ${curr.value}: branch right`,
            value: [val, curr.value],
            studentFriendlyText: `${val} is greater than ${curr.value}, proceed right`
          },
          variables: { current: curr.value, inserting: val },
          heap: {},
          activeData: getSnapshot(curr.id, [...pathIds]),
          structureType: 'tree',
          activeNode: curr.id,
          whatDoIHave: `Tree with root ${rootNode.value}`,
          lookingAt: `Node ${curr.value}`,
          whatAmIDoing: `Checking right subtree: ${val} > ${curr.value}`,
          whatChanged: `Traversed right branch from ${curr.value}`
        });

        if (!curr.right) {
          const newNode: InternalNode = {
            id: `tree_node_${nodeCounter++}`,
            value: val,
            left: null,
            right: null,
            parent: curr,
            depth: curr.depth + 1,
            col: curr.col * 2 + 1
          };
          curr.right = newNode;
          allNodes.push(newNode);
          pathIds.push(newNode.id);

          steps.push({
            stepIndex: steps.length,
            line: 9,
            description: `Insert node ${val} as RIGHT child of ${curr.value}`,
            studentFriendlyAction: `Current action: Insert node ${val}. Result: Connected as RIGHT child of node ${curr.value}`,
            event: {
              type: 'LINK_CREATE',
              line: 9,
              description: `node(${curr.value}).right = TreeNode(${val})`,
              value: val,
              studentFriendlyText: `Connected right branch: ${curr.value} ↘ ${val}`
            },
            variables: { parent: curr.value, newChild: val },
            heap: {},
            activeData: getSnapshot(newNode.id, [...pathIds]),
            structureType: 'tree',
            activeNode: newNode.id,
            whatDoIHave: `Slot found: right child of ${curr.value}`,
            lookingAt: `New node ${val}`,
            whatAmIDoing: `Attaching node ${val} to ${curr.value}'s right pointer`,
            whatChanged: `Node ${val} inserted as right child of ${curr.value}`
          });
          break;
        } else {
          curr = curr.right;
        }
      }
    }
  });

  // Search in BST if requested in code
  if (lowerCode.includes('search') || lowerCode.includes('target') || lowerCode.includes('find')) {
    const searchValMatch = code.match(/\.search\s*\(\s*(\d+)\s*\)/) || code.match(/search_bst\s*\([^,]+,\s*(\d+)\s*\)/) || code.match(/target\s*=\s*(\d+)/i);
    const searchTarget = searchValMatch ? Number(searchValMatch[1]) : (uniqueVals[uniqueVals.length - 1] || 70);

    let searchCurr = rootNode;
    const searchPath: string[] = [];

    steps.push({
      stepIndex: steps.length,
      line: 12,
      description: `Search BST for value ${searchTarget}`,
      studentFriendlyAction: `Begin searching BST for target value ${searchTarget}`,
      event: {
        type: 'SEARCH',
        line: 12,
        description: `search(${searchTarget})`,
        value: searchTarget,
        studentFriendlyText: `Start search at Root (${rootNode?.value})`
      },
      variables: { target: searchTarget },
      heap: {},
      activeData: getSnapshot(rootNode?.id),
      structureType: 'tree',
      activeNode: rootNode?.id,
      whatDoIHave: `BST with ${allNodes.length} nodes`,
      lookingAt: `Root node`,
      whatAmIDoing: `Starting search for ${searchTarget}`,
      whatChanged: `Initialized search cursor`
    });

    while (searchCurr) {
      searchPath.push(searchCurr.id);
      if (searchCurr.value === searchTarget) {
        steps.push({
          stepIndex: steps.length,
          line: 14,
          description: `TARGET FOUND: Node ${searchCurr.value}`,
          studentFriendlyAction: `Target ${searchTarget} found in BST!`,
          event: {
            type: 'TARGET_FOUND',
            line: 14,
            description: `Found ${searchTarget} at node ${searchCurr.id}`,
            value: searchTarget,
            studentFriendlyText: `Successfully located target value ${searchTarget}!`
          },
          variables: { found: true, target: searchTarget },
          heap: {},
          activeData: getSnapshot(searchCurr.id, [...searchPath]),
          structureType: 'tree',
          activeNode: searchCurr.id,
          whatDoIHave: `Search path: [${searchPath.join(' → ')}]`,
          lookingAt: `Target node ${searchCurr.value}`,
          whatAmIDoing: `Found match: ${searchCurr.value} == ${searchTarget}`,
          whatChanged: `Target ${searchTarget} located!`
        });
        break;
      } else if (searchTarget < searchCurr.value) {
        steps.push({
          stepIndex: steps.length,
          line: 16,
          description: `${searchTarget} < ${searchCurr.value} → Search LEFT`,
          studentFriendlyAction: `Inspect node ${searchCurr.value}: ${searchTarget} < ${searchCurr.value}, search left child`,
          event: {
            type: 'COMPARE',
            line: 16,
            description: `search left: ${searchTarget} < ${searchCurr.value}`,
            value: [searchTarget, searchCurr.value],
            studentFriendlyText: `${searchTarget} is smaller than ${searchCurr.value}`
          },
          variables: { current: searchCurr.value, target: searchTarget },
          heap: {},
          activeData: getSnapshot(searchCurr.id, [...searchPath]),
          structureType: 'tree',
          activeNode: searchCurr.id,
          whatDoIHave: `At node ${searchCurr.value}`,
          lookingAt: `Node ${searchCurr.value}`,
          whatAmIDoing: `Comparing target against current node`,
          whatChanged: `Branching left`
        });
        searchCurr = searchCurr.left;
      } else {
        steps.push({
          stepIndex: steps.length,
          line: 18,
          description: `${searchTarget} > ${searchCurr.value} → Search RIGHT`,
          studentFriendlyAction: `Inspect node ${searchCurr.value}: ${searchTarget} > ${searchCurr.value}, search right child`,
          event: {
            type: 'COMPARE',
            line: 18,
            description: `search right: ${searchTarget} > ${searchCurr.value}`,
            value: [searchTarget, searchCurr.value],
            studentFriendlyText: `${searchTarget} is greater than ${searchCurr.value}`
          },
          variables: { current: searchCurr.value, target: searchTarget },
          heap: {},
          activeData: getSnapshot(searchCurr.id, [...searchPath]),
          structureType: 'tree',
          activeNode: searchCurr.id,
          whatDoIHave: `At node ${searchCurr.value}`,
          lookingAt: `Node ${searchCurr.value}`,
          whatAmIDoing: `Comparing target against current node`,
          whatChanged: `Branching right`
        });
        searchCurr = searchCurr.right;
      }
    }
  }

  const metrics: ComplexityMetrics = {
    comparisons,
    arrayAccesses: steps.length,
    assignments: allNodes.length,
    swaps: 0,
    functionCalls: 2,
    recursionDepth: Math.max(1, Math.floor(Math.log2(allNodes.length + 1))),
    totalOperations: Math.max(1, steps.length),
    theoreticalTime: { best: 'O(log N)', average: 'O(log N)', worst: 'O(N)' },
    theoreticalSpace: 'O(N)'
  };

  return {
    steps,
    snapshot: getSnapshot(),
    metrics
  };
}
