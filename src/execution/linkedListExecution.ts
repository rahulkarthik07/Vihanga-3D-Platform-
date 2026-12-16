import { ExecutionStep, ExecutionEvent, ComplexityMetrics } from '../types/events';

export interface LinkedListNodeData {
  id: string;
  value: any;
  address: string;
  nextAddress: string | null;
  prevAddress?: string | null;
  isHead?: boolean;
  isTail?: boolean;
  isDeleted?: boolean;
}

export interface LinkedListSnapshot {
  nodes: LinkedListNodeData[];
  isDoubly: boolean;
  isCircular?: boolean;
  circularTargetAddress?: string | null;
  pointers?: Record<string, string>;
  activeNodeId?: string | null;
  bypassEdge?: { from: string; to: string } | null;
}

export function isLinkedListCode(code: string): boolean {
  const lower = code.toLowerCase();
  return (
    lower.includes('class node') ||
    lower.includes('linkedlist') ||
    lower.includes('linked_list') ||
    lower.includes('doubly') ||
    (lower.includes('.next') && (lower.includes('head') || lower.includes('node') || lower.includes('curr'))) ||
    /\bdef\s+(?:insert_beginning|insert_end|insert_after|delete_node|traverse_forward|traverse_backward)\b/i.test(code)
  );
}

export function generateLinkedListExecution(code: string): {
  steps: ExecutionStep[];
  snapshot: LinkedListSnapshot;
  metrics: ComplexityMetrics;
} {
  const steps: ExecutionStep[] = [];
  const lines = code.split('\n');
  const lowerCode = code.toLowerCase();
  const isDoubly = lowerCode.includes('prev') || lowerCode.includes('doubly');

  // Extract initial values from user code:
  // e.g. ll.insert(10), ll.insert(20) OR values = [10, 20, 30] OR Node(10), Node(20)
  const initialValues: any[] = [];
  const valMatches = code.match(/Node\s*\(\s*(['"]?[^'"),\s]+['"]?)\s*\)/g) ||
                     code.match(/\.insert\s*\(\s*(['"]?[^'"),\s]+['"]?)\s*\)/g) ||
                     code.match(/\.append\s*\(\s*(['"]?[^'"),\s]+['"]?)\s*\)/g);

  if (valMatches) {
    valMatches.forEach(m => {
      const match = m.match(/\(\s*['"]?([^'"),\s]+)['"]?\s*\)/);
      if (match) {
        const raw = match[1].trim();
        const num = Number(raw);
        initialValues.push(!isNaN(num) ? num : raw);
      }
    });
  }

  // If no method calls found, check for list literal or default
  if (initialValues.length === 0) {
    const listMatch = code.match(/\[\s*([0-9,\s'"]+)\s*\]/);
    if (listMatch) {
      listMatch[1].split(',').forEach(s => {
        const trimmed = s.trim().replace(/^['"]|['"]$/g, '');
        if (trimmed) {
          const num = Number(trimmed);
          initialValues.push(!isNaN(num) ? num : trimmed);
        }
      });
    }
  }

  if (initialValues.length === 0) {
    initialValues.push(10, 20, 30, 40);
  }

  // De-duplicate if needed while maintaining sequence
  const uniqueInitial = initialValues.slice(0, 7);

  // Helper to build active nodes list
  let currentNodes: LinkedListNodeData[] = uniqueInitial.map((val, idx) => ({
    id: `node_${idx + 1}`,
    value: val,
    address: `0x${(idx + 1) * 1000}`,
    nextAddress: idx < uniqueInitial.length - 1 ? `0x${(idx + 2) * 1000}` : null,
    prevAddress: isDoubly ? (idx > 0 ? `0x${idx * 1000}` : null) : undefined,
    isHead: idx === 0,
    isTail: idx === uniqueInitial.length - 1
  }));

  const getSnapshot = (activeId?: string | null, bypassEdge?: { from: string; to: string } | null): LinkedListSnapshot => ({
    nodes: currentNodes.map(n => ({ ...n })),
    isDoubly,
    activeNodeId: activeId || null,
    bypassEdge: bypassEdge || null
  });

  // Step 0: Creation of Linked List
  steps.push({
    stepIndex: steps.length,
    line: 1,
    description: `Create ${isDoubly ? 'Doubly' : 'Singly'} Linked List with ${currentNodes.length} nodes`,
    studentFriendlyAction: `Initialize ${isDoubly ? 'Doubly' : 'Singly'} Linked List [${currentNodes.map(n => n.value).join(' ⇄ ')}]`,
    event: {
      type: 'NODE_CREATE',
      line: 1,
      description: `Initialized ${currentNodes.length} nodes with pointer connections`,
      value: currentNodes.map(n => n.value),
      studentFriendlyText: `Allocated nodes: ${currentNodes.map(n => `${n.value} (${n.address})`).join(' → ')}`
    },
    variables: { head: currentNodes[0]?.value, length: currentNodes.length },
    heap: {},
    activeData: getSnapshot(currentNodes[0]?.id),
    structureType: 'linkedlist',
    activeNode: currentNodes[0]?.id,
    whatDoIHave: `${isDoubly ? 'Doubly' : 'Singly'} Linked List: ${currentNodes.map(n => n.value).join(isDoubly ? ' ⇄ ' : ' → ')}`,
    lookingAt: `Head node: ${currentNodes[0]?.value} at address ${currentNodes[0]?.address}`,
    whatAmIDoing: `Creating nodes in heap memory and linking pointers`,
    whatChanged: `List created with Head = ${currentNodes[0]?.value}`
  });

  // Check user operations:
  // 1. Insertion (beginning, middle, or end)
  if (lowerCode.includes('insert') || lowerCode.includes('add') || lowerCode.includes('insert_after') || lowerCode.includes('insert_beginning')) {
    const insertVal = 25;
    const insertAfterIdx = Math.min(1, currentNodes.length - 1); // Insert between node 1 and 2
    const targetPrevNode = currentNodes[insertAfterIdx];
    const targetNextNode = currentNodes[insertAfterIdx + 1];

    // Step: Pointer pointing to insert position
    steps.push({
      stepIndex: steps.length,
      line: 4,
      description: `Locate insertion position after node ${targetPrevNode.value}`,
      studentFriendlyAction: `Traverse to node ${targetPrevNode.value} to prepare insertion of ${insertVal}`,
      event: {
        type: 'POINTER_SET',
        line: 4,
        description: `curr = node(${targetPrevNode.value})`,
        value: targetPrevNode.value,
        studentFriendlyText: `Current pointer set to node ${targetPrevNode.value}`
      },
      variables: { current: targetPrevNode.value },
      heap: {},
      activeData: getSnapshot(targetPrevNode.id),
      structureType: 'linkedlist',
      activeNode: targetPrevNode.id,
      whatDoIHave: `Position identified: after node ${targetPrevNode.value}`,
      lookingAt: `Node ${targetPrevNode.value}`,
      whatAmIDoing: `Preparing to insert new node ${insertVal}`,
      whatChanged: `Found insertion target after ${targetPrevNode.value}`
    });

    // Step: Create new node in memory
    const newNodeId = `node_new_${Date.now()}`;
    const newAddress = '0x9900';
    const newNode: LinkedListNodeData = {
      id: newNodeId,
      value: insertVal,
      address: newAddress,
      nextAddress: targetNextNode ? targetNextNode.address : null,
      prevAddress: isDoubly ? targetPrevNode.address : undefined,
      isHead: false,
      isTail: !targetNextNode
    };

    currentNodes.splice(insertAfterIdx + 1, 0, newNode);
    targetPrevNode.nextAddress = newAddress;
    if (targetNextNode && isDoubly) {
      targetNextNode.prevAddress = newAddress;
    }

    steps.push({
      stepIndex: steps.length,
      line: 6,
      description: `Insert node ${insertVal}: update links ${targetPrevNode.value} → ${insertVal} ${targetNextNode ? '→ ' + targetNextNode.value : ''}`,
      studentFriendlyAction: `Insert node ${insertVal}: connect ${targetPrevNode.value}.next → ${insertVal}${targetNextNode ? ' and ' + insertVal + '.next → ' + targetNextNode.value : ''}`,
      event: {
        type: 'LINK_CREATE',
        line: 6,
        description: `newNode.next = curr.next; curr.next = newNode`,
        value: insertVal,
        studentFriendlyText: `Connected node ${targetPrevNode.value}'s next to new node ${insertVal}`
      },
      variables: { newNode: insertVal, length: currentNodes.length },
      heap: {},
      activeData: getSnapshot(newNodeId),
      structureType: 'linkedlist',
      activeNode: newNodeId,
      whatDoIHave: `New node ${insertVal} allocated at ${newAddress}`,
      lookingAt: `New node ${insertVal}`,
      whatAmIDoing: `Node ${targetPrevNode.value}'s next pointer connected to node ${insertVal}${isDoubly && targetNextNode ? `, and node ${targetNextNode.value}'s prev pointer connected to node ${insertVal}` : ''}`,
      whatChanged: `Node ${insertVal} successfully inserted into linked list`
    });
  }

  // 2. Deletion (e.g. delete node 20 or middle node)
  if (lowerCode.includes('delete') || lowerCode.includes('remove') || lowerCode.includes('delete_node') || lowerCode.includes('del ') || lowerCode.includes('del\t')) {
    // Pick middle node to delete
    const deleteIdx = Math.max(1, Math.min(2, currentNodes.length - 2));
    const toDeleteNode = currentNodes[deleteIdx];
    const prevNode = currentNodes[deleteIdx - 1];
    const nextNode = currentNodes[deleteIdx + 1];

    // Step: Focus on node to delete
    steps.push({
      stepIndex: steps.length,
      line: 8,
      description: `Locate node ${toDeleteNode.value} to be deleted`,
      studentFriendlyAction: `Current action: Delete node ${toDeleteNode.value}`,
      event: {
        type: 'NODE_VISIT',
        line: 8,
        description: `Target node for deletion: ${toDeleteNode.value}`,
        value: toDeleteNode.value,
        studentFriendlyText: `Found target node ${toDeleteNode.value} at address ${toDeleteNode.address}`
      },
      variables: { toDelete: toDeleteNode.value },
      heap: {},
      activeData: getSnapshot(toDeleteNode.id),
      structureType: 'linkedlist',
      activeNode: toDeleteNode.id,
      whatDoIHave: `Target node ${toDeleteNode.value} with prev=${prevNode?.value}, next=${nextNode?.value}`,
      lookingAt: `Node ${toDeleteNode.value}`,
      whatAmIDoing: `Current action: Delete node ${toDeleteNode.value}`,
      whatChanged: `Identified node ${toDeleteNode.value} to remove`
    });

    // Step: Reconnecting links bypass
    if (prevNode && nextNode) {
      steps.push({
        stepIndex: steps.length,
        line: 9,
        description: `Bypass node ${toDeleteNode.value}: connect ${prevNode.value}.next → ${nextNode.value}`,
        studentFriendlyAction: `Current action: Delete node ${toDeleteNode.value}. What is happening: Node ${prevNode.value}'s next pointer is connected to node ${nextNode.value}${isDoubly ? `, while node ${nextNode.value}'s previous pointer is connected to node ${prevNode.value}` : ''}`,
        event: {
          type: 'POINTER_RECONNECT',
          line: 9,
          description: `prev.next = curr.next${isDoubly ? '; next.prev = curr.prev' : ''}`,
          value: [prevNode.value, nextNode.value],
          studentFriendlyText: `Reconnecting pointers around node ${toDeleteNode.value}`
        },
        variables: { prev: prevNode.value, next: nextNode.value },
        heap: {},
        activeData: getSnapshot(toDeleteNode.id, { from: prevNode.id, to: nextNode.id }),
        structureType: 'linkedlist',
        activeNode: toDeleteNode.id,
        whatDoIHave: `Surrounding nodes: Node ${prevNode.value} and Node ${nextNode.value}`,
        lookingAt: `Pointers between ${prevNode.value} and ${nextNode.value}`,
        whatAmIDoing: `Node ${prevNode.value}'s next pointer is being connected to node ${nextNode.value}${isDoubly ? `, while node ${nextNode.value}'s previous pointer is being connected to node ${prevNode.value}` : ''}`,
        whatChanged: `Pointers bypassed node ${toDeleteNode.value}`
      });

      // Remove from list
      prevNode.nextAddress = nextNode.address;
      if (isDoubly) nextNode.prevAddress = prevNode.address;
      currentNodes = currentNodes.filter(n => n.id !== toDeleteNode.id);

      steps.push({
        stepIndex: steps.length,
        line: 10,
        description: `Node ${toDeleteNode.value} freed from memory`,
        studentFriendlyAction: `Result: Node ${toDeleteNode.value} is removed from the list`,
        event: {
          type: 'NODE_DELETE',
          line: 10,
          description: `del curr (node ${toDeleteNode.value})`,
          value: toDeleteNode.value,
          studentFriendlyText: `Node ${toDeleteNode.value} deallocated`
        },
        variables: { length: currentNodes.length },
        heap: {},
        activeData: getSnapshot(prevNode.id),
        structureType: 'linkedlist',
        activeNode: prevNode.id,
        whatDoIHave: `Updated list: ${currentNodes.map(n => n.value).join(isDoubly ? ' ⇄ ' : ' → ')}`,
        lookingAt: `Node ${prevNode.value}`,
        whatAmIDoing: `Deallocating node ${toDeleteNode.value}`,
        whatChanged: `Result: Node ${toDeleteNode.value} is removed from the list`
      });
    }
  }

  // 3. Traversal (Forward and Optional Backward)
  if (lowerCode.includes('traverse') || lowerCode.includes('print_list') || lowerCode.includes('while curr') || lowerCode.includes('curr = curr.next')) {
    // Forward traversal
    steps.push({
      stepIndex: steps.length,
      line: 12,
      description: 'Begin forward traversal from Head',
      studentFriendlyAction: `Start forward traversal at Head node (${currentNodes[0]?.value})`,
      event: {
        type: 'POINTER_SET',
        line: 12,
        description: 'curr = head',
        value: currentNodes[0]?.value,
        studentFriendlyText: `Position pointer at Head node (${currentNodes[0]?.value})`
      },
      variables: { curr: currentNodes[0]?.value },
      heap: {},
      activeData: getSnapshot(currentNodes[0]?.id),
      structureType: 'linkedlist',
      activeNode: currentNodes[0]?.id,
      whatDoIHave: `Head node = ${currentNodes[0]?.value}`,
      lookingAt: `Node ${currentNodes[0]?.value}`,
      whatAmIDoing: `Setting traversal pointer to Head`,
      whatChanged: `curr = ${currentNodes[0]?.value}`
    });

    for (let k = 0; k < currentNodes.length; k++) {
      const node = currentNodes[k];
      const nextNode = currentNodes[k + 1];

      steps.push({
        stepIndex: steps.length,
        line: 14,
        description: `Visit node ${node.value} (${node.address})`,
        studentFriendlyAction: `Visit node ${node.value} • Next pointer points to ${node.nextAddress || 'None'}`,
        event: {
          type: 'NODE_VISIT',
          line: 14,
          description: `print(curr.data): ${node.value}`,
          value: node.value,
          studentFriendlyText: `Inspecting node ${node.value}`
        },
        variables: { curr: node.value, next: nextNode?.value || null },
        heap: {},
        activeData: getSnapshot(node.id),
        structureType: 'linkedlist',
        activeNode: node.id,
        whatDoIHave: `Traversing node ${node.value}`,
        lookingAt: `Node ${node.value} (Next: ${node.nextAddress || 'None'})`,
        whatAmIDoing: `Reading node ${node.value}`,
        whatChanged: `Advancing along ${isDoubly ? '⇄' : '→'} pointer chain`
      });
    }

    // Backward traversal for Doubly Linked List
    if (isDoubly && (lowerCode.includes('backward') || lowerCode.includes('prev'))) {
      steps.push({
        stepIndex: steps.length,
        line: 16,
        description: 'Begin backward traversal from Tail',
        studentFriendlyAction: `Start backward traversal at Tail node (${currentNodes[currentNodes.length - 1]?.value})`,
        event: {
          type: 'POINTER_SET',
          line: 16,
          description: 'curr = tail',
          value: currentNodes[currentNodes.length - 1]?.value,
          studentFriendlyText: `Set pointer to Tail node`
        },
        variables: { curr: currentNodes[currentNodes.length - 1]?.value },
        heap: {},
        activeData: getSnapshot(currentNodes[currentNodes.length - 1]?.id),
        structureType: 'linkedlist',
        activeNode: currentNodes[currentNodes.length - 1]?.id,
        whatDoIHave: `Tail node = ${currentNodes[currentNodes.length - 1]?.value}`,
        lookingAt: `Tail node`,
        whatAmIDoing: `Reversing traversal direction using 'prev' pointers`,
        whatChanged: `curr = Tail`
      });

      for (let k = currentNodes.length - 1; k >= 0; k--) {
        const node = currentNodes[k];
        steps.push({
          stepIndex: steps.length,
          line: 18,
          description: `Backward visit: node ${node.value} (Prev: ${node.prevAddress || 'None'})`,
          studentFriendlyAction: `Backward visit: node ${node.value} • Following prev pointer to ${node.prevAddress || 'None'}`,
          event: {
            type: 'NODE_VISIT',
            line: 18,
            description: `curr = curr.prev (node ${node.value})`,
            value: node.value,
            studentFriendlyText: `Following prev pointer to node ${node.value}`
          },
          variables: { curr: node.value, prev: node.prevAddress },
          heap: {},
          activeData: getSnapshot(node.id),
          structureType: 'linkedlist',
          activeNode: node.id,
          whatDoIHave: `Backward traversal at node ${node.value}`,
          lookingAt: `Node ${node.value} (Prev: ${node.prevAddress || 'None'})`,
          whatAmIDoing: `Following reverse pointer (←)`,
          whatChanged: `Moved backward to node ${node.value}`
        });
      }
    }
  }

  const metrics: ComplexityMetrics = {
    comparisons: steps.filter(s => s.event.type === 'COMPARE').length,
    arrayAccesses: steps.length,
    assignments: currentNodes.length,
    swaps: 0,
    functionCalls: 2,
    recursionDepth: 0,
    totalOperations: Math.max(1, steps.length),
    theoreticalTime: { best: 'O(1)', average: 'O(N)', worst: 'O(N)' },
    theoreticalSpace: 'O(N)'
  };

  return {
    steps,
    snapshot: getSnapshot(),
    metrics
  };
}
