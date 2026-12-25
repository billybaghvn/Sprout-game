import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  Check,
  Coins,
  Egg,
  Heart,
  Home,
  Image as ImageIcon,
  Palette,
  Shirt,
  Sliders,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {getCritterById} from '../data/creatures';
import {DECOR_ITEMS} from '../data/decorItems';
import {t} from '../data/i18n';
import {ACCESSORIES, BACKGROUNDS, PET_EGGS} from '../data/shopAndAchievements';
import {
  AccessoryId,
  BackgroundId,
  CritterId,
  DecorItemId,
  EggItem,
  PlayerSaveData,
} from '../types/game';
import {soundEngine} from '../utils/audio';
import {CozyBackdrop} from './CozyBackdrop';
import {CritterPuppet} from './CritterPuppet';
import {DecorItemSvg} from './DecorItemSvg';
import {GemIcon} from './GemTile';

interface ShopModalProps {
  save: PlayerSaveData;
  onClose: () => void;
  onBuyBackground: (bgId: BackgroundId, price: number) => boolean;
  onEquipBackground: (target: 'home' | 'board', bgId: BackgroundId) => void;
  onBuyAccessory: (accId: AccessoryId, price: number) => boolean;
  onEquipAccessory: (accId: AccessoryId) => void;
  onBuyDecor: (decorId: DecorItemId, price: number) => boolean;
  highlightDecorId?: DecorItemId | null;
  onUpdateBgTuning: (patch: {backgroundDim?: number; showAmbientParticles?: boolean}) => void;
  onEquipCompanion: (id: CritterId) => void;
  onHatchEgg: (egg: EggItem) => {
    success: boolean;
    critterId?: CritterId;
    isNew?: boolean;
  };
}

interface HatchCeremonyState {
  egg: EggItem;
  critterId: CritterId;
  isNew: boolean;
  tapsLeft: number;
  revealed: boolean;
}

const HATCH_CONFETTI_COLORS = ['#FDE047', '#E87A3E', '#4CAF50', '#F472B6', '#38BDF8', '#A78BFA'];

const GPU_TRANSFORM_TEMPLATE = (_: unknown, generated: string) =>
  generated && generated !== 'none' ? `${generated} translateZ(0)` : 'translateZ(0)';

const EggSvg: React.FC<{
  egg: EggItem;
  cracks: number;
  size?: number;
}> = ({egg, cracks, size = 96}) => (
  <svg
    viewBox="0 0 120 140"
    style={{width: size, height: size * 1.15}}
    className="overflow-visible"
    aria-hidden="true"
  >
    {/* Flat 2D Egg body with #4A2E1B outline */}
    <ellipse cx="60" cy="130" rx="34" ry="7" fill="#4A2E1B" opacity="0.18" />
    <path
      d="M60 12 C90 12 104 58 102 92 C100 120 82 132 60 132 C38 132 20 120 18 92 C16 58 30 12 60 12 Z"
      fill={egg.shellColor}
      stroke="#4A2E1B"
      strokeWidth="4"
      strokeLinejoin="round"
    />
    {/* Flat highlight band */}
    <path
      d="M42 26 C31 40 26 66 28 88"
      fill="none"
      stroke="#FFF8E7"
      strokeWidth="5"
      strokeLinecap="round"
      opacity="0.65"
    />
    {/* Spots */}
    <ellipse cx="42" cy="54" rx="10" ry="7" fill={egg.spotColor} stroke="#4A2E1B" strokeWidth="2.2" transform="rotate(-20 42 54)" />
    <circle cx="78" cy="68" r="8" fill={egg.spotColor} stroke="#4A2E1B" strokeWidth="2.2" />
    <ellipse cx="48" cy="98" rx="11" ry="7.5" fill={egg.spotColor} stroke="#4A2E1B" strokeWidth="2.2" transform="rotate(14 48 98)" />
    <circle cx="76" cy="108" r="6" fill={egg.spotColor} stroke="#4A2E1B" strokeWidth="2" />
    {/* Crack Lines as player taps */}
    {cracks >= 1 && (
      <path
        d="M44 68 L56 76 L50 86 L62 94"
        fill="none"
        stroke="#4A2E1B"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
    {cracks >= 2 && (
      <path
        d="M78 58 L66 72 L76 84 L62 94 L72 110"
        fill="none"
        stroke="#FFF8E7"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
);

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  onClose,
  onBuyBackground,
  onEquipBackground,
  onBuyAccessory,
  onEquipAccessory,
  onBuyDecor,
  highlightDecorId,
  onUpdateBgTuning,
  onEquipCompanion,
  onHatchEgg,
}) => {
  const lang = save.language;
  const [tab, setTab] = useState<'decor' | 'backgrounds' | 'wardrobe' | 'eggs'>('decor');
  const [toast, setToast] = useState<string | null>(null);
  const [ceremony, setCeremony] = useState<HatchCeremonyState | null>(null);
  const decorCardRefs = useRef<Partial<Record<DecorItemId, HTMLDivElement | null>>>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!highlightDecorId) return;
    setTab('decor');
    const timer = window.setTimeout(() => {
      decorCardRefs.current[highlightDecorId]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [highlightDecorId]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  const handleBuyBg = (bgId: BackgroundId, price: number) => {
    const ok = onBuyBackground(bgId, price);
    if (!ok) {
      soundEngine.playInvalidSwap();
      showToast(t(lang, 'notEnoughCoins'));
    } else {
      soundEngine.playSpecialCreate();
    }
  };

  const handleBuyEgg = (egg: EggItem) => {
    const res = onHatchEgg(egg);
    if (!res.success || !res.critterId) {
      soundEngine.playInvalidSwap();
      showToast(t(lang, 'notEnoughCoins'));
      return;
    }
    soundEngine.playTap();
    setCeremony({
      egg,
      critterId: res.critterId,
      isNew: Boolean(res.isNew),
      tapsLeft: 3,
      revealed: false,
    });
  };

  const handleTapHatchingEgg = () => {
    if (!ceremony || ceremony.revealed) return;
    const crackStep = 3 - ceremony.tapsLeft;
    soundEngine.playEggKnock(crackStep);
    if (ceremony.tapsLeft > 1) {
      setCeremony((prev) => (prev ? {...prev, tapsLeft: prev.tapsLeft - 1} : prev));
    } else {
      soundEngine.playRainbowBurst();
      soundEngine.playVictory();
      setCeremony((prev) => (prev ? {...prev, tapsLeft: 0, revealed: true} : prev));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-[rgba(45,28,16,0.55)] sm:p-4"
    >
      <motion.div
        initial={{opacity: 0, y: 20}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
        className="relative w-full sm:max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[var(--cozy-modal-bg)] border-[3px] border-[var(--cozy-border)] text-[var(--cozy-ink)] shadow-[0_6px_0_var(--cozy-border)] pb-safe"
      >
        {/* Header */}
        <div className="sticky top-0 z-20 bg-[var(--cozy-modal-header)] border-b-[3px] border-[var(--cozy-border)] px-3 sm:px-6 py-3.5 sm:py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold truncate text-[var(--cozy-ink)]">{t(lang, 'shopTitle')}</h2>
              <p className="text-xs font-semibold text-[var(--cozy-ink-soft)] mt-0.5">{t(lang, 'shopSubtitle')}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="min-h-[40px] px-3 rounded-xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-[#4A2E1B]">
                <Coins className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
                <span>{save.dewCoins}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t(lang, 'closeBtn')}
                className="cozy-btn-sm min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={2.6} />
              </button>
            </div>
          </div>

          {/* Segmented Tab Switch */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#FFF8E7] border-[2.5px] border-[#4A2E1B]">
            <button
              type="button"
              onClick={() => setTab('decor')}
              className={`min-h-[46px] sm:min-h-[40px] px-1 py-1 rounded-xl text-[10px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer leading-tight ${
                tab === 'decor'
                  ? 'bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B]'
                  : 'text-[#4A2E1B] hover:bg-[#FFF4CC]'
              }`}
            >
              <Palette className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
              <span className="truncate max-w-full">{t(lang, 'tabDecor')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('backgrounds')}
              className={`min-h-[46px] sm:min-h-[40px] px-1 py-1 rounded-xl text-[10px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer leading-tight ${
                tab === 'backgrounds'
                  ? 'bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B]'
                  : 'text-[#4A2E1B] hover:bg-[#FFF4CC]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
              <span className="truncate max-w-full">{t(lang, 'tabBackgrounds')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('wardrobe')}
              className={`min-h-[46px] sm:min-h-[40px] px-1 py-1 rounded-xl text-[10px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer leading-tight ${
                tab === 'wardrobe'
                  ? 'bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B]'
                  : 'text-[#4A2E1B] hover:bg-[#FFF4CC]'
              }`}
            >
              <Shirt className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
              <span className="truncate max-w-full">{t(lang, 'tabWardrobe')}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('eggs')}
              className={`min-h-[46px] sm:min-h-[40px] px-1 py-1 rounded-xl text-[10px] sm:text-xs font-bold flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-colors cursor-pointer leading-tight ${
                tab === 'eggs'
                  ? 'bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B]'
                  : 'text-[#4A2E1B] hover:bg-[#FFF4CC]'
              }`}
            >
              <Egg className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
              <span className="truncate max-w-full">{t(lang, 'tabEggs')}</span>
            </button>
          </div>
        </div>

        {/* Warning Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{opacity: 0, y: -8}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0}}
              className="mx-6 mt-4 rounded-xl bg-[#FDE8E1] border-[2.5px] border-[#4A2E1B] px-4 py-2.5 text-xs font-bold text-[#9A2E20]"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        {/* TAB 0: Loft Furniture & Decor */}
        {tab === 'decor' && (
          <div className="px-6 py-5 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {DECOR_ITEMS.map((item) => {
              const owned = save.ownedDecor.includes(item.id);
              const placed = save.placedDecor.some((p) => p.id === item.id);
              const isHighlighted = highlightDecorId === item.id;

              return (
                <div
                  key={item.id}
                  ref={(el) => {
                    decorCardRefs.current[item.id] = el;
                  }}
                  className={`rounded-2xl border-[2.5px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B] p-3 flex flex-col justify-between gap-2.5 ${
                    isHighlighted
                      ? 'bg-[#FFF4CC] ring-3 ring-[#E87A3E]'
                      : 'bg-[#FFFDF5]'
                  }`}
                >
                  <div className="flex flex-col items-center text-center gap-1.5">
                    <div className="w-16 h-16 rounded-2xl bg-[#FFF8E7] border-2 border-[#4A2E1B] flex items-center justify-center p-2">
                      <DecorItemSvg id={item.id} />
                    </div>
                    <h3 className="font-display text-xs sm:text-sm font-bold text-[#4A2E1B] leading-tight">
                      {item.name[lang]}
                    </h3>
                    <div className="flex items-center gap-1 flex-wrap justify-center">
                      <span className="rounded-md bg-[#FFF4CC] border border-[#4A2E1B] px-1.5 py-0.5 text-[10px] font-bold text-[#E87A3E]">
                        +{item.cozyPoints} Cozy
                      </span>
                      <span className="rounded-md bg-[#E1F2FE] border border-[#4A2E1B] px-1.5 py-0.5 text-[10px] font-bold text-[#4A2E1B]">
                        {item.zone === 'wall' ? t(lang, 'decorFilterWall') : t(lang, 'decorFilterFloor')}
                      </span>
                    </div>
                  </div>

                  {owned ? (
                    <div className="min-h-[36px] w-full rounded-xl bg-[#E4F5E1] border-2 border-[#4A2E1B] text-[#245A27] text-xs font-bold flex items-center justify-center gap-1">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.8} />
                      <span>{placed ? t(lang, 'decorPlacedTag') : t(lang, 'ownedLabel')}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const ok = onBuyDecor(item.id, item.price);
                        if (!ok) {
                          soundEngine.playInvalidSwap();
                          showToast(t(lang, 'notEnoughCoins'));
                        } else {
                          soundEngine.playSpecialCreate();
                        }
                      }}
                      className="cozy-btn-sm w-full min-h-[38px] bg-[#E87A3E] text-[#FFFDF5] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#D6692F] cursor-pointer"
                    >
                      <Coins className="w-3.5 h-3.5" strokeWidth={2.5} />
                      <span>
                        {t(lang, 'buyBtn')} · {item.price}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 1: Backgrounds & Customization */}
        {tab === 'backgrounds' && (
          <div className="px-6 py-5 space-y-6">
            {/* Live Background Tuning Controls */}
            <div className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] p-4 space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#E87A3E]">
                <Sliders className="w-4 h-4" strokeWidth={2.5} />
                <span>{t(lang, 'bgCustomizeTitle')}</span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#755038]">{t(lang, 'bgDimLabel')}</span>
                  <span className="font-mono-num text-[#4A2E1B]">
                    {Math.round(save.backgroundDim * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={85}
                  value={Math.round(save.backgroundDim * 100)}
                  onChange={(e) =>
                    onUpdateBgTuning({backgroundDim: Number(e.target.value) / 100})
                  }
                  className="w-full accent-[#E87A3E] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <span className="text-xs font-bold text-[#4A2E1B]">
                  {t(lang, 'bgParticlesLabel')}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateBgTuning({showAmbientParticles: !save.showAmbientParticles})
                  }
                  className={`cozy-btn-sm min-h-[38px] px-4 text-xs font-bold cursor-pointer ${
                    save.showAmbientParticles
                      ? 'bg-[#4CAF50] text-[#FFFDF5]'
                      : 'bg-[#FFF4CC] text-[#4A2E1B]'
                  }`}
                >
                  {save.showAmbientParticles ? t(lang, 'onLabel') : t(lang, 'offLabel')}
                </button>
              </div>
            </div>

            {/* Backgrounds Catalog */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BACKGROUNDS.map((bg) => {
                const owned = save.ownedBackgrounds.includes(bg.id);
                const isHome = save.homeBackgroundId === bg.id;
                const isBoard = save.boardBackgroundId === bg.id;

                return (
                  <div
                    key={bg.id}
                    className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B] overflow-hidden flex flex-col"
                  >
                    <div className="relative h-32 w-full bg-[#FFF8E7] border-b-[2.5px] border-[#4A2E1B] overflow-hidden">
                      <CozyBackdrop compact variant={bg.themeVariant} />
                      <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2">
                        <h3 className="font-display text-xs sm:text-sm font-bold text-[#4A2E1B] bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-lg px-2.5 py-0.5 truncate">
                          {bg.name[lang]}
                        </h3>
                        {!owned && (
                          <span className="inline-flex items-center gap-1 font-mono-num text-xs font-bold text-[#4A2E1B] bg-[#FFF4CC] border-2 border-[#4A2E1B] rounded-lg px-2 py-0.5 shrink-0">
                            <Coins className="w-3.5 h-3.5 text-[#E87A3E]" strokeWidth={2.5} />
                            {bg.price}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-[#755038] leading-relaxed">
                          {bg.description[lang]}
                        </p>
                        {bg.buffLabel && (
                          <div className="inline-flex items-center gap-1 rounded-lg bg-[#E4F5E1] border-2 border-[#4A2E1B] px-2 py-0.5 text-[11px] font-bold text-[#245A27]">
                            <Zap className="w-3 h-3 text-[#4CAF50] shrink-0" strokeWidth={2.5} />
                            <span>{bg.buffLabel[lang]}</span>
                          </div>
                        )}
                      </div>

                      {!owned ? (
                        <button
                          type="button"
                          onClick={() => handleBuyBg(bg.id, bg.price)}
                          className="cozy-btn-sm w-full min-h-[44px] bg-[#E87A3E] text-[#FFFDF5] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#D6692F] cursor-pointer"
                        >
                          <Coins className="w-4 h-4" strokeWidth={2.5} />
                          <span>
                            {t(lang, 'buyBtn')} · {bg.price}
                          </span>
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={isHome}
                            onClick={() => {
                              soundEngine.playTap();
                              onEquipBackground('home', bg.id);
                            }}
                            className={`min-h-[40px] px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 ${
                              isHome
                                ? 'bg-[#E4F5E1] text-[#245A27] border-2 border-[#4A2E1B] cursor-default'
                                : 'cozy-btn-sm bg-[#E8C59E] text-[#4A2E1B] hover:bg-[#D5A876] cursor-pointer'
                            }`}
                          >
                            {isHome && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.8} />}
                            <span className="truncate">
                              {isHome ? t(lang, 'equippedHomeBtn') : t(lang, 'equipHomeBtn')}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={isBoard}
                            onClick={() => {
                              soundEngine.playTap();
                              onEquipBackground('board', bg.id);
                            }}
                            className={`min-h-[40px] px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 ${
                              isBoard
                                ? 'bg-[#FFF4CC] text-[#4A2E1B] border-2 border-[#4A2E1B] cursor-default'
                                : 'cozy-btn-sm bg-[#E8C59E] text-[#4A2E1B] hover:bg-[#D5A876] cursor-pointer'
                            }`}
                          >
                            {isBoard && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.8} />}
                            <span className="truncate">
                              {isBoard ? t(lang, 'equippedBoardBtn') : t(lang, 'equipBoardBtn')}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Buff Gear & Passive Buffs */}
        {tab === 'wardrobe' && (
          <div className="px-4 sm:px-6 py-4 sm:py-5 space-y-3.5">
            <div className="rounded-xl bg-[#E1F2FE] border-2 border-[#4A2E1B] px-3 py-2 text-[11px] font-bold text-[#4A2E1B] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
              <span>{t(lang, 'buffGearSlotHint')}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ACCESSORIES.map((acc) => {
              const owned = save.ownedAccessories.includes(acc.id);
              const equipped = save.equippedAccessoryId === acc.id;

              return (
                <div
                  key={acc.id}
                  className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-[#FFF8E7] border-2 border-[#4A2E1B] flex items-center justify-center shrink-0">
                      <CritterPuppet id="momo" accessoryId={acc.id} outfitId="default" size={56} interactive={false} />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-display text-sm font-bold text-[#4A2E1B] truncate">
                        {acc.name[lang]}
                      </h3>
                      <div className="inline-flex items-center gap-1 rounded-lg bg-[#E4F5E1] border-2 border-[#4A2E1B] px-2 py-0.5 text-[10px] font-bold text-[#245A27]">
                        <Zap className="w-3 h-3 text-[#4CAF50] shrink-0" strokeWidth={2.5} />
                        <span>{acc.buffLabel[lang]}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs font-medium text-[#755038] leading-relaxed">
                    {acc.description[lang]}
                  </p>

                  {owned ? (
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => {
                        soundEngine.playTap();
                        onEquipAccessory(acc.id);
                      }}
                      className={`min-h-[42px] w-full rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                        equipped
                          ? 'bg-[#E4F5E1] text-[#245A27] border-2 border-[#4A2E1B] cursor-default'
                          : 'cozy-btn-sm bg-[#E8C59E] text-[#4A2E1B] hover:bg-[#D5A876] cursor-pointer'
                      }`}
                    >
                      {equipped && <Check className="w-3.5 h-3.5" strokeWidth={2.8} />}
                      <span>{equipped ? t(lang, 'equippedBtn') : t(lang, 'equipBtn')}</span>
                    </button>
                  ) : acc.exclusive ? (
                    <div className="min-h-[42px] w-full rounded-xl bg-[#FFF4CC] border-2 border-[#4A2E1B] text-[#755038] text-xs font-bold flex items-center justify-center px-3 text-center">
                      {t(lang, 'exclusiveStreakBadge')}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const ok = onBuyAccessory(acc.id, acc.price);
                        if (!ok) {
                          soundEngine.playInvalidSwap();
                          showToast(t(lang, 'notEnoughCoins'));
                        } else {
                          soundEngine.playSpecialCreate();
                        }
                      }}
                      className="cozy-btn-sm w-full min-h-[42px] bg-[#E87A3E] text-[#FFFDF5] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#D6692F] cursor-pointer"
                    >
                      <Coins className="w-4 h-4" strokeWidth={2.5} />
                      <span>
                        {t(lang, 'buyBtn')} · {acc.price}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
            </div>
          </div>
        )}

        {/* TAB 3: Pet Eggs Shop */}
        {tab === 'eggs' && (
          <div className="px-6 py-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {PET_EGGS.map((egg) => (
                <div
                  key={egg.id}
                  className="rounded-2xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_4px_0_#4A2E1B] p-4 flex flex-col items-center text-center justify-between gap-3"
                >
                  <motion.div
                    animate={
                      save.highGraphics
                        ? {rotate: [-3, 3, -3], y: [0, -4, 0]}
                        : undefined
                    }
                    transition={{duration: 2.6, repeat: Infinity, ease: 'easeInOut'}}
                  >
                    <EggSvg egg={egg} cracks={0} size={84} />
                  </motion.div>

                  <div className="space-y-1">
                    <h3 className="font-display text-base font-bold text-[#4A2E1B]">
                      {egg.name[lang]}
                    </h3>
                    <p className="text-xs font-medium text-[#755038] leading-relaxed">
                      {egg.description[lang]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleBuyEgg(egg)}
                    className="cozy-btn-sm w-full min-h-[46px] bg-[#E87A3E] text-[#FFFDF5] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#D6692F] cursor-pointer"
                  >
                    <Coins className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                    <span>
                      {t(lang, 'buyAndHatchBtn')} · {egg.price}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Interactive Egg Hatching Overlay Ceremony (Portaled & centered in viewport) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {ceremony && (
              <motion.div
                initial={{opacity: 0}}
                animate={{opacity: 1}}
                exit={{opacity: 0}}
                style={{alignItems: 'center', justifyContent: 'center'}}
                className="fixed inset-0 z-[150] flex items-center justify-center bg-[rgba(45,28,16,0.55)] p-4"
              >
                <motion.div
                  initial={{scale: 0.92, opacity: 0}}
                  animate={{scale: 1, opacity: 1}}
                  transformTemplate={GPU_TRANSFORM_TEMPLATE}
                  style={{
                    margin: 'auto',
                    maxHeight: '90vh',
                    overflowY: 'auto',
                    willChange: 'transform, opacity',
                  }}
                  className="relative m-auto cozy-card w-full max-w-sm max-h-[90vh] overflow-y-auto overflow-x-hidden bg-[#FFF8E7] p-5 sm:p-6 text-center space-y-3.5"
                >
                  {!ceremony.revealed ? (
                    <>
                      <h3 className="font-display text-xl font-bold text-[#4A2E1B] pt-1">
                        {ceremony.egg.name[lang]}
                      </h3>
                      <p className="text-xs font-semibold text-[#755038]">
                        {t(lang, 'hatchTapHint')}
                      </p>

                      <div className="py-4 flex justify-center relative">
                        <motion.div
                          animate={{scale: [0.92, 1.12, 0.92], opacity: [0.35, 0.7, 0.35]}}
                          transition={{duration: 1.5, repeat: Infinity, ease: 'easeInOut'}}
                          transformTemplate={GPU_TRANSFORM_TEMPLATE}
                          style={{
                            backgroundColor: ceremony.egg.glowColor,
                            willChange: 'transform, opacity',
                          }}
                          className="absolute inset-0 m-auto w-36 h-36 rounded-full pointer-events-none"
                        />
                        <motion.button
                          type="button"
                          onClick={handleTapHatchingEgg}
                          animate={{
                            rotate: [-2.5, 2.5, -2.5],
                            y: [0, -2, 0],
                          }}
                          transition={{duration: 1.8, repeat: Infinity, ease: 'easeInOut'}}
                          whileTap={{scale: 0.88}}
                          transformTemplate={GPU_TRANSFORM_TEMPLATE}
                          style={{willChange: 'transform'}}
                          className="relative z-10 cursor-pointer focus:outline-none p-2 select-none"
                        >
                          <motion.div
                            key={ceremony.tapsLeft}
                            initial={
                              ceremony.tapsLeft < 3
                                ? {scale: 1.18, rotate: -16, y: -10}
                                : false
                            }
                            animate={
                              ceremony.tapsLeft < 3
                                ? {
                                    rotate: [-16, 16, -12, 10, -5, 0],
                                    scale: [1.18, 0.88, 1.1, 0.95, 1],
                                    y: [-10, 4, -8, 2, 0],
                                  }
                                : {rotate: 0, scale: 1, y: 0}
                            }
                            transition={{duration: 0.45, ease: 'easeOut'}}
                            transformTemplate={GPU_TRANSFORM_TEMPLATE}
                            style={{willChange: 'transform'}}
                          >
                            <EggSvg
                              egg={ceremony.egg}
                              cracks={3 - ceremony.tapsLeft}
                              size={130}
                            />
                          </motion.div>
                        </motion.button>
                      </div>

                      <div className="flex items-center justify-center gap-2">
                        {[0, 1, 2].map((idx) => {
                          const cracked = idx < 3 - ceremony.tapsLeft;
                          return (
                            <span
                              key={idx}
                              className={`w-3 h-3 rounded-full border-2 border-[#4A2E1B] transition-colors ${
                                cracked ? 'bg-[#E87A3E]' : 'bg-[#F5ECD3]'
                              }`}
                            />
                          );
                        })}
                      </div>

                      <p className="font-mono-num text-sm font-bold text-[#E87A3E]">
                        {t(lang, 'hatchRemaining')}: {ceremony.tapsLeft}
                      </p>
                    </>
                  ) : (
                    <>
                      {/* Confetti Burst Particles */}
                      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[18px] gpu-layer">
                        {Array.from({length: 18}).map((_, idx) => {
                          const angle = (idx / 18) * Math.PI * 2;
                          const dist = 85 + (idx % 3) * 35;
                          const tx = Math.cos(angle) * dist;
                          const ty = Math.sin(angle) * dist - 10;
                          return (
                            <motion.span
                              key={idx}
                              initial={{x: 0, y: 0, scale: 0.3, opacity: 1, rotate: 0}}
                              animate={{
                                x: tx,
                                y: ty,
                                scale: [0.6, 1.2, 0.8],
                                opacity: [1, 1, 0],
                                rotate: idx * 45,
                              }}
                              transition={{duration: 1.05, ease: 'easeOut'}}
                              transformTemplate={GPU_TRANSFORM_TEMPLATE}
                              style={{
                                backgroundColor:
                                  HATCH_CONFETTI_COLORS[idx % HATCH_CONFETTI_COLORS.length],
                                left: '50%',
                                top: '44%',
                                willChange: 'transform, opacity',
                              }}
                              className="absolute w-3 h-2 rounded-sm border border-[#4A2E1B]"
                            />
                          );
                        })}
                      </div>

                      <motion.div
                        initial={{scale: 0.45, opacity: 0}}
                        animate={{scale: 1, opacity: 1}}
                        transition={{type: 'spring', stiffness: 320, damping: 17}}
                        transformTemplate={GPU_TRANSFORM_TEMPLATE}
                        style={{willChange: 'transform, opacity'}}
                        className="relative z-10 flex flex-col items-center space-y-2 pt-1"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4A2E1B] bg-[#FFF4CC] border-2 border-[#4A2E1B] px-3 py-1 rounded-xl">
                          <Sparkles className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
                          {ceremony.isNew
                            ? t(lang, 'hatchedNewTitle')
                            : t(lang, 'hatchedDuplicateTitle')}
                        </span>

                        <div className="relative flex items-center justify-center pt-4 pb-1 my-1">
                          {/* Sunburst Rays Behind Hatched Pet */}
                          <svg
                            viewBox="0 0 200 200"
                            className="absolute w-44 h-44 animate-sunburst pointer-events-none opacity-85"
                            aria-hidden="true"
                          >
                            {Array.from({length: 12}).map((_, i) => (
                              <polygon
                                key={i}
                                points="100,100 91,8 109,8"
                                fill="#FDE047"
                                opacity={i % 2 === 0 ? 0.55 : 0.3}
                                transform={`rotate(${i * 30} 100 100)`}
                              />
                            ))}
                          </svg>
                          <CritterPuppet
                            id={ceremony.critterId}
                            reaction="superDance"
                            size={146}
                          />
                        </div>

                        <h3 className="font-display text-2xl font-bold text-[#4A2E1B]">
                          {getCritterById(ceremony.critterId).name[lang]}
                        </h3>
                        <p className="text-xs font-semibold text-[#755038]">
                          {getCritterById(ceremony.critterId).title[lang]}
                        </p>
                        {(() => {
                          const hatchedCritter = getCritterById(ceremony.critterId);
                          return (
                            <div className="w-full rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] px-3 py-2 text-left flex items-start gap-2">
                              <div className="w-7 h-7 shrink-0 rounded-lg bg-[#FFF4CC] border border-[#4A2E1B]/40 p-1 mt-0.5">
                                <GemIcon gem={hatchedCritter.skill.chargeGem} highGraphics={false} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-extrabold text-[#E87A3E]">
                                  {hatchedCritter.skill.name[lang]}
                                </div>
                                <div className="text-[11px] font-semibold text-[#755038] leading-snug">
                                  {hatchedCritter.skill.description[lang]}
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                        {!ceremony.isNew && (
                          <p className="text-xs font-bold text-[#245A27] pt-1">
                            {t(lang, 'hatchedDuplicateBonus')}
                          </p>
                        )}
                      </motion.div>

                      <div className="relative z-10 grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          disabled={save.activeCompanionId === ceremony.critterId}
                          onClick={() => {
                            soundEngine.playSpecialCreate();
                            onEquipCompanion(ceremony.critterId);
                          }}
                          className={`min-h-[46px] px-3 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-1.5 ${
                            save.activeCompanionId === ceremony.critterId
                              ? 'bg-[#E4F5E1] text-[#245A27] border-2 border-[#4A2E1B] cursor-default'
                              : 'cozy-btn-sm bg-[#E87A3E] text-[#FFFDF5] hover:bg-[#D6692F] cursor-pointer'
                          }`}
                        >
                          <Heart className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                          <span>
                            {save.activeCompanionId === ceremony.critterId
                              ? t(lang, 'equippedCompanionBtn')
                              : t(lang, 'equipCompanionBtn')}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playTap();
                            setCeremony(null);
                            onClose();
                          }}
                          className="cozy-btn-sm min-h-[46px] px-3 bg-[#4CAF50] text-[#FFFDF5] font-bold text-xs inline-flex items-center justify-center gap-1.5 hover:bg-[#3F9A43] cursor-pointer"
                        >
                          <Home className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                          <span>{t(lang, 'backToGardenBtn')}</span>
                        </button>
                      </div>
                    </>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};
