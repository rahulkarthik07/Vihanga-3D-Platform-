export interface PatternCell3D {
  row: number;          // 0-based row index (top to bottom)
  col: number;          // 0-based character index in the row string
  visualCol: number;    // 0-based column index accounting for tabs (tab = up to 4 cols)
  colSpan: number;      // 1 for normal char/space, 1..4 for '\t'
  char: string;         // Exact character from stdout ('*', '1', 'A', ' ', '\t', etc.)
  isWhitespace: boolean;// true if ' ' or '\t'
  isNewInStep: boolean; // true if printed in the current step's stdoutDelta
  worldX: number;       // Exact 3D world X position
  worldY: number;       // Exact 3D world Y position
  worldZ: number;       // Exact 3D world Z position
}

export interface PatternRowModel {
  rowIndex: number;
  rawText: string;
  isBlankLine: boolean;
  cells: PatternCell3D[];
  visibleBlockCount: number;
  worldY: number;
}

export interface OutputTo3DVerification {
  isVerified: boolean;
  actualStdout: string;
  reconstructedStdout: string;
  totalCharCountActual: number;
  totalCharCountReconstructed: number;
  visibleCharCountActual: number;
  visibleCharCount3D: number;
  rowCountActual: number;
  rowCount3D: number;
  charCountMatches: boolean;
  rowCountMatches: boolean;
  charOrderMatches: boolean;
  whitespaceAndLineBreaksMatch: boolean;
  positionsValid: boolean;
  summary: string;
}

export interface PatternGridModel {
  rows: PatternRowModel[];
  allCells: PatternCell3D[];
  visibleBlocks: PatternCell3D[];
  maxVisualCols: number;
  totalRows: number;
  hasTrailingNewline: boolean;
  cellPitchX: number;
  cellPitchY: number;
  originX: number;
  originY: number;
  verification: OutputTo3DVerification;
}

/**
 * Reconstructs the exact stdout string from the 3D PatternGridModel.
 */
export function reconstructStdoutFromPatternGrid(
  rows: PatternRowModel[],
  hasTrailingNewline: boolean
): string {
  if (rows.length === 0) {
    return '';
  }
  const reconstructedLines = rows.map(row => {
    const sortedCells = [...row.cells].sort((a, b) => a.worldX - b.worldX);
    return sortedCells.map(c => c.char).join('');
  });
  return reconstructedLines.join('\n') + (hasTrailingNewline ? '\n' : '');
}

/**
 * Verifies that:
 * 1. Actual Python stdout
 * 2. Reconstructed visualization output
 * 3. Final 3D element positions
 * all match in character count, row count, character order, whitespace/line breaks, and 3D coordinates.
 */
export function verifyOutputTo3D(
  normalizedActualStdout: string,
  rows: PatternRowModel[],
  visibleBlocks: PatternCell3D[],
  hasTrailingNewline: boolean,
  originX: number,
  originY: number,
  cellPitchX: number,
  cellPitchY: number
): OutputTo3DVerification {
  const reconstructedStdout = reconstructStdoutFromPatternGrid(rows, hasTrailingNewline);

  const rawLines = normalizedActualStdout.length === 0
    ? []
    : (hasTrailingNewline ? normalizedActualStdout.split('\n').slice(0, -1) : normalizedActualStdout.split('\n'));

  const rowCountActual = rawLines.length;
  const rowCount3D = rows.length;
  const rowCountMatches = rowCountActual === rowCount3D;

  const actualVisibleChars: string[] = [];
  for (let i = 0; i < normalizedActualStdout.length; i++) {
    const ch = normalizedActualStdout[i];
    if (ch !== ' ' && ch !== '\t' && ch !== '\n') {
      actualVisibleChars.push(ch);
    }
  }

  const visible3DChars = visibleBlocks.map(b => b.char);

  const totalCharCountActual = normalizedActualStdout.length;
  const totalCharCountReconstructed = reconstructedStdout.length;
  const visibleCharCountActual = actualVisibleChars.length;
  const visibleCharCount3D = visibleBlocks.length;

  const charCountMatches =
    totalCharCountActual === totalCharCountReconstructed &&
    visibleCharCountActual === visibleCharCount3D;

  const charOrderMatches = actualVisibleChars.join('') === visible3DChars.join('');
  const whitespaceAndLineBreaksMatch = reconstructedStdout === normalizedActualStdout;

  // Verify every 3D block's worldX and worldY map back 1-to-1 to its (row, visualCol) with no collisions
  let positionsValid = true;
  const occupiedCoords = new Set<string>();
  for (const block of visibleBlocks) {
    const recoveredCol = Math.round((block.worldX - originX) / cellPitchX);
    const recoveredRow = Math.round((originY - block.worldY) / cellPitchY);
    if (recoveredCol !== block.visualCol || recoveredRow !== block.row) {
      positionsValid = false;
      break;
    }
    const key = `${recoveredRow}:${recoveredCol}`;
    if (occupiedCoords.has(key)) {
      positionsValid = false;
      break;
    }
    occupiedCoords.add(key);
  }

  const isVerified =
    charCountMatches &&
    rowCountMatches &&
    charOrderMatches &&
    whitespaceAndLineBreaksMatch &&
    positionsValid;

  const summary = isVerified
    ? `Verified 100% Sync • ${rowCount3D} Row${rowCount3D === 1 ? '' : 's'} • ${visibleCharCount3D} 3D Block${visibleCharCount3D === 1 ? '' : 's'} • Exact Whitespace & Newlines`
    : `Mismatch Detected: rows(${rowCount3D}/${rowCountActual}), visible(${visibleCharCount3D}/${visibleCharCountActual})`;

  return {
    isVerified,
    actualStdout: normalizedActualStdout,
    reconstructedStdout,
    totalCharCountActual,
    totalCharCountReconstructed,
    visibleCharCountActual,
    visibleCharCount3D,
    rowCountActual,
    rowCount3D,
    charCountMatches,
    rowCountMatches,
    charOrderMatches,
    whitespaceAndLineBreaksMatch,
    positionsValid,
    summary
  };
}

/**
 * Converts actual Python stdout (up to the current execution step) into an exact 3D coordinate grid.
 * Preserves leading spaces, inner spaces, tabs, empty/blank lines, character order, and row/column positions.
 * Never auto-centers left-aligned or right-aligned rows.
 */
export function buildPatternGridFromStdout(
  stdout: string,
  stdoutDelta: string = ''
): PatternGridModel {
  const normalizedStdout = (stdout || '').replace(/\r\n/g, '\n');
  const normalizedDelta = (stdoutDelta || '').replace(/\r\n/g, '\n');

  const cellPitchX = 1.45;
  const cellPitchY = 1.45;

  if (normalizedStdout.length === 0) {
    const verification = verifyOutputTo3D('', [], [], false, 0, 0, cellPitchX, cellPitchY);
    return {
      rows: [],
      allCells: [],
      visibleBlocks: [],
      maxVisualCols: 0,
      totalRows: 0,
      hasTrailingNewline: false,
      cellPitchX,
      cellPitchY,
      originX: 0,
      originY: 0,
      verification
    };
  }

  const hasTrailingNewline = normalizedStdout.endsWith('\n');
  const rawSplit = normalizedStdout.split('\n');
  const lineStrings = hasTrailingNewline ? rawSplit.slice(0, -1) : rawSplit;

  // Determine which character offset in normalizedStdout marks the start of the current step's delta
  const deltaStartOffset =
    normalizedDelta.length > 0 && normalizedStdout.endsWith(normalizedDelta)
      ? normalizedStdout.length - normalizedDelta.length
      : normalizedStdout.length;

  // First pass: calculate maxVisualCols across all rows
  let maxVisualCols = 0;
  for (let r = 0; r < lineStrings.length; r++) {
    const line = lineStrings[r];
    let vCol = 0;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === '\t') {
        const span = 4 - (vCol % 4);
        vCol += span;
      } else {
        vCol += 1;
      }
    }
    if (vCol > maxVisualCols) {
      maxVisualCols = vCol;
    }
  }

  const totalRows = lineStrings.length;
  const effectiveCols = Math.max(1, maxVisualCols);
  const effectiveRows = Math.max(1, totalRows);

  // Single grid-wide origin so Column 0 is aligned at the exact same X coordinate across all rows
  const originX = Number((-((effectiveCols - 1) * cellPitchX) / 2).toFixed(4));
  const originY = Number((((effectiveRows - 1) * cellPitchY) / 2).toFixed(4));

  const rows: PatternRowModel[] = [];
  const allCells: PatternCell3D[] = [];
  const visibleBlocks: PatternCell3D[] = [];

  let globalCharOffset = 0;

  for (let r = 0; r < lineStrings.length; r++) {
    const line = lineStrings[r];
    const rowWorldY = Number((originY - r * cellPitchY).toFixed(4));
    const rowCells: PatternCell3D[] = [];
    let vCol = 0;
    let visibleCount = 0;

    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      const isWhitespace = ch === ' ' || ch === '\t';
      const colSpan = ch === '\t' ? 4 - (vCol % 4) : 1;
      const worldX = Number((originX + vCol * cellPitchX).toFixed(4));
      const isNewInStep = globalCharOffset >= deltaStartOffset;

      const cell: PatternCell3D = {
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
      allCells.push(cell);
      if (!isWhitespace) {
        visibleBlocks.push(cell);
        visibleCount++;
      }

      vCol += colSpan;
      globalCharOffset += 1;
    }

    // Account for the '\n' character at the end of this line
    if (r < lineStrings.length - 1 || hasTrailingNewline) {
      globalCharOffset += 1;
    }

    rows.push({
      rowIndex: r,
      rawText: line,
      isBlankLine: line.length === 0,
      cells: rowCells,
      visibleBlockCount: visibleCount,
      worldY: rowWorldY
    });
  }

  const verification = verifyOutputTo3D(
    normalizedStdout,
    rows,
    visibleBlocks,
    hasTrailingNewline,
    originX,
    originY,
    cellPitchX,
    cellPitchY
  );

  return {
    rows,
    allCells,
    visibleBlocks,
    maxVisualCols,
    totalRows,
    hasTrailingNewline,
    cellPitchX,
    cellPitchY,
    originX,
    originY,
    verification
  };
}

