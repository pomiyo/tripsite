import React, { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Download,
  ExternalLink,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {
  canTriggerPwaInstall,
  isAndroidDevice,
  isInAppBrowser,
  isIosDevice,
  subscribePwaInstall,
  triggerPwaInstall,
} from '../utils/offline';

export type InstallPlatform = 'iphone' | 'android';

interface InstallOnboardingModalProps {
  open: boolean;
  onCloseLater: () => void;
  onDismissForever: () => void;
  onGoToOfflineMap?: () => void;
}

const IPHONE_STEPS = [
  {
    num: '1',
    title: 'Open in Safari',
    detail:
      'Make sure this trip guide is open in Apple Safari. If you opened it from Messenger, tap the Safari compass icon (bottom right) or ⋯ → Open in Safari first.',
    icon: Compass,
  },
  {
    num: '2',
    title: 'Tap the Share button',
    detail:
      'Tap the Share icon (square with an upward arrow) in Safari’s bottom toolbar. On compact iOS bars, tap ⋯ first if Share is tucked away.',
    icon: Share,
  },
  {
    num: '3',
    title: 'Tap “Add to Home Screen”',
    detail:
      'Scroll down the Share sheet and tap Add to Home Screen (with the + square icon).',
    icon: PlusSquare,
  },
  {
    num: '4',
    title: 'Tap “Add” at the top right',
    detail:
      'Bantayan Trip will appear on your Home Screen like a native app—full-screen and ready offline.',
    icon: Check,
  },
];

const ANDROID_STEPS = [
  {
    num: '1',
    title: 'Open in Google Chrome',
    detail:
      'If you opened this link inside Messenger or Facebook, tap ⋮ (top right) → Open in Chrome first.',
    icon: ExternalLink,
  },
  {
    num: '2',
    title: 'Tap the Menu icon (⋮)',
    detail:
      'Tap the three vertical dots in the top-right corner of Chrome (or tap the one-tap Install App button above if available).',
    icon: MoreVertical,
  },
  {
    num: '3',
    title: 'Tap “Add to Home screen” or “Install app”',
    detail:
      'Choose Install app (or Add to Home screen → Install) from the Chrome menu.',
    icon: Download,
  },
  {
    num: '4',
    title: 'Confirm “Install” / “Add”',
    detail:
      'The Bantayan Trip icon is now on your Home Screen for instant, full-screen offline access.',
    icon: Check,
  },
];

export const InstallOnboardingModal: React.FC<InstallOnboardingModalProps> = ({
  open,
  onCloseLater,
  onDismissForever,
  onGoToOfflineMap,
}) => {
  const [platform, setPlatform] = useState<InstallPlatform>(() => {
    if (isAndroidDevice()) return 'android';
    if (isIosDevice()) return 'iphone';
    return 'iphone';
  });
  const [canNativeInstall, setCanNativeInstall] = useState<boolean>(() =>
    canTriggerPwaInstall()
  );
  const [installing, setInstalling] = useState<boolean>(false);
  const inAppBrowser = isInAppBrowser();

  useEffect(() => {
    const unsub = subscribePwaInstall(() => {
      setCanNativeInstall(canTriggerPwaInstall());
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseLater();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCloseLater]);

  if (!open) return null;

  const handleNativeInstall = async () => {
    setInstalling(true);
    const outcome = await triggerPwaInstall();
    setInstalling(false);
    if (outcome === 'accepted') {
      onDismissForever();
    }
  };

  const steps = platform === 'iphone' ? IPHONE_STEPS : ANDROID_STEPS;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onCloseLater}
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-onboarding-title"
    >
      <div
        className="animate-panel frosted-rim-top flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-black/15 bg-[#FAF8F3]/95 shadow-2xl backdrop-blur-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Masthead */}
        <div className="flex items-start justify-between gap-3 border-b border-black/8 bg-white/75 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ECD06F]/60 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.07em] text-[#000000]">
              <WifiOff className="h-3 w-3" />
              Offline App Setup
            </p>
            <h2
              id="install-onboarding-title"
              className="font-editorial mt-1.5 text-[28px] leading-[1.08] text-[#000000] sm:text-3xl"
            >
              Add to Your Home Screen
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4A4A4A]">
              Launch Bantayan Trip full-screen like a real app—maps, itinerary,
              budget &amp; SOS hotlines stay ready even with zero signal.
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseLater}
            aria-label="Close installation guide"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#4A4A4A] transition hover:bg-black/6 hover:text-[#000000]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 coastal-scroll">
          {/* One-Tap Install Banner (when Chrome / Edge exposes native install prompt) */}
          {canNativeInstall && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-black/15 bg-[#000000] p-4 text-white sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <div className="pharrell-yellow-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-xl">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#ECD06F]">
                    Instant One-Tap Install Available
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/75">
                    Your browser supports adding Bantayan Trip directly in one
                    tap.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNativeInstall}
                disabled={installing}
                className="pharrell-yellow-pill inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition active:scale-95 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {installing ? 'Installing…' : 'Install App Now'}
              </button>
            </div>
          )}

          {/* In-App Browser Heads-Up (Messenger / Facebook / Instagram) */}
          {inAppBrowser && (
            <div className="rounded-xl border border-[#FF9398] bg-[#FF9398]/20 p-3 text-xs leading-relaxed text-[#000000]">
              <p className="font-bold">Opened inside Messenger / In-App Browser?</p>
              <p className="mt-0.5 text-[11.5px] text-[#2A2A2A]">
                In-app browsers hide the “Add to Home Screen” button. First open
                this page in{' '}
                <strong>{platform === 'iphone' ? 'Safari' : 'Chrome'}</strong>,
                then follow the steps below.
              </p>
            </div>
          )}

          {/* iPhone vs Android Platform Toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#000000] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPlatform('iphone')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 transition ${
                platform === 'iphone'
                  ? 'bg-[#ECD06F] text-[#000000]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              iPhone (Safari)
            </button>
            <button
              type="button"
              onClick={() => setPlatform('android')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 transition ${
                platform === 'android'
                  ? 'bg-[#FF9398] text-[#000000]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Android (Chrome)
            </button>
          </div>

          {/* Step-by-Step Guide Cards */}
          <ol className="space-y-2.5">
            {steps.map((step) => {
              const StepIcon = step.icon;
              return (
                <li
                  key={`${platform}-${step.num}`}
                  className="flex items-start gap-3 rounded-xl border border-black/10 bg-white/85 p-3.5 shadow-2xs"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#000000] text-[#ECD06F]">
                    <StepIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num rounded bg-[#ECD06F]/55 px-1.5 py-0.2 text-[10px] font-bold text-[#000000]">
                        Step {step.num}
                      </span>
                      <p className="text-xs font-bold text-[#000000]">
                        {step.title}
                      </p>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#4A4A4A]">
                      {step.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Pro-Tip Banner for Offline Map */}
          <div className="flex items-start justify-between gap-3 rounded-xl border border-black/10 bg-[#ECD06F]/22 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#000000]">
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#000000]" />
              <span>
                <strong>Pro tip:</strong> Before boarding the ferry, tap{' '}
                <strong>Save Bantayan Map Offline</strong> in the Guide tab so
                street maps load even with no signal.
              </span>
            </div>
            {onGoToOfflineMap && (
              <button
                type="button"
                onClick={onGoToOfflineMap}
                className="shrink-0 rounded-md bg-[#000000] px-2.5 py-1 text-[10.5px] font-semibold text-[#ECD06F] hover:bg-[#1f1f1f]"
              >
                Open
              </button>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 bg-white/80 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onDismissForever}
            className="text-xs font-medium text-[#76736C] underline-offset-2 transition hover:text-[#000000] hover:underline"
          >
            Don’t show again
          </button>
          <button
            type="button"
            onClick={onCloseLater}
            className="rounded-xl bg-[#000000] px-5 py-2 text-xs font-semibold text-[#ECD06F] transition hover:bg-[#1f1f1f]"
          >
            Got it, maybe later
          </button>
        </div>
      </div>
    </div>
  );
};
