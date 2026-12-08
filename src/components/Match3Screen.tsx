import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Crosshair,
  Gift,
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
import {GEM_NAMES, t} from '../data/i18n';
import {getLevelById} from '../data/levels';
import {computeActiveBuffs, getBackgroundById} from '../data/shopAndAchievements';
import {
  BoardCell,
  BoosterType,
  CritterId,
  DailyQuest,
  GemType,
  PlayMode,
  PlayerSaveData,
  ReactionType,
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
import {CozyBackdrop} from './CozyBackdrop';
import {CritterPuppet} from './CritterPuppet';
import {GemIcon} from './GemTile';

interface Match3ScreenProps {
  save: PlayerSaveData;
  mode: PlayMode;
  levelId: number;
  onExitHome: () => void;
  onOpenSanctuary: () => void;
  onStartNextLevel: (nextLevelId: number) => void;
  onToggleHighGraphics: () => void;
  onClaimQuest: (questId: string, origin?: {x: number; y: number}) => void;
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
  onEndlessFinished: (
    score: number,
    treatsEarned: number,
    coinsEarned: number
  ) => {isNewBest: boolean};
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

const BOOSTER_COSTS: Record<BoosterType, number> = {
  paw: 30,
  cross: 50,
  shuffle: 20,
};

const ENDLESS_GEMS: GemType[] = ['leaf', 'acorn', 'berry', 'blossom', 'mushroom', 'amber'];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const Match3Screen: React.FC<Match3ScreenProps> = ({
  save,
  mode,
  levelId,
  onExitHome,
  onOpenSanctuary,
  onStartNextLevel,
  onToggleHighGraphics,
  onClaimQuest,
  onUseBooster,
  onTriggerRewardBurst,
  onMatchEvent,
  onLevelVictory,
  onEndlessFinished,
}) => {
  const lang = save.language;
  const highGfx = save.highGraphics;
  const level = useMemo(() => getLevelById(levelId), [levelId]);
  const boardBg = useMemo(
    () => getBackgroundById(save.boardBackgroundId),
    [save.boardBackgroundId]
  );
  const activeBuffs = useMemo(() => computeActiveBuffs(save), [save]);
  const companion = useMemo(
    () => getCritterById(save.activeCompanionId),
    [save.activeCompanionId]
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
  const initialMoves = (mode === 'endless' ? 20 : level.moves) + activeBuffs.extraMoves;
  const activeGemTypes = mode === 'endless' ? ENDLESS_GEMS : level.gemTypes;

  const [board, setBoard] = useState<BoardCell[][]>(() =>
    createInitialBoard(
      activeGemTypes,
      mode === 'campaign' ? level.mossPositions : [],
      mode === 'campaign' ? level.tutorialKind : undefined
    )
  );
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [mobileQuestsOpen, setMobileQuestsOpen] = useState(false);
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
    mode === 'campaign' && level.tutorialKind === 'match3'
      ? Math.max(0, chargeNeeded - 3)
      : 0
  );
  const [matchedFlashKeys, setMatchedFlashKeys] = useState<Set<string>>(new Set());
  const [hintKeys, setHintKeys] = useState<Set<string>>(new Set());
  const [vfxBurst, setVfxBurst] = useState<BoardVfxBurst | null>(null);
  const [skillBanner, setSkillBanner] = useState<SkillCastBanner | null>(null);
  const [comboBanner, setComboBanner] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [boardShaking, setBoardShaking] = useState(false);
  const [floatingScores, setFloatingScores] = useState<FloatingScore[]>([]);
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

  const spawnFloatingScore = useCallback(
    (keys: Set<string>, points: number, isBig = false) => {
      if (keys.size === 0 || points <= 0) return;
      let sumR = 0;
      let sumC = 0;
      keys.forEach((k) => {
        const [r, c] = parseKey(k);
        sumR += r;
        sumC += c;
      });
      const avgR = sumR / keys.size;
      const avgC = sumC / keys.size;
      floatIdRef.current += 1;
      const fid = floatIdRef.current;
      setFloatingScores((prev) => [
        ...prev.slice(-8),
        {id: fid, row: avgR, col: avgC, text: `+${points}`, isBig},
      ]);
      window.setTimeout(() => {
        setFloatingScores((prev) => prev.filter((item) => item.id !== fid));
      }, 720);
    },
    []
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
    skillCharge:
      mode === 'campaign' && level.tutorialKind === 'match3'
        ? Math.max(0, chargeNeeded - 3)
        : 0,
  });

  const triggerSpecialVfx = useCallback(
    (items: DetonatedSpecial[]) => {
      if (items.length === 0) return;
      vfxIdRef.current += 1;
      const burstId = vfxIdRef.current;
      setVfxBurst({id: burstId, items});
      window.setTimeout(
        () => {
          setVfxBurst((prev) => (prev?.id === burstId ? null : prev));
        },
        highGfx ? 460 : 240
      );
    },
    [highGfx]
  );

  const resetGame = useCallback(() => {
    runIdRef.current += 1;
    const initMoves = initialMoves;
    const initCharge =
      mode === 'campaign' && level.tutorialKind === 'match3'
        ? Math.max(0, chargeNeeded - 3)
        : 0;
    const freshBoard = createInitialBoard(
      activeGemTypes,
      mode === 'campaign' ? level.mossPositions : [],
      mode === 'campaign' ? level.tutorialKind : undefined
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
    setVfxBurst(null);
    setSkillBanner(null);
    setComboBanner(null);
    setStatusToast(null);
    setFloatingScores([]);
    setActiveBooster(null);
    setBonusTimeActive(false);
    setCritterReaction('idle');
    setEndState(null);
  }, [activeGemTypes, chargeNeeded, initialMoves, level, mode]);

  useEffect(() => {
    resetGame();
  }, [levelId, mode, resetGame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !endState) {
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [endState]);

  // Guided tutorial highlight for Levels 1, 2, 3 OR idle hint after 4.5s
  useEffect(() => {
    if (isBusy || isPaused || endState) {
      setHintKeys(new Set());
      return;
    }

    if (mode === 'campaign' && level.isTutorial && movesUsed === 0) {
      const planted = getTutorialInitialPair(level.tutorialKind);
      const move = planted ?? findValidMove(board);
      if (move) {
        setHintKeys(new Set([cellKey(move[0][0], move[0][1]), cellKey(move[1][0], move[1][1])]));
      }
      return;
    }

    const timer = window.setTimeout(() => {
      const move = findValidMove(board);
      if (move) {
        setHintKeys(new Set([cellKey(move[0][0], move[0][1]), cellKey(move[1][0], move[1][1])]));
      }
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [board, endState, isBusy, isPaused, level.isTutorial, level.tutorialKind, mode, movesUsed]);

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
      const flashMs = highGfx ? 200 : 120;
      const fallMs = highGfx ? 210 : 130;

      if (initialPreClears && initialPreClears.keys.size > 0) {
        comboStep = 1;
        const {keys, specialsCount, isMega, detonatedSpecials} = initialPreClears;
        const gemsBatch: Partial<Record<GemType, number>> = {};
        let mossHit = 0;

        keys.forEach((k) => {
          const [r, c] = parseKey(k);
          const cell = currentBoard[r]?.[c];
          if (!cell) return;
          gemsBatch[cell.gem] = (gemsBatch[cell.gem] ?? 0) + 1;
          if (cell.moss) mossHit += 1;
        });

        const points = keys.size * 45 + specialsCount * 120;
        stateRef.current.score += points;
        stateRef.current.mossCleared += mossHit;
        stateRef.current.specialsTriggered += specialsCount;
        for (const [g, count] of Object.entries(gemsBatch) as Array<[GemType, number]>) {
          stateRef.current.collected[g] = (stateRef.current.collected[g] ?? 0) + count;
          if (g === companion.skill.chargeGem) {
            stateRef.current.skillCharge = Math.min(
              chargeNeeded,
              stateRef.current.skillCharge + count
            );
          }
        }

        if (mode === 'endless' && specialsCount > 0) {
          stateRef.current.movesLeft += 1;
          setMovesLeft(stateRef.current.movesLeft);
          setStatusToast(t(lang, 'bonusMoveEarned'));
          window.setTimeout(() => setStatusToast(null), 1500);
        }

        setScore(stateRef.current.score);
        setCollected({...stateRef.current.collected});
        setMossCleared(stateRef.current.mossCleared);
        setSpecialsTriggered(stateRef.current.specialsTriggered);
        setSkillCharge(stateRef.current.skillCharge);
        onMatchEvent({gemsCleared: gemsBatch, specialsTriggered: specialsCount});

        setMatchedFlashKeys(new Set(keys));
        spawnFloatingScore(keys, points, isMega || specialsCount > 0);
        triggerSpecialVfx(detonatedSpecials);
        if (isMega) {
          soundEngine.playRainbowBurst();
          if (highGfx) {
            setBoardShaking(true);
            window.setTimeout(() => setBoardShaking(false), 260);
          }
          setCritterReaction('cheer');
        } else {
          soundEngine.playBombBlast();
          if (highGfx) {
            setBoardShaking(true);
            window.setTimeout(() => setBoardShaking(false), 220);
          }
        }

        await delay(flashMs + 30);
        if (runIdRef.current !== myRunId) return;

        setMatchedFlashKeys(new Set());
        currentBoard = applyGravityAndRefill(currentBoard, keys, [], activeGemTypes);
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
        const expanded = expandSpecialClears(currentBoard, analysis.matchedKeys);
        const clearedKeys = expanded.clearedKeys;

        const gemsBatch: Partial<Record<GemType, number>> = {};
        let mossHit = 0;
        clearedKeys.forEach((k) => {
          const [r, c] = parseKey(k);
          const cell = currentBoard[r]?.[c];
          if (!cell) return;
          gemsBatch[cell.gem] = (gemsBatch[cell.gem] ?? 0) + 1;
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
          if (g === companion.skill.chargeGem) {
            stateRef.current.skillCharge = Math.min(
              chargeNeeded,
              stateRef.current.skillCharge + count
            );
          }
        }

        if (mode === 'endless' && (comboStep >= 3 || expanded.triggeredSpecialCount > 0)) {
          stateRef.current.movesLeft += 1;
          setMovesLeft(stateRef.current.movesLeft);
          setStatusToast(t(lang, 'bonusMoveEarned'));
          window.setTimeout(() => setStatusToast(null), 1500);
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

        if (expanded.detonatedSpecials.length > 0) {
          triggerSpecialVfx(expanded.detonatedSpecials);
        }

        if (expanded.hadBombOrRainbow) {
          soundEngine.playBombBlast();
          if (highGfx) {
            setBoardShaking(true);
            window.setTimeout(() => setBoardShaking(false), 250);
          }
        } else if (analysis.specialSpawns.length > 0) {
          soundEngine.playSpecialCreate();
        } else {
          soundEngine.playMatch(comboStep);
          if (comboStep >= 3 && highGfx) {
            setBoardShaking(true);
            window.setTimeout(() => setBoardShaking(false), 220);
          }
        }

        if (comboStep >= 2) {
          setComboBanner(`${t(lang, 'combo')} ×${comboStep}!`);
          setCritterReaction('cheer');
        }

        await delay(flashMs);
        if (runIdRef.current !== myRunId) return;

        setMatchedFlashKeys(new Set());
        currentBoard = applyGravityAndRefill(
          currentBoard,
          clearedKeys,
          analysis.specialSpawns,
          activeGemTypes
        );
        setBoard(currentBoard);
        soundEngine.playGemFall();

        await delay(fallMs);
        if (runIdRef.current !== myRunId) return;
      }

      setComboBanner(null);

      if (mode === 'campaign' && checkCampaignWin()) {
        let bonusCoinsEarned = 0;

        // Sprout Bonus Time: convert leftover moves into random blasts!
        if (stateRef.current.movesLeft > 0) {
          setBonusTimeActive(true);
          setCritterReaction('superDance');
          await delay(320);
          if (runIdRef.current !== myRunId) return;

          while (stateRef.current.movesLeft > 0) {
            if (runIdRef.current !== myRunId) return;
            stateRef.current.movesLeft -= 1;
            setMovesLeft(stateRef.current.movesLeft);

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
            spawnFloatingScore(burstKeys, bonusPts, true);
            triggerSpecialVfx([{row: r, col: c, special: blastKind, gem: currentBoard[r][c].gem}]);
            soundEngine.playBombBlast();
            soundEngine.playCoinGain();
            if (highGfx) {
              setBoardShaking(true);
              window.setTimeout(() => setBoardShaking(false), 180);
            }

            await delay(170);
            if (runIdRef.current !== myRunId) return;
            setMatchedFlashKeys(new Set());
            currentBoard = applyGravityAndRefill(currentBoard, burstKeys, [], activeGemTypes);
            setBoard(currentBoard);
            await delay(130);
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
          setEndState({type: 'defeat'});
        }
        setIsBusy(false);
        return;
      }

      if (!findValidMove(currentBoard)) {
        setStatusToast(t(lang, 'noMovesShuffle'));
        await delay(380);
        if (runIdRef.current !== myRunId) return;
        const shuffled = shuffleBoard(currentBoard);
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
      lang,
      level,
      mode,
      onEndlessFinished,
      onLevelVictory,
      onMatchEvent,
      onTriggerRewardBurst,
      spawnFloatingScore,
      triggerSpecialVfx,
    ]
  );

  const attemptSwap = useCallback(
    async (posA: [number, number], posB: [number, number]) => {
      if (isBusy || isPaused || endState) return;
      const [r1, c1] = posA;
      const [r2, c2] = posB;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

      const myRunId = runIdRef.current;
      setSelected(null);
      setHintKeys(new Set());
      setIsBusy(true);
      soundEngine.playSwap();

      const pairSpecial = resolveSpecialPairSwap(board, posA, posB);
      if (pairSpecial) {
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
        await delay(highGfx ? 160 : 110);
        if (runIdRef.current !== myRunId) return;
        soundEngine.playInvalidSwap();
        setBoard(board);
        await delay(110);
        if (runIdRef.current !== myRunId) return;
        setIsBusy(false);
        return;
      }

      stateRef.current.movesLeft = Math.max(0, stateRef.current.movesLeft - 1);
      setMovesLeft(stateRef.current.movesLeft);
      setMovesUsed((u) => u + 1);
      await delay(highGfx ? 140 : 90);
      if (runIdRef.current !== myRunId) return;

      await runCascadeLoop(swapped, myRunId, undefined, [cellKey(r1, c1), cellKey(r2, c2)]);
    },
    [board, endState, highGfx, isBusy, isPaused, runCascadeLoop]
  );

  const handleCastCompanionSkill = async () => {
    if (isBusy || isPaused || endState || skillCharge < chargeNeeded) return;
    const myRunId = runIdRef.current;
    setIsBusy(true);
    setSelected(null);
    setHintKeys(new Set());

    stateRef.current.skillCharge = 0;
    setSkillCharge(0);
    setCritterReaction('superDance');
    soundEngine.playRainbowBurst();

    // Cinematic Companion Skill Cast Overlay
    vfxIdRef.current += 1;
    const bannerId = vfxIdRef.current;
    setSkillBanner({
      id: bannerId,
      critterId: companion.id,
      skillName: companion.skill.name[lang],
      color: companion.primaryColor,
    });
    if (highGfx) {
      setBoardShaking(true);
      window.setTimeout(() => setBoardShaking(false), 300);
    }

    await delay(highGfx ? 360 : 180);
    if (runIdRef.current !== myRunId) return;
    setSkillBanner((prev) => (prev?.id === bannerId ? null : prev));

    const targetGem =
      mode === 'campaign'
        ? level.objectives.find((o) => o.type === 'collect' && o.gem)?.gem
        : undefined;

    const skillResult = executeCritterSkillOnBoard(
      board,
      companion.skill.id,
      companionProg.bondLevel,
      targetGem
    );

    if (skillResult.bonusMoves > 0) {
      stateRef.current.movesLeft += skillResult.bonusMoves;
      setMovesLeft(stateRef.current.movesLeft);
    }

    setStatusToast(`${companion.name[lang]} · ${companion.skill.name[lang]}!`);
    window.setTimeout(() => setStatusToast(null), 1700);
    triggerSpecialVfx(skillResult.skillVisuals);

    setBoard(skillResult.nextBoard);
    await delay(highGfx ? 240 : 130);
    if (runIdRef.current !== myRunId) return;

    if (skillResult.clearedKeys.size > 0) {
      const expanded = expandSpecialClears(skillResult.nextBoard, skillResult.clearedKeys);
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
      const cost = BOOSTER_COSTS[kind];
      if (!onUseBooster(kind, cost)) {
        setActiveBooster(null);
        setStatusToast(t(lang, 'notEnoughCoins'));
        window.setTimeout(() => setStatusToast(null), 1600);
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

      const expanded = expandSpecialClears(board, targetKeys);
      await runCascadeLoop(board, myRunId, {
        keys: expanded.clearedKeys,
        specialsCount: Math.max(1, expanded.triggeredSpecialCount),
        isMega: kind === 'cross',
        detonatedSpecials: [...visuals, ...expanded.detonatedSpecials],
      });
    },
    [board, endState, isBusy, isPaused, lang, onUseBooster, runCascadeLoop]
  );

  const handleBoosterClick = (type: BoosterType) => {
    if (isBusy || isPaused || endState) return;
    if (type === 'shuffle') {
      if (!onUseBooster('shuffle', BOOSTER_COSTS.shuffle)) {
        setStatusToast(t(lang, 'notEnoughCoins'));
        window.setTimeout(() => setStatusToast(null), 1600);
        return;
      }
      soundEngine.playSpecialCreate();
      setActiveBooster(null);
      setSelected(null);
      setHintKeys(new Set());
      setBoard((prev) => shuffleBoard(prev));
      setStatusToast(t(lang, 'noMovesShuffle'));
      window.setTimeout(() => setStatusToast(null), 1200);
      return;
    }

    const freeCount = save.boosters[type];
    const cost = BOOSTER_COSTS[type];
    if (freeCount <= 0 && save.dewCoins < cost) {
      setStatusToast(t(lang, 'notEnoughCoins'));
      window.setTimeout(() => setStatusToast(null), 1600);
      return;
    }
    soundEngine.playTap();
    setSelected(null);
    setActiveBooster((prev) => (prev === type ? null : type));
  };

  const handleCellPointerDown = (row: number, col: number, e: React.PointerEvent) => {
    if (isBusy || isPaused || endState) return;
    if (activeBooster) return;
    swipeStartRef.current = {row, col, x: e.clientX, y: e.clientY, swiped: false};
  };

  const handleCellPointerMove = (e: React.PointerEvent) => {
    const start = swipeStartRef.current;
    if (!start || start.swiped || isBusy || isPaused || endState) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const threshold = 22;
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
      void attemptSwap([start.row, start.col], [targetR, targetC]);
    }
  };

  const handleCellPointerUp = (row: number, col: number) => {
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
  const claimableQuestsCount = save.dailyQuests.filter(
    (q) => !q.claimed && q.progress >= q.target
  ).length;

  const effectiveCritterReaction: ReactionType = useMemo(() => {
    if (endState?.type === 'victory') return 'happy';
    if (endState?.type === 'defeat') return 'shocked';
    if (critterReaction !== 'idle') return critterReaction;
    if (movesLeft <= 4 && !endState) return 'shocked';
    if (skillReady) return 'smug';
    if (isBusy) return 'focused';
    return 'idle';
  }, [critterReaction, endState, isBusy, movesLeft, skillReady]);

  const getTutorialInstruction = (): string | null => {
    if (mode !== 'campaign' || !level.isTutorial) return null;
    if (skillReady) return t(lang, 'tutorialSkillTip');
    if (level.tutorialKind === 'specials') {
      return movesUsed === 0 ? t(lang, 'tutorialSpecialsStep1') : t(lang, 'tutorialSpecialsStep2');
    }
    if (level.tutorialKind === 'moss') {
      return movesUsed === 0 ? t(lang, 'tutorialMossStep1') : t(lang, 'tutorialMossStep2');
    }
    return movesUsed === 0 ? t(lang, 'tutorialStep1') : t(lang, 'tutorialStep2');
  };

  const describeQuestShort = (q: DailyQuest) => {
    if (q.type === 'matchGems' && q.gem) return `${t(lang, 'questMatchGems')} ${GEM_NAMES[q.gem][lang]}`;
    if (q.type === 'triggerSpecials') return t(lang, 'questTriggerSpecials');
    if (q.type === 'careCritter') return t(lang, 'questCareCritter');
    return t(lang, 'questWinLevels');
  };

  const renderInGameQuestList = () => (
    <div className="space-y-2">
      {save.dailyQuests.map((q) => {
        const done = q.progress >= q.target;
        const canClaim = done && !q.claimed;
        const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
        return (
          <div
            key={q.id}
            className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF8E7] border-2 border-[#4A2E1B] px-2.5 py-2 text-xs"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate font-bold text-[#4A2E1B]">
                  {describeQuestShort(q)}
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#755038] shrink-0">
                  {Math.min(q.progress, q.target)}/{q.target}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#F5ECD3] border border-[#4A2E1B] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    done ? 'bg-[#E87A3E]' : 'bg-[#4CAF50]'
                  }`}
                  style={{width: `${pct}%`}}
                />
              </div>
            </div>
            {canClaim ? (
              <button
                type="button"
                onClick={(e) => onClaimQuest(q.id, {x: e.clientX, y: e.clientY})}
                className="cozy-btn-sm min-h-[30px] px-2.5 bg-[#E87A3E] text-[#FFFDF5] text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Gift className="w-3 h-3" strokeWidth={2.5} />
                <span>{t(lang, 'claimReward')}</span>
              </button>
            ) : q.claimed ? (
              <Check className="w-4 h-4 text-[#4CAF50] shrink-0" strokeWidth={2.8} />
            ) : null}
          </div>
        );
      })}
    </div>
  );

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

    return (
      <div
        key={idx}
        className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-0.5 text-xs font-bold shrink-0 ${
          done ? 'bg-[#E4F5E1] text-[#245A27]' : 'text-[#4A2E1B]'
        }`}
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
    <div className="relative min-h-[100dvh] w-full flex flex-col bg-[#FFF8E7] text-[#4A2E1B] overflow-hidden select-none">
      {/* Cozy 2D Vector Backdrop */}
      <CozyBackdrop
        variant={boardBg.themeVariant}
        showParticles={highGfx && save.showAmbientParticles}
        particleColor={boardBg.particleColor}
        dimAmount={save.backgroundDim}
      />

      {/* Compact 3-Cluster Top HUD */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-safe pt-2 pb-1.5 flex items-stretch gap-2">
        {/* Left: Pause Button (44px) */}
        <button
          type="button"
          onClick={() => setIsPaused(true)}
          aria-label={t(lang, 'pause')}
          style={{flex: '0 0 44px'}}
          className="cozy-btn-sm min-h-[50px] w-[44px] bg-[#FFFDF5] text-[#4A2E1B] flex items-center justify-center hover:bg-[#FFF4CC] cursor-pointer"
        >
          <Pause className="w-5 h-5" strokeWidth={2.6} />
        </button>

        {/* Center: 2-Tier Level/Score + Objectives Card */}
        <div
          style={{flex: 1, minWidth: 0}}
          className="min-h-[50px] rounded-xl border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] bg-[#FFFDF5] px-2.5 py-1 flex flex-col justify-center gap-1"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
            <span className="font-display font-bold text-[#755038] whitespace-nowrap">
              {mode === 'campaign' ? `Level ${level.id}` : t(lang, 'endlessMode')}
            </span>
            <span className="font-mono-num font-extrabold text-[#E87A3E] whitespace-nowrap">
              {score.toLocaleString()}
            </span>
          </div>

          <div
            className="flex items-center justify-center"
            style={{flexWrap: 'nowrap', gap: '10px'}}
          >
            {mode === 'campaign' ? (
              level.objectives.map((obj, idx) => renderObjectiveItem(obj, idx))
            ) : (
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#4A2E1B] whitespace-nowrap">
                <Star className="w-3.5 h-3.5 fill-[#FDE047] text-[#4A2E1B]" strokeWidth={2.2} />
                <span className="font-mono-num text-[#755038]">
                  {Math.max(save.endlessBestScore, score).toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: 2-Line Moves Box (64px) */}
        <div
          style={{flex: '0 0 64px'}}
          className={`min-h-[50px] w-[64px] rounded-xl border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] flex flex-col items-center justify-center px-1 ${
            movesLeft <= 4
              ? 'bg-[#FDE8E1] text-[#C83224]'
              : 'bg-[#FFF4CC] text-[#4A2E1B]'
          }`}
        >
          <span className="font-mono-num font-extrabold text-lg leading-none">
            {movesLeft}
          </span>
          <span className="text-[10px] font-bold leading-none mt-0.5 opacity-85 whitespace-nowrap">
            {t(lang, 'moves')}
          </span>
        </div>
      </header>

      {/* Thin Sub-HUD Strip: 3-Star Progress Bar + Quick Quest Toggle */}
      <div className="relative z-20 w-full max-w-6xl mx-auto px-3 sm:px-6 pb-1.5 flex items-center justify-between gap-2.5">
        {mode === 'campaign' ? (
          (() => {
            const maxStar = level.starThresholds[2] || 1;
            const fillPct = Math.min(100, Math.max(0, (score / maxStar) * 100));
            return (
              <div className="flex-1 min-w-0 flex items-center pr-1.5">
                <div className="relative w-full h-3 rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FDE047] to-[#E87A3E] transition-all duration-300"
                    style={{width: `${fillPct}%`}}
                  />
                  {level.starThresholds.map((th, i) => {
                    const posPct = Math.min(98, Math.max(8, (th / maxStar) * 100));
                    const reached = score >= th;
                    return (
                      <div
                        key={i}
                        style={{left: `${posPct}%`}}
                        className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                      >
                        <Star
                          className={`w-4 h-4 drop-shadow-[0_1px_0_#4A2E1B] transition-transform duration-200 ${
                            reached
                              ? 'fill-[#FDE047] text-[#4A2E1B] scale-110'
                              : 'fill-[#FFFDF5] text-[#4A2E1B]/55'
                          }`}
                          strokeWidth={2.2}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="flex-1 min-w-0 flex items-center gap-1.5 text-[11px] font-bold text-[#755038]">
            <Star className="w-3.5 h-3.5 fill-[#FDE047] text-[#4A2E1B] shrink-0" strokeWidth={2.2} />
            <span className="truncate">{t(lang, 'endlessSubtitle')}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMobileQuestsOpen((v) => !v)}
          className="lg:hidden shrink-0 min-h-[26px] px-2.5 py-0.5 rounded-full bg-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] text-[11px] font-bold text-[#4A2E1B] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer hover:bg-[#FFF4CC]"
        >
          <Award className="w-3.5 h-3.5 text-[#4CAF50] shrink-0" strokeWidth={2.5} />
          <span>{t(lang, 'inGameQuests')}</span>
          {claimableQuestsCount > 0 && (
            <span className="font-mono-num text-[10px] font-bold bg-[#E87A3E] text-[#FFFDF5] border border-[#4A2E1B] px-1 rounded leading-tight">
              +{claimableQuestsCount}
            </span>
          )}
          {mobileQuestsOpen ? (
            <ChevronUp className="w-3 h-3 shrink-0" strokeWidth={2.5} />
          ) : (
            <ChevronDown className="w-3 h-3 shrink-0" strokeWidth={2.5} />
          )}
        </button>
      </div>

      {/* Mobile Collapsible In-Game Quests Tray */}
      <AnimatePresence>
        {mobileQuestsOpen && (
          <motion.div
            initial={{opacity: 0, y: -10}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -10}}
            className="lg:hidden relative z-20 w-full max-w-[440px] mx-auto px-3 pb-2"
          >
            <div className="cozy-card bg-[#FFFDF5] p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#4CAF50] flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" strokeWidth={2.5} />
                  {t(lang, 'questsTitle')}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileQuestsOpen(false)}
                  className="text-xs text-[#755038] font-bold cursor-pointer"
                >
                  {t(lang, 'closeBtn')}
                </button>
              </div>
              {renderInGameQuestList()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Playfield */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pb-safe pb-3 flex flex-col lg:grid lg:grid-cols-12 lg:items-center justify-center gap-3 lg:gap-6">
        {/* Side Console (Companion Skill + Score + Live In-Game Daily Quests on Desktop) */}
        <aside className="lg:col-span-4 w-full max-w-[440px] mx-auto lg:max-w-none flex lg:flex-col items-center lg:items-stretch justify-between gap-3 cozy-card bg-[#FFFDF5] p-2.5 sm:p-4">
          <button
            type="button"
            onClick={() => void handleCastCompanionSkill()}
            disabled={!skillReady || isBusy}
            className={`w-full flex items-center gap-3 rounded-2xl border-[2.5px] border-[#4A2E1B] p-1.5 pr-3 text-left transition-all ${
              skillReady
                ? 'cozy-btn-sm bg-[#E87A3E] text-[#FFFDF5] animate-hint-pulse cursor-pointer'
                : 'bg-[#FFF8E7] text-[#4A2E1B] cursor-default'
            }`}
          >
            <div className="shrink-0">
              <CritterPuppet
                id={companion.id}
                reaction={effectiveCritterReaction}
                accessoryId={companion.id === 'momo' ? save.equippedAccessoryId : 'none'}
                size={54}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold truncate">
                  {companion.name[lang]}
                </span>
                <span className="font-mono-num text-[11px] font-bold">
                  {skillReady ? '100%' : `${skillPct}%`}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    skillReady ? 'bg-[#FFF4CC]' : 'bg-[#4CAF50]'
                  }`}
                  style={{width: `${skillPct}%`}}
                />
              </div>
              <div className="text-[11px] font-bold truncate">
                {skillReady ? t(lang, 'skillReady') : companion.skill.name[lang]}
              </div>
            </div>
          </button>

          {/* Score & Stars (Desktop Sidebar; Mobile uses Top HUD & Sub-HUD strip) */}
          <div className="hidden lg:block text-left pt-3 border-t-[2.5px] border-[#4A2E1B]/15 shrink-0 space-y-1">
            <div className="text-[11px] text-[#755038] font-bold">{t(lang, 'score')}</div>
            <div className="font-mono-num text-lg sm:text-2xl font-bold text-[#4A2E1B]">
              {score.toLocaleString()}
            </div>
            {mode === 'campaign' && (
              <div className="flex items-center justify-end lg:justify-start gap-1">
                {level.starThresholds.map((th, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      score >= th ? 'fill-[#FDE047] text-[#4A2E1B]' : 'text-[#4A2E1B]/25'
                    }`}
                    strokeWidth={2.2}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Desktop Live In-Game Daily Quests Panel */}
          <div className="hidden lg:block pt-3 border-t-[2.5px] border-[#4A2E1B]/15 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#4CAF50]">
              <span className="inline-flex items-center gap-1.5">
                <Award className="w-4 h-4" strokeWidth={2.5} />
                {t(lang, 'questsTitle')}
              </span>
              {claimableQuestsCount > 0 && (
                <span className="font-mono-num bg-[#E87A3E] text-[#FFFDF5] border border-[#4A2E1B] px-1.5 py-0.5 rounded">
                  +{claimableQuestsCount}
                </span>
              )}
            </div>
            {renderInGameQuestList()}
          </div>
        </aside>

        {/* 7x7 Match-3 Grid + VFX Layer */}
        <section className="lg:col-span-8 w-full flex flex-col items-center justify-center relative">
          {/* Combo / Bonus Time / Toast / Tutorial Guidance Strip */}
          <div className="min-h-[36px] mb-1.5 flex items-center justify-center w-full max-w-[468px] px-2">
            <AnimatePresence mode="wait">
              {bonusTimeActive ? (
                <motion.div
                  key="bonus-time"
                  initial={{opacity: 0, scale: 0.85, y: 6}}
                  animate={{opacity: 1, scale: 1.05, y: 0}}
                  exit={{opacity: 0, scale: 0.9}}
                  className="font-display text-base sm:text-lg font-bold bg-[#FDE047] text-[#4A2E1B] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] px-4 py-0.5 rounded-full"
                >
                  ✨ {t(lang, 'sproutBonusTime')}
                </motion.div>
              ) : activeBooster ? (
                <motion.div
                  key="booster-hint"
                  initial={{opacity: 0, y: 4}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0}}
                  className="rounded-xl bg-[#FFF4CC] text-[#4A2E1B] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] px-3.5 py-1 text-xs font-bold"
                >
                  {t(lang, 'boosterTapHint')}
                </motion.div>
              ) : comboBanner ? (
                <motion.div
                  key={comboBanner}
                  initial={{opacity: 0, scale: 0.85, y: 6}}
                  animate={{opacity: 1, scale: 1, y: 0}}
                  exit={{opacity: 0, scale: 0.9}}
                  className="font-display text-base font-bold bg-[#FFF4CC] text-[#E87A3E] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] px-4 py-0.5 rounded-full"
                >
                  {comboBanner}
                </motion.div>
              ) : statusToast ? (
                <motion.div
                  key={statusToast}
                  initial={{opacity: 0, y: 4}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0}}
                  className="rounded-xl bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] px-3.5 py-1 text-xs font-bold"
                >
                  {statusToast}
                </motion.div>
              ) : tutorialTip ? (
                <p className="text-xs sm:text-sm font-bold text-[#4A2E1B] bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-xl px-3 py-1 text-center leading-snug">
                  {tutorialTip}
                </p>
              ) : null}
            </AnimatePresence>
          </div>

          {/* Board Container (High-Contrast Dark Moss Surface with Thick #4A2E1B Cozy Border) */}
          <div
            className={`relative w-full max-w-[min(94vw,440px)] sm:max-w-[476px] aspect-square rounded-[24px] bg-[#244236] border-[3px] border-[#4A2E1B] p-2 sm:p-2.5 shadow-[0_6px_0_#4A2E1B] touch-none overflow-hidden ${
              boardShaking ? 'animate-board-shake' : ''
            } ${activeBooster ? 'ring-4 ring-[#FDE047]' : ''}`}
          >
            {/* 7x7 Grid */}
            <div className="grid grid-cols-7 grid-rows-7 gap-1 sm:gap-1.5 w-full h-full">
              {board.flat().map((cell) => {
                const k = cellKey(cell.row, cell.col);
                const isSelected = selected?.[0] === cell.row && selected?.[1] === cell.col;
                const isFlashing = matchedFlashKeys.has(k);
                const isHinted = hintKeys.has(k);
                const isCheckerEven = (cell.row + cell.col) % 2 === 0;

                return (
                  <motion.button
                    key={cell.id}
                    layout={highGfx ? 'position' : false}
                    type="button"
                    initial={cell.isNew ? {scale: 0.55, opacity: 0, y: highGfx ? -22 : -10} : false}
                    animate={
                      isFlashing
                        ? {scale: 1.22, opacity: 0.12}
                        : isSelected
                          ? {scale: 1.08, opacity: 1, y: 0}
                          : {scale: 1, opacity: 1, y: 0}
                    }
                    transition={
                      highGfx
                        ? {layout: {type: 'spring', stiffness: 460, damping: 32}, duration: 0.16}
                        : {duration: 0.1}
                    }
                    onPointerDown={(e) => handleCellPointerDown(cell.row, cell.col, e)}
                    onPointerMove={handleCellPointerMove}
                    onPointerUp={() => handleCellPointerUp(cell.row, cell.col)}
                    aria-label={`${GEM_NAMES[cell.gem][lang]} ${cell.row + 1},${cell.col + 1}`}
                    className={`relative w-full h-full min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center p-1 sm:p-1.5 transition-colors cursor-pointer touch-none ${
                      cell.moss
                        ? 'bg-[#4CAF50]/35 ring-2 ring-inset ring-[#86EFAC]/80'
                        : isCheckerEven
                          ? 'bg-white/[0.06]'
                          : 'bg-white/[0.025]'
                    } ${
                      isSelected
                        ? 'ring-[3px] ring-[#FDE047] bg-[#FFF4CC]/25'
                        : isHinted
                          ? 'ring-[3px] ring-[#86EFAC] animate-hint-pulse'
                          : ''
                    }`}
                  >
                    <GemIcon
                      gem={cell.gem}
                      special={cell.special}
                      highGraphics={highGfx}
                      className="w-full h-full"
                    />
                  </motion.button>
                );
              })}
            </div>

            {/* Flat 2D Vector Detonation VFX Layer */}
            <AnimatePresence>
              {vfxBurst && (
                <div
                  key={vfxBurst.id}
                  className="absolute inset-0 pointer-events-none z-20 overflow-hidden"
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
                          style={{top: `${topPct}%`}}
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
                          style={{left: `${leftPct}%`}}
                          className="absolute top-0 bottom-0 -translate-x-1/2 w-5 bg-[#FFF4CC] border-x-[2.5px] border-[#4A2E1B]"
                        />
                      );
                    }

                    if (item.special === 'bomb') {
                      return (
                        <motion.div
                          key={`bomb-${idx}`}
                          initial={{scale: 0.25, opacity: 1}}
                          animate={{scale: 2.6, opacity: 0}}
                          transition={{duration: highGfx ? 0.4 : 0.22, ease: 'easeOut'}}
                          style={{top: `${topPct}%`, left: `${leftPct}%`}}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-[4px] border-[#4A2E1B] bg-[#FDE047]/65"
                        />
                      );
                    }

                    return (
                      <motion.div
                        key={`rb-${idx}`}
                        initial={{scale: 0.25, rotate: 0, opacity: 1}}
                        animate={{scale: 3.8, rotate: highGfx ? 90 : 0, opacity: 0}}
                        transition={{duration: highGfx ? 0.42 : 0.22, ease: 'easeOut'}}
                        style={{top: `${topPct}%`, left: `${leftPct}%`}}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-[4px] border-[#4A2E1B] bg-[#FDE8E1]/70"
                      />
                    );
                  })}
                </div>
              )}
            </AnimatePresence>

            {/* Floating Score Popups */}
            <div className="absolute inset-0 pointer-events-none z-25 overflow-hidden">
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
                      transition={{duration: 0.68, ease: 'easeOut'}}
                      style={{top: `${topPct}%`, left: `${leftPct}%`}}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 font-mono-num font-extrabold tracking-tight drop-shadow-[0_2px_0_#4A2E1B] ${
                        fs.isBig ? 'text-lg sm:text-xl text-[#FDE047]' : 'text-sm sm:text-base text-[#FFFDF5]'
                      }`}
                    >
                      {fs.text}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Companion Skill Cast Cinematic Overlay */}
            <AnimatePresence>
              {skillBanner && (
                <motion.div
                  key={skillBanner.id}
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  exit={{opacity: 0}}
                  transition={{duration: 0.16}}
                  className="absolute inset-0 z-30 pointer-events-none flex flex-col items-center justify-center bg-[#4A2E1B]/45"
                >
                  <motion.div
                    initial={{scale: 0.6, y: 16}}
                    animate={{scale: 1.05, y: 0}}
                    exit={{scale: 1.15, opacity: 0}}
                    transition={{type: 'spring', stiffness: 360, damping: 20}}
                    className="flex flex-col items-center gap-2 cozy-card bg-[#FFF8E7] px-5 py-4"
                  >
                    <CritterPuppet id={skillBanner.critterId} reaction="superDance" size={115} />
                    <span className="font-display text-lg font-bold text-[#4A2E1B] bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] px-4 py-1 rounded-xl">
                      {skillBanner.skillName}!
                    </span>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3 Tactical Boosters Bar */}
          <div className="mt-2.5 w-full max-w-[min(94vw,440px)] sm:max-w-[476px] grid grid-cols-3 gap-2">
            {(
              [
                {
                  type: 'paw' as BoosterType,
                  label: t(lang, 'boosterPaw'),
                  icon: Sparkles,
                  cost: BOOSTER_COSTS.paw,
                },
                {
                  type: 'cross' as BoosterType,
                  label: t(lang, 'boosterCross'),
                  icon: Crosshair,
                  cost: BOOSTER_COSTS.cross,
                },
                {
                  type: 'shuffle' as BoosterType,
                  label: t(lang, 'boosterShuffle'),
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
                  disabled={isBusy || isPaused || Boolean(endState) || !canAfford}
                  onClick={() => handleBoosterClick(b.type)}
                  className={`cozy-btn-sm min-h-[48px] px-2 py-1.5 flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isArmed
                      ? 'bg-[#FDE047] text-[#4A2E1B] ring-2 ring-[#E87A3E]'
                      : 'bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC]'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
                  <div className="min-w-0 text-left leading-tight">
                    <div className="truncate text-[11px] sm:text-xs">{b.label}</div>
                    <div className="font-mono-num text-[10px] text-[#755038]">
                      {freeCount > 0 ? `${t(lang, 'boosterFree')} ×${freeCount}` : `${b.cost} xu`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Pause Modal */}
      {isPaused && !endState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#4A2E1B]/55 p-4">
          <div className="cozy-card w-full max-w-xs bg-[#FFF8E7] p-6 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#4A2E1B]">
              {t(lang, 'pause')}
            </h2>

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
                onClick={resetGame}
                className="cozy-btn w-full min-h-[46px] bg-[#E8C59E] text-[#4A2E1B] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D5A876] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                <span>{t(lang, 'restart')}</span>
              </button>
              <button
                type="button"
                onClick={onExitHome}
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#4A2E1B]/55 p-4">
          <motion.div
            initial={{opacity: 0, scale: 0.92, y: 12}}
            animate={{opacity: 1, scale: 1, y: 0}}
            transition={{duration: 0.2}}
            className="cozy-card w-full max-w-sm bg-[#FFF8E7] p-6 text-center space-y-4"
          >
            {endState.type === 'victory' && (
              <>
                <div className="flex justify-center">
                  <CritterPuppet id={companion.id} reaction="happy" size={110} />
                </div>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-9 h-9 ${
                        s <= endState.stars
                          ? 'fill-[#FDE047] text-[#4A2E1B]'
                          : 'text-[#4A2E1B]/20'
                      }`}
                      strokeWidth={2.2}
                    />
                  ))}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#4A2E1B]">
                  {t(lang, 'victoryTitle')}
                </h2>
                <div className="font-mono-num text-3xl font-bold text-[#E87A3E]">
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

                {endState.newlyUnlocked.length > 0 && (
                  <div className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] p-3.5 space-y-2">
                    <p className="text-xs font-bold text-[#E87A3E]">
                      {t(lang, 'newCritterUnlocked')}
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      {endState.newlyUnlocked.map((cid) => (
                        <div key={cid} className="flex flex-col items-center">
                          <CritterPuppet id={cid} size={64} reaction="bounce" />
                          <span className="text-xs font-bold text-[#4A2E1B]">
                            {getCritterById(cid).name[lang]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 pt-2">
                  {level.id < 12 && (
                    <button
                      type="button"
                      onClick={() => onStartNextLevel(level.id + 1)}
                      className="cozy-btn w-full min-h-[48px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
                    >
                      <span>{t(lang, 'nextLevel')}</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                    </button>
                  )}
                  {endState.newlyUnlocked.length > 0 && (
                    <button
                      type="button"
                      onClick={onOpenSanctuary}
                      className="cozy-btn w-full min-h-[46px] bg-[#4CAF50] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#3F9A43] cursor-pointer"
                    >
                      <Heart className="w-4 h-4" strokeWidth={2.5} />
                      <span>{t(lang, 'visitSanctuary')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onExitHome}
                    className="cozy-btn w-full min-h-[46px] bg-[#FFFDF5] text-[#4A2E1B] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FFF4CC] cursor-pointer"
                  >
                    <Home className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'quitToMap')}</span>
                  </button>
                </div>
              </>
            )}

            {endState.type === 'defeat' && (
              <>
                <div className="flex justify-center">
                  <CritterPuppet id={companion.id} reaction="shocked" size={110} />
                </div>
                <h2 className="font-display text-2xl font-bold text-[#4A2E1B]">
                  {t(lang, 'defeatTitle')}
                </h2>
                <div className="font-mono-num text-2xl font-bold text-[#E87A3E]">
                  {score.toLocaleString()}
                </div>
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={resetGame}
                    className="cozy-btn w-full min-h-[48px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'tryAgain')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExitHome}
                    className="cozy-btn w-full min-h-[46px] bg-[#FFFDF5] text-[#4A2E1B] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FFF4CC] cursor-pointer"
                  >
                    <Home className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'quitToMap')}</span>
                  </button>
                </div>
              </>
            )}

            {endState.type === 'endlessOver' && (
              <>
                <div className="flex justify-center">
                  <CritterPuppet
                    id={companion.id}
                    reaction={endState.isNewBest ? 'happy' : 'curious'}
                    size={105}
                  />
                </div>
                {endState.isNewBest && (
                  <p className="inline-block text-xs font-bold text-[#4A2E1B] bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-lg px-3 py-0.5">
                    {t(lang, 'newBest')}
                  </p>
                )}
                <h2 className="font-display text-2xl font-bold text-[#4A2E1B]">
                  {t(lang, 'endlessOverTitle')}
                </h2>
                <div className="font-mono-num text-3xl font-bold text-[#E87A3E]">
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
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={resetGame}
                    className="cozy-btn w-full min-h-[48px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#D6692F] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'restart')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExitHome}
                    className="cozy-btn w-full min-h-[46px] bg-[#FFFDF5] text-[#4A2E1B] font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FFF4CC] cursor-pointer"
                  >
                    <Home className="w-4 h-4" strokeWidth={2.5} />
                    <span>{t(lang, 'quitToMap')}</span>
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
};
