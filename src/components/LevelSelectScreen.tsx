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

const MILESTONE_CHESTS: ChestNode[] = [5, 10, 15, 20, 25, 30]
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

const getNodeY = (levelId: number): number =>
  NODE_POINTS[Math.min(NODE_POINTS.length - 1, Math.max(0, levelId - 1))]?.y ?? TOP_PAD;

const MAIN_PATH_D = NODE_POINTS.reduce((acc, pt, idx) => {
  if (idx === 0) return `M ${pt.x} ${pt.y}`;
  const prev = NODE_POINTS[idx - 1];
  const midY = (prev.y + pt.y) / 2;
  return `${acc} C ${prev.x} ${midY}, ${pt.x} ${midY}, ${pt.x} ${pt.y}`;
}, '');

type MarginPropKind = 'pot' | 'sprout' | 'pebbles' | 'mushroom' | 'flowers' | 'bush';

const MARGIN_KINDS: MarginPropKind[] = [
  'pot',
  'flowers',
  'pebbles',
  'bush',
  'sprout',
  'mushroom',
];
const MARGIN_PROPS: Array<{kind: MarginPropKind; xPct: number; yPx: number}> = Array.from(
  {length: Math.max(1, Math.floor((PATH_H - 180) / 145) + 1)},
  (_, idx) => ({
    kind: MARGIN_KINDS[idx % MARGIN_KINDS.length],
    xPct: idx % 2 === 0 ? 87 : 12,
    yPx: Math.max(105, PATH_H - 105 - idx * 145),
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
  if (kind === 'mushroom') {
    return (
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
        <ellipse cx="17" cy="29" rx="10" ry="3" fill="#D5A876" opacity="0.65" />
        <rect x="13" y="17" width="8" height="12" rx="3.5" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="2.2" />
        <path
          d="M5 18 C5 9 11 5 17 5 C23 5 29 9 29 18 Z"
          fill="#E85D4A"
          stroke="#4A2E1B"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2.2" fill="#FFF8E7" />
        <circle cx="21" cy="11" r="1.8" fill="#FFF8E7" />
        <circle cx="17" cy="15" r="1.6" fill="#FFF8E7" />
      </svg>
    );
  }
  if (kind === 'flowers') {
    return (
      <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
        <path d="M10 24 Q10 16 10 12" stroke="#4CAF50" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M25 24 Q25 18 25 14" stroke="#4CAF50" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="10" cy="10" r="4.8" fill="#F9A8D4" stroke="#4A2E1B" strokeWidth="2" />
        <circle cx="10" cy="10" r="2" fill="#FDE047" />
        <circle cx="25" cy="12" r="4.2" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2" />
        <circle cx="25" cy="12" r="1.8" fill="#E87A3E" />
      </svg>
    );
  }
  if (kind === 'bush') {
    return (
      <svg width="42" height="28" viewBox="0 0 42 28" fill="none" aria-hidden="true">
        <path
          d="M6 23 C4 16 10 11 16 13 C18 7 28 7 30 13 C36 12 40 18 36 23 Z"
          fill="#63C76A"
          stroke="#4A2E1B"
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <circle cx="15" cy="18" r="2.2" fill="#E85D4A" />
        <circle cx="26" cy="16" r="2.2" fill="#E85D4A" />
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

const Chapter1ScenicBackdrop: React.FC<{isDark: boolean}> = React.memo(({isDark}) => {
  const meadowA = isDark ? 'rgba(43, 62, 48, 0.32)' : 'rgba(216, 241, 206, 0.55)';
  const meadowB = isDark ? 'rgba(54, 43, 33, 0.35)' : 'rgba(253, 240, 213, 0.6)';
  const brookFill = isDark ? '#1D354A' : '#BAE6FD';
  const brookShine = isDark ? '#38BDF8' : '#E0F2FE';
  const treeCanopyA = isDark ? '#2B5B3B' : '#63C76A';
  const treeCanopyB = isDark ? '#224930' : '#4CAF50';

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
      {/* Subtle Biome Meadow Patches */}
      <div
        className="absolute inset-x-0 bottom-0 h-[560px]"
        style={{
          background: `radial-gradient(ellipse 95% 60% at 50% 80%, ${meadowB}, transparent 75%)`,
        }}
      />
      <div
        className="absolute inset-x-0 h-[520px]"
        style={{
          top: `${Math.max(400, getNodeY(12) - 180)}px`,
          background: `radial-gradient(ellipse 90% 55% at 50% 50%, ${meadowA}, transparent 72%)`,
        }}
      />
      <div
        className="absolute inset-x-0 h-[640px]"
        style={{
          top: `${Math.max(220, getNodeY(20) - 200)}px`,
          background: `radial-gradient(ellipse 92% 55% at 48% 50%, ${meadowA}, transparent 74%)`,
        }}
      />
      <div
        className="absolute inset-x-0 top-0 h-[660px]"
        style={{
          background: `radial-gradient(ellipse 95% 60% at 50% 25%, ${isDark ? 'rgba(72, 54, 96, 0.25)' : 'rgba(234, 228, 250, 0.65)'}, transparent 75%)`,
        }}
      />

      {/* ZONE 2 Landmark: Mossy Brook curving beneath trail between Lv.6 & Lv.7 */}
      <svg
        viewBox="0 0 360 150"
        className="absolute left-0 w-full h-[150px]"
        style={{top: `${getNodeY(7) - 22}px`}}
      >
        <path
          d="M-10 92 Q90 120 180 86 T370 72 L370 116 Q260 132 175 124 T-10 134 Z"
          fill={brookFill}
          stroke="#4A2E1B"
          strokeWidth="3"
        />
        <path d="M22 110 Q72 104 115 112" stroke={brookShine} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        <path d="M245 92 Q295 86 338 94" stroke={brookShine} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        {/* Lilypads & river pebbles */}
        <circle cx="52" cy="116" r="9" fill={treeCanopyA} stroke="#4A2E1B" strokeWidth="2.2" />
        <path d="M52 116 L59 112" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round" />
        <circle cx="308" cy="100" r="8" fill={treeCanopyB} stroke="#4A2E1B" strokeWidth="2.2" />
        <circle cx="308" cy="95" r="3" fill="#F9A8D4" stroke="#4A2E1B" strokeWidth="1.5" />
        {/* Wooden Plank Footbridge crossing the brook along path */}
        <g transform="translate(198, 52) rotate(-18)">
          <rect x="0" y="10" width="54" height="44" rx="5" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.8" />
          <line x1="0" y1="22" x2="54" y2="22" stroke="#4A2E1B" strokeWidth="2" />
          <line x1="0" y1="34" x2="54" y2="34" stroke="#4A2E1B" strokeWidth="2" />
          <line x1="0" y1="45" x2="54" y2="45" stroke="#4A2E1B" strokeWidth="2" />
          <rect x="-3" y="6" width="8" height="52" rx="3" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.4" />
          <rect x="49" y="6" width="8" height="52" rx="3" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.4" />
        </g>
      </svg>

      {/* ZONE 1 Landmark: Sunlit Porch Fence & Signpost (opposite Lv.2 & Lv.4) */}
      <svg
        viewBox="0 0 90 74"
        className="absolute right-2 w-[82px] h-[68px]"
        style={{top: `${getNodeY(2) - 24}px`}}
      >
        {/* Cozy wooden fence + flower pot */}
        <rect x="10" y="34" width="68" height="8" rx="3" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="2.4" />
        <rect x="16" y="20" width="12" height="42" rx="4" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.4" />
        <rect x="38" y="20" width="12" height="42" rx="4" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.4" />
        <rect x="60" y="20" width="12" height="42" rx="4" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.4" />
        <circle cx="22" cy="14" r="5" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2" />
        <circle cx="66" cy="14" r="4.5" fill="#F9A8D4" stroke="#4A2E1B" strokeWidth="2" />
      </svg>

      <svg
        viewBox="0 0 80 76"
        className="absolute left-3 w-[74px] h-[70px]"
        style={{top: `${getNodeY(4) - 24}px`}}
      >
        {/* Wooden Signpost & Berry Bush */}
        <rect x="34" y="24" width="9" height="42" rx="3" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.4" />
        <path d="M16 18 H58 L66 27 L58 36 H16 Z" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
        <line x1="24" y1="25" x2="50" y2="25" stroke="#E87A3E" strokeWidth="3" strokeLinecap="round" />
        <line x1="24" y1="30" x2="43" y2="30" stroke="#755038" strokeWidth="2.2" strokeLinecap="round" />
      </svg>

      {/* ZONE 3 Landmarks: Berry & Shroom Glade Trees & Stump */}
      <svg
        viewBox="0 0 86 96"
        className="absolute left-2 w-[78px] h-[88px]"
        style={{top: `${getNodeY(12) - 24}px`}}
      >
        <rect x="36" y="54" width="14" height="32" rx="4" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.6" />
        <circle cx="43" cy="36" r="24" fill={treeCanopyA} stroke="#4A2E1B" strokeWidth="2.8" />
        <circle cx="28" cy="44" r="14" fill={treeCanopyB} stroke="#4A2E1B" strokeWidth="2.5" />
        <circle cx="58" cy="44" r="13" fill={treeCanopyB} stroke="#4A2E1B" strokeWidth="2.5" />
        <circle cx="36" cy="28" r="3" fill="#E85D4A" />
        <circle cx="51" cy="34" r="3" fill="#FDE047" />
      </svg>

      <svg
        viewBox="0 0 88 80"
        className="absolute right-2 w-[80px] h-[72px]"
        style={{top: `${getNodeY(15) - 24}px`}}
      >
        {/* Cozy Log Stump + Twin Mushrooms */}
        <ellipse cx="44" cy="58" rx="28" ry="8" fill="#D5A876" opacity="0.45" />
        <path d="M24 38 H62 L66 60 Q43 66 20 60 Z" fill="#C98B55" stroke="#4A2E1B" strokeWidth="2.6" strokeLinejoin="round" />
        <ellipse cx="43" cy="38" rx="19" ry="7" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="2.5" />
        <ellipse cx="43" cy="38" rx="10" ry="3.5" fill="none" stroke="#8B532D" strokeWidth="1.8" />
        <rect x="52" y="50" width="7" height="11" rx="2.5" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="2" />
        <path d="M44 52 C44 43 67 43 67 52 Z" fill="#E85D4A" stroke="#4A2E1B" strokeWidth="2.2" />
        <circle cx="52" cy="48" r="1.8" fill="#FFF8E7" />
        <circle cx="60" cy="48" r="1.5" fill="#FFF8E7" />
      </svg>

      <svg
        viewBox="0 0 84 94"
        className="absolute left-2 w-[76px] h-[85px]"
        style={{top: `${getNodeY(18) - 24}px`}}
      >
        <rect x="34" y="52" width="14" height="32" rx="4" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.6" />
        <polygon points="41,10 66,42 16,42" fill={treeCanopyB} stroke="#4A2E1B" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="41,26 70,58 12,58" fill={treeCanopyA} stroke="#4A2E1B" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>

      {/* ZONE 4 & 5 Landmarks: Lantern Hollow & Starlight Ridge Archway */}
      <svg
        viewBox="0 0 74 84"
        className="absolute right-2 w-[68px] h-[76px]"
        style={{top: `${getNodeY(22) - 24}px`}}
      >
        {/* Wooden Lantern Post */}
        <path d="M42 74 V22 Q42 12 30 12 H22" fill="none" stroke="#8B532D" strokeWidth="6" strokeLinecap="round" />
        <path d="M42 74 V22 Q42 12 30 12 H22" fill="none" stroke="#4A2E1B" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="22" y1="12" x2="22" y2="22" stroke="#4A2E1B" strokeWidth="2.4" />
        <rect x="14" y="22" width="16" height="20" rx="5" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" />
        <path d="M22 27 C24.5 30 24.5 34 22 37 C19.5 34 19.5 30 22 27 Z" fill="#E87A3E" />
      </svg>

      <svg
        viewBox="0 0 220 76"
        className="absolute left-1/2 -translate-x-1/2 w-[210px] h-[72px]"
        style={{top: '12px'}}
      >
        {/* Starlight Woodland Archway framing Level 22 */}
        <path
          d="M24 72 V42 C24 14 196 14 196 42 V72"
          fill="none"
          stroke="#8B532D"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M24 72 V42 C24 14 196 14 196 42 V72"
          fill="none"
          stroke="#4A2E1B"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="52" cy="24" r="7" fill={treeCanopyA} stroke="#4A2E1B" strokeWidth="2.2" />
        <circle cx="168" cy="24" r="7" fill={treeCanopyA} stroke="#4A2E1B" strokeWidth="2.2" />
        <polygon points="110,4 113,12 122,12 115,17 118,25 110,20 102,25 105,17 98,12 107,12" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.2" strokeLinejoin="round" />
      </svg>
    </div>
  );
});
Chapter1ScenicBackdrop.displayName = 'Chapter1ScenicBackdrop';

interface ZoneBannerSpec {
  yPx: number;
  labelKey:
    | 'mapZoneSunlitPorch'
    | 'mapZoneMossyBrook'
    | 'mapZoneBerryGlade'
    | 'mapZoneLanternHollow'
    | 'mapZoneStarlightArch';
  badgeBg: string;
}

const CHAPTER1_ZONES: ZoneBannerSpec[] = [
  {yPx: getNodeY(1) + 74, labelKey: 'mapZoneSunlitPorch', badgeBg: '#FFF4CC'},
  {yPx: getNodeY(7) + 58, labelKey: 'mapZoneMossyBrook', badgeBg: '#E1F2FE'},
  {yPx: getNodeY(13) + 58, labelKey: 'mapZoneBerryGlade', badgeBg: '#E4F5E1'},
  {yPx: getNodeY(19) + 58, labelKey: 'mapZoneLanternHollow', badgeBg: '#FDE8E1'},
  {yPx: getNodeY(25) + 58, labelKey: 'mapZoneStarlightArch', badgeBg: '#EDE9FE'},
];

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
    onRegisterBackHandler(() => false);
    return () => onRegisterBackHandler(null);
  }, [onRegisterBackHandler]);

  const handleChestClick = (lvlId: number) => {
    soundEngine.playTap();
    const cleared = Boolean(save.levels[lvlId]?.completed);
    if (cleared && save.chestsReady > 0 && onOpenChest) {
      onOpenChest();
      return;
    }
    setChestToast(
      cleared
        ? `Level ${lvlId} · ${t(lang, 'milestoneChestClearedToast')}`
        : `${t(lang, 'milestoneChestLockedPrefix')} ${lvlId} ${t(lang, 'milestoneChestLockedSuffix')}`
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
                {chapter === 1
                  ? `${highestCleared}/${LEVELS.length} ${t(lang, 'levelsClearedSuffix')}`
                  : t(lang, 'comingSoonBadge')}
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
        <main className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain w-full">
          <div
            className="relative w-full max-w-[390px] mx-auto overflow-hidden"
            style={{height: `${PATH_H}px`}}
          >
            {/* Rich 4-Zone Woodland Scenic Backdrop */}
            <Chapter1ScenicBackdrop isDark={save.theme === 'dark'} />

            {/* Soft Center Dirt Trail + Dashed Zig-Zag SVG Path */}
            <svg
              viewBox={`0 0 ${PATH_W} ${PATH_H}`}
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {/* Outer trail ink outline */}
              <path
                d={MAIN_PATH_D}
                fill="none"
                stroke={save.theme === 'dark' ? 'rgba(20, 14, 10, 0.45)' : 'rgba(74, 46, 27, 0.16)'}
                strokeWidth="48"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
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

            {/* Zone Name Pill Ribbons */}
            {CHAPTER1_ZONES.map((z) => (
              <div
                key={z.labelKey}
                style={{top: `${z.yPx}px`, backgroundColor: save.theme === 'dark' ? '#332B26' : z.badgeBg}}
                className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none rounded-full border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] px-3 py-0.5 text-[10px] font-display font-bold text-[#4A2E1B] whitespace-nowrap"
              >
                {t(lang, z.labelKey)}
              </div>
            ))}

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
                        size={48}
                        interactive={false}
                      />
                    </div>
                  )}

                  <button
                    ref={highlightCurrent ? currentNodeRef : undefined}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playTap();
                      onSelectLevel(lvl.id);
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
              {t(lang, 'chapter2PreviewDesc')}
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setChapter(1);
              }}
              className="cozy-btn w-full min-h-[46px] bg-[#E87A3E] hover:bg-[#D6692F] text-[#FFFDF5] font-bold text-sm cursor-pointer"
            >
              {t(lang, 'backToChapter1Btn')}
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

    </div>
  );
};
