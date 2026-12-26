import React, { useState, useEffect } from "react";
import { Download, Share, PlusSquare, WifiOff, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { useLanguage } from "../i18n/LanguageContext";

export const PWAInstallButton: React.FC = () => {
  const { t } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide automatically when already installed and running in standalone mode
  if (isInstalled) {
    return null;
  }

  // Android / Chrome / Edge direct native install prompt
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-colors cursor-pointer whitespace-nowrap shadow-md shadow-emerald-500/20"
      >
        <Download className="w-3.5 h-3.5" />
        <span>{t.installPhoneBtn}</span>
      </button>
    );
  }

  // iOS Safari guided install (or fallback guide when prompt hasn't fired yet)
  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 transition-colors cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        <span>{isIOS ? t.installIosBtn : t.installAppBtn}</span>
      </button>

      {showGuide && (
        <div
          dir={t.dir}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-slate-700 bg-[#0F1522] p-6 shadow-2xl space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-100 cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <img
                src="/pwa-192x192.png"
                alt={t.brandTitle}
                className="w-16 h-16 rounded-2xl mx-auto border border-emerald-500/40"
              />
              <h3 className="text-base font-bold text-slate-50">
                {isIOS ? t.installIosBtn : t.installGuideTitle}
              </h3>
              <p className="text-xs text-slate-400">
                {t.installGuideDesc}
              </p>
            </div>

            {isIOS ? (
              <div className="space-y-2.5 text-xs text-slate-200 bg-[#06090F] rounded-2xl p-4 border border-slate-800">
                <div className="flex items-center gap-2.5">
                  <Share className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>1. Safari → <strong>Share</strong></span>
                </div>
                <div className="flex items-center gap-2.5">
                  <PlusSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>2. <strong>Add to Home Screen</strong></span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-slate-200 bg-[#06090F] rounded-2xl p-4 border border-slate-800">
                <p>1. Chrome (⋮)</p>
                <p>2. <strong>{t.installAppBtn}</strong></p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 text-sm cursor-pointer"
            >
              {t.understoodBtn}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const { t } = useLanguage();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      dir={t.dir}
      className="no-print fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600/95 border border-amber-400/40 px-3.5 py-2 text-xs font-semibold text-white shadow-xl"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{t.offlineBanner}</span>
    </div>
  );
};
