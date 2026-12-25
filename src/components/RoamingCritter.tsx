import React, {useEffect, useRef, useState} from 'react';
import {Heart} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {AccessoryId, CritterId, ReactionType} from '../types/game';
import {CritterPuppet} from './CritterPuppet';

export interface RoamingCritterHeart {
  id: number;
}

export interface RoamingCritterProps {
  id: CritterId;
  initialX: number;
  initialY: number;
  initialFacingRight: boolean;
  initialMode: 'idle' | 'napping';
  staggerMs: number;
  roomWidth: number;
  roomHeight: number;
  size: number;
  accessoryId: AccessoryId;
  isDecorating: boolean;
  reaction: ReactionType;
  bounceSeq: number;
  hearts: RoamingCritterHeart[];
  claimNextDestination: (
    id: CritterId,
    minY: number,
    maxY: number
  ) => {x: number; y: number; nearFavorite: boolean};
  enticeTarget: {seq: number; x: number; y: number} | null;
  onTap: (id: CritterId) => void;
}

const GPU_TRANSFORM_TEMPLATE = (_: unknown, generated: string) =>
  generated && generated !== 'none' ? `${generated} translateZ(0)` : 'translateZ(0)';

/** Compute safe Y bounds keeping pets at least 15% of floor height below the upper wall (42%). */
function computeFloorBoundsY(size: number, roomHeight: number): {minY: number; maxY: number} {
  const floorTopWithMargin = 42 + 58 * 0.15; // 50.7%
  const spriteHeadroomPct = ((size * 0.72) / Math.max(roomHeight, 360)) * 100;
  const minY = Math.min(72, Math.max(58, floorTopWithMargin + spriteHeadroomPct));
  const maxY = 92;
  return {minY, maxY};
}

/** Calculate movement duration proportional to actual pixel distance so walking speed is steady. */
function computeMoveDurationMs(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  roomWidth: number,
  roomHeight: number,
  mode: 'walking' | 'hopping'
): number {
  const dxPx = ((toX - fromX) / 100) * Math.max(roomWidth, 320);
  const dyPx = ((toY - fromY) / 100) * Math.max(roomHeight, 320);
  const distPx = Math.hypot(dxPx, dyPx);
  const baseSpeed = Math.max(56, roomWidth * 0.13); // px/sec
  const speed = mode === 'hopping' ? baseSpeed * 1.2 : baseSpeed;
  return Math.round(Math.max(500, Math.min(5200, (distPx / speed) * 1000)));
}

export const RoamingCritter: React.FC<RoamingCritterProps> = React.memo(
  ({
    id,
    initialX,
    initialY,
    initialFacingRight,
    initialMode,
    staggerMs,
    roomWidth,
    roomHeight,
    size,
    accessoryId,
    isDecorating,
    reaction,
    bounceSeq,
    hearts,
    claimNextDestination,
    enticeTarget,
    onTap,
  }) => {
    const [pose, setPose] = useState<{
      x: number;
      y: number;
      facingRight: boolean;
      mode: 'walking' | 'hopping' | 'idle' | 'napping';
      durationMs: number;
      nearFavorite: boolean;
    }>({
      x: initialX,
      y: initialY,
      facingRight: initialFacingRight,
      mode: initialMode,
      durationMs: 1200,
      nearFavorite: false,
    });

    const roomSizeRef = useRef({width: roomWidth, height: roomHeight});
    roomSizeRef.current = {width: roomWidth, height: roomHeight};

    const claimDestRef = useRef(claimNextDestination);
    claimDestRef.current = claimNextDestination;

    const firstCycleRef = useRef(true);
    const lastEnticeSeqRef = useRef<number>(0);

    // Entice critter when player places or moves a pet-favorite decor item
    useEffect(() => {
      if (!enticeTarget || isDecorating) return;
      if (enticeTarget.seq === lastEnticeSeqRef.current) return;
      lastEnticeSeqRef.current = enticeTarget.seq;
      const {width, height} = roomSizeRef.current;
      const {minY, maxY} = computeFloorBoundsY(size, height);
      const clampedY = Math.min(maxY, Math.max(minY, enticeTarget.y));
      setPose((prev) => {
        const durationMs = computeMoveDurationMs(
          prev.x,
          prev.y,
          enticeTarget.x,
          clampedY,
          width,
          height,
          'walking'
        );
        return {
          x: enticeTarget.x,
          y: clampedY,
          facingRight:
            Math.abs(enticeTarget.x - prev.x) > 0.5
              ? enticeTarget.x > prev.x
              : prev.facingRight,
          mode: 'walking',
          durationMs,
          nearFavorite: true,
        };
      });
    }, [enticeTarget, isDecorating, size]);

    // Update target destination every 3-5s; duration scales proportionally with distance
    useEffect(() => {
      if (isDecorating) return;

      const isMoving = pose.mode === 'walking' || pose.mode === 'hopping';
      if (isMoving) {
        const settleTimer = window.setTimeout(() => {
          setPose((prev) => {
            const willNap = prev.nearFavorite ? Math.random() < 0.65 : Math.random() < 0.28;
            return {
              ...prev,
              mode: willNap ? 'napping' : 'idle',
            };
          });
        }, pose.durationMs + 40);
        return () => window.clearTimeout(settleTimer);
      }

      const baseDelay = 3000 + Math.random() * 2000;
      const delay = firstCycleRef.current ? baseDelay * 0.45 + staggerMs : baseDelay;
      firstCycleRef.current = false;

      const nextRoamTimer = window.setTimeout(() => {
        const {width, height} = roomSizeRef.current;
        const {minY, maxY} = computeFloorBoundsY(size, height);
        const dest = claimDestRef.current(id, minY, maxY);
        const nextMode: 'walking' | 'hopping' = Math.random() < 0.44 ? 'hopping' : 'walking';

        setPose((prev) => {
          const durationMs = computeMoveDurationMs(
            prev.x,
            prev.y,
            dest.x,
            dest.y,
            width,
            height,
            nextMode
          );
          return {
            x: dest.x,
            y: dest.y,
            facingRight:
              Math.abs(dest.x - prev.x) > 0.5 ? dest.x > prev.x : prev.facingRight,
            mode: nextMode,
            durationMs,
            nearFavorite: dest.nearFavorite,
          };
        });
      }, delay);

      return () => window.clearTimeout(nextRoamTimer);
    }, [pose.mode, pose.durationMs, isDecorating, staggerMs, id, size]);

    const handleTap = () => {
      if (isDecorating) return;
      setPose((prev) => ({...prev, mode: 'idle'}));
      onTap(id);
    };

    const pxX = (pose.x / 100) * roomWidth;
    const pxY = (pose.y / 100) * roomHeight;
    const isMoving = (pose.mode === 'walking' || pose.mode === 'hopping') && !isDecorating;
    const zIndex = Math.round(pose.y);

    return (
      <div
        data-testid={`roaming-critter-${id}`}
        style={{
          left: 0,
          top: 0,
          zIndex,
          transform: `translate3d(${pxX.toFixed(1)}px, ${pxY.toFixed(1)}px, 0) translate(-50%, -86%)`,
          transition: `transform ${pose.durationMs}ms cubic-bezier(0.35, 0.06, 0.25, 0.98), opacity 200ms ease`,
          willChange: 'transform',
        }}
        className={`absolute ${isDecorating ? 'pointer-events-none opacity-65' : ''}`}
      >
        {/* Zzz Nap Bubble */}
        {pose.mode === 'napping' && !isDecorating && (
          <motion.span
            animate={{opacity: [0.35, 1, 0.35], y: [0, -7, -13]}}
            transition={{duration: 2.2, repeat: Infinity}}
            transformTemplate={GPU_TRANSFORM_TEMPLATE}
            style={{willChange: 'transform, opacity'}}
            className="absolute -top-3 right-1 font-display text-[11px] font-bold text-[#4A2E1B] bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-lg px-1.5 py-0.5 pointer-events-none z-20"
          >
            Zzz
          </motion.span>
        )}

        {/* Floating Heart +bond Badges on Tap */}
        <AnimatePresence>
          {hearts.map((hb) => (
            <motion.div
              key={hb.id}
              initial={{scale: 0.45, y: 0, opacity: 1}}
              animate={{scale: 1.12, y: -38, opacity: 0}}
              exit={{opacity: 0}}
              transition={{duration: 0.85, ease: 'easeOut'}}
              transformTemplate={GPU_TRANSFORM_TEMPLATE}
              style={{willChange: 'transform, opacity'}}
              className="bond-pop-pill absolute -top-6 left-1/2 -translate-x-1/2 inline-flex items-center gap-0.5 rounded-full px-2.5 py-0.5 text-[11px] font-mono-num font-extrabold whitespace-nowrap pointer-events-none z-30"
            >
              <Heart className="w-3 h-3 fill-current shrink-0" strokeWidth={2.5} aria-hidden="true" />
              <span>+1 bond!</span>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Squash & Stretch Wrapper on Tap */}
        <motion.div
          key={bounceSeq}
          initial={bounceSeq > 0 ? {scaleX: 1.22, scaleY: 0.78, y: 4} : false}
          animate={
            bounceSeq > 0
              ? {
                  scaleX: [1.22, 0.88, 1.08, 0.97, 1],
                  scaleY: [0.78, 1.18, 0.93, 1.03, 1],
                  y: [4, -14, 0, -4, 0],
                }
              : {scaleX: 1, scaleY: 1, y: 0}
          }
          transition={{duration: 0.48, ease: 'easeOut'}}
          transformTemplate={GPU_TRANSFORM_TEMPLATE}
          style={{willChange: 'transform'}}
        >
          {/* Step Waddle / Hop Bounce while moving (stops immediately when idle/napping) */}
          <div
            className={
              isMoving
                ? pose.mode === 'hopping'
                  ? 'animate-critter-hop'
                  : 'animate-critter-walk'
                : ''
            }
          >
            {/* Flip horizontally toward destination (default sprites face left with tail on right) */}
            <div
              style={{
                transform: pose.facingRight
                  ? 'scaleX(-1) translateZ(0)'
                  : 'scaleX(1) translateZ(0)',
                transition: 'transform 190ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <CritterPuppet
                id={id}
                reaction={reaction}
                accessoryId={accessoryId}
                size={size}
                onTap={handleTap}
              />
            </div>
          </div>
        </motion.div>
      </div>
    );
  }
);

RoamingCritter.displayName = 'RoamingCritter';
