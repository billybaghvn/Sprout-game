import React, {useEffect, useRef, useState} from 'react';
import {Capacitor} from '@capacitor/core';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ClipboardCopy,
  Coffee,
  Download,
  ExternalLink,
  Moon,
  Music,
  Share2,
  Smartphone,
  Sparkles,
  Sun,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {motion} from 'motion/react';
import pkg from '../../package.json';
import {ENABLE_SUPPORT_CARD, GUMROAD_TIP_URL} from '../config/supportConfig';
import {t} from '../data/i18n';
import {LEVELS} from '../data/levels';
import {PlayerSaveData} from '../types/game';
import {soundEngine} from '../utils/audio';
import {
  getHighestCompletedLevel,
  getTodayKey,
  getTotalStars,
  parseAndValidateBackupFile,
} from '../utils/storage';
import {PWAInstallButton} from './PWAInstallButton';

function computeBackupChecksum(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function buildSignedBackupPayload(save: PlayerSaveData): {
  exportedAt: string;
  fileName: string;
  jsonText: string;
} {
  const exportedAt = new Date().toISOString();
  const updatedSave: PlayerSaveData = {
    ...save,
    lastExportedAt: exportedAt,
    lastSavedAt: exportedAt,
  };
  const envelope = {
    app: 'SproutMatch',
    schemaVersion: save.version,
    exportedAt,
    checksum: computeBackupChecksum(JSON.stringify(updatedSave)),
    data: updatedSave,
  };
  const dateTag = getTodayKey().replace(/-/g, '');
  return {
    exportedAt,
    fileName: `sprouts-loft-account-${dateTag}.json`,
    jsonText: JSON.stringify(envelope, null, 2),
  };
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand below for restricted WebViews
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

interface AccountModalProps {
  save: PlayerSaveData;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<PlayerSaveData>) => void;
  onOpenMusicBox: () => void;
  onExportBackup: () => void;
  onRestoreBackup: (restored: PlayerSaveData) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  save,
  onClose,
  onUpdateSettings,
  onOpenMusicBox,
  onExportBackup,
  onRestoreBackup,
}) => {
  const lang = save.language;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<{type: 'ok' | 'err'; text: string} | null>(null);
  const [pendingRestore, setPendingRestore] = useState<PlayerSaveData | null>(null);
  const [backupExpanded, setBackupExpanded] = useState(false);
  const [pastedBackupCode, setPastedBackupCode] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isNativeOrAndroidWebView =
    Capacitor.isNativePlatform() ||
    (typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent));

  const totalStars = getTotalStars(save);
  const clearedCount = Object.values(save.levels).filter((l) => l.completed).length;
  const unlockedCrittersCount = Object.values(save.critters).filter((c) => c.unlocked).length;

  const formatDate = (iso: string | null) => {
    if (!iso) return t(lang, 'neverExported');
    try {
      return new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16);
    }
  };

  const handleCopyBackupCode = async () => {
    const {exportedAt, jsonText} = buildSignedBackupPayload(save);
    const copied = await copyTextWithFallback(jsonText);
    if (copied) {
      soundEngine.playSpecialCreate();
      onUpdateSettings({lastExportedAt: exportedAt});
      setStatusMsg({type: 'ok', text: t(lang, 'backupCopiedToast')});
    } else {
      setStatusMsg({type: 'err', text: t(lang, 'backupCopyFailedError')});
    }
  };

  const handleExport = async () => {
    if (!isNativeOrAndroidWebView) {
      onExportBackup();
      setStatusMsg({type: 'ok', text: t(lang, 'backupAlertSavedToast')});
      return;
    }

    const {exportedAt, fileName, jsonText} = buildSignedBackupPayload(save);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const jsonFile = new File([jsonText], fileName, {type: 'application/json'});
      const canShareFile =
        typeof navigator.canShare === 'function' && navigator.canShare({files: [jsonFile]});
      if (canShareFile) {
        try {
          await navigator.share({
            files: [jsonFile],
            title: "Sprout Match Account Backup",
          });
          soundEngine.playSpecialCreate();
          onUpdateSettings({lastExportedAt: exportedAt});
          setStatusMsg({type: 'ok', text: t(lang, 'backupSharedToast')});
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return;
          }
          // Fall through to clipboard backup if Web Share fails
        }
      } else {
        try {
          await navigator.share({title: "Sprout Match Backup", text: jsonText});
          soundEngine.playSpecialCreate();
          onUpdateSettings({lastExportedAt: exportedAt});
          setStatusMsg({type: 'ok', text: t(lang, 'backupSharedToast')});
          return;
        } catch {
          // User cancelled the system share sheet or share is unsupported:
          // fall through to clipboard backup (copyBackupCode) below.
        }
      }
    }

    await handleCopyBackupCode();
  };

  const handlePasteRestore = () => {
    const trimmed = pastedBackupCode.trim();
    if (!trimmed) {
      setStatusMsg({type: 'err', text: t(lang, 'importInvalidError')});
      return;
    }
    const result = parseAndValidateBackupFile(trimmed);
    if (!result.valid || !result.data) {
      setStatusMsg({type: 'err', text: t(lang, 'importInvalidError')});
      setPendingRestore(null);
    } else {
      soundEngine.playTap();
      setStatusMsg(null);
      setPendingRestore(result.data);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateBackupFile(content);
      if (!result.valid || !result.data) {
        setStatusMsg({type: 'err', text: t(lang, 'importInvalidError')});
        setPendingRestore(null);
      } else {
        setStatusMsg(null);
        setPendingRestore(result.data);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    onRestoreBackup(pendingRestore);
    setPendingRestore(null);
    setStatusMsg({type: 'ok', text: t(lang, 'importSuccess')});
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
        className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-[var(--cozy-modal-bg)] border-[3px] border-[var(--cozy-border)] text-[var(--cozy-ink)] shadow-[0_6px_0_var(--cozy-border)] pb-safe"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-[var(--cozy-modal-header)] border-b-[3px] border-[var(--cozy-border)] px-6 py-4">
          <h2 className="font-display text-xl font-bold text-[var(--cozy-ink)]">{t(lang, 'accountModalTitle')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'closeBtn')}
            className="cozy-btn-sm min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#FFFDF5] text-[#4A2E1B] hover:bg-[#FFF4CC] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={2.6} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-6">
          {/* Player Name & Stats Summary */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-[#755038]">
              {t(lang, 'playerNameLabel')}
            </label>
            <input
              type="text"
              maxLength={24}
              value={save.playerName}
              onChange={(e) => onUpdateSettings({playerName: e.target.value})}
              className="w-full min-h-[44px] rounded-xl bg-[#FFFDF5] border-[2.5px] border-[#4A2E1B] px-4 py-2.5 text-sm font-bold text-[#4A2E1B] focus:outline-none focus:ring-2 focus:ring-[#E87A3E]"
            />
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFF4CC] border-2 border-[#4A2E1B] leading-none">
                <span>{t(lang, 'completedLevels')}:</span>
                <span className="font-mono-num">
                  {clearedCount}/{LEVELS.length}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDE8E1] border-2 border-[#4A2E1B] leading-none">
                <span>{t(lang, 'starsCount')}:</span>
                <span className="font-mono-num">{totalStars}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E4F5E1] border-2 border-[#4A2E1B] leading-none">
                <span>{t(lang, 'unlockedCritters')}:</span>
                <span className="font-mono-num">{unlockedCrittersCount}/8</span>
              </span>
            </div>
          </div>

          {/* Theme, Audio, Haptics & High Graphics */}
          <div className="space-y-3 pt-4 border-t-[2.5px] border-[var(--cozy-border)]/30">
            {/* Daylight / Cozy Night Theme Switcher */}
            <div className="rounded-2xl bg-[var(--cozy-card)] border-2 border-[var(--cozy-border)] p-3.5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-sm font-bold">
                {(save.theme ?? 'light') === 'dark' ? (
                  <Moon className="w-4 h-4 text-[var(--cozy-accent)] shrink-0" strokeWidth={2.5} />
                ) : (
                  <Sun className="w-4 h-4 text-[#E87A3E] shrink-0" strokeWidth={2.5} />
                )}
                <span>{t(lang, 'themeLabel')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    onUpdateSettings({theme: 'light'});
                  }}
                  className={`cozy-btn-sm min-h-[36px] px-3 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                    (save.theme ?? 'light') === 'light'
                      ? 'bg-[#FDE047] text-[#4A2E1B]'
                      : 'bg-[var(--cozy-modal-bg)] text-[var(--cozy-ink-soft)]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <span>{t(lang, 'themeDaylight')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTap();
                    onUpdateSettings({theme: 'dark'});
                  }}
                  className={`cozy-btn-sm min-h-[36px] px-3 inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                    save.theme === 'dark'
                      ? 'bg-[#F5B963] text-[#241911]'
                      : 'bg-[var(--cozy-modal-bg)] text-[var(--cozy-ink-soft)]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" strokeWidth={2.5} />
                  <span>{t(lang, 'themeCozyNight')}</span>
                </button>
              </div>
            </div>

            {/* Compact Music (BGM): On/Off + Volume Slider + Open Music Box button */}
            <div className="rounded-2xl bg-[#FFFDF5] border-2 border-[#4A2E1B] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold min-w-0">
                  <Music
                    className={`w-4 h-4 shrink-0 ${save.musicEnabled ? 'text-[#E87A3E]' : 'text-[#755038]'}`}
                    strokeWidth={2.5}
                  />
                  <span className="truncate">{t(lang, 'musicLabel')}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTap();
                      onOpenMusicBox();
                    }}
                    className="cozy-btn-sm min-h-[36px] px-2.5 bg-[#FFF4CC] text-[#4A2E1B] hover:bg-[#FCE9A6] text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    {t(lang, 'openMusicBoxBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextEnabled = !save.musicEnabled;
                      onUpdateSettings({musicEnabled: nextEnabled});
                      if (nextEnabled) {
                        soundEngine.musicEnabled = true;
                        soundEngine.unlockAndStartMusic();
                      }
                    }}
                    className={`cozy-btn-sm min-h-[36px] px-3.5 text-xs font-bold cursor-pointer ${
                      save.musicEnabled
                        ? 'bg-[#4CAF50] text-[#FFFDF5]'
                        : 'bg-[#FFF8E7] text-[#755038]'
                    }`}
                  >
                    {save.musicEnabled ? t(lang, 'onLabel') : t(lang, 'offLabel')}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(save.musicVolume * 100)}
                  onChange={(e) =>
                    onUpdateSettings({musicVolume: Number(e.target.value) / 100})
                  }
                  aria-label={t(lang, 'musicLabel')}
                  className="w-full accent-[#E87A3E] cursor-pointer"
                />
                <span className="font-mono-num text-xs font-bold w-10 text-right">
                  {Math.round(save.musicVolume * 100)}%
                </span>
              </div>
            </div>

            {/* SFX + Volume */}
            <div className="rounded-2xl bg-[#FFFDF5] border-2 border-[#4A2E1B] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-sm font-bold">
                  {save.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-[#4CAF50]" strokeWidth={2.5} />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#755038]" strokeWidth={2.5} />
                  )}
                  <span>{t(lang, 'sfxLabel')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({soundEnabled: !save.soundEnabled})}
                  className={`cozy-btn-sm min-h-[38px] px-4 text-xs font-bold cursor-pointer ${
                    save.soundEnabled
                      ? 'bg-[#4CAF50] text-[#FFFDF5]'
                      : 'bg-[#FFF8E7] text-[#755038]'
                  }`}
                >
                  {save.soundEnabled ? t(lang, 'onLabel') : t(lang, 'offLabel')}
                </button>
              </div>
              {save.soundEnabled && (
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(save.sfxVolume * 100)}
                    onChange={(e) =>
                      onUpdateSettings({sfxVolume: Number(e.target.value) / 100})
                    }
                    aria-label={t(lang, 'sfxLabel')}
                    className="w-full accent-[#4CAF50] cursor-pointer"
                  />
                  <span className="font-mono-num text-xs font-bold w-10 text-right">
                    {Math.round(save.sfxVolume * 100)}%
                  </span>
                </div>
              )}
            </div>

            {/* Haptics */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-sm font-bold">
                <Smartphone className="w-4 h-4 text-[#4CAF50]" strokeWidth={2.5} />
                <span>{t(lang, 'hapticsLabel')}</span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({hapticsEnabled: !save.hapticsEnabled})}
                className={`cozy-btn-sm min-h-[40px] px-4 text-xs font-bold cursor-pointer ${
                  save.hapticsEnabled
                    ? 'bg-[#4CAF50] text-[#FFFDF5]'
                    : 'bg-[#FFFDF5] text-[#755038]'
                }`}
              >
                {save.hapticsEnabled ? t(lang, 'onLabel') : t(lang, 'offLabel')}
              </button>
            </div>

            {/* High Graphics Toggle */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold min-w-0">
                <Sparkles className="w-4 h-4 text-[#E87A3E] shrink-0" strokeWidth={2.5} aria-hidden="true" />
                <span className="whitespace-nowrap">{t(lang, 'highGraphicsLabel')}</span>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({highGraphics: !save.highGraphics})}
                className={`cozy-btn-sm min-h-[40px] px-3 text-xs font-bold shrink-0 cursor-pointer ${
                  save.highGraphics
                    ? 'bg-[#E87A3E] text-[#FFFDF5]'
                    : 'bg-[#E4F5E1] text-[#245A27]'
                }`}
              >
                {save.highGraphics
                  ? t(lang, 'highGraphicsOnDesc')
                  : t(lang, 'highGraphicsOffDesc')}
              </button>
            </div>
          </div>

          {/* PWA Install on Android/iOS */}
          <PWAInstallButton language={lang} variant="full" />

          {/* Support Sprout (100% English-Only) */}
          {ENABLE_SUPPORT_CARD && (
            <div className="rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] p-4 space-y-3 shadow-[0_3px_0_#4A2E1B]">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E87A3E] border-2 border-[#4A2E1B] flex items-center justify-center shrink-0 text-[#FFFDF5]">
                  <Coffee className="w-5 h-5" strokeWidth={2.5} />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <h3 className="font-display text-base font-bold text-[#4A2E1B] leading-snug">
                    Buy Sprout a Coffee
                  </h3>
                  <p className="text-xs font-medium text-[#755038] leading-relaxed">
                    100% free &amp; ad-free. Your support helps me build more levels!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  window.open(GUMROAD_TIP_URL, '_blank', 'noopener,noreferrer');
                }}
                className="cozy-btn min-h-[44px] w-full inline-flex items-center justify-center gap-2 bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm px-4 py-2.5 hover:bg-[#D6692F] cursor-pointer"
              >
                <span>Gumroad Tip Jar</span>
                <ExternalLink className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              </button>
            </div>
          )}

          {/* Local Save File Export / Import (Collapsible at bottom) */}
          <div className="pt-4 border-t-[2.5px] border-[#4A2E1B]/20">
            <button
              type="button"
              onClick={() => {
                soundEngine.playTap();
                setBackupExpanded((prev) => !prev);
              }}
              aria-expanded={backupExpanded || Boolean(pendingRestore) || Boolean(statusMsg)}
              className="w-full min-h-[44px] flex items-center justify-between gap-3 rounded-2xl bg-[#FFFDF5] border-2 border-[#4A2E1B] px-4 py-2.5 text-left cursor-pointer hover:bg-[#FFF4CC]"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#4A2E1B]">
                  {t(lang, 'accountBackup')}
                </div>
                <div className="text-[11px] font-semibold text-[#755038] truncate">
                  {t(lang, 'lastExportLabel')}: {formatDate(save.lastExportedAt)}
                </div>
              </div>
              <ChevronDown
                className={`w-4 h-4 shrink-0 text-[#4A2E1B] transition-transform duration-200 ${
                  backupExpanded || pendingRestore || statusMsg ? 'rotate-180' : ''
                }`}
                strokeWidth={2.5}
              />
            </button>

            {(backupExpanded || pendingRestore || statusMsg) && (
              <div className="space-y-3 pt-3">
                <p className="text-sm font-medium text-[#755038] leading-relaxed">
                  {t(lang, 'accountModalDesc')}
                </p>

                {statusMsg && (
                  <div
                    className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-bold border-2 border-[#4A2E1B] ${
                      statusMsg.type === 'ok'
                        ? 'bg-[#E4F5E1] text-[#245A27]'
                        : 'bg-[#FDE8E1] text-[#9A2E20]'
                    }`}
                  >
                    {statusMsg.type === 'ok' ? (
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-[#4CAF50]" strokeWidth={2.5} />
                    ) : (
                      <AlertCircle className="w-5 h-5 shrink-0 text-[#E85D4A]" strokeWidth={2.5} />
                    )}
                    <span>{statusMsg.text}</span>
                  </div>
                )}

                {pendingRestore ? (
                  <div className="rounded-2xl bg-[#FFF4CC] border-[2.5px] border-[#4A2E1B] p-4 space-y-3 shadow-[0_3px_0_#4A2E1B]">
                    <p className="font-bold text-sm text-[#4A2E1B]">{t(lang, 'importConfirmTitle')}</p>
                    <p className="text-xs font-medium text-[#755038]">{t(lang, 'importConfirmDesc')}</p>
                    <div className="text-xs font-mono-num font-bold text-[#4A2E1B] space-y-1">
                      <div>
                        {pendingRestore.playerName} · {t(lang, 'playLevel')} {getHighestCompletedLevel(pendingRestore)}
                      </div>
                      <div>
                        {t(lang, 'starsCount')}: {getTotalStars(pendingRestore)} · {t(lang, 'treatsCount')}:{' '}
                        {pendingRestore.treats}
                      </div>
                    </div>
                    <div className="flex gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={confirmRestore}
                        className="cozy-btn-sm flex-1 min-h-[44px] bg-[#E87A3E] text-[#FFFDF5] font-bold text-xs px-4 py-2 hover:bg-[#D6692F] cursor-pointer"
                      >
                        {t(lang, 'confirmRestoreBtn')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingRestore(null)}
                        className="cozy-btn-sm min-h-[44px] bg-[#FFFDF5] text-[#4A2E1B] px-4 py-2 text-xs font-bold hover:bg-[#F5ECD3] cursor-pointer"
                      >
                        {t(lang, 'cancelBtn')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => void handleExport()}
                        className="cozy-btn min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#E87A3E] text-[#FFFDF5] font-bold text-sm px-4 py-3 hover:bg-[#D6692F] cursor-pointer"
                      >
                        {isNativeOrAndroidWebView ? (
                          <Share2 className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                        ) : (
                          <Download className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                        )}
                        <span className="truncate">
                          {t(lang, isNativeOrAndroidWebView ? 'shareExportBackupBtn' : 'downloadSaveBtn')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="cozy-btn min-h-[48px] inline-flex items-center justify-center gap-2 bg-[#E8C59E] text-[#4A2E1B] font-bold text-sm px-4 py-3 hover:bg-[#D5A876] cursor-pointer"
                      >
                        <Upload className="w-4 h-4 shrink-0" strokeWidth={2.6} />
                        <span className="truncate">{t(lang, 'importSaveBtn')}</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".json,application/json"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyBackupCode()}
                      className="cozy-btn-sm w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#FFF4CC] text-[#4A2E1B] font-bold text-xs px-4 py-2 hover:bg-[#FCE9A6] cursor-pointer"
                    >
                      <ClipboardCopy className="w-4 h-4 shrink-0" strokeWidth={2.5} />
                      <span>{t(lang, 'copyBackupCodeBtn')}</span>
                    </button>

                    {/* Paste JSON Backup Code Restore */}
                    <div className="rounded-2xl bg-[#FFFDF5] border-2 border-[#4A2E1B] p-3 space-y-2">
                      <label className="block text-xs font-bold text-[#755038]">
                        {t(lang, 'pasteRestoreTitle')}
                      </label>
                      <textarea
                        rows={3}
                        value={pastedBackupCode}
                        onChange={(e) => setPastedBackupCode(e.target.value)}
                        placeholder={t(lang, 'pasteRestorePlaceholder')}
                        className="w-full rounded-xl bg-[#FFF8E7] border-2 border-[#4A2E1B]/45 px-3 py-2 text-xs font-mono-num text-[#4A2E1B] focus:outline-none focus:border-[#E87A3E]"
                      />
                      <button
                        type="button"
                        onClick={handlePasteRestore}
                        className="cozy-btn-sm w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#E4F5E1] text-[#245A27] font-bold text-xs px-4 py-2 hover:bg-[#D0ECCB] cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                        <span>{t(lang, 'pasteRestoreBtn')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Game Version */}
          <div className="pt-3 border-t-[2.5px] border-[var(--cozy-border)]/20 flex items-center justify-between text-xs font-bold text-[var(--cozy-ink-soft)]">
            <span>{t(lang, 'appVersionLabel')}</span>
            <span
              data-testid="settings-app-version"
              className="font-mono-num px-2.5 py-1 rounded-lg bg-[var(--cozy-card)] border-2 border-[var(--cozy-border)] text-[var(--cozy-ink)]"
            >
              v{pkg.version}
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
