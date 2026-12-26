import React, { useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  CreditCard,
  MapPin,
  QrCode,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { REGISTERED_PHYSICAL_CARDS, TARGET_CITIES } from "../data/cities";
import {
  GpsReading,
  GpsSourceMode,
  HardwareContext,
  PhysicalCardState,
  TargetCity,
} from "../types";

interface PhaseOneScannerProps {
  hardware: HardwareContext | null;
  onRescanHardware: () => void;
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  selectedCity: TargetCity;
  gpsMode: GpsSourceMode;
  onChangeGpsMode: (mode: GpsSourceMode) => void;
  gpsReading: GpsReading | null;
  gpsAssessment: {
    status: "pending" | "inside" | "discrepancy" | "spoofed" | "error";
    distanceKm: number | null;
  };
  physicalCard: PhysicalCardState;
  onBindCard: (secret: string) => void;
  onResetCard: () => void;
}

export const PhaseOneScanner: React.FC<PhaseOneScannerProps> = ({
  hardware,
  onRescanHardware,
  selectedCityId,
  onSelectCity,
  gpsMode,
  onChangeGpsMode,
  gpsReading,
  gpsAssessment,
  physicalCard,
  onBindCard,
  onResetCard,
}) => {
  const [cardInput, setCardInput] = useState<string>(physicalCard.cardSecret);
  const [isScanningQr, setIsScanningQr] = useState<boolean>(false);

  const handleQrCameraScan = () => {
    setIsScanningQr(true);
    window.setTimeout(() => {
      const demoSecret = "519";
      setCardInput(demoSecret);
      onBindCard(demoSecret);
      setIsScanningQr(false);
    }, 650);
  };

  const handleManualBind = (e: React.FormEvent) => {
    e.preventDefault();
    onBindCard(cardInput);
  };

  return (
    <section
      aria-labelledby="phase-1-heading"
      className="rounded-xl border border-slate-800 bg-[#101622] p-6 space-y-6"
    >
      {/* Phase Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-emerald-400">
            01. المرحلة الأولى · فحص العُقد الأمنية والواقع
          </div>
          <h2 id="phase-1-heading" className="text-lg font-bold text-slate-50">
            ماسح العتاد والسياق الميداني
          </h2>
        </div>

        <button
          type="button"
          onClick={onRescanHardware}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#090D14] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>إعادة فحص العتاد</span>
        </button>
      </div>

      {/* 1. Device & Browser Fingerprint ID */}
      <div className="space-y-2.5 border-b border-slate-800/70 pb-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 text-slate-300 font-medium">
            <Cpu className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>بصمة الجهاز والمتصفح الفريدة</span>
          </span>
          {hardware ? (
            <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>عُقدة سليمة</span>
            </span>
          ) : (
            <span className="text-slate-400">جاري الفحص...</span>
          )}
        </div>

        <div
          dir="ltr"
          className="font-mono-tabular text-sm font-semibold text-slate-100 bg-[#090D14] border border-slate-800 rounded-lg px-3.5 py-2.5 tracking-wide"
        >
          {hardware ? hardware.fingerprintId : "SCANNING-NODE..."}
        </div>

        {hardware && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{hardware.platformLabel}</span>
            <span aria-hidden="true">·</span>
            <span dir="ltr" className="font-mono-tabular">
              {hardware.screenGeometry}
            </span>
            <span aria-hidden="true">·</span>
            <span dir="ltr">{hardware.timezone}</span>
          </div>
        )}
      </div>

      {/* 2. Real-time GPS Geolocation Check + Target City Lock */}
      <div className="space-y-3 border-b border-slate-800/70 pb-5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="target-city-lock"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-300"
          >
            <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>قفل المدينة المستهدفة (Target City Lock)</span>
          </label>
          {gpsAssessment.distanceKm !== null && !gpsReading?.error && (
            <span dir="ltr" className="font-mono-tabular text-xs text-slate-300">
              Δ {gpsAssessment.distanceKm} km
            </span>
          )}
        </div>

        <select
          id="target-city-lock"
          value={selectedCityId}
          onChange={(e) => onSelectCity(e.target.value)}
          className="w-full rounded-lg border border-slate-700/80 bg-[#090D14] px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        >
          {TARGET_CITIES.map((city) => (
            <option key={city.id} value={city.id}>
              {city.nameAr} — {city.nameEn} ({city.postalCode})
            </option>
          ))}
        </select>

        {/* Live GPS Comparison Readout */}
        <div className="rounded-lg border border-slate-800 bg-[#090D14] px-3.5 py-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">إحداثيات الجهاز المرصودة</span>
            <span dir="ltr" className="font-mono-tabular text-slate-200">
              {gpsReading && !gpsReading.error
                ? `${gpsReading.lat.toFixed(4)}° N, ${gpsReading.lng.toFixed(4)}° E (±${gpsReading.accuracyMeters}m)`
                : gpsAssessment.status === "pending"
                  ? "ACQUIRING GPS..."
                  : "NO SIGNAL"}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium">
            {gpsAssessment.status === "inside" && (
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>تطابق جغرافي تام مع المدينة المستهدفة</span>
              </span>
            )}
            {gpsAssessment.status === "discrepancy" && (
              <span className="inline-flex items-center gap-1.5 text-red-400">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  تعارض جغرافي: الإحداثيات الفعلية خارج نطاق المدينة المختارة ({gpsAssessment.distanceKm} كم)
                </span>
              </span>
            )}
            {gpsAssessment.status === "spoofed" && (
              <span className="inline-flex items-center gap-1.5 text-red-400">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>تحذير: تم رصد تزييف عن بُعد أو محاكاة غير موثوقة في GPS</span>
              </span>
            )}
            {gpsAssessment.status === "error" && (
              <span className="inline-flex items-center gap-1.5 text-amber-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{gpsReading?.error}</span>
              </span>
            )}
            {gpsAssessment.status === "pending" && (
              <span className="text-slate-400">جاري مقارنة إحداثيات GPS...</span>
            )}
          </div>
        </div>

        {/* Context Verification Source Controls */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onChangeGpsMode("device-gps")}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-start truncate ${
              gpsMode === "device-gps"
                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                : "border-slate-800 bg-[#090D14] text-slate-400 hover:text-slate-200"
            }`}
          >
            GPS الحقيقي للجهاز
          </button>
          <button
            type="button"
            onClick={() => onChangeGpsMode("aligned-beacon")}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-start truncate ${
              gpsMode === "aligned-beacon"
                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                : "border-slate-800 bg-[#090D14] text-slate-400 hover:text-slate-200"
            }`}
          >
            معايرة ميدانية مطابقة
          </button>
          <button
            type="button"
            onClick={() => onChangeGpsMode("discrepancy-remote")}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-start truncate ${
              gpsMode === "discrepancy-remote"
                ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                : "border-slate-800 bg-[#090D14] text-slate-400 hover:text-slate-200"
            }`}
          >
            محاكاة تعارض مدينة
          </button>
          <button
            type="button"
            onClick={() => onChangeGpsMode("spoofed-mock")}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors text-start truncate ${
              gpsMode === "spoofed-mock"
                ? "border-red-500/50 bg-red-500/10 text-red-300"
                : "border-slate-800 bg-[#090D14] text-slate-400 hover:text-slate-200"
            }`}
          >
            محاكاة تزييف عن بُعد
          </button>
        </div>
      </div>

      {/* 3. Network & SIM Presence Indicator */}
      <div className="space-y-2 border-b border-slate-800/70 pb-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 text-slate-300 font-medium">
            <Radio className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>حالة الشبكة وحضور الشريحة (SIM)</span>
          </span>
          <span dir="ltr" className="font-mono-tabular text-slate-300">
            {hardware?.networkLinkLabel || "..."}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium">
          {hardware?.simPresent ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{hardware.simStatusLabel}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-red-400">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{hardware?.simStatusLabel || "جاري الفحص..."}</span>
            </span>
          )}
        </div>
      </div>

      {/* 4. Physical Code Card Binding (بطاقة الكود المدمجة) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <CreditCard className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>بطاقة الكود المدمجة (Physical Code Card)</span>
          </div>
          {physicalCard.status === "bound" && (
            <button
              type="button"
              onClick={() => {
                setCardInput("");
                onResetCard();
              }}
              className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4"
            >
              فك الارتباط
            </button>
          )}
        </div>

        <form onSubmit={handleManualBind} className="flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={3}
            dir="ltr"
            value={cardInput}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "").slice(0, 3);
              setCardInput(val);
            }}
            placeholder="519"
            aria-label="سر البطاقة المدمجة"
            className="w-28 rounded-lg border border-slate-700 bg-[#090D14] px-3 py-2 text-center font-mono-tabular text-base font-bold tracking-[0.25em] text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />

          <button
            type="submit"
            disabled={cardInput.length !== 3}
            className="px-4 py-2 rounded-lg border border-slate-700 bg-[#151E2E] hover:bg-slate-800 text-xs font-semibold text-slate-100 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            ربط البطاقة
          </button>

          <button
            type="button"
            onClick={handleQrCameraScan}
            disabled={isScanningQr}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {isScanningQr ? (
              <>
                <Camera className="w-4 h-4 animate-pulse shrink-0" />
                <span>جاري مسح QR...</span>
              </>
            ) : (
              <>
                <QrCode className="w-4 h-4 shrink-0" />
                <span>مسح بطاقة QR بالكاميرا</span>
              </>
            )}
          </button>
        </form>

        {/* Binding Status Banner */}
        <div className="rounded-lg border border-slate-800 bg-[#090D14] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          {physicalCard.status === "bound" ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>صالح ومربوط بالجهاز (Valid & Bound to Device)</span>
              </span>
              <span dir="ltr" className="font-mono-tabular text-slate-400">
                {physicalCard.cardSerial}
              </span>
            </>
          ) : physicalCard.status === "invalid" ? (
            <span className="inline-flex items-center gap-1.5 text-red-400 font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>رمز البطاقة غير مسجل في السجل الثابت</span>
            </span>
          ) : (
            <span className="text-slate-400">
              بانتظار مسح رمز QR أو إدخال سر بطاقة مسجل (مثال التجربة:{" "}
              <span dir="ltr" className="font-mono-tabular text-slate-200">
                {REGISTERED_PHYSICAL_CARDS.map((c) => c.secret).join(" · ")}
              </span>
              )
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
