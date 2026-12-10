import React, {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {X} from 'lucide-react';
import {CRITTERS, getCritterById} from '../data/creatures';
import {clampDecorCoords, getDecorItemById} from '../data/decorItems';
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
import {DecorItemSvg} from './DecorItemSvg';
import {RoamingCritter, RoamingCritterHeart} from './RoamingCritter';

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

interface InitialActorConfig {
  id: CritterId;
  x: number;
  y: number;
  facingRight: boolean;
  mode: 'idle' | 'napping';
  staggerMs: number;
}

interface ActorCoordSlot {
  x: number;
  y: number;
  claimedDecorId: DecorItemId | null;
}

const EMPTY_HEARTS: RoamingCritterHeart[] = [];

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

function pickInitialActorConfigs(
  activeCompanionId: CritterId,
  unlockedOtherIds: CritterId[]
): InitialActorConfig[] {
  const allIds: CritterId[] = [activeCompanionId, ...unlockedOtherIds.slice(0, 3)];
  const presets = [
    {x: 52, y: 76},
    {x: 24, y: 81},
    {x: 78, y: 72},
    {x: 38, y: 67},
  ];
  return allIds.map((id, i) => {
    const pos = presets[i] ?? {
      x: 20 + ((i * 21) % 60),
      y: 66 + ((i * 9) % 24),
    };
    return {
      id,
      x: pos.x,
      y: pos.y,
      facingRight: i % 2 === 0,
      mode: i === 1 ? 'napping' : 'idle',
      staggerMs: i * 950,
    };
  });
}

interface LoftRoomBackdropProps {
  winTheme: {sky: string; hillBack: string; hillFront: string; isNight?: boolean; wallTint?: string};
  isDark: boolean;
  isDecorating: boolean;
  draggingZone: DecorZone | null;
  lang: Language;
}

const LoftRoomBackdrop: React.FC<LoftRoomBackdropProps> = React.memo(
  ({winTheme, isDark, isDecorating, draggingZone, lang}) => {
    const showNightWindow = isDark || Boolean(winTheme.isNight);
    const skyFill = isDark ? '#1A2438' : winTheme.sky;
    const hillBackFill = isDark ? '#1E2E26' : winTheme.hillBack;
    const hillFrontFill = isDark ? '#18251F' : winTheme.hillFront;

    return (
      <>
      {/* 1. UPPER 42%: WARM STRIPED WALL + BUILT-IN SUNNY/NIGHT WINDOW */}
      <div
        className="absolute inset-x-0 top-0 h-[42%] overflow-hidden"
        style={{
          backgroundColor: isDark ? '#261F1A' : winTheme.wallTint ?? '#FFF8E7',
          backgroundImage:
            'repeating-linear-gradient(90deg, var(--loft-wall-a) 0px, var(--loft-wall-a) 26px, var(--loft-wall-b) 26px, var(--loft-wall-b) 52px)',
        }}
      >
        {/* Built-in Vector Window */}
        <div className="absolute left-[18%] sm:left-[22%] top-[14%] w-[108px] h-[94px] sm:w-[132px] sm:h-[112px] pointer-events-none">
          <svg viewBox="0 0 140 124" className="w-full h-full overflow-visible" aria-hidden="true">
            <polygon points="16,104 124,104 172,225 46,225" fill="#FFFDF5" opacity={isDark ? 0.06 : 0.22} />
            <rect
              x="8"
              y="6"
              width="124"
              height="98"
              rx="12"
              fill={skyFill}
              stroke="#4A2E1B"
              strokeWidth="4.5"
            />
            {showNightWindow ? (
              <>
                <circle cx="96" cy="30" r="13" fill="#FDE047" stroke="#4A2E1B" strokeWidth="2.5" />
                <circle cx="102" cy="26" r="10" fill={skyFill} />
                <circle cx="34" cy="26" r="2.2" fill="#FFFDF5" />
                <circle cx="56" cy="20" r="1.8" fill="#FDE047" />
                <circle cx="46" cy="40" r="1.6" fill="#FFFDF5" />
                <circle cx="114" cy="44" r="1.7" fill="#FDE047" />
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
            <path d="M10 78 Q55 58 95 76 T130 72 L130 102 L10 102 Z" fill={hillBackFill} />
            <path d="M10 86 Q62 72 130 85 L130 102 L10 102 Z" fill={hillFrontFill} />
            <line x1="70" y1="6" x2="70" y2="104" stroke="#4A2E1B" strokeWidth="4" />
            <line x1="8" y1="54" x2="132" y2="54" stroke="#4A2E1B" strokeWidth="4" />
            <rect
              x="1"
              y="99"
              width="138"
              height="14"
              rx="5"
              fill={isDark ? '#5C4433' : '#E8C59E'}
              stroke="#4A2E1B"
              strokeWidth="4"
            />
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
        className="absolute inset-x-0 top-[42%] -translate-y-1/2 h-3.5 border-y-[3px] border-[#4A2E1B] z-10 pointer-events-none"
        style={{backgroundColor: 'var(--loft-baseboard)'}}
      />

      {/* 2. LOWER 58%: FULL-WIDTH WARM HONEY / COZY NIGHT WOOD FLOOR */}
      <div
        className="absolute inset-x-0 top-[42%] bottom-0 overflow-hidden"
        style={{
          backgroundColor: 'var(--loft-floor-base)',
          backgroundImage: `
            repeating-linear-gradient(
              180deg,
              var(--loft-floor-a) 0px,
              var(--loft-floor-a) 27px,
              var(--loft-floor-b) 27px,
              var(--loft-floor-b) 54px,
              var(--loft-floor-c) 54px,
              var(--loft-floor-c) 81px
            ),
            repeating-linear-gradient(
              180deg,
              transparent 0px,
              transparent 25.5px,
              var(--loft-floor-grain) 25.5px,
              var(--loft-floor-grain) 27px
            )
          `,
        }}
      >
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

        {isDecorating && draggingZone === 'floor' && (
          <div className="absolute inset-2 rounded-2xl border-[3px] border-dashed border-[#E87A3E] bg-[#FFF4CC]/35 pointer-events-none flex items-start justify-center pt-2 z-30">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E87A3E] text-[#FFFDF5] text-[10px] font-bold border-2 border-[#4A2E1B]">
              {t(lang, 'decorFloorZone')}
            </span>
          </div>
        )}
      </div>
    </>
    );
  }
);

LoftRoomBackdrop.displayName = 'LoftRoomBackdrop';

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

  const [roomSize, setRoomSize] = useState<{width: number; height: number}>({width: 0, height: 0});
  const [draggingZone, setDraggingZone] = useState<DecorZone | null>(null);
  const [reactions, setReactions] = useState<Partial<Record<CritterId, ReactionType>>>({});
  const [heartPops, setHeartPops] = useState<Array<{id: number; critterId: CritterId}>>([]);
  const [tapBounceSeq, setTapBounceSeq] = useState<Partial<Record<CritterId, number>>>({});
  const [enticeCmd, setEnticeCmd] = useState<{
    targetId: CritterId;
    seq: number;
    x: number;
    y: number;
  } | null>(null);
  const heartIdRef = useRef(0);
  const enticeSeqRef = useRef(0);

  // Shared non-reactive registry of each critter's target position & claimed decor item
  const actorCoordsRef = useRef<Partial<Record<CritterId, ActorCoordSlot>>>({});
  const favItemsRef = useRef<Array<{id: DecorItemId; x: number; y: number}>>([]);

  const winTheme = WINDOW_THEMES[save.homeBackgroundId] ?? WINDOW_THEMES.grove_default;

  // Measure room dimensions for GPU pixel-space translate3d positioning
  useLayoutEffect(() => {
    const el = roomRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setRoomSize((prev) =>
        Math.abs(prev.width - rect.width) < 0.5 && Math.abs(prev.height - rect.height) < 0.5
          ? prev
          : {width: rect.width, height: rect.height}
      );
    };
    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Stable list of critters in the loft
  const critterKey = useMemo(() => {
    const unlocked = CRITTERS.filter(
      (c) => c.id !== save.activeCompanionId && save.critters[c.id]?.unlocked
    )
      .map((c) => c.id)
      .join(',');
    return `${save.activeCompanionId}|${unlocked}`;
  }, [save.activeCompanionId, save.critters]);

  const actorConfigs = useMemo(() => {
    const unlockedOthers = CRITTERS.filter(
      (c) => c.id !== save.activeCompanionId && save.critters[c.id]?.unlocked
    ).map((c) => c.id);
    const configs = pickInitialActorConfigs(save.activeCompanionId, unlockedOthers);
    const nextMap: Partial<Record<CritterId, ActorCoordSlot>> = {};
    for (const c of configs) {
      nextMap[c.id] = actorCoordsRef.current[c.id] ?? {
        x: c.x,
        y: c.y,
        claimedDecorId: null,
      };
    }
    actorCoordsRef.current = nextMap;
    return configs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [critterKey]);

  const favItems = useMemo(
    () =>
      save.placedDecor
        .filter((p) => getDecorItemById(p.id).isPetFavorite)
        .map((p) => ({id: p.id, x: p.x, y: p.y})),
    [save.placedDecor]
  );
  favItemsRef.current = favItems;

  // Anti-overlap & max-1-pet-per-decor destination picker (zero parent state re-render)
  const claimNextDestination = useCallback(
    (id: CritterId, minY: number, maxY: number): {x: number; y: number; nearFavorite: boolean} => {
      const entries = Object.entries(actorCoordsRef.current) as Array<
        [CritterId, ActorCoordSlot | undefined]
      >;
      const others = entries.filter(([oid, slot]) => oid !== id && slot);
      const claimedByOthers = new Set(
        others.map(([, slot]) => slot?.claimedDecorId).filter(Boolean) as DecorItemId[]
      );

      const minSepDist = (cx: number, cy: number) => {
        if (others.length === 0) return 999;
        let minD = Infinity;
        for (const [, slot] of others) {
          if (!slot) continue;
          const d = Math.hypot(cx - slot.x, (cy - slot.y) * 1.45);
          if (d < minD) minD = d;
        }
        return minD;
      };

      const MIN_SPACING = 22;

      // 1. Prefer an unclaimed pet-favorite decor item (rug/cushion/box) so at most 1 pet visits it
      const availableFavs = favItemsRef.current.filter((f) => !claimedByOthers.has(f.id));
      if (availableFavs.length > 0 && Math.random() < 0.65) {
        const chosen = availableFavs[Math.floor(Math.random() * availableFavs.length)];
        const fx = Math.min(86, Math.max(14, chosen.x + (Math.random() * 6 - 3)));
        const fy = Math.min(maxY, Math.max(minY, chosen.y + 3));
        if (minSepDist(fx, fy) >= MIN_SPACING) {
          actorCoordsRef.current[id] = {x: fx, y: fy, claimedDecorId: chosen.id};
          return {x: fx, y: fy, nearFavorite: true};
        }
      }

      // 2. Otherwise sample random floor spots enforcing minimum spacing from all other pets
      let bestSpot = {x: 16 + Math.random() * 68, y: minY + Math.random() * (maxY - minY)};
      let bestMinDist = -1;

      for (let attempt = 0; attempt < 26; attempt++) {
        const cx = 14 + Math.random() * 72;
        const cy = minY + Math.random() * (maxY - minY);
        const sep = minSepDist(cx, cy);
        if (sep >= MIN_SPACING) {
          actorCoordsRef.current[id] = {x: cx, y: cy, claimedDecorId: null};
          return {x: cx, y: cy, nearFavorite: false};
        }
        if (sep > bestMinDist) {
          bestMinDist = sep;
          bestSpot = {x: cx, y: cy};
        }
      }

      actorCoordsRef.current[id] = {x: bestSpot.x, y: bestSpot.y, claimedDecorId: null};
      return {x: bestSpot.x, y: bestSpot.y, nearFavorite: false};
    },
    []
  );

  // When a rug/cushion/box is newly placed or moved, entice one critter to visit it
  const prevFavSigRef = useRef<string>('');
  useEffect(() => {
    const favs = save.placedDecor.filter((p) => getDecorItemById(p.id).isPetFavorite);
    const sig = favs.map((f) => `${f.id}:${Math.round(f.x)},${Math.round(f.y)}`).join('|');
    if (prevFavSigRef.current && sig !== prevFavSigRef.current && favs.length > 0 && !isDecorating) {
      const targetFav = favs[favs.length - 1];
      const chosenActor = actorConfigs[actorConfigs.length > 1 ? 1 : 0];
      if (chosenActor) {
        const destX = Math.min(86, Math.max(14, targetFav.x + (Math.random() * 6 - 3)));
        const destY = Math.min(92, Math.max(60, targetFav.y + 3));
        actorCoordsRef.current[chosenActor.id] = {
          x: destX,
          y: destY,
          claimedDecorId: targetFav.id,
        };
        enticeSeqRef.current += 1;
        setEnticeCmd({
          targetId: chosenActor.id,
          seq: enticeSeqRef.current,
          x: destX,
          y: destY,
        });
      }
    }
    prevFavSigRef.current = sig;
  }, [save.placedDecor, isDecorating, actorConfigs]);

  const heartsByCritter = useMemo(() => {
    const map: Partial<Record<CritterId, RoamingCritterHeart[]>> = {};
    for (const h of heartPops) {
      const list = map[h.critterId] ?? [];
      list.push({id: h.id});
      map[h.critterId] = list;
    }
    return map;
  }, [heartPops]);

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

      setReactions((prev) => ({...prev, [cid]: chosen?.type ?? 'happy'}));
      setTapBounceSeq((prev) => ({...prev, [cid]: (prev[cid] ?? 0) + 1}));
      heartIdRef.current += 1;
      const hid = heartIdRef.current;
      setHeartPops((prev) => [...prev.slice(-6), {id: hid, critterId: cid}]);
      onSpeechChange?.(quote);
      onTapCritter(cid);

      window.setTimeout(() => {
        setHeartPops((prev) => prev.filter((p) => p.id !== hid));
      }, 950);
      window.setTimeout(() => {
        setReactions((prev) => ({...prev, [cid]: 'idle'}));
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
      className="relative w-full h-full overflow-hidden select-none isolate z-0"
    >
      <LoftRoomBackdrop
        winTheme={winTheme}
        isDark={save.theme === 'dark'}
        isDecorating={isDecorating}
        draggingZone={draggingZone}
        lang={lang}
      />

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
              : Math.round(item.y);

        return (
          <div
            key={item.id}
            data-testid={`placed-decor-${item.id}`}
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
            <DecorItemSvg
              id={item.id}
              className="w-full h-full drop-shadow-[0_2px_0_rgba(74,46,27,0.18)]"
            />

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

      {/* 4. ROAMING CRITTERS ON THE WOOD FLOOR (GPU translate3d, React.memo per critter) */}
      {roomSize.width > 0 &&
        roomSize.height > 0 &&
        actorConfigs.map((cfg) => {
          const isMain = cfg.id === save.activeCompanionId;
          const size = isMain ? 118 : 88;
          const accessoryId: AccessoryId = cfg.id === 'momo' ? save.equippedAccessoryId : 'none';
          const enticeForThis =
            enticeCmd && enticeCmd.targetId === cfg.id
              ? {seq: enticeCmd.seq, x: enticeCmd.x, y: enticeCmd.y}
              : null;

          return (
            <RoamingCritter
              key={cfg.id}
              id={cfg.id}
              initialX={cfg.x}
              initialY={cfg.y}
              initialFacingRight={cfg.facingRight}
              initialMode={cfg.mode}
              staggerMs={cfg.staggerMs}
              roomWidth={roomSize.width}
              roomHeight={roomSize.height}
              size={size}
              accessoryId={accessoryId}
              isDecorating={isDecorating}
              reaction={reactions[cfg.id] ?? 'idle'}
              bounceSeq={tapBounceSeq[cfg.id] ?? 0}
              hearts={heartsByCritter[cfg.id] ?? EMPTY_HEARTS}
              claimNextDestination={claimNextDestination}
              enticeTarget={enticeForThis}
              onTap={handleTapActor}
            />
          );
        })}
    </div>
  );
};
