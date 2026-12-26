import React from "react";
import {
  FolderLock,
  Cloud,
  Send,
  Image as ImageIcon,
  CreditCard,
  Smartphone,
  ShieldCheck,
  ShieldOff,
  LockOpen,
  RotateCcw,
  Plus,
  Globe,
  Lock,
} from "lucide-react";
import { ProtectedApp } from "../types";
import { useLanguage } from "../i18n/LanguageContext";
import { GuardButtonIcon } from "./GuardButtonEmblem";

interface AppLauncherViewProps {
  apps: ProtectedApp[];
  onSelectAppToOpen: (app: ProtectedApp) => void;
  onToggleApp: (appId: string) => void;
  onRerunSetup: () => void;
  onManageApps: () => void;
}

const getAppIcon = (iconName: string) => {
  switch (iconName) {
    case "FolderLock":
      return <FolderLock className="w-7 h-7" />;
    case "Cloud":
      return <Cloud className="w-7 h-7" />;
    case "Send":
      return <Send className="w-7 h-7" />;
    case "Image":
      return <ImageIcon className="w-7 h-7" />;
    case "CreditCard":
      return <CreditCard className="w-7 h-7" />;
    case "Globe":
      return <Globe className="w-7 h-7" />;
    default:
      return <Smartphone className="w-7 h-7" />;
  }
};

export const AppLauncherView: React.FC<AppLauncherViewProps> = ({
  apps,
  onSelectAppToOpen,
  onToggleApp,
  onRerunSetup,
  onManageApps,
}) => {
  const { t } = useLanguage();
  const protectedCount = apps.filter((a) => a.isProtected).length;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="text-center space-y-2">
        <h2 className="text-xl font-bold text-slate-50">{t.launcherTitle}</h2>
        <div className="pt-1 flex justify-center">
          <button
            type="button"
            onClick={onManageApps}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-lg shadow-emerald-600/20"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{t.chooseAppsBtn} ({protectedCount} {t.protectedLabel})</span>
          </button>
        </div>
      </div>

      {/* Simple Phone App Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {apps.map((app) => (
          <div
            key={app.id}
            onClick={() => onSelectAppToOpen(app)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectAppToOpen(app);
              }
            }}
            className={`relative flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border transition-all cursor-pointer group ${
              app.isProtected
                ? "border-emerald-500/30 bg-[#0F1522] hover:border-emerald-400 hover:bg-emerald-500/5"
                : "border-blue-500/25 bg-[#0F1522]/80 hover:border-blue-400/50"
            }`}
          >
            {/* Mandatory Blue Apps Guard Indicator */}
            <span
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 p-1 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-300"
              title="حارس التطبيقات (إجباري)"
            >
              <Lock className="w-3 h-3" />
            </span>

            {/* Optional Green Phone Guard Toggle */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleApp(app.id);
              }}
              className={`absolute top-2.5 left-2.5 rounded-lg border transition-colors cursor-pointer ${
                app.isProtected
                  ? "p-0.5 bg-emerald-500/15 border-emerald-500/40 hover:border-emerald-400"
                  : "p-1.5 bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500"
              }`}
              title={app.isProtected ? t.linkedToGuard : t.directOpen}
              aria-label={app.nameAr}
            >
              {app.isProtected ? (
                <GuardButtonIcon size="xs" />
              ) : (
                <ShieldOff className="w-4 h-4" />
              )}
            </button>

            <div
              className={`p-4 rounded-2xl transition-transform group-hover:scale-105 ${
                app.isProtected
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                  : "bg-slate-800 text-slate-300 border border-slate-700"
              }`}
            >
              {getAppIcon(app.iconName)}
            </div>

            <div className="text-center space-y-0.5">
              <div className="text-xs font-bold text-slate-100 leading-snug line-clamp-2">
                {app.nameAr}
              </div>
              <div
                className={`text-[10px] font-medium ${
                  app.isProtected ? "text-emerald-400" : "text-slate-500"
                }`}
              >
                {app.isProtected ? t.linkedToGuard : t.directOpen}
              </div>
            </div>
          </div>
        ))}

        {/* Add/Manage Tile */}
        <button
          type="button"
          onClick={onManageApps}
          className="flex flex-col items-center justify-center gap-2 p-5 rounded-2xl border border-dashed border-slate-700 hover:border-emerald-500/50 bg-[#0A0F1A] text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
        >
          <div className="p-3 rounded-2xl bg-slate-800/80">
            <Plus className="w-6 h-6" />
          </div>
          <span className="text-xs font-semibold">{t.addAppTile}</span>
        </button>
      </div>

      {/* Subtle Re-run Setup Link */}
      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={onRerunSetup}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-800 bg-[#0F1522] hover:bg-slate-800 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{t.rerunSetupBtn}</span>
        </button>
      </div>
    </div>
  );
};

interface GuardChoiceModalProps {
  app: ProtectedApp | null;
  onChooseGuard: (app: ProtectedApp) => void;
  onChooseDirect: (app: ProtectedApp) => void;
  onCancel: () => void;
}

export const GuardChoiceModal: React.FC<GuardChoiceModalProps> = ({
  app,
  onChooseGuard,
  onChooseDirect,
  onCancel,
}) => {
  const { t } = useLanguage();
  if (!app) return null;

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-slate-700 bg-[#0F1522] p-6 shadow-2xl space-y-5 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inline-flex p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
          {getAppIcon(app.iconName)}
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-bold text-slate-50">{app.nameAr}</h3>
          <p className="text-xs text-slate-400">
            {t.choiceQuestion}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => onChooseGuard(app)}
            className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 text-sm transition-colors cursor-pointer shadow-lg shadow-emerald-600/25"
          >
            <GuardButtonIcon size="xs" />
            <span>{t.choiceYesGuard}</span>
          </button>

          <button
            type="button"
            onClick={() => onChooseDirect(app)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-semibold py-3 text-sm transition-colors cursor-pointer"
          >
            <LockOpen className="w-4 h-4 text-slate-400" />
            <span>{t.choiceNoDirect}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-slate-500 hover:text-slate-300 cursor-pointer"
        >
          {t.cancel}
        </button>
      </div>
    </div>
  );
};
