import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Check,
  Coins,
  Crosshair,
  Heart,
  Home,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {getCritterById} from '../data/creatures';
import {getActiveLoftWish} from '../data/decorItems';
import {GEM_NAMES, t} from '../data/i18n';
import {getLevelById, LEVELS} from '../data/levels';
import {computeActiveBuffs, getBackgroundById} from '../data/shopAndAchievements';
import {
  BoardCell,
  BoosterType,
  CritterId,
  GemType,
  PlayMode,
  PlayerSaveData,
  ReactionType,
  SpecialType,
  TutorialKind,
} from '../types/game';
import {soundEngine} from '../utils/audio';
import {
  applyGravityAndRefill,
  BOARD_SIZE,
  cellKey,
  cloneBoard,
  createInitialBoard,
  DetonatedSpecial,
  executeCritterSkillOnBoard,
  expandSpecialClears,
  findMatches,
  findValidMove,
  getTutorialInitialPair,
  parseKey,
  resolveSpecialPairSwap,
  shuffleBoard,
} from '../utils/matchEngine';
import {SelectedPreBoosters} from '../utils/storage';
import {CozyBackdrop} from './CozyBackdrop';
import {CritterPuppet} from './CritterPuppet';
import {GemIcon} from './GemTile';

const GPU_TRANSFORM_TEMPLATE = (_: unknown, generated: string) =>
  generated && generated !== 'none' ? `${generated} translateZ(0)` : 'translateZ(0)';

declare global {
  interface Window {
    render_game_to_text?: () => string;
  }
}

interface Match3ScreenProps {
  save: PlayerSaveData;
  mode: PlayMode;
  levelId: number;
  onExitHome: (earnedCoins?: number) => void;
  onOpenSanctuary: () => void;
  onStartNextLevel: (nextLevelId: number) => void;
  onReplayLevel?: (levelId: number) => void;
  preLevelCritterId?: CritterId | null;
  preLevelBoosters?: SelectedPreBoosters | null;
  preLevelSessionId?: number | null;
  onConsumePreBoosters?: (selected: SelectedPreBoosters) => void;
  onToggleHighGraphics: () => void;
  onUseBooster: (type: BoosterType, coinCost: number) => boolean;
  onTriggerRewardBurst: (originX: number, originY: number, kind: 'coins' | 'treats' | 'mixed') => void;
  onMatchEvent: (stats: {
    gemsCleared: Partial<Record<GemType, number>>;
    specialsTriggered: number;
  }) => void;
  onLevelVictory: (result: {
    levelId: number;
    score: number;
    stars: number;
    treatsEarned: number;
    coinsEarned: number;
    isTutorial: boolean;
  }) => {newlyUnlocked: CritterId[]; shouldShowBackupAlert: boolean};
  onWinStreakReset?: () => void;
  onEndlessFinished: (
    score: number,
    treatsEarned: number,
    coinsEarned: number
  ) => {isNewBest: boolean};
  onMarkCritterSkillTried?: (critterId: CritterId) => void;
  onEquipCritterAndTryNext?: (critterId: CritterId, nextLevelId: number) => void;
  onRegisterBackHandler?: (handler: (() => boolean) | null) => void;
}

interface BoardVfxBurst {
  id: number;
  items: DetonatedSpecial[];
}

interface SkillCastBanner {
  id: number;
  critterId: CritterId;
  skillName: string;
  color: string;
}

interface FloatingScore {
  id: number;
  row: number;
  col: number;
  text: string;
  isBig?: boolean;
}

interface FlyingObjectiveToken {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  kind: 'gem' | 'moss' | 'specials';
  gem?: GemType;
  objectiveIdx: number;
}

interface FeelWord {
  id: number;
  text: string;
  row: number;
  col: number;
  variant: 'pop' | 'combo';
}

interface SkillBeam {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  color: string;
}

const CONFETTI_COLORS = ['#FDE047', '#E87A3E', '#4CAF50', '#F472B6', '#38BDF8', '#A78BFA'];

const BOOSTER_COSTS: Record<BoosterType, number> = {
  paw: 30,
  cross: 50,
  shuffle: 20,
};

const ENDLESS_GEMS: GemType[] = ['leaf', 'acorn', 'berry', 'blossom', 'mushroom', 'amber'];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Wave 2 (v0.9.5) — void cells + distinct special-tile silhouettes.
// Screen-local wrappers around the existing match engine: void cells become
// inert `rainbow`-sentinel blockers (findMatches skips rainbow cells, so a
// match can never cross a void), gravity settles each column segment
// independently (tiles jump/fall through the void and fresh gems refill both
// sides, so the column below a void can never stay empty forever), and the
// valid-move / shuffle / spawn helpers all skip void cells. No changes to
// storage.ts or matchEngine.ts.
// ---------------------------------------------------------------------------

type VoidCell = [number, number];

const VOID_GEM = 'void' as unknown as GemType;

function buildVoidKeySet(voidCells?: VoidCell[] | null): Set<string> {
  const set = new Set<string>();
  if (!voidCells) return set;
  for (const [r, c] of voidCells) {
    if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) set.add(cellKey(r, c));
  }
  return set;
}

function isVoidCell(cell: BoardCell | undefined): boolean {
  return !!cell && (cell.gem as string) === 'void';
}

function sanitizeVoidCells(board: BoardCell[][], voidKeys: Set<string>): BoardCell[][] {
  if (voidKeys.size === 0) return board;
  return board.map((row, r) =>
    row.map((cell, c) => {
      if (!voidKeys.has(cellKey(r, c))) return cell;
      return {
        ...cell,
        gem: VOID_GEM,
        special: 'rainbow' as const,
        moss: false,
        isMatched: false,
        isNew: false,
      };
    })
  );
}

function findValidMoveVoid(
  board: BoardCell[][],
  voidKeys: Set<string>
): [[number, number], [number, number]] | null {
  if (voidKeys.size === 0) return findValidMove(board);
  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
  ];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (voidKeys.has(cellKey(r, c))) continue;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= BOARD_SIZE || nc >= BOARD_SIZE) continue;
        if (voidKeys.has(cellKey(nr, nc))) continue;
        const a = board[r][c];
        const b = board[nr][nc];
        if (!a || !b || isVoidCell(a) || isVoidCell(b)) continue;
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

function makeVoidBoard(
  gemTypes: GemType[],
  mossPositions: [number, number][] | undefined,
  tutorialKind: TutorialKind | undefined,
  voidKeys: Set<string>
): BoardCell[][] {
  const mossKeys = new Set<string>();
  (mossPositions ?? []).forEach(([r, c]) => {
    const k = cellKey(r, c);
    if (!voidKeys.has(k)) mossKeys.add(k);
  });
  const mossList = [...mossKeys].map((k) => parseKey(k));
  for (let attempt = 0; attempt < 40; attempt++) {
    const raw = createInitialBoard(gemTypes, mossList, tutorialKind);
    const board = sanitizeVoidCells(raw, voidKeys);
    if (
      findMatches(board).matchedKeys.size === 0 &&
      (tutorialKind ? true : !!findValidMoveVoid(board, voidKeys))
    ) {
      return board;
    }
  }
  return sanitizeVoidCells(createInitialBoard(gemTypes, mossList, undefined), voidKeys);
}

function applyGravityWithVoid(
  board: BoardCell[][],
  clearedKeys: Set<string>,
  specialSpawns: Array<{row: number; col: number; gem: GemType; special: SpecialType}>,
  gemTypes: GemType[],
  voidKeys: Set<string>
): BoardCell[][] {
  if (voidKeys.size === 0) {
    return applyGravityAndRefill(board, clearedKeys, specialSpawns, gemTypes);
  }
  const cleanCleared = new Set<string>();
  clearedKeys.forEach((k) => {
    if (!voidKeys.has(k)) cleanCleared.add(k);
  });
  const cleanSpawns = specialSpawns.filter(
    (sp) => !voidKeys.has(cellKey(sp.row, sp.col))
  );
  const spawnMap = new Map(cleanSpawns.map((sp) => [cellKey(sp.row, sp.col), sp]));
  // Moss is position-static in the engine: a cleared moss cell stays cleared
  // when its tile drops away, and a fresh refill in a cleared moss cell is
  // moss-free. Survivors keep the moss flag of their destination cell.
  const nextMoss: boolean[][] = board.map((row, r) =>
    row.map((cell, c) => (cleanCleared.has(cellKey(r, c)) ? false : cell.moss))
  );
  const nextBoard: BoardCell[][] = board.map((row, r) =>
    row.map((cell, c) => ({...cell, row: r, col: c}))
  );

  for (let c = 0; c < BOARD_SIZE; c++) {
    const segments: number[][] = [];
    let current: number[] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (voidKeys.has(cellKey(r, c))) {
        segments.push(current);
        current = [];
      } else {
        current.push(r);
      }
    }
    segments.push(current);

    for (const segment of segments) {
      if (segment.length === 0) continue;
      const survivors: BoardCell[] = [];
      for (let i = segment.length - 1; i >= 0; i--) {
        const r = segment[i];
        const k = cellKey(r, c);
        const sp = spawnMap.get(k);
        if (sp) {
          survivors.push({
            id: `void-spawn-${r}-${c}-${Math.random().toString(36).slice(2, 8)}`,
            row: r,
            col: c,
            gem: sp.gem,
            special: sp.special,
            moss: false,
            isNew: true,
          });
        } else if (!cleanCleared.has(k) && !isVoidCell(board[r][c])) {
          survivors.push({...board[r][c], isMatched: false, isNew: false});
        }
      }
      let writeIdx = segment.length - 1;
      for (const tile of survivors) {
        const r = segment[writeIdx];
        nextBoard[r][c] = {
          ...tile,
          row: r,
          col: c,
          moss: nextMoss[r][c],
        };
        writeIdx -= 1;
      }
      while (writeIdx >= 0) {
        const r = segment[writeIdx];
        nextBoard[r][c] = {
          id: `void-refill-${r}-${c}-${Math.random().toString(36).slice(2, 8)}`,
          row: r,
          col: c,
          gem: gemTypes[Math.floor(Math.random() * gemTypes.length)],
          special: 'none',
          moss: nextMoss[r][c],
          isNew: true,
        };
        writeIdx -= 1;
      }
    }
  }
  return sanitizeVoidCells(nextBoard, voidKeys);
}

function shuffleBoardWithVoid(board: BoardCell[][], voidKeys: Set<string>): BoardCell[][] {
  if (voidKeys.size === 0) return shuffleBoard(board);
  const shuffled = shuffleBoard(board);
  return sanitizeVoidCells(shuffled, voidKeys);
}

function expandClearsWithVoid(
  board: BoardCell[][],
  initialKeys: Set<string>,
  voidKeys: Set<string>
) {
  const cleaned = new Set<string>();
  initialKeys.forEach((k) => {
    if (!voidKeys.has(k)) cleaned.add(k);
  });
  const expanded = expandSpecialClears(board, cleaned);
  const clearedKeys = new Set<string>();
  expanded.clearedKeys.forEach((k) => {
    if (!voidKeys.has(k)) clearedKeys.add(k);
  });
  return {
    clearedKeys,
    triggeredSpecialCount: expanded.triggeredSpecialCount,
    hadBombOrRainbow: expanded.hadBombOrRainbow,
    detonatedSpecials: expanded.detonatedSpecials.filter(
      (d) => !voidKeys.has(cellKey(d.row, d.col))
    ),
  };
}

// Distinct 0.2s-readable silhouettes for the three special families (wave 2).
// The underlying gem colour is kept, so colour-matching still reads instantly.
function SpecialBadge({special}: {special: 'row' | 'col' | 'bomb' | 'rainbow'}) {
  if (special === 'rainbow') {
    return (
      <svg
        viewBox="0 0 64 64"
        className="special-clover-spin w-full h-full"
        aria-hidden="true"
      >
        <g stroke="#4A2E1B" strokeWidth="3" strokeLinejoin="round">
          <path d="M32 30 C24 14 12 12 10 20 C8 28 18 32 26 32 Z" fill="#4CAF50" />
          <path d="M34 30 C42 14 54 12 56 20 C58 28 48 32 40 32 Z" fill="#FDE047" />
          <path d="M32 34 C24 50 12 52 10 44 C8 36 18 32 26 32 Z" fill="#F472B6" />
          <path d="M34 34 C42 50 54 52 56 44 C58 36 48 32 40 32 Z" fill="#38BDF8" />
        </g>
        <circle cx="32" cy="32" r="8" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="3" />
        <circle cx="32" cy="32" r="3.2" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="1.8" />
      </svg>
    );
  }
  if (special === 'bomb') {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <path
          d="M20 22 C20 12 27 6 32 6 C37 6 28 14 28 20"
          fill="none"
          stroke="#4A2E1B"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="32" cy="36" r="20" fill="none" stroke="#FFF8E7" strokeWidth="5" />
        <circle cx="32" cy="36" r="20" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="3.5" />
        <path d="M18 30 Q32 38 46 30" fill="none" stroke="#4A2E1B" strokeWidth="3" strokeLinecap="round" />
        <path d="M20 44 Q32 50 44 44" fill="none" stroke="#4A2E1B" strokeWidth="3" strokeLinecap="round" />
        <polygon
          className="special-bomb-fuse"
          points="33,2 35,9 42,9 36.5,13.5 38.5,21 33,16.8 27.5,21 29.5,13.5 24,9 31,9"
          fill="#FDE047"
          stroke="#4A2E1B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  const horizontal = special === 'row';
  return (
    <svg
      viewBox="0 0 64 64"
      className="special-sunbeam-glow w-full h-full"
      aria-hidden="true"
    >
      <rect
        x={horizontal ? 4 : 24}
        y={horizontal ? 24 : 4}
        width={horizontal ? 56 : 16}
        height={horizontal ? 16 : 56}
        rx="8"
        fill="#FFF8E7"
        stroke="#4A2E1B"
        strokeWidth="3"
      />
      {horizontal ? (
        <>
          <path d="M14 32 L24 24 L24 40 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M50 32 L40 24 L40 40 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="6" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.4" />
        </>
      ) : (
        <>
          <path d="M32 14 L24 24 L40 24 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M32 50 L24 40 L40 40 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="6" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.4" />
        </>
      )}
    </svg>
  );
}

function applyWinStreakSpecials(
  board: BoardCell[][],
  streakCount: number,
  isTutorial?: boolean,
  tutorialKind?: TutorialKind
): {board: BoardCell[][]; spawnedKeys: Set<string>} {
  const count = Math.min(Math.max(0, Math.floor(streakCount)), 3);
  // Void cells use the rainbow sentinel, so this guard is belt-and-braces:
  // streak/pre-level spawns must never land on a void cell.
  if (count <= 0) return {board, spawnedKeys: new Set()};

  const excluded = new Set<string>();
  if (isTutorial) {
    const pair = getTutorialInitialPair(tutorialKind);
    if (pair) {
      excluded.add(cellKey(pair[0][0], pair[0][1]));
      excluded.add(cellKey(pair[1][0], pair[1][1]));
    }
  }

  const candidates: Array<[number, number]> = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      const cell = board[r][c];
      if (cell.special === 'none' && !isVoidCell(cell) && !cell.moss && !excluded.has(cellKey(r, c))) {
        candidates.push([r, c]);
      }
    }
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const next = cloneBoard(board);
  const spawnedKeys = new Set<string>();
  const specialPool = ['row', 'col', 'bomb'] as const;

  for (let i = 0; i < Math.min(count, candidates.length); i++) {
    const [r, c] = candidates[i];
    next[r][c].special = specialPool[Math.floor(Math.random() * specialPool.length)];
    spawnedKeys.add(cellKey(r, c));
  }

  return {board: next, spawnedKeys};
}

// Pre-level boosters: place the picked Sunbeam/Bomb on fresh cells (never on
// moss, already-special cells, tutorial-guide cells, or each other).
function applyPreLevelSpecials(
  board: BoardCell[][],
  selected: SelectedPreBoosters | null | undefined,
  isTutorial?: boolean,
  tutorialKind?: TutorialKind
): BoardCell[][] {
  if (!selected || (!selected.sunbeam && !selected.bomb)) return board;

  const excluded = new Set<string>();
  if (isTutorial) {
    const pair = getTutorialInitialPair(tutorialKind);
    if (pair) {
      excluded.add(cellKey(pair[0][0], pair[0][1]));
      excluded.add(cellKey(pair[1][0], pair[1][1]));
    }
  }

  const candidates: Array<[number, number]> = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      const cell = board[r][c];
      if (cell.special === 'none' && !isVoidCell(cell) && !cell.moss && !excluded.has(cellKey(r, c))) {
        candidates.push([r, c]);
      }
    }
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const next = cloneBoard(board);
  let cursor = 0;
  const place = (special: 'row' | 'col' | 'bomb') => {
    if (cursor >= candidates.length) return;
    const [r, c] = candidates[cursor];
    cursor += 1;
    next[r][c].special = special;
  };

  if (selected.sunbeam) place(Math.random() > 0.5 ? 'row' : 'col');
  if (selected.bomb) place('bomb');
  return next;
}

export const Match3Screen: React.FC<Match3ScreenProps> = ({
  save,
  mode,
  levelId,
  onExitHome,
  onOpenSanctuary,
  onStartNextLevel,
  onReplayLevel,
  preLevelCritterId,
  preLevelBoosters,
  preLevelSessionId,
  onConsumePreBoosters,
  onToggleHighGraphics,
  onUseBooster,
  onTriggerRewardBurst,
  onMatchEvent,
  onLevelVictory,
  onWinStreakReset,
  onEndlessFinished,
  onMarkCritterSkillTried,
  onEquipCritterAndTryNext,
  onRegisterBackHandler,
}) => {
  const lang = save.language;
  const highGfx = save.highGraphics;
  const isDemoMode = useMemo(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('demo') === '1',
    []
  );
  const level = useMemo(() => getLevelById(levelId), [levelId]);
  const voidKeys = useMemo<Set<string>>(
    () =>
      buildVoidKeySet(
        mode === 'campaign' ? (level as {voidCells?: VoidCell[]}).voidCells : undefined
      ),
    [level, mode]
  );
  const boardBg = useMemo(
    () => getBackgroundById(save.boardBackgroundId),
    [save.boardBackgroundId]
  );
  const activeBuffs = useMemo(() => computeActiveBuffs(save), [save]);
  const activeCritterId = preLevelCritterId ?? save.activeCompanionId;
  const companion = useMemo(
    () => getCritterById(activeCritterId),
    [activeCritterId]
  );
  const companionProg = save.critters[companion.id];
  const baseChargeNeeded = Math.max(
    6,
    companion.skill.baseChargeNeeded - (companionProg.bondLevel - 1)
  );
  const chargeNeeded = Math.max(
    4,
    Math.round(baseChargeNeeded / (1 + activeBuffs.skillChargeBoostPct / 100))
  );
  const isFirstSkillTrial =
    mode === 'campaign' &&
    level.tutorialKind !== 'match3' &&
    !(save.triedCritterSkills ?? []).includes(companion.id);
  const initialMoves =
    (mode === 'endless' ? 20 : level.moves) +
    activeBuffs.extraMoves +
    (mode === 'campaign' && preLevelBoosters?.extraMoves ? 3 : 0);
  const activeGemTypes = mode === 'endless' ? ENDLESS_GEMS : level.gemTypes;

  const [board, setBoard] = useState<BoardCell[][]>(() =>
    makeVoidBoard(
      activeGemTypes,
      mode === 'campaign' ? level.mossPositions : [],
      mode === 'campaign' ? level.tutorialKind : undefined,
      voidKeys
    )
  );
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [movesLeft, setMovesLeft] = useState(initialMoves);
  const [movesUsed, setMovesUsed] = useState(0);
  const [score, setScore] = useState(0);
  const [collected, setCollected] = useState<Record<GemType, number>>({
    leaf: 0,
    acorn: 0,
    berry: 0,
    blossom: 0,
    mushroom: 0,
    amber: 0,
  });
  const [mossCleared, setMossCleared] = useState(0);
  const [specialsTriggered, setSpecialsTriggered] = useState(0);
  const [skillCharge, setSkillCharge] = useState(
    isDemoMode
      ? Math.max(1, chargeNeeded - 8)
      : mode === 'campaign' && level.tutorialKind === 'match3'
        ? Math.max(0, chargeNeeded - 3)
        : isFirstSkillTrial
          ? Math.ceil(chargeNeeded * 0.6)
          : 0
  );
  const [matchedFlashKeys, setMatchedFlashKeys] = useState<Set<string>>(new Set());
  const [hintKeys, setHintKeys] = useState<Set<string>>(new Set());
  const [hintPair, setHintPair] = useState<[[number, number], [number, number]] | null>(null);
  const [vfxBurst, setVfxBurst] = useState<BoardVfxBurst | null>(null);
  const [skillBanner, setSkillBanner] = useState<SkillCastBanner | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [streakSpawnKeys, setStreakSpawnKeys] = useState<Set<string>>(new Set());
  const saveWinStreakRef = useRef(save.winStreak ?? 0);
  saveWinStreakRef.current = save.winStreak ?? 0;
  // Pre-level boosters for this session: applied on board gen, then deducted
  // from inventory exactly once at the first valid swap (see attemptSwap).
  const preLevelBoostersRef = useRef<{
    selected: SelectedPreBoosters | null;
    consumed: boolean;
    sessionId: number | null;
  }>({
    selected: mode === 'campaign' ? preLevelBoosters ?? null : null,
    consumed: false,
    sessionId: preLevelSessionId ?? null,
  });
  // A new modal confirm (incl. Next/Replay from the end screen) must start a
  // fresh pre-level session instead of reusing the previous board's ref.
  if (preLevelBoostersRef.current.sessionId !== (preLevelSessionId ?? null)) {
    preLevelBoostersRef.current = {
      selected: mode === 'campaign' ? preLevelBoosters ?? null : null,
      consumed: false,
      sessionId: preLevelSessionId ?? null,
    };
  }
  const consumePreBoostersOnce = useCallback(() => {
    const ref = preLevelBoostersRef.current;
    if (ref.consumed || !ref.selected || !onConsumePreBoosters) return;
    ref.consumed = true;
    onConsumePreBoosters(ref.selected);
  }, [onConsumePreBoosters]);
  const [boardShaking, setBoardShaking] = useState(false);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
  const reachedStarsRef = useRef(0);
  const [bouncingStarIdx, setBouncingStarIdx] = useState<number | null>(null);
  const [flyingTokens, setFlyingTokens] = useState<FlyingObjectiveToken[]>([]);
  // Wave 3 game-feel: HUD chip pulse, goal-cleared pill, onomatopoeia/combo
  // stickers, pet-skill beams, edge mascot pulse, victory score count-up.
  const [hudPulse, setHudPulse] = useState<{idx: number; key: number} | null>(null);
  const [goalClearedPill, setGoalClearedPill] = useState<number | null>(null);
  const [goalPillPos, setGoalPillPos] = useState<{x: number; y: number} | null>(null);
  const [feelWords, setFeelWords] = useState<FeelWord[]>([]);
  const [skillBeams, setSkillBeams] = useState<SkillBeam[]>([]);
  const [edgeMascotPulse, setEdgeMascotPulse] = useState(0);
  const [displayScore, setDisplayScore] = useState(0);
  const [activeBooster, setActiveBooster] = useState<'paw' | 'cross' | null>(null);
  const [bonusTimeActive, setBonusTimeActive] = useState(false);
  const [critterReaction, setCritterReaction] = useState<ReactionType>('idle');
  const [endState, setEndState] = useState<
    | null
    | {
        type: 'victory';
        finalScore: number;
        stars: number;
        treatsEarned: number;
        coinsEarned: number;
        newlyUnlocked: CritterId[];
      }
    | {type: 'defeat'}
    | {
        type: 'endlessOver';
        finalScore: number;
        treatsEarned: number;
        coinsEarned: number;
        isNewBest: boolean;
      }
  >(null);

  const runIdRef = useRef(0);
  const vfxIdRef = useRef(0);
  const floatIdRef = useRef(0);
  const tokenIdRef = useRef(0);
  const skipBonusRef = useRef(false);
  const boardGridRef = useRef<HTMLDivElement | null>(null);
  const objectiveChipRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const skillButtonRef = useRef<HTMLButtonElement | null>(null);
  const hudPulseTimers = useRef<Map<number, number>>(new Map());
  const timersRef = useRef<Set<number>>(new Set());
  const goalDoneRef = useRef<Set<number>>(new Set());
  const feelIdRef = useRef(0);
  const beamIdRef = useRef(0);
  const reducedMotionRef = useRef(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const scheduleTimeout = useCallback((fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current.clear();
    hudPulseTimers.current.forEach((id) => window.clearTimeout(id));
    hudPulseTimers.current.clear();
  }, []);

  const pulseObjectiveChip = useCallback((idx: number) => {
    setHudPulse((prev) => ({idx, key: (prev?.key ?? 0) + 1}));
    const existing = hudPulseTimers.current.get(idx);
    if (existing) {
      window.clearTimeout(existing);
      timersRef.current.delete(existing);
    }
    hudPulseTimers.current.set(
      idx,
      scheduleTimeout(() => {
        hudPulseTimers.current.delete(idx);
        setHudPulse((prev) => (prev?.idx === idx ? null : prev));
      }, 340)
    );
    // Light chime when a flying objective token lands on its HUD chip (~60ms throttle inside sound engine)
    soundEngine.playObjectiveTargetHit();
  }, [scheduleTimeout]);

  const spawnFeelWord = useCallback(
    (text: string, center: {row: number; col: number}, variant: 'pop' | 'combo') => {
      if (reducedMotionRef.current) return;
      feelIdRef.current += 1;
      const fid = feelIdRef.current;
      setFeelWords((prev) => {
        const occupied = (r: number, c: number) =>
          prev.some((w) => Math.abs(w.row - r) < 1.3 && Math.abs(w.col - c) < 1.8);
        let rowPos = center.row;
        let colPos = center.col;
        if (occupied(rowPos, colPos)) {
          const offsets: Array<[number, number]> = [
            [-1.1, -0.9],
            [-1.1, 0.9],
            [1.1, -0.9],
            [1.1, 0.9],
            [-1.7, 0],
            [1.7, 0],
          ];
          for (const [dr, dc] of offsets) {
            const candR = Math.min(BOARD_SIZE - 0.7, Math.max(0.7, rowPos + dr));
            const candC = Math.min(BOARD_SIZE - 0.8, Math.max(0.8, colPos + dc));
            if (!occupied(candR, candC)) {
              rowPos = candR;
              colPos = candC;
              break;
            }
          }
        }
        return [...prev.slice(-1), {id: fid, text, row: rowPos, col: colPos, variant}];
      });
      scheduleTimeout(() => {
        setFeelWords((prev) => prev.filter((w) => w.id !== fid));
      }, 920);
    },
    [scheduleTimeout]
  );

  const cellCenterPx = useCallback((row: number, col: number) => {
    const gridEl = boardGridRef.current;
    if (!gridEl) return null;
    const rect = gridEl.getBoundingClientRect();
    if (rect.width === 0) return null;
    return {
      x: rect.left + ((col + 0.5) / BOARD_SIZE) * rect.width,
      y: rect.top + ((row + 0.5) / BOARD_SIZE) * rect.height,
    };
  }, []);

  const spawnObjectiveFlyers = useCallback(
    (clearedCells: Array<{row: number; col: number; gem: GemType; moss: boolean}>, specialsCount: number) => {
      if (mode !== 'campaign') return;
      const gridEl = boardGridRef.current;
      if (!gridEl) return;
      const gridRect = gridEl.getBoundingClientRect();
      if (gridRect.width === 0 || gridRect.height === 0) return;

      const cellW = gridRect.width / BOARD_SIZE;
      const cellH = gridRect.height / BOARD_SIZE;
      const created: FlyingObjectiveToken[] = [];

      level.objectives.forEach((obj, objIdx) => {
        const targetEl = objectiveChipRefs.current[objIdx];
        if (!targetEl) return;
        const tRect = targetEl.getBoundingClientRect();
        const endX = tRect.left + tRect.width / 2;
        const endY = tRect.top + tRect.height / 2;

        if (obj.type === 'collect' && obj.gem) {
          const matching = clearedCells.filter((c) => c.gem === obj.gem).slice(0, 4);
          matching.forEach((c) => {
            tokenIdRef.current += 1;
            created.push({
              id: tokenIdRef.current,
              startX: gridRect.left + (c.col + 0.5) * cellW,
              startY: gridRect.top + (c.row + 0.5) * cellH,
              endX,
              endY,
              kind: 'gem',
              gem: obj.gem,
              objectiveIdx: objIdx,
            });
          });
        } else if (obj.type === 'moss') {
          const mossy = clearedCells.filter((c) => c.moss).slice(0, 4);
          mossy.forEach((c) => {
            tokenIdRef.current += 1;
            created.push({
              id: tokenIdRef.current,
              startX: gridRect.left + (c.col + 0.5) * cellW,
              startY: gridRect.top + (c.row + 0.5) * cellH,
              endX,
              endY,
              kind: 'moss',
              objectiveIdx: objIdx,
            });
          });
        } else if (obj.type === 'specials' && specialsCount > 0 && clearedCells.length > 0) {
          const anchor = clearedCells[0];
          tokenIdRef.current += 1;
          created.push({
            id: tokenIdRef.current,
            startX: gridRect.left + (anchor.col + 0.5) * cellW,
            startY: gridRect.top + (anchor.row + 0.5) * cellH,
            endX,
            endY,
            kind: 'specials',
            objectiveIdx: objIdx,
          });
        }
      });

      if (created.length === 0) return;
      // Wave 3: hard pool cap of 8 concurrent flyers (big combos drop extras).
      const limited = created.slice(0, 8);
      const ids = new Set(limited.map((tItem) => tItem.id));
      setFlyingTokens((prev) => [...prev, ...limited].slice(-8));
      scheduleTimeout(() => {
        setFlyingTokens((prev) => prev.filter((tItem) => !ids.has(tItem.id)));
      }, 740);
      limited.forEach((tItem, idx) => {
        scheduleTimeout(
          () => pulseObjectiveChip(tItem.objectiveIdx),
          reducedMotionRef.current ? 0 : 540 + idx * 45
        );
      });
    },
    [level.objectives, mode, pulseObjectiveChip, scheduleTimeout]
  );

  const spawnFloatingScore = useCallback(
    (keys: Set<string>, points: number, isBig = false, anchor?: {row: number; col: number}) => {
      if (keys.size === 0 || points <= 0) return;
      let rowPos: number;
      let colPos: number;
      if (anchor) {
        rowPos = anchor.row;
        colPos = anchor.col;
      } else {
        let sumR = 0;
        let sumC = 0;
        keys.forEach((k) => {
          const [r, c] = parseKey(k);
          sumR += r;
          sumC += c;
        });
        rowPos = sumR / keys.size;
        colPos = sumC / keys.size;
      }
      floatIdRef.current += 1;
      const fid = floatIdRef.current;
      setFloatingScores((prev) => {
        const collides = (r: number, c: number) =>
          prev.some((item) => Math.abs(item.row - r) < 1.15 && Math.abs(item.col - c) < 1.65);

        if (collides(rowPos, colPos)) {
          const offsets: Array<[number, number]> = [
            [-0.85, -0.75],
            [-0.85, 0.75],
            [0.85, -0.75],
            [0.85, 0.75],
            [-1.25, 0],
            [1.25, 0],
          ];
          for (const [dr, dc] of offsets) {
            const candR = Math.min(BOARD_SIZE - 0.6, Math.max(0.6, rowPos + dr));
            const candC = Math.min(BOARD_SIZE - 0.7, Math.max(0.7, colPos + dc));
            if (!collides(candR, candC)) {
              rowPos = candR;
              colPos = candC;
              break;
            }
          }
        }
        return [
          ...prev.slice(-6),
          {id: fid, row: rowPos, col: colPos, text: `+${points}`, isBig},
        ];
      });
      scheduleTimeout(() => {
        setFloatingScores((prev) => prev.filter((item) => item.id !== fid));
      }, 720);
    },
    [scheduleTimeout]
  );
  const swipeStartRef = useRef<{
    row: number;
    col: number;
    x: number;
    y: number;
    swiped: boolean;
  } | null>(null);
  const stateRef = useRef({
    score: 0,
    movesLeft: initialMoves,
    collected: {leaf: 0, acorn: 0, berry: 0, blossom: 0, mushroom: 0, amber: 0} as Record<
      GemType,
      number
    >,
    mossCleared: 0,
    specialsTriggered: 0,
    skillCharge: isDemoMode
      ? Math.max(1, chargeNeeded - 8)
      : mode === 'campaign' && level.tutorialKind === 'match3'
        ? Math.max(0, chargeNeeded - 3)
        : 0,
  });

  const triggerSpecialVfx = useCallback(
    (items: DetonatedSpecial[]) => {
      if (items.length === 0) return;
      vfxIdRef.current += 1;
      const burstId = vfxIdRef.current;
      setVfxBurst({id: burstId, items});
      scheduleTimeout(
        () => {
          setVfxBurst((prev) => (prev?.id === burstId ? null : prev));
        },
        highGfx ? 520 : 300
      );
    },
    [highGfx, scheduleTimeout]
  );

  const resetGame = useCallback((forceZeroStreak = false) => {
    runIdRef.current += 1;
    clearAllTimers();
    skipBonusRef.current = false;
    const initMoves =
      initialMoves -
      (mode === 'campaign' &&
      preLevelBoosters?.extraMoves &&
      preLevelBoostersRef.current.consumed
        ? 3
        : 0);
    const initCharge = isDemoMode
      ? Math.max(1, chargeNeeded - 8)
      : mode === 'campaign' && level.tutorialKind === 'match3'
        ? Math.max(0, chargeNeeded - 3)
        : isFirstSkillTrial
          ? Math.ceil(chargeNeeded * 0.6)
          : 0;
    const baseBoard = makeVoidBoard(
      activeGemTypes,
      mode === 'campaign' ? level.mossPositions : [],
      mode === 'campaign' ? level.tutorialKind : undefined,
      voidKeys
    );
    const activeStreak =
      mode === 'campaign' && !forceZeroStreak ? saveWinStreakRef.current : 0;
    const preBoostersActive =
      mode === 'campaign' && !preLevelBoostersRef.current.consumed
        ? preLevelBoostersRef.current.selected
        : null;
    const {board: streakBoard, spawnedKeys} = applyWinStreakSpecials(
      baseBoard,
      activeStreak,
      level.isTutorial,
      level.tutorialKind
    );
    const freshBoard = applyPreLevelSpecials(
      streakBoard,
      preBoostersActive,
      level.isTutorial,
      level.tutorialKind
    );
    stateRef.current = {
      score: 0,
      movesLeft: initMoves,
      collected: {leaf: 0, acorn: 0, berry: 0, blossom: 0, mushroom: 0, amber: 0},
      mossCleared: 0,
      specialsTriggered: 0,
      skillCharge: initCharge,
    };
    setBoard(freshBoard);
    setSelected(null);
    setIsBusy(false);
    setIsPaused(false);
    setMovesLeft(initMoves);
    setMovesUsed(0);
    setScore(0);
    setCollected({leaf: 0, acorn: 0, berry: 0, blossom: 0, mushroom: 0, amber: 0});
    setMossCleared(0);
    setSpecialsTriggered(0);
    setSkillCharge(initCharge);
    setMatchedFlashKeys(new Set());
    setHintKeys(new Set());
    setHintPair(null);
    setVfxBurst(null);
    setSkillBanner(null);
    goalDoneRef.current.clear();
    setStreakSpawnKeys(spawnedKeys);
    const hasPreBoosterSpecial =
      preBoostersActive?.sunbeam === true || preBoostersActive?.bomb === true;
    if (spawnedKeys.size > 0) {
      setStatusToast(t(lang, 'cozyLanternsBonusToast'));
      scheduleTimeout(() => setStreakSpawnKeys(new Set()), 900);
      scheduleTimeout(() => setStatusToast(null), 2000);
    } else if (hasPreBoosterSpecial) {
      setStatusToast(t(lang, 'preBoostersReadyToast'));
      scheduleTimeout(() => setStatusToast(null), 2000);
    } else {
      setStatusToast(null);
    }
    setFloatingScores([]);
    reachedStarsRef.current = 0;
    setBouncingStarIdx(null);
    setFlyingTokens([]);
    setHudPulse(null);
    setGoalClearedPill(null);
    setFeelWords([]);
    setSkillBeams([]);
    setEdgeMascotPulse(0);
    setDisplayScore(0);
    setActiveBooster(null);
    setBonusTimeActive(false);
    setCritterReaction('idle');
    setEndState(null);
  }, [activeGemTypes, chargeNeeded, clearAllTimers, initialMoves, isDemoMode, isFirstSkillTrial, lang, level, mode, preLevelBoosters, scheduleTimeout, voidKeys]);

  useEffect(() => {
    resetGame();
  }, [levelId, mode, resetGame]);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  // Wave 3: anchor the goal-cleared pill to the finished chip (fixed layer,
  // so the HUD scroll container never clips it).
  useEffect(() => {
    if (goalClearedPill === null) {
      setGoalPillPos(null);
      return;
    }
    const el = objectiveChipRefs.current[goalClearedPill];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setGoalPillPos({x: rect.left + rect.width / 2, y: rect.bottom + 8});
  }, [goalClearedPill]);

  // DEV-only debug hook for playwright-core + system Chrome (viewport 390x844) / develop-web-game skills.
  // Guarded by import.meta.env.DEV so production (Capacitor APK) builds tree-shake it out.
  useEffect(() => {
    if (!import.meta.env.DEV) return;

    const encodeCell = (cell: BoardCell | undefined): string => {
      if (!cell) return 'empty';
      if (isVoidCell(cell) || voidKeys.has(cellKey(cell.row, cell.col))) return 'void';
      let text: string = cell.gem;
      if (cell.special === 'bomb') text = 'bomb';
      else if (cell.special === 'rainbow') text = 'rainbow';
      else if (cell.special === 'row') text = `${cell.gem}+sunbeam_h`;
      else if (cell.special === 'col') text = `${cell.gem}+sunbeam_v`;
      if (cell.moss) text += '+moss';
      return text;
    };

    const collectValidMoves = (currentBoard: BoardCell[][]) => {
      const moves: Array<{from: [number, number]; to: [number, number]}> = [];
      const pushMove = (move: [[number, number], [number, number]] | null) => {
        if (!move) return;
        const [[r1, c1], [r2, c2]] = move;
        const key = `${r1},${c1}->${r2},${c2}`;
        if (moves.some((m) => `${m.from[0]},${m.from[1]}->${m.to[0]},${m.to[1]}` === key)) return;
        moves.push({from: [r1, c1], to: [r2, c2]});
      };

      // Tutorial levels plant a guaranteed first move (same source as the on-screen hint).
      if (mode === 'campaign' && level.isTutorial && movesUsed === 0) {
        pushMove(getTutorialInitialPair(level.tutorialKind));
      }

      // Reuse findValidMove order: special-pair swaps first, then swap-producing matches.
      // findValidMove returns a single move, so search again from each next candidate cell
      // by temporarily scanning with the same rules used inside findValidMove.
      const remaining: Array<[[number, number], [number, number]]> = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
          for (const [dr, dc] of [
            [0, 1],
            [1, 0],
          ] as Array<[number, number]>) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= BOARD_SIZE || nc >= BOARD_SIZE) continue;
            const a = currentBoard[r][c];
            const b = currentBoard[nr][nc];
            if (!a || !b) continue;
            if (
              voidKeys.has(cellKey(r, c)) ||
              voidKeys.has(cellKey(nr, nc)) ||
              isVoidCell(a) ||
              isVoidCell(b)
            ) {
              continue;
            }
            if (
              a.special === 'rainbow' ||
              b.special === 'rainbow' ||
              (a.special !== 'none' && b.special !== 'none')
            ) {
              remaining.push([
                [r, c],
                [nr, nc],
              ]);
              continue;
            }
            const copy = cloneBoard(currentBoard);
            copy[r][c] = {...b, row: r, col: c};
            copy[nr][nc] = {...a, row: nr, col: nc};
            if (findMatches(copy).matchedKeys.size > 0) {
              remaining.push([
                [r, c],
                [nr, nc],
              ]);
            }
          }
        }
      }
      // Keep findValidMove's first result at the front when it exists.
      const first = findValidMoveVoid(currentBoard, voidKeys);
      if (first) pushMove(first);
      for (const move of remaining) {
        if (moves.length >= 3) break;
        pushMove(move);
      }
      return moves.slice(0, 3);
    };

    window.render_game_to_text = () => {
      const rect = boardGridRef.current?.getBoundingClientRect();
      const phase = endState
        ? endState.type === 'defeat'
          ? 'lost'
          : 'won'
        : bonusTimeActive
          ? 'bonus'
          : isBusy
            ? 'animating'
            : 'idle';

      const goals =
        mode === 'campaign'
          ? level.objectives.map((obj) => {
              let current = 0;
              if (obj.type === 'score') current = stateRef.current.score;
              else if (obj.type === 'moss') current = stateRef.current.mossCleared;
              else if (obj.type === 'specials') current = stateRef.current.specialsTriggered;
              else if (obj.type === 'collect' && obj.gem)
                current = stateRef.current.collected[obj.gem] ?? 0;
              return {
                type: obj.type,
                ...(obj.gem ? {gem: obj.gem} : {}),
                target: obj.target,
                current,
                remaining: Math.max(0, obj.target - current),
              };
            })
          : [];

      return JSON.stringify({
        levelId,
        movesLeft: stateRef.current.movesLeft,
        score: stateRef.current.score,
        starThresholds: level.starThresholds,
        winStreak: saveWinStreakRef.current,
        skillCharge: stateRef.current.skillCharge,
        phase,
        goals,
        boardRect: {
          x: rect?.left ?? 0,
          y: rect?.top ?? 0,
          width: rect?.width ?? 0,
          height: rect?.height ?? 0,
          rows: BOARD_SIZE,
          cols: BOARD_SIZE,
        },
        grid: board.map((row) => row.map((cell) => encodeCell(cell))),
        validMoves: isBusy || endState ? [] : collectValidMoves(board),
      });
    };

    return () => {
      delete window.render_game_to_text;
    };
  }, [board, bonusTimeActive, endState, isBusy, level, levelId, mode, movesUsed]);

  useEffect(() => {
    if (mode !== 'campaign') return;
    const currentStars =
      score >= level.starThresholds[2]
        ? 3
        : score >= level.starThresholds[1]
          ? 2
          : score >= level.starThresholds[0]
            ? 1
            : 0;
    if (currentStars > reachedStarsRef.current) {
      reachedStarsRef.current = currentStars;
      soundEngine.playStarChime(currentStars as 1 | 2 | 3);
      setBouncingStarIdx(currentStars - 1);
      const timer = window.setTimeout(() => {
        setBouncingStarIdx((prev) => (prev === currentStars - 1 ? null : prev));
      }, 360);
      return () => window.clearTimeout(timer);
    }
  }, [score, mode, level.starThresholds]);

  // Wave 3: victory score count-up (~500ms, rAF, reduced-motion safe)
  useEffect(() => {
    if (!endState || endState.type !== 'victory') {
      setDisplayScore(0);
      return;
    }
    const finalScore = endState.finalScore;
    if (reducedMotionRef.current || finalScore <= 0) {
      setDisplayScore(finalScore);
      return;
    }
    let rafId = 0;
    let startTs = 0;
    const tick = (ts: number) => {
      if (startTs === 0) startTs = ts;
      const progress = Math.min(1, (ts - startTs) / 850);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(finalScore * eased));
      if (progress < 1) rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [endState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !endState) {
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [endState]);

  useEffect(() => {
    if (!onRegisterBackHandler) return;
    onRegisterBackHandler(() => {
      if (endState) return false;
      setIsPaused((prev) => !prev);
      return true;
    });
    return () => onRegisterBackHandler(null);
  }, [endState, onRegisterBackHandler]);

  // Guided tutorial highlight for Levels 1, 2, 3 OR idle hint after 4.5s
  useEffect(() => {
    if (isBusy || isPaused || endState) {
      setHintKeys(new Set());
      setHintPair(null);
      return;
    }

    if (mode === 'campaign' && level.isTutorial && movesUsed === 0) {
      const planted = getTutorialInitialPair(level.tutorialKind);
      const move = planted ?? findValidMoveVoid(board, voidKeys);
      if (move) {
        setHintPair(move);
        setHintKeys(new Set([cellKey(move[0][0], move[0][1]), cellKey(move[1][0], move[1][1])]));
      }
      return;
    }

    const timer = window.setTimeout(() => {
      const move = findValidMoveVoid(board, voidKeys);
      if (move) {
        setHintPair(move);
        setHintKeys(new Set([cellKey(move[0][0], move[0][1]), cellKey(move[1][0], move[1][1])]));
      }
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [board, endState, isBusy, isPaused, level.isTutorial, level.tutorialKind, mode, movesUsed, voidKeys]);

  useEffect(() => {
    if (critterReaction === 'idle') return;
    const timer = window.setTimeout(() => setCritterReaction('idle'), 900);
    return () => window.clearTimeout(timer);
  }, [critterReaction]);

  const checkCampaignWin = useCallback(() => {
    if (mode !== 'campaign') return false;
    const st = stateRef.current;
    return level.objectives.every((obj) => {
      if (obj.type === 'score') return st.score >= obj.target;
      if (obj.type === 'moss') return st.mossCleared >= obj.target;
      if (obj.type === 'specials') return st.specialsTriggered >= obj.target;
      if (obj.type === 'collect' && obj.gem) return (st.collected[obj.gem] ?? 0) >= obj.target;
      return true;
    });
  }, [level.objectives, mode]);

  const maybeShowGoalCleared = useCallback(
    (st: typeof stateRef.current) => {
      if (mode !== 'campaign') return;
      level.objectives.forEach((obj, idx) => {
        let current = 0;
        if (obj.type === 'score') current = st.score;
        else if (obj.type === 'moss') current = st.mossCleared;
        else if (obj.type === 'specials') current = st.specialsTriggered;
        else if (obj.type === 'collect' && obj.gem) current = st.collected[obj.gem] ?? 0;
        const doneNow = current >= obj.target;
        if (doneNow && !goalDoneRef.current.has(idx)) {
          goalDoneRef.current.add(idx);
          setGoalClearedPill(idx);
          setEdgeMascotPulse((p) => p + 1);
          scheduleTimeout(
            () => setGoalClearedPill((prev) => (prev === idx ? null : prev)),
            900
          );
        } else if (!doneNow) {
          goalDoneRef.current.delete(idx);
        }
      });
    },
    [level.objectives, mode, scheduleTimeout]
  );

  const runCascadeLoop = useCallback(
    async (
      startingBoard: BoardCell[][],
      myRunId: number,
      initialPreClears?: {
        keys: Set<string>;
        specialsCount: number;
        isMega: boolean;
        detonatedSpecials: DetonatedSpecial[];
      },
      preferredAnchors: string[] = []
    ) => {
      let currentBoard = startingBoard;
      let comboStep = 0;
      const flashMs = highGfx ? 280 : 170;
      const fallMs = highGfx ? 310 : 190;

      if (initialPreClears && initialPreClears.keys.size > 0) {
        comboStep = 1;
        const {keys, specialsCount, isMega, detonatedSpecials} = initialPreClears;
        const gemsBatch: Partial<Record<GemType, number>> = {};
        const clearedCellsInfo: Array<{row: number; col: number; gem: GemType; moss: boolean}> = [];
        let mossHit = 0;

        keys.forEach((k) => {
          const [r, c] = parseKey(k);
          const cell = currentBoard[r]?.[c];
          if (!cell) return;
          gemsBatch[cell.gem] = (gemsBatch[cell.gem] ?? 0) + 1;
          clearedCellsInfo.push({row: r, col: c, gem: cell.gem, moss: cell.moss});
          if (cell.moss) mossHit += 1;
        });

        const points = keys.size * 45 + specialsCount * 120;
        stateRef.current.score += points;
        stateRef.current.mossCleared += mossHit;
        stateRef.current.specialsTriggered += specialsCount;
        for (const [g, count] of Object.entries(gemsBatch) as Array<[GemType, number]>) {
          stateRef.current.collected[g] = (stateRef.current.collected[g] ?? 0) + count;
          if (g === companion.skill.chargeGem || isDemoMode) {
            const delta = g === companion.skill.chargeGem ? count : 1;
            stateRef.current.skillCharge = Math.min(
              chargeNeeded,
              stateRef.current.skillCharge + delta
            );
          }
        }

        if (mode === 'endless' && specialsCount > 0) {
          stateRef.current.movesLeft += 1;
          setMovesLeft(stateRef.current.movesLeft);
          setStatusToast(t(lang, 'bonusMoveEarned'));
          scheduleTimeout(() => setStatusToast(null), 1500);
        }

        setScore(stateRef.current.score);
        setCollected({...stateRef.current.collected});
        setMossCleared(stateRef.current.mossCleared);
        setSpecialsTriggered(stateRef.current.specialsTriggered);
        setSkillCharge(stateRef.current.skillCharge);
        onMatchEvent({gemsCleared: gemsBatch, specialsTriggered: specialsCount});

        setMatchedFlashKeys(new Set(keys));
        spawnFloatingScore(keys, points, isMega || specialsCount > 0);
        spawnObjectiveFlyers(clearedCellsInfo, specialsCount);
        maybeShowGoalCleared(stateRef.current);
        if (isMega || specialsCount > 0 || keys.size >= 4) {
          const firstGem = clearedCellsInfo[0]?.gem;
          const wordKey =
            firstGem === 'leaf' || firstGem === 'mushroom'
              ? 'onomatopoeiaBloom'
              : firstGem === 'acorn' || firstGem === 'amber'
                ? 'onomatopoeiaCrunch'
                : 'onomatopoeiaPop';
          spawnFeelWord(t(lang, wordKey), {
            row: clearedCellsInfo.reduce((s, c) => s + c.row, 0) / Math.max(1, clearedCellsInfo.length),
            col: clearedCellsInfo.reduce((s, c) => s + c.col, 0) / Math.max(1, clearedCellsInfo.length),
          }, 'pop');
        }
        triggerSpecialVfx(detonatedSpecials);
        if (isMega) {
          soundEngine.playRainbowBurst();
          setBoardShaking(true);
          scheduleTimeout(() => setBoardShaking(false), 280);
          setCritterReaction('happy');
        } else {
          soundEngine.playBombBlast();
          if (highGfx) {
            setBoardShaking(true);
            scheduleTimeout(() => setBoardShaking(false), 220);
          }
        }

        await delay(flashMs + 30);
        if (runIdRef.current !== myRunId) return;

        setMatchedFlashKeys(new Set());
        currentBoard = applyGravityWithVoid(currentBoard, keys, [], activeGemTypes, voidKeys);
        setBoard(currentBoard);
        soundEngine.playGemFall();
        await delay(fallMs);
        if (runIdRef.current !== myRunId) return;
      }

      let anchors = preferredAnchors;
      while (true) {
        const analysis = findMatches(currentBoard, anchors);
        anchors = [];
        if (analysis.matchedKeys.size === 0) break;

        comboStep += 1;
        const expanded = expandClearsWithVoid(currentBoard, analysis.matchedKeys, voidKeys);
        const clearedKeys = expanded.clearedKeys;

        const gemsBatch: Partial<Record<GemType, number>> = {};
        const clearedCellsInfo: Array<{row: number; col: number; gem: GemType; moss: boolean}> = [];
        let mossHit = 0;
        clearedKeys.forEach((k) => {
          const [r, c] = parseKey(k);
          const cell = currentBoard[r]?.[c];
          if (!cell) return;
          gemsBatch[cell.gem] = (gemsBatch[cell.gem] ?? 0) + 1;
          clearedCellsInfo.push({row: r, col: c, gem: cell.gem, moss: cell.moss});
          if (cell.moss) mossHit += 1;
        });

        const comboMultiplier = 1 + (comboStep - 1) * 0.45;
        const gainedPoints = Math.round(
          (clearedKeys.size * 35 +
            analysis.specialSpawns.length * 80 +
            expanded.triggeredSpecialCount * 100) *
            comboMultiplier
        );

        stateRef.current.score += gainedPoints;
        stateRef.current.mossCleared += mossHit;
        stateRef.current.specialsTriggered += expanded.triggeredSpecialCount;
        for (const [g, count] of Object.entries(gemsBatch) as Array<[GemType, number]>) {
          stateRef.current.collected[g] = (stateRef.current.collected[g] ?? 0) + count;
          if (g === companion.skill.chargeGem || isDemoMode) {
            const delta = g === companion.skill.chargeGem ? count : 1;
            stateRef.current.skillCharge = Math.min(
              chargeNeeded,
              stateRef.current.skillCharge + delta
            );
          }
        }

        if (mode === 'endless' && (comboStep >= 3 || expanded.triggeredSpecialCount > 0)) {
          stateRef.current.movesLeft += 1;
          setMovesLeft(stateRef.current.movesLeft);
          setStatusToast(t(lang, 'bonusMoveEarned'));
          scheduleTimeout(() => setStatusToast(null), 1500);
        }

        setScore(stateRef.current.score);
        setCollected({...stateRef.current.collected});
        setMossCleared(stateRef.current.mossCleared);
        setSpecialsTriggered(stateRef.current.specialsTriggered);
        setSkillCharge(stateRef.current.skillCharge);
        onMatchEvent({
          gemsCleared: gemsBatch,
          specialsTriggered: expanded.triggeredSpecialCount,
        });

        setMatchedFlashKeys(new Set(clearedKeys));
        spawnFloatingScore(
          clearedKeys,
          gainedPoints,
          comboStep >= 2 || expanded.hadBombOrRainbow
        );
        spawnObjectiveFlyers(clearedCellsInfo, expanded.triggeredSpecialCount);
        maybeShowGoalCleared(stateRef.current);
        // Wave 3: onomatopoeia for 4+ matches / special detonations (combo 1)
        if (
          comboStep === 1 &&
          (analysis.specialSpawns.length > 0 || expanded.triggeredSpecialCount > 0 || clearedKeys.size >= 4)
        ) {
          const firstGem = clearedCellsInfo[0]?.gem;
          const wordKey =
            firstGem === 'leaf' || firstGem === 'mushroom'
              ? 'onomatopoeiaBloom'
              : firstGem === 'acorn' || firstGem === 'amber'
                ? 'onomatopoeiaCrunch'
                : 'onomatopoeiaPop';
          spawnFeelWord(t(lang, wordKey), {
            row: clearedCellsInfo.reduce((s, c) => s + c.row, 0) / Math.max(1, clearedCellsInfo.length),
            col: clearedCellsInfo.reduce((s, c) => s + c.col, 0) / Math.max(1, clearedCellsInfo.length),
          }, 'pop');
        }

        if (expanded.detonatedSpecials.length > 0) {
          triggerSpecialVfx(expanded.detonatedSpecials);
        }

        if (expanded.hadBombOrRainbow || expanded.triggeredSpecialCount > 0) {
          soundEngine.playBombBlast(comboStep);
          setCritterReaction('happy');
          if (highGfx) {
            await delay(65);
            if (runIdRef.current !== myRunId) return;
            setBoardShaking(true);
            scheduleTimeout(() => setBoardShaking(false), 160);
          }
        } else if (analysis.specialSpawns.length > 0) {
          soundEngine.playSpecialCreate(comboStep);
          setCritterReaction('happy');
          if (highGfx) {
            await delay(65);
            if (runIdRef.current !== myRunId) return;
            setBoardShaking(true);
            scheduleTimeout(() => setBoardShaking(false), 160);
          }
        } else {
          const dominantGem = Object.entries(gemsBatch).sort((a, b) => b[1] - a[1])[0]?.[0] as GemType | undefined;
          soundEngine.playMatch(comboStep, dominantGem);
          if (comboStep >= 3 && highGfx) {
            setBoardShaking(true);
            scheduleTimeout(() => setBoardShaking(false), 130);
          }
        }

        if (comboStep >= 2) {
          const wordKey =
            comboStep === 2
              ? 'comboCozy'
              : comboStep === 3
                ? 'comboSweet'
                : 'comboSproutastic';
          spawnFeelWord(`${t(lang, wordKey)} ×${comboStep}`, {
            row: clearedCellsInfo.reduce((s, c) => s + c.row, 0) / Math.max(1, clearedCellsInfo.length),
            col: clearedCellsInfo.reduce((s, c) => s + c.col, 0) / Math.max(1, clearedCellsInfo.length),
          }, 'combo');
          setEdgeMascotPulse((p) => p + 1);
          setCritterReaction('happy');
        }

        await delay(flashMs);
        if (runIdRef.current !== myRunId) return;

        setMatchedFlashKeys(new Set());
        currentBoard = applyGravityWithVoid(
          currentBoard,
          clearedKeys,
          analysis.specialSpawns,
          activeGemTypes,
          voidKeys
        );
        setBoard(currentBoard);
        soundEngine.playGemFall();

        await delay(fallMs);
        if (runIdRef.current !== myRunId) return;
      }

      if (mode === 'campaign' && checkCampaignWin()) {
        let bonusCoinsEarned = 0;

        // Sprout Bonus Time: convert leftover moves into random blasts!
        if (stateRef.current.movesLeft > 0) {
          skipBonusRef.current = false;
          setBonusTimeActive(true);
          setCritterReaction('superDance');
          await delay(460);
          if (runIdRef.current !== myRunId) return;

          let bonusStepIdx = 0;
          while (stateRef.current.movesLeft > 0) {
            if (runIdRef.current !== myRunId) return;

            if (skipBonusRef.current) {
              const remaining = stateRef.current.movesLeft;
              const bulkPts = remaining * 165;
              stateRef.current.score += bulkPts;
              bonusCoinsEarned += remaining * 2;
              stateRef.current.movesLeft = 0;
              setMovesLeft(0);
              setScore(stateRef.current.score);
              soundEngine.playBonusPop(bonusStepIdx + 1);
              break;
            }

            stateRef.current.movesLeft -= 1;
            setMovesLeft(stateRef.current.movesLeft);
            bonusStepIdx += 1;

            const r = Math.floor(Math.random() * BOARD_SIZE);
            const c = Math.floor(Math.random() * BOARD_SIZE);
            const blastKind = (['bomb', 'row', 'col'] as const)[Math.floor(Math.random() * 3)];
            const burstKeys = new Set<string>();

            if (blastKind === 'row') {
              for (let x = 0; x < BOARD_SIZE; x++) burstKeys.add(cellKey(r, x));
            } else if (blastKind === 'col') {
              for (let y = 0; y < BOARD_SIZE; y++) burstKeys.add(cellKey(y, c));
            } else {
              for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                  const nr = r + dr;
                  const nc = c + dc;
                  if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
                    burstKeys.add(cellKey(nr, nc));
                  }
                }
              }
            }

            const bonusPts = 75 + burstKeys.size * 15;
            stateRef.current.score += bonusPts;
            bonusCoinsEarned += 2;
            setScore(stateRef.current.score);

            setMatchedFlashKeys(burstKeys);
            spawnFloatingScore(burstKeys, bonusPts, true, {row: r, col: c});
            triggerSpecialVfx([{row: r, col: c, special: blastKind, gem: currentBoard[r][c].gem}]);
            soundEngine.playBonusPop(bonusStepIdx);
            if (highGfx) {
              setBoardShaking(true);
              scheduleTimeout(() => setBoardShaking(false), 125);
            }

            const flashWait = Math.max(150, 240 - bonusStepIdx * 10);
            const fallWait = Math.max(135, 210 - bonusStepIdx * 8);
            await delay(flashWait);
            if (runIdRef.current !== myRunId) return;
            setMatchedFlashKeys(new Set());
            currentBoard = applyGravityWithVoid(currentBoard, burstKeys, [], activeGemTypes, voidKeys);
            setBoard(currentBoard);
            if (!skipBonusRef.current) {
              await delay(fallWait);
            }
          }

          setBonusTimeActive(false);
        }

        const finalScore = stateRef.current.score;
        let stars = 1;
        if (finalScore >= level.starThresholds[2]) stars = 3;
        else if (finalScore >= level.starThresholds[1]) stars = 2;

        const treatsEarned = level.rewardTreats + (stars === 3 ? 2 : 0);
        const rawCoins = level.rewardCoins + stars * 15 + bonusCoinsEarned;
        const coinsEarned = Math.round(rawCoins * (1 + activeBuffs.coinBonusPct / 100));
        soundEngine.playVictory();
        setCritterReaction('superDance');
        if (typeof window !== 'undefined') {
          onTriggerRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.48, 'mixed');
        }

        const outcome = onLevelVictory({
          levelId: level.id,
          score: finalScore,
          stars,
          treatsEarned,
          coinsEarned,
          isTutorial: Boolean(level.isTutorial),
        });

        setEndState({
          type: 'victory',
          finalScore,
          stars,
          treatsEarned,
          coinsEarned,
          newlyUnlocked: outcome.newlyUnlocked,
        });
        setIsBusy(false);
        return;
      }

      if (stateRef.current.movesLeft <= 0) {
        if (mode === 'endless') {
          const finalScore = stateRef.current.score;
          const treatsEarned = Math.max(1, Math.min(12, Math.floor(finalScore / 500)));
          const coinsEarned = Math.max(20, Math.min(200, Math.floor(finalScore / 25)));
          const {isNewBest} = onEndlessFinished(finalScore, treatsEarned, coinsEarned);
          if (isNewBest) soundEngine.playVictory();
          else soundEngine.playDefeat();
          setEndState({type: 'endlessOver', finalScore, treatsEarned, coinsEarned, isNewBest});
        } else {
          soundEngine.playDefeat();
          onWinStreakReset?.();
          setEndState({type: 'defeat'});
        }
        setIsBusy(false);
        return;
      }

      if (!findValidMoveVoid(currentBoard, voidKeys)) {
        setStatusToast(t(lang, 'noMovesShuffle'));
        await delay(620);
        if (runIdRef.current !== myRunId) return;
        const shuffled = shuffleBoardWithVoid(currentBoard, voidKeys);
        setBoard(shuffled);
        setStatusToast(null);
      }

      setIsBusy(false);
    },
    [
      activeBuffs.coinBonusPct,
      activeGemTypes,
      chargeNeeded,
      checkCampaignWin,
      companion.skill.chargeGem,
      highGfx,
      isDemoMode,
      lang,
      level,
      maybeShowGoalCleared,
      mode,
      onEndlessFinished,
      onLevelVictory,
      onWinStreakReset,
      onMatchEvent,
      onTriggerRewardBurst,
      scheduleTimeout,
      spawnFeelWord,
      spawnFloatingScore,
      spawnObjectiveFlyers,
      triggerSpecialVfx,
      voidKeys,
    ]
  );

  const attemptSwap = useCallback(
    async (posA: [number, number], posB: [number, number]) => {
      if (isBusy || isPaused || endState) return;
      const [r1, c1] = posA;
      const [r2, c2] = posB;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
      if (voidKeys.has(cellKey(r1, c1)) || voidKeys.has(cellKey(r2, c2))) return;

      const myRunId = runIdRef.current;
      setSelected(null);
      setHintKeys(new Set());
      setIsBusy(true);
      soundEngine.playSwap();

      const pairSpecial = resolveSpecialPairSwap(board, posA, posB);
      if (pairSpecial) {
        consumePreBoostersOnce();
        stateRef.current.movesLeft = Math.max(0, stateRef.current.movesLeft - 1);
        setMovesLeft(stateRef.current.movesLeft);
        setMovesUsed((u) => u + 1);
        await runCascadeLoop(pairSpecial.boardMutated, myRunId, {
          keys: pairSpecial.clearedKeys,
          specialsCount: pairSpecial.specialsCount,
          isMega: pairSpecial.isMegaBlast,
          detonatedSpecials: pairSpecial.detonatedSpecials,
        });
        return;
      }

      const swapped = cloneBoard(board);
      const tileA = swapped[r1][c1];
      const tileB = swapped[r2][c2];
      swapped[r1][c1] = {...tileB, row: r1, col: c1, moss: tileA.moss};
      swapped[r2][c2] = {...tileA, row: r2, col: c2, moss: tileB.moss};

      const check = findMatches(swapped, [cellKey(r1, c1), cellKey(r2, c2)]);
      setBoard(swapped);

      if (check.matchedKeys.size === 0) {
        await delay(highGfx ? 220 : 150);
        if (runIdRef.current !== myRunId) return;
        soundEngine.playInvalidSwap();
        setBoard(board);
        await delay(highGfx ? 190 : 140);
        if (runIdRef.current !== myRunId) return;
        setIsBusy(false);
        return;
      }

      consumePreBoostersOnce();
      stateRef.current.movesLeft = Math.max(0, stateRef.current.movesLeft - 1);
      setMovesLeft(stateRef.current.movesLeft);
      setMovesUsed((u) => u + 1);
      await delay(highGfx ? 210 : 140);
      if (runIdRef.current !== myRunId) return;

      await runCascadeLoop(swapped, myRunId, undefined, [cellKey(r1, c1), cellKey(r2, c2)]);
    },
    [board, endState, highGfx, isBusy, isPaused, runCascadeLoop, voidKeys]
  );

  const handleCastCompanionSkill = async () => {
    if (isBusy || isPaused || endState || skillCharge < chargeNeeded) return;
    const myRunId = runIdRef.current;
    if (isFirstSkillTrial) {
      onMarkCritterSkillTried?.(companion.id);
    }
    setIsBusy(true);
    setSelected(null);
    setHintKeys(new Set());

    stateRef.current.skillCharge = 0;
    setSkillCharge(0);
    setCritterReaction('smug');
    setEdgeMascotPulse((p) => p + 1);
    soundEngine.playBombBlast();
    soundEngine.playRainbowBurst();

    // Cinematic Companion Skill Cast Overlay + Screen Shake
    vfxIdRef.current += 1;
    const bannerId = vfxIdRef.current;
    setSkillBanner({
      id: bannerId,
      critterId: companion.id,
      skillName: companion.skill.name[lang],
      color: companion.primaryColor,
    });
    setBoardShaking(true);
    scheduleTimeout(() => setBoardShaking(false), 140);

    await delay(highGfx ? 520 : 300);
    if (runIdRef.current !== myRunId) return;
    setSkillBanner((prev) => (prev?.id === bannerId ? null : prev));
    setCritterReaction('happy');

    const targetGem =
      mode === 'campaign'
        ? level.objectives.find((o) => o.type === 'collect' && o.gem)?.gem
        : undefined;

    const rawSkillResult = executeCritterSkillOnBoard(
      board,
      companion.skill.id,
      companionProg.bondLevel,
      targetGem
    );
    const skillResult = {
      ...rawSkillResult,
      nextBoard: sanitizeVoidCells(rawSkillResult.nextBoard, voidKeys),
      skillVisuals: rawSkillResult.skillVisuals.filter(
        (v) => !voidKeys.has(cellKey(v.row, v.col))
      ),
    };

    if (skillResult.bonusMoves > 0) {
      stateRef.current.movesLeft += skillResult.bonusMoves;
      setMovesLeft(stateRef.current.movesLeft);
    }

    setStatusToast(`${companion.name[lang]} · ${companion.skill.name[lang]}!`);
    scheduleTimeout(() => setStatusToast(null), 1700);
    // Wave 3: light beams fly from the skill button (pet) to the exact cells
    // about to explode/convert, before any blast is applied.
    if (!reducedMotionRef.current && skillButtonRef.current) {
      const originRect = skillButtonRef.current.getBoundingClientRect();
      if (originRect.width > 0) {
        const originX = originRect.left + originRect.width / 2;
        const originY = originRect.top + originRect.height / 2;
        const targetKeys = [...new Set([...skillResult.highlightKeys, ...skillResult.clearedKeys])];
        const picked: string[] = [];
        for (const k of targetKeys) {
          if (picked.length >= 5) break;
          const [tr, tc] = parseKey(k);
          const tooClose = picked.some((pk) => {
            const [pr, pc] = parseKey(pk);
            return Math.abs(pr - tr) + Math.abs(pc - tc) < 2;
          });
          if (!tooClose) picked.push(k);
        }
        if (picked.length < 3 && targetKeys.length > picked.length) {
          picked.push(...targetKeys.slice(picked.length, 3));
        }
        const beams: SkillBeam[] = [];
        for (const k of picked.slice(0, 5)) {
          const [tr, tc] = parseKey(k);
          const center = cellCenterPx(tr, tc);
          if (!center) continue;
          beamIdRef.current += 1;
          beams.push({
            id: beamIdRef.current,
            startX: originX,
            startY: originY,
            endX: center.x,
            endY: center.y,
            color: companion.accentColor,
          });
        }
        if (beams.length > 0) {
          setSkillBeams((prev) => [...prev, ...beams].slice(-5));
          const beamIds = new Set(beams.map((b) => b.id));
          scheduleTimeout(() => {
            setSkillBeams((prev) => prev.filter((b) => !beamIds.has(b.id)));
          }, 430);
          await delay(400);
          if (runIdRef.current !== myRunId) return;
        }
      }
    }
    triggerSpecialVfx(skillResult.skillVisuals);

    setBoard(skillResult.nextBoard);
    maybeShowGoalCleared(stateRef.current);
    await delay(highGfx ? 320 : 190);
    if (runIdRef.current !== myRunId) return;

    if (skillResult.clearedKeys.size > 0) {
      const expanded = expandClearsWithVoid(skillResult.nextBoard, skillResult.clearedKeys, voidKeys);
      await runCascadeLoop(skillResult.nextBoard, myRunId, {
        keys: expanded.clearedKeys,
        specialsCount: Math.max(1, expanded.triggeredSpecialCount),
        isMega: true,
        detonatedSpecials: [...skillResult.skillVisuals, ...expanded.detonatedSpecials],
      });
    } else {
      await runCascadeLoop(skillResult.nextBoard, myRunId);
    }
  };

  const executeTargetBooster = useCallback(
    async (kind: 'paw' | 'cross', row: number, col: number) => {
      if (isBusy || isPaused || endState) return;
      if (voidKeys.has(cellKey(row, col))) return;
      const cost = BOOSTER_COSTS[kind];
      if (!onUseBooster(kind, cost)) {
        setActiveBooster(null);
        setStatusToast(t(lang, 'notEnoughCoins'));
        scheduleTimeout(() => setStatusToast(null), 1600);
        return;
      }

      const myRunId = runIdRef.current;
      setActiveBooster(null);
      setSelected(null);
      setHintKeys(new Set());
      setIsBusy(true);

      const targetKeys = new Set<string>();
      const visuals: DetonatedSpecial[] = [];

      if (kind === 'paw') {
        targetKeys.add(cellKey(row, col));
        visuals.push({row, col, special: 'bomb', gem: board[row][col].gem});
      } else {
        for (let x = 0; x < BOARD_SIZE; x++) targetKeys.add(cellKey(row, x));
        for (let y = 0; y < BOARD_SIZE; y++) targetKeys.add(cellKey(y, col));
        visuals.push({row, col, special: 'row', gem: board[row][col].gem});
        visuals.push({row, col, special: 'col', gem: board[row][col].gem});
      }

      const expanded = expandClearsWithVoid(board, targetKeys, voidKeys);
      await runCascadeLoop(board, myRunId, {
        keys: expanded.clearedKeys,
        specialsCount: Math.max(1, expanded.triggeredSpecialCount),
        isMega: kind === 'cross',
        detonatedSpecials: [...visuals, ...expanded.detonatedSpecials],
      });
    },
    [board, endState, isBusy, isPaused, lang, onUseBooster, runCascadeLoop, scheduleTimeout, voidKeys]
  );

  const handleBoosterClick = (type: BoosterType) => {
    if (isBusy || isPaused || endState) return;
    if (type === 'shuffle') {
      if (!onUseBooster('shuffle', BOOSTER_COSTS.shuffle)) {
        setStatusToast(t(lang, 'notEnoughCoins'));
        scheduleTimeout(() => setStatusToast(null), 1600);
        return;
      }
      soundEngine.playSpecialCreate();
      setActiveBooster(null);
      setSelected(null);
      setHintKeys(new Set());
      setBoard((prev) => shuffleBoardWithVoid(prev, voidKeys));
      setStatusToast(t(lang, 'noMovesShuffle'));
      scheduleTimeout(() => setStatusToast(null), 1200);
      return;
    }

    const freeCount = save.boosters[type];
    const cost = BOOSTER_COSTS[type];
    if (freeCount <= 0 && save.dewCoins < cost) {
      setStatusToast(t(lang, 'notEnoughCoins'));
      scheduleTimeout(() => setStatusToast(null), 1600);
      return;
    }
    soundEngine.playTap();
    setSelected(null);
    setActiveBooster((prev) => (prev === type ? null : type));
  };

  const handleCellPointerDown = (row: number, col: number, e: React.PointerEvent) => {
    if (isBusy || isPaused || endState) return;
    if (voidKeys.has(cellKey(row, col))) return;
    if (activeBooster) return;
    swipeStartRef.current = {row, col, x: e.clientX, y: e.clientY, swiped: false};
  };

  const handleBoardPointerMove = (e: React.PointerEvent) => {
    const start = swipeStartRef.current;
    if (!start || start.swiped || isBusy || isPaused || endState) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = 16;
    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    let targetR = start.row;
    let targetC = start.col;
    if (Math.abs(dx) > Math.abs(dy)) {
      targetC += dx > 0 ? 1 : -1;
    } else {
      targetR += dy > 0 ? 1 : -1;
    }
    start.swiped = true;

    if (targetR >= 0 && targetR < BOARD_SIZE && targetC >= 0 && targetC < BOARD_SIZE) {
      if (voidKeys.has(cellKey(targetR, targetC))) return;
      void attemptSwap([start.row, start.col], [targetR, targetC]);
    }
  };

  const handleCellPointerUp = (row: number, col: number) => {
    if (voidKeys.has(cellKey(row, col))) return;
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (start?.swiped || isBusy || isPaused || endState) return;

    if (activeBooster) {
      void executeTargetBooster(activeBooster, row, col);
      return;
    }

    if (!selected) {
      soundEngine.playTap();
      setSelected([row, col]);
      return;
    }

    const [sr, sc] = selected;
    if (sr === row && sc === col) {
      setSelected(null);
      return;
    }

    if (Math.abs(sr - row) + Math.abs(sc - col) === 1) {
      void attemptSwap([sr, sc], [row, col]);
    } else {
      soundEngine.playTap();
      setSelected([row, col]);
    }
  };

  const skillReady = skillCharge >= chargeNeeded;
  const skillPct = Math.min(100, Math.round((skillCharge / chargeNeeded) * 100));
  const skillRingRadius = 27;
  const skillRingCirc = 2 * Math.PI * skillRingRadius;
  const skillRingOffset = skillRingCirc * (1 - skillPct / 100);

  const effectiveCritterReaction: ReactionType = useMemo(() => {
    if (endState?.type === 'victory') return 'smug';
    if (endState?.type === 'defeat') return 'shocked';
    if (critterReaction !== 'idle') return critterReaction;
    if (movesLeft <= 5 && !endState) return 'shocked';
    if (skillReady) return 'smug';
    return 'focused';
  }, [critterReaction, endState, movesLeft, skillReady]);

  const getTutorialInstruction = (): string | null => {
    if (mode !== 'campaign' || bonusTimeActive || endState) return null;
    if (skillReady) {
      if (isFirstSkillTrial) {
        return `${t(lang, 'critterSkillTrialTip')} ${companion.name[lang]} · ${companion.skill.name[lang]} — ${companion.skill.description[lang]}`;
      }
      if (level.isTutorial) return t(lang, 'tutorialSkillTip');
    }
    if (level.tutorialKind === 'booster_hint' && movesUsed === 0 && save.boosters.paw > 0) {
      return t(lang, 'tutorialBoosterHint');
    }
    if (!level.isTutorial) return null;
    if (level.tutorialKind === 'sunbeam' || level.tutorialKind === 'specials') {
      return movesUsed === 0 ? t(lang, 'tutorialSunbeamStep1') : t(lang, 'tutorialSunbeamStep2');
    }
    if (level.tutorialKind === 'bomb') {
      return movesUsed === 0 ? t(lang, 'tutorialBombStep1') : t(lang, 'tutorialBombStep2');
    }
    if (level.tutorialKind === 'moss') {
      return movesUsed === 0 ? t(lang, 'tutorialMossStep1') : t(lang, 'tutorialMossStep2');
    }
    if (level.tutorialKind === 'rainbow') {
      return movesUsed === 0 ? t(lang, 'tutorialRainbowStep1') : t(lang, 'tutorialRainbowStep2');
    }
    if (level.tutorialKind === 'special_combo') {
      return movesUsed === 0 ? t(lang, 'tutorialComboStep1') : t(lang, 'tutorialComboStep2');
    }
    return movesUsed === 0 ? t(lang, 'tutorialStep1') : t(lang, 'tutorialStep2');
  };

  const renderObjectiveItem = (obj: (typeof level.objectives)[number], idx: number) => {
    let current = 0;
    if (obj.type === 'score') {
      current = score;
    } else if (obj.type === 'moss') {
      current = mossCleared;
    } else if (obj.type === 'specials') {
      current = specialsTriggered;
    } else if (obj.type === 'collect' && obj.gem) {
      current = collected[obj.gem] ?? 0;
    }
    const remaining = Math.max(0, obj.target - current);
    const done = remaining === 0;

    const isPulsing = hudPulse?.idx === idx;
    return (
      <div
        key={idx}
        ref={(el) => {
          objectiveChipRefs.current[idx] = el;
        }}
        data-objective-pulse={isPulsing ? '1' : undefined}
        className={`relative inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-bold shrink-0 ${
          done ? 'bg-[#E4F5E1] text-[#245A27]' : 'text-[#4A2E1B]'
        } ${isPulsing ? 'animate-hud-chip-pop' : ''}`}
      >
        {obj.type === 'collect' && obj.gem ? (
          <div className="w-[18px] h-[18px] shrink-0">
            <GemIcon gem={obj.gem} highGraphics={false} />
          </div>
        ) : obj.type === 'moss' ? (
          <span className="w-4 h-4 rounded bg-[#4CAF50] border-2 border-[#4A2E1B] shrink-0" />
        ) : obj.type === 'specials' ? (
          <Zap className="w-4 h-4 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
        ) : (
          <Star className="w-4 h-4 fill-[#FDE047] text-[#4A2E1B] shrink-0" strokeWidth={2.2} />
        )}
        {done ? (
          <Check className="w-3.5 h-3.5 text-[#245A27] shrink-0" strokeWidth={3} />
        ) : (
          <span className="font-mono-num font-extrabold text-xs leading-none whitespace-nowrap">
            {remaining}
          </span>
        )}
      </div>
    );
  };

  const tutorialTip = getTutorialInstruction();

  return (
    <div className="relative h-[100dvh] w-full flex flex-col bg-[#FFF8E7] text-[#4A2E1B] overflow-hidden select-none">
      {/* Cozy 2D Vector Backdrop */}
      <CozyBackdrop
        variant={boardBg.themeVariant}
        showParticles={highGfx && save.showAmbientParticles}
        particleColor={boardBg.particleColor}
        dimAmount={save.backgroundDim}
      />

      {/* Single-Row Top HUD: Moves (Prominent) + Objectives + Pause */}
      <header
        className="relative z-20 shrink-0 w-full max-w-lg mx-auto px-3 pb-1 flex items-center gap-2"
        style={{paddingTop: 'max(8px, env(safe-area-inset-top))'}}
      >
        {/* Left: Bold Prominent Moves Box */}
        <div
          className={`min-h-[48px] min-w-[66px] rounded-xl border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] flex flex-col items-center justify-center px-2 transition-colors shrink-0 ${
            movesLeft <= 5
              ? 'bg-[#FDE8E1] text-[#C83224] animate-moves-warn'
              : 'bg-[#FFF4CC] text-[#4A2E1B]'
          }`}
        >
          <span className="font-mono-num font-extrabold text-xl leading-none">
            {movesLeft}
          </span>
          <span className="text-[9.5px] font-extrabold uppercase tracking-wide leading-none mt-0.5 opacity-85">
            {t(lang, 'moves')}
          </span>
        </div>

        {/* Center: Compact Objectives & Score Strip */}
        <div className="flex-1 min-w-0 min-h-[48px] rounded-xl border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] bg-[#FFFDF5] px-2.5 py-1 flex flex-col justify-center gap-0.5">
          <div className="flex items-center justify-between gap-2 text-[10.5px] leading-none">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display font-bold text-[#755038] whitespace-nowrap">
                {mode === 'campaign' ? `Lv.${level.id}` : t(lang, 'endlessMode')}
              </span>
              {mode === 'campaign' && (
                <span
                  aria-label={`${t(lang, 'cozyLanternsLabel')}: ${Math.min(save.winStreak ?? 0, 3)}/3`}
                  className="inline-flex items-center gap-0.5 shrink-0"
                >
                  {[0, 1, 2].map((idx) => {
                    const lit = idx < Math.min(save.winStreak ?? 0, 3);
                    return (
                      <svg
                        key={idx}
                        viewBox="0 0 20 24"
                        className={`w-3 h-3.5 ${lit ? 'opacity-100' : 'opacity-30'}`}
                        fill="none"
                        aria-hidden="true"
                      >
                        <path d="M7 3 H13" stroke="var(--cozy-border)" strokeWidth="2.2" strokeLinecap="round" />
                        <rect
                          x="4.5"
                          y="4.5"
                          width="11"
                          height="14"
                          rx="4"
                          fill={lit ? '#FDE047' : 'var(--cozy-card)'}
                          stroke="var(--cozy-border)"
                          strokeWidth="2.2"
                        />
                        {lit && (
                          <path
                            d="M10 8 C11.8 10.2 12 13 10 14.5 C8 13 8.2 10.2 10 8 Z"
                            fill="#E87A3E"
                          />
                        )}
                      </svg>
                    );
                  })}
                </span>
              )}
            </div>
            <span className="font-mono-num font-extrabold text-[#E87A3E] whitespace-nowrap">
              {score.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-center gap-2 flex-nowrap overflow-x-auto">
            {mode === 'campaign' ? (
              level.objectives.map((obj, idx) => renderObjectiveItem(obj, idx))
            ) : (
              <div className="flex items-center gap-1 text-xs font-bold text-[#4A2E1B] whitespace-nowrap">
                <Star className="w-3.5 h-3.5 fill-[#FDE047] text-[#4A2E1B]" strokeWidth={2.2} />
                <span className="font-mono-num text-[#755038]">
                  {Math.max(save.endlessBestScore, score).toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Pause Button (44x44px+ hitbox) */}
        <button
          type="button"
          onClick={() => setIsPaused(true)}
          aria-label={t(lang, 'pause')}
          className="cozy-btn-sm min-h-[48px] min-w-[44px] w-[46px] bg-[#FFFDF5] text-[#4A2E1B] flex items-center justify-center hover:bg-[#FFF4CC] cursor-pointer shrink-0"
        >
          <Pause className="w-5 h-5" strokeWidth={2.7} />
        </button>
      </header>

      {/* Thin Star Progress Bar OR Compact Bonus Time HUD Pill */}
      <div className="relative z-20 shrink-0 w-full max-w-lg mx-auto px-3 pb-1.5">
        {bonusTimeActive && (
          <div className="w-full flex items-center justify-center mb-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FDE047] text-[#4A2E1B] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] px-3.5 py-0.5 font-display text-xs font-extrabold tracking-wide animate-hint-pulse">
              <Sparkles className="w-3.5 h-3.5 text-[#E87A3E]" strokeWidth={2.6} />
              <span>{t(lang, 'sproutBonusTime')}</span>
            </div>
          </div>
        )}
        {mode === 'campaign' ? (
          (() => {
            const maxStar = level.starThresholds[2] || 1;
            const fillPct = Math.min(100, Math.max(0, (score / maxStar) * 100));
            return (
              <div className="relative w-full h-2.5 rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B]">
                <div className="absolute inset-0 rounded-full overflow-hidden">
                  <div
                    className="h-full w-full rounded-full bg-gradient-to-r from-[#FDE047] to-[#E87A3E] transition-transform duration-300 ease-out"
                    style={{
                      transform: `translate3d(${fillPct - 100}%, 0, 0) translateZ(0)`,
                      willChange: 'transform',
                    }}
                  />
                </div>
                {level.starThresholds.map((th, i) => {
                  const posPct = i === 2 ? 98.5 : Math.min(96, Math.max(6, (th / maxStar) * 100));
                  const reached = score >= th;
                  const isBouncing = bouncingStarIdx === i;
                  return (
                    <div
                      key={i}
                      style={{
                        left: `${posPct}%`,
                        transform: `translate3d(-50%, -50%, 0) scale(${isBouncing ? 1.45 : reached ? 1.12 : 1})`,
                      }}
                      className="absolute top-1/2 pointer-events-none transition-transform duration-200 ease-out"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          reached
                            ? 'fill-[#FDE047] text-[#4A2E1B]'
                            : 'fill-[#FFFDF5] text-[#4A2E1B]/55'
                        }`}
                        strokeWidth={2.2}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })()
        ) : !bonusTimeActive ? (
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#755038]">
            <Star className="w-3.5 h-3.5 fill-[#FDE047] text-[#4A2E1B] shrink-0" strokeWidth={2.2} />
            <span className="truncate">{t(lang, 'endlessSubtitle')}</span>
          </div>
        ) : null}
      </div>

      {/* Main Playfield (~75% Screen Area Dedicated to 7x7 Board) */}
      <main
        className="relative z-10 flex-1 min-h-0 w-full max-w-lg mx-auto px-3 sm:px-4 flex flex-col items-center justify-between"
        style={{paddingBottom: 'calc(18px + env(safe-area-inset-bottom, 14px))'}}
      >
        {/* Board Stage Wrapper */}
        <section className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-between pt-1">
          {/* Compact Contextual Floating Tip (Tutorial / Booster Arm / Status — single item, hidden during Bonus Time / End) */}
          <AnimatePresence mode="wait">
            {!(bonusTimeActive || endState) && (activeBooster || statusToast || tutorialTip) && (
              <motion.div
                key={activeBooster ? 'booster' : statusToast ? 'toast' : 'tutorial'}
                initial={{opacity: 0, y: -6}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -4}}
                transition={{duration: 0.14}}
                className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-[440px] flex justify-center"
              >
                {activeBooster ? (
                  <div className="rounded-xl bg-[#FFF4CC] text-[#4A2E1B] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] px-3 py-1 text-xs font-bold text-center">
                    {t(lang, 'boosterTapHint')}
                  </div>
                ) : statusToast ? (
                  <div className="rounded-xl bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] px-3 py-1 text-xs font-bold text-center">
                    {statusToast}
                  </div>
                ) : tutorialTip ? (
                  <p className="text-[11px] sm:text-xs font-bold text-[#4A2E1B] bg-[#FFFDF5]/95 border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] rounded-xl px-3 py-1 text-center leading-snug">
                    {tutorialTip}
                  </p>
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Centered 7x7 Board Area (~75% Mobile Screen Area) */}
          <div className="flex-1 min-h-0 w-full flex items-center justify-center">
            <div className="relative w-full max-w-[min(93vw,476px)] sm:max-w-[496px]">
              {/* Wave 3: Edge mascot peeking at the top-right rim of the board
                  frame (outside the grid, no horizontal overflow at 390px). */}
              <div
                data-testid="board-edge-mascot"
                className="absolute -top-4 right-1 sm:-top-5 sm:right-2 z-30 pointer-events-none"
                aria-hidden="true"
              >
                <motion.div
                  key={edgeMascotPulse}
                  initial={{y: 0, rotate: 0}}
                  animate={
                    edgeMascotPulse > 0
                      ? {y: [0, -10, 2, -5, 0], rotate: [0, -6, 5, -2, 0]}
                      : {y: 0, rotate: 0}
                  }
                  transition={{duration: 0.7, ease: 'easeOut'}}
                >
                  <CritterPuppet
                    id={companion.id}
                    reaction={edgeMascotPulse > 0 ? 'happy' : critterReaction}
                    accessoryId={companion.id === 'momo' ? save.equippedAccessoryId : 'none'}
                    size={44}
                    interactive={false}
                  />
                </motion.div>
              </div>
              {/* Wave 3: Onomatopoeia / Combo stickers near the blast center
                  (max 2, offset when overlapping; pointer-events none so the
                  16px instant swipe is never blocked). */}
              <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
                <AnimatePresence>
                  {feelWords.map((w) => (
                    <motion.span
                      key={w.id}
                      initial={{opacity: 0, scale: 0.5, rotate: -8, y: 6, x: '-50%'}}
                      animate={{opacity: [0, 1, 1, 0], scale: [0.5, 1.18, 1, 1.02], rotate: [-8, 3, -1, 0], y: -16, x: '-50%'}}
                      exit={{opacity: 0}}
                      transition={{duration: 0.72, ease: 'easeOut'}}
                      style={{
                        left: `${((w.col + 0.5) / BOARD_SIZE) * 100}%`,
                        top: `${((w.row + 0.5) / BOARD_SIZE) * 100}%`,
                      }}
                      className={`feel-word absolute font-display font-extrabold whitespace-nowrap ${
                        w.variant === 'combo' ? 'feel-word-combo' : 'feel-word-pop'
                      }`}
                    >
                      {w.text}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
              <div
                className={`relative w-full aspect-square rounded-[24px] bg-[var(--cozy-board-bg)] border-[3px] border-[#4A2E1B] p-1.5 sm:p-2.5 shadow-[0_6px_0_#4A2E1B] touch-none overflow-hidden ${
                boardShaking ? 'animate-board-shake' : ''
              } ${activeBooster ? 'ring-4 ring-[#FDE047]' : ''}`}
            >
            {/* 7x7 Grid (Board-level pointermove ensures instant 16px swipe) */}
            <div
              ref={boardGridRef}
              data-testid="match3-board"
              data-board-busy={isBusy ? '1' : '0'}
              onPointerMove={handleBoardPointerMove}
              onPointerCancel={() => {
                swipeStartRef.current = null;
              }}
              className="grid grid-cols-7 grid-rows-7 gap-1 sm:gap-1.5 w-full h-full touch-none"
            >
              {board.flat().map((cell) => {
                const k = cellKey(cell.row, cell.col);
                const isSelected = selected?.[0] === cell.row && selected?.[1] === cell.col;
                const isFlashing = matchedFlashKeys.has(k);
                const isHinted = hintKeys.has(k);
                const isCheckerEven = (cell.row + cell.col) % 2 === 0;
                const isVoid = voidKeys.has(k) || isVoidCell(cell);

                let hintAnimClass = 'animate-hint-pulse';
                if (isHinted && hintPair) {
                  const [a, b] = hintPair;
                  const isA = a[0] === cell.row && a[1] === cell.col;
                  const isB = b[0] === cell.row && b[1] === cell.col;
                  if (isA || isB) {
                    const dr = isA ? b[0] - a[0] : a[0] - b[0];
                    const dc = isA ? b[1] - a[1] : a[1] - b[1];
                    if (dc > 0) hintAnimClass = 'animate-hint-nudge-right';
                    else if (dc < 0) hintAnimClass = 'animate-hint-nudge-left';
                    else if (dr > 0) hintAnimClass = 'animate-hint-nudge-down';
                    else if (dr < 0) hintAnimClass = 'animate-hint-nudge-up';
                  }
                }

                return (
                  <motion.button
                    key={cell.id}
                    data-testid={`cell-${cell.row}-${cell.col}`}
                    data-row={cell.row}
                    data-col={cell.col}
                    data-tile-type={cell.gem}
                    data-special={cell.special}
                    data-void={isVoid ? '1' : undefined}
                    disabled={isVoid}
                    layout={highGfx ? 'position' : false}
                    type="button"
                    initial={cell.isNew ? {scale: 0.62, opacity: 0, y: highGfx ? -26 : -12} : false}
                    animate={
                      isFlashing
                        ? {scale: 1.22, opacity: 0.12}
                        : isSelected
                          ? {scale: 1.08, opacity: 1, y: 0}
                          : {scale: 1, opacity: 1, y: 0}
                    }
                    transition={
                      highGfx
                        ? {layout: {type: 'spring', stiffness: 340, damping: 28, mass: 0.85}, duration: 0.2}
                        : {duration: 0.14}
                    }
                    transformTemplate={GPU_TRANSFORM_TEMPLATE}
                    style={
                      isVoid
                        ? {willChange: 'transform', opacity: 0, pointerEvents: 'none'}
                        : {willChange: 'transform'}
                    }
                    onPointerDown={(e) => handleCellPointerDown(cell.row, cell.col, e)}
                    onPointerUp={() => handleCellPointerUp(cell.row, cell.col)}
                    aria-label={
                      isVoid
                        ? `void ${cell.row + 1},${cell.col + 1}`
                        : `${GEM_NAMES[cell.gem][lang]} ${cell.row + 1},${cell.col + 1}`
                    }
                    className={`relative w-full h-full min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center p-1 sm:p-1.5 transition-colors cursor-pointer touch-none ${
                      isVoid
                        ? 'void-cell'
                        : cell.moss
                          ? 'bg-[#1B5E3A] ring-[2.5px] ring-inset ring-[#BEF264] shadow-[inset_0_0_0_2px_rgba(254,240,138,0.4)]'
                          : isCheckerEven
                            ? 'bg-[var(--cozy-board-cell-even)]'
                            : 'bg-[var(--cozy-board-cell-odd)]'
                    } ${
                      isSelected
                        ? 'ring-[3px] ring-[#FDE047] bg-[#FFF4CC]/25'
                        : isHinted
                          ? `ring-[3px] ring-[#FDE047] bg-[#FFF4CC]/15 ${hintAnimClass}`
                          : ''
                    } ${streakSpawnKeys.has(k) ? 'animate-streak-spawn' : ''}`}
                  >
                    {!isVoid && isFlashing && (
                      <span aria-hidden="true" className="match-pop-ring pointer-events-none" />
                    )}
                    {!isVoid && cell.moss && (
                      <svg
                        viewBox="0 0 32 32"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full"
                      >
                        <path
                          d="M3 10 L3 4 Q3 3 4 3 L10 3"
                          fill="none"
                          stroke="#BEF264"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <path
                          d="M29 22 L29 28 Q29 29 28 29 L22 29"
                          fill="none"
                          stroke="#BEF264"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    )}
                    {!isVoid && (
                      <GemIcon
                        gem={cell.gem}
                        special={cell.special}
                        highGraphics={highGfx}
                        className={`w-full h-full ${
                          cell.gem === 'acorn' ? 'gem-acorn-cell' : ''
                        } ${cell.special !== 'none' ? 'gem-special-cell' : ''}`}
                      />
                    )}
                    {!isVoid && cell.special !== 'none' && (
                      <span className="special-badge pointer-events-none absolute inset-0 z-10">
                        <SpecialBadge special={cell.special} />
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Flat 2D Vector Detonation VFX Layer */}
            <AnimatePresence>
              {vfxBurst && (
                <div
                  key={vfxBurst.id}
                  className="absolute inset-0 pointer-events-none z-20 overflow-hidden gpu-layer"
                >
                  {vfxBurst.items.map((item, idx) => {
                    const topPct = ((item.row + 0.5) / BOARD_SIZE) * 100;
                    const leftPct = ((item.col + 0.5) / BOARD_SIZE) * 100;

                    if (item.special === 'row') {
                      return (
                        <motion.div
                          key={`row-${idx}`}
                          initial={{scaleX: 0.1, opacity: 1}}
                          animate={{scaleX: 1, opacity: 0}}
                          transition={{duration: highGfx ? 0.36 : 0.2, ease: 'easeOut'}}
                          transformTemplate={GPU_TRANSFORM_TEMPLATE}
                          style={{top: `${topPct}%`, willChange: 'transform, opacity'}}
                          className="absolute left-0 right-0 -translate-y-1/2 h-5 bg-[#FFF4CC] border-y-[2.5px] border-[#4A2E1B]"
                        />
                      );
                    }

                    if (item.special === 'col') {
                      return (
                        <motion.div
                          key={`col-${idx}`}
                          initial={{scaleY: 0.1, opacity: 1}}
                          animate={{scaleY: 1, opacity: 0}}
                          transition={{duration: highGfx ? 0.36 : 0.2, ease: 'easeOut'}}
                          transformTemplate={GPU_TRANSFORM_TEMPLATE}
                          style={{left: `${leftPct}%`, willChange: 'transform, opacity'}}
                          className="absolute top-0 bottom-0 -translate-x-1/2 w-5 bg-[#FFF4CC] border-x-[2.5px] border-[#4A2E1B]"
                        />
                      );
                    }

                    if (item.special === 'bomb') {
                      const sparkAngles = [0, 45, 90, 135, 180, 225, 270, 315];
                      return (
                        <React.Fragment key={`bomb-${idx}`}>
                          <motion.div
                            initial={{scale: 0.25, opacity: 1}}
                            animate={{scale: 2.8, opacity: 0}}
                            transition={{duration: highGfx ? 0.44 : 0.26, ease: 'easeOut'}}
                            transformTemplate={GPU_TRANSFORM_TEMPLATE}
                            style={{top: `${topPct}%`, left: `${leftPct}%`, willChange: 'transform, opacity'}}
                            className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-[4px] border-[#4A2E1B] bg-[#FDE047]/65"
                          />
                          <motion.div
                            initial={{scale: 0.2, opacity: 0.9}}
                            animate={{scale: 3.4, opacity: 0}}
                            transition={{duration: highGfx ? 0.48 : 0.28, ease: 'easeOut'}}
                            transformTemplate={GPU_TRANSFORM_TEMPLATE}
                            style={{top: `${topPct}%`, left: `${leftPct}%`, willChange: 'transform, opacity'}}
                            className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-[3px] border-[#E87A3E]"
                          />
                          {sparkAngles.map((deg) => {
                            const rad = (deg * Math.PI) / 180;
                            const dx = Math.cos(rad) * 44;
                            const dy = Math.sin(rad) * 44;
                            return (
                              <motion.span
                                key={`sp-${idx}-${deg}`}
                                initial={{x: 0, y: 0, scale: 0.5, opacity: 1}}
                                animate={{x: dx, y: dy, scale: [1, 1.2, 0.2], opacity: [1, 1, 0]}}
                                transition={{duration: 0.38, ease: 'easeOut'}}
                                transformTemplate={GPU_TRANSFORM_TEMPLATE}
                                style={{top: `${topPct}%`, left: `${leftPct}%`, willChange: 'transform, opacity'}}
                                className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#FDE047] border border-[#4A2E1B]"
                              />
                            );
                          })}
                        </React.Fragment>
                      );
                    }

                    const rainbowAngles = [0, 45, 90, 135, 180, 225, 270, 315];
                    const rainbowColors = ['#FDE047', '#F472B6', '#38BDF8', '#4CAF50'];
                    return (
                      <React.Fragment key={`rb-${idx}`}>
                        <motion.div
                          initial={{scale: 0.25, rotate: 0, opacity: 1}}
                          animate={{scale: 3.8, rotate: highGfx ? 90 : 0, opacity: 0}}
                          transition={{duration: highGfx ? 0.44 : 0.24, ease: 'easeOut'}}
                          transformTemplate={GPU_TRANSFORM_TEMPLATE}
                          style={{top: `${topPct}%`, left: `${leftPct}%`, willChange: 'transform, opacity'}}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-[4px] border-[#FDE047] bg-[#FDE8E1]/55"
                        />
                        <motion.div
                          initial={{scale: 0.2, opacity: 0.95}}
                          animate={{scale: 3.1, opacity: 0}}
                          transition={{duration: highGfx ? 0.4 : 0.22, delay: 0.04, ease: 'easeOut'}}
                          transformTemplate={GPU_TRANSFORM_TEMPLATE}
                          style={{top: `${topPct}%`, left: `${leftPct}%`, willChange: 'transform, opacity'}}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-[3.5px] border-[#F472B6]"
                        />
                        <motion.div
                          initial={{scale: 0.15, opacity: 0.9}}
                          animate={{scale: 2.5, opacity: 0}}
                          transition={{duration: highGfx ? 0.36 : 0.2, delay: 0.08, ease: 'easeOut'}}
                          transformTemplate={GPU_TRANSFORM_TEMPLATE}
                          style={{top: `${topPct}%`, left: `${leftPct}%`, willChange: 'transform, opacity'}}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border-[3px] border-[#38BDF8]"
                        />
                        {rainbowAngles.map((deg, sIdx) => {
                          const rad = (deg * Math.PI) / 180;
                          const dx = Math.cos(rad) * 52;
                          const dy = Math.sin(rad) * 52;
                          return (
                            <motion.span
                              key={`rb-sp-${idx}-${deg}`}
                              initial={{x: 0, y: 0, scale: 0.5, rotate: 45, opacity: 1}}
                              animate={{x: dx, y: dy, scale: [1, 1.3, 0.25], rotate: 135, opacity: [1, 1, 0]}}
                              transition={{duration: 0.42, ease: 'easeOut'}}
                              transformTemplate={GPU_TRANSFORM_TEMPLATE}
                              style={{
                                top: `${topPct}%`,
                                left: `${leftPct}%`,
                                backgroundColor: rainbowColors[sIdx % rainbowColors.length],
                                willChange: 'transform, opacity',
                              }}
                              className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-[2px] border border-[#4A2E1B]"
                            />
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </AnimatePresence>

            {/* Floating Score Popups */}
            <div className="absolute inset-0 pointer-events-none z-25 overflow-hidden gpu-layer">
              <AnimatePresence>
                {floatingScores.map((fs) => {
                  const topPct = ((fs.row + 0.45) / BOARD_SIZE) * 100;
                  const leftPct = ((fs.col + 0.5) / BOARD_SIZE) * 100;
                  return (
                    <motion.div
                      key={fs.id}
                      initial={{opacity: 0, y: 4, scale: 0.7}}
                      animate={{opacity: [0, 1, 1, 0], y: -34, scale: fs.isBig ? 1.18 : 1}}
                      exit={{opacity: 0}}
                      transition={{duration: 0.85, ease: 'easeOut'}}
                      transformTemplate={GPU_TRANSFORM_TEMPLATE}
                      style={{
                        top: `${topPct}%`,
                        left: `${leftPct}%`,
                        textShadow: '0 2px 0 #4A2E1B',
                        willChange: 'transform, opacity',
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 font-mono-num font-extrabold tracking-tight ${
                        fs.isBig ? 'text-lg sm:text-xl text-[#FDE047]' : 'text-sm sm:text-base text-[#FFFDF5]'
                      }`}
                    >
                      {fs.text}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Tutorial First-Move Gliding Hand/Arrow Hint (transform/opacity only) */}
            {mode === 'campaign' &&
              level.isTutorial &&
              movesUsed === 0 &&
              hintPair &&
              !isBusy &&
              !isPaused &&
              !endState && (() => {
                const [fromCell, toCell] = hintPair;
                const startTop = `${((fromCell[0] + 0.55) / BOARD_SIZE) * 100}%`;
                const startLeft = `${((fromCell[1] + 0.55) / BOARD_SIZE) * 100}%`;
                const dx = (toCell[1] - fromCell[1]) * 38;
                const dy = (toCell[0] - fromCell[0]) * 38;
                return (
                  <motion.div
                    aria-hidden="true"
                    style={{top: startTop, left: startLeft}}
                    initial={{x: 0, y: 0, opacity: 0.95}}
                    animate={{
                      x: [0, dx, 0],
                      y: [0, dy, 0],
                      opacity: [0.95, 1, 0.75],
                    }}
                    transition={{duration: 1.25, repeat: Infinity, ease: 'easeInOut'}}
                    className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] flex items-center justify-center">
                      <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#E87A3E]" fill="currentColor">
                        <path d="M9 11.24V7.5a2.5 2.5 0 0 1 5 0v3.74c1.21-.81 2-2.18 2-3.74C16 5.01 13.99 3 11.5 3S7 5.01 7 7.5c0 1.56.79 2.93 2 3.74zm9.84 4.63l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z" />
                      </svg>
                    </div>
                  </motion.div>
                );
              })()}

            {/* Companion Skill Cast Cinematic Overlay */}
            <AnimatePresence>
              {skillBanner && (
                <motion.div
                  key={skillBanner.id}
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  exit={{opacity: 0}}
                  transition={{duration: 0.16}}
                  className="absolute inset-0 z-50 isolate pointer-events-none flex flex-col items-end justify-start p-2.5"
                >
                  {/* Wave 3: compact cast card only (no full-board dim) so the
                      skill beams stay clearly visible flying to their cells */}
                  {/* Sprout & Skill Card on highest z-index layer so Sprout stays vibrant */}
                  <motion.div
                    initial={{scale: 0.55, y: 18}}
                    animate={{scale: 1.06, y: 0}}
                    exit={{scale: 1.15, opacity: 0}}
                    transition={{type: 'spring', stiffness: 360, damping: 18}}
                    className="relative z-50 flex flex-col items-center gap-1 cozy-card bg-[#FFF8E7] px-3 py-2 shadow-[0_4px_0_#4A2E1B]"
                  >
                    <div className="relative z-50">
                      <CritterPuppet
                        id={skillBanner.critterId}
                        reaction="smug"
                        accessoryId={skillBanner.critterId === 'momo' ? save.equippedAccessoryId : 'none'}
                        size={64}
                        interactive={false}
                      />
                    </div>
                    <span className="relative z-50 inline-flex items-center gap-1 font-display text-sm sm:text-base font-extrabold text-[#4A2E1B] bg-[#FDE047] border-[2.5px] border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] px-3 py-0.5 rounded-xl whitespace-nowrap">
                      <Zap className="w-3.5 h-3.5 shrink-0 fill-current" strokeWidth={2.5} aria-hidden="true" />
                      <span>{skillBanner.skillName}!</span>
                    </span>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
            </div>
            </div>
          </div>

          {/* Bottom Thumb Bar: Icon Boosters + Circular Sprout Skill Button (Hidden in Bonus Time) */}
          <div className="shrink-0 w-full max-w-[min(93vw,476px)] sm:max-w-[496px] pt-1.5 pb-1">
            {bonusTimeActive ? (
              <button
                type="button"
                onClick={() => {
                  skipBonusRef.current = true;
                }}
                className="cozy-btn-sm w-full min-h-[54px] bg-[#FFF4CC] hover:bg-[#FCE9A6] text-[#4A2E1B] font-display text-sm font-bold flex items-center justify-center cursor-pointer"
              >
                {t(lang, 'tapToSkip')}
              </button>
            ) : (
              <div className="flex items-center justify-between gap-2.5 px-1">
                {/* 3 Minimalist Rounded Icon Boosters with 1-word labels */}
                <div className="flex items-center gap-2.5">
                  {(
                    [
                      {
                        type: 'paw' as BoosterType,
                        label: t(lang, 'boosterPaw'),
                        shortLabel: t(lang, 'boosterPawShort'),
                        icon: Sparkles,
                        cost: BOOSTER_COSTS.paw,
                      },
                      {
                        type: 'cross' as BoosterType,
                        label: t(lang, 'boosterCross'),
                        shortLabel: t(lang, 'boosterCrossShort'),
                        icon: Crosshair,
                        cost: BOOSTER_COSTS.cross,
                      },
                      {
                        type: 'shuffle' as BoosterType,
                        label: t(lang, 'boosterShuffle'),
                        shortLabel: t(lang, 'boosterShuffleShort'),
                        icon: Shuffle,
                        cost: BOOSTER_COSTS.shuffle,
                      },
                    ]
                  ).map((b) => {
                    const Icon = b.icon;
                    const freeCount = save.boosters[b.type];
                    const isArmed = activeBooster === b.type;
                    const canAfford = freeCount > 0 || save.dewCoins >= b.cost;

                    return (
                      <button
                        key={b.type}
                        type="button"
                        aria-label={b.label}
                        title={b.label}
                        disabled={isBusy || isPaused || Boolean(endState) || !canAfford}
                        onClick={() => handleBoosterClick(b.type)}
                        className={`relative cozy-btn-sm min-w-[56px] h-[56px] px-1.5 rounded-2xl flex flex-col items-center justify-center gap-0.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          isArmed
                            ? 'bg-[#FDE047] text-[#4A2E1B] ring-3 ring-[#E87A3E]'
                            : 'bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC]'
                        }`}
                      >
                        <Icon className="w-5 h-5 text-[#E87A3E]" strokeWidth={2.6} />
                        <span className="font-display text-[10px] font-extrabold leading-none tracking-tight text-[#4A2E1B]">
                          {b.shortLabel}
                        </span>
                        <span
                          className={`absolute -top-2 -right-2 min-w-[22px] h-[20px] px-1 rounded-full border-2 border-[#4A2E1B] font-mono-num text-[10px] font-extrabold flex items-center justify-center leading-none ${
                            freeCount > 0
                              ? 'bg-[#4CAF50] text-[#FFFDF5]'
                              : 'bg-[#FFF4CC] text-[#4A2E1B]'
                          }`}
                        >
                          {freeCount > 0 ? `×${freeCount}` : b.cost}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Circular Sprout Companion Skill Avatar with % Progress Ring */}
                <button
                  ref={skillButtonRef}
                  type="button"
                  data-testid="acorn-bomb-btn"
                  data-skill-ready={skillReady ? '1' : '0'}
                  aria-label={`${companion.name[lang]} ${companion.skill.name[lang]} (${skillPct}%)`}
                  onClick={() => void handleCastCompanionSkill()}
                  disabled={!skillReady || isBusy}
                  className={`relative w-[64px] h-[64px] rounded-full flex items-center justify-center shrink-0 transition-transform ${
                    skillReady
                      ? 'animate-skill-ready cursor-pointer ring-4 ring-[#FDE047] shadow-[0_4px_0_#4A2E1B]'
                      : 'cursor-default'
                  }`}
                >
                  {skillReady && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1.5 rounded-full border-[3px] border-[#FDE047] bg-[#FDE047]/20 animate-special-pulse"
                    />
                  )}
                  <svg
                    viewBox="0 0 64 64"
                    className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r={skillRingRadius}
                      fill={skillReady ? '#E87A3E' : '#FFFDF5'}
                      stroke="#4A2E1B"
                      strokeWidth="5"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r={skillRingRadius}
                      fill="none"
                      stroke={skillReady ? '#FDE047' : '#4CAF50'}
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={skillRingCirc}
                      strokeDashoffset={skillRingOffset}
                      style={{transition: 'stroke-dashoffset 260ms ease-out'}}
                    />
                  </svg>

                  <div className="relative z-10 pointer-events-none">
                    <CritterPuppet
                      id={companion.id}
                      reaction={effectiveCritterReaction}
                      accessoryId={companion.id === 'momo' ? save.equippedAccessoryId : 'none'}
                      size={44}
                      interactive={false}
                    />
                  </div>

                  <span
                    className={`absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full border-2 border-[#4A2E1B] font-mono-num text-[9.5px] font-extrabold leading-none whitespace-nowrap ${
                      skillReady
                        ? 'bg-[#FDE047] text-[#4A2E1B]'
                        : 'bg-[#FFFDF5] text-[#4A2E1B]'
                    }`}
                  >
                    {skillReady ? t(lang, 'castSkillLabel') : `${skillPct}%`}
                  </span>
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Tap-anywhere overlay during Sprout Bonus Time */}
      {bonusTimeActive && (
        <div
          role="button"
          tabIndex={0}
          aria-label={t(lang, 'tapToSkip')}
          onClick={() => {
            skipBonusRef.current = true;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') skipBonusRef.current = true;
          }}
          className="fixed inset-0 z-[80] cursor-pointer"
        />
      )}

      {/* Flying Objective Tokens (Curved Arc to Top Goal HUD) */}
      <div className="fixed inset-0 z-[90] pointer-events-none overflow-hidden gpu-layer">
        <AnimatePresence>
          {flyingTokens.map((tok) => {
            const midX = (tok.startX + tok.endX) / 2 + (tok.startX < tok.endX ? -24 : 24);
            const midY = Math.min(tok.startY, tok.endY) - 44;
            return (
              <motion.div
                key={tok.id}
                initial={{x: tok.startX, y: tok.startY, scale: 0.9, opacity: 1}}
                animate={{
                  x: [tok.startX, midX, tok.endX],
                  y: [tok.startY, midY, tok.endY],
                  scale: [0.95, 1.15, 0.55],
                  opacity: [1, 1, 0.15],
                }}
                exit={{opacity: 0}}
                transition={{duration: 0.62, times: [0, 0.45, 1], ease: 'easeInOut'}}
                transformTemplate={GPU_TRANSFORM_TEMPLATE}
                style={{willChange: 'transform, opacity'}}
                className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-6 h-6"
              >
                {tok.kind === 'gem' && tok.gem ? (
                  <GemIcon gem={tok.gem} highGraphics={false} className="w-6 h-6" />
                ) : tok.kind === 'moss' ? (
                  <span className="block w-5 h-5 rounded bg-[#4CAF50] border-2 border-[#4A2E1B]" />
                ) : (
                  <Zap className="w-5 h-5 text-[#E87A3E] fill-[#FDE047]" strokeWidth={2.5} />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
        {/* Wave 3: Pet skill beams (skill button -> exact target cells) */}
        <AnimatePresence>
          {skillBeams.map((beam) => (
            <motion.span
              key={beam.id}
              initial={{x: beam.startX, y: beam.startY, scale: 0.6, opacity: 0}}
              animate={{x: beam.endX, y: beam.endY, scale: [0.6, 1.25, 1], opacity: [0, 1, 1]}}
              exit={{opacity: 0}}
              transition={{duration: 0.4, ease: 'easeOut'}}
              transformTemplate={GPU_TRANSFORM_TEMPLATE}
              style={{
                willChange: 'transform, opacity',
                backgroundColor: beam.color,
                boxShadow: `0 0 10px ${beam.color}`,
              }}
              className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-[#FFF8E7]"
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Wave 3: Goal-cleared celebration pill (fixed layer anchored to the
          finished HUD chip; pointer-events none, auto-fades after ~900ms) */}
      {goalClearedPill !== null && goalPillPos && (
        <span
          className="goal-cleared-pill goal-cleared-pill-fixed"
          style={{left: goalPillPos.x, top: goalPillPos.y}}
          aria-hidden="true"
        >
          {t(lang, 'goalClearedPill')}
        </span>
      )}

      {/* Pause Modal */}
      {isPaused && !endState && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(45,28,16,0.55)] p-4">
          <div className="cozy-card w-full max-w-xs bg-[#FFF8E7] p-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#4A2E1B]">
              {t(lang, 'pause')}
            </h2>

            {mode === 'campaign' && (save.winStreak ?? 0) > 0 && movesUsed > 0 && (
              <div className="rounded-xl bg-[#FDE8E1] border-2 border-[#E85D4A] px-3 py-2 text-xs font-bold text-[#9A2E20] leading-snug">
                {t(lang, 'winStreakQuitWarning')}
              </div>
            )}

            <button
              type="button"
              onClick={onToggleHighGraphics}
              className="cozy-btn-sm w-full min-h-[44px] bg-[#FFFDF5] px-4 py-2 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="text-[#755038]">{t(lang, 'highGraphicsLabel')}</span>
              <span className={highGfx ? 'text-[#E87A3E]' : 'text-[#4CAF50]'}>
                {highGfx ? t(lang, 'highGraphicsOnDesc') : t(lang, 'highGraphicsOffDesc')}
              </span>
            </button>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setIsPaused(false)}
                className="cozy-btn w-full min-h-[48px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" strokeWidth={2.5} />
                <span>{t(lang, 'resume')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const lostStreak = mode === 'campaign' && movesUsed > 0;
                  if (lostStreak) onWinStreakReset?.();
                  resetGame(lostStreak);
                }}
                className="cozy-btn w-full min-h-[46px] bg-[#E8C59E] text-[#4A2E1B] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D5A876] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                <span>{t(lang, 'restart')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (mode === 'campaign' && movesUsed > 0) {
                    onWinStreakReset?.();
                  }
                  onExitHome();
                }}
                className="cozy-btn w-full min-h-[46px] bg-[#FFFDF5] text-[#4A2E1B] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FFF4CC] cursor-pointer"
              >
                <Home className="w-4 h-4" strokeWidth={2.5} />
                <span>{t(lang, 'quitToMap')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat / Endless Modal */}
      {endState && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(45,28,16,0.55)] px-4 overflow-hidden"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
          }}
        >
          {endState.type === 'victory' && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden gpu-layer">
              {Array.from({length: 26}).map((_, idx) => {
                const leftPct = ((idx * 19) % 94) + 3;
                const delaySec = (idx % 7) * 0.18;
                const dur = 2.8 + (idx % 4) * 0.4;
                return (
                  <motion.span
                    key={idx}
                    initial={{y: -30, opacity: 1, rotate: 0}}
                    animate={{
                      y: typeof window !== 'undefined' ? window.innerHeight + 40 : 800,
                      x: (idx % 2 === 0 ? 1 : -1) * (16 + (idx % 5) * 6),
                      rotate: idx % 2 === 0 ? 320 : -320,
                      opacity: [1, 1, 0.7],
                    }}
                    transition={{duration: dur, delay: delaySec, repeat: Infinity, ease: 'linear'}}
                    transformTemplate={GPU_TRANSFORM_TEMPLATE}
                    style={{
                      left: `${leftPct}%`,
                      backgroundColor: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
                      willChange: 'transform, opacity',
                    }}
                    className="absolute top-0 w-3 h-2 rounded-sm border border-[#4A2E1B]"
                  />
                );
              })}
            </div>
          )}

          <motion.div
            initial={{opacity: 0, scale: 0.92, y: 12}}
            animate={{opacity: 1, scale: 1, y: 0}}
            transition={{duration: 0.24}}
            className="relative z-10 cozy-card w-full max-w-sm max-h-[calc(100dvh-1.5rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] flex flex-col bg-[var(--cozy-modal-bg)] border-[3px] border-[var(--cozy-border)] text-[var(--cozy-ink)] overflow-hidden text-center"
          >
            {endState.type === 'victory' && (() => {
              const hasUnlocked = endState.newlyUnlocked.length > 0;
              const hasNextLevel = level.id < LEVELS.length;
              return (
                <>
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pre-level-scroll px-4 pt-4 pb-3 space-y-2.5">
                    <div className="flex justify-center">
                      <CritterPuppet
                        id={companion.id}
                        reaction="smug"
                        accessoryId={companion.id === 'momo' ? save.equippedAccessoryId : 'none'}
                        size={hasUnlocked ? 78 : 98}
                      />
                    </div>
                    <div className="flex items-center justify-center gap-1.5">
                      {[1, 2, 3].map((s) => (
                        <motion.span
                          key={s}
                          initial={{scale: 0.4, opacity: 0}}
                          animate={
                            s <= endState.stars
                              ? {scale: [0.4, 1.48, 1], opacity: [0, 1, 1]}
                              : {scale: 1, opacity: 1}
                          }
                          transition={
                            s <= endState.stars
                              ? {duration: 0.44, delay: reducedMotionRef.current ? 0 : (s - 1) * 0.24}
                              : {duration: 0.2}
                          }
                          onAnimationStart={() => {
                            if (s <= endState.stars) soundEngine.playStarImpact(s);
                          }}
                          className="inline-block"
                        >
                          <Star
                            className={`${hasUnlocked ? 'w-8 h-8' : 'w-9 h-9'} ${
                              s <= endState.stars
                                ? 'fill-[#FDE047] text-[#4A2E1B]'
                                : 'text-[var(--cozy-ink)]/20'
                            }`}
                            strokeWidth={2.2}
                          />
                        </motion.span>
                      ))}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--cozy-ink)] leading-tight">
                      {t(lang, 'victoryTitle')}
                    </h2>
                    <div className="font-mono-num text-2xl sm:text-3xl font-bold text-[var(--cozy-accent)] leading-none">
                      {displayScore.toLocaleString()}
                    </div>
                    <div className="flex items-center justify-center gap-2.5 text-sm font-mono-num font-bold pt-0.5">
                      <span className="bg-[#E4F5E1] border-2 border-[#4A2E1B] rounded-xl px-2.5 py-0.5 text-[#245A27] inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#4CAF50]" strokeWidth={2.5} />+{endState.treatsEarned}
                      </span>
                      <span className="bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-xl px-2.5 py-0.5 text-[#4A2E1B] inline-flex items-center gap-1">
                        <Coins className="w-3.5 h-3.5 text-[#E87A3E]" strokeWidth={2.5} />+{endState.coinsEarned}
                      </span>
                    </div>

                    {mode === 'campaign' && (() => {
                      const activeWish = getActiveLoftWish(save);
                      if (!activeWish) return null;
                      const wishOwned = save.ownedDecor.includes(activeWish.itemId);
                      const wishMissing = Math.max(0, activeWish.item.price - save.dewCoins);
                      const isReady = wishOwned || wishMissing === 0;
                      return (
                        <div
                          data-testid="victory-wish-progress"
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--cozy-card-butter)] border-2 border-[var(--cozy-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--cozy-ink)] max-w-full"
                        >
                          <Heart
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isReady
                                ? 'fill-[#E85D4A] text-[var(--cozy-border)]'
                                : 'fill-[#F48B82] text-[var(--cozy-border)]'
                            }`}
                            strokeWidth={2.2}
                          />
                          <span className="truncate">
                            {isReady
                              ? `${activeWish.item.name[lang]} · ${t(lang, 'wishMatchReady')}`
                              : `${t(lang, 'wishMatchMorePrefix')} ${wishMissing} ${t(lang, 'wishMatchMoreSuffix')} ${activeWish.item.name[lang]}`}
                          </span>
                        </div>
                      );
                    })()}

                    {hasUnlocked && (
                      <div className="rounded-2xl bg-[var(--cozy-card)] border-[2.5px] border-[var(--cozy-border)] p-2.5 space-y-2 text-left">
                        <p className="text-[11px] font-extrabold text-[var(--cozy-accent)] text-center leading-tight">
                          {t(lang, 'newCritterUnlocked')}
                        </p>
                        <div className="space-y-1.5">
                          {endState.newlyUnlocked.map((cid) => {
                            const cCfg = getCritterById(cid);
                            const isEquippedNow = save.activeCompanionId === cid;
                            return (
                              <div
                                key={cid}
                                className="flex items-start gap-2 rounded-xl bg-[var(--cozy-card-butter)] border-2 border-[var(--cozy-border)]/25 p-2"
                              >
                                <div className="shrink-0 pt-0.5">
                                  <CritterPuppet id={cid} size={48} reaction="bounce" />
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="text-xs font-extrabold text-[var(--cozy-ink)]">
                                      {cCfg.name[lang]}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--cozy-card)] border border-[var(--cozy-border)]/30 px-1.5 py-0.5 text-[10px] font-bold text-[var(--cozy-ink-soft)] max-w-full">
                                      <span className="w-3 h-3 shrink-0 inline-block">
                                        <GemIcon gem={cCfg.skill.chargeGem} highGraphics={false} />
                                      </span>
                                      <span className="truncate">{cCfg.skill.name[lang]}</span>
                                    </span>
                                  </div>
                                  <p className="text-[10.5px] font-semibold text-[var(--cozy-ink-soft)] leading-snug">
                                    {cCfg.skill.description[lang]}
                                  </p>
                                  {hasNextLevel && onEquipCritterAndTryNext && (
                                    <button
                                      type="button"
                                      disabled={isEquippedNow}
                                      onClick={() => onEquipCritterAndTryNext(cid, level.id + 1)}
                                      className={`mt-0.5 inline-flex max-w-full items-center gap-1 rounded-lg px-2.5 py-1.5 min-h-[34px] text-[11px] font-extrabold border-2 border-[var(--cozy-border)] leading-tight ${
                                        isEquippedNow
                                          ? 'bg-[#E4F5E1] text-[#245A27] cursor-default'
                                          : 'bg-[#FDE047] hover:bg-[#FACC15] text-[#4A2E1B] cursor-pointer'
                                      }`}
                                    >
                                      <Zap className="w-3 h-3 shrink-0" strokeWidth={2.5} />
                                      <span className="truncate">
                                        {isEquippedNow ? t(lang, 'equippedNextBtn') : t(lang, 'equipAndTryBtn')}
                                      </span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 px-4 pt-2.5 pb-4 border-t-2 border-[var(--cozy-border)]/15 bg-[var(--cozy-modal-bg)] space-y-2">
                    {hasNextLevel && (
                      <button
                        type="button"
                        onClick={() => onStartNextLevel(level.id + 1)}
                        className="cozy-btn w-full min-h-[46px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
                      >
                        <span>{t(lang, 'nextLevel')}</span>
                        <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                      </button>
                    )}
                    {hasUnlocked ? (
                      <>
                        <div className={`grid gap-2 ${onReplayLevel ? 'grid-cols-2' : 'grid-cols-1'}`}>
                          {onReplayLevel && (
                            <button
                              type="button"
                              onClick={() => onReplayLevel(level.id)}
                              className="cozy-btn w-full min-h-[44px] bg-[var(--cozy-card)] text-[var(--cozy-ink)] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[var(--cozy-card-butter)] cursor-pointer px-2"
                            >
                              <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                              <span className="truncate">{t(lang, 'replayLevelCta')}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={onOpenSanctuary}
                            className="cozy-btn w-full min-h-[44px] bg-[#4CAF50] text-[#FFFDF5] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[#3F9A43] cursor-pointer px-2"
                          >
                            <Heart className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                            <span className="truncate">{t(lang, 'visitSanctuary')}</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onExitHome(endState.coinsEarned)}
                          className="cozy-btn w-full min-h-[44px] bg-[var(--cozy-card)] text-[var(--cozy-ink)] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[var(--cozy-card-butter)] cursor-pointer"
                        >
                          <Home className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                          <span>{t(lang, 'quitToMap')}</span>
                        </button>
                      </>
                    ) : (
                      <div className={`grid gap-2 ${onReplayLevel ? 'grid-cols-2' : 'grid-cols-1'}`}>
                        {onReplayLevel && (
                          <button
                            type="button"
                            onClick={() => onReplayLevel(level.id)}
                            className="cozy-btn w-full min-h-[44px] bg-[var(--cozy-card)] text-[var(--cozy-ink)] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[var(--cozy-card-butter)] cursor-pointer px-2"
                          >
                            <RotateCcw className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                            <span className="truncate">{t(lang, 'replayLevelCta')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onExitHome(endState.coinsEarned)}
                          className="cozy-btn w-full min-h-[44px] bg-[var(--cozy-card)] text-[var(--cozy-ink)] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 hover:bg-[var(--cozy-card-butter)] cursor-pointer px-2"
                        >
                          <Home className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                          <span className="truncate">{t(lang, 'quitToMap')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}

            {endState.type === 'defeat' && (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pre-level-scroll p-5 space-y-3.5">
                <div className="flex justify-center">
                  <CritterPuppet
                    id={companion.id}
                    reaction="shocked"
                    accessoryId={companion.id === 'momo' ? save.equippedAccessoryId : 'none'}
                    size={104}
                  />
                </div>
                <h2 className="font-display text-2xl font-bold text-[var(--cozy-ink)]">
                  {t(lang, 'defeatTitle')}
                </h2>
                <div className="font-mono-num text-2xl font-bold text-[var(--cozy-accent)]">
                  {score.toLocaleString()}
                </div>
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => (onReplayLevel ? onReplayLevel(level.id) : resetGame(true))}
                    className="cozy-btn w-full min-h-[48px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'tryAgain')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExitHome()}
                    className="cozy-btn w-full min-h-[46px] bg-[var(--cozy-card)] text-[var(--cozy-ink)] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[var(--cozy-card-butter)] cursor-pointer"
                  >
                    <Home className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'quitToMap')}</span>
                  </button>
                </div>
              </div>
            )}

            {endState.type === 'endlessOver' && (
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pre-level-scroll p-5 space-y-3.5">
                <div className="flex justify-center">
                  <CritterPuppet
                    id={companion.id}
                    reaction={endState.isNewBest ? 'happy' : 'curious'}
                    accessoryId={companion.id === 'momo' ? save.equippedAccessoryId : 'none'}
                    size={100}
                  />
                </div>
                {endState.isNewBest && (
                  <p className="inline-block text-xs font-bold text-[#4A2E1B] bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-lg px-3 py-0.5">
                    {t(lang, 'newBest')}
                  </p>
                )}
                <h2 className="font-display text-2xl font-bold text-[var(--cozy-ink)]">
                  {t(lang, 'endlessOverTitle')}
                </h2>
                <div className="font-mono-num text-3xl font-bold text-[var(--cozy-accent)]">
                  {endState.finalScore.toLocaleString()}
                </div>
                <div className="flex items-center justify-center gap-3 text-sm font-mono-num font-bold">
                  <span className="bg-[#E4F5E1] border-2 border-[#4A2E1B] rounded-xl px-3 py-1 text-[#245A27] inline-flex items-center gap-1">
                    <Sparkles className="w-4 h-4 text-[#4CAF50]" strokeWidth={2.5} />+{endState.treatsEarned}
                  </span>
                  <span className="bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-xl px-3 py-1 text-[#4A2E1B] inline-flex items-center gap-1">
                    <Coins className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />+{endState.coinsEarned}
                  </span>
                </div>

                {mode === 'campaign' && (() => {
                  const activeWish = getActiveLoftWish(save);
                  if (!activeWish) return null;
                  const wishOwned = save.ownedDecor.includes(activeWish.itemId);
                  const wishMissing = Math.max(0, activeWish.item.price - save.dewCoins);
                  const isReady = wishOwned || wishMissing === 0;
                  return (
                    <div
                      data-testid="victory-wish-progress"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--cozy-card-butter)] border-2 border-[var(--cozy-border)] px-3 py-1 text-xs font-bold text-[var(--cozy-ink)] max-w-full"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isReady
                            ? 'fill-[#E85D4A] text-[var(--cozy-border)]'
                            : 'fill-[#F48B82] text-[var(--cozy-border)]'
                        }`}
                        strokeWidth={2.2}
                      />
                      <span className="truncate">
                        {isReady
                          ? `${activeWish.item.name[lang]} · ${t(lang, 'wishMatchReady')}`
                          : `${t(lang, 'wishMatchMorePrefix')} ${wishMissing} ${t(lang, 'wishMatchMoreSuffix')} ${activeWish.item.name[lang]}`}
                      </span>
                    </div>
                  );
                })()}
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => resetGame(true)}
                    className="cozy-btn w-full min-h-[48px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'restart')}</span>
                  </button>
                  {/* endless restart stays internal (no pre-level boosters here) */}
                  <button
                    type="button"
                    onClick={() => onExitHome(endState.coinsEarned)}
                    className="cozy-btn w-full min-h-[46px] bg-[var(--cozy-card)] text-[var(--cozy-ink)] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[var(--cozy-card-butter)] cursor-pointer"
                  >
                    <Home className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'quitToMap')}</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
};
