import React, {useSyncExternalStore} from 'react';
import {motion} from 'motion/react';
import foxCuriousSvg from '../assets/fox-states/fox_curious.svg';
import foxFocusedSvg from '../assets/fox-states/fox_focused.svg';
import foxHappySvg from '../assets/fox-states/fox_happy.svg';
import foxIdleSvg from '../assets/fox-states/fox_idle.svg';
import foxShockedSvg from '../assets/fox-states/fox_shocked.svg';
import foxSmugSvg from '../assets/fox-states/fox_smug.svg';
import {AccessoryId, CritterId, ReactionType} from '../types/game';
import {
  getEquippedOutfitsSnapshot,
  getOutfitById,
  OutfitVisualStyle,
  subscribeEquippedOutfits,
} from '../utils/storage';

interface CritterPuppetProps {
  id: CritterId;
  reaction?: ReactionType;
  accessoryId?: AccessoryId;
  outfitId?: string;
  size?: number;
  locked?: boolean;
  onTap?: () => void;
  className?: string;
  /**
   * When `false`, renders a non-interactive `<div>` instead of a `<button>`.
   * Use this when the mascot lives inside another clickable element
   * (e.g. the companion skill button) to avoid invalid nested `<button>`
   * markup. Defaults to `true` for backward compatibility.
   */
  interactive?: boolean;
}

interface CritterOutfitAnchor {
  headX: number;
  headY: number;
  headScale: number;
  neckX: number;
  neckY: number;
  neckScale: number;
  bodyY: number;
  bodyScale: number;
}

const CRITTER_OUTFIT_ANCHORS: Record<CritterId, CritterOutfitAnchor> = {
  momo: {headX: 80, headY: 30, headScale: 1, neckX: 80, neckY: 103, neckScale: 1, bodyY: 112, bodyScale: 1},
  pip: {headX: 80, headY: 42, headScale: 0.92, neckX: 80, neckY: 112, neckScale: 1.04, bodyY: 118, bodyScale: 1.02},
  bubu: {headX: 80, headY: 40, headScale: 0.95, neckX: 80, neckY: 98, neckScale: 1.02, bodyY: 110, bodyScale: 1.05},
  kiko: {headX: 80, headY: 50, headScale: 0.9, neckX: 80, neckY: 102, neckScale: 1.02, bodyY: 112, bodyScale: 1.02},
  lumi: {headX: 80, headY: 46, headScale: 0.92, neckX: 80, neckY: 112, neckScale: 0.98, bodyY: 118, bodyScale: 0.98},
  sora: {headX: 80, headY: 46, headScale: 0.9, neckX: 80, neckY: 100, neckScale: 0.94, bodyY: 112, bodyScale: 0.94},
  puff: {headX: 80, headY: 46, headScale: 0.92, neckX: 80, neckY: 103, neckScale: 0.96, bodyY: 114, bodyScale: 0.96},
  toto: {headX: 80, headY: 38, headScale: 0.94, neckX: 80, neckY: 116, neckScale: 0.98, bodyY: 122, bodyScale: 0.96},
};

function renderOutfitVector(style: OutfitVisualStyle, a: CritterOutfitAnchor): React.ReactNode {
  if (style === 'default') return null;

  switch (style) {
    case 'sprout_crown':
      return (
        <g transform={`translate(${a.headX}, ${a.headY}) scale(${a.headScale})`}>
          <path
            d="M-24 6 L-18 -14 L-6 -2 L0 -18 L6 -2 L18 -14 L24 6 Z"
            fill="#FDE047"
            stroke="#4A2E1B"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-2" r="4.2" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="2.2" />
          <path
            d="M0 -18 Q7 -28 15 -23 Q9 -14 0 -18 Z"
            fill="#86EFAC"
            stroke="#4A2E1B"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </g>
      );
    case 'flower_halo':
      return (
        <g transform={`translate(${a.headX}, ${a.headY + 2}) scale(${a.headScale})`}>
          <path
            d="M-26 4 Q0 -8 26 4"
            fill="none"
            stroke="#4CAF50"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {[
            {x: -18, y: 0, petal: '#F9A8D4'},
            {x: 0, y: -4, petal: '#FDE047'},
            {x: 18, y: 0, petal: '#F472B6'},
          ].map((fl, i) => (
            <g key={i} transform={`translate(${fl.x}, ${fl.y})`}>
              <circle cx="0" cy="-4.5" r="4.2" fill={fl.petal} stroke="#4A2E1B" strokeWidth="2" />
              <circle cx="-4.2" cy="1" r="4.2" fill={fl.petal} stroke="#4A2E1B" strokeWidth="2" />
              <circle cx="4.2" cy="1" r="4.2" fill={fl.petal} stroke="#4A2E1B" strokeWidth="2" />
              <circle cx="0" cy="-1" r="2.6" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="1.6" />
            </g>
          ))}
        </g>
      );
    case 'starry_nightcap':
      return (
        <g transform={`translate(${a.headX}, ${a.headY + 2}) scale(${a.headScale})`}>
          <path
            d="M-24 6 C-20 -16 2 -26 24 -12 C18 -4 26 6 32 10 L24 12 C12 2 -12 4 -24 6 Z"
            fill="#7C3AED"
            stroke="#4A2E1B"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <rect
            x="-26"
            y="2"
            width="52"
            height="9"
            rx="4.5"
            fill="#FFFDF5"
            stroke="#4A2E1B"
            strokeWidth="3"
          />
          <circle cx="32" cy="10" r="6" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.6" />
          <polygon
            points="-4,-14 -2,-9 3,-9 -1,-6 0,-1 -4,-4 -8,-1 -7,-6 -11,-9 -6,-9"
            fill="#FDE047"
          />
        </g>
      );
    case 'cozy_scarf':
      return (
        <g transform={`translate(${a.neckX}, ${a.neckY}) scale(${a.neckScale})`}>
          <path
            d="M-30 -4 Q0 8 30 -4 Q32 10 0 14 Q-32 10 -30 -4 Z"
            fill="#E87A3E"
            stroke="#4A2E1B"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <rect
            x="6"
            y="2"
            width="13"
            height="22"
            rx="5"
            fill="#FDE8E1"
            stroke="#4A2E1B"
            strokeWidth="3.2"
          />
          <line x1="9" y1="9" x2="16" y2="9" stroke="#E87A3E" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="9" y1="15" x2="16" y2="15" stroke="#E87A3E" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'leaf_cape':
      return (
        <g transform={`translate(${a.neckX}, ${a.neckY}) scale(${a.neckScale})`}>
          <path
            d="M-34 0 Q-42 22 -24 32 Q0 24 24 32 Q42 22 34 0 Q0 10 -34 0 Z"
            fill="#4CAF50"
            stroke="#4A2E1B"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <path
            d="M-24 2 Q0 11 24 2"
            fill="none"
            stroke="#86EFAC"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="0" cy="7" r="5" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.4" />
        </g>
      );
    case 'honey_apron':
      return (
        <g transform={`translate(80, ${a.bodyY}) scale(${a.bodyScale})`}>
          <path
            d="M-26 -8 L26 -8 L30 22 Q0 29 -30 22 Z"
            fill="#FFFDF5"
            stroke="#4A2E1B"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <path
            d="M-26 -8 Q0 -2 26 -8"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M-11 4 L11 4 L10 15 Q0 20 -10 15 Z"
            fill="#FDE047"
            stroke="#4A2E1B"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="11" r="2.6" fill="#E87A3E" />
        </g>
      );
    default:
      return null;
  }
}

function resolveSproutSvg(reaction: ReactionType): string {
  switch (reaction) {
    case 'happy':
    case 'cheer':
    case 'superDance':
    case 'bounce':
    case 'giggle':
    case 'eat':
      return foxHappySvg;
    case 'shocked':
    case 'sneeze':
    case 'spin':
      return foxShockedSvg;
    case 'smug':
      return foxSmugSvg;
    case 'curious':
    case 'blush':
      return foxCuriousSvg;
    case 'focused':
      return foxFocusedSvg;
    case 'idle':
    default:
      return foxIdleSvg;
  }
}

export const CritterPuppet: React.FC<CritterPuppetProps> = React.memo(({
  id,
  reaction = 'idle',
  accessoryId = 'none',
  outfitId,
  size = 180,
  locked = false,
  onTap,
  className = '',
  interactive = true,
}) => {
  const equippedOutfitsMap = useSyncExternalStore(
    subscribeEquippedOutfits,
    getEquippedOutfitsSnapshot,
    getEquippedOutfitsSnapshot
  );
  const resolvedOutfitId = outfitId ?? equippedOutfitsMap[id] ?? 'default';
  const outfitStyle: OutfitVisualStyle =
    getOutfitById(resolvedOutfitId)?.style ?? 'default';
  const outfitAnchor = CRITTER_OUTFIT_ANCHORS[id];
  const getBodyAnimate = () => {
    if (locked) return {scale: 1, y: 0, rotate: 0};
    switch (reaction) {
      case 'bounce':
      case 'happy':
        return {
          y: [0, -18, 3, -10, 0],
          scaleX: [1, 0.92, 1.12, 0.97, 1],
          scaleY: [1, 1.12, 0.88, 1.05, 1],
          transition: {duration: 0.58, ease: 'easeOut' as const},
        };
      case 'giggle':
      case 'curious':
        return {
          rotate: [0, -7, 7, -5, 5, 0],
          scaleX: [1, 1.06, 0.96, 1.04, 1],
          scaleY: [1, 0.94, 1.04, 0.96, 1],
          y: [0, -4, 0, -4, 0],
          transition: {duration: 0.6},
        };
      case 'spin':
        return {
          rotate: [0, 360],
          y: [0, -14, 0],
          scale: [1, 1.06, 0.97, 1],
          transition: {duration: 0.64, ease: 'easeInOut' as const},
        };
      case 'blush':
      case 'smug':
        return {
          scaleX: [1, 1.06, 1.02, 1],
          scaleY: [1, 0.95, 0.99, 1],
          rotate: [0, -3, 3, 0],
          transition: {duration: 0.6},
        };
      case 'shocked':
      case 'sneeze':
        return {
          scaleX: [1, 0.9, 1.14, 0.96, 1],
          scaleY: [1, 1.12, 0.86, 1.04, 1],
          y: [0, -8, 4, 0],
          rotate: [0, -6, 6, 0],
          transition: {duration: 0.52},
        };
      case 'eat':
        return {
          scaleY: [1, 0.93, 1.05, 0.93, 1.05, 1],
          scaleX: [1, 1.07, 0.96, 1.07, 0.96, 1],
          y: [0, 2, -5, 2, -5, 0],
          transition: {duration: 0.68},
        };
      case 'focused':
        return {
          y: [0, -2, 0],
          scale: [1, 1.02, 1],
          transition: {duration: 1.4, repeat: Infinity, ease: 'easeInOut' as const},
        };
      case 'superDance':
      case 'cheer':
        return {
          y: [0, -18, 0, -14, 0],
          rotate: [0, -10, 10, -8, 8, 0],
          scale: [1, 1.1, 0.96, 1.08, 1],
          transition: {duration: 0.78},
        };
      default:
        return {
          y: [0, -4, 0],
          scaleY: [1, 1.02, 1],
          scaleX: [1, 0.985, 1],
          transition: {duration: 2.8, repeat: Infinity, ease: 'easeInOut' as const},
        };
    }
  };

  const renderEyes = (lx: number, rx: number, y: number) => {
    if (reaction === 'giggle' || reaction === 'eat' || reaction === 'superDance' || reaction === 'cheer' || reaction === 'happy') {
      return (
        <g stroke="#4A2E1B" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d={`M${lx - 6} ${y + 1} Q${lx} ${y - 6} ${lx + 6} ${y + 1}`} />
          <path d={`M${rx - 6} ${y + 1} Q${rx} ${y - 6} ${rx + 6} ${y + 1}`} />
        </g>
      );
    }
    if (reaction === 'blush') {
      return (
        <g fill="#E85D4A">
          <path d={`M${lx} ${y + 5} C${lx - 8} ${y - 1} ${lx - 5} ${y - 7} ${lx} ${y - 2} C${lx + 5} ${y - 7} ${lx + 8} ${y - 1} ${lx} ${y + 5} Z`} />
          <path d={`M${rx} ${y + 5} C${rx - 8} ${y - 1} ${rx - 5} ${y - 7} ${rx} ${y - 2} C${rx + 5} ${y - 7} ${rx + 8} ${y - 1} ${rx} ${y + 5} Z`} />
        </g>
      );
    }
    if (reaction === 'shocked' || reaction === 'sneeze') {
      return (
        <g>
          <circle cx={lx} cy={y} r="7" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="2.8" />
          <circle cx={rx} cy={y} r="7" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="2.8" />
          <circle cx={lx} cy={y} r="2.4" fill="#4A2E1B" />
          <circle cx={rx} cy={y} r="2.4" fill="#4A2E1B" />
        </g>
      );
    }
    if (reaction === 'spin') {
      return (
        <g stroke="#4A2E1B" strokeWidth="2.6" fill="none" strokeLinecap="round">
          <circle cx={lx} cy={y} r="5.5" />
          <circle cx={lx} cy={y} r="2" />
          <circle cx={rx} cy={y} r="5.5" />
          <circle cx={rx} cy={y} r="2" />
        </g>
      );
    }
    return (
      <g>
        <circle cx={lx} cy={y} r="5.4" fill="#4A2E1B" />
        <circle cx={rx} cy={y} r="5.4" fill="#4A2E1B" />
        <circle cx={lx - 1.8} cy={y - 1.8} r="2" fill="#FFF8E7" />
        <circle cx={rx - 1.8} cy={y - 1.8} r="2" fill="#FFF8E7" />
      </g>
    );
  };

  const renderMouth = (cx: number, y: number) => {
    if (reaction === 'giggle' || reaction === 'cheer' || reaction === 'superDance' || reaction === 'happy') {
      return (
        <path
          d={`M${cx - 8} ${y} Q${cx} ${y + 11} ${cx + 8} ${y} Z`}
          fill="#F06449"
          stroke="#4A2E1B"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      );
    }
    if (reaction === 'eat' || reaction === 'sneeze' || reaction === 'spin' || reaction === 'shocked') {
      return <ellipse cx={cx} cy={y + 3} rx="5" ry="4.5" fill="#F06449" stroke="#4A2E1B" strokeWidth="2.5" />;
    }
    return (
      <path
        d={`M${cx - 7} ${y} Q${cx - 3.5} ${y + 5} ${cx} ${y + 1} Q${cx + 3.5} ${y + 5} ${cx + 7} ${y}`}
        fill="none"
        stroke="#4A2E1B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    );
  };

  const renderOtherCritterSvg = () => {
    switch (id) {
      case 'pip':
        return (
          <g>
            <path
              d="M36 98 C34 62 52 44 80 44 C108 44 126 62 124 98 C122 128 104 140 80 140 C56 140 38 128 36 98 Z"
              fill="#4CAF50"
              stroke="#4A2E1B"
              strokeWidth="4"
            />
            <ellipse cx="80" cy="112" rx="28" ry="20" fill="#BCEAD5" />
            <ellipse cx="62" cy="138" rx="10" ry="6" fill="#3B8E52" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="98" cy="138" rx="10" ry="6" fill="#3B8E52" stroke="#4A2E1B" strokeWidth="3" />
            <path d="M80 45 L80 24" stroke="#4A2E1B" strokeWidth="4" strokeLinecap="round" />
            <path d="M80 30 C94 10 116 14 114 30 C112 42 92 40 80 30 Z" fill="#86EFAC" stroke="#4A2E1B" strokeWidth="3.5" />
            <path d="M80 31 C66 12 44 16 46 31 C48 42 68 41 80 31 Z" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="3.5" />
            <circle cx="96" cy="52" r="7" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" />
            <circle cx="96" cy="52" r="2.5" fill="#E87A3E" />
            <ellipse cx="52" cy="96" rx="7" ry="4" fill="#F48B82" opacity="0.72" />
            <ellipse cx="108" cy="96" rx="7" ry="4" fill="#F48B82" opacity="0.72" />
            {renderEyes(64, 96, 86)}
            {renderMouth(80, 96)}
          </g>
        );
      case 'bubu':
        return (
          <g>
            <circle cx="48" cy="48" r="14" fill="#C98B55" stroke="#4A2E1B" strokeWidth="4" />
            <circle cx="48" cy="48" r="7" fill="#FCECD4" />
            <circle cx="112" cy="48" r="14" fill="#C98B55" stroke="#4A2E1B" strokeWidth="4" />
            <circle cx="112" cy="48" r="7" fill="#FCECD4" />
            <ellipse cx="80" cy="112" rx="40" ry="30" fill="#C98B55" stroke="#4A2E1B" strokeWidth="4" />
            <ellipse cx="80" cy="116" rx="24" ry="19" fill="#FCECD4" />
            <path
              d="M52 96 Q80 108 108 96 Q102 114 92 106 Q80 118 68 106 Q58 114 52 96 Z"
              fill="#FDE047"
              stroke="#4A2E1B"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <ellipse cx="80" cy="72" rx="38" ry="32" fill="#C98B55" stroke="#4A2E1B" strokeWidth="4" />
            <ellipse cx="80" cy="83" rx="16" ry="12" fill="#FFF8E7" />
            <ellipse cx="80" cy="78" rx="5.5" ry="3.8" fill="#4A2E1B" />
            <ellipse cx="56" cy="136" rx="11" ry="7" fill="#8B532D" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="104" cy="136" rx="11" ry="7" fill="#8B532D" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="53" cy="80" rx="6.5" ry="3.8" fill="#F48B82" opacity="0.72" />
            <ellipse cx="107" cy="80" rx="6.5" ry="3.8" fill="#F48B82" opacity="0.72" />
            {renderEyes(63, 97, 70)}
            {renderMouth(80, 84)}
          </g>
        );
      case 'kiko':
        return (
          <g>
            <ellipse cx="80" cy="108" rx="40" ry="30" fill="#4FD1C5" stroke="#4A2E1B" strokeWidth="4" />
            <ellipse cx="80" cy="116" rx="28" ry="18" fill="#E6FFFA" />
            <circle cx="56" cy="64" r="15" fill="#4FD1C5" stroke="#4A2E1B" strokeWidth="4" />
            <circle cx="104" cy="64" r="15" fill="#4FD1C5" stroke="#4A2E1B" strokeWidth="4" />
            <ellipse cx="80" cy="82" rx="38" ry="26" fill="#4FD1C5" stroke="#4A2E1B" strokeWidth="4" />
            <path d="M64 56 C64 38 96 38 96 56 Z" fill="#F06449" stroke="#4A2E1B" strokeWidth="3.2" strokeLinejoin="round" />
            <circle cx="74" cy="48" r="3" fill="#FFF8E7" />
            <circle cx="86" cy="47" r="2.6" fill="#FFF8E7" />
            <ellipse cx="54" cy="136" rx="13" ry="6" fill="#319795" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="106" cy="136" rx="13" ry="6" fill="#319795" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="48" cy="87" rx="7.5" ry="4.5" fill="#F48B82" opacity="0.75" />
            <ellipse cx="112" cy="87" rx="7.5" ry="4.5" fill="#F48B82" opacity="0.75" />
            {renderEyes(56, 104, 65)}
            {renderMouth(80, 84)}
          </g>
        );
      case 'lumi':
        return (
          <g>
            <ellipse cx="40" cy="100" rx="15" ry="24" fill="#8B5CF6" stroke="#4A2E1B" strokeWidth="4" transform="rotate(14 40 100)" />
            <ellipse cx="120" cy="100" rx="15" ry="24" fill="#8B5CF6" stroke="#4A2E1B" strokeWidth="4" transform="rotate(-14 120 100)" />
            <ellipse cx="80" cy="92" rx="38" ry="44" fill="#A78BFA" stroke="#4A2E1B" strokeWidth="4" />
            <path d="M48 56 L42 32 L66 48 Z" fill="#A78BFA" stroke="#4A2E1B" strokeWidth="4" strokeLinejoin="round" />
            <path d="M112 56 L118 32 L94 48 Z" fill="#A78BFA" stroke="#4A2E1B" strokeWidth="4" strokeLinejoin="round" />
            <ellipse cx="80" cy="109" rx="25" ry="24" fill="#FFF8E7" />
            <circle cx="64" cy="76" r="15" fill="#F5F3FF" stroke="#4A2E1B" strokeWidth="2.5" />
            <circle cx="96" cy="76" r="15" fill="#F5F3FF" stroke="#4A2E1B" strokeWidth="2.5" />
            <polygon points="80,46 83,53 90,54 85,59 86,66 80,62 74,66 75,59 70,54 77,53" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2" />
            <polygon points="75,82 85,82 80,91" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M64 134 L60 142 M68 134 L68 142 M92 134 L92 142 M96 134 L100 142" stroke="#4A2E1B" strokeWidth="4" strokeLinecap="round" />
            {renderEyes(64, 96, 76)}
          </g>
        );
      case 'sora':
        return (
          <g>
            <path d="M60 50 L48 22 M54 36 L40 32" stroke="#4A2E1B" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M100 50 L112 22 M106 36 L120 32" stroke="#4A2E1B" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="48" cy="20" r="6" fill="#7DD3FC" stroke="#4A2E1B" strokeWidth="2.5" />
            <circle cx="112" cy="20" r="6" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" />
            <ellipse cx="80" cy="116" rx="33" ry="24" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="4" />
            <ellipse cx="80" cy="120" rx="19" ry="15" fill="#FFF8E7" />
            <circle cx="58" cy="108" r="3.5" fill="#FFF8E7" />
            <circle cx="102" cy="108" r="3.5" fill="#FFF8E7" />
            <ellipse cx="44" cy="66" rx="14" ry="7" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="3.2" transform="rotate(-24 44 66)" />
            <ellipse cx="116" cy="66" rx="14" ry="7" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="3.2" transform="rotate(24 116 66)" />
            <ellipse cx="80" cy="76" rx="35" ry="29" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="4" />
            <ellipse cx="80" cy="88" rx="18" ry="13" fill="#FFF8E7" />
            <ellipse cx="80" cy="83" rx="4.5" ry="3" fill="#4A2E1B" />
            <ellipse cx="64" cy="138" rx="8" ry="5" fill="#4A2E1B" />
            <ellipse cx="96" cy="138" rx="8" ry="5" fill="#4A2E1B" />
            <ellipse cx="55" cy="84" rx="6.5" ry="3.8" fill="#F48B82" opacity="0.7" />
            <ellipse cx="105" cy="84" rx="6.5" ry="3.8" fill="#F48B82" opacity="0.7" />
            {renderEyes(64, 96, 75)}
            {renderMouth(80, 88)}
          </g>
        );
      case 'puff':
        return (
          <g>
            <ellipse cx="56" cy="36" rx="11" ry="26" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="3.8" transform="rotate(-12 56 36)" />
            <ellipse cx="56" cy="38" rx="5.5" ry="16" fill="#F9A8D4" transform="rotate(-12 56 38)" />
            <ellipse cx="104" cy="36" rx="11" ry="26" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="3.8" transform="rotate(12 104 36)" />
            <ellipse cx="104" cy="38" rx="5.5" ry="16" fill="#F9A8D4" transform="rotate(12 104 38)" />
            <circle cx="118" cy="122" r="12" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="3.5" />
            <ellipse cx="80" cy="115" rx="34" ry="25" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="4" />
            <ellipse cx="80" cy="120" rx="20" ry="15" fill="#FCE7F3" />
            <ellipse cx="80" cy="78" rx="38" ry="30" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="4" />
            <polygon points="96,52 99,58 106,59 101,63 102,70 96,66 90,70 91,63 86,59 93,58" fill="#7DD3FC" stroke="#4A2E1B" strokeWidth="2.2" />
            <ellipse cx="62" cy="136" rx="9" ry="5.5" fill="#F9A8D4" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="98" cy="136" rx="9" ry="5.5" fill="#F9A8D4" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="52" cy="86" rx="7.5" ry="4.2" fill="#F472B6" opacity="0.65" />
            <ellipse cx="108" cy="86" rx="7.5" ry="4.2" fill="#F472B6" opacity="0.65" />
            <ellipse cx="80" cy="82" rx="4" ry="2.8" fill="#EC4899" />
            {renderEyes(63, 97, 76)}
            {renderMouth(80, 88)}
          </g>
        );
      case 'toto':
      default:
        return (
          <g>
            <path
              d="M32 92 L24 72 L42 64 L40 44 L60 46 L72 28 L88 42 L106 34 L112 54 L132 58 L126 78 L136 96 C128 122 108 138 80 138 C52 138 36 122 32 92 Z"
              fill="#B9733C"
              stroke="#4A2E1B"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <ellipse cx="80" cy="100" rx="37" ry="34" fill="#FCECD4" stroke="#4A2E1B" strokeWidth="3.8" />
            <circle cx="48" cy="70" r="8" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="3" />
            <circle cx="112" cy="70" r="8" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="3" />
            <path
              d="M80 44 L86 55 L96 52 L90 62 L80 66 L70 62 L64 52 L74 55 Z"
              fill="#E87A3E"
              stroke="#4A2E1B"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <ellipse cx="62" cy="134" rx="9" ry="5.5" fill="#8B532D" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="98" cy="134" rx="9" ry="5.5" fill="#8B532D" stroke="#4A2E1B" strokeWidth="3" />
            <ellipse cx="53" cy="96" rx="7" ry="4" fill="#F48B82" opacity="0.72" />
            <ellipse cx="107" cy="96" rx="7" ry="4" fill="#F48B82" opacity="0.72" />
            <ellipse cx="80" cy="94" rx="5" ry="3.5" fill="#4A2E1B" />
            {renderEyes(63, 97, 86)}
            {renderMouth(80, 100)}
          </g>
        );
    }
  };

  const renderReactionParticles = () => {
    if (locked || reaction === 'idle') return null;
    if (reaction === 'blush' || reaction === 'eat') {
      return (
        <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
          <motion.path
            d="M32 42 C24 35 28 27 32 33 C36 27 40 35 32 42 Z"
            fill="#F06449"
            stroke="#4A2E1B"
            strokeWidth="2"
            initial={{opacity: 0, y: 12, scale: 0.5}}
            animate={{opacity: [0, 1, 0], y: -22, scale: 1.2}}
            transition={{duration: 0.85}}
          />
          <motion.path
            d="M128 36 C120 29 124 21 128 27 C132 21 136 29 128 36 Z"
            fill="#F06449"
            stroke="#4A2E1B"
            strokeWidth="2"
            initial={{opacity: 0, y: 14, scale: 0.5}}
            animate={{opacity: [0, 1, 0], y: -26, scale: 1.1}}
            transition={{duration: 0.95, delay: 0.1}}
          />
        </svg>
      );
    }
    if (reaction === 'sneeze' || reaction === 'superDance' || reaction === 'cheer' || reaction === 'happy') {
      return (
        <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
          {[
            {cx: 24, cy: 48, color: '#FDE047'},
            {cx: 136, cy: 42, color: '#4CAF50'},
            {cx: 80, cy: 12, color: '#F472B6'},
            {cx: 138, cy: 96, color: '#E87A3E'},
          ].map((p, idx) => (
            <motion.circle
              key={idx}
              cx={p.cx}
              cy={p.cy}
              r="5.5"
              fill={p.color}
              stroke="#4A2E1B"
              strokeWidth="2"
              initial={{opacity: 0, scale: 0.3}}
              animate={{opacity: [0, 1, 0], scale: [0.4, 1.3, 0.2], y: -16}}
              transition={{duration: 0.72, delay: idx * 0.06}}
            />
          ))}
        </svg>
      );
    }
    return null;
  };

  const sproutSrc = id === 'momo' ? resolveSproutSvg(reaction) : null;

  const renderAccessoryOverlay = () => {
    if (locked || id !== 'momo' || !accessoryId || accessoryId === 'none') return null;

    // Slot-aware visual priority: Sanctuary Outfits take visual precedence over
    // Shop Buff Gear on the same visual slot (head or neck), while passive buffs stay active.
    const outfitOccupiesHead =
      outfitStyle === 'sprout_crown' ||
      outfitStyle === 'flower_halo' ||
      outfitStyle === 'starry_nightcap';
    const outfitOccupiesNeck =
      outfitStyle === 'cozy_scarf' || outfitStyle === 'leaf_cape';

    if (outfitOccupiesHead && (accessoryId === 'leaf_beret' || accessoryId === 'acorn_crown')) {
      return null;
    }
    if (outfitOccupiesNeck && accessoryId === 'cozy_scarf') {
      return null;
    }

    if (accessoryId === 'leaf_beret') {
      return (
        <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full pointer-events-none">
          <ellipse cx="80" cy="30" rx="28" ry="12" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="4" />
          <path d="M80 18 Q86 6 95 10 Q89 20 80 18 Z" fill="#86EFAC" stroke="#4A2E1B" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      );
    }
    if (accessoryId === 'acorn_crown') {
      return (
        <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full pointer-events-none">
          <path
            d="M56 32 L62 12 L74 24 L80 8 L86 24 L98 12 L104 32 Z"
            fill="#FDE047"
            stroke="#4A2E1B"
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <circle cx="80" cy="24" r="4" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.2" />
        </svg>
      );
    }
    if (accessoryId === 'cozy_scarf') {
      return (
        <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full pointer-events-none">
          <path
            d="M50 100 Q80 112 110 100 Q112 114 80 118 Q48 114 50 100 Z"
            fill="#E87A3E"
            stroke="#4A2E1B"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <rect x="86" y="106" width="14" height="24" rx="5" fill="#FDE8E1" stroke="#4A2E1B" strokeWidth="3.4" />
        </svg>
      );
    }
    if (accessoryId === 'star_glasses') {
      return (
        <svg viewBox="0 0 160 160" className="absolute inset-0 w-full h-full pointer-events-none">
          <circle cx="64" cy="64" r="12" fill="#38BDF8" fillOpacity="0.45" stroke="#4A2E1B" strokeWidth="3.5" />
          <circle cx="96" cy="64" r="12" fill="#38BDF8" fillOpacity="0.45" stroke="#4A2E1B" strokeWidth="3.5" />
          <line x1="76" y1="64" x2="84" y2="64" stroke="#4A2E1B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M58 58 L61 61" stroke="#FFFDF5" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M90 58 L93 61" stroke="#FFFDF5" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    }
    return null;
  };

  const renderOutfitOverlay = () => {
    if (locked || outfitStyle === 'default') return null;
    return (
      <svg
        viewBox="0 0 160 160"
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      >
        {renderOutfitVector(outfitStyle, outfitAnchor)}
      </svg>
    );
  };

  const content = (
    <>
      {/* Flat 2D ground shadow (no blur) */}
      <div
        className="absolute bottom-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[#4A2E1B]/20 pointer-events-none"
        style={{width: size * 0.56, height: size * 0.1}}
      />

      {sproutSrc ? (
        <motion.div
          className="relative w-full h-full gpu-layer"
          animate={getBodyAnimate()}
        >
          <img
            src={sproutSrc}
            alt="Sprout"
            draggable={false}
            className={`w-full h-full object-contain pointer-events-none ${
              locked ? 'critter-locked-silhouette' : ''
            }`}
          />
          {renderAccessoryOverlay()}
          {renderOutfitOverlay()}
          {renderReactionParticles()}
        </motion.div>
      ) : (
        <motion.svg
          viewBox="0 0 160 160"
          className={`w-full h-full overflow-visible gpu-layer ${
            locked ? 'critter-locked-silhouette' : ''
          }`}
          animate={getBodyAnimate()}
        >
          {renderOtherCritterSvg()}
          {!locked && outfitStyle !== 'default' && renderOutfitVector(outfitStyle, outfitAnchor)}
          {renderReactionParticles()}
        </motion.svg>
      )}
    </>
  );

  const shellClassName = `relative inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#E87A3E] rounded-full select-none ${
    onTap ? 'cursor-pointer' : 'cursor-default'
  } ${className}`;

  // Non-interactive mode: plain <div> shell so the mascot can be safely
  // nested inside another <button> (e.g. the companion skill avatar)
  // without producing invalid nested-button markup.
  if (!interactive) {
    return (
      <motion.div
        className={shellClassName}
        style={{width: size, height: size}}
        data-critter-id={id}
        data-outfit-id={resolvedOutfitId}
        aria-hidden="true"
      >
        {content}
      </motion.div>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={onTap}
      disabled={!onTap}
      whileTap={onTap && !locked ? {scale: 0.93} : undefined}
      className={shellClassName}
      style={{width: size, height: size}}
      data-critter-id={id}
      data-outfit-id={resolvedOutfitId}
    >
      {content}
    </motion.button>
  );
});

CritterPuppet.displayName = 'CritterPuppet';
