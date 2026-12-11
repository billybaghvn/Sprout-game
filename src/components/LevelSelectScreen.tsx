import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Infinity as InfinityIcon,
  Lock,
  Package,
  Play,
  RotateCcw,
  Star,
  X,
  Zap,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {GEM_NAMES, t} from '../data/i18n';
import {getLevelById, LEVELS} from '../data/levels';
import {PlayerSaveData} from '../types/game';
import {soundEngine} from '../utils/audio';
import {getHighestCompletedLevel, getTotalStars} from '../utils/storage';
import {CritterPuppet} from './CritterPuppet';
import {GemIcon} from './GemTile';

interface LevelSelectScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
  onSelectLevel: (levelId: number) => void;
  onPlayEndless: () => void;
  onOpenChest?: () => void;
  onRegisterBackHandler?: (handler: (() => boolean) | null) => void;
}

const PATH_W = 360;
const ROW_STEP = 110;
const TOP_PAD = 88;
const BOTTOM_PAD = 112;
const PATH_H = TOP_PAD + (LEVELS.length - 1) * ROW_STEP + BOTTOM_PAD;
const ZIGZAG_X = [86, 180, 274, 180] as const;

interface NodePoint {
  levelId: number;
  x: number;
  y: number;
  side: 'left' | 'center' | 'right';
}

interface ChestNode {
  levelId: number;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
}

const NODE_POINTS: NodePoint[] = LEVELS.map((lvl, idx) => {
  const x = ZIGZAG_X[idx % ZIGZAG_X.length];
  const y = PATH_H - BOTTOM_PAD - idx * ROW_STEP;
  const side: NodePoint['side'] = x < 140 ? 'left' : x > 220 ? 'right' : 'center';
  return {levelId: lvl.id, x, y, side};
});

const MILESTONE_CHESTS: ChestNode[] = [5, 10, 15, 20]
  .map((lvlId) => {
    const pt = NODE_POINTS.find((n) => n.levelId === lvlId);
    if (!pt) return null;
    const chestX = pt.side === 'right' ? pt.x - 94 : pt.x + 94;
    return {
      levelId: lvlId,
      x: chestX,
      y: pt.y - 8,
      anchorX: pt.x,
      anchorY: pt.y,
    };
  })
  .filter((c): c is ChestNode => c !== null);

const MAIN_PATH_D = NODE_POINTS.reduce((acc, pt, idx) => {
  if (idx === 0) return `M ${pt.x} ${pt.y}`;
  const prev = NODE_POINTS[idx - 1];
  const midY = (prev.y + pt.y) / 2;
  return `${acc} C ${prev.x} ${midY}, ${pt.x} ${midY}, ${pt.x} ${pt.y}`;
}, '');

type MarginPropKind = 'pot' | 'sprout' | 'pebbles';

const MARGIN_KINDS: MarginPropKind[] = ['pot', 'pebbles', 'sprout'];
const MARGIN_PROPS: Array<{kind: MarginPropKind; xPct: number; yPx: number}> = Array.from(
  {length: Math.max(1, Math.floor((PATH_H - 180) / 160) + 1)},
  (_, idx) => ({
    kind: MARGIN_KINDS[idx % MARGIN_KINDS.length],
    xPct: idx % 2 === 0 ? 86 : 13,
    yPx: Math.max(96, PATH_H - 96 - idx * 160),
  })
);

const MarginDecorSvg: React.FC<{kind: MarginPropKind}> = React.memo(({kind}) => {
  if (kind === 'pot') {
    return (
      <svg width="36" height="40" viewBox="0 0 36 40" fill="none" aria-hidden="true">
        <path d="M18 18 Q18 11 18 8" stroke="#4A2E1B" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M18 11 Q25 4 29 9 Q24 15 18 11 Z"
          fill="#63C76A"
          stroke="#4A2E1B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M18 12 Q11 5 7 10 Q12 16 18 12 Z"
          fill="#4CAF50"
          stroke="#4A2E1B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M9 19 H27 L24 35 H12 Z"
          fill="#E87A3E"
          stroke="#4A2E1B"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <rect
          x="7"
          y="16"
          width="22"
          height="5"
          rx="2.5"
          fill="#F4A261"
          stroke="#4A2E1B"
          strokeWidth="2.2"
        />
      </svg>
    );
  }
  if (kind === 'sprout') {
    return (
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true">
        <ellipse cx="15" cy="24" rx="8" ry="3" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2" />
        <path d="M15 23 V13" stroke="#4A2E1B" strokeWidth="2.3" strokeLinecap="round" />
        <path
          d="M15 14 Q22 7 26 12 Q21 17 15 14 Z"
          fill="#63C76A"
          stroke="#4A2E1B"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M15 15 Q8 8 4 13 Q9 18 15 15 Z"
          fill="#4CAF50"
          stroke="#4A2E1B"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="32" height="22" viewBox="0 0 32 22" fill="none" aria-hidden="true">
      <ellipse cx="12" cy="14" rx="8" ry="5" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="2.2" />
      <ellipse cx="23" cy="15" rx="5.5" ry="3.8" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.2" />
    </svg>
  );
});
MarginDecorSvg.displayName = 'MarginDecorSvg';

export const LevelSelectScreen: React.FC<LevelSelectScreenProps> = ({
  save,
  onBack,
  onSelectLevel,
  onPlayEndless,
  onOpenChest,
  onRegisterBackHandler,
}) => {
  const lang = save.language;
  const highestCleared = getHighestCompletedLevel(save);
  const currentLevelId = Math.min(LEVELS.length, highestCleared + 1);
  const allCleared = highestCleared >= LEVELS.length;
  const totalStars = getTotalStars(save);

  const [chapter, setChapter] = useState<1 | 2>(1);
  const [previewLevelId, setPreviewLevelId] = useState<number | null>(null);
  const [chestToast, setChestToast] = useState<string | null>(null);

  const currentNodeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (chapter !== 1) return;
    const raf = window.requestAnimationFrame(() => {
      currentNodeRef.current?.scrollIntoView({behavior: 'auto', block: 'center'});
    });
    return () => window.cancelAnimationFrame(raf);
  }, [chapter, currentLevelId]);

  useEffect(() => {
    if (!chestToast) return;
    const timer = window.setTimeout(() => setChestToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [chestToast]);

  useEffect(() => {
    if (!onRegisterBackHandler) return;
    onRegisterBackHandler(() => {
      if (previewLevelId !== null) {
        soundEngine.playTap();
        setPreviewLevelId(null);
        return true;
      }
      return false;
    });
    return () => onRegisterBackHandler(null);
  }, [onRegisterBackHandler, previewLevelId]);

  const previewLevel = useMemo(
    () => (previewLevelId ? getLevelById(previewLevelId) : null),
    [previewLevelId]
  );
  const previewProgress = previewLevelId ? save.levels[previewLevelId] : undefined;

  const handleChestClick = (lvlId: number) => {
    soundEngine.playTap();
    const cleared = Boolean(save.levels[lvlId]?.completed);
    if (cleared && save.chestsReady > 0 && onOpenChest) {
      onOpenChest();
      return;
    }
    setChestToast(
      cleared
        ? `Level ${lvlId} Milestone Cleared! Check your Crates on the Loft.`
        : `Milestone Chest: Clear Level ${lvlId} to earn a bonus crate!`
    );
  };

  return (
    <div className="relative h-[100dvh] w-full flex flex-col bg-[#FFF8E7] text-[#4A2E1B] overflow-hidden select-none">
      {/* Top Header: Back to Loft + Stars / Coins */}
      <header
        className="relative z-30 shrink-0 w-full bg-[#FFF8E7] border-b-[3px] border-[#4A2E1B] px-3 sm:px-5 pb-2.5 flex items-center justify-between gap-2"
        style={{paddingTop: 'max(10px, env(safe-area-inset-top))'}}
      >
        <button
          type="button"
          onClick={onBack}
          className="cozy-btn-sm min-h-[44px] min-w-[44px] px-3 bg-[#FFFDF5] text-xs sm:text-sm font-bold text-[#4A2E1B] inline-flex items-center gap-1.5 hover:bg-[#FFF4CC] cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2.6} />
          <span>{t(lang, 'backHome')}</span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] inline-flex items-center gap-1 text-xs sm:text-sm font-mono-num font-extrabold text-[#4A2E1B]">
            <Star className="w-4 h-4 fill-[#FDE047] text-[#4A2E1B] shrink-0" strokeWidth={2.2} />
            <span>
              {totalStars}/{LEVELS.length * 3}
            </span>
          </div>
          <div className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#FDE8E1] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] inline-flex items-center gap-1 text-xs sm:text-sm font-mono-num font-extrabold text-[#4A2E1B]">
            <Coins className="w-4 h-4 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
            <span>{save.dewCoins}</span>
          </div>
        </div>
      </header>

      {/* Chapter Header Card */}
      <div className="relative z-20 shrink-0 w-full max-w-md mx-auto px-3 pt-2.5 pb-1">
        <div className="rounded-2xl bg-[#FFFDF5] border-[3px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B] px-2 py-1.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setChapter((c) => (c === 2 ? 1 : 2));
            }}
            aria-label="Previous Chapter"
            className="cozy-btn-sm min-w-[44px] min-h-[44px] bg-[#FFF4CC] hover:bg-[#FCE9A6] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5 text-[#4A2E1B]" strokeWidth={2.7} />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <div className="font-display text-sm sm:text-base font-bold text-[#4A2E1B] truncate">
              {chapter === 1 ? t(lang, 'chapter1Title') : t(lang, 'chapter2Title')}
            </div>
            <div className="flex items-center justify-center gap-2 mt-0.5">
              <span className="text-[11px] font-bold text-[#755038]">
                {chapter === 1 ? `${highestCleared}/${LEVELS.length} Cleared` : t(lang, 'comingSoonBadge')}
              </span>
              {chapter === 1 && (
                <button
                  type="button"
                  onClick={onPlayEndless}
                  className="inline-flex items-center gap-1 rounded-full bg-[#E4F5E1] border-[1.5px] border-[#4A2E1B] px-2 py-0.5 text-[10px] font-extrabold text-[#245A27] hover:bg-[#CFEBD0] cursor-pointer"
                >
                  <InfinityIcon className="w-3 h-3" strokeWidth={2.6} />
                  <span>Endless</span>
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setChapter((c) => (c === 1 ? 2 : 1));
            }}
            aria-label="Next Chapter"
            className="cozy-btn-sm min-w-[44px] min-h-[44px] bg-[#FFF4CC] hover:bg-[#FCE9A6] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ChevronRight className="w-5 h-5 text-[#4A2E1B]" strokeWidth={2.7} />
          </button>
        </div>
      </div>

      {/* Main Scrollable Stepping-Stone Path */}
      {chapter === 1 ? (
        <main className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain w-full">
          <div
            className="relative w-full max-w-[390px] mx-auto"
            style={{height: `${PATH_H}px`}}
          >
            {/* Soft Center Dirt Trail + Dashed Zig-Zag SVG Path */}
            <svg
              viewBox={`0 0 ${PATH_W} ${PATH_H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {/* Soft beige / muted sand path stripe */}
              <path
                d={MAIN_PATH_D}
                fill="none"
                stroke="var(--level-path-stripe)"
                strokeWidth="42"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Milestone chest dashed branches */}
              {MILESTONE_CHESTS.map((ch) => (
                <line
                  key={`branch-${ch.levelId}`}
                  x1={ch.anchorX}
                  y1={ch.anchorY}
                  x2={ch.x}
                  y2={ch.y}
                  stroke="var(--level-path-dash)"
                  strokeWidth="3.5"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />
              ))}
              {/* Main zig-zag dashed connector */}
              <path
                d={MAIN_PATH_D}
                fill="none"
                stroke="var(--level-path-dash)"
                strokeWidth="4"
                strokeDasharray="10 9"
                strokeLinecap="round"
              />
            </svg>

            {/* Lightweight Repeating Margin SVG Motifs */}
            {MARGIN_PROPS.map((prop, idx) => (
              <div
                key={idx}
                style={{left: `${prop.xPct}%`, top: `${prop.yPx}px`}}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-90"
              >
                <MarginDecorSvg kind={prop.kind} />
              </div>
            ))}

            {/* Milestone Chests at Levels 5, 10, 15, 20 */}
            {MILESTONE_CHESTS.map((ch) => {
              const chestCleared = Boolean(save.levels[ch.levelId]?.completed);
              return (
                <button
                  key={`chest-${ch.levelId}`}
                  type="button"
                  onClick={() => handleChestClick(ch.levelId)}
                  aria-label={`${t(lang, 'milestoneChestLabel')} Level ${ch.levelId}`}
                  style={{
                    left: `${(ch.x / PATH_W) * 100}%`,
                    top: `${(ch.y / PATH_H) * 100}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 min-w-[50px] min-h-[50px] rounded-2xl border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] flex flex-col items-center justify-center px-1.5 cursor-pointer transition-transform active:translate-y-0.5 ${
                    chestCleared ? 'bg-[#E4F5E1]' : 'bg-[#FFF4CC] hover:bg-[#FCE9A6]'
                  }`}
                >
                  <Package
                    className={`w-5 h-5 ${chestCleared ? 'text-[#4CAF50]' : 'text-[#E87A3E]'}`}
                    strokeWidth={2.5}
                  />
                  <span className="font-mono-num text-[9px] font-extrabold leading-none mt-0.5 text-[#4A2E1B]">
                    Lv.{ch.levelId}
                  </span>
                </button>
              );
            })}

            {/* Level Nodes (01 -> N bottom-to-top) */}
            {NODE_POINTS.map((pt) => {
              const lvl = getLevelById(pt.levelId);
              const prog = save.levels[lvl.id];
              const completed = Boolean(prog?.completed);
              const unlocked = lvl.id === 1 || lvl.id <= highestCleared + 1;
              const isCurrent = lvl.id === currentLevelId && !allCleared;
              const isLastCurrent = lvl.id === currentLevelId && allCleared;
              const highlightCurrent = isCurrent || isLastCurrent;
              const stars = prog?.stars ?? 0;

              const sproutOnLeft = pt.side === 'right';

              return (
                <div
                  key={lvl.id}
                  style={{
                    left: `${(pt.x / PATH_W) * 100}%`,
                    top: `${(pt.y / PATH_H) * 100}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center"
                >
                  {/* Sprout Bouncing Companion Avatar Next to Current Level */}
                  {highlightCurrent && (
                    <div
                      className={`pointer-events-none absolute top-1/2 -translate-y-1/2 animate-critter-hop ${
                        sproutOnLeft ? '-left-[64px]' : '-right-[64px]'
                      }`}
                    >
                      <CritterPuppet
                        id={save.activeCompanionId}
                        reaction="happy"
                        accessoryId={save.activeCompanionId === 'momo' ? save.equippedAccessoryId : 'none'}
                        size={52}
                      />
                    </div>
                  )}

                  <button
                    ref={highlightCurrent ? currentNodeRef : undefined}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      if (completed) {
                        soundEngine.playSheetOpen();
                        setPreviewLevelId(lvl.id);
                      } else {
                        soundEngine.playTap();
                        onSelectLevel(lvl.id);
                      }
                    }}
                    aria-label={`Level ${lvl.id}`}
                    className={`relative rounded-full flex flex-col items-center justify-center transition-transform ${
                      highlightCurrent
                        ? 'w-[70px] h-[70px] scale-[1.2] bg-[#E87A3E] text-[#FFFDF5] border-[3px] border-[#4A2E1B] shadow-[0_5px_0_#4A2E1B] ring-[5px] ring-[#FDE047]/85 cursor-pointer'
                        : completed
                          ? 'w-[66px] h-[66px] bg-[#E4F5E1] text-[#4A2E1B] border-[3px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B] hover:bg-[#D4F0CF] cursor-pointer active:translate-y-0.5'
                          : unlocked
                            ? 'w-[66px] h-[66px] bg-[#FFF4CC] text-[#4A2E1B] border-[3px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B] cursor-pointer'
                            : 'w-[62px] h-[62px] bg-[var(--level-locked-bg)] text-[var(--level-locked-text)] border-[2.5px] border-[var(--level-locked-border)] cursor-not-allowed'
                    }`}
                  >
                    {!unlocked ? (
                      <>
                        <Lock className="w-4 h-4 text-current mb-0.5" strokeWidth={2.5} />
                        <span className="font-mono-num text-xs font-extrabold leading-none">
                          {String(lvl.id).padStart(2, '0')}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-mono-num text-xl font-extrabold leading-none">
                          {String(lvl.id).padStart(2, '0')}
                        </span>
                        {lvl.isTutorial && !completed && (
                          <span className="text-[9px] font-extrabold uppercase tracking-tight opacity-90 mt-0.5">
                            Tut
                          </span>
                        )}
                      </>
                    )}

                    {/* Completed Green Checkmark Badge */}
                    {completed && (
                      <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-[#4CAF50] border-2 border-[#4A2E1B] text-[#FFFDF5] flex items-center justify-center shadow-[0_2px_0_#4A2E1B]">
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </span>
                    )}

                    {/* 1-3 Earned Stars Badge Strip */}
                    {completed && (
                      <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-full px-1.5 py-0.5 shadow-[0_2px_0_#4A2E1B]">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= stars
                                ? 'fill-[#FDE047] text-[#4A2E1B]'
                                : 'fill-transparent text-[#4A2E1B]/25'
                            }`}
                            strokeWidth={2.2}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </main>
      ) : (
        <main className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-6">
          <div className="cozy-card bg-[#FFFDF5] max-w-sm w-full p-6 text-center space-y-3">
            <div className="flex justify-center">
              <CritterPuppet id={save.activeCompanionId} reaction="curious" size={96} />
            </div>
            <span className="inline-block rounded-full bg-[#FFF4CC] border-2 border-[#4A2E1B] px-3 py-0.5 text-xs font-extrabold text-[#E87A3E]">
              {t(lang, 'comingSoonBadge')}
            </span>
            <h2 className="font-display text-xl font-bold text-[#4A2E1B]">
              {t(lang, 'chapter2Title')}
            </h2>
            <p className="text-xs font-semibold text-[#755038] leading-relaxed">
              Sprout is busy tidying up the Starlight Attic for the next update. Keep collecting stars in Chapter 1!
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setChapter(1);
              }}
              className="cozy-btn w-full min-h-[46px] bg-[#E87A3E] hover:bg-[#D6692F] text-[#FFFDF5] font-bold text-sm cursor-pointer"
            >
              Back to Chapter 1
            </button>
          </div>
        </main>
      )}

      {/* Milestone Chest Toast */}
      <AnimatePresence>
        {chestToast && (
          <motion.div
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: 6}}
            className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-40 max-w-[90vw] rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] px-4 py-2 text-xs font-bold text-[#4A2E1B] text-center"
          >
            {chestToast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pinned One-Handed Bottom Play CTA */}
      <footer
        className="relative z-30 shrink-0 w-full bg-[#FFF8E7] border-t-[3px] border-[#4A2E1B] px-4 pt-2.5"
        style={{paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 12px))'}}
      >
        <div className="max-w-md mx-auto">
          <button
            type="button"
            data-testid="map-continue-btn"
            onClick={() => onSelectLevel(currentLevelId)}
            className="cozy-btn w-full min-h-[54px] bg-[#E87A3E] hover:bg-[#D6692F] text-[#FFFDF5] font-display text-base sm:text-lg font-bold tracking-wide inline-flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current shrink-0" strokeWidth={2.5} />
            <span>
              {allCleared ? t(lang, 'replayLevelCta') : t(lang, 'continueLevelCta')} • LEVEL{' '}
              {String(currentLevelId).padStart(2, '0')}
            </span>
          </button>
        </div>
      </footer>

      {/* Completed Level Preview Bottom Sheet */}
      <AnimatePresence>
        {previewLevel && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            onClick={() => setPreviewLevelId(null)}
            className="fixed inset-0 z-[90] flex items-end justify-center bg-[rgba(45,28,16,0.55)]"
          >
            <motion.div
              initial={{y: '100%'}}
              animate={{y: 0}}
              exit={{y: '100%'}}
              transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
              onClick={(e) => e.stopPropagation()}
              style={{paddingBottom: 'calc(16px + env(safe-area-inset-bottom, 16px))'}}
              className="w-full max-w-md rounded-t-[26px] bg-[#FFF8E7] border-t-[3px] border-x-[3px] border-[#4A2E1B] shadow-[0_-4px_0_#4A2E1B] px-5 pt-4 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-block text-[11px] font-extrabold text-[#245A27] bg-[#E4F5E1] border-2 border-[#4A2E1B] rounded-lg px-2 py-0.5">
                    Level {String(previewLevel.id).padStart(2, '0')} · {previewLevel.moves} Moves
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#4A2E1B] mt-1 leading-snug">
                    {previewLevel.title.en.replace(/^Level \d+ · /, '')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewLevelId(null)}
                  aria-label={t(lang, 'closeBtn')}
                  className="cozy-btn-sm min-w-[44px] min-h-[44px] bg-[#FFFDF5] hover:bg-[#FFF4CC] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5 text-[#4A2E1B]" strokeWidth={2.6} />
                </button>
              </div>

              {/* Best Record */}
              <div className="rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] px-4 py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs font-extrabold text-[#4A2E1B]">
                  {t(lang, 'bestRecordLabel')}
                </span>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= (previewProgress?.stars ?? 0)
                            ? 'fill-[#FDE047] text-[#4A2E1B]'
                            : 'text-[#4A2E1B]/25'
                        }`}
                        strokeWidth={2.2}
                      />
                    ))}
                  </div>
                  <span className="font-mono-num text-sm font-extrabold text-[#E87A3E]">
                    {(previewProgress?.bestScore ?? 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Objectives */}
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-[#755038]">
                  {t(lang, 'objectivesLabel')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {previewLevel.objectives.map((obj, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] px-3 py-1.5 text-xs font-bold text-[#4A2E1B]"
                    >
                      {obj.type === 'collect' && obj.gem ? (
                        <>
                          <div className="w-4 h-4">
                            <GemIcon gem={obj.gem} highGraphics={false} />
                          </div>
                          <span>
                            {obj.target} {GEM_NAMES[obj.gem].en}
                          </span>
                        </>
                      ) : obj.type === 'moss' ? (
                        <>
                          <span className="w-3.5 h-3.5 rounded bg-[#4CAF50] border border-[#4A2E1B]" />
                          <span>Clear {obj.target} Moss</span>
                        </>
                      ) : obj.type === 'specials' ? (
                        <>
                          <Zap className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
                          <span>{obj.target} Specials</span>
                        </>
                      ) : (
                        <>
                          <Star className="w-4 h-4 fill-[#FDE047] text-[#4A2E1B]" strokeWidth={2.2} />
                          <span>{obj.target.toLocaleString()} Score</span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const id = previewLevel.id;
                  setPreviewLevelId(null);
                  onSelectLevel(id);
                }}
                className="cozy-btn w-full min-h-[50px] bg-[#E87A3E] hover:bg-[#D6692F] text-[#FFFDF5] font-display text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={2.6} />
                <span>{t(lang, 'replayBtn')}</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
