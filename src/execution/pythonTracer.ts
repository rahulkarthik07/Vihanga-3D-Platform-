export function buildPythonTracerScript(
  userCode: string,
  stdinInput: string = '',
  executionId: string = 'exec_1',
  maxSteps: number = 400
): string {
  return `
import sys
import io
import json
import traceback
import types
import ast
import math

trace_steps = []
max_steps = ${maxSteps}
step_counter = 0
trace_truncated = False
user_function_calls = 0

user_source = ${JSON.stringify(userCode)}
stdin_data = ${JSON.stringify(stdinInput)}
execution_id = ${JSON.stringify(executionId)}

source_lines = user_source.split('\\n')

# Deterministic virtual address map for Python object IDs
obj_addr_map = {}
next_addr_int = 0x1000

def get_obj_addr(obj):
    global next_addr_int
    oid = id(obj)
    if oid not in obj_addr_map:
        obj_addr_map[oid] = f"0x{next_addr_int:04x}"
        next_addr_int += 0x40
    return obj_addr_map[oid]

def is_linked_node(obj):
    if obj is None or isinstance(obj, (int, float, bool, str, list, dict, set, tuple, types.ModuleType, types.FunctionType, type)):
        return False
    d = getattr(obj, '__dict__', None)
    if not isinstance(d, dict):
        return False
    return 'next' in d and ('left' not in d and 'right' not in d)

def is_tree_node(obj):
    if obj is None or isinstance(obj, (int, float, bool, str, list, dict, set, tuple, types.ModuleType, types.FunctionType, type)):
        return False
    d = getattr(obj, '__dict__', None)
    if not isinstance(d, dict):
        return False
    return 'left' in d and 'right' in d

def get_node_val(obj):
    d = getattr(obj, '__dict__', {})
    for k in ('val', 'value', 'data', 'key', 'item', 'id', 'name'):
        if k in d:
            return d[k]
    return str(obj)

def serialize_val(v, depth=0, seen=None):
    if seen is None:
        seen = set()
    if depth > 6:
        return str(v)
    if v is None:
        return None
    if isinstance(v, (int, bool, str)):
        return v
    if isinstance(v, float):
        if math.isinf(v):
            return "∞" if v > 0 else "-∞"
        if math.isnan(v):
            return "NaN"
        return round(v, 4) if v != int(v) else int(v)
    oid = id(v)
    if oid in seen:
        return f"<CircularRef {get_obj_addr(v)}>"
    if isinstance(v, (list, tuple)):
        seen_copy = set(seen)
        seen_copy.add(oid)
        return [serialize_val(x, depth + 1, seen_copy) for x in list(v)[:60]]
    if isinstance(v, set):
        seen_copy = set(seen)
        seen_copy.add(oid)
        return [serialize_val(x, depth + 1, seen_copy) for x in list(v)[:60]]
    if hasattr(v, '__class__') and v.__class__.__name__ == 'deque':
        seen_copy = set(seen)
        seen_copy.add(oid)
        return [serialize_val(x, depth + 1, seen_copy) for x in list(v)[:60]]
    if isinstance(v, dict):
        seen_copy = set(seen)
        seen_copy.add(oid)
        return {str(k): serialize_val(val, depth + 1, seen_copy) for k, val in list(v.items())[:60]}
    if hasattr(v, '__dict__'):
        seen_copy = set(seen)
        seen_copy.add(oid)
        cls_name = v.__class__.__name__
        if is_linked_node(v):
            nxt = getattr(v, 'next', None)
            prv = getattr(v, 'prev', None)
            res = {
                "_type": "LinkedListNode",
                "className": cls_name,
                "address": get_obj_addr(v),
                "value": serialize_val(get_node_val(v), depth + 1, seen_copy),
                "next": get_obj_addr(nxt) if nxt is not None else None
            }
            if hasattr(v, 'prev'):
                res["prev"] = get_obj_addr(prv) if prv is not None else None
            return res
        if is_tree_node(v):
            lft = getattr(v, 'left', None)
            rgt = getattr(v, 'right', None)
            return {
                "_type": "TreeNode",
                "className": cls_name,
                "address": get_obj_addr(v),
                "value": serialize_val(get_node_val(v), depth + 1, seen_copy),
                "left": get_obj_addr(lft) if lft is not None else None,
                "right": get_obj_addr(rgt) if rgt is not None else None
            }
        return {str(k): serialize_val(val, depth + 1, seen_copy) for k, val in v.__dict__.items() if not k.startswith('_')}
    return str(v)

def extract_memory_snapshot(call_stack_frames, glob_env, curr_frame):
    frames_out = []
    heap_objects = {}
    referenced_by = {}

    def register_heap_obj(obj, var_label=None):
        if obj is None or isinstance(obj, (int, float, bool, str, types.ModuleType, types.FunctionType, type)):
            return None
        addr = get_obj_addr(obj)
        if var_label:
            referenced_by.setdefault(addr, [])
            if var_label not in referenced_by[addr]:
                referenced_by[addr].append(var_label)
        if addr in heap_objects:
            return addr

        cls_name = obj.__class__.__name__
        if isinstance(obj, list) or cls_name == 'deque':
            items = list(obj)[:30]
            refs = []
            for idx, item in enumerate(items):
                child_addr = register_heap_obj(item)
                if child_addr:
                    refs.append({"field": f"[{idx}]", "targetAddress": child_addr})
            heap_objects[addr] = {
                "id": addr,
                "address": addr,
                "type": "list",
                "className": cls_name,
                "label": f"{cls_name}[{len(obj)}]",
                "value": [serialize_val(x, 1) for x in items],
                "references": refs
            }
        elif isinstance(obj, tuple):
            items = list(obj)[:30]
            heap_objects[addr] = {
                "id": addr,
                "address": addr,
                "type": "tuple",
                "className": "tuple",
                "label": f"tuple({len(obj)})",
                "value": [serialize_val(x, 1) for x in items],
                "references": []
            }
        elif isinstance(obj, set):
            items = list(obj)[:30]
            heap_objects[addr] = {
                "id": addr,
                "address": addr,
                "type": "set",
                "className": "set",
                "label": f"set({len(obj)})",
                "value": [serialize_val(x, 1) for x in items],
                "references": []
            }
        elif isinstance(obj, dict):
            refs = []
            for k, val in list(obj.items())[:30]:
                child_addr = register_heap_obj(val)
                if child_addr:
                    refs.append({"field": str(k), "targetAddress": child_addr})
            heap_objects[addr] = {
                "id": addr,
                "address": addr,
                "type": "dict",
                "className": "dict",
                "label": f"dict({len(obj)})",
                "value": {str(k): serialize_val(val, 1) for k, val in list(obj.items())[:30]},
                "references": refs
            }
        elif is_linked_node(obj):
            val = serialize_val(get_node_val(obj), 1)
            heap_objects[addr] = {
                "id": addr,
                "address": addr,
                "type": "node",
                "className": cls_name,
                "label": f"{cls_name}({val})",
                "value": val,
                "attributes": {"value": val},
                "references": []
            }
            nxt = getattr(obj, 'next', None)
            if nxt is not None and is_linked_node(nxt):
                nxt_addr = register_heap_obj(nxt)
                if nxt_addr:
                    heap_objects[addr]["references"].append({
                        "field": "next",
                        "targetAddress": nxt_addr,
                        "targetLabel": str(serialize_val(get_node_val(nxt), 1))
                    })
            if hasattr(obj, 'prev'):
                prv = getattr(obj, 'prev', None)
                if prv is not None and is_linked_node(prv):
                    prv_addr = register_heap_obj(prv)
                    if prv_addr:
                        heap_objects[addr]["references"].append({
                            "field": "prev",
                            "targetAddress": prv_addr,
                            "targetLabel": str(serialize_val(get_node_val(prv), 1))
                        })
        elif is_tree_node(obj):
            val = serialize_val(get_node_val(obj), 1)
            heap_objects[addr] = {
                "id": addr,
                "address": addr,
                "type": "tree_node",
                "className": cls_name,
                "label": f"{cls_name}({val})",
                "value": val,
                "attributes": {"value": val},
                "references": []
            }
            lft = getattr(obj, 'left', None)
            if lft is not None and is_tree_node(lft):
                l_addr = register_heap_obj(lft)
                if l_addr:
                    heap_objects[addr]["references"].append({
                        "field": "left",
                        "targetAddress": l_addr,
                        "targetLabel": str(serialize_val(get_node_val(lft), 1))
                    })
            rgt = getattr(obj, 'right', None)
            if rgt is not None and is_tree_node(rgt):
                r_addr = register_heap_obj(rgt)
                if r_addr:
                    heap_objects[addr]["references"].append({
                        "field": "right",
                        "targetAddress": r_addr,
                        "targetLabel": str(serialize_val(get_node_val(rgt), 1))
                    })
        elif hasattr(obj, '__dict__'):
            attrs = {}
            refs = []
            heap_objects[addr] = {
                "id": addr,
                "address": addr,
                "type": "object",
                "className": cls_name,
                "label": f"{cls_name}",
                "value": cls_name,
                "attributes": attrs,
                "references": refs
            }
            for k, val in obj.__dict__.items():
                if not k.startswith('_'):
                    attrs[k] = serialize_val(val, 1)
                    c_addr = register_heap_obj(val)
                    if c_addr:
                        refs.append({"field": k, "targetAddress": c_addr})
        return addr

    # Global / module frame
    mod_vars = []
    for k, v in glob_env.items():
        if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type)):
            ref_addr = register_heap_obj(v, k)
            mod_vars.append({
                "name": k,
                "value": serialize_val(v, 1),
                "type": v.__class__.__name__,
                "refAddress": ref_addr
            })
    frames_out.append({
        "frameId": "frame_0",
        "functionName": "<module>",
        "line": curr_frame.f_lineno if curr_frame and curr_frame.f_code.co_name == '<module>' else 1,
        "variables": mod_vars,
        "isCurrent": len(call_stack_frames) == 0
    })

    for idx, f_info in enumerate(call_stack_frames):
        f_obj = f_info.get('frame')
        f_vars = []
        if f_obj:
            for k, v in f_obj.f_locals.items():
                if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type)):
                    ref_addr = register_heap_obj(v, f"{f_info['name']}.{k}")
                    f_vars.append({
                        "name": k,
                        "value": serialize_val(v, 1),
                        "type": v.__class__.__name__,
                        "refAddress": ref_addr
                    })
        frames_out.append({
            "frameId": f"frame_{idx + 1}",
            "functionName": f_info['name'],
            "line": f_obj.f_lineno if f_obj else f_info.get('line', 1),
            "variables": f_vars,
            "isCurrent": idx == len(call_stack_frames) - 1
        })

    for addr, h_obj in heap_objects.items():
        h_obj["referencedBy"] = referenced_by.get(addr, [])

    return {
        "frames": frames_out,
        "objects": list(heap_objects.values())
    }

def extract_linked_list_snapshot(scope_objs, prev_node_addrs, glob_scope=None, local_scope=None):
    # Find all LinkedListNode objects reachable from global and local scope so recursive calls never lose the list head
    nodes_ordered = []
    seen_ids = set()
    ptr_map = {} # addr -> list of variable names pointing to it
    is_doubly = False
    is_circular = False
    circular_target_addr = None

    all_scopes = []
    if glob_scope:
        all_scopes.append((glob_scope, True))
    if local_scope:
        all_scopes.append((local_scope, False))
    if not all_scopes:
        all_scopes.append((scope_objs, True))

    def follow_chain(start_node):
        nonlocal is_doubly, is_circular, circular_target_addr
        curr = start_node
        chain_seen = set()
        while curr is not None and is_linked_node(curr):
            oid = id(curr)
            addr = get_obj_addr(curr)
            if hasattr(curr, 'prev') and getattr(curr, 'prev', None) is not None:
                is_doubly = True
            elif 'prev' in getattr(curr, '__dict__', {}):
                is_doubly = True
            if oid in chain_seen:
                is_circular = True
                circular_target_addr = addr
                break
            chain_seen.add(oid)
            if oid not in seen_ids:
                seen_ids.add(oid)
                nodes_ordered.append(curr)
            curr = getattr(curr, 'next', None)

    # First check container objects with .head across scopes
    for sc, _ in all_scopes:
        for k, v in sc.items():
            if hasattr(v, 'head') and is_linked_node(getattr(v, 'head', None)):
                head_node = getattr(v, 'head')
                addr = get_obj_addr(head_node)
                if 'head' not in ptr_map.get(addr, []):
                    ptr_map.setdefault(addr, []).append('head')
                follow_chain(head_node)
            if hasattr(v, 'tail') and is_linked_node(getattr(v, 'tail', None)):
                tail_node = getattr(v, 'tail')
                addr = get_obj_addr(tail_node)
                if 'tail' not in ptr_map.get(addr, []):
                    ptr_map.setdefault(addr, []).append('tail')

    # Prioritize 'head' or 'first' or 'start' anchor first
    anchor_keys = ['head', 'first', 'start']
    found_anchor_chain = False
    for sc, _ in all_scopes:
        for pk in anchor_keys:
            if pk in sc and is_linked_node(sc[pk]):
                follow_chain(sc[pk])
                if len(nodes_ordered) >= 2 or getattr(sc[pk], 'next', None) is not None:
                    found_anchor_chain = True

    if not found_anchor_chain:
        for sc, _ in all_scopes:
            for pk in ('n1', 'node1'):
                if pk in sc and is_linked_node(sc[pk]):
                    follow_chain(sc[pk])

    for sc, _ in all_scopes:
        for k, v in sc.items():
            if is_linked_node(v):
                addr = get_obj_addr(v)
                if k not in ptr_map.get(addr, []):
                    ptr_map.setdefault(addr, []).append(k)
                # Only follow secondary node variables if they are not bypassed/unlinked from an active head chain
                if not found_anchor_chain:
                    follow_chain(v)
                elif id(v) not in seen_ids:
                    # Include a brand-new standalone node (next is None) being prepared for insertion,
                    # but exclude a deleted/bypassed node whose .next still points into seen_ids!
                    nxt_v = getattr(v, 'next', None)
                    if nxt_v is None and k in ('new_node', 'node', 'temp', 'n_ins', 'mid_node', 'new_head'):
                        follow_chain(v)

    if not nodes_ordered:
        return None

    out_nodes = []
    for idx, node_obj in enumerate(nodes_ordered):
        addr = get_obj_addr(node_obj)
        nxt = getattr(node_obj, 'next', None)
        nxt_addr = get_obj_addr(nxt) if (nxt is not None and is_linked_node(nxt)) else None
        prv = getattr(node_obj, 'prev', None)
        prv_addr = get_obj_addr(prv) if (prv is not None and is_linked_node(prv)) else None
        ptrs = ptr_map.get(addr, [])
        out_nodes.append({
            "id": f"node_{addr}",
            "value": serialize_val(get_node_val(node_obj), 1),
            "address": addr,
            "nextAddress": nxt_addr,
            "prevAddress": prv_addr if is_doubly else None,
            "isHead": idx == 0 or ('head' in [p.lower() for p in ptrs]),
            "isTail": (idx == len(nodes_ordered) - 1) or ('tail' in [p.lower() for p in ptrs]),
            "pointers": ptrs
        })

    # Determine active node ID based on local traversal/active pointers first, then combined scope
    active_node_id = None
    active_check_scopes = [local_scope, scope_objs] if local_scope else [scope_objs]
    for sc in active_check_scopes:
        if not sc:
            continue
        for active_key in ('curr', 'current', 'temp', 'new_node', 'node', 'slow', 'fast', 'prev', 'n3', 'n2', 'head'):
            if active_key in sc and is_linked_node(sc[active_key]):
                active_node_id = f"node_{get_obj_addr(sc[active_key])}"
                break
        if active_node_id:
            break
    if not active_node_id and out_nodes:
        active_node_id = out_nodes[-1]["id"]

    return {
        "nodes": out_nodes,
        "isDoubly": is_doubly,
        "isCircular": is_circular,
        "circularTargetAddress": circular_target_addr,
        "activeNodeId": active_node_id,
        "bypassEdge": None
    }

def extract_tree_snapshot(scope_objs, glob_scope=None, local_scope=None):
    root_obj = None
    ptr_map = {}

    all_scopes = []
    if glob_scope:
        all_scopes.append(glob_scope)
    if local_scope:
        all_scopes.append(local_scope)
    if not all_scopes:
        all_scopes.append(scope_objs)

    # Collect all reachable tree nodes across both global and local scopes so recursive calls never hide the main tree
    all_candidates = []
    seen_cand_ids = set()

    def collect_tree_nodes(node):
        if node is None or not is_tree_node(node) or id(node) in seen_cand_ids:
            return
        seen_cand_ids.add(id(node))
        all_candidates.append(node)
        collect_tree_nodes(getattr(node, 'left', None))
        collect_tree_nodes(getattr(node, 'right', None))

    for sc in all_scopes:
        for k, v in sc.items():
            if hasattr(v, 'root') and is_tree_node(getattr(v, 'root', None)):
                r_node = getattr(v, 'root')
                addr = get_obj_addr(r_node)
                if 'root' not in ptr_map.get(addr, []):
                    ptr_map.setdefault(addr, []).append('root')
                if root_obj is None:
                    root_obj = r_node
                collect_tree_nodes(r_node)
            elif is_tree_node(v):
                addr = get_obj_addr(v)
                if k not in ptr_map.get(addr, []):
                    ptr_map.setdefault(addr, []).append(k)
                collect_tree_nodes(v)

    if not all_candidates:
        return None

    # Find the true top-most root (a node that is not a child of any other node, prioritizing global 'root')
    children_ids = set()
    for c in all_candidates:
        lft = getattr(c, 'left', None)
        rgt = getattr(c, 'right', None)
        if lft is not None and is_tree_node(lft):
            children_ids.add(id(lft))
        if rgt is not None and is_tree_node(rgt):
            children_ids.add(id(rgt))

    if glob_scope:
        for rk in ('root', 'tree', 'head'):
            if rk in glob_scope and is_tree_node(glob_scope[rk]) and id(glob_scope[rk]) not in children_ids:
                root_obj = glob_scope[rk]
                break

    if root_obj is None or id(root_obj) in children_ids:
        for c in all_candidates:
            if id(c) not in children_ids:
                root_obj = c
                break
    if root_obj is None:
        root_obj = all_candidates[0]

    nodes_list = []
    visited_tree_ids = set()

    def get_height(n, seen_h=None):
        if seen_h is None:
            seen_h = set()
        if n is None or not is_tree_node(n) or id(n) in seen_h:
            return 0
        seen_h.add(id(n))
        return 1 + max(get_height(getattr(n, 'left', None), seen_h), get_height(getattr(n, 'right', None), seen_h))

    def layout_tree(node, min_x, max_x, y, z, parent_id):
        if node is None or not is_tree_node(node) or id(node) in visited_tree_ids:
            return
        visited_tree_ids.add(id(node))
        addr = get_obj_addr(node)
        nid = f"tree_{addr}"
        x = (min_x + max_x) / 2.0
        lft = getattr(node, 'left', None)
        rgt = getattr(node, 'right', None)
        l_id = f"tree_{get_obj_addr(lft)}" if (lft is not None and is_tree_node(lft)) else None
        r_id = f"tree_{get_obj_addr(rgt)}" if (rgt is not None and is_tree_node(rgt)) else None
        h_l = get_height(lft)
        h_r = get_height(rgt)
        bf = h_l - h_r

        nodes_list.append({
            "id": nid,
            "value": serialize_val(get_node_val(node), 1),
            "address": addr,
            "x": round(x, 2),
            "y": round(y, 2),
            "z": round(z, 2),
            "leftId": l_id,
            "rightId": r_id,
            "parentId": parent_id,
            "height": 1 + max(h_l, h_r),
            "balanceFactor": bf,
            "pointers": ptr_map.get(addr, [])
        })

        if lft is not None and is_tree_node(lft):
            layout_tree(lft, min_x, x, y - 3.2, z + 0.4, nid)
        if rgt is not None and is_tree_node(rgt):
            layout_tree(rgt, x, max_x, y - 3.2, z - 0.4, nid)

    layout_tree(root_obj, -14.0, 14.0, 6.0, 0.0, None)
    if not nodes_list:
        return None

    active_id = None
    active_check_scopes = [local_scope, scope_objs] if local_scope else [scope_objs]
    for sc in active_check_scopes:
        if not sc:
            continue
        for ak in ('curr', 'current', 'node', 'new_node', 'temp', 'x', 'y', 'root'):
            if ak in sc and is_tree_node(sc[ak]):
                cand_id = f"tree_{get_obj_addr(sc[ak])}"
                if any(n["id"] == cand_id for n in nodes_list):
                    active_id = cand_id
                    break
        if active_id:
            break
    if not active_id:
        active_id = nodes_list[-1]["id"]

    # Determine path from root to active_id
    parent_lookup = {n["id"]: n["parentId"] for n in nodes_list}
    path_ids = []
    cur_p = active_id
    while cur_p and cur_p in parent_lookup and len(path_ids) < 30:
        path_ids.insert(0, cur_p)
        cur_p = parent_lookup[cur_p]

    return {
        "nodes": nodes_list,
        "rootId": f"tree_{get_obj_addr(root_obj)}",
        "activeNodeId": active_id,
        "pathNodeIds": path_ids
    }

def extract_graph_snapshot(scope_objs):
    graph_raw = None
    for gk in ('graph', 'adj', 'adj_list', 'network', 'g', 'G'):
        if gk in scope_objs:
            cand = scope_objs[gk]
            if isinstance(cand, dict):
                graph_raw = cand
                break
            elif hasattr(cand, 'adj') or hasattr(cand, 'graph') or hasattr(cand, 'edges'):
                graph_raw = getattr(cand, 'adj', None) or getattr(cand, 'graph', None)
                break

    if graph_raw is None or not isinstance(graph_raw, dict):
        return None

    # Validate that graph_raw looks like an adjacency map (values are lists, dicts, sets, or tuples)
    if len(graph_raw) > 0:
        if not all(isinstance(v, (list, dict, set, tuple)) for v in graph_raw.values()):
            return None

    nodes_map = {}
    edges_list = []
    is_weighted = False
    directed_pairs = set()

    for u, neighbors in graph_raw.items():
        u_str = str(u)
        nodes_map[u_str] = {"id": u_str, "label": u_str}
        if isinstance(neighbors, dict):
            is_weighted = True
            for v, w in neighbors.items():
                v_str = str(v)
                nodes_map[v_str] = {"id": v_str, "label": v_str}
                w_val = serialize_val(w, 1) if isinstance(w, (int, float)) else 1
                edges_list.append({"from": u_str, "to": v_str, "weight": w_val})
                directed_pairs.add((u_str, v_str))
        elif isinstance(neighbors, (list, tuple, set)):
            for item in neighbors:
                if isinstance(item, (list, tuple)) and len(item) >= 2:
                    v_str = str(item[0])
                    w_val = serialize_val(item[1], 1)
                    is_weighted = True
                    nodes_map[v_str] = {"id": v_str, "label": v_str}
                    edges_list.append({"from": u_str, "to": v_str, "weight": w_val})
                    directed_pairs.add((u_str, v_str))
                else:
                    v_str = str(item)
                    nodes_map[v_str] = {"id": v_str, "label": v_str}
                    edges_list.append({"from": u_str, "to": v_str})
                    directed_pairs.add((u_str, v_str))

    # Determine if graph is directed: if any (u, v) does not have (v, u)
    is_directed = False
    if directed_pairs:
        for (u_s, v_s) in directed_pairs:
            if u_s != v_s and (v_s, u_s) not in directed_pairs:
                is_directed = True
                break

    for e in edges_list:
        e["directed"] = is_directed

    return {
        "nodes": list(nodes_map.values()),
        "edges": edges_list,
        "isDirected": is_directed,
        "isWeighted": is_weighted
    }

def extract_hashtable_snapshot(scope_objs):
    # Check for explicit HashTable object or buckets list
    ht_obj = None
    for k, v in scope_objs.items():
        if hasattr(v, 'buckets') or hasattr(v, 'table') or v.__class__.__name__.lower() in ('hashtable', 'hashmap', 'hashset'):
            ht_obj = v
            break
    if ht_obj is not None:
        raw_buckets = getattr(ht_obj, 'buckets', None) or getattr(ht_obj, 'table', None)
        if isinstance(raw_buckets, list):
            buckets = []
            for idx, b in enumerate(raw_buckets):
                chain = []
                if isinstance(b, list):
                    for entry in b:
                        if isinstance(entry, (list, tuple)) and len(entry) >= 2:
                            chain.append({"key": str(entry[0]), "value": serialize_val(entry[1], 1)})
                        elif isinstance(entry, dict) and 'key' in entry:
                            chain.append({"key": str(entry['key']), "value": serialize_val(entry.get('value'), 1)})
                        else:
                            chain.append({"key": str(entry), "value": serialize_val(entry, 1)})
                elif b is not None:
                    chain.append({"key": str(idx), "value": serialize_val(b, 1)})
                buckets.append({"index": idx, "chain": chain})
            active_idx = scope_objs.get('idx') if isinstance(scope_objs.get('idx'), int) else (scope_objs.get('bucket_idx') if isinstance(scope_objs.get('bucket_idx'), int) else None)
            return {
                "buckets": buckets,
                "size": len(buckets),
                "activeBucket": active_idx
            }
    if 'buckets' in scope_objs and isinstance(scope_objs['buckets'], list):
        raw_buckets = scope_objs['buckets']
        if all(isinstance(b, list) for b in raw_buckets):
            buckets = []
            for idx, b in enumerate(raw_buckets):
                chain = []
                for entry in b:
                    if isinstance(entry, (list, tuple)) and len(entry) >= 2:
                        chain.append({"key": str(entry[0]), "value": serialize_val(entry[1], 1)})
                    else:
                        chain.append({"key": str(entry), "value": serialize_val(entry, 1)})
                buckets.append({"index": idx, "chain": chain})
            active_idx = scope_objs.get('idx') if isinstance(scope_objs.get('idx'), int) else (scope_objs.get('h') if isinstance(scope_objs.get('h'), int) else None)
            return {
                "buckets": buckets,
                "size": len(buckets),
                "activeBucket": active_idx
            }
    return None

def extract_heap_snapshot(scope_objs):
    heap_arr = None
    heap_type = 'min'
    for k, v in scope_objs.items():
        kl = k.lower()
        if kl in ('heap', 'min_heap', 'max_heap', 'pq', 'priority_queue') and isinstance(v, list):
            heap_arr = v
            if 'max' in kl:
                heap_type = 'max'
            break
        elif hasattr(v, 'heap') and isinstance(getattr(v, 'heap'), list):
            heap_arr = getattr(v, 'heap')
            if 'max' in v.__class__.__name__.lower():
                heap_type = 'max'
            break
    if heap_arr is None:
        return None
    return {
        "items": [serialize_val(x, 1) for x in heap_arr],
        "array": [serialize_val(x, 1) for x in heap_arr],
        "heapType": heap_type
    }

def evaluate_ast_indices(line_code, local_vars, target_var_name):
    # Parse line_code or find all target_var_name[expr] subscript accesses and evaluate expr in local_vars
    indices = []
    if not target_var_name or target_var_name not in line_code:
        return indices
    try:
        # Extract expressions inside target_var_name[...]
        import re
        pattern = re.compile(r'\\b' + re.escape(target_var_name) + r'\\s*\\[([^\\[\\]]+)\\]')
        for m in pattern.finditer(line_code):
            idx_expr = m.group(1).strip()
            if ':' in idx_expr:
                continue
            val = eval(idx_expr, {"__builtins__": {}}, local_vars)
            if isinstance(val, int):
                if val not in indices:
                    indices.append(val)
    except Exception:
        pass
    return indices

call_stack = []
visited_nodes_history = []
pending_step = None
prev_stdout_pos = 0

stdout_capture = io.StringIO()
stderr_capture = io.StringIO()
original_stdout = sys.stdout
original_stderr = sys.stderr

def get_line_code(lineno):
    if 1 <= lineno <= len(source_lines):
        return source_lines[lineno - 1].strip()
    return ""

def get_combined_scope(frame):
    combined = {}
    for k, v in glob_env.items():
        if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type)):
            combined[k] = v
    if frame is not None:
        for k, v in frame.f_locals.items():
            if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type)):
                combined[k] = v
    return combined

def commit_pending_step(curr_frame):
    global pending_step, step_counter, prev_stdout_pos, visited_nodes_history
    if not pending_step:
        return
    if step_counter >= max_steps:
        pending_step = None
        return

    line_no = pending_step['line']
    line_code = pending_step['lineCode']
    prev_v = pending_step['prevVars']
    prev_ll = pending_step.get('prevLL')
    prev_tree = pending_step.get('prevTree')

    scope_objs = get_combined_scope(curr_frame)
    glob_clean = {k: v for k, v in glob_env.items() if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type))}
    local_clean = {k: v for k, v in curr_frame.f_locals.items() if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type))} if (curr_frame is not None and curr_frame.f_code.co_name != '<module>') else {}
    curr_vars = {k: serialize_val(v) for k, v in scope_objs.items()}

    # Skip pure class/function header definitions
    if line_code.startswith('class ') or (line_code.startswith('def ') and len(call_stack) == 0):
        pending_step = None
        return

    current_stdout = stdout_capture.getvalue()
    printed_delta = current_stdout[prev_stdout_pos:]
    if printed_delta:
        prev_stdout_pos = len(current_stdout)

    # Extract Memory Snapshot
    mem_snapshot = extract_memory_snapshot(call_stack, glob_env, curr_frame)

    # Detect structure in current scope
    ll_snap = extract_linked_list_snapshot(scope_objs, set(), glob_clean, local_clean)
    tree_snap = extract_tree_snapshot(scope_objs, glob_clean, local_clean)
    graph_snap = extract_graph_snapshot(scope_objs)
    ht_snap = extract_hashtable_snapshot(scope_objs)
    heap_snap = extract_heap_snapshot(scope_objs)

    ll_changed = (ll_snap != prev_ll)
    tree_changed = (tree_snap != prev_tree)

    # Skip multi-line literal continuation lines where nothing changed and no control flow / print occurred
    is_control_or_io = any(line_code.startswith(kw) for kw in ('for ', 'while ', 'if ', 'elif ', 'return', 'print(', 'del '))
    if not is_control_or_io and curr_vars == prev_v and not printed_delta and not ll_changed and not tree_changed:
        pending_step = None
        return

    structure_type = 'none'
    active_data = None
    active_indices = []
    pointers = {}
    active_node = None
    active_edge = None
    active_queue = []
    active_stack = []
    shortest_path = []
    node_distances = {}
    traversal_order = []
    graph_algo = None
    graph_op = None
    arr_var_name = None

    # Determine variable diffs early so structure and array resolution know which variables were just created or updated
    created_vars = [k for k in curr_vars if k not in prev_v]
    updated_vars = [k for k in curr_vars if k in prev_v and prev_v[k] != curr_vars[k]]

    # Prioritize container/structure mutations (e.g. popped = stack.pop() mutates 'stack' while creating 'popped')
    container_updated = [
        k for k in updated_vars
        if isinstance(prev_v.get(k), list)
        or (isinstance(prev_v.get(k), dict) and prev_v[k].get("_type") in ("LinkedListNode", "TreeNode"))
    ]

    # Pointer variables common in algorithms
    for pk in ('low', 'mid', 'high', 'i', 'j', 'k', 'left', 'right', 'pivot', 'min_idx', 'top', 'front', 'rear', 'idx', 'capacity'):
        if pk in scope_objs and isinstance(scope_objs[pk], int) and not isinstance(scope_objs[pk], bool):
            pointers[pk] = scope_objs[pk]

    # Detect queue variable (including circular_queue, cq, q, queue)
    queue_var_key = None
    for qcand in ('circular_queue', 'cq', 'queue', 'q', 'ring_buffer'):
        if qcand in scope_objs and (isinstance(scope_objs[qcand], list) or scope_objs[qcand].__class__.__name__ == 'deque'):
            queue_var_key = qcand
            break

    if graph_snap is not None:
        structure_type = 'graph'
        active_data = graph_snap
        # Live graph state from Python variables
        for nk in ('node', 'curr', 'current', 'u', 'start'):
            if nk in scope_objs and isinstance(scope_objs[nk], (str, int)):
                active_node = str(scope_objs[nk])
                break
        if 'neighbor' in scope_objs and isinstance(scope_objs['neighbor'], (str, int)) and active_node:
            active_edge = [active_node, str(scope_objs['neighbor'])]
        elif 'v' in scope_objs and isinstance(scope_objs['v'], (str, int)) and 'u' in scope_objs and isinstance(scope_objs['u'], (str, int)):
            active_edge = [str(scope_objs['u']), str(scope_objs['v'])]

        for vk in ('visited', 'seen'):
            if vk in scope_objs and isinstance(scope_objs[vk], (list, set, tuple)):
                visited_nodes_history = [str(x) for x in scope_objs[vk]]
                break
        if active_node and active_node not in visited_nodes_history and ('visited' in line_code or 'visit' in line_code.lower()):
            visited_nodes_history.append(active_node)

        for qk in ('queue', 'q'):
            if qk in scope_objs and (isinstance(scope_objs[qk], list) or scope_objs[qk].__class__.__name__ == 'deque'):
                active_queue = [str(x) for x in list(scope_objs[qk]) if isinstance(x, (str, int))]
                break

        if 'stack' in scope_objs and isinstance(scope_objs['stack'], list):
            active_stack = [str(x) for x in scope_objs['stack'] if isinstance(x, (str, int))]
        elif any(f['name'] == 'dfs' for f in call_stack):
            active_stack = [str(f['args'].get('node') or f['args'].get('u') or '') for f in call_stack if f['name'] == 'dfs']
            active_stack = [x for x in active_stack if x]

        for dk in ('distances', 'dist'):
            if dk in scope_objs and isinstance(scope_objs[dk], dict):
                node_distances = {str(k): serialize_val(val, 1) for k, val in scope_objs[dk].items()}
                break

        if 'path' in scope_objs and isinstance(scope_objs['path'], list) and len(scope_objs['path']) > 0:
            shortest_path = [str(x) for x in scope_objs['path']]
        elif 'previous' in scope_objs and isinstance(scope_objs['previous'], dict) and active_node:
            # Reconstruct candidate shortest path to active_node
            prev_map = scope_objs['previous']
            cand_path = []
            cur_p = active_node
            safety_c = 0
            while cur_p is not None and safety_c < 30:
                safety_c += 1
                cand_path.insert(0, str(cur_p))
                cur_p = prev_map.get(cur_p)
            if len(cand_path) > 1:
                shortest_path = cand_path

        traversal_order = list(visited_nodes_history)
        if node_distances:
            graph_algo = 'dijkstra'
        elif active_queue or 'bfs' in user_source.lower():
            graph_algo = 'bfs'
        elif active_stack or 'dfs' in user_source.lower():
            graph_algo = 'dfs'
        elif 'add_edge' in user_source or 'add_node' in user_source:
            graph_algo = 'creation'
        else:
            graph_algo = 'traversal'

    elif tree_snap is not None:
        structure_type = 'tree'
        active_data = tree_snap
        active_node = tree_snap["activeNodeId"]
    elif ll_snap is not None:
        structure_type = 'linkedlist'
        active_data = ll_snap
        active_node = ll_snap["activeNodeId"]
    elif ht_snap is not None:
        structure_type = 'hashtable'
        active_data = ht_snap
    elif heap_snap is not None:
        structure_type = 'heap'
        active_data = heap_snap
        for pk in ('i', 'idx', 'parent', 'left', 'right', 'smallest', 'largest', 'child'):
            if pk in scope_objs and isinstance(scope_objs[pk], int) and not isinstance(scope_objs[pk], bool):
                if 0 <= scope_objs[pk] < len(heap_snap["array"]):
                    if scope_objs[pk] not in active_indices:
                        active_indices.append(scope_objs[pk])
    elif 'stack' in scope_objs and isinstance(scope_objs['stack'], list):
        structure_type = 'stack'
        active_data = list(curr_vars['stack'])
        pointers['top'] = max(0, len(active_data) - 1)
    elif queue_var_key is not None:
        structure_type = 'queue'
        active_data = list(curr_vars[queue_var_key])
        if 'front' not in pointers:
            pointers['front'] = 0
        if 'rear' not in pointers:
            pointers['rear'] = max(0, len(active_data) - 1)
    else:
        # Smart resolution of 2D matrix or 1D array variable:
        # 1. Exclude helper lists like visited/path/traversal
        ignored_list_names = ('visited', 'path', 'traversal', 'unvisited', 'seen', 'order', 'in_order', 'pre_order', 'post_order', 'level_order')
        candidate_lists = [k for k, v in scope_objs.items() if isinstance(v, list) and k not in ignored_list_names]
        arr_var_name = None

        # Priority A: A list variable that was just created or updated on this exact step
        for ck in (container_updated + created_vars + updated_vars):
            if ck in candidate_lists and (len(scope_objs[ck]) > 0 or len(candidate_lists) == 1):
                arr_var_name = ck
                break

        # Priority B: A list variable explicitly referenced on the current source line (e.g. print(sorted_arr) or return merged)
        if arr_var_name is None and line_code:
            import re
            for ck in candidate_lists:
                if re.search(r'\\b' + re.escape(ck) + r'\\b', line_code):
                    if len(scope_objs[ck]) > 0 or len(candidate_lists) == 1:
                        arr_var_name = ck
                        break

        # Priority C: Inside a function call, prefer active local list variables (merged, result, arr, a, nums, left, right)
        if arr_var_name is None and local_clean:
            for lk in ('merged', 'result', 'res', 'arr', 'a', 'nums', 'numbers', 'data', 'left', 'right'):
                if lk in local_clean and isinstance(local_clean[lk], list) and len(local_clean[lk]) > 0:
                    arr_var_name = lk
                    break
            if arr_var_name is None:
                for lk, lv in local_clean.items():
                    if isinstance(lv, list) and lk not in ignored_list_names and len(lv) > 0:
                        arr_var_name = lk
                        break

        # Priority D: At module level (or fallback), if a computed result list exists and is non-empty, prefer it over raw input
        if arr_var_name is None:
            for rk in ('sorted_arr', 'sorted_list', 'sorted_nums', 'merged', 'result', 'output', 'res'):
                if rk in candidate_lists and len(scope_objs[rk]) > 0:
                    arr_var_name = rk
                    break

        # Priority E: Standard primary array variable names or first candidate list
        if arr_var_name is None and candidate_lists:
            for pk in ('arr', 'numbers', 'nums', 'data', 'items', 'values', 'matrix', 'grid', 'board'):
                if pk in candidate_lists:
                    arr_var_name = pk
                    break
            if arr_var_name is None:
                arr_var_name = candidate_lists[0]

        if arr_var_name is not None:
            raw_list = scope_objs[arr_var_name]
            if len(raw_list) > 0 and all(isinstance(r, list) for r in raw_list):
                structure_type = 'matrix'
                active_data = {
                    "matrix": curr_vars[arr_var_name],
                    "name": arr_var_name,
                    "activeRow": scope_objs.get('r', scope_objs.get('row', scope_objs.get('i'))),
                    "activeCol": scope_objs.get('c', scope_objs.get('col', scope_objs.get('j')))
                }
            else:
                if 'binary_search' in user_source or ('low' in pointers and 'high' in pointers and 'mid' in pointers):
                    structure_type = 'binarysearch'
                elif 'merge_sort' in user_source:
                    structure_type = 'mergesort'
                else:
                    structure_type = 'array'
                active_data = curr_vars[arr_var_name]
                active_indices = evaluate_ast_indices(line_code, scope_objs, arr_var_name)
                if not active_indices:
                    for alt_k in candidate_lists:
                        alt_idx = evaluate_ast_indices(line_code, scope_objs, alt_k)
                        if alt_idx:
                            active_indices = alt_idx
                            break

    event_type = "VARIABLE_UPDATE"
    active_var = arr_var_name
    active_val = None
    looking_at = f"Line {line_no}: {line_code}"
    what_am_i_doing = f"Execute: {line_code}"
    what_changed = "Program state advanced"

    if created_vars and not container_updated:
        vname = created_vars[0]
        val = curr_vars[vname]
        active_var = vname
        active_val = val
        looking_at = f"{vname}"
        if structure_type == 'linkedlist' and is_linked_node(scope_objs.get(vname)):
            node_addr = get_obj_addr(scope_objs[vname])
            prev_addrs = [pn["address"] for pn in (prev_ll.get("nodes", []) if prev_ll else [])]
            if node_addr in prev_addrs:
                event_type = "POINTER_SET"
                what_am_i_doing = f"Set pointer {vname} to node({get_node_val(scope_objs[vname])})"
                what_changed = f"Pointer {vname} -> node({get_node_val(scope_objs[vname])}) at {node_addr}"
            else:
                event_type = "NODE_CREATE"
                what_am_i_doing = f"Allocate linked list node {vname} with value {get_node_val(scope_objs[vname])}"
                what_changed = f"Created node({get_node_val(scope_objs[vname])}) at {node_addr}"
        elif structure_type == 'tree' and is_tree_node(scope_objs.get(vname)):
            node_addr = get_obj_addr(scope_objs[vname])
            prev_taddrs = [pn["address"] for pn in (prev_tree.get("nodes", []) if prev_tree else [])]
            if node_addr in prev_taddrs:
                event_type = "POINTER_SET"
                what_am_i_doing = f"Set pointer {vname} to tree node({get_node_val(scope_objs[vname])})"
                what_changed = f"Pointer {vname} -> node({get_node_val(scope_objs[vname])})"
            else:
                event_type = "NODE_CREATE"
                what_am_i_doing = f"Allocate tree node {vname} with value {get_node_val(scope_objs[vname])}"
                what_changed = f"Created tree node({get_node_val(scope_objs[vname])})"
        elif isinstance(val, list):
            event_type = "ARRAY_CREATE"
            what_am_i_doing = f"Create list {vname} = {val}"
            what_changed = f"Allocated {len(val)} elements in {vname}"
            if structure_type in ('array', 'binarysearch', 'mergesort'):
                active_indices = list(range(len(val)))
        elif isinstance(val, dict):
            event_type = "DICTIONARY_CREATE"
            what_am_i_doing = f"Create dictionary {vname}"
            what_changed = f"{vname} initialized with {len(val)} keys"
        else:
            event_type = "VARIABLE_CREATE"
            what_am_i_doing = f"Create variable {vname} = {val}"
            what_changed = f"{vname} = {val}"
    elif updated_vars:
        vname = container_updated[0] if container_updated else updated_vars[0]
        old_val = prev_v[vname]
        new_val = curr_vars[vname]
        active_var = vname
        active_val = new_val
        looking_at = f"{vname}"

        if isinstance(old_val, list) and isinstance(new_val, list):
            if len(new_val) > len(old_val):
                # Find inserted index
                ins_idx = len(new_val) - 1
                for idx_c in range(len(old_val)):
                    if old_val[idx_c] != new_val[idx_c]:
                        ins_idx = idx_c
                        break
                ins_val = new_val[ins_idx]
                active_indices = [ins_idx]
                if vname.lower() == 'stack':
                    event_type = "STACK_PUSH"
                    what_am_i_doing = f"Push {ins_val} onto top of stack"
                    what_changed = f"Stack top is now {ins_val} (size: {len(new_val)})"
                elif vname.lower() in ('queue', 'q'):
                    event_type = "QUEUE_ENQUEUE"
                    what_am_i_doing = f"Enqueue {ins_val} at rear of queue"
                    what_changed = f"Added {ins_val} to rear (size: {len(new_val)})"
                elif structure_type == 'heap':
                    event_type = "HEAP_INSERT"
                    what_am_i_doing = f"Insert {ins_val} into heap and sift up"
                    what_changed = f"Heap updated: {new_val}"
                else:
                    event_type = "INSERT"
                    what_am_i_doing = f"Insert {ins_val} at index {ins_idx} of {vname}"
                    what_changed = f"{vname}[{ins_idx}] = {ins_val} (length: {len(old_val)} -> {len(new_val)})"
            elif len(new_val) < len(old_val):
                # Find removed index
                rem_idx = len(old_val) - 1
                for idx_c in range(len(new_val)):
                    if old_val[idx_c] != new_val[idx_c]:
                        rem_idx = idx_c
                        break
                rem_val = old_val[rem_idx]
                active_indices = [max(0, min(len(new_val) - 1, rem_idx))] if new_val else []
                if vname.lower() == 'stack':
                    event_type = "STACK_POP"
                    what_am_i_doing = f"Pop top element {rem_val} from stack"
                    what_changed = f"Removed {rem_val}; remaining stack: {new_val}"
                elif vname.lower() in ('queue', 'q'):
                    event_type = "QUEUE_DEQUEUE"
                    what_am_i_doing = f"Dequeue front element {rem_val} from queue"
                    what_changed = f"Removed {rem_val} from front; remaining: {new_val}"
                elif structure_type == 'heap':
                    event_type = "HEAP_EXTRACT"
                    what_am_i_doing = f"Extract root {rem_val} from heap and heapify"
                    what_changed = f"Heap updated: {new_val}"
                else:
                    event_type = "DELETE"
                    what_am_i_doing = f"Remove element {rem_val} at index {rem_idx} from {vname}"
                    what_changed = f"Removed {rem_val} (length: {len(old_val)} -> {len(new_val)})"
            else:
                # Same length: check changed indices (swap vs single update)
                diff_indices = [idx_c for idx_c in range(len(new_val)) if old_val[idx_c] != new_val[idx_c]]
                active_indices = diff_indices
                if len(diff_indices) == 2 and old_val[diff_indices[0]] == new_val[diff_indices[1]] and old_val[diff_indices[1]] == new_val[diff_indices[0]]:
                    i_a, i_b = diff_indices[0], diff_indices[1]
                    event_type = "SWAP"
                    what_am_i_doing = f"Swap {vname}[{i_a}] ({old_val[i_a]}) and {vname}[{i_b}] ({old_val[i_b]})"
                    what_changed = f"Swapped index {i_a} and {i_b}: {new_val}"
                elif len(diff_indices) == 1:
                    u_idx = diff_indices[0]
                    event_type = "ARRAY_UPDATE"
                    what_am_i_doing = f"Update {vname}[{u_idx}] from {old_val[u_idx]} to {new_val[u_idx]}"
                    what_changed = f"{vname}[{u_idx}] = {new_val[u_idx]}"
                else:
                    event_type = "ARRAY_UPDATE"
                    what_am_i_doing = f"Update elements in {vname}"
                    what_changed = f"{vname} = {new_val}"
        elif isinstance(old_val, dict) and isinstance(new_val, dict) and old_val.get("_type") in ("LinkedListNode", "TreeNode"):
            lhs_part = line_code.split('=')[0].strip() if '=' in line_code else ''
            if '.next' in lhs_part or '.prev' in lhs_part:
                event_type = "POINTER_RECONNECT" if "del" in user_source else "LINK_CREATE"
                what_am_i_doing = f"Update pointer connection: {line_code}"
                what_changed = f"Linked pointer updated on {vname}"
            elif '.left' in lhs_part or '.right' in lhs_part:
                is_rot = "rotate" in line_code.lower() or any("rotate" in f["name"].lower() for f in call_stack)
                event_type = "AVL_ROTATE" if is_rot else "LINK_CREATE"
                what_am_i_doing = f"Connect tree child pointer: {line_code}"
                what_changed = f"Updated tree branch on {vname}"
            else:
                is_rot = "rotate" in line_code.lower() or any("rotate" in f["name"].lower() for f in call_stack)
                event_type = "AVL_ROTATE" if is_rot else "NODE_VISIT"
                what_am_i_doing = f"Rebalance / update tree pointer {vname} to node({new_val.get('value')})" if is_rot else f"Advance pointer {vname} to node({new_val.get('value')})"
                what_changed = f"{vname} now points to node({new_val.get('value')}) at {new_val.get('address')}"
        else:
            event_type = "VARIABLE_UPDATE"
            what_am_i_doing = f"Update {vname} = {new_val}"
            what_changed = f"{vname}: {old_val} -> {new_val}"
    elif printed_delta:
        event_type = "PRINT"
        clean_printed = printed_delta.rstrip('\\r\\n')
        if clean_printed == "" and '\\n' in printed_delta:
            what_am_i_doing = "Output line break (newline) to console"
            looking_at = "print()"
            what_changed = "stdout: newline"
            active_val = "newline"
        else:
            what_am_i_doing = f"Output to console: {clean_printed}"
            looking_at = "print()"
            what_changed = f"stdout: {clean_printed}"
            active_val = clean_printed
    elif ll_changed and ll_snap is not None:
        prev_nodes = prev_ll.get("nodes", []) if prev_ll else []
        curr_nodes = ll_snap.get("nodes", [])
        if len(curr_nodes) > len(prev_nodes):
            new_n = curr_nodes[-1]
            for cn in curr_nodes:
                if cn["id"] not in [pn["id"] for pn in prev_nodes]:
                    new_n = cn
                    break
            active_node = new_n["id"]
            ll_snap["activeNodeId"] = active_node
            event_type = "NODE_CREATE" if len(prev_nodes) == 0 else "LINK_CREATE"
            what_am_i_doing = f"Create and link node({new_n['value']}) at {new_n['address']}"
            what_changed = f"Linked list now has {len(curr_nodes)} nodes: {[n['value'] for n in curr_nodes]}"
        elif len(curr_nodes) < len(prev_nodes):
            rem_n = prev_nodes[-1]
            for pn in prev_nodes:
                if pn["id"] not in [cn["id"] for cn in curr_nodes]:
                    rem_n = pn
                    break
            event_type = "NODE_DELETE"
            what_am_i_doing = f"Remove / unlink node({rem_n['value']}) from linked list"
            what_changed = f"Node({rem_n['value']}) removed; remaining: {[n['value'] for n in curr_nodes]}"
        else:
            event_type = "POINTER_RECONNECT" if (".next" in line_code or ".prev" in line_code) else "NODE_VISIT"
            what_am_i_doing = f"Update linked list pointer: {line_code}"
            what_changed = f"Updated pointer connections in linked list"
    elif tree_changed and tree_snap is not None:
        prev_tnodes = prev_tree.get("nodes", []) if prev_tree else []
        curr_tnodes = tree_snap.get("nodes", [])
        if len(curr_tnodes) > len(prev_tnodes):
            new_tn = curr_tnodes[-1]
            for cn in curr_tnodes:
                if cn["id"] not in [pn["id"] for pn in prev_tnodes]:
                    new_tn = cn
                    break
            active_node = new_tn["id"]
            tree_snap["activeNodeId"] = active_node
            event_type = "NODE_CREATE" if len(prev_tnodes) == 0 else "LINK_CREATE"
            what_am_i_doing = f"Insert tree node({new_tn['value']}) into tree"
            what_changed = f"Tree now has {len(curr_tnodes)} nodes"
        elif len(curr_tnodes) < len(prev_tnodes):
            event_type = "NODE_DELETE"
            what_am_i_doing = f"Delete node from tree: {line_code}"
            what_changed = f"Tree now has {len(curr_tnodes)} nodes"
        else:
            event_type = "AVL_ROTATE" if "rotate" in line_code.lower() else "NODE_VISIT"
            what_am_i_doing = f"Update tree structure / pointer: {line_code}"
            what_changed = f"Tree pointers updated"
    elif "if " in line_code or "elif " in line_code or "while " in line_code:
        if active_indices and structure_type in ('array', 'binarysearch', 'mergesort', 'heap'):
            event_type = "COMPARE"
            what_am_i_doing = f"Compare elements at indices {active_indices}: {line_code}"
            looking_at = f"Indices {active_indices}"
            what_changed = f"Evaluated comparison on {active_indices}"
        else:
            event_type = "CONDITION_CHECK"
            what_am_i_doing = f"Check condition: {line_code}"
            looking_at = line_code
            what_changed = "Condition evaluated"
    elif "for " in line_code:
        event_type = "LOOP_ITERATION"
        what_am_i_doing = f"Loop step: {line_code}"
        looking_at = "Loop header"
        what_changed = "Advanced loop variable"
    elif "return " in line_code:
        event_type = "RETURN"
        what_am_i_doing = f"Return from function: {line_code}"
        looking_at = line_code
        what_changed = "Returned value to caller"

    if structure_type == 'graph':
        if 'pop(0)' in line_code or 'popleft()' in line_code:
            event_type = "GRAPH_BFS_DEQUEUE"
            graph_op = "dequeue"
        elif 'queue.append' in line_code or 'q.append' in line_code:
            event_type = "GRAPH_BFS_ENQUEUE"
            graph_op = "enqueue"
        elif 'visited' in line_code and ('append' in line_code or 'add' in line_code):
            event_type = "GRAPH_VISIT"
            graph_op = "visit_node"
        elif 'distances[' in line_code and '=' in line_code:
            event_type = "GRAPH_RELAX_EDGE"
            graph_op = "relax"
        elif active_edge:
            event_type = "GRAPH_EDGE_TRAVERSE"
            graph_op = "traverse_edge"

    # Build concise summary of current variables
    var_summary_items = []
    for k, v in list(curr_vars.items())[:5]:
        if isinstance(v, dict) and v.get("_type") in ("LinkedListNode", "TreeNode"):
            var_summary_items.append(f"{k}=Node({v.get('value')})")
        else:
            var_summary_items.append(f"{k}={v}")
    what_do_i_have = f"Variables: {', '.join(var_summary_items)}" if var_summary_items else "Initial scope"

    step_counter += 1
    trace_steps.append({
        "stepIndex": step_counter - 1,
        "line": line_no,
        "lineCode": line_code,
        "eventType": event_type,
        "variable": active_var,
        "value": active_val,
        "variables": curr_vars,
        "memory": mem_snapshot,
        "stdout": current_stdout,
        "stdoutDelta": printed_delta,
        "structureType": structure_type,
        "activeData": active_data,
        "activeIndices": active_indices,
        "pointers": pointers,
        "activeNode": active_node,
        "activeEdge": active_edge,
        "activeQueue": active_queue,
        "activeStack": active_stack,
        "shortestPath": shortest_path,
        "nodeDistances": node_distances,
        "traversalOrder": traversal_order,
        "graphAlgorithm": graph_algo,
        "graphOperation": graph_op,
        "callStack": [f.get('name') for f in call_stack],
        "callDepth": len(call_stack),
        "visitedNodes": list(visited_nodes_history),
        "whatDoIHave": what_do_i_have,
        "lookingAt": looking_at,
        "whatAmIDoing": what_am_i_doing,
        "whatChanged": what_changed
    })
    pending_step = None

def tracer(frame, event, arg):
    global step_counter, pending_step, call_stack, trace_truncated, user_function_calls
    if step_counter >= max_steps:
        # Step cap reached: the program keeps running untraced, so stdout stays complete,
        # but every trace-derived metric from here on is partial. Flag it explicitly.
        trace_truncated = True
        sys.settrace(None)
        return None

    co = frame.f_code
    if co.co_filename != '<user_code>':
        return tracer

    line_no = frame.f_lineno
    line_code = get_line_code(line_no)

    if event == 'call':
        func_name = co.co_name
        # Skip tracing inside class definitions, comprehensions, lambdas, or simple node __init__
        if (func_name.startswith('<') and func_name != '<module>') or func_name == '__init__':
            return None
        if line_code.startswith('class '):
            return None
        if func_name != '<module>':
            user_function_calls += 1
            if frame.f_back and frame.f_back.f_code.co_filename == '<user_code>':
                commit_pending_step(frame.f_back)
            call_args = {k: serialize_val(v) for k, v in frame.f_locals.items() if not k.startswith('_')}
            call_stack.append({'name': func_name, 'args': call_args, 'line': line_no, 'frame': frame})
        return tracer

    elif event == 'return':
        func_name = co.co_name
        commit_pending_step(frame)
        if func_name != '<module>' and not func_name.startswith('<') and call_stack:
            call_stack.pop()
        return tracer

    elif event == 'line':
        commit_pending_step(frame)
        scope_objs = get_combined_scope(frame)
        g_clean = {k: v for k, v in glob_env.items() if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type))}
        l_clean = {k: v for k, v in frame.f_locals.items() if not k.startswith('_') and not isinstance(v, (types.ModuleType, types.FunctionType, type))} if frame.f_code.co_name != '<module>' else {}
        curr_vars = {k: serialize_val(v) for k, v in scope_objs.items()}
        pending_step = {
            'line': line_no,
            'lineCode': line_code,
            'prevVars': curr_vars,
            'prevLL': extract_linked_list_snapshot(scope_objs, set(), g_clean, l_clean),
            'prevTree': extract_tree_snapshot(scope_objs, g_clean, l_clean)
        }

    return tracer

if stdin_data:
    sys.stdin = io.StringIO(stdin_data)

sys.stdout = stdout_capture
sys.stderr = stderr_capture

error_info = None
execution_success = True
exit_code = 0
glob_env = {"__name__": "__main__"}

try:
    compiled = compile(user_source, '<user_code>', 'exec')
    sys.settrace(tracer)
    exec(compiled, glob_env)
    sys.settrace(None)
    commit_pending_step(None)
except SyntaxError as se:
    sys.settrace(None)
    execution_success = False
    exit_code = 1
    formatted_tb = traceback.format_exc()
    error_line = se.lineno or 1
    line_snippet = get_line_code(error_line)
    error_info = {
        "line": error_line,
        "type": "SyntaxError",
        "what": f"{se.msg} at line {error_line}",
        "why": f"Python syntax error at line {error_line}: {se.msg}",
        "howToFix": f"Check line {error_line} ('{line_snippet}') for missing colons, unmatched quotes, or parentheses.",
        "traceback": formatted_tb
    }
except EOFError as ee:
    sys.settrace(None)
    execution_success = False
    exit_code = 1
    formatted_tb = traceback.format_exc()
    error_info = {
        "line": pending_step['line'] if pending_step else 1,
        "type": "EOFError",
        "what": "input() was called but no standard input (stdin) was provided.",
        "why": "The program requested user input using input(), but stdin was empty or exhausted.",
        "howToFix": "Open the STDIN drawer in the editor, enter the input lines, and click Run Code again.",
        "traceback": formatted_tb
    }
except Exception as e:
    sys.settrace(None)
    commit_pending_step(None)
    execution_success = False
    exit_code = 1
    cl, exc, tb = sys.exc_info()
    formatted_tb = traceback.format_exc()

    error_line = pending_step['line'] if pending_step else 1
    for frame_summary in traceback.extract_tb(tb):
        if frame_summary.filename == '<user_code>':
            error_line = frame_summary.lineno

    error_type = exc.__class__.__name__
    error_msg = str(exc)
    line_snippet = get_line_code(error_line)

    error_info = {
        "line": error_line,
        "type": error_type,
        "what": error_msg or error_type,
        "why": f"Python raised {error_type} at line {error_line}: {error_msg}",
        "howToFix": f"Inspect line {error_line} ('{line_snippet}') and verify variable types, bounds, and keys.",
        "traceback": formatted_tb
    }
finally:
    sys.settrace(None)
    sys.stdout = original_stdout
    sys.stderr = original_stderr

captured_stdout = stdout_capture.getvalue()
captured_stderr = stderr_capture.getvalue()

final_scope = get_combined_scope(None)
final_vars = {k: serialize_val(v) for k, v in final_scope.items()}
final_memory = extract_memory_snapshot([], glob_env, None)

# Determine overall primary structure from trace steps
detected_structure = 'none'
graph_data = None
array_data = None
pattern_lines = []

# Priority order from trace steps
for st in reversed(trace_steps):
    st_type = st.get("structureType", "none")
    if st_type not in ("none", None):
        detected_structure = st_type
        if st_type == "graph":
            graph_data = st.get("activeData")
        elif st_type in ("array", "binarysearch", "mergesort"):
            array_data = st.get("activeData")
        break

if detected_structure == 'none' and any(st.get("callDepth", 0) > 1 for st in trace_steps):
    detected_structure = 'recursion'

def is_pattern_output(stdout_text, src_code):
    if not stdout_text or not stdout_text.strip():
        return False
    norm = stdout_text.replace('\\r\\n', '\\n')
    raw_lines = norm.split('\\n')
    if norm.endswith('\\n'):
        raw_lines = raw_lines[:-1]
    non_empty = [l for l in raw_lines if l.strip()]
    if not non_empty:
        return False

    prose_words = {
        'sum', 'result', 'iteration', 'loop', 'value', 'total', 'length',
        'original', 'string', 'palindrome', 'true', 'false', 'none',
        'error', 'index', 'found', 'target', 'visiting', 'visited', 'node',
        'array', 'sorted', 'unsorted', 'swapped', 'inserted', 'call',
        'return', 'before', 'after', 'product', 'difference', 'quotient',
        'hello', 'world', 'answer', 'output', 'count', 'step', 'checking'
    }
    import re
    for line in non_empty:
        # Exclude prose key-value labels like "Sum: 30" or "A + B = 300" or raw Python list prints "[1, 2, 3]"
        if ':' in line or '[' in line or ']' in line:
            return False
        if '=' in line and any(c.isalnum() for c in line):
            return False
        words = re.findall(r'[a-zA-Z]{3,}', line.lower())
        for w in words:
            if w in prose_words:
                return False
            # A normal English prose word has multiple distinct letters (unlike pattern rows 'AAA', 'ABC', 'ABCDE')
            if len(w) >= 4 and len(set(w)) >= 3 and w not in ('abcd', 'abcde', 'abcdef', 'dcba', 'edcba', 'fedcba'):
                return False

    if len(non_empty) >= 2:
        return True

    # Single-line output is a pattern only if it contains pattern glyphs or string multiplication in print()
    single = non_empty[0]
    if any(ch in single for ch in ('*', '#', '@', '$', '•', '◆', '▲', '■', '★')):
        return True
    if 'print(' in src_code and '*' in src_code and len(single.strip()) >= 2:
        return True
    return False

can_override_to_pattern = (
    detected_structure == 'none' or (
        detected_structure == 'array' and
        all(
            not isinstance(v, list) or (len(v) > 0 and all(isinstance(x, str) and len(x) == 1 for x in v))
            for v in final_scope.values()
        )
    )
)

if captured_stdout and can_override_to_pattern:
    if is_pattern_output(captured_stdout, user_source):
        detected_structure = 'pattern'
        norm_out = captured_stdout.replace('\\r\\n', '\\n')
        raw_p_lines = norm_out.split('\\n')
        if norm_out.endswith('\\n'):
            raw_p_lines = raw_p_lines[:-1]
        pattern_lines = raw_p_lines
        for st in trace_steps:
            if st.get("structureType") in ("none", "array", None):
                st["structureType"] = "pattern"
                st["activeData"] = st.get("stdout", "")

# Ensure last step has full captured_stdout
if trace_steps:
    trace_steps[-1]["stdout"] = captured_stdout

output_meta = {
    "executionId": execution_id,
    "success": execution_success,
    "stdout": captured_stdout,
    "stderr": captured_stderr if not error_info else (error_info.get("traceback") or captured_stderr),
    "exitCode": exit_code,
    "error": error_info,
    "variables": final_vars,
    "finalMemory": final_memory,
    "trace": trace_steps,
    "detectedStructure": detected_structure,
    "graphData": graph_data,
    "arrayData": array_data,
    "patternLines": pattern_lines,
    "traceTruncated": trace_truncated,
    "maxSteps": max_steps,
    "userFunctionCalls": user_function_calls
}

print(json.dumps(output_meta))
`;
}
