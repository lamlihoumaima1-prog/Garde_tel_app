/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Shield,
  Lock,
  Unlock,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  X,
  Fingerprint,
  MapPin,
  Phone,
} from "lucide-react";
import { MinimalFourBoxPortal } from "./components/MinimalFourBoxPortal";
import { OfflineProfileModal } from "./components/OfflineProfileModal";
import { SetupWizard } from "./components/SetupWizard";
import { PWAInstallButton, OfflineIndicator } from "./components/PWAInstallButton";
import { GuardButtonIcon } from "./components/GuardButtonEmblem";
import { sha256Hex } from "./utils/security";
import {
  isBiometricEnabled,
  registerBiometricCredential,
  verifyBiometricUnlock,
  disableBiometric,
} from "./utils/biometricAuth";
import { verifyWithinSafeZone } from "./utils/locationGuard";
import { ProtectedApp, VaultSession, UserProfile } from "./types";
import { useLanguage } from "./i18n/LanguageContext";

const INITIAL_APPS: ProtectedApp[] = [];

const DEFAULT_PROFILE: UserProfile = {
  fullName: "محمد البيادي",
  phone: "+33 6 12 34 54 92",
  email: "elbyadi@hotmail.com",
  postalCode: "78130",
  pin: "781",
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&h=256&q=80",
  digitalSignatureId: "SIG-AIRGAP-78130-942-ELB",
  createdAt: 1735070000000,
  country: "فرنسا (France)",
  address: "",
  language: "ar",
};

export default function App() {
  // First-time setup wizard state (persisted locally on the device)
  const [onboardingDone, setOnboardingDone] = useState<boolean>(() => {
    try {
      return localStorage.getItem("guard_onboarding_done") === "true";
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<"home" | "phone" | "assistant">("home");

  const [protectedApps, setProtectedApps] = useState<ProtectedApp[]>(() => {
    try {
      const saved = localStorage.getItem("guard_linked_apps");
      if (saved) {
        let parsed = JSON.parse(saved) as ProtectedApp[];
        let mutated = false;

        // Remove built-in Vault entries once when transitioning to standalone Smart Guard
        if (!localStorage.getItem("guard_standalone_vault_removed")) {
          const filtered = parsed.filter(
            (a) => a.id !== "app-vault" && a.id !== "app-cloud-sync"
          );
          if (filtered.length !== parsed.length) {
            parsed = filtered;
            mutated = true;
          }
          localStorage.setItem("guard_standalone_vault_removed", "1");
        }

        // Remove AMIGO Local link from any previously saved apps
        const withoutAmigo = parsed.filter(
          (a) =>
            a.id !== "app-amigo-local" &&
            a.nameAr.trim().toLowerCase() !== "amigo local"
        );
        if (withoutAmigo.length !== parsed.length) {
          parsed = withoutAmigo;
          mutated = true;
        }
        try {
          localStorage.removeItem("guard_amigo_local_synced");
        } catch {}

        // One-time cleanup: keep only custom apps created by the user
        if (!localStorage.getItem("guard_custom_apps_only_v1")) {
          const demoIds = new Set(["app-send-docs", "app-media-vault", "app-banking"]);
          const filtered = parsed.filter((a) => !demoIds.has(a.id));
          if (filtered.length !== parsed.length) {
            parsed = filtered;
            mutated = true;
          }
          localStorage.setItem("guard_custom_apps_only_v1", "1");
        }

        if (mutated) {
          localStorage.setItem("guard_linked_apps", JSON.stringify(parsed));
        }
        return parsed;
      }
    } catch {}
    return INITIAL_APPS;
  });

  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem("guard_offline_user_profile");
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_PROFILE;
  });

  const [isProfileModalOpen, setIsProfileModalOpen] = useState<boolean>(false);
  const [phoneGuardEnabled, setPhoneGuardEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem("guard_phone_enabled");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });
  const handleTogglePhoneGuardEnabled = () => {
    setPhoneGuardEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("guard_phone_enabled", String(next));
      } catch {}
      if (!next) {
        setGuardSession({
          isUnlocked: false,
          sealStatus: "locked",
          token: null,
          activatedAt: null,
          expiresInSeconds: 0,
          cloudSyncEnabled: false,
        });
        setActiveTab((tab) => (tab === "home" ? "home" : "phone"));
      } else {
        setActiveTab((tab) => (tab === "phone" ? "assistant" : tab));
      }
      return next;
    });
  };

  // Optional customer fingerprint (WebAuthn / Passkey) state
  const [biometricEnabled, setBiometricEnabled] = useState<boolean>(() => isBiometricEnabled());
  const [biometricUnlocked, setBiometricUnlocked] = useState<boolean>(() => !isBiometricEnabled());
  const [biometricBusy, setBiometricBusy] = useState<boolean>(false);
  const [biometricFallbackGuard, setBiometricFallbackGuard] = useState<boolean>(false);
  const [biometricMsg, setBiometricMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const getBiometricErrorText = (
    reason: "unsupported" | "not_registered" | "blocked" | "cancelled" | "error"
  ) => {
    if (reason === "blocked") {
      return lang === "fr"
        ? "Empreinte bloquée ici : ouvrez l'app directement sur le téléphone (HTTPS)."
        : lang === "en"
        ? "Fingerprint is blocked in this preview: open the app directly on your phone (HTTPS)."
        : "المتصفح يمنع البصمة داخل المعاينة؛ تعمل مباشرة عند فتح التطبيق المثبّت على الهاتف.";
    }
    if (reason === "unsupported") {
      return lang === "fr"
        ? "Empreinte non prise en charge sur cet appareil."
        : lang === "en"
        ? "Fingerprint is not supported on this device."
        : "البصمة غير مدعومة أو غير مفعّلة على هذا الجهاز.";
    }
    if (reason === "cancelled") {
      return lang === "fr"
        ? "Vérification annulée."
        : lang === "en"
        ? "Verification cancelled."
        : "تم إلغاء التحقق بالبصمة.";
    }
    return lang === "fr"
      ? "Échec de la vérification par empreinte."
      : lang === "en"
      ? "Fingerprint verification failed."
      : "تعذر التحقق بالبصمة.";
  };

  // Optional Seniors Mode: Fingerprint-only entry + GPS distance + registered phone protection
  const [seniorsMode, setSeniorsMode] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem("guard_seniors_mode") === "true" &&
        isBiometricEnabled()
      );
    } catch {
      return false;
    }
  });

  const handleSelectYoungMode = () => {
    setBiometricMsg(null);
    if (biometricEnabled) {
      disableBiometric();
      setBiometricEnabled(false);
    }
    setSeniorsMode(false);
    try {
      localStorage.setItem("guard_seniors_mode", "false");
    } catch {}
    if (!phoneGuardEnabled) {
      setPhoneGuardEnabled(true);
      try {
        localStorage.setItem("guard_phone_enabled", "true");
      } catch {}
    }
    setBiometricUnlocked(true);
    setBiometricFallbackGuard(false);
    setActiveTab("assistant");
  };

  const handleToggleSeniorsMode = async () => {
    setBiometricMsg(null);
    if (seniorsMode) {
      setSeniorsMode(false);
      try {
        localStorage.setItem("guard_seniors_mode", "false");
      } catch {}
      setBiometricMsg({
        type: "ok",
        text:
          lang === "fr"
            ? "Mode seniors désactivé."
            : lang === "en"
            ? "Seniors mode disabled."
            : "تم إيقاف وضع كبار السن.",
      });
      return;
    }

    // Seniors mode requires biometric fingerprint registered first
    if (!biometricEnabled) {
      setBiometricBusy(true);
      try {
        const res = await registerBiometricCredential(userProfile.fullName);
        if (!res.ok) {
          setBiometricMsg({ type: "err", text: getBiometricErrorText(res.reason) });
          return;
        }
        setBiometricEnabled(true);
        setBiometricUnlocked(true);
      } finally {
        setBiometricBusy(false);
      }
    }

    setSeniorsMode(true);
    try {
      localStorage.setItem("guard_seniors_mode", "true");
    } catch {}
    setActiveTab("phone");
    setBiometricMsg({
      type: "ok",
      text:
        lang === "fr"
          ? "Mode seniors actif : empreinte + GPS + téléphone."
          : lang === "en"
          ? "Seniors mode active: fingerprint + GPS + phone."
          : "تم تفعيل وضع كبار السن: الدخول بالبصمة مع حماية المسافة والرقم الهاتفي.",
    });
  };

  const handleUnlockWithBiometric = async () => {
    setBiometricMsg(null);
    setBiometricBusy(true);
    try {
      // 1. Verify registered fingerprint via device WebAuthn / Secure Element
      const res = await verifyBiometricUnlock();
      if (!res.ok) {
        setBiometricMsg({ type: "err", text: getBiometricErrorText(res.reason) });
        return;
      }

      // 2. Verify registered phone number (mandatory in Seniors Mode)
      const phoneDigits = (userProfile.phone || "").replace(/\D/g, "");
      if (seniorsMode && (!phoneDigits || phoneDigits.length < 8)) {
        setBiometricMsg({
          type: "err",
          text:
            lang === "fr"
              ? "Numéro de téléphone enregistré manquant."
              : lang === "en"
              ? "Registered phone number is missing."
              : "الرقم الهاتفي المسجّل غير مكتمل في الحساب.",
        });
        return;
      }

      // 3. Verify GPS distance safe zone silently (anti-remote open)
      if (
        userProfile.locationLockEnabled &&
        userProfile.homeLat != null &&
        userProfile.homeLng != null
      ) {
        const locCheck = await verifyWithinSafeZone(
          userProfile.homeLat,
          userProfile.homeLng,
          userProfile.locationRadiusMeters || 2000
        );
        if (!locCheck.ok) {
          setBiometricMsg({
            type: "err",
            text:
              locCheck.reason === "outside"
                ? lang === "fr"
                  ? "Position hors de la distance autorisée."
                  : lang === "en"
                  ? "Phone is outside the allowed distance."
                  : "موقع الهاتف خارج المسافة المسموح بها."
                : locCheck.reason === "denied"
                ? lang === "fr"
                  ? "Autorisez le GPS pour continuer."
                  : lang === "en"
                  ? "Enable GPS permission to unlock."
                  : "يرجى تفعيل الموقع (GPS) للتحقق من المسافة."
                : lang === "fr"
                ? "Impossible de vérifier la distance GPS."
                : lang === "en"
                ? "Unable to verify GPS distance."
                : "تعذر التحقق من موقع الهاتف (GPS).",
          });
          return;
        }
      }

      setBiometricUnlocked(true);
      setBiometricFallbackGuard(false);

      // In Seniors Mode, fingerprint + distance + phone unlocks Phone Guard directly
      if (seniorsMode) {
        setGuardSession({
          isUnlocked: true,
          sealStatus: "unlocked",
          token: "BIO_SENIORS_OK",
          activatedAt: Date.now(),
          expiresInSeconds: unlockDurationSeconds,
          cloudSyncEnabled: false,
        });
      }
    } finally {
      setBiometricBusy(false);
    }
  };

  const [unlockDurationSeconds] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem("guard_unlock_duration_seconds"));
      if (saved === 60 || saved === 180 || saved === 300 || saved === 600) return saved;
    } catch {}
    return 180;
  });

  // Full-screen distraction-free Guard overlay (ONLY 4 boxes + 1 button)
  const [guardOverlayApp, setGuardOverlayApp] = useState<{ id: string; name: string } | null>(null);

  // Unlocked or pending-activation sheet when a protected phone app is opened
  const [openedOtherApp, setOpenedOtherApp] = useState<{
    app: ProtectedApp;
    usedGuard: boolean;
    pendingApproval?: boolean;
  } | null>(null);

  const [guardSession, setGuardSession] = useState<VaultSession>({
    isUnlocked: false,
    sealStatus: "locked",
    token: null,
    activatedAt: null,
    expiresInSeconds: 0,
    cloudSyncEnabled: false,
  });

  const { lang, setAppLang, t } = useLanguage();
  const assistantTarget = protectedApps[0]?.nameAr || "Smart Guard";

  const handleSaveProfile = (updated: UserProfile) => {
    setUserProfile(updated);
    if (updated.language) {
      setAppLang(updated.language);
    }
    try {
      localStorage.setItem("guard_offline_user_profile", JSON.stringify(updated));
    } catch {}
  };

  const persistApps = (nextApps: ProtectedApp[]) => {
    setProtectedApps(nextApps);
    try {
      localStorage.setItem("guard_linked_apps", JSON.stringify(nextApps));
    } catch {}
  };

  // Called when finishing the first-time Setup Wizard
  const handleCompleteOnboarding = (profile: UserProfile, apps: ProtectedApp[]) => {
    handleSaveProfile(profile);
    persistApps(apps);
    setOnboardingDone(true);
    try {
      localStorage.setItem("guard_onboarding_done", "true");
    } catch {}
    setActiveTab("home");
  };

  // Guard session timer countdown
  useEffect(() => {
    if (!guardSession.isUnlocked) return;

    const timer = setInterval(() => {
      setGuardSession((prev) => {
        if (!prev.isUnlocked) return prev;
        if (prev.expiresInSeconds <= 1) {
          return {
            ...prev,
            isUnlocked: false,
            sealStatus: "locked",
            token: null,
            activatedAt: null,
            expiresInSeconds: 0,
            cloudSyncEnabled: false,
          };
        }
        return {
          ...prev,
          expiresInSeconds: prev.expiresInSeconds - 1,
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [guardSession.isUnlocked]);

  // Silently initialize manufacturer integrity seals (never exposed in customer UI)
  useEffect(() => {
    (async () => {
      try {
        if (!localStorage.getItem("guard_immutable_version_seal")) {
          const seal = await sha256Hex(`guard_V1_${userProfile.digitalSignatureId}`);
          localStorage.setItem("guard_immutable_version_seal", seal);
        }
        if (!localStorage.getItem("ext_guard_immutable_version_seal")) {
          const extSeal = await sha256Hex(`ext_guard_V1_${userProfile.digitalSignatureId}`);
          localStorage.setItem("ext_guard_immutable_version_seal", extSeal);
        }
      } catch {}
    })();
  }, [userProfile.digitalSignatureId]);


  // Step 1 complete inside Guard (4 boxes verified & "تفعيل الكود" clicked)
  const handleUnlockSuccess = (token: string, appId?: string) => {
    const targetId = appId ?? guardOverlayApp?.id ?? protectedApps[0]?.id ?? "";
    const matchedApp = protectedApps.find((a) => a.id === targetId);
    setGuardOverlayApp(null);

    setGuardSession((prev) => ({
      ...prev,
      token,
      sealStatus: "seal_ready",
      isUnlocked: false,
    }));

    if (matchedApp) {
      setOpenedOtherApp({ app: matchedApp, usedGuard: true, pendingApproval: true });
    } else {
      setGuardSession({
        isUnlocked: true,
        sealStatus: "unlocked",
        token,
        activatedAt: Date.now(),
        expiresInSeconds: unlockDurationSeconds,
        cloudSyncEnabled: false,
      });
    }
  };

  const handleLockGuard = () => {
    setGuardSession({
      isUnlocked: false,
      sealStatus: "locked",
      token: null,
      activatedAt: null,
      expiresInSeconds: 0,
      cloudSyncEnabled: false,
    });
  };

  // First-time download / setup flow (clean full screen)
  if (!onboardingDone) {
    return (
      <SetupWizard
        initialProfile={userProfile}
        initialApps={protectedApps}
        onComplete={handleCompleteOnboarding}
      />
    );
  }

  // Ultra-clean full-screen Guard overlay (ONLY 4 boxes + 5th button, zero clutter)
  if (guardOverlayApp) {
    return (
      <MinimalFourBoxPortal
        isFullScreen
        targetAppName={guardOverlayApp.name}
        profile={userProfile}
        onUnlockSuccess={(token) => handleUnlockSuccess(token, guardOverlayApp.id)}
        onBackToApp={() => {
          setGuardOverlayApp(null);
          setGuardSession((prev) => ({
            ...prev,
            sealStatus: prev.isUnlocked ? "unlocked" : "locked",
          }));
        }}
      />
    );
  }

  // Optional Fingerprint Unlock Screen (shown on open when customer enables biometrics)
  if (biometricEnabled && !biometricUnlocked) {
    if (biometricFallbackGuard) {
      return (
        <MinimalFourBoxPortal
          isFullScreen
          targetAppName={assistantTarget}
          profile={userProfile}
          onUnlockSuccess={() => {
            setBiometricFallbackGuard(false);
            setBiometricUnlocked(true);
            setBiometricMsg(null);
          }}
          onBackToApp={() => setBiometricFallbackGuard(false)}
        />
      );
    }

    return (
      <div
        dir={t.dir}
        className="min-h-screen bg-[#06090F] text-slate-100 flex items-center justify-center p-4"
      >
        <div className="w-full max-w-sm rounded-3xl border border-emerald-500/35 bg-[#0F1522] p-7 text-center space-y-5 shadow-2xl">
          <div className="flex flex-col items-center gap-3">
            <img
              src={userProfile.avatarUrl}
              alt={userProfile.fullName}
              className={`rounded-2xl object-cover border border-emerald-500/40 ${
                seniorsMode ? "w-20 h-20" : "w-16 h-16"
              }`}
            />
            <div className={`font-bold text-slate-100 ${seniorsMode ? "text-base" : "text-sm"}`}>
              {userProfile.fullName}
            </div>
            {seniorsMode && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-teal-500/35 bg-teal-500/10 text-teal-300">
                  <Fingerprint className="w-3 h-3" />
                  <span>{lang === "fr" ? "Empreinte" : lang === "en" ? "Fingerprint" : "البصمة"}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                    userProfile.locationLockEnabled &&
                    userProfile.homeLat != null &&
                    userProfile.homeLng != null
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                      : "border-slate-700 bg-slate-800/80 text-slate-400"
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>{lang === "fr" ? "Distance GPS" : lang === "en" ? "GPS Distance" : "المسافة GPS"}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                    (userProfile.phone || "").replace(/\D/g, "").length >= 8
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  <Phone className="w-3 h-3" />
                  <span>{lang === "fr" ? "Téléphone" : lang === "en" ? "Phone" : "رقم الهاتف"}</span>
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={biometricBusy}
            onClick={() => void handleUnlockWithBiometric()}
            className={`w-full inline-flex flex-col items-center justify-center gap-3 rounded-2xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-60 text-emerald-200 transition-all cursor-pointer shadow-lg shadow-emerald-500/10 ${
              seniorsMode ? "py-9" : "py-6"
            }`}
          >
            <Fingerprint className={seniorsMode ? "w-16 h-16 text-emerald-300" : "w-12 h-12 text-emerald-300"} />
            <span className={`font-bold ${seniorsMode ? "text-base" : "text-sm"}`}>
              {biometricBusy
                ? lang === "fr"
                  ? "Vérification..."
                  : lang === "en"
                  ? "Verifying..."
                  : "جاري التحقق..."
                : seniorsMode
                ? lang === "fr"
                  ? "Entrer avec l'empreinte"
                  : lang === "en"
                  ? "Enter with fingerprint"
                  : "الدخول بالبصمة فقط"
                : lang === "fr"
                ? "Ouvrir avec l'empreinte"
                : lang === "en"
                ? "Unlock with fingerprint"
                : "فتح التطبيق بالبصمة"}
            </span>
          </button>

          {biometricMsg && (
            <div
              className={`rounded-xl border px-3 py-2 text-[11px] ${
                biometricMsg.type === "ok"
                  ? "border-emerald-500/35 bg-emerald-950/40 text-emerald-200"
                  : "border-amber-500/35 bg-amber-950/35 text-amber-200"
              }`}
            >
              {biometricMsg.text}
            </div>
          )}

          {phoneGuardEnabled && (
            <button
              type="button"
              onClick={() => setBiometricFallbackGuard(true)}
              className="text-xs text-slate-400 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              {lang === "fr"
                ? "Utiliser le Garde Téléphone"
                : lang === "en"
                ? "Use Phone Guard instead"
                : "استخدام حارس الهاتف بدلاً منها"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div dir={t.dir} className="min-h-screen bg-[#06090F] text-slate-100 flex flex-col font-sans">
      {/* Minimal Top Bar: Green Phone Guard + Blue App Guard + Account Name */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-[#0F1522]/95 backdrop-blur-md px-4 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* 1st Tile (Green): Phone Guard — OPTIONAL with ON/OFF switch */}
            <div
              className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-all shrink-0 ${
                activeTab !== "home"
                  ? phoneGuardEnabled
                    ? "border-emerald-400 bg-emerald-500/20 shadow-md shadow-emerald-500/20"
                    : "border-slate-500 bg-slate-800/80"
                  : !phoneGuardEnabled
                  ? "border-slate-700 bg-slate-900/70 hover:border-slate-500"
                  : "border-emerald-500/50 bg-emerald-500/10 hover:border-emerald-400 hover:bg-emerald-500/15"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveTab((prev) =>
                    prev === "home"
                      ? phoneGuardEnabled && !seniorsMode
                        ? "assistant"
                        : "phone"
                      : "home"
                  );
                }}
                className="inline-flex items-center gap-2.5 cursor-pointer text-start"
                title={
                  lang === "fr"
                    ? "Garde du téléphone (Optionnel)"
                    : lang === "en"
                    ? "Phone Guard (Optional)"
                    : "الحارس للهاتف (اختياري)"
                }
              >
                <GuardButtonIcon
                  size="sm"
                  isUnlocked={phoneGuardEnabled && guardSession.isUnlocked}
                />
                <div className="leading-tight">
                  <div
                    className={`text-xs font-bold whitespace-nowrap ${
                      phoneGuardEnabled ? "text-emerald-100" : "text-slate-300"
                    }`}
                  >
                    {lang === "fr"
                      ? "Garde Téléphone"
                      : lang === "en"
                      ? "Phone Guard"
                      : "الحارس للهاتف"}
                  </div>
                  <div
                    className={`text-[10px] font-medium whitespace-nowrap ${
                      phoneGuardEnabled ? "text-emerald-400" : "text-slate-500"
                    }`}
                  >
                    {lang === "fr"
                      ? phoneGuardEnabled
                        ? "Opt. · ON"
                        : "Opt. · OFF"
                      : lang === "en"
                      ? phoneGuardEnabled
                        ? "Opt. · ON"
                        : "Opt. · OFF"
                      : phoneGuardEnabled
                      ? "اختياري · مفعّل"
                      : "اختياري · متوقف"}
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={phoneGuardEnabled}
                onClick={handleTogglePhoneGuardEnabled}
                className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border border-transparent transition-colors duration-200 cursor-pointer ${
                  phoneGuardEnabled ? "bg-emerald-600" : "bg-slate-700"
                }`}
                aria-label={
                  lang === "fr"
                    ? "Activer Garde Téléphone"
                    : lang === "en"
                    ? "Toggle Phone Guard"
                    : "تفعيل أو إيقاف حارس الهاتف"
                }
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${
                    phoneGuardEnabled
                      ? t.dir === "rtl"
                        ? "-translate-x-4"
                        : "translate-x-4"
                      : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Account Name */}
          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="flex items-center gap-2 p-1.5 px-3 rounded-xl border border-slate-700/80 bg-[#0A0F1A] hover:border-emerald-500/50 transition-all cursor-pointer group shrink-0"
            title={t.profileTitle}
          >
            <img
              src={userProfile.avatarUrl}
              alt={userProfile.fullName}
              className="w-7 h-7 rounded-lg object-cover border border-emerald-500/40"
            />
            <span className="text-xs font-bold text-slate-100 group-hover:text-emerald-300 whitespace-nowrap">
              {userProfile.fullName}
            </span>
          </button>
        </div>

        {/* Phone Guard 3 Control Buttons + Navigation — shown after clicking Phone Guard */}
        {activeTab !== "home" && (
          <div className="max-w-5xl mx-auto mt-3 pt-2.5 border-t border-slate-800/80 space-y-2.5">
            {/* Two Clear Customer Modes: Young (full guard) vs Seniors (fingerprint + GPS + phone) */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg">
                {/* 1. Young / Full Protection Mode */}
                <button
                  type="button"
                  onClick={handleSelectYoungMode}
                  aria-pressed={!seniorsMode}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    !seniorsMode && phoneGuardEnabled
                      ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-100 shadow-sm shadow-emerald-500/15"
                      : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-emerald-500/50"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Shield
                      className={`w-4 h-4 shrink-0 ${
                        !seniorsMode && phoneGuardEnabled ? "text-emerald-300" : "text-slate-400"
                      }`}
                    />
                    <span className="truncate">
                      {lang === "fr"
                        ? "Mode jeunes"
                        : lang === "en"
                        ? "Young mode"
                        : "وضع الشباب"}
                    </span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                      !seniorsMode && phoneGuardEnabled
                        ? "bg-emerald-500/25 text-emerald-200 border border-emerald-400/40"
                        : "bg-slate-800 text-slate-400 border border-slate-700"
                    }`}
                  >
                    {lang === "fr"
                      ? !seniorsMode && phoneGuardEnabled
                        ? "Actif"
                        : "OFF"
                      : lang === "en"
                      ? !seniorsMode && phoneGuardEnabled
                        ? "ON"
                        : "OFF"
                      : !seniorsMode && phoneGuardEnabled
                      ? "مفعّل"
                      : "متوقف"}
                  </span>
                </button>

                {/* 2. Seniors Mode: Fingerprint only + GPS distance + registered phone */}
                <button
                  type="button"
                  disabled={biometricBusy}
                  onClick={() => void handleToggleSeniorsMode()}
                  aria-pressed={seniorsMode}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                    seniorsMode
                      ? "border-teal-400/70 bg-teal-500/20 text-teal-100 shadow-sm shadow-teal-500/15"
                      : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-teal-500/50"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Fingerprint
                      className={`w-4 h-4 shrink-0 ${
                        seniorsMode ? "text-teal-300" : "text-slate-400"
                      }`}
                    />
                    <span className="truncate">
                      {lang === "fr"
                        ? "Mode seniors"
                        : lang === "en"
                        ? "Seniors mode"
                        : "وضع الكبار"}
                    </span>
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                      seniorsMode
                        ? "bg-teal-500/25 text-teal-200 border border-teal-400/40"
                        : "bg-slate-800 text-slate-400 border border-slate-700"
                    }`}
                  >
                    {lang === "fr"
                      ? seniorsMode
                        ? "Actif"
                        : "OFF"
                      : lang === "en"
                      ? seniorsMode
                        ? "ON"
                        : "OFF"
                      : seniorsMode
                      ? "مفعّل"
                      : "متوقف"}
                  </span>
                </button>
              </div>

              {biometricMsg && (
                <div
                  className={`max-w-lg rounded-xl border px-3 py-2 text-[11px] ${
                    biometricMsg.type === "ok"
                      ? "border-emerald-500/35 bg-emerald-950/35 text-emerald-200"
                      : "border-amber-500/35 bg-amber-950/35 text-amber-200"
                  }`}
                >
                  {biometricMsg.text}
                </div>
              )}
            </div>

            {phoneGuardEnabled && (
              <div className="pt-2 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab("assistant")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      activeTab === "assistant"
                        ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/25"
                        : "bg-slate-800/60 hover:bg-slate-800 text-slate-300 border border-slate-700/60"
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>{t.tabGuard}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div
                    className={`px-2.5 py-1.5 rounded-xl border flex items-center gap-1.5 text-[11px] ${
                      guardSession.isUnlocked
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                        : guardSession.sealStatus === "seal_ready"
                        ? "bg-teal-500/20 border-teal-500/40 text-teal-300 animate-pulse"
                        : "bg-slate-800/80 border-slate-700 text-slate-400"
                    }`}
                  >
                    {guardSession.isUnlocked ? (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{t.statusUnlocked} ({guardSession.expiresInSeconds}s)</span>
                      </>
                    ) : guardSession.sealStatus === "seal_ready" ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                        <span>{t.statusSealReady}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                        <span>{t.statusLocked}</span>
                      </>
                    )}
                  </div>

                  {guardSession.isUnlocked && (
                    <button
                      type="button"
                      onClick={handleLockGuard}
                      className="p-1.5 rounded-xl border border-red-500/30 bg-red-950/30 hover:bg-red-900/40 text-red-300 transition-colors cursor-pointer"
                      title={t.lockNow}
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-red-400" />
                    </button>
                  )}

                  {biometricEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setBiometricMsg(null);
                        setBiometricUnlocked(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-teal-500/35 bg-teal-500/10 hover:bg-teal-500/20 text-teal-200 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Fingerprint className="w-3.5 h-3.5 text-teal-300" />
                      <span>
                        {lang === "fr"
                          ? "Verrouiller"
                          : lang === "en"
                          ? "Lock App"
                          : "قفل التطبيق"}
                      </span>
                    </button>
                  )}

                  <PWAInstallButton />
                </div>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Main Content View — Empty when on "home" until Phone Guard is clicked */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 print:p-0 print:max-w-none">
        {activeTab === "assistant" && (
          <MinimalFourBoxPortal
            targetAppName={assistantTarget}
            onUnlockSuccess={(token) => handleUnlockSuccess(token)}
            onBackToApp={() => setActiveTab("home")}
            profile={userProfile}
          />
        )}
      </main>

      {/* Simple Confirmation Sheet when opening a linked app */}
      {openedOtherApp && (
        <div
          dir={t.dir}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOpenedOtherApp(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-slate-700 bg-[#0F1522] p-6 text-center space-y-4 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpenedOtherApp(null)}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-100 cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
            <div
              className={`inline-flex p-4 rounded-2xl border ${
                openedOtherApp.pendingApproval
                  ? "bg-teal-500/20 border-teal-500/40 text-teal-300 animate-pulse"
                  : openedOtherApp.usedGuard
                  ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-400"
                  : "bg-slate-800 border-slate-700 text-slate-300"
              }`}
            >
              {openedOtherApp.pendingApproval ? (
                <ShieldCheck className="w-8 h-8" />
              ) : (
                <CheckCircle2 className="w-8 h-8" />
              )}
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-50">{openedOtherApp.app.nameAr}</h3>
              <p className="text-xs text-slate-400">
                {openedOtherApp.pendingApproval
                  ? t.otherAppPendingMsg
                  : openedOtherApp.usedGuard
                  ? t.otherAppGuardOkMsg
                  : t.otherAppDirectMsg}
              </p>
            </div>
            {openedOtherApp.pendingApproval ? (
              <button
                type="button"
                onClick={() => {
                  setGuardSession((prev) => ({
                    ...prev,
                    isUnlocked: true,
                    sealStatus: "unlocked",
                    activatedAt: Date.now(),
                    expiresInSeconds: unlockDurationSeconds,
                  }));
                  setOpenedOtherApp({
                    app: openedOtherApp.app,
                    usedGuard: true,
                    pendingApproval: false,
                  });
                }}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold py-3.5 text-sm cursor-pointer shadow-lg shadow-emerald-500/25"
              >
                {t.activateAndLaunchApp}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpenedOtherApp(null)}
                className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 text-sm cursor-pointer"
              >
                {t.close}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Offline Profile Modal */}
      <OfflineProfileModal
        profile={userProfile}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSaveProfile={handleSaveProfile}
      />

      {/* Offline connectivity indicator */}
      <OfflineIndicator />
    </div>
  );
}
