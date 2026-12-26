import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldCheck,
  Timer,
  Trash2,
} from "lucide-react";
import { CryptographicUnlockToken } from "../types";

interface PhaseTwoEngineProps {
  part1Code: string;
  part1Countdown: number;
  onForceRefreshPart1: () => void;
  part1TypedInput: string;
  onChangePart1Typed: (val: string) => void;
  part2Input: string;
  onChangePart2: (val: string) => void;
  part3Input: string;
  onChangePart3: (val: string) => void;
  postalCodeHint: string;
  isMinting: boolean;
  activeToken: CryptographicUnlockToken | null;
  onGenerateSeal: (e: React.FormEvent) => void;
  onWipeAndReset: () => void;
}

export const PhaseTwoEngine: React.FC<PhaseTwoEngineProps> = ({
  part1Code,
  part1Countdown,
  onForceRefreshPart1,
  part1TypedInput,
  onChangePart1Typed,
  part2Input,
  onChangePart2,
  part3Input,
  onChangePart3,
  postalCodeHint,
  isMinting,
  activeToken,
  onGenerateSeal,
  onWipeAndReset,
}) => {
  const [tokenRemainingSec, setTokenRemainingSec] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!activeToken) {
      setTokenRemainingSec(0);
      return;
    }

    const updateTimer = () => {
      const secs = Math.max(
        0,
        Math.ceil((activeToken.expiresAt - Date.now()) / 1000)
      );
      setTokenRemainingSec(secs);
      if (secs <= 0) {
        onWipeAndReset();
      }
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(interval);
  }, [activeToken, onWipeAndReset]);

  const handleCopyToken = async () => {
    if (!activeToken) return;
    try {
      await navigator.clipboard.writeText(activeToken.token);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy via temporary input if clipboard API is restricted
      const el = document.createElement("textarea");
      el.value = activeToken.token;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <section
      aria-labelledby="phase-2-heading"
      className="rounded-xl border border-slate-800 bg-[#101622] p-6 space-y-6"
    >
      {/* Phase Header */}
      <div className="border-b border-slate-800/80 pb-4 space-y-1">
        <div className="text-xs font-medium text-emerald-400">
          02. المرحلة الثانية · محرك الكود الثلاثي 3×3
        </div>
        <h2 id="phase-2-heading" className="text-lg font-bold text-slate-50">
          تركيب الختم المشفر أحادي الاستخدام
        </h2>
        <p className="text-xs sm:text-sm text-slate-400">
          يتطلب توليد ختم SHA-256 الصالح لمدة 60 ثانية تطابق عُقد المرحلة الأولى مع ثلاث طبقات رقمية مستقلة.
        </p>
      </div>

      {/* Active 60-Second Cryptographic Token View */}
      {activeToken ? (
        <div className="space-y-5">
          <div className="rounded-xl border border-emerald-500/40 bg-[#090D14] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>تم إصدار ختم التشغيل المشفر (SHA-256)</span>
              </div>

              <div className="flex items-center gap-2 font-mono-tabular text-sm">
                <Timer
                  className={`w-4 h-4 ${
                    tokenRemainingSec <= 15 ? "text-amber-400" : "text-emerald-400"
                  }`}
                />
                <span className="text-slate-400 text-xs">الصلاحية المتبقية:</span>
                <span
                  dir="ltr"
                  className={`font-bold ${
                    tokenRemainingSec <= 15 ? "text-amber-300" : "text-emerald-300"
                  }`}
                >
                  {String(tokenRemainingSec).padStart(2, "0")}s
                </span>
              </div>
            </div>

            {/* 60-second countdown bar */}
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${
                  tokenRemainingSec <= 15 ? "bg-amber-400" : "bg-emerald-500"
                }`}
                style={{ width: `${(tokenRemainingSec / 60) * 100}%` }}
              />
            </div>

            {/* Full SHA-256 Token Readout */}
            <div className="space-y-1.5">
              <div className="text-xs text-slate-400">
                الختم التشفيري أحادي الاستخدام (صالح لأي منصة خارجية مستقلة):
              </div>
              <div
                dir="ltr"
                className="font-mono-tabular text-xs sm:text-sm text-emerald-200 bg-[#101622] border border-slate-800 rounded-lg p-3.5 break-all select-all leading-relaxed"
              >
                {activeToken.token}
              </div>
            </div>

            {/* Sealed Metadata */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 pt-1">
              <span>المدينة: {activeToken.cityLabel}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono-tabular">
                {activeToken.fingerprintId}
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono-tabular">
                {activeToken.cardSerial}
              </span>
            </div>
          </div>

          {/* Token Actions: Copy Token & Wipe & Reset Memory */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCopyToken}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold px-4 py-3 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>تم نسخ الختم المشفر</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  <span>نسخ الختم (Copy Token)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onWipeAndReset}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-950/30 hover:bg-red-900/40 text-red-200 text-sm font-semibold px-4 py-3 transition-colors"
            >
              <Trash2 className="w-4 h-4 text-red-400 shrink-0" />
              <span>تدمير الذاكرة وإعادة القفل</span>
            </button>
          </div>
        </div>
      ) : (
        /* 3x3 Composite Passcode Input Form */
        <form onSubmit={onGenerateSeal} className="space-y-5">
          {/* Part 1: Assistant Live Code (Auto 30s) */}
          <div className="rounded-xl border border-slate-800 bg-[#090D14] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">
                  الجزء 1 · رمز المساعد المباشر (Assistant Live Code)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  رقم عشوائي معزول يتجدد تلقائياً كل 30 ثانية
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="flex items-center gap-1.5 font-mono-tabular text-xs">
                  <Timer
                    className={`w-4 h-4 ${
                      part1Countdown <= 6 ? "text-amber-400" : "text-emerald-400"
                    }`}
                  />
                  <span
                    dir="ltr"
                    className={`font-semibold ${
                      part1Countdown <= 6 ? "text-amber-300" : "text-emerald-300"
                    }`}
                  >
                    {String(part1Countdown).padStart(2, "0")}s
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onForceRefreshPart1}
                  title="توليد رمز مساعد جديد"
                  className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="part1-box-0"
                  className="block text-xs font-semibold text-slate-300"
                >
                  أدخل الكود المكوّن من 4 خانات للتأكيد:
                </label>
                <span className="text-[11px] text-emerald-400 font-mono-tabular">
                  مطابق: {part1TypedInput === part1Code ? "✓ صحيح" : "✗ بانتظار التطابق"}
                </span>
              </div>

              {/* 4 distinct digit input boxes */}
              <div className="grid grid-cols-4 gap-2.5" dir="ltr">
                {[0, 1, 2, 3].map((idx) => {
                  const digitVal = part1TypedInput[idx] || "";
                  return (
                    <input
                      key={idx}
                      id={`part1-box-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digitVal}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(-1);
                        const arr = part1TypedInput.split("");
                        arr[idx] = val;
                        const nextStr = arr.join("").slice(0, 4);
                        onChangePart1Typed(nextStr);

                        // Auto-focus next box if typing
                        if (val && idx < 3) {
                          const nextEl = document.getElementById(`part1-box-${idx + 1}`);
                          nextEl?.focus();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Backspace" && !digitVal && idx > 0) {
                          const prevEl = document.getElementById(`part1-box-${idx - 1}`);
                          prevEl?.focus();
                        }
                      }}
                      placeholder="•"
                      className="w-full aspect-square rounded-xl border border-slate-700 bg-[#090D14] text-center font-mono-tabular text-2xl sm:text-3xl font-bold text-emerald-300 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Part 2 & Part 3 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Part 2: Last 3 digits of phone */}
            <div className="rounded-xl border border-slate-800 bg-[#090D14] p-4 sm:p-5 flex flex-col justify-between space-y-3">
              <div>
                <label
                  htmlFor="phone-suffix-input"
                  className="block text-sm font-semibold text-slate-100"
                >
                  الجزء 2 · آخر 3 أرقام من الهاتف
                </label>
                <p className="text-xs text-slate-400 mt-0.5">
                  أدخل آخر 3 أرقام من رقم هاتفك المسجل
                </p>
              </div>
              <input
                id="phone-suffix-input"
                type="text"
                inputMode="numeric"
                maxLength={3}
                dir="ltr"
                value={part2Input}
                onChange={(e) =>
                  onChangePart2(e.target.value.replace(/\D/g, "").slice(0, 3))
                }
                placeholder="492"
                className="w-full rounded-lg border border-slate-700 bg-[#101622] px-4 py-3 text-center font-mono-tabular text-2xl font-bold tracking-[0.4em] text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            {/* Part 3: Postal Code of selected city */}
            <div className="rounded-xl border border-slate-800 bg-[#090D14] p-4 sm:p-5 flex flex-col justify-between space-y-3">
              <div>
                <label
                  htmlFor="postal-code-input"
                  className="block text-sm font-semibold text-slate-100"
                >
                  الجزء 3 · الرمز البريدي للمدينة
                </label>
                <p className="text-xs text-slate-400 mt-0.5">
                  الرمز البريدي للمنطقة (مثال المدينة المختارة: <span className="text-emerald-400 font-mono-tabular">{postalCodeHint}</span>)
                </p>
              </div>
              <input
                id="postal-code-input"
                type="text"
                inputMode="numeric"
                maxLength={5}
                dir="ltr"
                value={part3Input}
                onChange={(e) =>
                  onChangePart3(e.target.value.replace(/\D/g, "").slice(0, 5))
                }
                placeholder={postalCodeHint}
                className="w-full rounded-lg border border-slate-700 bg-[#101622] px-4 py-3 text-center font-mono-tabular text-2xl font-bold tracking-[0.3em] text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>

          {/* Composite Vector & Primary Action */}
          <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <span dir="ltr" className="font-mono-tabular">
                [{part1Code}] · [{part2Input.padEnd(3, "•")}] · [{part3Input.padEnd(3, "•")}]
              </span>
            </div>

            <button
              type="submit"
              disabled={isMinting}
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-6 py-3.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400/50 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>
                {isMinting
                  ? "جاري التحقق وتشفير الختم..."
                  : "توليد ختم التشغيل المشفر"}
              </span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
};
