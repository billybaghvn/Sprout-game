import React from 'react';
import {AnimatePresence, motion} from 'motion/react';

export interface RewardBurst {
  id: number;
  originX: number;
  originY: number;
  kind: 'coins' | 'treats' | 'mixed';
  targetX?: number;
  targetY?: number;
}

interface FlyingRewardsOverlayProps {
  bursts: RewardBurst[];
}

const GPU_TRANSFORM_TEMPLATE = (_: unknown, generated: string) =>
  generated && generated !== 'none' ? `${generated} translateZ(0)` : 'translateZ(0)';

export const FlyingRewardsOverlay: React.FC<FlyingRewardsOverlayProps> = ({bursts}) => {
  return (
    <div className="fixed inset-0 z-[120] pointer-events-none overflow-hidden gpu-layer">
      <AnimatePresence>
        {bursts.map((burst) => {
          const count = 10;
          const targetX =
            burst.targetX ?? (typeof window !== 'undefined' ? window.innerWidth * 0.52 : 220);
          const targetY = burst.targetY ?? 34;

          return Array.from({length: count}).map((_, idx) => {
            const isCoin =
              burst.kind === 'coins' || (burst.kind === 'mixed' && idx % 2 === 0);
            const scatterX = (Math.sin(idx * 2.1 + burst.id) * 44);
            const scatterY = (Math.cos(idx * 1.7 + burst.id) * 28);
            const delay = idx * 0.032;

            return (
              <motion.div
                key={`${burst.id}-${idx}`}
                initial={{
                  x: burst.originX + scatterX * 0.4,
                  y: burst.originY + scatterY * 0.4,
                  scale: 0.4,
                  opacity: 1,
                  rotate: -20,
                }}
                animate={{
                  x: [
                    burst.originX + scatterX * 0.4,
                    burst.originX + scatterX,
                    targetX + (idx - 5) * 6,
                  ],
                  y: [
                    burst.originY + scatterY * 0.4,
                    burst.originY + scatterY - 24,
                    targetY,
                  ],
                  scale: [0.5, 1.15, 0.7],
                  opacity: [1, 1, 0],
                  rotate: [0, 15, 35],
                }}
                transition={{
                  duration: 0.68,
                  delay,
                  times: [0, 0.25, 1],
                  ease: [0.22, 1, 0.36, 1],
                }}
                transformTemplate={GPU_TRANSFORM_TEMPLATE}
                style={{willChange: 'transform, opacity'}}
                className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2"
              >
                {isCoin ? (
                  <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow-sm" aria-hidden="true">
                    <circle
                      cx="14"
                      cy="14"
                      r="11"
                      fill="#FDE047"
                      stroke="#4A2E1B"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx="14"
                      cy="14"
                      r="6.5"
                      fill="#F59E0B"
                      stroke="#4A2E1B"
                      strokeWidth="1.6"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 28 28" className="w-6 h-6 drop-shadow-sm" aria-hidden="true">
                    <path
                      d="M8 12C8 8.5 19 8.5 19 12V16C19 20.5 14 24 13.5 24C13 24 8 20.5 8 16V12Z"
                      fill="#E87A3E"
                      stroke="#4A2E1B"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M6.5 12C6.5 8.5 20.5 8.5 20.5 12H6.5Z"
                      fill="#8D5524"
                      stroke="#4A2E1B"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M13.5 8.5V5"
                      stroke="#4A2E1B"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </motion.div>
            );
          });
        })}
      </AnimatePresence>
    </div>
  );
};
