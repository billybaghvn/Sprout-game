import React from 'react';
import {Music, Pause, Play, SkipForward} from 'lucide-react';
import {getBgmTrackMeta} from '../data/bgmTracks';
import {t} from '../data/i18n';
import {BgmTrackId, Language} from '../types/game';
import {soundEngine} from '../utils/audio';

interface MiniMusicPlayerProps {
  language: Language;
  bgmTrack: BgmTrackId;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  onNextTrack: () => void;
  onOpenMusicBox: () => void;
}

export const MiniMusicPlayer: React.FC<MiniMusicPlayerProps> = React.memo(
  ({language, bgmTrack, musicEnabled, onToggleMusic, onNextTrack, onOpenMusicBox}) => {
    const meta = getBgmTrackMeta(bgmTrack);

    return (
      <div
        className="inline-flex items-center gap-0.5 rounded-full bg-[var(--cozy-modal-bg)]/95 border-[2.5px] border-[var(--cozy-border)] shadow-[0_3px_0_var(--cozy-border)] px-1 py-0.5 max-w-[236px] sm:max-w-[268px] gpu-layer"
        role="region"
        aria-label={t(language, 'musicBoxTitle')}
      >
        {/* Open Full Music Box Modal when tapping note icon or track title */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playTap();
            onOpenMusicBox();
          }}
          title={t(language, 'openMusicBoxBtn')}
          className="min-w-0 min-h-[44px] flex items-center gap-1.5 rounded-full pr-1.5 py-0.5 hover:bg-[var(--cozy-card-butter)] transition-colors cursor-pointer"
        >
          <span
            className={`w-8 h-8 rounded-full border-2 border-[var(--cozy-border)] flex items-center justify-center shrink-0 transition-colors ${
              musicEnabled
                ? 'bg-[#E87A3E] text-[#FFFDF5]'
                : 'bg-[var(--cozy-modal-header)] text-[var(--cozy-ink-soft)]'
            }`}
          >
            <Music
              className={`w-4 h-4 ${musicEnabled ? 'animate-note-bob' : ''}`}
              strokeWidth={2.7}
            />
          </span>
          <span
            className={`text-[11px] sm:text-xs font-extrabold truncate leading-tight ${
              musicEnabled ? 'text-[var(--cozy-ink)]' : 'text-[var(--cozy-ink-soft)]'
            }`}
          >
            {meta.title}
          </span>
        </button>

        {/* Quick Play / Pause (44x44 hitbox) */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playTap();
            onToggleMusic();
          }}
          aria-label={musicEnabled ? t(language, 'pauseBtn') : t(language, 'playBtn')}
          title={musicEnabled ? t(language, 'pauseBtn') : t(language, 'playBtn')}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <span
            className={`w-8 h-8 rounded-full border-2 border-[#4A2E1B] flex items-center justify-center transition-colors ${
              musicEnabled
                ? 'bg-[#E4F5E1] text-[#245A27] hover:bg-[#C8EBC3]'
                : 'bg-[#4CAF50] text-[#FFFDF5] hover:bg-[#3F9A43]'
            }`}
          >
            {musicEnabled ? (
              <Pause className="w-3.5 h-3.5 fill-current" strokeWidth={2.5} />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" strokeWidth={2.5} />
            )}
          </span>
        </button>

        {/* Quick Next Track (44x44 hitbox) */}
        <button
          type="button"
          onClick={() => {
            soundEngine.playTap();
            onNextTrack();
          }}
          aria-label={t(language, 'nextTrackBtn')}
          title={t(language, 'nextTrackBtn')}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <span className="w-8 h-8 rounded-full bg-[var(--cozy-card)] border-2 border-[var(--cozy-border)] text-[var(--cozy-ink)] hover:bg-[var(--cozy-card-butter)] flex items-center justify-center transition-colors">
            <SkipForward className="w-3.5 h-3.5 fill-current" strokeWidth={2.4} />
          </span>
        </button>
      </div>
    );
  }
);

MiniMusicPlayer.displayName = 'MiniMusicPlayer';
