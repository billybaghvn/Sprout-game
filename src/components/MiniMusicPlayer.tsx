import React, {useEffect, useRef} from 'react';
import {Music, Pause, Play, SkipForward, SlidersHorizontal} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {getBgmTrackMeta} from '../data/bgmTracks';
import {t} from '../data/i18n';
import {BgmTrackId, Language} from '../types/game';
import {soundEngine} from '../utils/audio';

interface MiniMusicPlayerProps {
  language: Language;
  bgmTrack: BgmTrackId;
  musicEnabled: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onToggleMusic: () => void;
  onNextTrack: () => void;
  onOpenMusicBox: () => void;
}

export const MiniMusicPlayer: React.FC<MiniMusicPlayerProps> = React.memo(
  ({
    language,
    bgmTrack,
    musicEnabled,
    isOpen,
    onToggleOpen,
    onClose,
    onToggleMusic,
    onNextTrack,
    onOpenMusicBox,
  }) => {
    const meta = getBgmTrackMeta(bgmTrack);
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      if (!isOpen) return;
      const handleOutsidePointer = (e: PointerEvent) => {
        if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
          onClose();
        }
      };
      document.addEventListener('pointerdown', handleOutsidePointer, true);
      return () => document.removeEventListener('pointerdown', handleOutsidePointer, true);
    }, [isOpen, onClose]);

    return (
      <div
        ref={containerRef}
        className="relative"
        role="region"
        aria-label={t(language, 'musicBoxTitle')}
      >
        {/* Compact Circular Note Button matching Sound & Settings (responsive 36px/44px hitbox) */}
        <button
          type="button"
          data-testid="music-box-btn"
          onClick={() => {
            if (isOpen) soundEngine.playTap();
            else soundEngine.playSheetOpen();
            onToggleOpen();
          }}
          aria-expanded={isOpen}
          aria-label={t(language, 'musicBoxTitle')}
          title={meta.title}
          className={`cozy-btn-sm w-8 h-8 sm:w-11 sm:h-11 min-h-[34px] min-w-[34px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center cursor-pointer transition-colors ${
            musicEnabled
              ? 'bg-[var(--cozy-card-butter)] text-[var(--cozy-ink)] hover:brightness-95'
              : 'bg-[var(--cozy-card)] text-[var(--cozy-ink-soft)] hover:bg-[var(--cozy-card-butter)]'
          }`}
        >
          <Music
            className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${
              musicEnabled ? 'text-[var(--cozy-fox)] animate-note-bob' : 'text-[var(--cozy-ink-soft)]'
            }`}
            strokeWidth={2.6}
          />
        </button>

        {/* Mini-Popover on Tap */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{opacity: 0, scale: 0.92, y: -6}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.92, y: -6}}
              transition={{duration: 0.14, ease: 'easeOut'}}
              style={{willChange: 'transform, opacity'}}
              className="absolute right-0 top-full mt-2 z-50 w-56 rounded-2xl bg-[var(--cozy-modal-bg)] border-[2.5px] border-[var(--cozy-border)] shadow-[0_4px_0_var(--cozy-border)] p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <div className="text-[9.5px] font-extrabold uppercase tracking-wider text-[var(--cozy-ink-soft)] leading-none">
                    {musicEnabled ? t(language, 'nowPlayingUpper') : t(language, 'pausedUpper')}
                  </div>
                  <div className="text-xs font-extrabold text-[var(--cozy-ink)] truncate mt-0.5">
                    {meta.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSheetOpen();
                    onClose();
                    onOpenMusicBox();
                  }}
                  aria-label={t(language, 'openMusicBoxBtn')}
                  title={t(language, 'openMusicBoxBtn')}
                  className="w-8 h-8 rounded-xl bg-[var(--cozy-card)] border-2 border-[var(--cozy-border)] text-[var(--cozy-ink)] hover:bg-[var(--cozy-card-butter)] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    onToggleMusic();
                  }}
                  className={`cozy-btn-sm flex-1 min-h-[38px] px-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    musicEnabled
                      ? 'bg-[var(--cozy-card-mint)] text-[var(--cozy-ink)]'
                      : 'bg-[var(--cozy-sprout)] text-[#FFFDF5]'
                  }`}
                >
                  {musicEnabled ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" strokeWidth={2.5} />
                      <span>{t(language, 'pauseBtn')}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" strokeWidth={2.5} />
                      <span>{t(language, 'playBtn')}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    onNextTrack();
                  }}
                  aria-label={t(language, 'nextTrackBtn')}
                  title={t(language, 'nextTrackBtn')}
                  className="cozy-btn-sm min-h-[38px] px-2.5 bg-[var(--cozy-card)] text-[var(--cozy-ink)] hover:bg-[var(--cozy-card-butter)] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5 fill-current" strokeWidth={2.4} />
                  <span>{t(language, 'nextTrackBtn')}</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }
);

MiniMusicPlayer.displayName = 'MiniMusicPlayer';
