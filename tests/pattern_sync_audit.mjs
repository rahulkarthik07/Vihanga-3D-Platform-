// Automated Verification Suite for 3D Pattern Visualization & Console Output Synchronization
const API_URL = 'http://localhost:3000/api/execute';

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

// Exact mirror of src/visualization/patternEngine.ts for Node verification
function buildPatternGridFromStdout(stdout, stdoutDelta = '') {
  const normalizedStdout = (stdout || '').replace(/\r\n/g, '\n');
  const normalizedDelta = (stdoutDelta || '').replace(/\r\n/g, '\n');
  const cellPitchX = 1.45;
  const cellPitchY = 1.45;

  if (normalizedStdout.length === 0) {
    return {
      rows: [],
      visibleBlocks: [],
      maxVisualCols: 0,
      totalRows: 0,
      hasTrailingNewline: false,
      originX: 0,
      originY: 0,
      cellPitchX,
      cellPitchY,
      reconstructedStdout: '',
      isVerified: true
    };
  }

  const hasTrailingNewline = normalizedStdout.endsWith('\n');
  const rawSplit = normalizedStdout.split('\n');
  const lineStrings = hasTrailingNewline ? rawSplit.slice(0, -1) : rawSplit;

  const deltaStartOffset =
    normalizedDelta.length > 0 && normalizedStdout.endsWith(normalizedDelta)
      ? normalizedStdout.length - normalizedDelta.length
      : normalizedStdout.length;

  let maxVisualCols = 0;
  for (let r = 0; r < lineStrings.length; r++) {
    const line = lineStrings[r];
    let vCol = 0;
    for (let c = 0; c < line.length; c++) {
      vCol += line[c] === '\t' ? 4 - (vCol % 4) : 1;
    }
    if (vCol > maxVisualCols) maxVisualCols = vCol;
  }

  const totalRows = lineStrings.length;
  const effectiveCols = Math.max(1, maxVisualCols);
  const effectiveRows = Math.max(1, totalRows);

  const originX = Number((-((effectiveCols - 1) * cellPitchX) / 2).toFixed(4));
  const originY = Number((((effectiveRows - 1) * cellPitchY) / 2).toFixed(4));

  const rows = [];
  const visibleBlocks = [];
  let globalCharOffset = 0;

  for (let r = 0; r < lineStrings.length; r++) {
    const line = lineStrings[r];
    const rowWorldY = Number((originY - r * cellPitchY).toFixed(4));
    const rowCells = [];
    let vCol = 0;

    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      const isWhitespace = ch === ' ' || ch === '\t';
      const colSpan = ch === '\t' ? 4 - (vCol % 4) : 1;
      const worldX = Number((originX + vCol * cellPitchX).toFixed(4));
      const isNewInStep = globalCharOffset >= deltaStartOffset;

      const cell = {
        row: r,
        col: c,
        visualCol: vCol,
        colSpan,
        char: ch,
        isWhitespace,
        isNewInStep,
        worldX,
        worldY: rowWorldY,
        worldZ: 0
      };
      rowCells.push(cell);
      if (!isWhitespace) visibleBlocks.push(cell);
      vCol += colSpan;
      globalCharOffset += 1;
    }

    if (r < lineStrings.length - 1 || hasTrailingNewline) {
      globalCharOffset += 1;
    }

    rows.push({
      rowIndex: r,
      rawText: line,
      isBlankLine: line.length === 0,
      cells: rowCells,
      worldY: rowWorldY
    });
  }

  const reconstructedLines = rows.map(row => {
    const sorted = [...row.cells].sort((a, b) => a.worldX - b.worldX);
    return sorted.map(c => c.char).join('');
  });
  const reconstructedStdout = reconstructedLines.join('\n') + (hasTrailingNewline ? '\n' : '');

  const actualVisible = Array.from(normalizedStdout).filter(ch => ch !== ' ' && ch !== '\t' && ch !== '\n');
  const blockChars = visibleBlocks.map(b => b.char);

  let positionsValid = true;
  const occupied = new Set();
  for (const b of visibleBlocks) {
    const recCol = Math.round((b.worldX - originX) / cellPitchX);
    const recRow = Math.round((originY - b.worldY) / cellPitchY);
    if (recCol !== b.visualCol || recRow !== b.row) {
      positionsValid = false;
      break;
    }
    const key = `${recRow}:${recCol}`;
    if (occupied.has(key)) {
      positionsValid = false;
      break;
    }
    occupied.add(key);
  }

  const isVerified =
    reconstructedStdout === normalizedStdout &&
    rows.length === lineStrings.length &&
    visibleBlocks.length === actualVisible.length &&
    blockChars.join('') === actualVisible.join('') &&
    positionsValid;

  return {
    rows,
    visibleBlocks,
    maxVisualCols,
    totalRows,
    hasTrailingNewline,
    originX,
    originY,
    cellPitchX,
    cellPitchY,
    reconstructedStdout,
    isVerified
  };
}

const PATTERN_TESTS = [
  {
    name: '1. Increasing Star Pattern (for i in range(1, 6): print("* " * i))',
    code: `for i in range(1, 6):\n    print("* " * i)`,
    expectedStructure: 'pattern',
    expectedRows: 5,
    expectedVisibleBlocks: 15,
    checkAlignment: (grid) => {
      // Every row must start at visualCol === 0 (left-aligned, NOT centered!)
      return grid.rows.every((r, idx) => {
        const vis = r.cells.filter(c => !c.isWhitespace);
        return vis.length === idx + 1 && vis[0].visualCol === 0 && vis[0].worldX === grid.originX;
      });
    }
  },
  {
    name: '2. Decreasing Star Pattern (for i in range(5, 0, -1): print("*" * i))',
    code: `for i in range(5, 0, -1):\n    print("*" * i)`,
    expectedStructure: 'pattern',
    expectedRows: 5,
    expectedVisibleBlocks: 15,
    checkAlignment: (grid) => {
      return grid.rows.every((r, idx) => {
        const vis = r.cells.filter(c => !c.isWhitespace);
        return vis.length === 5 - idx && vis[0].visualCol === 0;
      });
    }
  },
  {
    name: '3. Right-Aligned Star Pattern (Leading Spaces Preserved)',
    code: `for i in range(1, 6):\n    print(" " * (5 - i) + "*" * i)`,
    expectedStructure: 'pattern',
    expectedRows: 5,
    expectedVisibleBlocks: 15,
    checkAlignment: (grid) => {
      // First visible star on row r must be at visualCol === 4 - r, and last at visualCol === 4
      return grid.rows.every((r, idx) => {
        const vis = r.cells.filter(c => !c.isWhitespace);
        return vis[0].visualCol === 4 - idx && vis[vis.length - 1].visualCol === 4;
      });
    }
  },
  {
    name: '4. Centered Pyramid Pattern',
    code: `n = 5\nfor i in range(1, n + 1):\n    print(" " * (n - i) + "* " * i)`,
    expectedStructure: 'pattern',
    expectedRows: 5,
    expectedVisibleBlocks: 15,
    checkAlignment: (grid) => {
      // Row 0 apex star is at visualCol === 4; Row 4 first star is at visualCol === 0
      const r0Vis = grid.rows[0].cells.filter(c => !c.isWhitespace);
      const r4Vis = grid.rows[4].cells.filter(c => !c.isWhitespace);
      return r0Vis[0].visualCol === 4 && r4Vis[0].visualCol === 0 && r4Vis[4].visualCol === 8;
    }
  },
  {
    name: '5. Inverted Pyramid Pattern',
    code: `n = 5\nfor i in range(n, 0, -1):\n    print(" " * (n - i) + "* " * i)`,
    expectedStructure: 'pattern',
    expectedRows: 5,
    expectedVisibleBlocks: 15,
    checkAlignment: (grid) => {
      const r0Vis = grid.rows[0].cells.filter(c => !c.isWhitespace);
      const r4Vis = grid.rows[4].cells.filter(c => !c.isWhitespace);
      return r0Vis[0].visualCol === 0 && r4Vis[0].visualCol === 4;
    }
  },
  {
    name: '6. Number Triangle (Nested Loops with end=" ")',
    code: `for i in range(1, 5):\n    for j in range(1, i + 1):\n        print(j, end=" ")\n    print()`,
    expectedStructure: 'pattern',
    expectedRows: 4,
    expectedVisibleBlocks: 10,
    checkAlignment: (grid) => grid.visibleBlocks.map(b => b.char).join('') === '1121231234'
  },
  {
    name: '7. Alphabet Pattern',
    code: `for i in range(5):\n    print((chr(65 + i) + " ") * (i + 1))`,
    expectedStructure: 'pattern',
    expectedRows: 5,
    expectedVisibleBlocks: 15,
    checkAlignment: (grid) => grid.visibleBlocks.map(b => b.char).join('') === 'ABBCCCDDDDEEEEE'
  },
  {
    name: '8. Custom Characters and Symbols (@, #, $)',
    code: `symbols = ["@", "#", "$", "@"]\nfor i, s in enumerate(symbols, 1):\n    print((s + " ") * i)`,
    expectedStructure: 'pattern',
    expectedRows: 4,
    expectedVisibleBlocks: 10,
    checkAlignment: (grid) => grid.visibleBlocks.map(b => b.char).join('') === '@##$$$@@@@'
  },
  {
    name: '9. Multiple Print Statements & Custom Separators (sep="-")',
    code: `print("1", "2", "3", sep="-")\nprint("4", "5", "6", sep="-")\nprint("7", "8", "9", sep="-")`,
    expectedStructure: 'pattern',
    expectedRows: 3,
    expectedVisibleBlocks: 15,
    checkAlignment: (grid) => grid.rows[0].rawText === '1-2-3' && grid.rows[2].rawText === '7-8-9'
  },
  {
    name: '10. Spaces, Tabs (\\t), and Blank Lines Preserved',
    code: `print("  *")\nprint()\nprint("\\t# #")\nprint()\nprint("* * *")`,
    expectedStructure: 'pattern',
    expectedRows: 5,
    expectedVisibleBlocks: 6,
    checkAlignment: (grid) =>
      grid.rows[1].isBlankLine === true &&
      grid.rows[3].isBlankLine === true &&
      grid.rows[2].cells[1].visualCol === 4 // '\t' advanced visualCol to 4!
  },
  {
    name: '11. Normal Calculation Program (Classified as "none", NOT pattern)',
    code: `a = 100\nb = 200\nsum_val = a + b\nproduct = a * b\nprint("A:", a)\nprint("B:", b)\nprint("A + B =", sum_val)\nprint("A * B =", product)`,
    expectedStructure: 'none',
    expectedRows: 4,
    expectedVisibleBlocks: null,
    checkAlignment: () => true
  },
  {
    name: '12. General Loop with Prose Output (Classified as "none", NOT pattern)',
    code: `a = 10\nb = 20\nprint("Sum:", a + b)\nfor i in range(1, 4):\n    print(f"Loop iteration {i}")`,
    expectedStructure: 'none',
    expectedRows: 4,
    expectedVisibleBlocks: null,
    checkAlignment: () => true
  }
];

async function main() {
  console.log('=== VIHANGA 3D PATTERN & CONSOLE OUTPUT SYNCHRONIZATION AUDIT ===\n');
  let passed = 0;
  let failed = 0;

  for (const tc of PATTERN_TESTS) {
    const res = await runPython(tc.code, `pat_${Date.now()}`);
    const trace = Array.isArray(res.trace) ? res.trace : [];

    // Verify step-by-step synchronization across every step in the execution timeline
    let allStepsVerified = trace.length > 0;
    for (const st of trace) {
      const stepGrid = buildPatternGridFromStdout(st.stdout || '', st.stdoutDelta || '');
      if (!stepGrid.isVerified) {
        allStepsVerified = false;
        break;
      }
    }

    const finalGrid = buildPatternGridFromStdout(res.stdout || '');
    const structOk = res.detectedStructure === tc.expectedStructure;
    const rowsOk = tc.expectedRows === null || finalGrid.totalRows === tc.expectedRows;
    const blocksOk = tc.expectedVisibleBlocks === null || finalGrid.visibleBlocks.length === tc.expectedVisibleBlocks;
    const alignOk = tc.checkAlignment(finalGrid);

    if (!res.error && structOk && allStepsVerified && finalGrid.isVerified && rowsOk && blocksOk && alignOk) {
      passed++;
      console.log(`PASS: ${tc.name}`);
      console.log(`      detectedStructure="${res.detectedStructure}" | Steps=${trace.length} | Rows=${finalGrid.totalRows} | 3D Blocks=${finalGrid.visibleBlocks.length} | Reconstructed===Stdout: ${finalGrid.isVerified}`);
    } else {
      failed++;
      console.error(`FAIL: ${tc.name}`);
      console.error({
        error: res.error,
        detectedStructure: res.detectedStructure,
        expectedStructure: tc.expectedStructure,
        allStepsVerified,
        finalVerified: finalGrid.isVerified,
        totalRows: finalGrid.totalRows,
        visibleBlocks: finalGrid.visibleBlocks.length,
        alignOk
      });
    }
  }

  console.log(`\n=== SUMMARY: ${passed}/${PATTERN_TESTS.length} PASSED, ${failed} FAILED ===`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
