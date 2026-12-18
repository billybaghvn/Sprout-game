import React, {useEffect, useState} from 'react';
import {Sparkles, X} from 'lucide-react';
import {motion} from 'motion/react';
import {t} from '../data/i18n';
import {Language} from '../types/game';
import {soundEngine} from '../utils/audio';

export interface SpotlightStepSpec {
  targetTestId: string;
  title: string;
  body: string;
  ctaLabel?: string;
  allowTargetClick?: boolean;
}

interface FeatureSpotlightOverlayProps {
  language: Language;
  activeStep: SpotlightStepSpec;
  stepIndex: number;
  totalSteps: number;
  onNext: () => void;
  onSkip: () => void;
}

interface TargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const FeatureSpotlightOverlay: React.FC<FeatureSpotlightOverlayProps> = ({
  language,
  activeStep,
  stepIndex,
  totalSteps,
  onNext,
  onSkip,
}) => {
  const [rect, setRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState<{w: number; h: number}>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  useEffect(() => {
    let cancelled = false;

    const getTargetEl = () =>
      document.querySelector(`[data-testid="${activeStep.targetTestId}"]`) as HTMLElement | null;

    const measure = () => {
      if (cancelled || typeof window === 'undefined') return;
      setViewport({w: window.innerWidth, h: window.innerHeight});
      const el = getTargetEl();
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) {
        setRect(null);
        return;
      }
      setRect({
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      });
    };

    const ensureVisibleAndMeasure = () => {
      const el = getTargetEl();
      if (el && typeof window !== 'undefined') {
        const r = el.getBoundingClientRect();
        const isClipped =
          r.top < 24 ||
          r.bottom > window.innerHeight - 24 ||
          r.left < 8 ||
          r.right > window.innerWidth - 8;
        if (isClipped) {
          el.scrollIntoView({behavior: 'smooth', block: 'center', inline: 'nearest'});
        }
      }
      measure();
    };

    ensureVisibleAndMeasure();
    // Re-measure frequently while smooth scroll settles so the cutout locks cleanly onto the target
    const pollId = window.setInterval(measure, 45);
    const stopPollTimer = window.setTimeout(() => {
      window.clearInterval(pollId);
      measure();
    }, 650);

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelled = true;
      window.clearInterval(pollId);
      window.clearTimeout(stopPollTimer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [activeStep.targetTestId]);

  const pad = 6;
  const cutout = rect
    ? {
        left: Math.max(4, rect.left - pad),
        top: Math.max(4, rect.top - pad),
        width: rect.width + pad * 2,
        height: rect.height + pad * 2,
      }
    : null;

  const cardMaxWidth = Math.min(340, viewport.w - 24);
  const spaceBelow = cutout ? viewport.h - (cutout.top + cutout.height) : viewport.h * 0.5;
  const spaceAbove = cutout ? cutout.top : viewport.h * 0.5;
  const placeBelow = spaceBelow >= 190 || spaceBelow >= spaceAbove;

  let cardTop = Math.max(16, viewport.h * 0.5 - 95);
  if (cutout) {
    if (placeBelow) {
      cardTop = Math.min(viewport.h - 196, cutout.top + cutout.height + 14);
    } else {
      cardTop = Math.max(14, cutout.top - 190);
    }
  }

  const targetCenterX = cutout ? cutout.left + cutout.width / 2 : viewport.w / 2;
  const cardLeft = Math.min(
    Math.max(12, targetCenterX - cardMaxWidth / 2),
    Math.max(12, viewport.w - cardMaxWidth - 12)
  );

  const isLastStep = stepIndex >= totalSteps - 1;
  const primaryLabel =
    activeStep.ctaLabel ?? (isLastStep ? t(language, 'tourDoneBtn') : t(language, 'tourNextBtn'));

  return (
    <div
      data-testid="feature-spotlight-overlay"
      className="fixed inset-0 z-[170] select-none"
      role="dialog"
      aria-modal="true"
      aria-label={activeStep.title}
    >
      {/* Backdrop: either 4-panel or cutout shadow */}
      {cutout ? (
        <>
          {/* Click-blocking backdrop outside cutout */}
          <div
            className="fixed inset-0 bg-transparent"
            onClick={() => {
              soundEngine.playTap();
              onNext();
            }}
          />
          <div
            aria-hidden="true"
            className="fixed rounded-2xl border-[3px] border-[#FDE047] pointer-events-none transition-all duration-200"
            style={{
              left: cutout.left,
              top: cutout.top,
              width: cutout.width,
              height: cutout.height,
              boxShadow: '0 0 0 9999px rgba(45, 28, 16, 0.64)',
            }}
          />
          {activeStep.allowTargetClick && (
            <button
              type="button"
              aria-label={activeStep.title}
              onClick={() => {
                const target = document.querySelector(
                  `[data-testid="${activeStep.targetTestId}"]`
                ) as HTMLElement | null;
                onNext();
                if (target) {
                  window.setTimeout(() => target.click(), 30);
                }
              }}
              style={{
                left: cutout.left,
                top: cutout.top,
                width: cutout.width,
                height: cutout.height,
              }}
              className="fixed rounded-2xl bg-transparent cursor-pointer focus:outline-none"
            />
          )}
        </>
      ) : (
        <div
          className="fixed inset-0 bg-[rgba(45,28,16,0.64)]"
          onClick={() => {
            soundEngine.playTap();
            onNext();
          }}
        />
      )}

      {/* Floating Neo-Cozy Tooltip Card */}
      <motion.div
        key={`${activeStep.targetTestId}-${stepIndex}`}
        initial={{opacity: 0, scale: 0.94, y: placeBelow ? -6 : 6}}
        animate={{opacity: 1, scale: 1, y: 0}}
        transition={{duration: 0.18, ease: 'easeOut'}}
        style={{
          left: cardLeft,
          top: cardTop,
          width: cardMaxWidth,
        }}
        className="fixed z-10 cozy-card bg-[var(--cozy-modal-bg)] border-[3px] border-[var(--cozy-border)] text-[var(--cozy-ink)] p-4 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-[#FFF4CC] border-2 border-[#4A2E1B] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#E87A3E]" strokeWidth={2.5} />
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-[var(--cozy-ink)] leading-tight">
                {activeStep.title}
              </h3>
              {totalSteps > 1 && (
                <span className="text-[10px] font-mono-num font-bold text-[var(--cozy-ink-soft)]">
                  {stepIndex + 1} / {totalSteps}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onSkip();
            }}
            aria-label={t(language, 'tourSkipBtn')}
            className="w-7 h-7 rounded-lg bg-[var(--cozy-card)] border-2 border-[var(--cozy-border)] flex items-center justify-center text-[var(--cozy-ink-soft)] hover:bg-[var(--cozy-card-butter)] cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" strokeWidth={2.6} />
          </button>
        </div>

        <p className="text-xs sm:text-sm font-semibold text-[var(--cozy-ink-soft)] leading-relaxed">
          {activeStep.body}
        </p>

        <div className="flex items-center justify-end gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onSkip();
            }}
            className="cozy-btn-sm min-h-[36px] px-3 bg-[var(--cozy-card)] text-[var(--cozy-ink-soft)] text-xs font-bold hover:bg-[var(--cozy-card-butter)] cursor-pointer"
          >
            {t(language, 'tourSkipBtn')}
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              onNext();
            }}
            className="cozy-btn-sm min-h-[36px] px-4 bg-[#E87A3E] text-[#FFFDF5] text-xs font-bold hover:bg-[#D6692F] cursor-pointer"
          >
            {primaryLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
