import React, {useState} from 'react';
import {Download, Smartphone, WifiOff, X} from 'lucide-react';
import {t} from '../data/i18n';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import {Language} from '../types/game';

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  variant = 'compact',
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`cozy-btn-sm inline-flex items-center justify-center gap-2 bg-[#4CAF50] text-[#FFFDF5] font-bold hover:bg-[#3F9A43] whitespace-nowrap shrink-0 cursor-pointer ${
          variant === 'full' ? 'w-full min-h-[48px] px-5 py-3 text-sm' : 'min-h-[42px] px-3.5 py-2 text-xs'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" strokeWidth={2.6} />
        <span>{t(language, 'installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`cozy-btn-sm inline-flex items-center justify-center gap-2 bg-[#FFFDF5] text-[#4A2E1B] font-bold hover:bg-[#FFF4CC] whitespace-nowrap shrink-0 cursor-pointer ${
            variant === 'full' ? 'w-full min-h-[48px] px-5 py-3 text-sm' : 'min-h-[42px] px-3.5 py-2 text-xs'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" strokeWidth={2.6} />
          <span>{t(language, 'installIOS')}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(45,28,16,0.55)] p-4">
            <div className="cozy-card w-full max-w-sm p-6 text-[#4A2E1B]">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-display text-lg font-bold">{t(language, 'iosGuideTitle')}</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t(language, 'closeBtn')}
                  className="cozy-btn-sm min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#FFF4CC] text-[#4A2E1B] cursor-pointer"
                >
                  <X className="w-5 h-5" strokeWidth={2.6} />
                </button>
              </div>
              <div className="mt-4 space-y-2.5 text-sm font-medium text-[#755038] leading-relaxed">
                <p>{t(language, 'iosGuideStep1')}</p>
                <p>{t(language, 'iosGuideStep2')}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="cozy-btn mt-5 w-full min-h-[44px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm hover:bg-[#D6692F] cursor-pointer"
              >
                {t(language, 'closeBtn')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{language: Language}> = ({language}) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 right-4 sm:right-auto z-50 flex items-center gap-2.5 rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] shadow-[0_3px_0_#4A2E1B] px-4 py-2.5 text-xs font-bold text-[#4A2E1B]"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-[#E87A3E]" strokeWidth={2.6} />
      <span>{t(language, 'offlineBanner')}</span>
    </div>
  );
};
