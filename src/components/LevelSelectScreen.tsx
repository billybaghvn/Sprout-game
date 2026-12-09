import React from 'react';
import {ArrowLeft, Infinity as InfinityIcon, Lock, Play, Star} from 'lucide-react';
import {t} from '../data/i18n';
import {LEVELS} from '../data/levels';
import {PlayerSaveData} from '../types/game';
import {getHighestCompletedLevel, getTotalStars} from '../utils/storage';
import {CozyBackdrop} from './CozyBackdrop';

interface LevelSelectScreenProps {
  save: PlayerSaveData;
  onBack: () => void;
  onSelectLevel: (levelId: number) => void;
  onPlayEndless: () => void;
}

export const LevelSelectScreen: React.FC<LevelSelectScreenProps> = ({
  save,
  onBack,
  onSelectLevel,
  onPlayEndless,
}) => {
  const lang = save.language;
  const highestCleared = getHighestCompletedLevel(save);
  const totalStars = getTotalStars(save);

  return (
    <div className="relative h-[100dvh] w-full flex flex-col bg-[#FFF8E7] text-[#4A2E1B] overflow-hidden">
      <CozyBackdrop variant="levels" />

      <header className="relative z-20 shrink-0 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-safe pt-3 pb-2.5 flex items-center justify-between gap-2 bg-[#FFF8E7]/90 border-b-[2.5px] border-[#4A2E1B]/20">
        <button
          type="button"
          onClick={onBack}
          className="cozy-btn-sm min-h-[40px] px-2.5 sm:px-3.5 bg-[#FFFDF5] text-xs sm:text-sm font-bold text-[#4A2E1B] inline-flex items-center gap-1.5 hover:bg-[#FFF4CC] cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2.6} />
          <span>{t(lang, 'backHome')}</span>
        </button>

        <h1 className="cozy-title-stroke text-[15px] sm:text-2xl font-bold text-center leading-tight px-1">
          {t(lang, 'levelSelectTitle')}
        </h1>

        <div className="min-h-[40px] px-2.5 sm:px-3.5 rounded-xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] inline-flex items-center gap-1 text-xs sm:text-sm font-mono-num font-bold text-[#4A2E1B] shrink-0">
          <Star className="w-4 h-4 fill-[#FDE047] text-[#4A2E1B] shrink-0" strokeWidth={2.2} />
          <span>{totalStars}/36</span>
        </div>
      </header>

      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-8 pb-safe space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-bold text-[#4A2E1B] bg-[#FFFDF5] border-2 border-[#4A2E1B] rounded-xl px-3.5 py-2">
            {t(lang, 'levelSelectSubtitle')}
          </p>
          <button
            type="button"
            onClick={onPlayEndless}
            className="cozy-btn-sm min-h-[44px] px-4 bg-[#4CAF50] text-[#FFFDF5] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#3F9A43] shrink-0 cursor-pointer"
          >
            <InfinityIcon className="w-4 h-4" strokeWidth={2.6} />
            <span>{t(lang, 'endlessMode')}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {LEVELS.map((lvl) => {
            const prog = save.levels[lvl.id];
            const unlocked = lvl.id === 1 || lvl.id <= highestCleared + 1;
            const isNext = lvl.id === Math.min(12, highestCleared + 1);
            const stars = prog?.stars ?? 0;

            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(lvl.id)}
                className={`rounded-2xl p-4 text-left transition-all flex flex-col justify-between min-h-[132px] ${
                  !unlocked
                    ? 'bg-[#F5ECD3] border-[2.5px] border-[#4A2E1B]/50 opacity-75 cursor-not-allowed'
                    : isNext
                      ? 'cozy-btn bg-[#FFF4CC] hover:bg-[#FCE9A6] cursor-pointer'
                      : 'cozy-btn bg-[#FFFDF5] hover:bg-[#E4F5E1] cursor-pointer'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono-num text-xl font-bold text-[#4A2E1B]">
                    {String(lvl.id).padStart(2, '0')}
                  </span>
                  {!unlocked ? (
                    <Lock className="w-4 h-4 text-[#755038]" strokeWidth={2.5} />
                  ) : (
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= stars
                              ? 'fill-[#FDE047] text-[#4A2E1B]'
                              : 'text-[#4A2E1B]/30'
                          }`}
                          strokeWidth={2.2}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-2 space-y-1">
                  <p className="text-xs font-bold text-[#4A2E1B] line-clamp-2">
                    {lvl.title[lang].replace(/^Màn \d+ · |^Level \d+ · /, '')}
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#755038]">
                    <span>
                      {lvl.isTutorial
                        ? t(lang, 'tutorialTag')
                        : `${lvl.moves} ${t(lang, 'moves')}`}
                    </span>
                    {unlocked && (
                      <Play className="w-3.5 h-3.5 text-[#E87A3E] fill-current" strokeWidth={2.5} />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
};
