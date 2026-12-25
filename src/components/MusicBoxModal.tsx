import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  Cherry,
  CloudRain,
  Coffee,
  Disc3,
  Leaf,
  Minimize2,
  Moon,
  Music2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  VolumeX,
  WandSparkles,
  X,
} from 'lucide-react';
import {motion} from 'motion/react';
import {BGM_TRACK_META, BgmTrackMeta, getBgmTrackMeta} from '../data/bgmTracks';
import {t} from '../data/i18n';
import {BgmTrackId, PlayerSaveData} from '../types/game';
import {soundEngine} from '../utils/audio';

interface MusicBoxModalProps {
  save: PlayerSaveData;
  onUpdateSettings: (patch: Partial<PlayerSaveData>) => void;
  onClose: () => void;
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const AcornSvgIcon: React.FC<{className?: string}> = ({className = 'w-4 h-4'}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <path d="M14 3.5L15 7" stroke="#4A2E1B" strokeWidth="2.4" strokeLinecap="round" />
    <path
      d="M7.5 12C7.5 19.2 10.5 24 14 24.8C17.5 24 20.5 19.2 20.5 12H7.5Z"
      fill="#C98B55"
      stroke="#4A2E1B"
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
    <path
      d="M6 12C6 7.8 9.6 6.2 14 6.2C18.4 6.2 22 7.8 22 12C22 13.1 18.8 13.7 14 13.7C9.2 13.7 6 13.1 6 12Z"
      fill="#8B532D"
      stroke="#4A2E1B"
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
  </svg>
);

const CozyVinylArtwork: React.FC<{isPlaying: boolean; accentColor: string}> = ({
  isPlaying,
  accentColor,
}) => (
  <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
    <svg
      viewBox="0 0 72 72"
      className={`w-16 h-16 ${isPlaying ? 'animate-vinyl-spin' : ''}`}
      aria-hidden="true"
    >
      {/* Cozy vinyl disc */}
      <circle cx="36" cy="36" r="32" fill="#4A2E1B" stroke="#4A2E1B" strokeWidth="2.5" />
      <circle cx="36" cy="36" r="26" fill="none" stroke="#755038" strokeWidth="1.5" strokeDasharray="8 4" />
      <circle cx="36" cy="36" r="20" fill="none" stroke="#755038" strokeWidth="1.3" strokeDasharray="6 4" />
      {/* Center label */}
      <circle cx="36" cy="36" r="14" fill={accentColor} stroke="#FFF8E7" strokeWidth="2.5" />
      {/* Mini Sprout leaf emblem in disc center */}
      <path d="M36 40 V32" stroke="#4A2E1B" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M36 33 C39 28 43 29 42.5 33 C42 36 38 35.5 36 33 Z"
        fill="#63C76A"
        stroke="#4A2E1B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M36 33.5 C33 29 29 30 29.5 33.5 C30 36 34 35.5 36 33.5 Z"
        fill="#4CAF50"
        stroke="#4A2E1B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="36" cy="36" r="2.2" fill="#FFF8E7" stroke="#4A2E1B" strokeWidth="1.4" />
    </svg>
  </div>
);

const SoundBars: React.FC<{active: boolean}> = ({active}) => (
  <span className="inline-flex items-end gap-[2px] h-3.5 w-3.5 justify-center" aria-hidden="true">
    <span
      className={`w-[3px] h-3 rounded-full bg-[#4CAF50] ${active ? 'animate-eq-bar' : 'scale-y-50'}`}
      style={{animationDelay: '0ms'}}
    />
    <span
      className={`w-[3px] h-3.5 rounded-full bg-[#4CAF50] ${active ? 'animate-eq-bar' : 'scale-y-75'}`}
      style={{animationDelay: '180ms'}}
    />
    <span
      className={`w-[3px] h-2.5 rounded-full bg-[#4CAF50] ${active ? 'animate-eq-bar' : 'scale-y-50'}`}
      style={{animationDelay: '340ms'}}
    />
  </span>
);

const TrackBadgeIcon: React.FC<{kind: BgmTrackMeta['iconKind']}> = ({kind}) => {
  switch (kind) {
    case 'musicbox':
      return <Disc3 className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
    case 'sun':
      return <Sun className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
    case 'rain':
      return <CloudRain className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
    case 'acorn':
      return <AcornSvgIcon className="w-4 h-4" />;
    case 'tea':
      return <Coffee className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
    case 'firefly':
      return <WandSparkles className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
    case 'leaf':
      return <Leaf className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
    case 'cherry':
      return <Cherry className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
    case 'moon':
      return <Moon className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
    case 'star':
    default:
      return <Sparkles className="w-4 h-4 text-[#4A2E1B]" strokeWidth={2.5} />;
  }
};

export const MusicBoxModal: React.FC<MusicBoxModalProps> = ({
  save,
  onUpdateSettings,
  onClose,
}) => {
  const lang = save.language;
  const activeMeta = getBgmTrackMeta(save.bgmTrack);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const isSeekingRef = useRef(false);

  const [playback, setPlayback] = useState(() => soundEngine.getPlaybackStatus());

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const refresh = () => {
      if (!isSeekingRef.current) {
        setPlayback(soundEngine.getPlaybackStatus());
      }
    };
    refresh();
    const id = window.setInterval(refresh, 240);
    return () => window.clearInterval(id);
  }, [save.bgmTrack, save.musicEnabled]);

  const handleTogglePlay = () => {
    soundEngine.playTap();
    const nextEnabled = !save.musicEnabled;
    onUpdateSettings({musicEnabled: nextEnabled});
    if (nextEnabled) {
      soundEngine.musicEnabled = true;
      soundEngine.unlockAndStartMusic();
    }
    window.setTimeout(() => setPlayback(soundEngine.getPlaybackStatus()), 30);
  };

  const handleSelectTrack = (trackId: BgmTrackId) => {
    soundEngine.playTap();
    soundEngine.musicEnabled = true;
    soundEngine.unlockAndStartMusic();
    onUpdateSettings({bgmTrack: trackId, musicEnabled: true});
    window.setTimeout(() => setPlayback(soundEngine.getPlaybackStatus()), 40);
  };

  const handleStepTrack = (delta: 1 | -1) => {
    soundEngine.playTap();
    const nextTrack = soundEngine.pickNextTrack(delta);
    soundEngine.musicEnabled = true;
    soundEngine.unlockAndStartMusic();
    onUpdateSettings({bgmTrack: nextTrack, musicEnabled: true});
    window.setTimeout(() => setPlayback(soundEngine.getPlaybackStatus()), 40);
  };

  const applySeekFromClientX = (clientX: number) => {
    const bar = progressBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    if (rect.width <= 0) return;
    const fraction = Math.min(0.999, Math.max(0, (clientX - rect.left) / rect.width));
    soundEngine.seekBgm(fraction);
    setPlayback(soundEngine.getPlaybackStatus());
  };

  const handleSeekPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isSeekingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    applySeekFromClientX(e.clientX);
  };

  const handleSeekPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSeekingRef.current) return;
    applySeekFromClientX(e.clientX);
  };

  const handleSeekPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSeekingRef.current) return;
    isSeekingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const pct = Math.min(100, Math.max(0, Math.round(playback.progress * 100)));

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'musicBoxTitle')}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          soundEngine.playTap();
          onClose();
        }
      }}
      style={{alignItems: 'center', justifyContent: 'center'}}
      className="fixed inset-0 z-[170] flex items-center justify-center bg-[rgba(45,28,16,0.55)] p-3 sm:p-4"
    >
      <motion.div
        initial={{opacity: 0, scale: 0.94, y: 12}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
        style={{margin: 'auto', maxHeight: '90vh', willChange: 'transform, opacity'}}
        className="relative m-auto cozy-card w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden bg-[#FFF8E7] text-[#4A2E1B]"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 bg-[#E8C59E] border-b-[3px] border-[#4A2E1B] px-4 sm:px-5 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#E87A3E] text-[#FFFDF5] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] flex items-center justify-center shrink-0">
              <Music2 className="w-5 h-5" strokeWidth={2.5} />
            </span>
            <h2 className="font-display text-lg sm:text-xl font-bold truncate text-[#4A2E1B]">
              {t(lang, 'musicBoxTitle')}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onClose();
            }}
            aria-label={t(lang, 'closeBtn')}
            className="cozy-btn-sm min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" strokeWidth={2.6} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          {/* 1. NOW PLAYING CARD */}
          <div className="rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] p-3.5 sm:p-4 shadow-[0_3px_0_#4A2E1B] space-y-3.5">
            {/* Artwork + Track Details */}
            <div className="flex items-center gap-3.5">
              <CozyVinylArtwork
                isPlaying={save.musicEnabled}
                accentColor={activeMeta.accentColor}
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#FFFDF5] border-2 border-[#4A2E1B] text-[10px] font-extrabold tracking-wide text-[#4A2E1B]">
                  <SoundBars active={save.musicEnabled} />
                  <span>
                    {save.musicEnabled ? t(lang, 'nowPlayingUpper') : t(lang, 'pausedUpper')}
                  </span>
                </div>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#4A2E1B] truncate leading-tight">
                  {activeMeta.title}
                </h3>
                <p className="text-[11px] font-semibold text-[#755038] leading-snug">
                  {activeMeta.description[lang]}
                </p>
              </div>
            </div>

            {/* Seekable Progress Bar with Sprout Thumb */}
            <div className="space-y-1">
              <div
                ref={progressBarRef}
                role="slider"
                aria-label={t(lang, 'nowPlayingLabel')}
                aria-valuemin={0}
                aria-valuemax={playback.totalSeconds}
                aria-valuenow={playback.currentSeconds}
                onPointerDown={handleSeekPointerDown}
                onPointerMove={handleSeekPointerMove}
                onPointerUp={handleSeekPointerEnd}
                onPointerCancel={handleSeekPointerEnd}
                className="relative h-5 flex items-center cursor-pointer touch-none select-none"
              >
                <div className="relative w-full h-2.5 rounded-full bg-[#FFFDF5] border-2 border-[#4A2E1B] overflow-hidden">
                  <div
                    className="h-full w-full rounded-full bg-[#E87A3E] transition-transform duration-150 ease-out"
                    style={{
                      transform: `translate3d(${pct - 100}%, 0, 0) translateZ(0)`,
                      willChange: 'transform',
                    }}
                  />
                </div>
                {/* Sprout/Orange Knob */}
                <div
                  style={{
                    left: `${pct}%`,
                    transform: 'translate(-50%, 0) translateZ(0)',
                  }}
                  className="absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#E87A3E] border-2 border-[#4A2E1B] shadow-[0_2px_0_#4A2E1B] pointer-events-none flex items-center justify-center"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFF8E7]" />
                </div>
              </div>
              <div className="flex items-center justify-between font-mono-num text-[11px] font-bold text-[#755038]">
                <span>{formatSeconds(playback.currentSeconds)}</span>
                <span>{formatSeconds(playback.totalSeconds)}</span>
              </div>
            </div>

            {/* Transport Controls: Shuffle, Prev, Play/Pause, Next, Repeat One */}
            <div className="flex items-center justify-center gap-2.5 sm:gap-3 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onUpdateSettings({bgmShuffle: !save.bgmShuffle});
                }}
                aria-label={t(lang, 'shuffleLabel')}
                title={t(lang, 'shuffleLabel')}
                className={`w-9 h-9 rounded-xl border-2 border-[#4A2E1B] flex items-center justify-center transition-colors cursor-pointer ${
                  save.bgmShuffle
                    ? 'bg-[#4CAF50] text-[#FFFDF5] shadow-[0_2px_0_#4A2E1B]'
                    : 'bg-[#FFFDF5] text-[#755038] hover:bg-[#FFF8E7]'
                }`}
              >
                <Shuffle className="w-4 h-4" strokeWidth={2.5} />
              </button>

              <button
                type="button"
                onClick={() => handleStepTrack(-1)}
                aria-label={t(lang, 'prevTrackBtn')}
                title={t(lang, 'prevTrackBtn')}
                className="cozy-btn-sm w-10 h-10 bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#E8C59E] flex items-center justify-center cursor-pointer"
              >
                <SkipBack className="w-4 h-4 fill-current" strokeWidth={2.5} />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={save.musicEnabled ? t(lang, 'pauseBtn') : t(lang, 'playBtn')}
                className="w-12 h-12 rounded-full bg-[#E87A3E] text-[#FFFDF5] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] hover:bg-[#D6692F] active:translate-y-0.5 flex items-center justify-center transition-transform cursor-pointer"
              >
                {save.musicEnabled ? (
                  <Pause className="w-5 h-5 fill-current" strokeWidth={2.5} />
                ) : (
                  <Play className="w-5 h-5 fill-current translate-x-[1px]" strokeWidth={2.5} />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleStepTrack(1)}
                aria-label={t(lang, 'nextTrackBtn')}
                title={t(lang, 'nextTrackBtn')}
                className="cozy-btn-sm w-10 h-10 bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#E8C59E] flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-4 h-4 fill-current" strokeWidth={2.5} />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  onUpdateSettings({bgmRepeatOne: !save.bgmRepeatOne});
                }}
                aria-label={t(lang, 'repeatOneLabel')}
                title={t(lang, 'repeatOneLabel')}
                className={`w-9 h-9 rounded-xl border-2 border-[#4A2E1B] flex items-center justify-center transition-colors cursor-pointer ${
                  save.bgmRepeatOne
                    ? 'bg-[#4CAF50] text-[#FFFDF5] shadow-[0_2px_0_#4A2E1B]'
                    : 'bg-[#FFFDF5] text-[#755038] hover:bg-[#FFF8E7]'
                }`}
              >
                {save.bgmRepeatOne ? (
                  <Repeat1 className="w-4 h-4" strokeWidth={2.5} />
                ) : (
                  <Repeat className="w-4 h-4" strokeWidth={2.5} />
                )}
              </button>
            </div>

            {/* Auto-Next Toggle & Acorn Volume Slider */}
            <div className="pt-2.5 border-t-2 border-[#4A2E1B]/15 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-[#4A2E1B]">
                  {t(lang, 'autoNextBgmLabel')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    onUpdateSettings({autoNextBgm: !save.autoNextBgm});
                  }}
                  aria-pressed={save.autoNextBgm}
                  className={`relative inline-flex items-center w-12 h-6 rounded-full border-2 border-[#4A2E1B] transition-colors cursor-pointer shrink-0 ${
                    save.autoNextBgm ? 'bg-[#4CAF50]' : 'bg-[#E8C59E]'
                  }`}
                >
                  <span
                    className={`inline-block w-4 h-4 rounded-full bg-[#FFFDF5] border-2 border-[#4A2E1B] transition-transform ${
                      save.autoNextBgm ? 'translate-x-[24px]' : 'translate-x-[2px]'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <AcornSvgIcon className="w-5 h-5 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(save.musicVolume * 100)}
                  onChange={(e) =>
                    onUpdateSettings({musicVolume: Number(e.target.value) / 100})
                  }
                  aria-label={t(lang, 'volumeLabel')}
                  className="w-full accent-[#E87A3E] cursor-pointer"
                />
                <span className="font-mono-num text-xs font-bold text-[#4A2E1B] w-9 text-right shrink-0">
                  {Math.round(save.musicVolume * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* 2. PLAYLIST (10 TRACKS) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-extrabold uppercase tracking-wide text-[#755038]">
                {t(lang, 'playlistHeader')}
              </span>
              <span className="font-mono-num text-xs font-bold text-[#755038]">
                {BGM_TRACK_META.length} {t(lang, 'tracksCountSuffix')}
              </span>
            </div>

            <div className="space-y-2">
              {BGM_TRACK_META.map((track) => {
                const isActive = save.bgmTrack === track.id;
                const dur = soundEngine.getTrackDurationSeconds(track.id);

                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleSelectTrack(track.id)}
                    className={`w-full rounded-2xl border-[2.5px] p-2.5 sm:p-3 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#E4F5E1] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B]'
                        : 'bg-[#FFFDF5] border-[#4A2E1B]/45 hover:border-[#4A2E1B] hover:bg-[#FFF4CC]/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        style={{backgroundColor: track.accentColor}}
                        className="w-9 h-9 rounded-xl border-2 border-[#4A2E1B] flex items-center justify-center shrink-0"
                      >
                        <TrackBadgeIcon kind={track.iconKind} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-sm font-bold text-[#4A2E1B] truncate">
                            {track.title}
                          </span>
                          <span className="font-mono-num text-[10px] font-bold text-[#755038] shrink-0">
                            {formatSeconds(dur)}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-[#755038] truncate">
                          {track.description[lang]}
                        </p>
                      </div>
                    </div>

                    {isActive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-[#FFFDF5] border-2 border-[#4A2E1B] text-[10px] font-extrabold text-[#245A27] shrink-0">
                        <SoundBars active={save.musicEnabled} />
                        <span>
                          {save.musicEnabled ? t(lang, 'nowPlayingLabel') : t(lang, 'pauseBtn')}
                        </span>
                      </span>
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-[#FFF4CC] border-2 border-[#4A2E1B] text-[#4A2E1B] flex items-center justify-center shrink-0">
                        <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" strokeWidth={2.5} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer: Mute/Play + Minimize */}
        <div className="shrink-0 grid grid-cols-2 gap-2.5 border-t-[3px] border-[#4A2E1B] bg-[#E8C59E] px-4 sm:px-5 py-3 pb-safe">
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`cozy-btn-sm min-h-[42px] px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              save.musicEnabled
                ? 'bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FDE8E1]'
                : 'bg-[#4CAF50] text-[#FFFDF5] hover:bg-[#3F9A43]'
            }`}
          >
            {save.musicEnabled ? (
              <>
                <VolumeX className="w-4 h-4 text-[#E85D4A] shrink-0" strokeWidth={2.5} />
                <span>{t(lang, 'muteMusicBtn')}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current shrink-0" strokeWidth={2.5} />
                <span>{t(lang, 'unmuteMusicBtn')}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onClose();
            }}
            className="cozy-btn-sm min-h-[42px] px-3 bg-[#E87A3E] text-[#FFFDF5] hover:bg-[#D6692F] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Minimize2 className="w-4 h-4 shrink-0" strokeWidth={2.5} />
            <span>{t(lang, 'minimizeBtn')}</span>
          </button>
        </div>
      </motion.div>
    </div>,
    document.body
  );
};
