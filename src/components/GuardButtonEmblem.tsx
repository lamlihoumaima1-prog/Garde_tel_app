import React, { useState } from "react";
import {
  Download,
  X,
  ShieldCheck,
  Lock,
  Unlock,
  Smartphone,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";

export const SMART_GUARD_BUTTON_IMAGE =
  "/src/assets/images/smart_guard_button_1798213037085.jpg";

interface GuardButtonIconProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  isUnlocked?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<GuardButtonIconProps["size"]>, string> = {
  xs: "w-6 h-6 rounded-lg",
  sm: "w-8 h-8 rounded-xl",
  md: "w-11 h-11 rounded-xl",
  lg: "w-16 h-16 rounded-2xl",
  xl: "w-28 h-28 rounded-3xl",
};

export const GuardButtonIcon: React.FC<GuardButtonIconProps> = ({
  size = "md",
  isUnlocked = false,
  className = "",
}) => {
  return (
    <span
      className={`relative inline-flex shrink-0 overflow-hidden border transition-all ${
        isUnlocked
          ? "border-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.45)]"
          : "border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.2)]"
      } ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={SMART_GUARD_BUTTON_IMAGE}
        alt="Smart Guard Button"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover select-none"
      />
    </span>
  );
};

const SVG_BUTTON_MARKUP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="sg-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#06090F" />
    </linearGradient>
    <linearGradient id="sg-shield" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6EE7B7" />
      <stop offset="50%" stop-color="#10B981" />
      <stop offset="100%" stop-color="#0F766E" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#sg-bg)" />
  <rect x="64" y="64" width="384" height="384" rx="86" fill="#0B1320" stroke="#34D399" stroke-opacity="0.45" stroke-width="6" />
  <circle cx="84" cy="84" r="14" fill="#34D399" />
  <circle cx="428" cy="84" r="14" fill="#34D399" />
  <circle cx="84" cy="428" r="14" fill="#34D399" />
  <circle cx="428" cy="428" r="14" fill="#34D399" />
  <path d="M256 108L142 154v96c0 78 48 148 114 174 66-26 114-96 114-174v-96L256 108z" fill="url(#sg-shield)" />
  <path d="M256 130l-92 37v82c0 64 38 122 92 145 54-23 92-81 92-145v-82l-92-37z" fill="#06090F" fill-opacity="0.22" />
  <rect x="208" y="246" width="96" height="78" rx="16" fill="#06090F" />
  <path d="M226 246v-26c0-16.6 13.4-30 30-30s30 13.4 30 30v26" fill="none" stroke="#06090F" stroke-width="20" stroke-linecap="round" />
  <circle cx="256" cy="281" r="11" fill="#34D399" />
  <rect x="250" y="285" width="12" height="22" rx="4" fill="#34D399" />
</svg>`;

const COPY_TEXT = {
  ar: {
    badgeBtn: "رمز وزر الحارس",
    title: "رمز وزر الحارس الذكي للتطبيقات",
    downloadPng: "تحميل صورة الزر (PNG)",
    downloadSvg: "تحميل أيقونة متجهة (SVG)",
    copyCode: "نسخ كود الزر",
    copied: "تم النسخ",
    livePreviewTitle: "معاينة الزر داخل التطبيقات المرتبطة",
    floatingLabel: "زر عائم في زاوية التطبيق",
    inlineLabel: "زر تحقق داخل شاشة التطبيق",
    sizesLabel: "أحجام الزر الجاهزة (من 64px إلى 24px)",
    sampleAppName: "تطبيق مرتبط",
    sampleActionLocked: "افتح عبر الحارس الذكي",
    sampleActionUnlocked: "محمي ومفعّل بالحارس",
    clickToTest: "اضغط على الزر لتجربة التبديل أو الاختبار",
    testGuardBtn: "تجربة تشغيل الحارس من الزر",
    close: "إغلاق",
  },
  fr: {
    badgeBtn: "Icône & Bouton",
    title: "Icône & Bouton officiel Smart Guard",
    downloadPng: "Télécharger l'image (PNG)",
    downloadSvg: "Télécharger en SVG",
    copyCode: "Copier le code du bouton",
    copied: "Copié",
    livePreviewTitle: "Aperçu du bouton dans les applications liées",
    floatingLabel: "Bouton flottant dans l'application",
    inlineLabel: "Bouton d'action intégré",
    sizesLabel: "Tailles du bouton (64px à 24px)",
    sampleAppName: "Application liée",
    sampleActionLocked: "Ouvrir avec Smart Guard",
    sampleActionUnlocked: "Protégé par Smart Guard",
    clickToTest: "Cliquez sur le bouton pour prévisualiser l'état",
    testGuardBtn: "Tester l'ouverture du Garde",
    close: "Fermer",
  },
  en: {
    badgeBtn: "Guard Button Icon",
    title: "Official Smart Guard Button & Emblem",
    downloadPng: "Download Button (PNG)",
    downloadSvg: "Download Vector (SVG)",
    copyCode: "Copy Button Code",
    copied: "Copied",
    livePreviewTitle: "Live Preview Inside Connected Apps",
    floatingLabel: "Floating Corner App Button",
    inlineLabel: "Inline Verification Action Button",
    sizesLabel: "Ready Button Sizes (64px to 24px)",
    sampleAppName: "Connected App",
    sampleActionLocked: "Open with Smart Guard",
    sampleActionUnlocked: "Protected by Smart Guard",
    clickToTest: "Tap the button to preview active/locked states",
    testGuardBtn: "Test Guard Activation",
    close: "Close",
  },
};

function useEmblemCopy() {
  const { lang } = useLanguage();
  if (lang === "fr") return COPY_TEXT.fr;
  if (lang === "ar") return COPY_TEXT.ar;
  return COPY_TEXT.en;
}

export const GuardButtonShowcaseContent: React.FC<{
  onTestButton?: () => void;
}> = ({ onTestButton }) => {
  const { t } = useLanguage();
  const copy = useEmblemCopy();
  const [previewUnlocked, setPreviewUnlocked] = useState(false);

  const handleDownloadPng = async () => {
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = SMART_GUARD_BUTTON_IMAGE;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Image load error"));
      });

      const size = 512;
      const radius = 112;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.beginPath();
      ctx.moveTo(radius, 0);
      ctx.lineTo(size - radius, 0);
      ctx.quadraticCurveTo(size, 0, size, radius);
      ctx.lineTo(size, size - radius);
      ctx.quadraticCurveTo(size, size, size - radius, size);
      ctx.lineTo(radius, size);
      ctx.quadraticCurveTo(0, size, 0, size - radius);
      ctx.lineTo(0, radius);
      ctx.quadraticCurveTo(0, 0, radius, 0);
      ctx.closePath();
      ctx.clip();

      ctx.drawImage(img, 0, 0, size, size);

      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = url;
      link.download = "smart-guard-button-512x512.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      const link = document.createElement("a");
      link.href = SMART_GUARD_BUTTON_IMAGE;
      link.download = "smart-guard-button.jpg";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([SVG_BUTTON_MARKUP], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "smart-guard-button.svg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div dir={t.dir} className="space-y-5">
      {/* Main Emblem Showcase + Downloads */}
      <div className="rounded-2xl border border-emerald-500/35 bg-[#06090F] p-5 flex flex-col sm:flex-row items-center gap-5">
        <div className="relative shrink-0 group">
          <div className="absolute -inset-2 rounded-[28px] bg-emerald-500/20 blur-xl opacity-70 pointer-events-none" />
          <img
            src={SMART_GUARD_BUTTON_IMAGE}
            alt={copy.title}
            referrerPolicy="no-referrer"
            className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-3xl object-cover border-2 border-emerald-400/60 shadow-2xl"
          />
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-lg bg-[#0F1522] border border-emerald-500/50 text-[10px] font-mono font-bold text-emerald-300 whitespace-nowrap shadow">
            512 × 512
          </span>
        </div>

        <div className="flex-1 text-center sm:text-start space-y-3">
          <h3 className="text-base sm:text-lg font-bold text-slate-50">
            {copy.title}
          </h3>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-lg shadow-emerald-600/25"
            >
              <Download className="w-4 h-4" />
              <span>{copy.downloadPng}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{copy.downloadSvg}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Preview Inside Connected Apps */}
      <div className="rounded-2xl border border-slate-800 bg-[#0A0F1A] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>{copy.livePreviewTitle}</span>
          </div>
          <span className="text-[11px] text-slate-400">{copy.clickToTest}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* 1. Floating Corner Button inside an app */}
          <div className="rounded-2xl border border-slate-800 bg-[#06090F] p-4 space-y-3">
            <div className="text-[11px] font-semibold text-slate-400">
              {copy.floatingLabel}
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#0F1522] p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-emerald-300 shrink-0">
                  APP
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">
                    {copy.sampleAppName}
                  </div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                    {previewUnlocked ? (
                      <>
                        <Unlock className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-300">
                          {copy.sampleActionUnlocked}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3 text-amber-400" />
                        <span>{copy.sampleActionLocked}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* The Floating Smart Guard Button */}
              <button
                type="button"
                onClick={() => setPreviewUnlocked((prev) => !prev)}
                className="relative group p-1 rounded-2xl bg-[#06090F] border border-emerald-500/40 hover:border-emerald-400 transition-all cursor-pointer active:scale-95 shrink-0"
                title={copy.sampleActionLocked}
              >
                <GuardButtonIcon size="md" isUnlocked={previewUnlocked} />
                <span
                  className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-[#06090F] ${
                    previewUnlocked ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* 2. Inline Action Button inside an app */}
          <div className="rounded-2xl border border-slate-800 bg-[#06090F] p-4 space-y-3">
            <div className="text-[11px] font-semibold text-slate-400">
              {copy.inlineLabel}
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setPreviewUnlocked((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer active:scale-[0.99] ${
                  previewUnlocked
                    ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200"
                    : "border-emerald-500/40 bg-[#0F1522] hover:bg-slate-800/90 text-slate-100"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <GuardButtonIcon size="sm" isUnlocked={previewUnlocked} />
                  <span className="text-xs font-bold">
                    {previewUnlocked
                      ? copy.sampleActionUnlocked
                      : copy.sampleActionLocked}
                  </span>
                </span>
                <ShieldCheck
                  className={`w-4 h-4 ${
                    previewUnlocked ? "text-emerald-400" : "text-slate-400"
                  }`}
                />
              </button>

              {onTestButton && (
                <button
                  type="button"
                  onClick={onTestButton}
                  className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer pt-0.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{copy.testGuardBtn}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 3. Button Sizes Strip */}
        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400 font-medium">
            {copy.sizesLabel}
          </span>
          <div dir="ltr" className="flex items-center gap-3">
            <div className="flex flex-col items-center gap-1">
              <GuardButtonIcon size="lg" />
              <span className="text-[10px] font-mono text-slate-500">64px</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <GuardButtonIcon size="md" />
              <span className="text-[10px] font-mono text-slate-500">44px</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <GuardButtonIcon size="sm" />
              <span className="text-[10px] font-mono text-slate-500">32px</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <GuardButtonIcon size="xs" />
              <span className="text-[10px] font-mono text-slate-500">24px</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface GuardButtonShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTestButton?: () => void;
}

export const GuardButtonShowcaseModal: React.FC<GuardButtonShowcaseModalProps> = ({
  isOpen,
  onClose,
  onTestButton,
}) => {
  const { t } = useLanguage();
  const copy = useEmblemCopy();

  if (!isOpen) return null;

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl border border-slate-700 bg-[#0F1522] p-5 sm:p-6 shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <GuardButtonIcon size="sm" />
            <span className="text-sm font-bold text-slate-100">{copy.badgeBtn}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={copy.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <GuardButtonShowcaseContent
          onTestButton={
            onTestButton
              ? () => {
                  onClose();
                  onTestButton();
                }
              : undefined
          }
        />
      </div>
    </div>
  );
};
