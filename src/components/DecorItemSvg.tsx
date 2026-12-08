import React from 'react';
import {DecorItemId} from '../types/game';

interface DecorItemSvgProps {
  id: DecorItemId;
  className?: string;
}

export const DecorItemSvg: React.FC<DecorItemSvgProps> = React.memo(({id, className = 'w-full h-full'}) => {
  switch (id) {
    case 'fox_portrait':
      return (
        <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
          {/* Hanging cord & nail */}
          <path d="M26 16 L40 5 L54 16" stroke="#4A2E1B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="40" cy="5" r="2.5" fill="#4A2E1B" />
          {/* Wooden Frame */}
          <rect x="12" y="15" width="56" height="54" rx="8" fill="#D5A876" stroke="#4A2E1B" strokeWidth="3.2" />
          <rect x="19" y="22" width="42" height="40" rx="4" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="2.4" />
          {/* Cute Sprout Fox Portrait */}
          <path d="M29 38 L26 27 L35 33 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M51 38 L54 27 L45 33 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="40" cy="43" rx="12" ry="10" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.2" />
          <path d="M29 44 Q40 53 51 44 Q48 52 40 53 Q32 52 29 44 Z" fill="#FCECD4" />
          <path d="M40 33 Q42 27 45 26" stroke="#4A2E1B" strokeWidth="2" strokeLinecap="round" />
          <path d="M40 29 Q46 24 49 28 Q45 32 40 29 Z" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="1.8" />
          <circle cx="35.5" cy="42" r="1.5" fill="#4A2E1B" />
          <circle cx="44.5" cy="42" r="1.5" fill="#4A2E1B" />
          <ellipse cx="40" cy="45" rx="1.8" ry="1.2" fill="#4A2E1B" />
        </svg>
      );

    case 'wood_clock':
      return (
        <svg viewBox="0 0 72 88" className={className} fill="none" aria-hidden="true">
          {/* Pendulum */}
          <line x1="36" y1="54" x2="36" y2="74" stroke="#4A2E1B" strokeWidth="3" />
          <circle cx="36" cy="76" r="6" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.6" />
          {/* Wood Clock Body */}
          <circle cx="36" cy="34" r="26" fill="#D5A876" stroke="#4A2E1B" strokeWidth="3.2" />
          <circle cx="36" cy="34" r="20" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="2.4" />
          {/* Clock Ticks */}
          <circle cx="36" cy="18" r="1.8" fill="#E87A3E" />
          <circle cx="52" cy="34" r="1.8" fill="#4A2E1B" />
          <circle cx="36" cy="50" r="1.8" fill="#4A2E1B" />
          <circle cx="20" cy="34" r="1.8" fill="#4A2E1B" />
          {/* Hands */}
          <path d="M36 22 L36 34 L45 38" stroke="#4A2E1B" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="36" cy="34" r="2.8" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="1.8" />
        </svg>
      );

    case 'bunting_flags':
      return (
        <svg viewBox="0 0 140 52" className={className} fill="none" aria-hidden="true">
          <path d="M6 10 Q70 28 134 10" stroke="#4A2E1B" strokeWidth="3" strokeLinecap="round" />
          <polygon points="16,13 36,17 22,36" fill="#F48B82" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="41,18 61,20 49,40" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="66,20 86,19 76,40" fill="#63C76A" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="91,18 111,15 103,37" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="114,15 130,11 124,31" fill="#93C5FD" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );

    case 'wall_shelf':
      return (
        <svg viewBox="0 0 112 66" className={className} fill="none" aria-hidden="true">
          {/* Brackets */}
          <path d="M22 42 L22 56 L32 42 Z" fill="#A67244" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M90 42 L90 56 L80 42 Z" fill="#A67244" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Books on left */}
          <rect x="18" y="14" width="10" height="22" rx="2" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.3" />
          <rect x="29" y="18" width="9" height="18" rx="2" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="2.3" />
          {/* Little Vase + Sprout on right */}
          <path d="M72 36 L75 23 L85 23 L88 36 Z" fill="#E1F2FE" stroke="#4A2E1B" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M80 23 Q80 14 84 11" stroke="#4A2E1B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M80 17 Q88 11 92 16 Q87 21 80 17 Z" fill="#63C76A" stroke="#4A2E1B" strokeWidth="2" />
          <path d="M79 18 Q72 13 69 17 Q74 22 79 18 Z" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="2" />
          {/* Shelf Plank */}
          <rect x="8" y="35" width="96" height="9" rx="4" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.8" />
        </svg>
      );

    case 'fairy_lights':
      return (
        <svg viewBox="0 0 148 54" className={className} fill="none" aria-hidden="true">
          <path d="M6 12 Q42 30 74 16 Q106 30 142 12" stroke="#4A2E1B" strokeWidth="2.8" strokeLinecap="round" />
          {[
            {x: 20, y: 20, fill: '#FDE047'},
            {x: 46, y: 24, fill: '#FFF4CC'},
            {x: 74, y: 18, fill: '#FDE047'},
            {x: 102, y: 24, fill: '#FDBA74'},
            {x: 128, y: 20, fill: '#FDE047'},
          ].map((b, i) => (
            <g key={i}>
              <circle cx={b.x} cy={b.y + 8} r="10" fill="#FDE047" opacity="0.28" />
              <rect x={b.x - 3} y={b.y} width="6" height="4" rx="1" fill="#4A2E1B" />
              <circle cx={b.x} cy={b.y + 8} r="6.2" fill={b.fill} stroke="#4A2E1B" strokeWidth="2.2" />
            </g>
          ))}
        </svg>
      );

    case 'round_rug':
      return (
        <svg viewBox="0 0 160 76" className={className} fill="none" aria-hidden="true">
          <ellipse cx="80" cy="40" rx="74" ry="30" fill="#4A2E1B" opacity="0.16" />
          <ellipse cx="80" cy="36" rx="72" ry="29" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="3.2" />
          <ellipse cx="80" cy="36" rx="56" ry="21" fill="#FDE8E1" stroke="#E87A3E" strokeWidth="2.8" strokeDasharray="7 5" />
          <ellipse cx="80" cy="36" rx="34" ry="12" fill="#E4F5E1" stroke="#4A2E1B" strokeWidth="2.2" />
        </svg>
      );

    case 'cozy_cushion':
      return (
        <svg viewBox="0 0 88 56" className={className} fill="none" aria-hidden="true">
          <ellipse cx="44" cy="44" rx="36" ry="9" fill="#4A2E1B" opacity="0.18" />
          <path
            d="M12 28 C10 14 26 10 44 10 C62 10 78 14 76 28 C78 40 62 45 44 45 C26 45 10 40 12 28 Z"
            fill="#F48B82"
            stroke="#4A2E1B"
            strokeWidth="3"
          />
          <path d="M22 22 Q44 16 66 22" stroke="#FFF8E7" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
          <circle cx="44" cy="27" r="4.5" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="2.2" />
        </svg>
      );

    case 'sprout_plant':
      return (
        <svg viewBox="0 0 72 92" className={className} fill="none" aria-hidden="true">
          <ellipse cx="36" cy="83" rx="22" ry="6" fill="#4A2E1B" opacity="0.18" />
          {/* Leaves */}
          <path d="M36 48 V22" stroke="#4A2E1B" strokeWidth="3" strokeLinecap="round" />
          <path d="M36 36 C20 34 13 22 18 14 C28 14 36 24 36 36 Z" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M36 32 C52 30 59 18 54 10 C44 10 36 20 36 32 Z" fill="#63C76A" stroke="#4A2E1B" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M36 22 C33 12 37 6 41 5 C43 11 41 18 36 22 Z" fill="#86EFAC" stroke="#4A2E1B" strokeWidth="2.4" strokeLinejoin="round" />
          {/* Terracotta Pot */}
          <path d="M18 52 L23 81 L49 81 L54 52 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="3" strokeLinejoin="round" />
          <rect x="14" y="45" width="44" height="10" rx="4" fill="#F29B6B" stroke="#4A2E1B" strokeWidth="3" />
        </svg>
      );

    case 'acorn_bowl':
      return (
        <svg viewBox="0 0 68 52" className={className} fill="none" aria-hidden="true">
          <ellipse cx="34" cy="44" rx="24" ry="5.5" fill="#4A2E1B" opacity="0.18" />
          {/* Acorns inside */}
          <circle cx="26" cy="20" r="7" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.3" />
          <path d="M19 19 C20 13 32 13 33 19 Z" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.2" />
          <circle cx="42" cy="20" r="7" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.3" />
          <path d="M35 19 C36 13 48 13 49 19 Z" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.2" />
          <circle cx="34" cy="17" r="7" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="2.3" />
          <path d="M27 16 C28 10 40 10 41 16 Z" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.2" />
          {/* Ceramic Bowl */}
          <path d="M11 23 H57 C57 38 47 44 34 44 C21 44 11 38 11 23 Z" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="3" strokeLinejoin="round" />
          <path d="M24 33 H44" stroke="#E87A3E" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'mini_table':
      return (
        <svg viewBox="0 0 104 84" className={className} fill="none" aria-hidden="true">
          <ellipse cx="52" cy="76" rx="38" ry="6" fill="#4A2E1B" opacity="0.18" />
          {/* Legs */}
          <path d="M26 42 L20 74" stroke="#4A2E1B" strokeWidth="5" strokeLinecap="round" />
          <path d="M26 42 L20 74" stroke="#D5A876" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M78 42 L84 74" stroke="#4A2E1B" strokeWidth="5" strokeLinecap="round" />
          <path d="M78 42 L84 74" stroke="#D5A876" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M52 44 L52 72" stroke="#4A2E1B" strokeWidth="5" strokeLinecap="round" />
          <path d="M52 44 L52 72" stroke="#C49360" strokeWidth="2.5" strokeLinecap="round" />
          {/* Table Top */}
          <ellipse cx="52" cy="38" rx="42" ry="13" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="3.2" />
          {/* Warm Mug */}
          <rect x="42" y="21" width="18" height="15" rx="3" fill="#FFFDF5" stroke="#4A2E1B" strokeWidth="2.4" />
          <path d="M60 24 C65 24 65 32 60 32" stroke="#4A2E1B" strokeWidth="2.4" />
          <path d="M47 16 Q49 12 47 9" stroke="#E87A3E" strokeWidth="2" strokeLinecap="round" />
          <path d="M54 17 Q56 13 54 10" stroke="#E87A3E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'cardboard_box':
      return (
        <svg viewBox="0 0 84 68" className={className} fill="none" aria-hidden="true">
          <ellipse cx="42" cy="60" rx="32" ry="6" fill="#4A2E1B" opacity="0.18" />
          {/* Box Top Opening */}
          <polygon points="16,24 42,16 68,24 42,32" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.6" strokeLinejoin="round" />
          {/* Box Body */}
          <polygon points="16,24 42,32 42,58 16,49" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="68,24 42,32 42,58 68,49" fill="#D5A876" stroke="#4A2E1B" strokeWidth="2.8" strokeLinejoin="round" />
          {/* Flaps */}
          <polygon points="16,24 8,32 32,40 42,32" fill="#F2D7B6" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="68,24 76,32 52,40 42,32" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Cute Paw Print */}
          <circle cx="55" cy="43" r="3" fill="#4A2E1B" opacity="0.55" />
          <circle cx="51" cy="39" r="1.5" fill="#4A2E1B" opacity="0.55" />
          <circle cx="55" cy="38" r="1.5" fill="#4A2E1B" opacity="0.55" />
          <circle cx="59" cy="39" r="1.5" fill="#4A2E1B" opacity="0.55" />
        </svg>
      );

    case 'floor_lamp':
      return (
        <svg viewBox="0 0 72 136" className={className} fill="none" aria-hidden="true">
          <ellipse cx="36" cy="127" rx="20" ry="6" fill="#4A2E1B" opacity="0.2" />
          {/* Soft warm glow */}
          <circle cx="36" cy="40" r="28" fill="#FDE047" opacity="0.24" />
          {/* Pole & Base */}
          <line x1="36" y1="42" x2="36" y2="124" stroke="#4A2E1B" strokeWidth="5.5" strokeLinecap="round" />
          <line x1="36" y1="42" x2="36" y2="124" stroke="#D5A876" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="36" cy="125" rx="15" ry="5" fill="#8B532D" stroke="#4A2E1B" strokeWidth="2.8" />
          {/* Lantern Shade */}
          <path d="M18 46 L24 14 H48 L54 46 Z" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="3.2" strokeLinejoin="round" />
          <line x1="21" y1="30" x2="51" y2="30" stroke="#E87A3E" strokeWidth="2.2" />
          <circle cx="36" cy="11" r="3.5" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.2" />
        </svg>
      );
  }
});

DecorItemSvg.displayName = 'DecorItemSvg';
