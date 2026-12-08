import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {X} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {CRITTERS, getCritterById} from '../data/creatures';
import {
  clampDecorCoords,
  getDecorItemById,
} from '../data/decorItems';
import {t} from '../data/i18n';
import {
  AccessoryId,
  BackgroundId,
  CritterId,
  DecorItemId,
  DecorZone,
  Language,
  PlacedDecorItem,
  PlayerSaveData,
  ReactionType,
} from '../types/game';
import {soundEngine} from '../utils/audio';
import {CritterPuppet} from './CritterPuppet';
import {DecorItemSvg} from './DecorItemSvg';

interface LoftRoomSceneProps {
  save: PlayerSaveData;
  isDecorating: boolean;
  selectedDecorId: DecorItemId | null;
  onSelectDecor: (id: DecorItemId | null) => void;
  onMoveDecor: (id: DecorItemId, x: number, y: number) => void;
  onRemoveDecor: (id: DecorItemId) => void;
  onTapCritter: (id: CritterId) => void;
  onSpeechChange?: (speech: string | null) => void;
}

interface RoamActor {
  id: CritterId;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  facingRight: boolean;
  mode: 'walking' | 'idle' | 'napping';
  switchAt: number;
  bobPhase: number;
}

const WINDOW_THEMES: Record<
  BackgroundId,
  {sky: string; hillBack: string; hillFront: string; isNight?: boolean; wallTint?: string}
> = {
  grove_default: {sky: '#DDF3FF', hillBack: '#A7DF9E', hillFront: '#4CAF50'},
  twilight_default: {sky: '#DDD6FE', hillBack: '#A7DF9E', hillFront: '#63C76A', isNight: true, wallTint: '#FAF5FF'},
  cherry_blossom: {sky: '#FDE8E1', hillBack: '#FBCFE8', hillFront: '#8FD9A8', wallTint: '#FFF5F7'},
  autumn_maple: {sky: '#FEF3C7', hillBack: '#FDBA74', hillFront: '#E87A3E', wallTint: '#FFF6E5'},
  starlight_lake: {sky: '#CFEAFE', hillBack: '#8FD9A8', hillFront: '#38BDF8', isNight: true, wallTint: '#F4FAFF'},
};

function pickRandomFloorSpot(): {x: number; y: number} {
  return {
    x: 16 + Math.random() * 68,
    y: 53 + Math.random() * 32,
  };
}

function pickInitialActors(save: PlayerSaveData): RoamActor[] {
  const unlockedIds = CRITTERS.filter(
    (c) => c.id !== save.activeCompanionId && save.critters[c.id]?.unlocked
  )
    .slice(0, 3)
    .map((c) => c.id);
  const allIds: CritterId[] = [save.activeCompanionId, ...unlockedIds];
  const presets = [
    {x: 52, y: 71},
    {x: 31, y: 74},
    {x: 74, y: 66},
    {x: 38, y: 60},
  ];
  const now = Date.now();
  return allIds.map((id, i) => {
    const pos = presets[i] ?? pickRandomFloorSpot();
    return {
      id,
      x: pos.x,
      y: pos.y,
      targetX: pos.x,
      targetY: pos.y,
      facingRight: i % 2 === 0,
      mode: i === 1 ? 'napping' : 'idle',
      switchAt: now + 1800 + i * 1100,
      bobPhase: i * 1.4,
    };
  });
}

export const LoftRoomScene: React.FC<LoftRoomSceneProps> = ({
  save,
  isDecorating,
  selectedDecorId,
  onSelectDecor,
  onMoveDecor,
  onRemoveDecor,
  onTapCritter,
  onSpeechChange,
}) => {
  const lang: Language = save.language;
  const roomRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    id: DecorItemId;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const [draggingZone, setDraggingZone] = useState<DecorZone | null>(null);
  const [actors, setActors] = useState<RoamActor[]>(() => pickInitialActors(save));
  const [reactions, setReactions] = useState<Partial<Record<CritterId, ReactionType>>>({});
  const [heartPop, setHeartPop] = useState<CritterId | null>(null);

  const placedRef = useRef<PlacedDecorItem[]>(save.placedDecor);
  placedRef.current = save.placedDecor;

  const winTheme = WINDOW_THEMES[save.homeBackgroundId] ?? WINDOW_THEMES.grove_default;

  // Sync unlocked critters or active companion changes
  const critterKey = useMemo(() => {
    const unlocked = CRITTERS.filter((c) => save.critters[c.id]?.unlocked)
      .map((c) => c.id)
      .join(',');
    return `${save.activeCompanionId}|${unlocked}`;
  }, [save.activeCompanionId, save.critters]);

  useEffect(() => {
    setActors(pickInitialActors(save));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [critterKey]);

  // When a rug/cushion/box is newly placed or moved, entice a critter to visit it
  const prevFavSigRef = useRef<string>('');
  useEffect(() => {
    const favs = save.placedDecor.filter((p) => getDecorItemById(p.id).isPetFavorite);
    const sig = favs.map((f) => `${f.id}:${Math.round(f.x)},${Math.round(f.y)}`).join('|');
    if (prevFavSigRef.current && sig !== prevFavSigRef.current && favs.length > 0 && !isDecorating) {
      const targetFav = favs[favs.length - 1];
      setActors((prev) => {
        if (prev.length === 0) return prev;
        const idx = prev.length > 1 ? 1 : 0;
        return prev.map((a, i) =>
          i === idx
            ? {
                ...a,
                mode: 'walking',
                targetX: Math.min(86, Math.max(14, targetFav.x + (Math.random() * 8 - 4))),
                targetY: Math.min(86, Math.max(52, targetFav.y + 2)),
                facingRight: targetFav.x >= a.x,
                switchAt: Date.now() + 7000,
              }
            : a
        );
      });
    }
    prevFavSigRef.current = sig;
  }, [save.placedDecor, isDecorating]);

  // Autonomous roaming & napping loop on the wood floor
  useEffect(() => {
    if (isDecorating) return;
    const STEP_MS = 60;
    const SPEED_PER_TICK = 0.65; // ~10.8% per second

    const timer = window.setInterval(() => {
      const now = Date.now();
      setActors((prev) =>
        prev.map((actor) => {
          if (actor.mode === 'walking') {
            const dx = actor.targetX - actor.x;
            const dy = actor.targetY - actor.y;
            const dist = Math.hypot(dx, dy);

            if (dist <= SPEED_PER_TICK * 1.4) {
              const nearFav = placedRef.current.some((p) => {
                const def = getDecorItemById(p.id);
                return def.isPetFavorite && Math.hypot(p.x - actor.x, p.y - actor.y) < 11;
              });
              const willNap = nearFav ? Math.random() < 0.72 : Math.random() < 0.35;
              return {
                ...actor,
                x: actor.targetX,
                y: actor.targetY,
                mode: willNap ? 'napping' : 'idle',
                switchAt: now + (willNap ? 4200 + Math.random() * 3500 : 2200 + Math.random() * 2400),
              };
            }

            const stepX = (dx / dist) * SPEED_PER_TICK;
            const stepY = (dy / dist) * SPEED_PER_TICK * 0.75;
            return {
              ...actor,
              x: actor.x + stepX,
              y: actor.y + stepY,
              facingRight: Math.abs(dx) > 0.2 ? dx > 0 : actor.facingRight,
              bobPhase: actor.bobPhase + 0.55,
            };
          }

          if (now >= actor.switchAt) {
            const favs = placedRef.current.filter((p) => getDecorItemById(p.id).isPetFavorite);
            let dest = pickRandomFloorSpot();
            if (favs.length > 0 && Math.random() < 0.38) {
              const chosen = favs[Math.floor(Math.random() * favs.length)];
              dest = {
                x: Math.min(86, Math.max(14, chosen.x + (Math.random() * 10 - 5))),
                y: Math.min(86, Math.max(52, chosen.y + (Math.random() * 6 - 2))),
              };
            }
            return {
              ...actor,
              mode: 'walking',
              targetX: dest.x,
              targetY: dest.y,
              facingRight: dest.x >= actor.x,
              switchAt: now + 9000,
            };
          }

          return actor;
        })
      );
    }, STEP_MS);

    return () => window.clearInterval(timer);
  }, [isDecorating]);

  const handleTapActor = useCallback(
    (cid: CritterId) => {
      if (isDecorating) return;
      const critter = getCritterById(cid);
      const prog = save.critters[cid];
      const unlocked = critter.reactions.filter((r) => r.unlockBondLevel <= (prog?.bondLevel ?? 1));
      const chosen = unlocked[Math.floor(Math.random() * unlocked.length)] ?? critter.reactions[0];
      const quotes = chosen?.quotes[lang] ?? [`${critter.name[lang]} ♥`];
      const quote = quotes[Math.floor(Math.random() * quotes.length)];

      if (chosen?.type === 'sneeze') soundEngine.playCritterChirp('sneeze');
      else soundEngine.playSproutTap();

      setActors((prev) =>
        prev.map((a) =>
          a.id === cid ? {...a, mode: 'idle', switchAt: Date.now() + 2800} : a
        )
      );
      setReactions((prev) => ({...prev, [cid]: chosen?.type ?? 'happy'}));
      setHeartPop(cid);
      onSpeechChange?.(quote);
      onTapCritter(cid);

      window.setTimeout(() => {
        setReactions((prev) => ({...prev, [cid]: 'idle'}));
        setHeartPop((cur) => (cur === cid ? null : cur));
      }, 950);
    },
    [isDecorating, lang, onSpeechChange, onTapCritter, save.critters]
  );

  // Drag & drop helpers via PointerEvents
  const getRoomPercent = (clientX: number, clientY: number) => {
    const rect = roomRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return {
      px: ((clientX - rect.left) / rect.width) * 100,
      py: ((clientY - rect.top) / rect.height) * 100,
    };
  };

  const handleDecorPointerDown = (
    item: PlacedDecorItem,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!isDecorating) return;
    e.stopPropagation();
    const pt = getRoomPercent(e.clientX, e.clientY);
    if (!pt) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unavailable
    }
    const def = getDecorItemById(item.id);
    dragStateRef.current = {
      id: item.id,
      offsetX: item.x - pt.px,
      offsetY: item.y - pt.py,
    };
    onSelectDecor(item.id);
    setDraggingZone(def.zone);
    soundEngine.playTap();
  };

  const handleDecorPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !isDecorating) return;
    const pt = getRoomPercent(e.clientX, e.clientY);
    if (!pt) return;
    const clamped = clampDecorCoords(drag.id, pt.px + drag.offsetX, pt.py + drag.offsetY);
    onMoveDecor(drag.id, clamped.x, clamped.y);
  };

  const handleDecorPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStateRef.current = null;
    setDraggingZone(null);
  };

  return (
    <div
      ref={roomRef}
      onPointerDown={() => {
        if (isDecorating) onSelectDecor(null);
      }}
      className="relative w-full h-full overflow-hidden select-none"
    >
      {/* 1. UPPER 42%: WARM STRIPED WALL + BUILT-IN SUNNY WINDOW */}
      <div
        className="absolute inset-x-0 top-0 h-[42%] overflow-hidden"
        style={{
          backgroundColor: winTheme.wallTint ?? '#FFF8E7',
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(255,248,231,0.75) 0px, rgba(255,248,231,0.75) 26px, rgba(245,236,211,0.88) 26px, rgba(245,236,211,0.88) 52px)',
        }}
      >
        {/* Built-in Vector Window */}
        <div className="absolute left-[18%] sm:left-[22%] top-[14%] w-[108px] h-[94px] sm:w-[132px] sm:h-[112px] pointer-events-none">
          <svg viewBox="0 0 140 124" className="w-full h-full overflow-visible" aria-hidden="true">
            {/* Soft warm sunbeam from window */}
            <polygon
              points="16,104 124,104 172,225 46,225"
              fill="#FFFDF5"
              opacity="0.22"
            />
            {/* Window outer wood frame */}
            <rect x="8" y="6" width="124" height="98" rx="12" fill={winTheme.sky} stroke="#4A2E1B" strokeWidth="4.5" />
            {/* Sky clouds / moon */}
            {winTheme.isNight ? (
              <>
                <circle cx="96" cy="30" r="13" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" />
                <circle cx="102" cy="26" r="10" fill={winTheme.sky} />
                <circle cx="38" cy="28" r="2.2" fill="#FFFDF5" />
                <circle cx="56" cy="20" r="1.8" fill="#FDE047" />
              </>
            ) : (
              <>
                <circle cx="98" cy="30" r="13" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" />
                <path
                  d="M24 38 Q33 27 45 31 Q53 24 63 32 Q71 31 74 40 Z"
                  fill="#FFFDF5"
                  stroke="#4A2E1B"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              </>
            )}
            {/* Rolling hills outside */}
            <path d="M10 78 Q55 58 95 76 T130 72 L130 102 L10 102 Z" fill={winTheme.hillBack} />
            <path d="M10 86 Q62 72 130 85 L130 102 L10 102 Z" fill={winTheme.hillFront} />
            {/* Window crossbars */}
            <line x1="70" y1="6" x2="70" y2="104" stroke="#4A2E1B" strokeWidth="4" />
            <line x1="8" y1="54" x2="132" y2="54" stroke="#4A2E1B" strokeWidth="4" />
            {/* Windowsill */}
            <rect x="1" y="99" width="138" height="14" rx="5" fill="#E8C59E" stroke="#4A2E1B" strokeWidth="4" />
          </svg>
        </div>

        {/* Wall Zone Highlight in Decorate Mode */}
        {isDecorating && draggingZone === 'wall' && (
          <div className="absolute inset-2 rounded-2xl border-[3px] border-dashed border-[#4CAF50] bg-[#E4F5E1]/35 pointer-events-none flex items-start justify-center pt-1.5 z-30">
            <span className="px-2.5 py-0.5 rounded-full bg-[#4CAF50] text-[#FFFDF5] text-[10px] font-bold border-2 border-[#4A2E1B]">
              {t(lang, 'decorWallZone')}
            </span>
          </div>
        )}
      </div>

      {/* WALL-FLOOR BASEBOARD MOLDING (#4A2E1B + Wood Trim) */}
      <div
        className="absolute inset-x-0 top-[42%] -translate-y-1/2 h-3.5 bg-[#D5A876] border-y-[3px] border-[#4A2E1B] z-10 pointer-events-none"
      />

      {/* 2. LOWER 58%: FULL-WIDTH WARM HONEY WOOD FLOOR */}
      <div
        className="absolute inset-x-0 top-[42%] bottom-0 overflow-hidden"
        style={{
          backgroundColor: '#E5B985',
          backgroundImage: `
            repeating-linear-gradient(
              180deg,
              #E8C190 0px,
              #E8C190 27px,
              #DFB27D 27px,
              #DFB27D 54px,
              #E5B985 54px,
              #E5B985 81px
            ),
            repeating-linear-gradient(
              180deg,
              transparent 0px,
              transparent 25.5px,
              rgba(74, 46, 27, 0.22) 25.5px,
              rgba(74, 46, 27, 0.22) 27px
            )
          `,
        }}
      >
        {/* Subtle Horizontal Staggered Plank Grain */}
        <svg
          viewBox="0 0 800 500"
          preserveAspectRatio="none"
          className="w-full h-full opacity-20 pointer-events-none"
          aria-hidden="true"
        >
          <line x1="160" y1="0" x2="160" y2="55" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="520" y1="0" x2="520" y2="55" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="340" y1="55" x2="340" y2="115" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="680" y1="55" x2="680" y2="115" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="210" y1="115" x2="210" y2="175" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="580" y1="115" x2="580" y2="175" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="420" y1="175" x2="420" y2="240" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="120" y1="240" x2="120" y2="305" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="620" y1="240" x2="620" y2="305" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="310" y1="305" x2="310" y2="375" stroke="#4A2E1B" strokeWidth="2.5" />
          <line x1="510" y1="375" x2="510" y2="445" stroke="#4A2E1B" strokeWidth="2.5" />
        </svg>

        {/* Floor Zone Highlight in Decorate Mode */}
        {isDecorating && draggingZone === 'floor' && (
          <div className="absolute inset-2 rounded-2xl border-[3px] border-dashed border-[#E87A3E] bg-[#FFF4CC]/35 pointer-events-none flex items-start justify-center pt-2 z-30">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E87A3E] text-[#FFFDF5] text-[10px] font-bold border-2 border-[#4A2E1B]">
              {t(lang, 'decorFloorZone')}
            </span>
          </div>
        )}
      </div>

      {/* 3. PLACED DECOR ITEMS (Wall & Floor, Draggable in Decorate Mode) */}
      {save.placedDecor.map((item) => {
        const def = getDecorItemById(item.id);
        const isSelected = isDecorating && selectedDecorId === item.id;
        const isDraggingThis = isDecorating && dragStateRef.current?.id === item.id;
        const zIndex = isDraggingThis
          ? 999
          : def.zone === 'wall'
            ? 15
            : def.isFlatFloor
              ? 20
              : Math.round(item.y * 10);

        return (
          <div
            key={item.id}
            onPointerDown={(e) => handleDecorPointerDown(item, e)}
            onPointerMove={handleDecorPointerMove}
            onPointerUp={handleDecorPointerEnd}
            onPointerCancel={handleDecorPointerEnd}
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              width: def.widthPx,
              height: def.heightPx,
              zIndex,
            }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
              isDecorating
                ? `touch-none cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'ring-[3px] ring-[#E87A3E] ring-offset-2 ring-offset-transparent rounded-2xl bg-[#FFFDF5]/25 scale-105'
                      : 'hover:scale-105'
                  }`
                : 'pointer-events-none'
            }`}
          >
            <DecorItemSvg id={item.id} className="w-full h-full drop-shadow-[0_2px_0_rgba(74,46,27,0.18)]" />

            {/* Remove (Stow) X button in Decorate Mode */}
            {isSelected && (
              <button
                type="button"
                aria-label={t(lang, 'decorStoreTag')}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  soundEngine.playTap();
                  onRemoveDecor(item.id);
                }}
                className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-[#E85D4A] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] text-[#FFFDF5] flex items-center justify-center cursor-pointer hover:bg-[#D44835]"
              >
                <X className="w-3.5 h-3.5" strokeWidth={3} />
              </button>
            )}
          </div>
        );
      })}

      {/* 4. ROAMING CRITTERS ON THE WOOD FLOOR (z-index sorted by Y) */}
      {actors.map((actor) => {
        const isMain = actor.id === save.activeCompanionId;
        const size = isMain ? 118 : 88;
        const accessoryId: AccessoryId = actor.id === 'momo' ? save.equippedAccessoryId : 'none';
        const reaction = reactions[actor.id] ?? 'idle';
        const walkHop = actor.mode === 'walking' ? -Math.abs(Math.sin(actor.bobPhase)) * 5 : 0;
        const zIndex = Math.round(actor.y * 10);

        return (
          <div
            key={actor.id}
            style={{
              left: `${actor.x}%`,
              top: `${actor.y}%`,
              zIndex,
              transform: `translate(-50%, -80%) translateY(${walkHop.toFixed(1)}px)`,
            }}
            className={`absolute transition-opacity duration-200 ${
              isDecorating ? 'pointer-events-none opacity-65' : ''
            }`}
          >
            {/* Zzz Nap Bubble */}
            {actor.mode === 'napping' && !isDecorating && (
              <motion.span
                animate={{opacity: [0.35, 1, 0.35], y: [0, -7, -13]}}
                transition={{duration: 2.2, repeat: Infinity}}
                className="absolute -top-3 right-1 font-display text-[11px] font-bold text-[#4A2E1B] bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-lg px-1.5 py-0.5 pointer-events-none z-20"
              >
                Zzz
              </motion.span>
            )}

            {/* Heart Pop on Tap */}
            <AnimatePresence>
              {heartPop === actor.id && (
                <motion.span
                  initial={{scale: 0.4, y: 0, opacity: 1}}
                  animate={{scale: 1.3, y: -28, opacity: 0}}
                  exit={{opacity: 0}}
                  className="absolute -top-4 left-1/2 -translate-x-1/2 text-lg pointer-events-none z-20"
                >
                  ❤️
                </motion.span>
              )}
            </AnimatePresence>

            <div
              style={{
                transform: actor.facingRight ? 'scaleX(1)' : 'scaleX(-1)',
              }}
            >
              <CritterPuppet
                id={actor.id}
                reaction={reaction}
                accessoryId={accessoryId}
                size={size}
                onTap={() => handleTapActor(actor.id)}
              />
            </div>
          </div>
        );
      })}

    </div>
  );
};
