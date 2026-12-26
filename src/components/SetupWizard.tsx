import React, { useState, useRef } from "react";
import {
  ShieldCheck,
  User,
  Phone,
  Mail,
  MapPin,
  KeyRound,
  Camera,
  Check,
  ArrowLeft,
  ArrowRight,
  FolderLock,
  Cloud,
  Send,
  Image as ImageIcon,
  CreditCard,
  Smartphone,
  Plus,
  Sparkles,
  Search,
  Eye,
  EyeOff,
  Globe,
  Home,
} from "lucide-react";
import { ProtectedApp, UserProfile } from "../types";
import { WORLD_LANGUAGES, WORLD_COUNTRIES } from "../data/localesData";
import { useLanguage } from "../i18n/LanguageContext";

interface SetupWizardProps {
  initialProfile: UserProfile;
  initialApps: ProtectedApp[];
  onComplete: (profile: UserProfile, apps: ProtectedApp[]) => void;
}

const getAppIcon = (iconName: string) => {
  switch (iconName) {
    case "FolderLock":
      return <FolderLock className="w-5 h-5" />;
    case "Cloud":
      return <Cloud className="w-5 h-5" />;
    case "Send":
      return <Send className="w-5 h-5" />;
    case "Image":
      return <ImageIcon className="w-5 h-5" />;
    case "CreditCard":
      return <CreditCard className="w-5 h-5" />;
    case "Globe":
      return <Globe className="w-5 h-5" />;
    default:
      return <Smartphone className="w-5 h-5" />;
  }
};

export const SetupWizard: React.FC<SetupWizardProps> = ({
  initialProfile,
  initialApps,
  onComplete,
}) => {
  const { lang, setAppLang, t } = useLanguage();
  const [step, setStep] = useState<1 | 2>(1);
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [phone, setPhone] = useState(initialProfile.phone);
  const [email, setEmail] = useState(initialProfile.email);
  const [postalCode, setPostalCode] = useState(initialProfile.postalCode);
  const [pin, setPin] = useState(initialProfile.pin);
  const [showPin, setShowPin] = useState(false);
  const [language, setLanguage] = useState(initialProfile.language || lang || "ar");
  const [country, setCountry] = useState(initialProfile.country || WORLD_COUNTRIES[0]);
  const [address, setAddress] = useState(initialProfile.address || "");
  const [avatarUrl, setAvatarUrl] = useState(initialProfile.avatarUrl);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [apps, setApps] = useState<ProtectedApp[]>(initialApps);
  const [newAppName, setNewAppName] = useState("");
  const [appSearch, setAppSearch] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!fullName.trim()) {
      setErrorMsg(t.errFullName);
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 6) {
      setErrorMsg(t.errPhone);
      return;
    }
    if (!postalCode.trim() || postalCode.replace(/\D/g, "").length < 3) {
      setErrorMsg(t.errPostal);
      return;
    }
    if (!pin.trim() || pin.replace(/\D/g, "").length < 3) {
      setErrorMsg(t.errPin);
      return;
    }
    setStep(2);
  };

  const toggleApp = (appId: string) => {
    setApps((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, isProtected: !a.isProtected } : a))
    );
  };

  const handleAddApp = () => {
    const trimmed = newAppName.trim();
    if (!trimmed) return;
    const customApp: ProtectedApp = {
      id: `app-custom-${Date.now()}`,
      nameAr: trimmed,
      descriptionAr: "تطبيق مختار من الهاتف ومربوط بالحارس الذكي.",
      iconName: "Smartphone",
      isProtected: true,
      category: "vault",
    };
    setApps((prev) => [...prev, customApp]);
    setNewAppName("");
  };

  const handleFinish = () => {
    const digits = phone.replace(/\D/g, "").slice(-3) || "000";
    const updatedProfile: UserProfile = {
      ...initialProfile,
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      postalCode: postalCode.trim(),
      pin: pin.trim(),
      country,
      address: address.trim(),
      language,
      avatarUrl,
      digitalSignatureId: `SIG-LOCAL-${postalCode.trim()}-${digits}`,
    };
    try {
      if (language === "ar" || language === "fr" || language === "en") {
        localStorage.setItem("guard_app_lang", language);
      }
    } catch {}
    onComplete(updatedProfile, apps);
  };

  const linkedCount = apps.filter((a) => a.isProtected).length;

  return (
    <div
      dir={t.dir}
      className="min-h-screen bg-[#06090F] text-slate-100 flex items-start sm:items-center justify-center p-3 sm:p-6 font-sans overflow-y-auto"
    >
      <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-[#0F1522] p-5 sm:p-7 shadow-2xl space-y-5 my-2 sm:my-0">
        {/* Minimal Brand Header */}
        <div className="text-center space-y-1.5">
          <div className="inline-flex p-2.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-50">
            {step === 1 ? t.setupTitle1 : t.setupTitle2}
          </h1>
          <p className="text-xs text-slate-400">
            {step === 1 ? t.setupDesc1 : t.setupDesc2}
          </p>
        </div>

        {/* Clean Clickable 2-Step Progress Indicator */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              step === 1
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-slate-800 text-emerald-400 border border-emerald-500/20 hover:bg-slate-700"
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-bold flex items-center justify-center text-[11px]">
              {step === 2 ? <Check className="w-3.5 h-3.5" /> : "1"}
            </span>
            <span>{t.stepData}</span>
          </button>
          <div className="w-8 h-px bg-slate-700" />
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setStep(2);
            }}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              step === 2
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-slate-800/70 text-slate-300 border border-slate-700 hover:border-emerald-500/40 hover:text-emerald-300"
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full font-bold flex items-center justify-center text-[11px] ${
                step === 2 ? "bg-emerald-500 text-slate-950" : "bg-slate-700 text-slate-200"
              }`}
            >
              2
            </span>
            <span>{t.stepApps} ({linkedCount})</span>
          </button>
        </div>

        {step === 1 ? (
          <form onSubmit={handleNextStep} className="space-y-4">
            {/* Worldwide Language Selector directly ABOVE the Profile Photo */}
            <div className="space-y-1">
              <label
                htmlFor="setup-language"
                className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-300"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t.chooseLanguageLabel}</span>
              </label>
              <select
                id="setup-language"
                value={language}
                onChange={(e) => {
                  const val = e.target.value;
                  setLanguage(val);
                  setAppLang(val);
                }}
                className="w-full max-w-xs mx-auto block rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              >
                {WORLD_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Optional Photo Upload */}
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="relative group cursor-pointer"
                title="اختر صورة شخصية"
              >
                <img
                  src={avatarUrl}
                  alt={fullName || "User"}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-500/50 group-hover:border-emerald-400 transition-colors"
                />
                <span className="absolute -bottom-1 -left-1 p-1.5 rounded-xl bg-emerald-500 text-slate-950 shadow-md">
                  <Camera className="w-3.5 h-3.5" />
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1">
                  <User className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t.fullNameLabel}</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.fullNameLabel}
                  className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                />
              </div>

              {/* Country & Address inside Personal Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1">
                    <Globe className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t.countryLabel}</span>
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  >
                    {WORLD_COUNTRIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1">
                    <Home className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t.addressLabel}</span>
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t.addressPlaceholder}
                    className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t.phoneLabel}</span>
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+33 6 12 34 54 92"
                    className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t.postalCodeLabel}</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    maxLength={5}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, "").slice(0, 5))}
                    placeholder="78130"
                    className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1">
                    <Mail className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t.emailLabel}</span>
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300 mb-1">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t.pinLabel}</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPin ? "text" : "password"}
                      inputMode="numeric"
                      dir="ltr"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="••••"
                      className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 pl-10 text-sm font-mono text-center text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin((prev) => !prev)}
                      aria-label={t.pinLabel}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                    >
                      {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-xs text-red-200 text-center"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 text-sm transition-colors cursor-pointer shadow-lg shadow-emerald-600/20"
            >
              <span>{t.nextAppsBtn}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {/* Search phone apps */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder={t.searchPhoneAppsPlaceholder}
                className="w-full rounded-xl border border-slate-700 bg-[#06090F] pr-10 pl-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pl-1">
              {(() => {
                const filtered = apps.filter(
                  (a) =>
                    !appSearch.trim() ||
                    a.nameAr.toLowerCase().includes(appSearch.trim().toLowerCase())
                );

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-6 text-xs text-slate-500">
                      {t.addCustomAppPlaceholder}
                    </div>
                  );
                }

                return filtered.map((app) => {
                  const selected = app.isProtected;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => toggleApp(app.id)}
                      className={`w-full flex items-center justify-between gap-3 p-3 rounded-xl border transition-all cursor-pointer text-right ${
                        selected
                          ? "border-emerald-500/50 bg-emerald-500/10"
                          : "border-slate-800 bg-[#06090F] hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`p-2 rounded-xl shrink-0 ${
                            selected
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {getAppIcon(app.iconName)}
                        </div>
                        <span className="text-sm font-semibold text-slate-100 truncate">
                          {app.nameAr}
                        </span>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors shrink-0 ${
                          selected
                            ? "bg-emerald-500 border-emerald-500 text-slate-950"
                            : "border-slate-600 bg-slate-900"
                        }`}
                      >
                        {selected && <Check className="w-4 h-4" />}
                      </div>
                    </button>
                  );
                });
              })()}
            </div>

            {/* Quick Add Custom Phone App */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddApp();
                  }
                }}
                placeholder={t.addCustomAppPlaceholder}
                className="flex-1 rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />
              <button
                type="button"
                onClick={handleAddApp}
                className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-300 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.addBtn}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 px-4 py-3.5 text-xs font-semibold text-slate-300 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" />
                <span>{t.prevBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold py-3.5 text-sm shadow-lg shadow-emerald-500/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t.saveAndStartBtn} ({linkedCount})</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
