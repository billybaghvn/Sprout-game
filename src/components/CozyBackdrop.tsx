import React from 'react';
import {BackgroundId} from '../types/game';

export type CozyBackdropVariant = BackgroundId | 'sanctuary' | 'levels';

interface CozyBackdropProps {
  variant: CozyBackdropVariant;
  showParticles?: boolean;
  particleColor?: string;
  dimAmount?: number;
  compact?: boolean;
  className?: string;
}

const PARTICLE_SPOTS = [
  {top: '14%', left: '12%', delay: '0s', kind: 'leaf'},
  {top: '22%', left: '84%', delay: '1.1s', kind: 'star'},
  {top: '48%', left: '16%', delay: '2.0s', kind: 'star'},
  {top: '38%', left: '78%', delay: '0.6s', kind: 'leaf'},
  {top: '68%', left: '86%', delay: '1.6s', kind: 'star'},
] as const;

export const CozyBackdrop: React.FC<CozyBackdropProps> = React.memo(
  ({
    variant,
    showParticles = false,
    particleColor = '#4CAF50',
    dimAmount = 0,
    compact = false,
    className = '',
  }) => {
    const renderSceneSvg = () => {
      switch (variant) {
        case 'twilight_default':
          return (
            <svg
              viewBox="0 0 800 900"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
              aria-hidden="true"
            >
              {/* Pastel dusk sky */}
              <rect width="800" height="900" fill="#EAE4FA" className="cb-sky" />
              <rect x="0" y="0" width="800" height="320" fill="#DDD6FE" className="cb-sky-top" />
              {/* Flat crescent moon & clouds */}
              <circle cx="640" cy="145" r="46" fill="#FDE047" stroke="#4A2E1B" strokeWidth="5" />
              <circle cx="658" cy="133" r="36" fill="#DDD6FE" className="cb-sky-top" />
              <path
                d="M110 190 Q135 160 175 170 Q205 145 245 170 Q280 165 292 195 Z"
                fill="#FFF8E7"
                stroke="#4A2E1B"
                strokeWidth="4.5"
                strokeLinejoin="round"
                className="cb-cloud"
              />
              {/* Back flat hill */}
              <path
                d="M-20 620 Q210 510 430 595 T820 570 L820 920 L-20 920 Z"
                fill="#A7DF9E"
                stroke="#4A2E1B"
                strokeWidth="5"
                className="cb-hill-back"
              />
              {/* Front meadow hill */}
              <path
                d="M-20 710 Q240 620 500 700 T820 675 L820 920 L-20 920 Z"
                fill="#63C76A"
                stroke="#4A2E1B"
                strokeWidth="5"
                className="cb-hill-front"
              />
              {/* Wooden fence posts */}
              <rect x="0" y="810" width="800" height="90" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="5" className="cb-wood" />
            </svg>
          );

        case 'cherry_blossom':
          return (
            <svg
              viewBox="0 0 800 900"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
              aria-hidden="true"
            >
              <rect width="800" height="900" fill="#FFF3EF" className="cb-sky" />
              <rect width="800" height="440" fill="#FDE8E1" className="cb-sky-top" />
              {/* Flat sun */}
              <circle cx="155" cy="150" r="52" fill="#FFF4CC" stroke="#4A2E1B" strokeWidth="5" />
              {/* Flat sakura canopy puffs */}
              <circle cx="70" cy="60" r="115" fill="#FBCFE8" stroke="#4A2E1B" strokeWidth="5" />
              <circle cx="215" cy="35" r="90" fill="#F9A8D4" stroke="#4A2E1B" strokeWidth="5" />
              <circle cx="725" cy="70" r="110" fill="#FBCFE8" stroke="#4A2E1B" strokeWidth="5" />
              {/* Rolling pastel hills */}
              <path
                d="M-20 635 Q220 545 450 615 T820 595 L820 920 L-20 920 Z"
                fill="#BCEAD5"
                stroke="#4A2E1B"
                strokeWidth="5"
                className="cb-hill-back"
              />
              <path
                d="M-20 735 Q280 655 540 725 T820 700 L820 920 L-20 920 Z"
                fill="#8FD9A8"
                stroke="#4A2E1B"
                strokeWidth="5"
                className="cb-hill-front"
              />
            </svg>
          );

        case 'autumn_maple':
          return (
            <svg
              viewBox="0 0 800 900"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
              aria-hidden="true"
            >
              {/* Warm cream striped wallpaper + wood floor */}
              <rect width="800" height="900" fill="#FFF8E7" />
              {[0, 96, 192, 288, 384, 480, 576, 672, 768].map((x) => (
                <rect key={x} x={x} y="0" width="48" height="660" fill="#FFF0CC" />
              ))}
              {/* Pastel wood wainscoting */}
              <rect y="640" width="800" height="260" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="5" />
              <rect y="626" width="800" height="20" fill="#D5A876" stroke="#4A2E1B" strokeWidth="5" />
              {/* Cozy autumn maple tree puffs through upper window */}
              <rect
                x="110"
                y="110"
                width="260"
                height="260"
                rx="22"
                fill="#FFF4CC"
                stroke="#4A2E1B"
                strokeWidth="6"
              />
              <circle cx="170" cy="280" r="68" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="4.5" />
              <circle cx="290" cy="295" r="56" fill="#F59E0B" stroke="#4A2E1B" strokeWidth="4.5" />
              <line x1="240" y1="110" x2="240" y2="370" stroke="#4A2E1B" strokeWidth="5" />
              <line x1="110" y1="240" x2="370" y2="240" stroke="#4A2E1B" strokeWidth="5" />
            </svg>
          );

        case 'starlight_lake':
          return (
            <svg
              viewBox="0 0 800 900"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
              aria-hidden="true"
            >
              <rect width="800" height="900" fill="#E1F2FE" />
              <rect width="800" height="450" fill="#CFEAFE" />
              {/* Crescent Moon */}
              <circle cx="620" cy="140" r="44" fill="#FDE047" stroke="#4A2E1B" strokeWidth="5" />
              <circle cx="638" cy="128" r="35" fill="#CFEAFE" />
              {/* Flat 4-point stars */}
              <polygon
                points="170,115 178,137 200,145 178,153 170,175 162,153 140,145 162,137"
                fill="#FDE047"
                stroke="#4A2E1B"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <polygon
                points="410,85 416,101 432,107 416,113 410,129 404,113 388,107 404,101"
                fill="#FFF8E7"
                stroke="#4A2E1B"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Hills + geometric pond */}
              <path
                d="M-20 600 Q210 515 440 585 T820 565 L820 920 L-20 920 Z"
                fill="#8FD9A8"
                stroke="#4A2E1B"
                strokeWidth="5"
              />
              <rect y="695" width="800" height="225" fill="#93D5FA" stroke="#4A2E1B" strokeWidth="5" />
              {/* Lily pad */}
              <ellipse cx="220" cy="790" rx="56" ry="20" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="4.5" />
              <ellipse cx="590" cy="835" rx="44" ry="16" fill="#63C76A" stroke="#4A2E1B" strokeWidth="4.5" />
            </svg>
          );

        case 'sanctuary':
          return (
            <svg
              viewBox="0 0 800 900"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
              aria-hidden="true"
            >
              {/* Warm cream striped wallpaper */}
              <rect width="800" height="900" fill="#FFF8E7" className="cb-wall" />
              {[0, 96, 192, 288, 384, 480, 576, 672, 768].map((x) => (
                <rect key={x} x={x} y="0" width="48" height="650" fill="#F5ECD3" className="cb-wall-stripe" />
              ))}
              {/* Window looking out onto flat sky & green hill */}
              <g transform="translate(80, 120)">
                <rect width="230" height="260" rx="20" fill="#E1F2FE" stroke="#4A2E1B" strokeWidth="6" className="cb-sky" />
                <ellipse cx="80" cy="78" rx="34" ry="16" fill="#FFFDF5" className="cb-cloud" />
                <ellipse cx="104" cy="72" rx="24" ry="14" fill="#FFFDF5" className="cb-cloud" />
                <path d="M3 200 Q115 152 227 205 L227 257 L3 257 Z" fill="#8FD9A8" className="cb-hill-back" />
                <path d="M3 222 Q115 186 227 224 L227 257 L3 257 Z" fill="#4CAF50" className="cb-hill-front" />
                <line x1="115" y1="0" x2="115" y2="260" stroke="#4A2E1B" strokeWidth="5" />
                <line x1="0" y1="130" x2="230" y2="130" stroke="#4A2E1B" strokeWidth="5" />
                <rect x="-12" y="252" width="254" height="22" rx="8" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="5" className="cb-wood" />
              </g>
              {/* Wooden wainscoting floor */}
              <rect y="650" width="800" height="250" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="5" className="cb-wood" />
              <rect y="636" width="800" height="20" fill="#D5A876" stroke="#4A2E1B" strokeWidth="5" className="cb-wood" />
            </svg>
          );

        case 'levels':
          return (
            <svg
              viewBox="0 0 800 900"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
              aria-hidden="true"
            >
              <rect width="800" height="900" fill="#E1F2FE" className="cb-sky" />
              <circle cx="655" cy="125" r="48" fill="#FDE047" stroke="#4A2E1B" strokeWidth="5" />
              <path
                d="M120 155 Q150 120 195 135 Q225 112 260 138 Q290 135 300 160 Z"
                fill="#FFFDF5"
                stroke="#4A2E1B"
                strokeWidth="4.5"
                strokeLinejoin="round"
                className="cb-cloud"
              />
              <path
                d="M-20 520 Q220 430 460 510 T820 485 L820 920 L-20 920 Z"
                fill="#A7DF9E"
                stroke="#4A2E1B"
                strokeWidth="5"
                className="cb-hill-back"
              />
              <path
                d="M-20 675 Q260 590 540 665 T820 640 L820 920 L-20 920 Z"
                fill="#4CAF50"
                stroke="#4A2E1B"
                strokeWidth="5"
                className="cb-hill-front"
              />
            </svg>
          );

        case 'grove_default':
        default:
          return (
            <svg
              viewBox="0 0 800 900"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full"
              aria-hidden="true"
            >
              {/* Warm cream striped wall */}
              <rect width="800" height="900" fill="#FFF8E7" className="cb-wall" />
              {[0, 96, 192, 288, 384, 480, 576, 672, 768].map((x) => (
                <rect key={x} x={x} y="0" width="48" height="660" fill="#F5ECD3" className="cb-wall-stripe" />
              ))}
              {/* Pastel hill horizon */}
              <path
                d="M-20 620 Q210 535 440 605 T820 580 L820 920 L-20 920 Z"
                fill="#B8E6B2"
                stroke="#4A2E1B"
                strokeWidth="5"
              />
              <path
                d="M-20 715 Q260 635 530 705 T820 685 L820 920 L-20 920 Z"
                fill="#63C76A"
                stroke="#4A2E1B"
                strokeWidth="5"
              />
              {/* Warm pastel wood trim base */}
              <rect y="820" width="800" height="80" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="5" />
            </svg>
          );
      }
    };

    const veilOpacity = Math.max(0, Math.min(0.42, (dimAmount - 0.25) * 0.6));

    return (
      <div
        className={`${
          compact ? 'absolute inset-0' : 'fixed inset-0'
        } overflow-hidden pointer-events-none select-none bg-[#FFF8E7] ${className}`}
      >
        {renderSceneSvg()}

        {/* Optional soft cream readability veil controlled by user slider */}
        {veilOpacity > 0.02 && (
          <div
            className="absolute inset-0"
            style={{backgroundColor: `rgba(255, 248, 231, ${veilOpacity.toFixed(2)})`}}
          />
        )}

        {/* Crisp 2D vector particles (no blur) */}
        {showParticles && (
          <div className="absolute inset-0 overflow-hidden gpu-layer" aria-hidden="true">
            {PARTICLE_SPOTS.map((p, idx) => (
              <svg
                key={idx}
                viewBox="0 0 24 24"
                className="absolute w-5 h-5 animate-firefly gpu-layer"
                style={{top: p.top, left: p.left, animationDelay: p.delay}}
              >
                {p.kind === 'leaf' ? (
                  <path
                    d="M12 3 C18 7 20 14 16 19 C13 21 11 21 8 19 C4 14 6 7 12 3 Z"
                    fill={particleColor}
                    stroke="#4A2E1B"
                    strokeWidth="2.2"
                  />
                ) : (
                  <polygon
                    points="12,3 14.2,9.5 21,12 14.2,14.5 12,21 9.8,14.5 3,12 9.8,9.5"
                    fill={particleColor}
                    stroke="#4A2E1B"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                )}
              </svg>
            ))}
          </div>
        )}
      </div>
    );
  }
);

CozyBackdrop.displayName = 'CozyBackdrop';
