import React from 'react';
import {GemType, SpecialType} from '../types/game';

interface GemIconProps {
  gem: GemType;
  special?: SpecialType;
  highGraphics?: boolean;
  className?: string;
}

export const GemIcon: React.FC<GemIconProps> = React.memo(
  ({gem, special = 'none', className = 'w-full h-full'}) => {
    if (special === 'rainbow') {
      return (
        <div className={`relative ${className}`}>
          <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
            {/* Flat 2D pinwheel candy star with #4A2E1B outline */}
            <circle cx="32" cy="32" r="24" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="3.5" />
            <path d="M32 8 A24 24 0 0 1 56 32 L32 32 Z" fill="#F06449" stroke="#4A2E1B" strokeWidth="2.5" />
            <path d="M56 32 A24 24 0 0 1 32 56 L32 32 Z" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" />
            <path d="M32 56 A24 24 0 0 1 8 32 L32 32 Z" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="2.5" />
            <path d="M8 32 A24 24 0 0 1 32 8 L32 32 Z" fill="#8B5CF6" stroke="#4A2E1B" strokeWidth="2.5" />
            <polygon
              points="32,16 36,26 47,27 38,34 41,45 32,39 23,45 26,34 17,27 28,26"
              fill="#FFF8E7"
              stroke="#4A2E1B"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );
    }

    const renderShape = () => {
      switch (gem) {
        case 'leaf':
          // Sprout Leaf (Green #4CAF50 / #86EFAC)
          return (
            <>
              <path
                d="M32 56 L32 34"
                stroke="#4A2E1B"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M32 36 C16 36 8 24 11 12 C23 11 33 20 32 36 Z"
                fill="#4CAF50"
                stroke="#4A2E1B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M32 34 C48 34 56 22 53 10 C41 9 31 18 32 34 Z"
                fill="#6EE77B"
                stroke="#4A2E1B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path d="M18 19 L28 29 M46 17 L36 27" stroke="#FFF8E7" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="32" cy="54" rx="11" ry="4" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="2.8" />
            </>
          );

        case 'acorn':
          // Acorn (Warm Brown #B9733C / #E8C59E)
          return (
            <>
              <path d="M32 7 L34 14" stroke="#4A2E1B" strokeWidth="4" strokeLinecap="round" />
              <path
                d="M15 27 C15 44 22 55 32 57 C42 55 49 44 49 27 Z"
                fill="#C98B55"
                stroke="#4A2E1B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M21 31 C21 41 25 48 30 50 C25 46 24 38 25 31 Z"
                fill="#E8C59E"
              />
              <path
                d="M12 26 C12 16 21 12 32 12 C43 12 52 16 52 26 C52 29 44 31 32 31 C20 31 12 29 12 26 Z"
                fill="#8B532D"
                stroke="#4A2E1B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path d="M19 22 Q32 25 45 22" stroke="#E8C59E" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            </>
          );

        case 'berry':
          // Crowned Strawberry (Red #F06449 + Gold Crown #FDE047, matching shared-mascot/items/crowned-strawberry.svg)
          return (
            <>
              <path
                d="M20 19 L18 9 L26 15 L32 7 L38 15 L46 9 L44 19 Z"
                fill="#FDE047"
                stroke="#4A2E1B"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path
                d="M14 31 C13 21 22 19 32 19 C42 19 51 21 50 31 C49 45 39 56 32 57 C25 56 15 45 14 31 Z"
                fill="#F06449"
                stroke="#4A2E1B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M19 22 C24 18 29 19 32 22 C35 19 40 18 45 22 C41 26 35 25 32 24 C29 25 23 26 19 22 Z"
                fill="#4CAF50"
                stroke="#4A2E1B"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <ellipse cx="23" cy="31" rx="3.5" ry="5.5" transform="rotate(-18 23 31)" fill="#FF9A85" />
              <circle cx="26" cy="39" r="2" fill="#FFF8E7" />
              <circle cx="34" cy="34" r="2" fill="#FFF8E7" />
              <circle cx="39" cy="42" r="2" fill="#FFF8E7" />
              <circle cx="31" cy="48" r="2" fill="#FFF8E7" />
            </>
          );

        case 'blossom':
          // Pink Candy Jar (Pink #F472B6 / #FBCFE8 glass jar with cork)
          return (
            <>
              <rect
                x="15"
                y="20"
                width="34"
                height="36"
                rx="10"
                fill="#FBCFE8"
                stroke="#4A2E1B"
                strokeWidth="3.2"
              />
              <rect
                x="21"
                y="10"
                width="22"
                height="11"
                rx="4"
                fill="#E8C59E"
                stroke="#4A2E1B"
                strokeWidth="3"
              />
              <rect x="20" y="25" width="5" height="22" rx="2.5" fill="#FFFDF5" />
              <circle cx="31" cy="43" r="6" fill="#F472B6" stroke="#4A2E1B" strokeWidth="2.4" />
              <circle cx="40" cy="36" r="5.5" fill="#EC4899" stroke="#4A2E1B" strokeWidth="2.4" />
              <circle cx="29" cy="32" r="4.5" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.2" />
            </>
          );

        case 'mushroom':
          // Violet Forest Mushroom (Purple #8B5CF6 cap + Cream #FFF8E7 spots, distinct from green leaf)
          return (
            <>
              <path
                d="M23 36 L21 52 C21 55 26 56 32 56 C38 56 43 55 43 52 L41 36 Z"
                fill="#FFF8E7"
                stroke="#4A2E1B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M9 36 C9 19 19 10 32 10 C45 10 55 19 55 36 C55 39 45 41 32 41 C19 41 9 39 9 36 Z"
                fill="#8B5CF6"
                stroke="#4A2E1B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <circle cx="23" cy="25" r="4.5" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="2" />
              <circle cx="38" cy="21" r="3.8" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="2" />
              <circle cx="44" cy="31" r="3" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="1.8" />
            </>
          );

        case 'amber':
          // Golden Honey Pot / Star Candy (Yellow #FDE047 / #F59E0B)
          return (
            <>
              <path
                d="M14 28 C14 20 21 17 32 17 C43 17 50 20 50 28 C52 44 44 56 32 56 C20 56 12 44 14 28 Z"
                fill="#FDE047"
                stroke="#4A2E1B"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <rect
                x="19"
                y="11"
                width="26"
                height="9"
                rx="4"
                fill="#E8C59E"
                stroke="#4A2E1B"
                strokeWidth="3"
              />
              <path
                d="M19 20 Q25 29 31 23 Q37 31 44 21"
                fill="#F59E0B"
                stroke="#4A2E1B"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <polygon
                points="32,31 34.8,37.2 41.5,38 36.5,42.5 37.8,49 32,45.6 26.2,49 27.5,42.5 22.5,38 29.2,37.2"
                fill="#FFF8E7"
                stroke="#4A2E1B"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </>
          );
      }
    };

    return (
      <div className={`relative ${className}`}>
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          {renderShape()}
          {special === 'row' && (
            <g>
              <rect
                x="3"
                y="26"
                width="58"
                height="12"
                rx="6"
                fill="#FFF8E7"
                stroke="#4A2E1B"
                strokeWidth="2.6"
              />
              <path d="M10 32 L19 28 L19 36 Z M54 32 L45 28 L45 36 Z" fill="#E87A3E" />
            </g>
          )}
          {special === 'col' && (
            <g>
              <rect
                x="26"
                y="3"
                width="12"
                height="58"
                rx="6"
                fill="#FFF8E7"
                stroke="#4A2E1B"
                strokeWidth="2.6"
              />
              <path d="M32 10 L28 19 L36 19 Z M32 54 L28 45 L36 45 Z" fill="#E87A3E" />
            </g>
          )}
          {special === 'bomb' && (
            <g>
              <circle
                cx="32"
                cy="32"
                r="27"
                fill="none"
                stroke="#4A2E1B"
                strokeWidth="3.5"
                strokeDasharray="7 4"
              />
              <circle cx="50" cy="14" r="6.5" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.5" />
              <circle cx="50" cy="14" r="2.2" fill="#FDE047" />
            </g>
          )}
        </svg>
      </div>
    );
  }
);

GemIcon.displayName = 'GemIcon';
