import React, { useState } from "react";
import {
  Smartphone,
  FolderLock,
  Cloud,
  Send,
  Image,
  CreditCard,
  Check,
  Layers,
  Link2,
  Play,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { ProtectedApp } from "../types";
import { useLanguage } from "../i18n/LanguageContext";
import { GuardButtonShowcaseContent } from "./GuardButtonEmblem";

interface AppProgrammerProps {
  apps: ProtectedApp[];
  onToggleApp: (appId: string) => void;
  onAddCustomApp: (
    name: string,
    category: ProtectedApp["category"],
    enablePhoneGuard?: boolean
  ) => void;
  onTestAppIntegration?: (appName: string) => void;
}

export const AppProgrammer: React.FC<AppProgrammerProps> = ({
  apps,
  onToggleApp,
  onAddCustomApp,
  onTestAppIntegration,
}) => {
  const { lang, t } = useLanguage();
  const [newAppName, setNewAppName] = useState<string>("");
  const [newCategory, setNewCategory] = useState<ProtectedApp["category"]>("vault");
  const [newPhoneGuardEnabled, setNewPhoneGuardEnabled] = useState<boolean>(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppName.trim()) return;
    onAddCustomApp(newAppName.trim(), newCategory, newPhoneGuardEnabled);
    setSavedFeedback(`${t.donePrefix}: ${newAppName.trim()}`);
    setNewAppName("");
    setNewPhoneGuardEnabled(false);
    setTimeout(() => setSavedFeedback(null), 3000);
  };

  const getCategoryIcon = (category: ProtectedApp["category"]) => {
    switch (category) {
      case "vault":
        return <FolderLock className="w-5 h-5" />;
      case "network":
        return <Cloud className="w-5 h-5" />;
      case "documents":
        return <Send className="w-5 h-5" />;
      case "media":
        return <Image className="w-5 h-5" />;
      case "banking":
        return <CreditCard className="w-5 h-5" />;
      default:
        return <Smartphone className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F1522] p-5 sm:p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-100">
            {lang === "fr"
              ? "Mes applications"
              : lang === "en"
              ? "My Custom Apps"
              : "تطبيقاتي التي أصنعها"}
          </h2>
        </div>
      </div>

      {/* Smart Guard Button Emblem & Live App Button Preview */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F1522] p-5 sm:p-6 shadow-xl">
        <GuardButtonShowcaseContent
          onTestButton={
            onTestAppIntegration && apps.length > 0
              ? () => {
                  const first = apps.find((a) => a.isProtected) || apps[0];
                  if (first) onTestAppIntegration(first.nameAr);
                }
              : undefined
          }
        />
      </div>

      {savedFeedback && (
        <div className="p-3.5 rounded-xl border border-teal-500/40 bg-teal-950/40 text-xs text-teal-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{savedFeedback}</span>
        </div>
      )}

      {/* 1. Add Custom App (Only apps you build yourself) */}
      <div className="rounded-2xl border border-emerald-500/40 bg-[#0F1522] p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
          <Smartphone className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-slate-100">
            {lang === "fr"
              ? "Ajouter une application"
              : lang === "en"
              ? "Add a Custom App"
              : "إضافة تطبيق جديد من صنعك"}
          </h3>
        </div>

        <form onSubmit={handleAddSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* 1. Mandatory Blue Toggle: Apps & Updates Guard */}
            <button
              type="button"
              disabled
              className="flex items-center justify-between gap-2.5 p-3 rounded-xl border border-blue-500/50 bg-blue-500/10 text-start cursor-not-allowed"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-blue-100 truncate">
                    {lang === "fr"
                      ? "Garde Apps & MAJ"
                      : lang === "en"
                      ? "Apps & Updates Guard"
                      : "حارس التطبيقات والتحديث"}
                  </div>
                  <div className="text-[10px] font-semibold text-blue-300">
                    {lang === "fr"
                      ? "Obligatoire · Activé"
                      : lang === "en"
                      ? "Mandatory · ON"
                      : "إجباري · مفعّل"}
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-600/30 border border-blue-400/40 text-[10px] font-bold text-blue-100 shrink-0">
                <Lock className="w-3 h-3" />
                <span>ON</span>
              </span>
            </button>

            {/* 2. Optional Green Toggle: Phone Guard */}
            <button
              type="button"
              onClick={() => setNewPhoneGuardEnabled((prev) => !prev)}
              role="switch"
              aria-checked={newPhoneGuardEnabled}
              className={`w-full flex items-center justify-between gap-2.5 p-3 rounded-xl border transition-all cursor-pointer text-start ${
                newPhoneGuardEnabled
                  ? "border-emerald-400 bg-emerald-500/15"
                  : "border-slate-700 bg-[#06090F] hover:border-emerald-500/40"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    newPhoneGuardEnabled
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-100 truncate">
                    {lang === "fr"
                      ? "Garde Téléphone"
                      : lang === "en"
                      ? "Phone Guard"
                      : "الحارس للهاتف"}
                  </div>
                  <div
                    className={`text-[10px] font-semibold ${
                      newPhoneGuardEnabled ? "text-emerald-300" : "text-slate-400"
                    }`}
                  >
                    {lang === "fr"
                      ? newPhoneGuardEnabled
                        ? "Optionnel · Activé"
                        : "Optionnel · Désactivé"
                      : lang === "en"
                      ? newPhoneGuardEnabled
                        ? "Optional · ON"
                        : "Optional · OFF"
                      : newPhoneGuardEnabled
                      ? "اختياري · مفعّل"
                      : "اختياري · غير مفعّل"}
                  </div>
                </div>
              </div>
              <span
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                  newPhoneGuardEnabled ? "bg-emerald-600" : "bg-slate-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                    newPhoneGuardEnabled
                      ? t.dir === "rtl"
                        ? "-translate-x-5"
                        : "translate-x-5"
                      : "translate-x-0"
                  }`}
                />
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={newAppName}
              onChange={(e) => setNewAppName(e.target.value)}
              placeholder={t.customAppPromptPlaceholder}
              className="flex-1 rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ProtectedApp["category"])}
              className="rounded-xl border border-slate-700 bg-[#06090F] px-3 py-2.5 text-xs text-slate-200 focus:outline-none"
            >
              <option value="vault">{t.groupFiles}</option>
              <option value="banking">{t.groupBanking}</option>
              <option value="documents">{t.groupSocial}</option>
              <option value="media">{t.groupMedia}</option>
              <option value="network">{t.groupWork}</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              {t.addBtn}
            </button>
          </div>
        </form>
      </div>

      {/* 2. Your Added Apps */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F1522] p-5 sm:p-6 shadow-xl space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
          <Link2 className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-slate-100">
            {t.addedAppsHeading} ({apps.length})
          </h3>
        </div>

        {apps.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500">
            {lang === "fr"
              ? "Aucune application ajoutée pour l'instant."
              : lang === "en"
              ? "No custom apps added yet."
              : "لا توجد تطبيقات مضافة بعد."}
          </div>
        ) : (
          <div className="space-y-2.5">
            {apps.map((app) => (
              <div
                key={app.id}
                className={`rounded-2xl border p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  app.isProtected
                    ? "border-emerald-500/40 bg-[#06090F]"
                    : "border-slate-800 bg-[#06090F]/50 opacity-75"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2.5 rounded-xl border ${
                      app.isProtected
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                        : "bg-slate-800 border-slate-700 text-slate-500"
                    }`}
                  >
                    {getCategoryIcon(app.category)}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-100">{app.nameAr}</div>
                    <div className="text-[11px] text-slate-400">
                      {app.isProtected ? t.linkedToGuard : t.notLinked}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                  {onTestAppIntegration && app.isProtected && (
                    <button
                      type="button"
                      onClick={() => onTestAppIntegration(app.nameAr)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-[#0F1522] hover:bg-slate-800 text-slate-200 text-xs font-medium cursor-pointer"
                    >
                      <Play className="w-3 h-3 text-emerald-400" />
                      <span>{t.testBtn}</span>
                    </button>
                  )}

                  {/* Mandatory Blue Badge: Apps & Updates Guard */}
                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-blue-500/45 bg-blue-500/15 text-[10px] font-bold text-blue-200 whitespace-nowrap">
                    <Lock className="w-3 h-3 text-blue-300 shrink-0" />
                    <span>
                      {lang === "fr"
                        ? "Apps & MAJ (Oblig.)"
                        : lang === "en"
                        ? "Apps Guard (Req.)"
                        : "حارس التطبيقات (إجباري)"}
                    </span>
                  </span>

                  {/* Green Toggle: Phone Guard */}
                  <button
                    type="button"
                    onClick={() => onToggleApp(app.id)}
                    role="switch"
                    aria-checked={app.isProtected}
                    className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border text-[10px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                      app.isProtected
                        ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                        : "border-slate-700 bg-slate-900 text-slate-400 hover:border-emerald-500/40"
                    }`}
                  >
                    <span>
                      {lang === "fr"
                        ? "Téléphone (Opt.)"
                        : lang === "en"
                        ? "Phone (Opt.)"
                        : "حارس الهاتف (اختياري)"}
                    </span>
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border border-transparent transition-colors duration-200 ${
                        app.isProtected ? "bg-emerald-600" : "bg-slate-700"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${
                          app.isProtected
                            ? t.dir === "rtl"
                              ? "-translate-x-4"
                              : "translate-x-4"
                            : "translate-x-0"
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
