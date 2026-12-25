import React, {useEffect, useState} from 'react';
import {AlertTriangle, CheckCircle2, Download, ArrowRight} from 'lucide-react';
import {motion} from 'motion/react';
import {t} from '../data/i18n';
import {Language} from '../types/game';

interface TutorialBackupWarningModalProps {
  language: Language;
  onDownloadAccount: () => void;
  onContinue: () => void;
}

export const TutorialBackupWarningModal: React.FC<TutorialBackupWarningModalProps> = ({
  language,
  onDownloadAccount,
  onContinue,
}) => {
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onContinue();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onContinue]);

  const handleDownload = () => {
    onDownloadAccount();
    setDownloaded(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-alert-heading"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[rgba(45,28,16,0.55)] p-4"
    >
      <motion.div
        initial={{opacity: 0, scale: 0.92, y: 12}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
        className="w-full max-w-md rounded-3xl bg-[#F7F3E8] text-[#1D2B22] border-2 border-[#E89B2D] shadow-2xl overflow-hidden"
      >
        {/* Amber Warning Header */}
        <div className="bg-[#FFF2D6] border-b border-[#E89B2D]/35 px-6 py-4 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E89B2D] text-[#1F1507] flex items-center justify-center shrink-0 shadow-sm">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#9A5B0B] tracking-wide">
              {t(language, 'backupAlertBadge')}
            </p>
            <h2 id="backup-alert-heading" className="font-display text-xl font-bold text-[#1D2B22] leading-snug">
              {t(language, 'backupAlertTitle')}
            </h2>
          </div>
        </div>

        {/* Warning Body */}
        <div className="px-6 py-5 space-y-3.5 text-sm leading-relaxed text-[#2F4136]">
          <p>{t(language, 'backupAlertBody')}</p>
          <p className="font-semibold text-[#1D2B22]">{t(language, 'backupAlertRecommend')}</p>

          {downloaded && (
            <div className="flex items-center gap-2.5 rounded-xl bg-[#DFF6EA] border border-[#34B37E]/40 px-4 py-3 text-[#145335] font-medium">
              <CheckCircle2 className="w-5 h-5 shrink-0 text-[#1F8A59]" />
              <span>{t(language, 'backupAlertSavedToast')}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 pb-6 pt-2 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#E89B2D] text-[#1D1306] font-bold text-sm px-5 py-3 shadow-md hover:bg-[#F3A83B] active:scale-[0.98] transition-all cursor-pointer"
          >
            <Download className="w-5 h-5 shrink-0" />
            <span>{t(language, 'backupAlertDownloadCta')}</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1D3B2D] text-[#F7F3E8] font-semibold text-sm px-5 py-2.5 hover:bg-[#264C3A] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>{t(language, 'backupAlertLaterCta')}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </motion.div>
    </div>
  );
};
