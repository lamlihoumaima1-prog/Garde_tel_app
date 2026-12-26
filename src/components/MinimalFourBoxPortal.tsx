import React, { useEffect, useRef, useState } from "react";
import {
  Lock,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Copy,
  Check,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Hourglass,
  ClipboardPaste,
  MapPin,
} from "lucide-react";
import {
  deriveCardSecret,
  deriveDevicePhoneCode,
  scanHardwareContext,
} from "../utils/security";
import { signActivationToken } from "../utils/guardHandshake";
import { verifyWithinSafeZone } from "../utils/locationGuard";
import { HardwareContext, UserProfile } from "../types";
import { useLanguage } from "../i18n/LanguageContext";
import { GuardButtonIcon } from "./GuardButtonEmblem";

type GuardLang = "ar" | "fr" | "en";
type TimeoutSeconds = 30 | 40 | 50;

const GUARD_TIMEOUT_STORAGE_KEY = "guard_timeout_seconds";
const TIMEOUT_OPTIONS: TimeoutSeconds[] = [30, 40, 50];

interface MinimalFourBoxPortalProps {
  onUnlockSuccess: (token: string) => void;
  targetAppName?: string;
  onBackToApp?: () => void;
  profile: UserProfile;
  onOpenProfile?: () => void;
  isFullScreen?: boolean;
}

export const MinimalFourBoxPortal: React.FC<MinimalFourBoxPortalProps> = ({
  onUnlockSuccess,
  targetAppName,
  onBackToApp,
  profile,
  isFullScreen = false,
}) => {
  const { lang, setAppLang, t } = useLanguage();
  const displayAppName = targetAppName || t.defaultApp;
  const expectedPostal = (profile.postalCode || "78130").replace(/\D/g, "") || "78130";

  const [hardwareContext, setHardwareContext] = useState<HardwareContext | null>(null);
  const [derivedCardCode, setDerivedCardCode] = useState<string>("519");
  const [derivedPhoneCode, setDerivedPhoneCode] = useState<string>("492");

  const [boxPhone, setBoxPhone] = useState<string>("");
  const [boxPostal, setBoxPostal] = useState<string>("");
  const [randomCode, setRandomCode] = useState<string>("");
  const [boxRandom, setBoxRandom] = useState<string>("");
  const [boxCard, setBoxCard] = useState<string>("");

  const [timeoutSeconds, setTimeoutSeconds] = useState<TimeoutSeconds>(() => {
    try {
      const saved = Number(localStorage.getItem(GUARD_TIMEOUT_STORAGE_KEY));
      if (saved === 30 || saved === 40 || saved === 50) return saved;
    } catch {}
    return 30;
  });

  const [countdown, setCountdown] = useState<number>(timeoutSeconds);
  const [timerActive, setTimerActive] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [isExpired, setIsExpired] = useState<boolean>(false);

  const [floatPosition, setFloatPosition] = useState<"right" | "center" | "left">("center");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  const hasStartedOnceRef = useRef<boolean>(false);
  const generateNewRandom = () => String(Math.floor(100 + Math.random() * 900));

  const handleChangeLang = (next: GuardLang) => {
    setAppLang(next);
    setErrorMsg(null);
  };

  const handleSelectTimeout = (secs: TimeoutSeconds) => {
    if (timerActive) return; // Cannot extend timer once started
    setTimeoutSeconds(secs);
    setCountdown(secs);
    try {
      localStorage.setItem(GUARD_TIMEOUT_STORAGE_KEY, String(secs));
    } catch {}
  };

  useEffect(() => {
    scanHardwareContext().then((hw) => setHardwareContext(hw));
  }, []);

  useEffect(() => {
    deriveCardSecret({ phone: profile.phone, email: profile.email, pin: profile.pin }).then(
      (res) => setDerivedCardCode(res.code)
    );
    deriveDevicePhoneCode(profile.phone, hardwareContext ?? undefined).then((res) => {
      setDerivedPhoneCode(res.code);
    });
  }, [profile, hardwareContext]);

  const firstTwoReady =
    boxPhone.length === 3 && boxPostal.length >= expectedPostal.length;

  // Start the random code & countdown (30/40/50s) ONLY after Box 1 and Box 2 are filled
  useEffect(() => {
    if (isExpired) return;
    if (firstTwoReady && !hasStartedOnceRef.current) {
      hasStartedOnceRef.current = true;
      setRandomCode(generateNewRandom());
      setCountdown(timeoutSeconds);
      setTimerActive(true);
      setErrorMsg(null);
    }
  }, [firstTwoReady, isExpired, timeoutSeconds]);

  useEffect(() => {
    if (!timerActive || isExpired) return;

    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setIsExpired(true);
          setTimerActive(false);
          setBoxRandom("");
          setBoxCard("");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timerActive, isExpired]);

  useEffect(() => {
    const moveTimer = window.setInterval(() => {
      setFloatPosition((prev) => {
        if (prev === "right") return "center";
        if (prev === "center") return "left";
        return "right";
      });
    }, 3000);
    return () => window.clearInterval(moveTimer);
  }, []);

  const handleCopy = async () => {
    if (!randomCode) return;
    try {
      await navigator.clipboard.writeText(randomCode);
    } catch {}
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const digits = text.replace(/\D/g, "").slice(0, 3);
      if (digits) setBoxRandom(digits);
    } catch {}
  };

  const handleRestartSession = () => {
    hasStartedOnceRef.current = false;
    setIsExpired(false);
    setTimerActive(false);
    setCountdown(timeoutSeconds);
    setRandomCode("");
    setBoxPhone("");
    setBoxPostal("");
    setBoxRandom("");
    setBoxCard("");
    setErrorMsg(null);
  };

  const handleActivateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isExpired) {
      setErrorMsg(t.errExpired);
      return;
    }
    if (boxPhone.length !== 3) {
      setErrorMsg(t.errPhoneEmpty);
      return;
    }
    if (boxPhone !== derivedPhoneCode) {
      setErrorMsg(t.errPhoneMismatch);
      return;
    }
    if (boxPostal !== expectedPostal) {
      setErrorMsg(t.errPostalMismatch);
      return;
    }
    if (!timerActive || !randomCode) {
      setErrorMsg(t.errWaitRandom);
      return;
    }
    if (boxRandom !== randomCode) {
      setErrorMsg(t.errRandomMismatch);
      return;
    }
    if (boxCard !== derivedCardCode) {
      setErrorMsg(t.errClickCard);
      return;
    }

    setIsVerifying(true);
    try {
      if (
        profile.locationLockEnabled &&
        profile.homeLat != null &&
        profile.homeLng != null
      ) {
        const locCheck = await verifyWithinSafeZone(
          profile.homeLat,
          profile.homeLng,
          profile.locationRadiusMeters || 2000
        );
        if (!locCheck.ok) {
          if (locCheck.reason === "outside") {
            setErrorMsg(
              lang === "fr"
                ? "Position hors de la zone autorisée."
                : lang === "en"
                ? "Device is outside the authorized location zone."
                : "موقع الهاتف خارج النطاق المسجّل."
            );
          } else if (locCheck.reason === "denied") {
            setErrorMsg(
              lang === "fr"
                ? "Autorisez le GPS pour vérifier la position."
                : lang === "en"
                ? "Enable GPS permission to verify phone location."
                : "يرجى تفعيل الموقع (GPS) للتحقق من موضع الهاتف."
            );
          } else if (locCheck.reason === "unsupported") {
            setErrorMsg(
              lang === "fr"
                ? "GPS non pris en charge sur cet appareil."
                : lang === "en"
                ? "GPS is not supported on this device."
                : "الموقع (GPS) غير مدعوم على هذا الجهاز."
            );
          } else {
            setErrorMsg(
              lang === "fr"
                ? "Impossible de vérifier la position GPS."
                : lang === "en"
                ? "Unable to verify GPS location."
                : "تعذر التحقق من موقع الهاتف (GPS)."
            );
          }
          return;
        }
      }

      const token = await signActivationToken(displayAppName, 60);
      onUnlockSuccess(token);
    } catch {
      setErrorMsg(t.errGeneral);
    } finally {
      setIsVerifying(false);
    }
  };

  const BackIcon = t.dir === "rtl" ? ArrowRight : ArrowLeft;

  const cardContent = (
    <div
      dir={t.dir}
      className="w-full max-w-md mx-auto rounded-3xl border border-slate-800 bg-[#0F1522] p-5 sm:p-7 shadow-2xl space-y-4"
    >
      {/* Compact Header with Back + App Name + Language Switcher */}
      <div className="flex items-center justify-between gap-2">
        {onBackToApp ? (
          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 cursor-pointer shrink-0"
          >
            <BackIcon className="w-4 h-4" />
            <span>{t.back}</span>
          </button>
        ) : (
          <span className="w-10" />
        )}

        <div className="inline-flex items-center gap-2 text-xs font-bold text-slate-100 truncate">
          <GuardButtonIcon size="xs" />
          <span className="truncate">{displayAppName}</span>
        </div>

        {/* Clean Language Selector: AR | FR | EN */}
        <div
          dir="ltr"
          className="inline-flex items-center rounded-lg border border-slate-700 bg-[#06090F] p-0.5 text-[10px] font-bold shrink-0"
        >
          {(["ar", "fr", "en"] as GuardLang[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => handleChangeLang(code)}
              className={`px-1.5 py-1 rounded-md transition-colors cursor-pointer uppercase ${
                lang === code
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              {code === "ar" ? "ع" : code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {profile.locationLockEnabled && profile.homeLat != null && profile.homeLng != null && (
        <div className="flex justify-center">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-teal-500/35 bg-teal-500/10 text-[10px] font-semibold text-teal-300">
            <MapPin className="w-3 h-3" />
            <span>
              {lang === "fr"
                ? "Contrôle GPS actif"
                : lang === "en"
                ? "GPS lock active"
                : "تحقق موقع الهاتف مفعّل"}
            </span>
          </span>
        </div>
      )}

      {/* Timer Option Selector (30s / 40s / 50s) or Active Countdown */}
      <div className="flex items-center justify-center">
        {timerActive && !isExpired ? (
          <span
            dir="ltr"
            className={`text-xs font-mono font-bold px-3.5 py-1 rounded-full border ${
              countdown <= 5
                ? "bg-red-500/20 text-red-300 border-red-500/40 animate-pulse"
                : countdown <= 10
                ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                : "bg-slate-800 text-emerald-300 border-slate-700"
            }`}
          >
            {countdown}s
          </span>
        ) : (
          <div className="inline-flex items-center gap-2 text-[11px]">
            <span className="text-slate-400 font-semibold">{t.timerLabel}</span>
            <div
              dir="ltr"
              className="inline-flex items-center rounded-lg border border-slate-700 bg-[#06090F] p-0.5 font-mono font-bold"
            >
              {TIMEOUT_OPTIONS.map((secs) => (
                <button
                  key={secs}
                  type="button"
                  onClick={() => handleSelectTimeout(secs)}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    timeoutSeconds === secs
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:text-slate-100"
                  }`}
                >
                  {secs}s
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-xl border border-red-500/40 bg-red-950/40 text-xs text-red-200 flex items-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isExpired ? (
        <div className="py-6 text-center space-y-5">
          <div className="inline-flex p-4 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400">
            <Hourglass className="w-8 h-8 animate-pulse" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-red-200">
              {t.expiredTitlePrefix} ({timeoutSeconds}s)
            </h2>
            <p className="text-xs text-slate-400">{t.expiredDesc}</p>
          </div>
          <div className="space-y-2.5">
            {onBackToApp && (
              <button
                type="button"
                onClick={onBackToApp}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 text-sm cursor-pointer"
              >
                <span>{t.backToApp}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRestartSession}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-3 text-xs cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.retry}</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleActivateCode} className="space-y-3.5">
          {/* 1. Phone 3 digits (no hint or secret leaked) */}
          <div className="rounded-2xl border border-slate-800 bg-[#06090F] p-3.5 space-y-1.5">
            <label htmlFor="guard-phone" className="block text-xs font-semibold text-slate-200">
              {t.box1Label}
            </label>
            <input
              id="guard-phone"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              dir="ltr"
              value={boxPhone}
              onChange={(e) => setBoxPhone(e.target.value.replace(/\D/g, "").slice(0, 3))}
              placeholder="• • •"
              className="w-full rounded-xl border border-slate-700 bg-[#0F1522] px-3 py-2.5 text-center font-mono text-xl font-bold text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          {/* 2. Postal Code (no hint or secret leaked) */}
          <div className="rounded-2xl border border-slate-800 bg-[#06090F] p-3.5 space-y-1.5">
            <label htmlFor="guard-postal" className="block text-xs font-semibold text-slate-200">
              {t.box2Label}
            </label>
            <input
              id="guard-postal"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={Math.max(5, expectedPostal.length)}
              dir="ltr"
              value={boxPostal}
              onChange={(e) =>
                setBoxPostal(
                  e.target.value.replace(/\D/g, "").slice(0, Math.max(5, expectedPostal.length))
                )
              }
              placeholder="• • • • •"
              className="w-full rounded-xl border border-slate-700 bg-[#0F1522] px-3 py-2.5 text-center font-mono text-xl font-bold text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          {/* 3. Random Code (starts after 1 & 2) */}
          <div
            className={`rounded-2xl border p-3.5 space-y-2.5 transition-colors ${
              timerActive
                ? "border-emerald-500/40 bg-[#06090F]"
                : "border-slate-800/70 bg-[#06090F]/60 opacity-75"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200 whitespace-nowrap">
                {t.box3Label}
              </span>
              {timerActive && randomCode ? (
                <div className="flex items-center gap-2">
                  <span
                    dir="ltr"
                    className="font-mono text-lg font-bold tracking-widest text-emerald-400"
                  >
                    {randomCode}
                  </span>
                </div>
              ) : (
                <span className="text-[10px] text-slate-500 truncate">{t.box3Wait}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!timerActive || !randomCode}
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#0F1522] hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2.5 text-xs font-semibold text-slate-200 cursor-pointer shrink-0"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-emerald-400" />
                )}
                <span>{copied ? t.copied : t.copy}</span>
              </button>

              <input
                type="text"
                inputMode="numeric"
                maxLength={3}
                dir="ltr"
                disabled={!timerActive}
                value={boxRandom}
                onChange={(e) => setBoxRandom(e.target.value.replace(/\D/g, "").slice(0, 3))}
                placeholder={timerActive ? "• • •" : t.locked}
                className="flex-1 min-w-0 rounded-xl border border-slate-700 bg-[#0F1522] disabled:opacity-50 px-3 py-2 text-center font-mono text-xl font-bold text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
              />

              <button
                type="button"
                disabled={!timerActive}
                onClick={handlePaste}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#0F1522] hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed px-3 py-2.5 text-xs font-semibold text-slate-300 cursor-pointer shrink-0"
                title={t.paste}
              >
                <ClipboardPaste className="w-4 h-4 text-emerald-400" />
              </button>
            </div>
          </div>

          {/* 4. Moving Click Here Button (no internal code leaked) */}
          <div className="rounded-2xl border border-slate-800 bg-[#06090F] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200">{t.box4Label}</span>
              <span className="text-xs font-bold text-emerald-400">
                {boxCard === derivedCardCode ? "✓" : "—"}
              </span>
            </div>

            <div
              className={`flex transition-all duration-700 ease-in-out ${
                floatPosition === "right"
                  ? "justify-end"
                  : floatPosition === "center"
                  ? "justify-center"
                  : "justify-start"
              }`}
            >
              <button
                type="button"
                disabled={!timerActive}
                onClick={() => setBoxCard(derivedCardCode)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-bold px-5 py-2.5 text-xs shadow-md active:scale-95 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {boxCard === derivedCardCode ? t.donePrefix : t.clickHere}
                </span>
              </button>
            </div>
          </div>

          {/* 5. Activate Code */}
          <button
            type="submit"
            disabled={isVerifying || !timerActive}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold py-4 text-sm transition-colors cursor-pointer shadow-lg shadow-emerald-600/25"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>{isVerifying ? t.activating : t.activateCode}</span>
          </button>
        </form>
      )}
    </div>
  );

  if (isFullScreen) {
    return (
      <div
        dir={t.dir}
        className="fixed inset-0 z-50 bg-[#06090F] flex items-center justify-center p-4 overflow-y-auto"
      >
        {cardContent}
      </div>
    );
  }

  return cardContent;
};
