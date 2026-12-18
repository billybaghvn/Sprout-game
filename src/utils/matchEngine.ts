import {
  BoardCell,
  CritterSkillConfig,
  GemType,
  SpecialType,
  TutorialKind,
} from '../types/game';

export const BOARD_SIZE = 7;

let tileSeq = 1;
export function nextTileId(): string {
  tileSeq += 1;
  return `t-${tileSeq}`;
}

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseKey(key: string): [number, number] {
  const [r, c] = key.split(',').map(Number);
  return [r, c];
}

export function cloneBoard(board: BoardCell[][]): BoardCell[][] {
  return board.map((row) => row.map((cell) => ({...cell})));
}

function randomGem(gemTypes: GemType[], exclude: GemType[] = []): GemType {
  const pool = gemTypes.filter((g) => !exclude.includes(g));
  const list = pool.length > 0 ? pool : gemTypes;
  return list[Math.floor(Math.random() * list.length)];
}

export interface MatchAnalysis {
  matchedKeys: Set<string>;
  specialSpawns: Array<{row: number; col: number; gem: GemType; special: SpecialType}>;
}

export interface DetonatedSpecial {
  row: number;
  col: number;
  special: SpecialType;
  gem: GemType;
}

export function findMatches(
  board: BoardCell[][],
  preferredAnchorKeys: string[] = []
): MatchAnalysis {
  interface Run {
    orientation: 'h' | 'v';
    gem: GemType;
    cells: Array<[number, number]>;
  }

  const runs: Run[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    let c = 0;
    while (c < BOARD_SIZE) {
      const cell = board[r][c];
      if (cell.special === 'rainbow') {
        c += 1;
        continue;
      }
      const gem = cell.gem;
      let end = c + 1;
      while (
        end < BOARD_SIZE &&
        board[r][end].special !== 'rainbow' &&
        board[r][end].gem === gem
      ) {
        end += 1;
      }
      if (end - c >= 3) {
        const cells: Array<[number, number]> = [];
        for (let x = c; x < end; x++) cells.push([r, x]);
        runs.push({orientation: 'h', gem, cells});
      }
      c = end;
    }
  }

  for (let c = 0; c < BOARD_SIZE; c++) {
    let r = 0;
    while (r < BOARD_SIZE) {
      const cell = board[r][c];
      if (cell.special === 'rainbow') {
        r += 1;
        continue;
      }
      const gem = cell.gem;
      let end = r + 1;
      while (
        end < BOARD_SIZE &&
        board[end][c].special !== 'rainbow' &&
        board[end][c].gem === gem
      ) {
        end += 1;
      }
      if (end - r >= 3) {
        const cells: Array<[number, number]> = [];
        for (let y = r; y < end; y++) cells.push([y, c]);
        runs.push({orientation: 'v', gem, cells});
      }
      r = end;
    }
  }

  const matchedKeys = new Set<string>();
  const specialSpawns: Array<{row: number; col: number; gem: GemType; special: SpecialType}> = [];

  if (runs.length === 0) {
    return {matchedKeys, specialSpawns};
  }

  const used = new Array(runs.length).fill(false);

  for (let i = 0; i < runs.length; i++) {
    if (used[i]) continue;
    const cluster: Run[] = [runs[i]];
    used[i] = true;
    const clusterKeys = new Set(runs[i].cells.map(([r, c]) => cellKey(r, c)));

    let expanded = true;
    while (expanded) {
      expanded = false;
      for (let j = 0; j < runs.length; j++) {
        if (used[j] || runs[j].gem !== runs[i].gem) continue;
        const intersects = runs[j].cells.some(([r, c]) => clusterKeys.has(cellKey(r, c)));
        if (intersects) {
          used[j] = true;
          cluster.push(runs[j]);
          runs[j].cells.forEach(([r, c]) => clusterKeys.add(cellKey(r, c)));
          expanded = true;
        }
      }
    }

    clusterKeys.forEach((k) => matchedKeys.add(k));

    const maxLineLen = Math.max(...cluster.map((run) => run.cells.length));
    const hasBothOrientations =
      cluster.some((run) => run.orientation === 'h') &&
      cluster.some((run) => run.orientation === 'v');

    let spawnType: SpecialType = 'none';
    if (maxLineLen >= 5) {
      spawnType = 'rainbow';
    } else if (hasBothOrientations) {
      spawnType = 'bomb';
    } else if (maxLineLen === 4) {
      const mainRun = cluster.find((run) => run.cells.length === 4) ?? cluster[0];
      spawnType = mainRun.orientation === 'h' ? 'col' : 'row';
    }

    if (spawnType !== 'none') {
      let anchorKey = preferredAnchorKeys.find((k) => clusterKeys.has(k));
      if (!anchorKey && hasBothOrientations) {
        const hSet = new Set(
          cluster
            .filter((r) => r.orientation === 'h')
            .flatMap((r) => r.cells.map(([rr, cc]) => cellKey(rr, cc)))
        );
        const inter = cluster
          .filter((r) => r.orientation === 'v')
          .flatMap((r) => r.cells.map(([rr, cc]) => cellKey(rr, cc)))
          .find((k) => hSet.has(k));
        anchorKey = inter;
      }
      if (!anchorKey) {
        const firstCells = cluster[0].cells;
        const mid = firstCells[Math.floor(firstCells.length / 2)];
        anchorKey = cellKey(mid[0], mid[1]);
      }
      const [ar, ac] = parseKey(anchorKey);
      specialSpawns.push({
        row: ar,
        col: ac,
        gem: runs[i].gem,
        special: spawnType,
      });
    }
  }

  return {matchedKeys, specialSpawns};
}

export function findValidMove(board: BoardCell[][]): [[number, number], [number, number]] | null {
  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
  ];

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= BOARD_SIZE || nc >= BOARD_SIZE) continue;

        const a = board[r][c];
        const b = board[nr][nc];

        if (
          a.special === 'rainbow' ||
          b.special === 'rainbow' ||
          (a.special !== 'none' && b.special !== 'none')
        ) {
          return [
            [r, c],
            [nr, nc],
          ];
        }

        const copy = cloneBoard(board);
        copy[r][c] = {...b, row: r, col: c};
        copy[nr][nc] = {...a, row: nr, col: nc};
        if (findMatches(copy).matchedKeys.size > 0) {
          return [
            [r, c],
            [nr, nc],
          ];
        }
      }
    }
  }
  return null;
}

export function getTutorialInitialPair(tutorialKind?: TutorialKind): [[number, number], [number, number]] | null {
  if (tutorialKind === 'match3' || tutorialKind === 'special_combo') {
    return [
      [3, 2],
      [3, 3],
    ];
  }
  if (
    tutorialKind === 'specials' ||
    tutorialKind === 'sunbeam' ||
    tutorialKind === 'bomb' ||
    tutorialKind === 'moss' ||
    tutorialKind === 'rainbow'
  ) {
    return [
      [2, 3],
      [3, 3],
    ];
  }
  return null;
}

export function createInitialBoard(
  gemTypes: GemType[],
  mossPositions: [number, number][] = [],
  tutorialKind?: TutorialKind
): BoardCell[][] {
  const mossSet = new Set(mossPositions.map(([r, c]) => cellKey(r, c)));

  for (let attempt = 0; attempt < 60; attempt++) {
    const board: BoardCell[][] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      const row: BoardCell[] = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        const forbidden: GemType[] = [];
        if (c >= 2 && row[c - 1].gem === row[c - 2].gem) {
          forbidden.push(row[c - 1].gem);
        }
        if (r >= 2 && board[r - 1][c].gem === board[r - 2][c].gem) {
          forbidden.push(board[r - 1][c].gem);
        }
        row.push({
          id: nextTileId(),
          row: r,
          col: c,
          gem: randomGem(gemTypes, forbidden),
          special: 'none',
          moss: mossSet.has(cellKey(r, c)),
        });
      }
      board.push(row);
    }

    if (tutorialKind === 'match3') {
      const other = gemTypes.find((g) => g !== 'acorn') ?? 'leaf';
      const alt = gemTypes.find((g) => g !== 'acorn' && g !== other) ?? 'berry';
      board[2][3].gem = 'acorn';
      board[4][3].gem = 'acorn';
      board[3][2].gem = 'acorn';
      board[3][3].gem = other;
      board[1][3].gem = alt;
      board[5][3].gem = alt;
      board[3][1].gem = alt;
      board[3][4].gem = alt;
      board[2][2].gem = other;
      board[4][2].gem = other;
      if (findMatches(board).matchedKeys.size === 0) return board;
    } else if (tutorialKind === 'specials' || tutorialKind === 'sunbeam') {
      // Plant a guaranteed 4-in-a-row Dew Leaf match by swapping (2,3) <-> (3,3)
      const other = gemTypes.find((g) => g !== 'leaf') ?? 'acorn';
      const alt = gemTypes.find((g) => g !== 'leaf' && g !== other) ?? 'berry';
      board[3][1].gem = 'leaf';
      board[3][2].gem = 'leaf';
      board[3][4].gem = 'leaf';
      board[2][3].gem = 'leaf';
      board[3][3].gem = other;
      board[3][0].gem = alt;
      board[3][5].gem = alt;
      board[1][3].gem = alt;
      board[4][3].gem = alt;
      board[2][2].gem = alt;
      board[2][4].gem = other;
      board[4][1].gem = other;
      board[4][2].gem = alt;
      board[4][4].gem = other;
      if (findMatches(board).matchedKeys.size === 0) return board;
    } else if (tutorialKind === 'bomb') {
      // Plant a guaranteed 5-gem L-shape Acorn Bomb by swapping (2,3) <-> (3,3)
      const other = gemTypes.find((g) => g !== 'acorn') ?? 'leaf';
      const alt = gemTypes.find((g) => g !== 'acorn' && g !== other) ?? 'berry';
      board[3][1].gem = 'acorn';
      board[3][2].gem = 'acorn';
      board[4][3].gem = 'acorn';
      board[5][3].gem = 'acorn';
      board[2][3].gem = 'acorn';
      board[3][3].gem = other;
      board[3][0].gem = alt;
      board[3][4].gem = alt;
      board[0][3].gem = other;
      board[1][3].gem = alt;
      board[6][3].gem = alt;
      board[2][1].gem = other;
      board[2][2].gem = alt;
      board[2][4].gem = other;
      board[4][1].gem = other;
      board[4][2].gem = alt;
      board[4][4].gem = other;
      board[5][1].gem = alt;
      board[5][2].gem = other;
      board[5][4].gem = alt;
      if (findMatches(board).matchedKeys.size === 0) return board;
    } else if (tutorialKind === 'moss') {
      // Plant a guaranteed 3-berry match directly over moss squares (3,2), (3,3), (3,4)
      const other = gemTypes.find((g) => g !== 'berry') ?? 'leaf';
      const alt = gemTypes.find((g) => g !== 'berry' && g !== other) ?? 'amber';
      board[3][2].gem = 'berry';
      board[3][4].gem = 'berry';
      board[2][3].gem = 'berry';
      board[3][3].gem = other;
      board[3][1].gem = alt;
      board[3][5].gem = alt;
      board[1][3].gem = alt;
      board[4][3].gem = alt;
      board[2][2].gem = other;
      board[2][4].gem = alt;
      if (findMatches(board).matchedKeys.size === 0) return board;
    } else if (tutorialKind === 'rainbow') {
      // Plant a guaranteed 5-in-a-line Rainbow Prism by swapping (2,3) <-> (3,3)
      const targetGem: GemType = gemTypes.includes('mushroom') ? 'mushroom' : gemTypes[0];
      const other = gemTypes.find((g) => g !== targetGem) ?? 'leaf';
      const alt = gemTypes.find((g) => g !== targetGem && g !== other) ?? 'berry';
      board[3][1].gem = targetGem;
      board[3][2].gem = targetGem;
      board[3][4].gem = targetGem;
      board[3][5].gem = targetGem;
      board[2][3].gem = targetGem;
      board[3][3].gem = other;
      board[3][0].gem = alt;
      board[3][6].gem = alt;
      board[1][3].gem = alt;
      board[4][3].gem = alt;
      board[2][1].gem = other;
      board[2][2].gem = alt;
      board[2][4].gem = other;
      board[2][5].gem = alt;
      board[4][1].gem = other;
      board[4][2].gem = alt;
      board[4][4].gem = other;
      board[4][5].gem = alt;
      if (findMatches(board).matchedKeys.size === 0) return board;
    } else if (tutorialKind === 'special_combo') {
      // Plant two adjacent special gems at (3,2) and (3,3) ready to swap together
      const gemA: GemType = gemTypes[0] ?? 'leaf';
      const gemB: GemType = gemTypes.find((g) => g !== gemA) ?? 'acorn';
      const other = gemTypes.find((g) => g !== gemA && g !== gemB) ?? 'berry';
      const alt = gemTypes.find((g) => g !== gemA && g !== gemB && g !== other) ?? 'amber';
      board[3][2].gem = gemA;
      board[3][2].special = 'row';
      board[3][3].gem = gemB;
      board[3][3].special = 'bomb';
      board[3][1].gem = other;
      board[3][4].gem = alt;
      board[2][2].gem = alt;
      board[4][2].gem = other;
      board[2][3].gem = other;
      board[4][3].gem = alt;
      if (findMatches(board).matchedKeys.size === 0) return board;
    } else if (findValidMove(board)) {
      return board;
    }
  }

  const board: BoardCell[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    const row: BoardCell[] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      row.push({
        id: nextTileId(),
        row: r,
        col: c,
        gem: gemTypes[(r * 2 + c) % gemTypes.length],
        special: 'none',
        moss: mossSet.has(cellKey(r, c)),
      });
    }
    board.push(row);
  }
  return board;
}

export function expandSpecialClears(
  board: BoardCell[][],
  initialKeys: Set<string>,
  rainbowFallbackGem?: GemType
): {
  clearedKeys: Set<string>;
  triggeredSpecialCount: number;
  hadBombOrRainbow: boolean;
  detonatedSpecials: DetonatedSpecial[];
} {
  const cleared = new Set<string>(initialKeys);
  const queue: string[] = Array.from(initialKeys);
  const detonated = new Set<string>();
  const detonatedSpecials: DetonatedSpecial[] = [];
  let triggeredSpecialCount = 0;
  let hadBombOrRainbow = false;

  while (queue.length > 0) {
    const key = queue.shift()!;
    if (detonated.has(key)) continue;
    const [r, c] = parseKey(key);
    const cell = board[r]?.[c];
    if (!cell || cell.special === 'none') continue;

    detonated.add(key);
    triggeredSpecialCount += 1;
    detonatedSpecials.push({
      row: r,
      col: c,
      special: cell.special,
      gem: rainbowFallbackGem && cell.special === 'rainbow' ? rainbowFallbackGem : cell.gem,
    });

    const addCell = (nr: number, nc: number) => {
      if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) return;
      const nk = cellKey(nr, nc);
      if (!cleared.has(nk)) {
        cleared.add(nk);
        queue.push(nk);
      }
    };

    if (cell.special === 'row') {
      for (let x = 0; x < BOARD_SIZE; x++) addCell(r, x);
    } else if (cell.special === 'col') {
      for (let y = 0; y < BOARD_SIZE; y++) addCell(y, c);
    } else if (cell.special === 'bomb') {
      hadBombOrRainbow = true;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          addCell(r + dr, c + dc);
        }
      }
    } else if (cell.special === 'rainbow') {
      hadBombOrRainbow = true;
      const targetGem = rainbowFallbackGem ?? cell.gem;
      for (let y = 0; y < BOARD_SIZE; y++) {
        for (let x = 0; x < BOARD_SIZE; x++) {
          if (board[y][x].gem === targetGem) {
            addCell(y, x);
          }
        }
      }
    }
  }

  return {clearedKeys: cleared, triggeredSpecialCount, hadBombOrRainbow, detonatedSpecials};
}

export function resolveSpecialPairSwap(
  board: BoardCell[][],
  posA: [number, number],
  posB: [number, number]
): {
  boardMutated: BoardCell[][];
  clearedKeys: Set<string>;
  specialsCount: number;
  isMegaBlast: boolean;
  detonatedSpecials: DetonatedSpecial[];
} | null {
  const [r1, c1] = posA;
  const [r2, c2] = posB;
  const a = board[r1][c1];
  const b = board[r2][c2];

  const aSpecial = a.special;
  const bSpecial = b.special;

  if (aSpecial === 'rainbow' && bSpecial === 'rainbow') {
    const all = new Set<string>();
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        all.add(cellKey(r, c));
      }
    }
    return {
      boardMutated: cloneBoard(board),
      clearedKeys: all,
      specialsCount: 2,
      isMegaBlast: true,
      detonatedSpecials: [
        {row: r1, col: c1, special: 'rainbow', gem: a.gem},
        {row: r2, col: c2, special: 'rainbow', gem: b.gem},
      ],
    };
  }

  if (aSpecial === 'rainbow' || bSpecial === 'rainbow') {
    const other = aSpecial === 'rainbow' ? b : a;
    const targetGem = other.gem;
    const next = cloneBoard(board);
    const seed = new Set<string>([cellKey(r1, c1), cellKey(r2, c2)]);
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (next[r][c].gem === targetGem) {
          if (other.special !== 'none' && next[r][c].special === 'none') {
            next[r][c].special =
              other.special === 'bomb' ? 'bomb' : Math.random() > 0.5 ? 'row' : 'col';
          }
          seed.add(cellKey(r, c));
        }
      }
    }
    const expanded = expandSpecialClears(next, seed, targetGem);
    return {
      boardMutated: next,
      clearedKeys: expanded.clearedKeys,
      specialsCount: Math.max(1, expanded.triggeredSpecialCount),
      isMegaBlast: true,
      detonatedSpecials: expanded.detonatedSpecials,
    };
  }

  if (aSpecial !== 'none' && bSpecial !== 'none') {
    const seed = new Set<string>([cellKey(r1, c1), cellKey(r2, c2)]);
    const centerR = r2;
    const centerC = c2;
    const add = (r: number, c: number) => {
      if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) seed.add(cellKey(r, c));
    };

    const extraVisuals: DetonatedSpecial[] = [];

    if (aSpecial === 'bomb' && bSpecial === 'bomb') {
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) add(centerR + dr, centerC + dc);
      }
      extraVisuals.push({row: centerR, col: centerC, special: 'bomb', gem: b.gem});
    } else if (
      (aSpecial === 'bomb' && (bSpecial === 'row' || bSpecial === 'col')) ||
      (bSpecial === 'bomb' && (aSpecial === 'row' || aSpecial === 'col'))
    ) {
      for (let d = -1; d <= 1; d++) {
        for (let i = 0; i < BOARD_SIZE; i++) {
          add(centerR + d, i);
          add(i, centerC + d);
        }
        if (centerR + d >= 0 && centerR + d < BOARD_SIZE) {
          extraVisuals.push({row: centerR + d, col: centerC, special: 'row', gem: b.gem});
        }
        if (centerC + d >= 0 && centerC + d < BOARD_SIZE) {
          extraVisuals.push({row: centerR, col: centerC + d, special: 'col', gem: b.gem});
        }
      }
    } else {
      for (let i = 0; i < BOARD_SIZE; i++) {
        add(centerR, i);
        add(i, centerC);
      }
      extraVisuals.push(
        {row: centerR, col: centerC, special: 'row', gem: b.gem},
        {row: centerR, col: centerC, special: 'col', gem: b.gem}
      );
    }

    const expanded = expandSpecialClears(board, seed);
    return {
      boardMutated: cloneBoard(board),
      clearedKeys: expanded.clearedKeys,
      specialsCount: Math.max(2, expanded.triggeredSpecialCount),
      isMegaBlast: true,
      detonatedSpecials: [...extraVisuals, ...expanded.detonatedSpecials],
    };
  }

  return null;
}

export function applyGravityAndRefill(
  board: BoardCell[][],
  clearedKeys: Set<string>,
  specialSpawns: Array<{row: number; col: number; gem: GemType; special: SpecialType}>,
  gemTypes: GemType[]
): BoardCell[][] {
  const spawnMap = new Map<string, {gem: GemType; special: SpecialType}>();
  for (const sp of specialSpawns) {
    spawnMap.set(cellKey(sp.row, sp.col), {gem: sp.gem, special: sp.special});
  }

  const nextMoss: boolean[][] = board.map((row, r) =>
    row.map((cell, c) => (clearedKeys.has(cellKey(r, c)) ? false : cell.moss))
  );

  const nextBoard: BoardCell[][] = Array.from({length: BOARD_SIZE}, () =>
    new Array<BoardCell>(BOARD_SIZE)
  );

  for (let c = 0; c < BOARD_SIZE; c++) {
    const survivors: BoardCell[] = [];
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const k = cellKey(r, c);
      if (spawnMap.has(k)) {
        const sp = spawnMap.get(k)!;
        survivors.push({
          id: nextTileId(),
          row: r,
          col: c,
          gem: sp.gem,
          special: sp.special,
          moss: false,
          isNew: true,
        });
      } else if (!clearedKeys.has(k)) {
        survivors.push({...board[r][c], isMatched: false, isNew: false});
      }
    }

    let writeRow = BOARD_SIZE - 1;
    for (const tile of survivors) {
      nextBoard[writeRow][c] = {
        ...tile,
        row: writeRow,
        col: c,
        moss: nextMoss[writeRow][c],
      };
      writeRow -= 1;
    }

    while (writeRow >= 0) {
      nextBoard[writeRow][c] = {
        id: nextTileId(),
        row: writeRow,
        col: c,
        gem: randomGem(gemTypes),
        special: 'none',
        moss: nextMoss[writeRow][c],
        isNew: true,
      };
      writeRow -= 1;
    }
  }

  return nextBoard;
}

export function shuffleBoard(board: BoardCell[][]): BoardCell[][] {
  const flatGems: GemType[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (board[r][c].special === 'none') {
        flatGems.push(board[r][c].gem);
      }
    }
  }

  for (let attempt = 0; attempt < 25; attempt++) {
    for (let i = flatGems.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [flatGems[i], flatGems[j]] = [flatGems[j], flatGems[i]];
    }
    const next = cloneBoard(board);
    let idx = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (next[r][c].special === 'none') {
          next[r][c].gem = flatGems[idx++];
          next[r][c].id = nextTileId();
        }
      }
    }
    if (findMatches(next).matchedKeys.size === 0 && findValidMove(next)) {
      return next;
    }
  }

  return board;
}

export function executeCritterSkillOnBoard(
  board: BoardCell[][],
  skillId: CritterSkillConfig['id'],
  bondLevel: number,
  targetGem?: GemType
): {
  nextBoard: BoardCell[][];
  clearedKeys: Set<string>;
  bonusMoves: number;
  highlightKeys: Set<string>;
  skillVisuals: DetonatedSpecial[];
} {
  const next = cloneBoard(board);
  const clearedKeys = new Set<string>();
  const highlightKeys = new Set<string>();
  const skillVisuals: DetonatedSpecial[] = [];
  let bonusMoves = 0;

  const normalCandidates: Array<[number, number]> = [];
  const mossCandidates: Array<[number, number]> = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (next[r][c].moss) mossCandidates.push([r, c]);
      if (next[r][c].special === 'none') normalCandidates.push([r, c]);
    }
  }

  const pickRandom = <T,>(arr: T[], count: number): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  };

  if (skillId === 'acornBombs') {
    const count = bondLevel >= 3 ? 3 : 2;
    const allCells: Array<[number, number]> = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        allCells.push([r, c]);
      }
    }
    const prioritized: Array<[number, number]> = [
      ...mossCandidates,
      ...allCells.filter(([r, c]) => targetGem && next[r][c].gem === targetGem),
    ];
    const chosen: Array<[number, number]> = [];
    const seenCenter = new Set<string>();

    const tryPick = (pool: Array<[number, number]>, minSep: number) => {
      for (const [r, c] of pickRandom(pool, pool.length)) {
        if (chosen.length >= count) break;
        const k = cellKey(r, c);
        if (seenCenter.has(k)) continue;
        const tooClose = chosen.some(([cr, cc]) => Math.abs(cr - r) + Math.abs(cc - c) < minSep);
        if (tooClose) continue;
        seenCenter.add(k);
        chosen.push([r, c]);
      }
    };

    tryPick(prioritized, 3);
    tryPick(allCells, 2);
    tryPick(allCells, 0);

    for (const [r, c] of chosen) {
      skillVisuals.push({row: r, col: c, special: 'bomb', gem: 'acorn'});
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
            const k = cellKey(nr, nc);
            clearedKeys.add(k);
            highlightKeys.add(k);
          }
        }
      }
    }
  } else if (skillId === 'sproutConvert') {
    const gemToMake: GemType = targetGem ?? 'leaf';
    const count = bondLevel >= 3 ? 6 : 4;
    const nonTarget = normalCandidates.filter(([r, c]) => next[r][c].gem !== gemToMake);
    const picks = pickRandom(nonTarget, count);
    for (const [r, c] of picks) {
      next[r][c].gem = gemToMake;
      highlightKeys.add(cellKey(r, c));
    }
  } else if (skillId === 'honeySmash') {
    let bestR = 3;
    let bestC = 3;
    if (mossCandidates.length > 0) {
      const [mr, mc] = mossCandidates[0];
      bestR = Math.min(BOARD_SIZE - 2, Math.max(1, mr));
      bestC = Math.min(BOARD_SIZE - 2, Math.max(1, mc));
    }
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const k = cellKey(bestR + dr, bestC + dc);
        clearedKeys.add(k);
        highlightKeys.add(k);
      }
    }
    skillVisuals.push({row: bestR, col: bestC, special: 'bomb', gem: 'amber'});
    bonusMoves = bondLevel >= 4 ? 2 : 1;
  } else if (skillId === 'lanternCross') {
    const centerR = mossCandidates.length > 0 ? mossCandidates[0][0] : 3;
    const centerC = mossCandidates.length > 0 ? mossCandidates[0][1] : 3;
    for (let i = 0; i < BOARD_SIZE; i++) {
      clearedKeys.add(cellKey(centerR, i));
      clearedKeys.add(cellKey(i, centerC));
      highlightKeys.add(cellKey(centerR, i));
      highlightKeys.add(cellKey(i, centerC));
    }
    skillVisuals.push(
      {row: centerR, col: centerC, special: 'row', gem: 'blossom'},
      {row: centerR, col: centerC, special: 'col', gem: 'blossom'}
    );
  } else if (skillId === 'dewSplash') {
    const count = bondLevel >= 3 ? 8 : 6;
    const priority: Array<[number, number]> = [
      ...mossCandidates,
      ...normalCandidates.filter(([r, c]) => targetGem && next[r][c].gem === targetGem),
    ];
    const uniqueSet = new Set<string>();
    const chosen: Array<[number, number]> = [];
    for (const pos of priority) {
      const k = cellKey(pos[0], pos[1]);
      if (!uniqueSet.has(k) && chosen.length < count) {
        uniqueSet.add(k);
        chosen.push(pos);
      }
    }
    if (chosen.length < count) {
      for (const pos of pickRandom(normalCandidates, count)) {
        const k = cellKey(pos[0], pos[1]);
        if (!uniqueSet.has(k) && chosen.length < count) {
          uniqueSet.add(k);
          chosen.push(pos);
        }
      }
    }
    for (const [r, c] of chosen) {
      const k = cellKey(r, c);
      clearedKeys.add(k);
      highlightKeys.add(k);
      skillVisuals.push({row: r, col: c, special: 'bomb', gem: 'berry'});
    }
  } else if (skillId === 'starPrism') {
    const picks = pickRandom(normalCandidates, bondLevel >= 3 ? 2 : 1);
    if (picks[0]) {
      const [r, c] = picks[0];
      next[r][c].special = 'rainbow';
      highlightKeys.add(cellKey(r, c));
      skillVisuals.push({row: r, col: c, special: 'rainbow', gem: next[r][c].gem});
    }
    if (picks[1]) {
      const [r, c] = picks[1];
      next[r][c].special = Math.random() > 0.5 ? 'row' : 'col';
      highlightKeys.add(cellKey(r, c));
      skillVisuals.push({row: r, col: c, special: next[r][c].special, gem: next[r][c].gem});
    }
  } else if (skillId === 'cloudStripers') {
    const count = bondLevel >= 3 ? 3 : 2;
    const picks = pickRandom(normalCandidates, count);
    picks.forEach(([r, c], idx) => {
      const dir: SpecialType = idx % 2 === 0 ? 'row' : 'col';
      next[r][c].special = dir;
      highlightKeys.add(cellKey(r, c));
      skillVisuals.push({row: r, col: c, special: dir, gem: next[r][c].gem});
    });
  } else if (skillId === 'amberDiagonal') {
    for (let i = 0; i < BOARD_SIZE; i++) {
      const k1 = cellKey(i, i);
      const k2 = cellKey(i, BOARD_SIZE - 1 - i);
      clearedKeys.add(k1);
      clearedKeys.add(k2);
      highlightKeys.add(k1);
      highlightKeys.add(k2);
    }
    skillVisuals.push({row: 3, col: 3, special: 'rainbow', gem: 'amber'});
  }

  return {nextBoard: next, clearedKeys, bonusMoves, highlightKeys, skillVisuals};
}
