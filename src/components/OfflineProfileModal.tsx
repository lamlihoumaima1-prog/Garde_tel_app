import React, { useState, useRef, useEffect } from "react";
import {
  User,
  Camera,
  Upload,
  ShieldCheck,
  Cpu,
  Mail,
  Phone,
  Lock,
  MapPin,
  Check,
  RefreshCw,
  Sparkles,
  WifiOff,
  Award,
  Eye,
  EyeOff,
  Globe,
  Home,
  Wifi,
  AlertTriangle,
} from "lucide-react";
import { UserProfile } from "../types";
import { WORLD_LANGUAGES, WORLD_COUNTRIES } from "../data/localesData";
import { useLanguage } from "../i18n/LanguageContext";
import { sha256Hex } from "../utils/security";
import { requestCurrentPosition } from "../utils/locationGuard";

function getLiveNetworkInfo(): { online: boolean; label: string } {
  const online = typeof navigator !== "undefined" ? navigator.onLine : false;
  const conn = (
    typeof navigator !== "undefined"
      ? (navigator as Navigator & {
          connection?: { effectiveType?: string; type?: string };
        }).connection
      : undefined
  );
  if (!online) return { online: false, label: "Offline" };
  const parts = [conn?.type, conn?.effectiveType?.toUpperCase()].filter(Boolean);
  return {
    online: true,
    label: parts.length > 0 ? parts.join(" · ") : "Online",
  };
}

const PHONE_NET_COPY = {
  ar: {
    title: "تأكيد رقم الهاتف وخط النت المسجل",
    hint: "أعد إدخال رقم الهاتف المسجل وتأكد من رقم خط الإنترنت (النت) لإثبات استخدامك للهاتف بالرقم المسجل.",
    browserNote: "ملاحظة: المتصفح لا يقرأ رقم الخط تلقائياً من شركة الاتصالات؛ يتم التأكيد والمطابقة محلياً أوفلاين.",
    registeredPhoneLabel: "تأكيد رقم الهاتف المسجل",
    registeredPhonePlaceholder: "أعد إدخال رقم الهاتف المسجل",
    sameAsPhoneLabel: "رقم خط النت هو نفسه رقم الهاتف المسجل",
    networkNumberLabel: "رقم خط النت / البيانات",
    networkNumberPlaceholder: "مثال: +33 6 12 34 54 92",
    networkStatusLabel: "حالة الاتصال الحالية:",
    onlineLabel: "متصل",
    offlineLabel: "أوفلاين (محلي)",
    verifyBtn: "تأكيد الهاتف وخط النت",
    verifying: "جاري التأكيد...",
    verifiedBadge: "رقم وخط مؤكد",
    unverifiedBadge: "غير مؤكد",
    errPhoneEmpty: "يرجى إدخال رقم الهاتف المسجل أولاً.",
    errPhoneShort: "رقم الهاتف غير مكتمل (8 أرقام على الأقل).",
    errPhoneMismatch: "رقم التأكيد غير مطابق لرقم الهاتف المسجل في الحساب.",
    errNetShort: "رقم خط النت غير مكتمل (8 أرقام على الأقل).",
    verifiedMsg: "تم تأكيد تطابق رقم الهاتف وخط النت وحفظ بصمة التحقق محلياً.",
    digestLabel: "بصمة التحقق (SHA-256):",
  },
  fr: {
    title: "Vérification du numéro & ligne Internet",
    hint: "Confirmez votre numéro de téléphone enregistré et la ligne Internet (données mobiles) utilisée sur cet appareil.",
    browserNote: "Note : le navigateur ne lit pas automatiquement le numéro opérateur ; la vérification est confirmée localement hors ligne.",
    registeredPhoneLabel: "Confirmer le numéro enregistré",
    registeredPhonePlaceholder: "Ressaisissez le numéro de téléphone",
    sameAsPhoneLabel: "La ligne Internet utilise le même numéro que le téléphone",
    networkNumberLabel: "Numéro de la ligne Internet / Data",
    networkNumberPlaceholder: "Ex : +33 6 12 34 54 92",
    networkStatusLabel: "Connexion actuelle :",
    onlineLabel: "En ligne",
    offlineLabel: "Hors ligne",
    verifyBtn: "Vérifier téléphone & ligne",
    verifying: "Vérification...",
    verifiedBadge: "Confirmé",
    unverifiedBadge: "Non vérifié",
    errPhoneEmpty: "Veuillez d'abord saisir le numéro de téléphone enregistré.",
    errPhoneShort: "Numéro de téléphone trop court (8 chiffres min.).",
    errPhoneMismatch: "La confirmation ne correspond pas au numéro enregistré.",
    errNetShort: "Numéro de ligne Internet trop court (8 chiffres min.).",
    verifiedMsg: "Numéro de téléphone et ligne Internet confirmés localement.",
    digestLabel: "Empreinte (SHA-256) :",
  },
  en: {
    title: "Verify Phone Number & Internet Line",
    hint: "Confirm your registered phone number and active internet/data line number to verify you are using this phone with the registered number.",
    browserNote: "Note: browsers cannot automatically read the carrier phone number; confirmation is verified and sealed locally offline.",
    registeredPhoneLabel: "Confirm registered phone number",
    registeredPhonePlaceholder: "Re-enter registered phone number",
    sameAsPhoneLabel: "Internet/data line uses the same registered phone number",
    networkNumberLabel: "Internet / Data Line Number",
    networkNumberPlaceholder: "e.g. +33 6 12 34 54 92",
    networkStatusLabel: "Current connection:",
    onlineLabel: "Online",
    offlineLabel: "Offline",
    verifyBtn: "Verify Phone & Line",
    verifying: "Verifying...",
    verifiedBadge: "Verified",
    unverifiedBadge: "Unverified",
    errPhoneEmpty: "Please enter the registered phone number first.",
    errPhoneShort: "Phone number is too short (minimum 8 digits).",
    errPhoneMismatch: "Confirmation does not match the registered phone number.",
    errNetShort: "Internet line number is too short (minimum 8 digits).",
    verifiedMsg: "Phone number and internet line verified and sealed locally.",
    digestLabel: "Verification Seal (SHA-256):",
  },
};

interface OfflineProfileModalProps {
  profile: UserProfile;
  isOpen: boolean;
  onClose: () => void;
  onSaveProfile: (updated: UserProfile) => void;
}

const DEFAULT_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&h=256&q=80",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&h=256&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&h=256&q=80",
];

export const OfflineProfileModal: React.FC<OfflineProfileModalProps> = ({
  profile,
  isOpen,
  onClose,
  onSaveProfile,
}) => {
  const { lang, setAppLang, t } = useLanguage();
  const pnCopy =
    lang === "fr"
      ? PHONE_NET_COPY.fr
      : lang === "ar"
      ? PHONE_NET_COPY.ar
      : PHONE_NET_COPY.en;

  const [fullName, setFullName] = useState<string>(profile.fullName);
  const [phone, setPhone] = useState<string>(profile.phone);
  const [email, setEmail] = useState<string>(profile.email);
  const [postalCode, setPostalCode] = useState<string>(profile.postalCode);
  const [pin, setPin] = useState<string>(profile.pin);
  const [showPin, setShowPin] = useState<boolean>(false);
  const [language, setLanguage] = useState<string>(profile.language || "ar");
  const [country, setCountry] = useState<string>(profile.country || WORLD_COUNTRIES[0]);
  const [address, setAddress] = useState<string>(profile.address || "");

  const [confirmPhoneInput, setConfirmPhoneInput] = useState<string>(
    profile.phoneVerified ? profile.phone : ""
  );
  const [networkSameAsPhone, setNetworkSameAsPhone] = useState<boolean>(
    profile.networkSameAsPhone ?? true
  );
  const [networkLineNumber, setNetworkLineNumber] = useState<string>(
    profile.networkLineNumber || profile.phone
  );
  const [phoneVerified, setPhoneVerified] = useState<boolean>(Boolean(profile.phoneVerified));
  const [phoneNetVerifiedAt, setPhoneNetVerifiedAt] = useState<number | undefined>(
    profile.phoneNetVerifiedAt
  );
  const [verifyDigest, setVerifyDigest] = useState<string>("");
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccess, setVerifySuccess] = useState<string | null>(null);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [liveNet, setLiveNet] = useState(() => getLiveNetworkInfo());

  const [locationLockEnabled, setLocationLockEnabled] = useState<boolean>(
    Boolean(profile.locationLockEnabled)
  );
  const [homeLat, setHomeLat] = useState<number | undefined>(profile.homeLat);
  const [homeLng, setHomeLng] = useState<number | undefined>(profile.homeLng);
  const [locationRadiusMeters, setLocationRadiusMeters] = useState<number>(
    profile.locationRadiusMeters || 2000
  );
  const [locationVerifiedAt, setLocationVerifiedAt] = useState<number | undefined>(
    profile.locationVerifiedAt
  );
  const [locBusy, setLocBusy] = useState<boolean>(false);
  const [locMsg, setLocMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [avatarUrl, setAvatarUrl] = useState<string>(profile.avatarUrl);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFullName(profile.fullName);
    setPhone(profile.phone);
    setEmail(profile.email);
    setPostalCode(profile.postalCode);
    setPin(profile.pin);
    setLanguage(profile.language || "ar");
    setCountry(profile.country || WORLD_COUNTRIES[0]);
    setAddress(profile.address || "");
    const same = profile.networkSameAsPhone ?? true;
    setNetworkSameAsPhone(same);
    setNetworkLineNumber(same ? profile.phone : profile.networkLineNumber || "");
    setConfirmPhoneInput(profile.phoneVerified ? profile.phone : "");
    setPhoneVerified(Boolean(profile.phoneVerified));
    setPhoneNetVerifiedAt(profile.phoneNetVerifiedAt);
    setVerifyError(null);
    setVerifySuccess(null);
    setLiveNet(getLiveNetworkInfo());
    setAvatarUrl(profile.avatarUrl);
    setLocationLockEnabled(Boolean(profile.locationLockEnabled));
    setHomeLat(profile.homeLat);
    setHomeLng(profile.homeLng);
    setLocationRadiusMeters(profile.locationRadiusMeters || 2000);
    setLocationVerifiedAt(profile.locationVerifiedAt);
    setLocMsg(null);

    if (profile.phoneVerified && profile.phone) {
      const pDigits = profile.phone.replace(/\D/g, "");
      const nDigits = (same ? profile.phone : profile.networkLineNumber || "").replace(/\D/g, "");
      sha256Hex(`SMARTGUARD_LINE_${pDigits}_${nDigits}`).then((h) =>
        setVerifyDigest(h.slice(0, 16).toUpperCase())
      );
    } else {
      setVerifyDigest("");
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleVerifyPhoneAndNet = async () => {
    setVerifyError(null);
    setVerifySuccess(null);
    setLiveNet(getLiveNetworkInfo());

    const regDigits = phone.replace(/\D/g, "");
    const confirmDigits = confirmPhoneInput.replace(/\D/g, "");
    const netDigits = (networkSameAsPhone ? phone : networkLineNumber).replace(/\D/g, "");

    if (!regDigits) {
      setPhoneVerified(false);
      setVerifyError(pnCopy.errPhoneEmpty);
      return;
    }
    if (regDigits.length < 8) {
      setPhoneVerified(false);
      setVerifyError(pnCopy.errPhoneShort);
      return;
    }
    if (confirmDigits !== regDigits) {
      setPhoneVerified(false);
      setVerifyError(pnCopy.errPhoneMismatch);
      return;
    }
    if (netDigits.length < 8) {
      setPhoneVerified(false);
      setVerifyError(pnCopy.errNetShort);
      return;
    }

    setVerifying(true);
    try {
      const digest = await sha256Hex(`SMARTGUARD_LINE_${regDigits}_${netDigits}`);
      setVerifyDigest(digest.slice(0, 16).toUpperCase());
      setPhoneVerified(true);
      setPhoneNetVerifiedAt(Date.now());
      setVerifySuccess(pnCopy.verifiedMsg);
    } finally {
      setVerifying(false);
    }
  };

  const handlePinCurrentLocation = async () => {
    setLocMsg(null);
    setLocBusy(true);
    try {
      const res = await requestCurrentPosition();
      if (res.ok) {
        setHomeLat(res.lat);
        setHomeLng(res.lng);
        setLocationVerifiedAt(Date.now());
        setLocationLockEnabled(true);
        setLocMsg({
          type: "ok",
          text:
            lang === "fr"
              ? "Position du téléphone enregistrée localement."
              : lang === "en"
              ? "Phone location pinned locally."
              : "تم تثبيت موقع الهاتف محلياً بنجاح.",
        });
      } else {
        setLocMsg({
          type: "err",
          text:
            res.reason === "denied"
              ? lang === "fr"
                ? "Autorisez le GPS dans le navigateur."
                : lang === "en"
                ? "Please allow GPS access in your browser."
                : "يرجى السماح بالوصول إلى الموقع (GPS)."
              : res.reason === "unsupported"
              ? lang === "fr"
                ? "GPS non pris en charge sur cet appareil."
                : lang === "en"
                ? "GPS is not supported on this device."
                : "الموقع (GPS) غير مدعوم على هذا الجهاز."
              : lang === "fr"
              ? "Impossible de récupérer la position."
              : lang === "en"
              ? "Could not retrieve current location."
              : "تعذر تحديد موقع الهاتف حالياً.",
        });
      }
    } finally {
      setLocBusy(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedNet = networkSameAsPhone ? phone.trim() : networkLineNumber.trim();
    const updated: UserProfile = {
      ...profile,
      fullName: fullName.trim() || "صاحب الحساب",
      phone: phone.trim(),
      email: email.trim(),
      postalCode: postalCode.trim(),
      pin: pin.trim(),
      country,
      address: address.trim(),
      language,
      avatarUrl,
      phoneVerified,
      networkSameAsPhone,
      networkLineNumber: resolvedNet,
      phoneNetVerifiedAt: phoneVerified ? phoneNetVerifiedAt : undefined,
      locationLockEnabled: locationLockEnabled && homeLat != null && homeLng != null,
      homeLat,
      homeLng,
      locationRadiusMeters,
      locationVerifiedAt,
    };
    try {
      if (language === "ar" || language === "fr" || language === "en") {
        localStorage.setItem("guard_app_lang", language);
      }
    } catch {}
    onSaveProfile(updated);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div
      dir={t.dir}
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-lg w-full max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#0F1522] p-5 sm:p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 my-2 sm:my-4"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <User className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-100">
              {t.profileTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer p-1"
          >
            {t.close} ✕
          </button>
        </div>

        {savedSuccess ? (
          <div className="p-6 rounded-2xl border border-emerald-500/40 bg-emerald-950/40 text-center space-y-2">
            <div className="inline-flex p-3 rounded-full bg-emerald-500/20 text-emerald-400">
              <Check className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-emerald-200">{t.profileSavedTitle}</h3>
            <p className="text-xs text-slate-400">
              {t.profileSavedDesc}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            {/* Worldwide Language Selector ABOVE Profile Photo */}
            <div className="space-y-1.5">
              <label
                htmlFor="profile-language"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-200"
              >
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>{t.chooseLanguageLabel}</span>
              </label>
              <select
                id="profile-language"
                value={language}
                onChange={(e) => {
                  const val = e.target.value;
                  setLanguage(val);
                  setAppLang(val);
                }}
                className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {WORLD_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Profile Photo Section */}
            <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-xl border border-slate-800 bg-[#06090F]">
              <div className="relative group shrink-0">
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-emerald-500/50 shadow-lg shadow-emerald-500/10"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs transition-opacity cursor-pointer"
                  title="تغيير الصورة الشخصية"
                >
                  <Camera className="w-5 h-5" />
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              <div className="space-y-2 text-center sm:text-start flex-1">
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <span className="text-xs font-bold text-slate-200">{t.profilePhotoTitle}</span>
                </div>

                <div className="flex items-center justify-center sm:justify-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-xs font-medium hover:bg-emerald-600/30 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.uploadPhotoBtn}</span>
                  </button>

                  {DEFAULT_AVATARS.map((av, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAvatarUrl(av)}
                      className="w-7 h-7 rounded-lg overflow-hidden border border-slate-700 hover:border-emerald-400 transition-all cursor-pointer"
                    >
                      <img src={av} alt="Default" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Inputs: Full Name, Phone, Email, PIN, Postal Code */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-300">
                  {t.fullNameLabel}:
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-300">
                  {t.phoneLabel}:
                </label>
                <input
                  type="text"
                  dir="ltr"
                  required
                  value={phone}
                  onChange={(e) => {
                    const nextPhone = e.target.value;
                    setPhone(nextPhone);
                    if (networkSameAsPhone) {
                      setNetworkLineNumber(nextPhone);
                    }
                    setPhoneVerified(false);
                    setVerifyDigest("");
                    setVerifyError(null);
                    setVerifySuccess(null);
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 font-mono-tabular focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-300">
                  {t.emailLabel}:
                </label>
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 font-mono-tabular focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-300">
                  {t.pinLabel}:
                </label>
                <div className="relative">
                  <input
                    type={showPin ? "text" : "password"}
                    inputMode="numeric"
                    dir="ltr"
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••"
                    className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 pl-10 text-xs text-slate-100 font-mono-tabular focus:outline-none focus:ring-1 focus:ring-emerald-500"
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

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-300">
                  {t.postalCodeLabel}:
                </label>
                <input
                  type="text"
                  dir="ltr"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 font-mono-tabular focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                  <Globe className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t.countryLabel}:</span>
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  {WORLD_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-300">
                  <Home className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t.addressLabel}:</span>
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t.addressPlaceholder}
                  className="w-full rounded-xl border border-slate-700 bg-[#06090F] px-3.5 py-2.5 text-xs text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* Registered Phone Number & Internet Line Verification Box */}
              <div className="sm:col-span-2 rounded-2xl border border-emerald-500/35 bg-[#06090F] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                    <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{pnCopy.title}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                      phoneVerified
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/35"
                        : "bg-amber-500/15 text-amber-300 border-amber-500/35"
                    }`}
                  >
                    {phoneVerified ? (
                      <>
                        <ShieldCheck className="w-3 h-3" />
                        <span>{pnCopy.verifiedBadge}</span>
                      </>
                    ) : (
                      <span>{pnCopy.unverifiedBadge}</span>
                    )}
                  </span>
                </div>

                {/* Live Browser Connection Status */}
                <div className="rounded-xl border border-slate-800 bg-[#0F1522] px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-slate-400">
                    {liveNet.online ? (
                      <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span>{pnCopy.networkStatusLabel}</span>
                  </span>
                  <span
                    dir="ltr"
                    className={`font-mono font-semibold ${
                      liveNet.online ? "text-emerald-300" : "text-amber-300"
                    }`}
                  >
                    {liveNet.online ? `${pnCopy.onlineLabel} (${liveNet.label})` : pnCopy.offlineLabel}
                  </span>
                </div>

                {/* Confirm Registered Phone Number */}
                <div className="space-y-1">
                  <label
                    htmlFor="profile-confirm-phone"
                    className="block text-[11px] font-semibold text-slate-300"
                  >
                    {pnCopy.registeredPhoneLabel}:
                  </label>
                  <input
                    id="profile-confirm-phone"
                    type="text"
                    dir="ltr"
                    value={confirmPhoneInput}
                    onChange={(e) => {
                      setConfirmPhoneInput(e.target.value);
                      setPhoneVerified(false);
                      setVerifyDigest("");
                      setVerifyError(null);
                      setVerifySuccess(null);
                    }}
                    placeholder={pnCopy.registeredPhonePlaceholder}
                    className="w-full rounded-xl border border-slate-700 bg-[#0F1522] px-3.5 py-2.5 text-xs text-slate-100 font-mono-tabular placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                {/* Same Number Toggle for Internet Line */}
                <label className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#0F1522] px-3 py-2.5 cursor-pointer hover:border-emerald-500/40 transition-colors">
                  <input
                    type="checkbox"
                    checked={networkSameAsPhone}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setNetworkSameAsPhone(checked);
                      if (checked) {
                        setNetworkLineNumber(phone);
                      }
                      setPhoneVerified(false);
                      setVerifyDigest("");
                      setVerifyError(null);
                      setVerifySuccess(null);
                    }}
                    className="w-4 h-4 rounded border-slate-600 accent-emerald-500 cursor-pointer"
                  />
                  <span className="text-[11px] font-medium text-slate-200">
                    {pnCopy.sameAsPhoneLabel}
                  </span>
                </label>

                {!networkSameAsPhone && (
                  <div className="space-y-1">
                    <label
                      htmlFor="profile-net-line"
                      className="block text-[11px] font-semibold text-slate-300"
                    >
                      {pnCopy.networkNumberLabel}:
                    </label>
                    <input
                      id="profile-net-line"
                      type="text"
                      dir="ltr"
                      value={networkLineNumber}
                      onChange={(e) => {
                        setNetworkLineNumber(e.target.value);
                        setPhoneVerified(false);
                        setVerifyDigest("");
                        setVerifyError(null);
                        setVerifySuccess(null);
                      }}
                      placeholder={pnCopy.networkNumberPlaceholder}
                      className="w-full rounded-xl border border-slate-700 bg-[#0F1522] px-3.5 py-2.5 text-xs text-slate-100 font-mono-tabular placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                )}

                <div className="flex justify-end pt-0.5">
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={handleVerifyPhoneAndNet}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{verifying ? pnCopy.verifying : pnCopy.verifyBtn}</span>
                  </button>
                </div>

                {verifyError && (
                  <div className="p-2.5 rounded-xl border border-red-500/40 bg-red-950/35 text-[11px] text-red-200 flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    <span>{verifyError}</span>
                  </div>
                )}

                {verifySuccess && (
                  <div className="p-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/35 text-[11px] text-emerald-200 flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{verifySuccess}</span>
                  </div>
                )}

              </div>

              {/* Offline GPS Location Verification Box (Anti-Remote Open) */}
              <div className="sm:col-span-2 rounded-2xl border border-teal-500/35 bg-[#06090F] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                    <MapPin className="w-4 h-4 text-teal-400 shrink-0" />
                    <span>
                      {lang === "fr"
                        ? "Vérification de la position (GPS)"
                        : lang === "en"
                        ? "Phone Location Lock (GPS)"
                        : "تحقق موقع الهاتف (GPS)"}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                      locationLockEnabled && homeLat != null && homeLng != null
                        ? "bg-teal-500/15 text-teal-300 border-teal-500/35"
                        : "bg-slate-800 text-slate-400 border-slate-700"
                    }`}
                  >
                    {locationLockEnabled && homeLat != null && homeLng != null
                      ? lang === "fr"
                        ? "Actif"
                        : lang === "en"
                        ? "Active"
                        : "مفعّل"
                      : lang === "fr"
                      ? "Inactif"
                      : lang === "en"
                      ? "Off"
                      : "غير مفعّل"}
                  </span>
                </div>

                <label className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#0F1522] px-3 py-2.5 cursor-pointer hover:border-teal-500/40 transition-colors">
                  <input
                    type="checkbox"
                    checked={locationLockEnabled}
                    onChange={(e) => setLocationLockEnabled(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-600 accent-teal-500 cursor-pointer"
                  />
                  <span className="text-[11px] font-medium text-slate-200">
                    {lang === "fr"
                      ? "Bloquer l'ouverture hors de la zone enregistrée"
                      : lang === "en"
                      ? "Block opening outside the pinned zone"
                      : "منع الفتح عن بُعد خارج نطاق موقع الهاتف المسجّل"}
                  </span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0F1522] p-0.5 text-[10px] font-bold">
                    {[
                      { value: 500, label: lang === "fr" ? "500 m" : lang === "en" ? "500 m" : "500 م" },
                      { value: 2000, label: lang === "fr" ? "2 km" : lang === "en" ? "2 km" : "2 كم" },
                      { value: 10000, label: lang === "fr" ? "10 km" : lang === "en" ? "10 km" : "10 كم" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setLocationRadiusMeters(opt.value)}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          locationRadiusMeters === opt.value
                            ? "bg-teal-500 text-slate-950"
                            : "text-slate-400 hover:text-slate-100"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={locBusy}
                    onClick={() => void handlePinCurrentLocation()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>
                      {locBusy
                        ? lang === "fr"
                          ? "Localisation..."
                          : lang === "en"
                          ? "Locating..."
                          : "جاري التحديد..."
                        : homeLat != null && homeLng != null
                        ? lang === "fr"
                          ? "Mettre à jour"
                          : lang === "en"
                          ? "Update location"
                          : "تحديث الموقع"
                        : lang === "fr"
                        ? "Enregistrer position"
                        : lang === "en"
                        ? "Pin location"
                        : "تثبيت الموقع"}
                    </span>
                  </button>
                </div>

                {locMsg && (
                  <div
                    className={`p-2.5 rounded-xl border text-[11px] flex items-center gap-2 ${
                      locMsg.type === "ok"
                        ? "border-emerald-500/40 bg-emerald-950/35 text-emerald-200"
                        : "border-amber-500/40 bg-amber-950/35 text-amber-200"
                    }`}
                  >
                    {locMsg.type === "ok" ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span>{locMsg.text}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Save Buttons */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 text-xs transition-colors cursor-pointer shadow-lg shadow-emerald-600/20"
              >
                <Check className="w-4 h-4" />
                <span>{t.saveProfileBtn}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
