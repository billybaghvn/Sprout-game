import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Award,
  Check,
  Coins,
  Eye,
  EyeOff,
  Heart,
  Home,
  Infinity as InfinityIcon,
  Lock,
  Map,
  Package,
  Palette,
  Play,
  Settings,
  ShoppingBag,
  Star,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {CRITTERS} from '../data/creatures';
import {
  calculateCozyScore,
  COZY_GOAL,
  DECOR_ITEMS,
  getActiveLoftWish,
  getDecorItemById,
} from '../data/decorItems';
import {t} from '../data/i18n';
import {LEVELS} from '../data/levels';
import {CritterId, DecorItemId, DecorZone, PlayerSaveData} from '../types/game';
import {soundEngine} from '../utils/audio';
import {
  getEffectiveLobbyCritters,
  getHighestCompletedLevel,
  getTotalStars,
  MAX_LOBBY_CRITTERS,
} from '../utils/storage';
import {COZY_MILESTONES} from './CozyMilestonesModal';
import {CritterPuppet} from './CritterPuppet';
import {DecorItemSvg} from './DecorItemSvg';
import {LoftRoomScene} from './LoftRoomScene';
import {MiniMusicPlayer} from './MiniMusicPlayer';

interface HomeScreenProps {
  save: PlayerSaveData;
  showMusicPopover: boolean;
  onToggleMusicPopover: () => void;
  onCloseMusicPopover: () => void;
  pendingCoinBurst?: number | null;
  onConsumePendingCoinBurst?: (walletRect: {x: number; y: number}) => void;
  onPlayNextLevel: (levelId: number) => void;
  onPlayEndless: () => void;
  onOpenSanctuary: () => void;
  onOpenLevels: () => void;
  onOpenQuests: () => void;
  onOpenShop: () => void;
  onOpenShopForDecor?: (decorId: DecorItemId) => void;
  wishCelebrationSeq?: number;
  onOpenChest: () => void;
  onOpenAccount: () => void;
  onOpenCozyMilestones: () => void;
  onOpenMusicBox: () => void;
  onToggleMusic: () => void;
  onNextBgmTrack: () => void;
  onToggleSound: () => void;
  onCritterTapped: (id: CritterId) => void;
  onToggleLobbyCritter?: (id: CritterId) => {added: boolean; limitReached?: boolean; isMain?: boolean};
  onSelectHomeCompanion?: (id: CritterId) => void;
  onPlaceDecor: (id: DecorItemId) => void;
  onMoveDecor: (id: DecorItemId, x: number, y: number) => void;
  onRemoveDecor: (id: DecorItemId) => void;
  onBuyDecor: (id: DecorItemId, price: number) => boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  save,
  showMusicPopover,
  onToggleMusicPopover,
  onCloseMusicPopover,
  pendingCoinBurst,
  onConsumePendingCoinBurst,
  onPlayNextLevel,
  onPlayEndless,
  onOpenSanctuary,
  onOpenLevels,
  onOpenQuests,
  onOpenShop,
  onOpenShopForDecor,
  wishCelebrationSeq = 0,
  onOpenChest,
  onOpenAccount,
  onOpenCozyMilestones,
  onOpenMusicBox,
  onToggleMusic,
  onNextBgmTrack,
  onToggleSound,
  onCritterTapped,
  onToggleLobbyCritter,
  onSelectHomeCompanion,
  onPlaceDecor,
  onMoveDecor,
  onRemoveDecor,
  onBuyDecor,
}) => {
  const lang = save.language;
  const coinWalletRef = useRef<HTMLSpanElement | null>(null);
  const [speech, setSpeech] = useState<string | null>(null);
  const [isDecorating, setIsDecorating] = useState(false);
  const [selectedDecorId, setSelectedDecorId] = useState<DecorItemId | null>(null);
  const [decorFilter, setDecorFilter] = useState<'all' | DecorZone>('all');
  const [decorToast, setDecorToast] = useState<string | null>(null);
  const [wishToast, setWishToast] = useState<string | null>(null);
  const [showWishHearts, setShowWishHearts] = useState(false);
  const prevWishSeqRef = useRef(wishCelebrationSeq);
  const [hasSeenLv1UnlockHint, setHasSeenLv1UnlockHint] = useState(false);
  const [showLoftGuestsModal, setShowLoftGuestsModal] = useState(false);
  const [guestsToast, setGuestsToast] = useState<string | null>(null);

  const activeWish = useMemo(() => getActiveLoftWish(save), [save]);
  const effectiveLobbyCritters = useMemo(() => getEffectiveLobbyCritters(save), [save]);
  const unlockedCritterCount = useMemo(
    () => CRITTERS.filter((c) => save.critters[c.id]?.unlocked).length,
    [save.critters]
  );
  const showLoftGuestsBtn = unlockedCritterCount >= 2 && Boolean(onToggleLobbyCritter);

  const clearedCount = useMemo(
    () => Object.values(save.levels).filter((l) => l.completed).length,
    [save.levels]
  );
  const showShopAndDecor = clearedCount >= 1;
  const showSanctuary = clearedCount >= 2;
  const showQuestsAndChest = clearedCount >= 3;
  const showEndless = clearedCount >= 5;
  const showLv1UnlockBadge = clearedCount === 1 && !hasSeenLv1UnlockHint;
  const litLanterns = Math.min(save.winStreak ?? 0, 3);

  const highestCleared = getHighestCompletedLevel(save);
  const nextLevelId = Math.min(LEVELS.length, highestCleared + 1);
  const totalStars = getTotalStars(save);
  const cozyScore = useMemo(() => calculateCozyScore(save.placedDecor), [save.placedDecor]);
  const cozyPct = Math.min(100, Math.round((cozyScore / COZY_GOAL) * 100));
  const claimableCozyCount = useMemo(
    () =>
      COZY_MILESTONES.filter(
        (m) => cozyScore >= m.points && !save.claimedCozyMilestones.includes(m.points)
      ).length,
    [cozyScore, save.claimedCozyMilestones]
  );

  useEffect(() => {
    if (!pendingCoinBurst || !onConsumePendingCoinBurst) return;
    const timer = window.setTimeout(() => {
      const rect = coinWalletRef.current?.getBoundingClientRect();
      const target = rect
        ? {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2}
        : {x: 42, y: 26};
      onConsumePendingCoinBurst(target);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [pendingCoinBurst, onConsumePendingCoinBurst]);

  const claimableQuests = save.dailyQuests.filter(
    (q) => !q.claimed && q.progress >= q.target
  ).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isDecorating) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPlayNextLevel(nextLevelId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDecorating, nextLevelId, onPlayNextLevel]);

  useEffect(() => {
    if (!speech) return;
    const timer = window.setTimeout(() => setSpeech(null), 3000);
    return () => window.clearTimeout(timer);
  }, [speech]);

  useEffect(() => {
    if (!decorToast) return;
    const timer = window.setTimeout(() => setDecorToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [decorToast]);

  useEffect(() => {
    if (!guestsToast) return;
    const timer = window.setTimeout(() => setGuestsToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [guestsToast]);

  useEffect(() => {
    if (wishCelebrationSeq <= prevWishSeqRef.current) return;
    prevWishSeqRef.current = wishCelebrationSeq;
    setShowWishHearts(true);
    setWishToast(t(lang, 'wishFulfilledToast'));
    const heartTimer = window.setTimeout(() => setShowWishHearts(false), 1250);
    const toastTimer = window.setTimeout(() => setWishToast(null), 2600);
    return () => {
      window.clearTimeout(heartTimer);
      window.clearTimeout(toastTimer);
    };
  }, [lang, wishCelebrationSeq]);

  const sortedDecorList = useMemo(() => {
    return DECOR_ITEMS.filter((d) => decorFilter === 'all' || d.zone === decorFilter).sort(
      (a, b) => {
        const aOwned = save.ownedDecor.includes(a.id) ? 0 : 1;
        const bOwned = save.ownedDecor.includes(b.id) ? 0 : 1;
        return aOwned - bOwned;
      }
    );
  }, [decorFilter, save.ownedDecor]);

  const handleTrayItemClick = (id: DecorItemId) => {
    const def = getDecorItemById(id);
    const owned = save.ownedDecor.includes(id);
    const isPlaced = save.placedDecor.some((p) => p.id === id);

    if (!owned) {
      const ok = onBuyDecor(id, def.price);
      if (!ok) {
        soundEngine.playInvalidSwap();
        setDecorToast(t(lang, 'notEnoughCoins'));
        return;
      }
      soundEngine.playSpecialCreate();
      onPlaceDecor(id);
      setSelectedDecorId(id);
      return;
    }

    soundEngine.playTap();
    if (!isPlaced) {
      onPlaceDecor(id);
      setSelectedDecorId(id);
    } else if (selectedDecorId === id) {
      onRemoveDecor(id);
      setSelectedDecorId(null);
    } else {
      setSelectedDecorId(id);
    }
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden flex flex-col bg-[#FFF8E7] text-[#4A2E1B]">
      {/* TOP HEADER BAR: [Coins + Stars] | [Sprout Match + Cozy X/300] | [Audio + Settings] */}
      <header
        className="relative z-30 shrink-0 w-full bg-[#FFF8E7] border-b-[3px] border-[#4A2E1B] px-1.5 sm:px-5 pb-2 flex items-center justify-between gap-1 sm:gap-2"
        style={{paddingTop: 'max(10px, env(safe-area-inset-top))'}}
      >
        {/* Left: Dew Coins & Stars */}
        <div className="flex items-center gap-1 shrink-0">
          <span
            ref={coinWalletRef}
            className="inline-flex items-center gap-0.5 sm:gap-1 bg-[#FDE8E1] border-2 border-[#4A2E1B] rounded-lg px-1.5 sm:px-2.5 py-1 text-[10.5px] sm:text-xs font-mono-num font-extrabold leading-none"
          >
            <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
            <span>{save.dewCoins}</span>
          </span>
          <span className="inline-flex items-center gap-0.5 sm:gap-1 bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-lg px-1.5 sm:px-2.5 py-1 text-[10.5px] sm:text-xs font-mono-num font-extrabold leading-none">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-[#FDE047] text-[#4A2E1B] shrink-0" strokeWidth={2.2} />
            <span>{totalStars}</span>
          </span>
        </div>

        {/* Center: Sprout Match + Cozy Progress */}
        <div className="flex-1 min-w-0 flex flex-col items-center justify-center px-0.5 sm:px-1">
          <div className="flex items-center justify-center gap-1 sm:gap-1.5">
            <svg viewBox="0 0 40 40" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" fill="none" aria-hidden="true">
              <path d="M20 9 Q20.5 5.5 21.2 4" stroke="#4A2E1B" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M20.3 6.5 Q24.5 2.5 28 4.8 Q25 8.5 20.3 6.5 Z" fill="#63C76A" stroke="#4A2E1B" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M20 7 Q16 3.5 13 5.8 Q15.8 8.8 20 7 Z" fill="#4CAF50" stroke="#4A2E1B" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M10.5 19.5 L7.5 9.5 L16.5 14.5 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.1" strokeLinejoin="round" />
              <path d="M29.5 19.5 L32.5 9.5 L23.5 14.5 Z" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.1" strokeLinejoin="round" />
              <ellipse cx="20" cy="24" rx="11.5" ry="9.5" fill="#E87A3E" stroke="#4A2E1B" strokeWidth="2.1" />
              <path d="M9.4 25.2 Q20 33.8 30.6 25.2 Q28 32.4 20 33.2 Q12 32.4 9.4 25.2 Z" fill="#FCECD4" />
              <path d="M10.2 17.5 C11 12.5 15.2 10.5 20 10.5 C24.8 10.5 29 12.5 29.8 17.5 C25.6 15.4 14.4 15.4 10.2 17.5 Z" fill="#8B532D" stroke="#4A2E1B" strokeWidth="1.9" strokeLinejoin="round" />
              <ellipse cx="20" cy="25.8" rx="1.6" ry="1.15" fill="#4A2E1B" />
              <path d="M13.5 23.2 Q15.3 21.1 17.1 23.2" stroke="#4A2E1B" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M22.9 23.2 Q24.7 21.1 26.5 23.2" stroke="#4A2E1B" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
            <h1 className="cozy-title-stroke whitespace-nowrap text-[14px] sm:text-xl font-extrabold tracking-tight">
              {t(lang, 'sproutLoft')}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onOpenCozyMilestones();
            }}
            aria-label={t(lang, 'cozyMilestonesTitle')}
            className="relative w-full max-w-[114px] sm:max-w-[190px] h-4 sm:h-4.5 rounded-full bg-[#F5ECD3] border-2 border-[#4A2E1B] overflow-visible mt-0.5 cursor-pointer hover:brightness-95 active:scale-[0.98] transition-transform"
          >
            <div className="relative w-full h-full rounded-full overflow-hidden">
              <div
                className="h-full w-full rounded-full bg-gradient-to-r from-[#FDE047] to-[#E87A3E] transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(${cozyPct - 100}%, 0, 0) translateZ(0)`,
                  willChange: 'transform',
                }}
              />
              <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[9px] sm:text-[9.5px] font-extrabold text-[#4A2E1B] leading-none">
                {t(lang, 'cozyLabel')} {cozyScore}{' '}
                {cozyScore >= COZY_GOAL ? '· MAX' : `/ ${COZY_GOAL}`}
              </span>
            </div>
            {claimableCozyCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#E85D4A] border-2 border-[#4A2E1B] text-[#FFFDF5] font-mono-num text-[9px] font-bold flex items-center justify-center animate-bounce">
                {claimableCozyCount}
              </span>
            )}
          </button>
        </div>

        {/* Right: Music, Audio & Settings */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {!isDecorating && (
            <MiniMusicPlayer
              language={lang}
              bgmTrack={save.bgmTrack}
              musicEnabled={save.musicEnabled}
              isOpen={showMusicPopover}
              onToggleOpen={onToggleMusicPopover}
              onClose={onCloseMusicPopover}
              onToggleMusic={onToggleMusic}
              onNextTrack={onNextBgmTrack}
              onOpenMusicBox={onOpenMusicBox}
            />
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={t(lang, 'soundLabel')}
            className="cozy-btn-sm w-8 h-8 sm:w-11 sm:h-11 min-h-[34px] min-w-[34px] sm:min-h-[44px] sm:min-w-[44px] bg-[var(--cozy-card)] text-[var(--cozy-ink)] flex items-center justify-center hover:bg-[var(--cozy-card-butter)] cursor-pointer"
          >
            {save.soundEnabled ? (
              <Volume2 className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[#4CAF50]" strokeWidth={2.6} />
            ) : (
              <VolumeX className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[var(--cozy-ink-soft)]" strokeWidth={2.6} />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={t(lang, 'accountBackup')}
            className="cozy-btn-sm w-8 h-8 sm:w-11 sm:h-11 min-h-[34px] min-w-[34px] sm:min-h-[44px] sm:min-w-[44px] bg-[var(--cozy-modal-header)] text-[var(--cozy-ink)] flex items-center justify-center hover:brightness-95 cursor-pointer"
          >
            <Settings className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-[var(--cozy-ink)]" strokeWidth={2.6} />
          </button>
        </div>
      </header>

      {/* EXPANSIVE 2-PLANE LOFT ROOM (42% Wall + 58% Wood Floor) — isolated stacking context */}
      <main className="relative z-0 isolate flex-1 min-h-0 w-full overflow-hidden">
        <LoftRoomScene
          save={save}
          isDecorating={isDecorating}
          selectedDecorId={selectedDecorId}
          onSelectDecor={setSelectedDecorId}
          onMoveDecor={onMoveDecor}
          onRemoveDecor={onRemoveDecor}
          onTapCritter={onCritterTapped}
          onSpeechChange={setSpeech}
        />

        {/* Single Compact Left Column: Quests (Lv3+), Crates (Lv3+), Endless (Lv5+), Loft Guests */}
        {!isDecorating && (showQuestsAndChest || showEndless || showLoftGuestsBtn) && (
          <div className="absolute left-3 sm:left-4 top-3 z-30 flex flex-col gap-2">
            {showQuestsAndChest && (
              <>
                <button
                  type="button"
                  data-testid="quests-btn"
                  onClick={onOpenQuests}
                  title={t(lang, 'dailyQuests')}
                  aria-label={t(lang, 'dailyQuests')}
                  className="relative cozy-btn-sm w-11 h-11 bg-[#FFFDF5]/95 hover:bg-[#E4F5E1] flex items-center justify-center cursor-pointer"
                >
                  <Award className="w-5 h-5 text-[#4CAF50]" strokeWidth={2.5} />
                  {claimableQuests > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 rounded-full bg-[#E85D4A] border-2 border-[#4A2E1B] text-[#FFFDF5] font-mono-num text-[9.5px] font-bold flex items-center justify-center">
                      {claimableQuests}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="chest-btn"
                  onClick={onOpenChest}
                  title={t(lang, 'cratesShort')}
                  aria-label={t(lang, 'acornChestTitle')}
                  className="relative cozy-btn-sm w-11 h-11 bg-[#FFF4CC]/95 hover:bg-[#FCE9A6] flex items-center justify-center cursor-pointer"
                >
                  <Package className="w-5 h-5 text-[#E87A3E]" strokeWidth={2.5} />
                  {save.chestsReady > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 rounded-full bg-[#4CAF50] border-2 border-[#4A2E1B] text-[#FFFDF5] font-mono-num text-[9.5px] font-bold flex items-center justify-center">
                      {save.chestsReady}
                    </span>
                  )}
                </button>
              </>
            )}

            {showEndless && (
              <button
                type="button"
                data-testid="endless-btn"
                onClick={onPlayEndless}
                title={t(lang, 'endlessMode')}
                aria-label={t(lang, 'endlessMode')}
                className="cozy-btn-sm w-11 h-11 bg-[#E4F5E1]/95 hover:bg-[#D1EDD0] flex items-center justify-center cursor-pointer"
              >
                <InfinityIcon className="w-5 h-5 text-[#4CAF50]" strokeWidth={2.6} />
              </button>
            )}

            {showLoftGuestsBtn && (
              <button
                type="button"
                data-testid="loft-guests-btn"
                onClick={() => {
                  soundEngine.playSheetOpen();
                  setShowLoftGuestsModal(true);
                }}
                title={t(lang, 'loftGuestsTitle')}
                aria-label={t(lang, 'loftGuestsTitle')}
                className="relative cozy-btn-sm w-11 h-11 bg-[#FDE8E1]/95 hover:bg-[#FBD7CB] flex items-center justify-center cursor-pointer"
              >
                <Users className="w-5 h-5 text-[#E87A3E]" strokeWidth={2.5} />
                <span className="absolute -bottom-1 -right-1.5 px-1 h-4 rounded-full bg-[#FFFDF5] border-2 border-[#4A2E1B] text-[#4A2E1B] font-mono-num text-[8.5px] font-extrabold flex items-center justify-center">
                  {effectiveLobbyCritters.length}/{MAX_LOBBY_CRITTERS}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Interactive Critter Wishlist Pill (above Cozy Lanterns, clear of window & Play CTA) */}
        {!isDecorating && activeWish && (() => {
          const wishItem = activeWish.item;
          const wishOwned = save.ownedDecor.includes(activeWish.itemId);
          const wishMissing = Math.max(0, wishItem.price - save.dewCoins);
          const isReadyToBuy = !wishOwned && wishMissing === 0;

          const pillBg = wishOwned
            ? 'bg-[var(--cozy-card-sky)]'
            : isReadyToBuy
              ? 'bg-[var(--cozy-card-butter)]'
              : 'bg-[var(--cozy-modal-bg)]/95';

          const handleWishClick = () => {
            soundEngine.playTap();
            setHasSeenLv1UnlockHint(true);
            if (wishOwned) {
              setSpeech(null);
              setDecorFilter('all');
              setSelectedDecorId(activeWish.itemId);
              setIsDecorating(true);
            } else if (isReadyToBuy) {
              if (onOpenShopForDecor) {
                onOpenShopForDecor(activeWish.itemId);
              } else {
                onOpenShop();
              }
            } else {
              onPlayNextLevel(nextLevelId);
            }
          };

          const label = wishOwned
            ? `${t(lang, 'wishPlacePrefix')} ${wishItem.name[lang]} ${t(lang, 'wishPlaceSuffix')}`
            : isReadyToBuy
              ? `${wishItem.name[lang]} · ${t(lang, 'wishReadyToBuy')}`
              : `${t(lang, 'wishWantsPrefix')} ${wishItem.name[lang]} · ${wishMissing} ${t(lang, 'wishMoreCoins')}`;

          return (
            <button
              type="button"
              data-testid="critter-wishlist-pill"
              onClick={handleWishClick}
              className={`absolute bottom-11 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100%-24px)] inline-flex items-center gap-1.5 rounded-full ${pillBg} border-2 border-[var(--cozy-border)] shadow-[0_2px_0_var(--cozy-border)] px-3 py-1 text-[11px] font-extrabold text-[var(--cozy-ink)] hover:brightness-95 active:scale-[0.98] transition-transform cursor-pointer`}
            >
              <Heart
                className={`w-3.5 h-3.5 shrink-0 ${
                  wishOwned || isReadyToBuy
                    ? 'fill-[#E85D4A] text-[var(--cozy-border)]'
                    : 'fill-[#F48B82] text-[var(--cozy-border)]'
                }`}
                strokeWidth={2.2}
              />
              <span className="truncate leading-tight">{label}</span>
            </button>
          );
        })()}

        {/* Wish Fulfilled Floating Hearts (GPU transform + opacity only) */}
        {showWishHearts && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 bottom-[28%] -translate-x-1/2 z-40 flex items-center gap-3"
          >
            {[0, 1, 2].map((idx) => (
              <Heart
                key={idx}
                className="w-6 h-6 fill-[#E85D4A] text-[#4A2E1B] animate-wish-heart"
                style={{animationDelay: `${idx * 110}ms`}}
                strokeWidth={2.2}
              />
            ))}
          </div>
        )}

        {/* Wish Fulfilled Reward Toast */}
        <AnimatePresence>
          {wishToast && (
            <motion.div
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0}}
              className="pointer-events-none absolute top-14 sm:top-3 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[var(--cozy-card-mint)] border-[2.5px] border-[var(--cozy-border)] shadow-[0_3px_0_var(--cozy-border)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--cozy-ink)] whitespace-nowrap inline-flex items-center gap-1.5"
            >
              <Heart className="w-3.5 h-3.5 fill-[#E85D4A] text-[var(--cozy-border)]" strokeWidth={2.2} />
              <span>{wishToast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Cozy Lanterns (Win Streak) Pill anchored above the Play CTA */}
        {!isDecorating && (
          <div
            aria-label={`${t(lang, 'cozyLanternsLabel')}: ${litLanterns}/3`}
            className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 rounded-full bg-[var(--cozy-modal-bg)]/95 border-2 border-[var(--cozy-border)] shadow-[0_2px_0_var(--cozy-border)] px-2.5 py-1"
          >
            {[0, 1, 2].map((idx) => {
              const lit = idx < litLanterns;
              return (
                <svg
                  key={idx}
                  viewBox="0 0 20 24"
                  className={`w-4 h-4.5 transition-transform duration-200 ${
                    lit ? 'scale-105 opacity-100' : 'scale-95 opacity-35'
                  }`}
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M7 3 H13" stroke="var(--cozy-border)" strokeWidth="2" strokeLinecap="round" />
                  <path d="M10 1 V3" stroke="var(--cozy-border)" strokeWidth="1.8" strokeLinecap="round" />
                  <rect
                    x="4.5"
                    y="4.5"
                    width="11"
                    height="14"
                    rx="4"
                    fill={lit ? '#FDE047' : 'var(--cozy-card)'}
                    stroke="var(--cozy-border)"
                    strokeWidth="2"
                  />
                  {lit && (
                    <path
                      d="M10 8 C11.8 10.2 12 13 10 14.5 C8 13 8.2 10.2 10 8 Z"
                      fill="#E87A3E"
                    />
                  )}
                  <path d="M7 20.5 H13" stroke="var(--cozy-border)" strokeWidth="2" strokeLinecap="round" />
                </svg>
              );
            })}
            <span className="text-[10px] font-extrabold text-[var(--cozy-ink)] leading-none pr-0.5">
              {t(lang, 'cozyLanternsLabel')}
            </span>
          </div>
        )}

        {/* Floating Speech Bubble on Pet Tap */}
        <AnimatePresence>
          {speech && !isDecorating && (
            <motion.div
              key={speech}
              initial={{opacity: 0, y: 8, scale: 0.92}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: -6, scale: 0.94}}
              transition={{duration: 0.16}}
              className="pointer-events-none absolute top-[35%] sm:top-[33%] left-1/2 -translate-x-1/2 z-40 max-w-[76%] sm:max-w-[54%] rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] text-[#4A2E1B] px-3.5 py-1.5 text-xs sm:text-sm font-bold text-center"
            >
              {speech}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Decorate Mode Insufficient Coins Toast */}
        <AnimatePresence>
          {decorToast && (
            <motion.div
              initial={{opacity: 0, y: 8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0}}
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-40 rounded-xl bg-[#FDE8E1] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] px-3.5 py-1.5 text-xs font-bold text-[#9A2E20] whitespace-nowrap"
            >
              {decorToast}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* BOTTOM AREA: Either 5-Button Dock OR Decorate Mode Tray */}
      {!isDecorating ? (
        <footer className="relative z-30 shrink-0 w-full bg-[#FFF8E7] border-t-[3px] border-[#4A2E1B]">
          <div
            className="mx-auto w-full max-w-[min(100vw,36rem)] box-border flex items-stretch gap-1.5 sm:gap-2"
            style={{
              padding: '8px 12px calc(12px + env(safe-area-inset-bottom, 12px)) 12px',
            }}
          >
            {/* 1. Shop (Unlocked after clearing Level 1) */}
            {showShopAndDecor && (
              <button
                type="button"
                data-testid="shop-btn"
                onClick={() => {
                  setHasSeenLv1UnlockHint(true);
                  onOpenShop();
                }}
                className="relative cozy-btn flex-[0_0_54px] sm:flex-[0_0_62px] min-h-[58px] bg-[#FFF4CC] hover:bg-[#FCE9A6] flex flex-col items-center justify-center px-1 py-1 cursor-pointer"
              >
                {showLv1UnlockBadge && (
                  <span className="absolute -top-2 -right-1 px-1.5 py-0.5 rounded-full bg-[#E85D4A] border-2 border-[#4A2E1B] text-[#FFFDF5] text-[8.5px] font-extrabold leading-none animate-bounce">
                    {t(lang, 'loftUnlockHint')}
                  </span>
                )}
                <ShoppingBag className="w-4.5 h-4.5 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
                <span className="text-[9px] sm:text-[10px] tracking-tight leading-tight font-bold text-[#4A2E1B] mt-1 whitespace-nowrap">
                  {t(lang, 'shop')}
                </span>
              </button>
            )}

            {/* 2. Decorate (Unlocked after clearing Level 1) */}
            {showShopAndDecor && (
              <button
                type="button"
                data-testid="decorate-btn"
                onClick={() => {
                  soundEngine.playTap();
                  setHasSeenLv1UnlockHint(true);
                  setSpeech(null);
                  setIsDecorating(true);
                }}
                className="relative cozy-btn flex-[0_0_54px] sm:flex-[0_0_62px] min-h-[58px] bg-[#E1F2FE] hover:bg-[#CBE7FB] flex flex-col items-center justify-center px-1 py-1 cursor-pointer"
              >
                {showLv1UnlockBadge && (
                  <span className="absolute -top-1.5 -right-1 w-3.5 h-3.5 rounded-full bg-[#E85D4A] border-2 border-[#4A2E1B] animate-bounce" />
                )}
                <Palette className="w-4.5 h-4.5 text-[#4A2E1B] shrink-0" strokeWidth={2.5} />
                <span className="text-[9px] sm:text-[10px] tracking-tight leading-tight font-bold text-[#4A2E1B] mt-1 whitespace-nowrap">
                  {t(lang, 'decorate')}
                </span>
              </button>
            )}

            {/* 3. Hero Center Play CTA (Pulses gently when clearedCount === 0) */}
            <button
              type="button"
              data-testid="play-btn"
              onClick={() => onPlayNextLevel(nextLevelId)}
              className={`cozy-btn flex-1 min-w-0 min-h-[58px] bg-[#E87A3E] text-[#FFFDF5] px-2 py-1.5 hover:bg-[#D6692F] flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer ${
                clearedCount === 0 ? 'animate-play-pulse' : ''
              }`}
            >
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] text-[#E87A3E] flex items-center justify-center shrink-0">
                <Play className="w-4 h-4 fill-current" strokeWidth={2.5} />
              </div>
              <div className="min-w-0 text-left leading-tight">
                <div className="font-display text-base sm:text-lg font-bold leading-none whitespace-nowrap">
                  {t(lang, 'playCta')}
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#FFF8E7] leading-tight mt-0.5 whitespace-nowrap">
                  Level {nextLevelId}
                </div>
              </div>
            </button>

            {/* 4. Sanctuary (Unlocked after clearing Level 2) */}
            {showSanctuary && (
              <button
                type="button"
                data-testid="sanctuary-btn"
                onClick={onOpenSanctuary}
                className="cozy-btn flex-[0_0_54px] sm:flex-[0_0_62px] min-h-[58px] bg-[#FDE8E1] hover:bg-[#FBD7CB] flex flex-col items-center justify-center px-1 py-1 cursor-pointer"
              >
                <Heart className="w-4.5 h-4.5 fill-[#F48B82] text-[#4A2E1B] shrink-0" strokeWidth={2.4} />
                <span className="text-[9px] sm:text-[10px] tracking-tight leading-tight font-bold text-[#4A2E1B] mt-1 whitespace-nowrap">
                  {t(lang, 'sanctuary')}
                </span>
              </button>
            )}

            {/* 5. Map / Levels */}
            <button
              type="button"
              onClick={onOpenLevels}
              className="cozy-btn flex-[0_0_54px] sm:flex-[0_0_62px] min-h-[58px] bg-[#E4F5E1] hover:bg-[#D1EDD0] flex flex-col items-center justify-center px-1 py-1 cursor-pointer"
            >
              <Map className="w-4.5 h-4.5 text-[#4CAF50] shrink-0" strokeWidth={2.5} />
              <span className="text-[9px] sm:text-[10px] tracking-tight leading-tight font-bold text-[#4A2E1B] mt-1 whitespace-nowrap">
                {t(lang, 'mapShort')}
              </span>
            </button>
          </div>
        </footer>
      ) : (
        <section
          className="relative z-30 shrink-0 w-full bg-[#FFF8E7] border-t-[3px] border-[#4A2E1B] px-3 pt-2"
          style={{paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 10px))'}}
        >
          <div className="mx-auto w-full max-w-[min(100vw,42rem)] space-y-1.5">
            {/* Tray Header: Filter Tabs + Done Button */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {(
                  [
                    {key: 'all', label: t(lang, 'decorFilterAll')},
                    {key: 'wall', label: t(lang, 'decorFilterWall')},
                    {key: 'floor', label: t(lang, 'decorFilterFloor')},
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      setDecorFilter(f.key);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold border-2 border-[#4A2E1B] cursor-pointer ${
                      decorFilter === f.key
                        ? 'bg-[#E87A3E] text-[#FFFDF5]'
                        : 'bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="decorate-done-btn"
                onClick={() => {
                  soundEngine.playSpecialCreate();
                  setSelectedDecorId(null);
                  setIsDecorating(false);
                }}
                className="cozy-btn-sm min-h-[32px] px-3.5 bg-[#4CAF50] hover:bg-[#3F9A43] text-[#FFFDF5] text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                <span>{t(lang, 'doneBtn')}</span>
              </button>
            </div>

            <p className="text-[10.5px] font-bold text-[#755038] leading-tight">
              {t(lang, 'decorHint')}
            </p>

            {/* Horizontal Scrollable Decor Inventory Strip */}
            <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
              {sortedDecorList.map((item) => {
                const owned = save.ownedDecor.includes(item.id);
                const placed = save.placedDecor.some((p) => p.id === item.id);
                const isSelected = selectedDecorId === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`decor-tray-${item.id}`}
                    onClick={() => handleTrayItemClick(item.id)}
                    className={`w-[92px] shrink-0 rounded-xl border-[2.5px] border-[#4A2E1B] p-1.5 flex flex-col items-center justify-between gap-1 cursor-pointer transition-transform active:scale-95 ${
                      isSelected
                        ? 'bg-[#FFF4CC] ring-2 ring-[#E87A3E]'
                        : placed
                          ? 'bg-[#E4F5E1]'
                          : owned
                            ? 'bg-[#FFFDF5]'
                            : 'bg-[#F5ECD3]'
                    }`}
                  >
                    <div className="w-10 h-10 flex items-center justify-center shrink-0">
                      <DecorItemSvg id={item.id} />
                    </div>
                    <div className="w-full min-h-[22px] flex items-center justify-center px-0.5">
                      <span className="text-[9.5px] font-bold text-[#4A2E1B] leading-[1.15] text-center truncate w-full block">
                        {item.name[lang]}
                      </span>
                    </div>
                    <div className="w-full flex items-center justify-between gap-1 text-[9.5px] font-mono-num font-extrabold">
                      <span className="text-[#E87A3E]">+{item.cozyPoints}</span>
                      {placed ? (
                        <span className="text-[#245A27] flex items-center gap-0.5">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      ) : owned ? (
                        <span className="text-[#755038] font-sans">{t(lang, 'decorStoreTag')}</span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 text-[#4A2E1B]">
                          <Coins className="w-2.5 h-2.5 text-[#E87A3E]" strokeWidth={2.5} />
                          {item.price}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Loft Guests Selector Modal */}
      <AnimatePresence>
        {showLoftGuestsModal && (
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            role="dialog"
            aria-modal="true"
            aria-label={t(lang, 'loftGuestsTitle')}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                soundEngine.playTap();
                setShowLoftGuestsModal(false);
              }
            }}
            className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center bg-[rgba(45,28,16,0.55)] sm:p-4"
          >
            <motion.div
              initial={{opacity: 0, y: 18, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 12, scale: 0.97}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              className="relative w-full sm:max-w-lg max-h-[86dvh] flex flex-col overflow-hidden rounded-t-[24px] sm:rounded-[24px] bg-[var(--cozy-modal-bg)] border-[3px] border-[var(--cozy-border)] text-[var(--cozy-ink)] shadow-[0_6px_0_var(--cozy-border)] pb-safe"
            >
              <div className="shrink-0 flex items-center justify-between gap-3 bg-[var(--cozy-modal-header)] border-b-[3px] border-[var(--cozy-border)] px-4 sm:px-5 py-3.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" strokeWidth={2.5} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-bold truncate text-[var(--cozy-ink)]">
                        {t(lang, 'loftGuestsTitle')}
                      </h2>
                      <span className="rounded-full bg-[#FFF4CC] border-2 border-[#4A2E1B] px-2 py-0.5 font-mono-num text-[11px] font-extrabold text-[#4A2E1B] shrink-0">
                        {effectiveLobbyCritters.length}/{MAX_LOBBY_CRITTERS}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-[var(--cozy-ink-soft)] truncate">
                      {t(lang, 'loftGuestsSubtitle')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    setShowLoftGuestsModal(false);
                  }}
                  aria-label={t(lang, 'closeBtn')}
                  className="cozy-btn-sm min-h-[42px] min-w-[42px] flex items-center justify-center bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC] cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" strokeWidth={2.6} />
                </button>
              </div>

              {guestsToast && (
                <div className="mx-4 mt-3 rounded-xl bg-[#FDE8E1] border-2 border-[#4A2E1B] px-3 py-2 text-xs font-bold text-[#9A2E20] text-center">
                  {guestsToast}
                </div>
              )}

              <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 grid grid-cols-2 gap-3">
                {CRITTERS.map((c) => {
                  const unlocked = Boolean(save.critters[c.id]?.unlocked);
                  const isMain = save.activeCompanionId === c.id;
                  const isInLoft = effectiveLobbyCritters.includes(c.id);

                  return (
                    <div
                      key={c.id}
                      data-testid={`loft-guest-card-${c.id}`}
                      className={`rounded-2xl border-[2.5px] border-[#4A2E1B] p-2.5 flex flex-col justify-between gap-2 ${
                        isInLoft
                          ? 'bg-[#E4F5E1] shadow-[0_3px_0_#4A2E1B]'
                          : unlocked
                            ? 'bg-[#FFFDF5] shadow-[0_3px_0_#4A2E1B]'
                            : 'bg-[#F5ECD3]/75 opacity-75'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-12 rounded-xl bg-[#FFF8E7] border-2 border-[#4A2E1B]/40 flex items-center justify-center shrink-0">
                          <CritterPuppet
                            id={c.id}
                            accessoryId={c.id === 'momo' ? save.equippedAccessoryId : 'none'}
                            size={44}
                            locked={!unlocked}
                            interactive={false}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-sm font-bold text-[#4A2E1B] truncate">
                            {c.name[lang]}
                          </div>
                          <div className="text-[10px] font-bold text-[#755038] truncate">
                            {isMain
                              ? t(lang, 'sanctuaryActiveBadge')
                              : unlocked
                                ? isInLoft
                                  ? t(lang, 'showInLoftBtn')
                                  : t(lang, 'hiddenFromLoftBtn')
                                : t(lang, 'lockedLabel')}
                          </div>
                        </div>
                      </div>

                      {!unlocked ? (
                        <div className="min-h-[34px] rounded-xl bg-[#FFFDF5]/70 border-2 border-[#4A2E1B]/30 text-[10px] font-bold text-[#755038] flex items-center justify-center gap-1 px-2">
                          <Lock className="w-3 h-3 shrink-0" strokeWidth={2.5} />
                          <span className="truncate">{t(lang, 'lockedLabel')}</span>
                        </div>
                      ) : isMain ? (
                        <div className="min-h-[34px] rounded-xl bg-[#FFF4CC] border-2 border-[#4A2E1B] text-[10.5px] font-extrabold text-[#4A2E1B] flex items-center justify-center gap-1 px-2">
                          <Home className="w-3.5 h-3.5 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
                          <span className="truncate">{t(lang, 'activePartnerBtn')}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`loft-guest-toggle-${c.id}`}
                            onClick={() => {
                              if (!onToggleLobbyCritter) return;
                              const res = onToggleLobbyCritter(c.id);
                              if (res.limitReached) {
                                soundEngine.playInvalidSwap();
                                setGuestsToast(t(lang, 'loftGuestLimitToast'));
                              } else {
                                soundEngine.playCritterChirp(res.added ? 'happy' : 'giggle');
                              }
                            }}
                            className={`cozy-btn-sm flex-1 min-h-[34px] px-2 text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                              isInLoft
                                ? 'bg-[#4CAF50] text-[#FFFDF5] hover:bg-[#3F9A43]'
                                : 'bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC]'
                            }`}
                          >
                            {isInLoft ? (
                              <Eye className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                            )}
                            <span className="truncate">
                              {isInLoft ? t(lang, 'showInLoftBtn') : t(lang, 'hiddenFromLoftBtn')}
                            </span>
                          </button>

                          {onSelectHomeCompanion && (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playSpecialCreate();
                                onSelectHomeCompanion(c.id);
                              }}
                              title={t(lang, 'setAsActivePartnerBtn')}
                              aria-label={`${t(lang, 'setAsActivePartnerBtn')}: ${c.name[lang]}`}
                              className="cozy-btn-sm min-w-[34px] min-h-[34px] bg-[#FFF4CC] hover:bg-[#FCE9A6] text-[#E87A3E] flex items-center justify-center cursor-pointer shrink-0"
                            >
                              <Home className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
