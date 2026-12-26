import React, { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  KeyRound,
  Copy,
  Check,
  Upload,
  Clock,
  X,
  Link2,
  Trash2,
  Smartphone,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { sha256Hex } from "../utils/security";
import {
  getGreenPublicKeyString,
  verifyActivationToken,
  extractIncomingTokenFromUrl,
} from "../utils/guardHandshake";
import { MinimalFourBoxPortal } from "./MinimalFourBoxPortal";
import { UserProfile } from "../types";

const QUARANTINE_DAYS = 14;
const QUARANTINE_MS = QUARANTINE_DAYS * 24 * 60 * 60 * 1000;

interface QuarantinedPackage {
  fileName: string;
  version: string;
  digest: string;
  sizeBytes: number;
  importedAt: number;
}

const COPY = {
  ar: {
    headerTitle: "حارس الحارس",
    headerSub: "إلزامي · v1.0.0",
    headerSubPending: "تحديث قيد الحجر",
    modalTitle: "حارس الحارس (إلزامي)",
    phoneGateTitle: "الحارس للهاتف",
    phoneGateLocked: "مقفل",
    phoneGateUnlocked: "مفعّل",
    phoneGateBtn: "تفعيل",
    phoneRequiredTitle: "يشترط تفعيل حارس الهاتف",
    phoneRequiredBtn: "تشغيل وربط حارس الهاتف",
    phoneUnlinkedTitle: "يشترط ربط حارس الهاتف بحارس التطبيقات",
    phoneLinkNowBtn: "ربط حارس الهاتف الآن",
    phoneLinkedBadge: "مرتبط بحارس الهاتف",
    phoneOptionalLabel: "الحارس للهاتف (اختياري)",
    ownGuardLabel: "حارس الحارس (إلزامي)",
    mandatoryBadge: "إلزامي",
    on: "مفعّل",
    off: "غير مفعّل",
    tokenPlaceholder: "رمز التفعيل (SGT1...)",
    verifyTokenBtn: "تحقق",
    tokenValidMsg: "تم التحقق.",
    tokenInvalidMsg: "رمز غير صالح أو منتهي.",
    needPairKeyMsg: "اربط المفتاح العام (SG1...) أولاً.",
    versionTitle: "النسخة الأصلية الثابتة",
    versionLocked: "v1.0.0",
    stayOriginal: "البقاء على النسخة الأصلية",
    pairingTitle: "المفتاح العام (SG1)",
    copyKey: "نسخ",
    copied: "تم",
    partnerPlaceholder: "مفتاح الحارس (SG1...)",
    linkBtn: "ربط",
    linkedBadge: "مرتبط",
    badKeyMsg: "المفتاح يجب أن يبدأ بـ SG1.",
    updatesTitle: "التحديثات (14 يوماً)",
    importBtn: "استيراد",
    noUpdate: "لا يوجد تحديث",
    daysLeft: "أيام",
    readyToApprove: "جاهز",
    approveBtn: "موافقة",
    rejectBtn: "رفض",
    approveBlockedOriginal: "ألغِ خيار النسخة الأصلية أولاً.",
    approveBlockedDays: "مهلة 14 يوماً لم تنتهِ بعد.",
    approveBlockedGuard: "فعّل الحارس للهاتف أولاً.",
    approvedMsg: "تمت الموافقة.",
    rejectedMsg: "تم الرفض.",
    invalidPkg: "ملف غير صالح.",
    close: "إغلاق",
  },
  fr: {
    headerTitle: "Garde du Garde",
    headerSub: "Obligatoire · v1.0.0",
    headerSubPending: "MAJ en attente",
    modalTitle: "Garde du Garde (Obligatoire)",
    phoneGateTitle: "Garde Téléphone",
    phoneGateLocked: "Verrouillé",
    phoneGateUnlocked: "Actif",
    phoneGateBtn: "Activer",
    phoneRequiredTitle: "Requiert le Garde Téléphone",
    phoneRequiredBtn: "Activer et lier Garde Tél.",
    phoneUnlinkedTitle: "Requiert la liaison au Garde Téléphone",
    phoneLinkNowBtn: "Lier le Garde Téléphone",
    phoneLinkedBadge: "Lié au Garde Téléphone",
    phoneOptionalLabel: "Garde Téléphone (Opt.)",
    ownGuardLabel: "Garde du Garde (Oblig.)",
    mandatoryBadge: "Obligatoire",
    on: "ON",
    off: "OFF",
    tokenPlaceholder: "Jeton (SGT1...)",
    verifyTokenBtn: "OK",
    tokenValidMsg: "Validé.",
    tokenInvalidMsg: "Jeton invalide.",
    needPairKeyMsg: "Liez d'abord la clé SG1.",
    versionTitle: "Version originale",
    versionLocked: "v1.0.0",
    stayOriginal: "Rester sur l'originale",
    pairingTitle: "Clé publique (SG1)",
    copyKey: "Copier",
    copied: "OK",
    partnerPlaceholder: "Clé (SG1...)",
    linkBtn: "Lier",
    linkedBadge: "Liée",
    badKeyMsg: "Doit commencer par SG1.",
    updatesTitle: "MAJ (14 jours)",
    importBtn: "Importer",
    noUpdate: "Aucune MAJ",
    daysLeft: "j",
    readyToApprove: "Prête",
    approveBtn: "Approuver",
    rejectBtn: "Rejeter",
    approveBlockedOriginal: "Désactivez version originale.",
    approveBlockedDays: "14 jours non écoulés.",
    approveBlockedGuard: "Activez le Garde Téléphone.",
    approvedMsg: "Approuvée.",
    rejectedMsg: "Rejetée.",
    invalidPkg: "Fichier invalide.",
    close: "Fermer",
  },
  en: {
    headerTitle: "Guard's Guard",
    headerSub: "Mandatory · v1.0.0",
    headerSubPending: "Update pending",
    modalTitle: "Guard's Guard (Mandatory)",
    phoneGateTitle: "Phone Guard",
    phoneGateLocked: "Locked",
    phoneGateUnlocked: "Active",
    phoneGateBtn: "Verify",
    phoneRequiredTitle: "Requires Phone Guard",
    phoneRequiredBtn: "Enable & link Phone Guard",
    phoneUnlinkedTitle: "Requires Phone Guard link",
    phoneLinkNowBtn: "Link Phone Guard now",
    phoneLinkedBadge: "Linked to Phone Guard",
    phoneOptionalLabel: "Phone Guard (Opt.)",
    ownGuardLabel: "Guard's Guard (Req.)",
    mandatoryBadge: "Mandatory",
    on: "ON",
    off: "OFF",
    tokenPlaceholder: "Token (SGT1...)",
    verifyTokenBtn: "Verify",
    tokenValidMsg: "Verified.",
    tokenInvalidMsg: "Invalid token.",
    needPairKeyMsg: "Link SG1 key first.",
    versionTitle: "Original Version",
    versionLocked: "v1.0.0",
    stayOriginal: "Stay on original version",
    pairingTitle: "Public Key (SG1)",
    copyKey: "Copy",
    copied: "OK",
    partnerPlaceholder: "Key (SG1...)",
    linkBtn: "Link",
    linkedBadge: "Linked",
    badKeyMsg: "Key must start with SG1.",
    updatesTitle: "Updates (14 days)",
    importBtn: "Import",
    noUpdate: "No updates",
    daysLeft: "d left",
    readyToApprove: "Ready",
    approveBtn: "Approve",
    rejectBtn: "Reject",
    approveBlockedOriginal: "Disable original lock first.",
    approveBlockedDays: "14-day delay not elapsed.",
    approveBlockedGuard: "Verify Phone Guard first.",
    approvedMsg: "Approved.",
    rejectedMsg: "Rejected.",
    invalidPkg: "Invalid file.",
    close: "Close",
  },
};

function useGuardCopy() {
  const { lang } = useLanguage();
  if (lang === "fr") return COPY.fr;
  if (lang === "en") return COPY.en;
  return COPY.ar;
}

const VARIANT_STYLES = {
  blue: {
    btnIdle: "border-blue-500/50 bg-blue-500/10 hover:border-blue-400 hover:bg-blue-500/15",
    iconBox: "bg-blue-600/25 border-blue-400/45 text-blue-300",
    dot: "bg-blue-400",
    title: "text-blue-100",
    sub: "text-blue-300",
    modalBorder: "border-blue-500/40",
    versionBorder: "border-blue-500/25",
    badge: "bg-blue-500/15 border-blue-400/35 text-blue-200",
    accentIcon: "text-blue-300",
    accentCheckbox: "accent-blue-500",
    outlineBtn: "border-blue-500/40 bg-blue-500/15 hover:bg-blue-500/25 text-blue-200",
    solidBtn: "bg-blue-600 hover:bg-blue-500 text-white",
    focusRing: "focus:ring-blue-500",
  },
  indigo: {
    btnIdle: "border-indigo-500/50 bg-indigo-500/10 hover:border-indigo-400 hover:bg-indigo-500/15",
    iconBox: "bg-indigo-600/25 border-indigo-400/45 text-indigo-300",
    dot: "bg-indigo-400",
    title: "text-indigo-100",
    sub: "text-indigo-300",
    modalBorder: "border-indigo-500/40",
    versionBorder: "border-indigo-500/25",
    badge: "bg-indigo-500/15 border-indigo-400/35 text-indigo-200",
    accentIcon: "text-indigo-300",
    accentCheckbox: "accent-indigo-500",
    outlineBtn: "border-indigo-500/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200",
    solidBtn: "bg-indigo-600 hover:bg-indigo-500 text-white",
    focusRing: "focus:ring-indigo-500",
  },
} as const;

export const AppGuardHeaderBox: React.FC<{
  onOpenModal: () => void;
  hasPendingUpdate?: boolean;
  variant?: "blue" | "indigo";
  titleOverride?: string;
  subOverride?: string;
  isBlocked?: boolean;
}> = ({
  onOpenModal,
  hasPendingUpdate = false,
  variant = "blue",
  titleOverride,
  subOverride,
  isBlocked = false,
}) => {
  const copy = useGuardCopy();
  const st = VARIANT_STYLES[variant];

  return (
    <button
      type="button"
      onClick={onOpenModal}
      className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-all cursor-pointer text-start shrink-0 ${
        hasPendingUpdate
          ? "border-amber-400/70 bg-amber-500/15 hover:bg-amber-500/20"
          : isBlocked
          ? "border-slate-700 bg-slate-900/80 hover:border-amber-500/50"
          : st.btnIdle
      }`}
      title={titleOverride || copy.modalTitle}
    >
      <span
        className={`relative w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
          hasPendingUpdate
            ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
            : isBlocked
            ? "bg-slate-800 border-slate-700 text-slate-400"
            : st.iconBox
        }`}
      >
        {isBlocked ? <Lock className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
        <span
          className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0F1522] ${
            hasPendingUpdate
              ? "bg-amber-400 animate-pulse"
              : isBlocked
              ? "bg-amber-500"
              : st.dot
          }`}
        />
      </span>
      <div className="leading-tight">
        <div className={`text-xs font-bold whitespace-nowrap ${isBlocked ? "text-slate-300" : st.title}`}>
          {titleOverride || copy.headerTitle}
        </div>
        <div
          className={`text-[10px] font-medium whitespace-nowrap ${
            hasPendingUpdate
              ? "text-amber-300"
              : isBlocked
              ? "text-amber-400"
              : st.sub
          }`}
        >
          {hasPendingUpdate ? copy.headerSubPending : subOverride || copy.headerSub}
        </div>
      </div>
    </button>
  );
};

interface ImmutableVersionGuardProps {
  showModal: boolean;
  onCloseModal: () => void;
  onPendingChange?: (pending: boolean) => void;
  userSignatureId: string;
  profile: UserProfile;
  onPhoneGuardVerified?: (token: string) => void;
  phoneGuardUnlocked?: boolean;
  phoneGuardSeconds?: number;
  storagePrefix?: string;
  variant?: "blue" | "indigo";
  modalTitleOverride?: string;
  /** When true, this guard requires Phone Guard to be turned ON and linked first */
  requiresPhoneGuard?: boolean;
  /** Whether the optional Phone Guard is currently enabled */
  phoneGuardEnabled?: boolean;
  /** Whether Phone Guard is explicitly linked to this guard */
  isLinkedToPhone?: boolean;
  /** Callback to turn ON and/or link Phone Guard directly from the blocked screen */
  onEnablePhoneGuard?: () => void;
}

export const ImmutableVersionGuard: React.FC<ImmutableVersionGuardProps> = ({
  showModal,
  onCloseModal,
  onPendingChange,
  userSignatureId,
  profile,
  onPhoneGuardVerified,
  phoneGuardUnlocked = false,
  phoneGuardSeconds = 0,
  storagePrefix = "guard",
  variant = "blue",
  modalTitleOverride,
  requiresPhoneGuard = false,
  phoneGuardEnabled = true,
  isLinkedToPhone = true,
  onEnablePhoneGuard,
}) => {
  const { t } = useLanguage();
  const copy = useGuardCopy();
  const st = VARIANT_STYLES[variant];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const SEAL_KEY = `${storagePrefix}_immutable_version_seal`;
  const STAY_KEY = `${storagePrefix}_stay_on_original_v1`;
  const DETECTED_KEY = `${storagePrefix}_update_first_seen_at`;
  const PKG_KEY = `${storagePrefix}_quarantined_update_pkg`;
  const PARTNER_KEY = `${storagePrefix}_linked_partner_key`;
  const PUB_KEY = `${storagePrefix}_public_pairing_key`;

  const [stayOriginal, setStayOriginal] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STAY_KEY);
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  const [publicKey, setPublicKey] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<boolean>(false);

  const [partnerInput, setPartnerInput] = useState<string>(() => {
    try {
      return localStorage.getItem(PARTNER_KEY) || "";
    } catch {
      return "";
    }
  });
  const [linkedPartner, setLinkedPartner] = useState<string>(() => {
    try {
      return localStorage.getItem(PARTNER_KEY) || "";
    } catch {
      return "";
    }
  });

  const [quarantinedPkg, setQuarantinedPkg] = useState<QuarantinedPackage | null>(() => {
    try {
      const raw = localStorage.getItem(PKG_KEY);
      return raw ? (JSON.parse(raw) as QuarantinedPackage) : null;
    } catch {
      return null;
    }
  });

  const [tokenInput, setTokenInput] = useState<string>("");
  const [showPhoneTest, setShowPhoneTest] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<"unlock_original" | "approve_update" | null>(
    null
  );
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const blockedByDisabledPhoneGuard =
    requiresPhoneGuard && (!phoneGuardEnabled || !isLinkedToPhone);
  const requirePhoneCheck = phoneGuardEnabled && isLinkedToPhone;

  useEffect(() => {
    (async () => {
      try {
        if (!localStorage.getItem(SEAL_KEY)) {
          const seal = await sha256Hex(`${storagePrefix}_V1_${userSignatureId}`);
          localStorage.setItem(SEAL_KEY, seal);
        }
        const pub = await getGreenPublicKeyString();
        localStorage.setItem(PUB_KEY, pub);
        setPublicKey(pub);

        const incoming = extractIncomingTokenFromUrl();
        if (incoming) {
          const trustedKey = localStorage.getItem(PARTNER_KEY) || pub;
          const res = await verifyActivationToken(incoming, trustedKey);
          if (res.valid) {
            onPhoneGuardVerified?.(incoming);
            setFeedback({ type: "ok", text: copy.tokenValidMsg });
          } else {
            setFeedback({ type: "err", text: copy.tokenInvalidMsg });
          }
        }
      } catch {}
    })();
  }, [userSignatureId, storagePrefix]);

  useEffect(() => {
    onPendingChange?.(Boolean(quarantinedPkg));
  }, [quarantinedPkg, onPendingChange]);

  if (!showModal) return null;

  const remainingDays = (() => {
    if (!quarantinedPkg) return 0;
    const elapsed = Date.now() - quarantinedPkg.importedAt;
    const left = Math.max(0, QUARANTINE_MS - elapsed);
    return Math.ceil(left / (24 * 60 * 60 * 1000));
  })();

  const handleToggleStayOriginal = () => {
    setFeedback(null);
    if (stayOriginal) {
      if (requirePhoneCheck && !phoneGuardUnlocked) {
        setPendingAction("unlock_original");
        setShowPhoneTest(true);
        return;
      }
      setStayOriginal(false);
      try {
        localStorage.setItem(STAY_KEY, "false");
      } catch {}
    } else {
      setStayOriginal(true);
      try {
        localStorage.setItem(STAY_KEY, "true");
      } catch {}
    }
  };

  const handleCopyPublicKey = async () => {
    if (!publicKey) return;
    try {
      await navigator.clipboard.writeText(publicKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    } catch {}
  };

  const handleLinkPartner = (e: React.FormEvent) => {
    e.preventDefault();
    const val = partnerInput.trim();
    if (!val) return;
    if (!val.startsWith("SG1.")) {
      setFeedback({ type: "err", text: copy.badKeyMsg });
      return;
    }
    setLinkedPartner(val);
    try {
      localStorage.setItem(PARTNER_KEY, val);
    } catch {}
    setFeedback({ type: "ok", text: copy.linkedBadge });
  };

  const handleVerifyPastedToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const trustedKey = linkedPartner || publicKey;
    if (!trustedKey || !trustedKey.startsWith("SG1.")) {
      setFeedback({ type: "err", text: copy.needPairKeyMsg });
      return;
    }
    const res = await verifyActivationToken(tokenInput, trustedKey);
    if (!res.valid) {
      setFeedback({ type: "err", text: copy.tokenInvalidMsg });
      return;
    }
    setTokenInput("");
    handlePhoneTestPassed(tokenInput.trim());
    setFeedback({ type: "ok", text: copy.tokenValidMsg });
  };

  const handleImportUpdate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFeedback(null);

    try {
      const text = await file.text();
      const digest = await sha256Hex(text);
      let version = "pending";
      try {
        const parsed = JSON.parse(text) as { version?: string };
        if (parsed?.version) version = String(parsed.version);
      } catch {}

      const pkg: QuarantinedPackage = {
        fileName: file.name,
        version,
        digest,
        sizeBytes: file.size,
        importedAt: Date.now(),
      };
      setQuarantinedPkg(pkg);
      try {
        localStorage.setItem(PKG_KEY, JSON.stringify(pkg));
        localStorage.setItem(DETECTED_KEY, String(pkg.importedAt));
      } catch {}
    } catch {
      setFeedback({ type: "err", text: copy.invalidPkg });
    }
  };

  const handleApproveUpdate = () => {
    setFeedback(null);
    if (!quarantinedPkg) return;
    if (remainingDays > 0) {
      setFeedback({ type: "err", text: copy.approveBlockedDays });
      return;
    }
    if (stayOriginal) {
      setFeedback({ type: "err", text: copy.approveBlockedOriginal });
      return;
    }
    if (requirePhoneCheck && !phoneGuardUnlocked) {
      setPendingAction("approve_update");
      setShowPhoneTest(true);
      return;
    }
    setQuarantinedPkg(null);
    try {
      localStorage.removeItem(PKG_KEY);
      localStorage.removeItem(DETECTED_KEY);
    } catch {}
    setFeedback({ type: "ok", text: copy.approvedMsg });
  };

  const handleRejectUpdate = () => {
    setQuarantinedPkg(null);
    try {
      localStorage.removeItem(PKG_KEY);
      localStorage.removeItem(DETECTED_KEY);
    } catch {}
    setFeedback({ type: "ok", text: copy.rejectedMsg });
  };

  const handlePhoneTestPassed = (token: string) => {
    onPhoneGuardVerified?.(token);
    setShowPhoneTest(false);
    if (pendingAction === "unlock_original") {
      setStayOriginal(false);
      try {
        localStorage.setItem(STAY_KEY, "false");
      } catch {}
    } else if (
      pendingAction === "approve_update" &&
      quarantinedPkg &&
      remainingDays === 0 &&
      !stayOriginal
    ) {
      setQuarantinedPkg(null);
      try {
        localStorage.removeItem(PKG_KEY);
        localStorage.removeItem(DETECTED_KEY);
      } catch {}
      setFeedback({ type: "ok", text: copy.approvedMsg });
    }
    setPendingAction(null);
  };

  const modalTitle = modalTitleOverride || copy.modalTitle;

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onCloseModal}
    >
      <div
        className={`w-full max-w-md rounded-3xl border ${st.modalBorder} bg-[#0F1522] p-5 shadow-2xl space-y-3.5 my-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${st.iconBox}`}>
              <ShieldCheck className="w-4 h-4" />
            </span>
            <h2 className={`text-sm font-bold ${st.title}`}>{modalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowPhoneTest(false);
              setPendingAction(null);
              onCloseModal();
            }}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
            aria-label={copy.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Blocked Gate when Apps Guard requires Phone Guard and it is OFF or unlinked */}
        {blockedByDisabledPhoneGuard ? (
          <div className="py-5 text-center space-y-4">
            <div className="inline-flex p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-300">
              {!phoneGuardEnabled ? <Lock className="w-7 h-7" /> : <Link2 className="w-7 h-7" />}
            </div>
            <div className="text-sm font-bold text-slate-100">
              {!phoneGuardEnabled ? copy.phoneRequiredTitle : copy.phoneUnlinkedTitle}
            </div>
            {onEnablePhoneGuard && (
              <button
                type="button"
                onClick={onEnablePhoneGuard}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 text-xs cursor-pointer shadow-lg shadow-emerald-600/20"
              >
                {!phoneGuardEnabled ? (
                  <Smartphone className="w-4 h-4" />
                ) : (
                  <Link2 className="w-4 h-4" />
                )}
                <span>
                  {!phoneGuardEnabled ? copy.phoneRequiredBtn : copy.phoneLinkNowBtn}
                </span>
              </button>
            )}
          </div>
        ) : showPhoneTest ? (
          <MinimalFourBoxPortal
            targetAppName={modalTitle}
            profile={profile}
            onUnlockSuccess={handlePhoneTestPassed}
            onBackToApp={() => {
              setShowPhoneTest(false);
              setPendingAction(null);
            }}
          />
        ) : (
          <div className="space-y-3">
            {feedback && (
              <div
                className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                  feedback.type === "ok"
                    ? "border-emerald-500/40 bg-emerald-950/35 text-emerald-200"
                    : "border-red-500/40 bg-red-950/35 text-red-200"
                }`}
              >
                {feedback.type === "ok" ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Status chip showing Mandatory Guard's Guard */}
            {!requiresPhoneGuard && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-blue-500/35 bg-blue-500/10 text-[11px] font-bold text-blue-200">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span>{copy.ownGuardLabel}</span>
                </span>
                <Lock className="w-3.5 h-3.5 text-blue-300 shrink-0" />
              </div>
            )}

            {/* Embedded Green Phone Guard Gate (shown directly when enabled & linked) */}
            {requirePhoneCheck && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    {phoneGuardUnlocked ? (
                      <Unlock className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <span className="font-bold text-emerald-100">{copy.phoneGateTitle}</span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-emerald-500/35 bg-emerald-500/15 text-[10px] font-semibold text-emerald-300">
                      <Link2 className="w-2.5 h-2.5" />
                      <span>{copy.phoneLinkedBadge}</span>
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        phoneGuardUnlocked ? "text-emerald-400" : "text-amber-300"
                      }`}
                    >
                      {phoneGuardUnlocked
                        ? `${copy.phoneGateUnlocked} (${phoneGuardSeconds}s)`
                        : copy.phoneGateLocked}
                    </span>
                  </div>
                  {!phoneGuardUnlocked && (
                    <button
                      type="button"
                      onClick={() => setShowPhoneTest(true)}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      {copy.phoneGateBtn}
                    </button>
                  )}
                </div>

                {!phoneGuardUnlocked && (
                  <form onSubmit={handleVerifyPastedToken} className="flex items-center gap-2">
                    <input
                      type="password"
                      autoComplete="off"
                      dir="ltr"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder={copy.tokenPlaceholder}
                      className="flex-1 min-w-0 rounded-xl border border-slate-700 bg-[#0F1522] px-3 py-1.5 text-[11px] font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      {copy.verifyTokenBtn}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* 1. Fixed Original Version (v1.0.0) */}
            <div className={`rounded-2xl border ${st.versionBorder} bg-[#06090F] p-3.5 space-y-2.5`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-100">{copy.versionTitle}</span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg border ${st.badge}`}>
                  {copy.versionLocked}
                </span>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={stayOriginal}
                  onChange={handleToggleStayOriginal}
                  className={`w-4 h-4 rounded border-slate-600 cursor-pointer ${st.accentCheckbox}`}
                />
                <span className="text-xs text-slate-300">{copy.stayOriginal}</span>
              </label>
            </div>

            {/* 2. Public Key & App Linking */}
            <div className="rounded-2xl border border-slate-800 bg-[#06090F] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-100">
                  <KeyRound className={`w-3.5 h-3.5 ${st.accentIcon}`} />
                  <span>{copy.pairingTitle}</span>
                </span>
              </div>

              {publicKey && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={publicKey}
                    className="flex-1 min-w-0 rounded-xl border border-slate-800 bg-[#0F1522] px-3 py-1.5 text-[11px] font-mono text-slate-200 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyPublicKey}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer shrink-0 ${st.outlineBtn}`}
                  >
                    {copiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey ? copy.copied : copy.copyKey}</span>
                  </button>
                </div>
              )}

              <form onSubmit={handleLinkPartner} className="flex items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={partnerInput}
                  onChange={(e) => setPartnerInput(e.target.value)}
                  placeholder={copy.partnerPlaceholder}
                  className={`flex-1 min-w-0 rounded-xl border border-slate-700 bg-[#0F1522] px-3 py-1.5 text-[11px] font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 ${st.focusRing}`}
                />
                <button
                  type="submit"
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 ${st.solidBtn}`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>
                    {linkedPartner && linkedPartner === partnerInput ? copy.linkedBadge : copy.linkBtn}
                  </span>
                </button>
              </form>
            </div>

            {/* 3. Updates (14-Day Quarantine) */}
            <div className="rounded-2xl border border-slate-800 bg-[#06090F] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-100">
                  <Clock className={`w-3.5 h-3.5 ${st.accentIcon}`} />
                  <span>{copy.updatesTitle}</span>
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${st.outlineBtn}`}
                >
                  <Upload className="w-3 h-3" />
                  <span>{copy.importBtn}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".sgupdate,.mydocupdate,.json"
                  onChange={handleImportUpdate}
                  className="hidden"
                />
              </div>

              {!quarantinedPkg ? (
                <div className="text-[11px] text-slate-500 text-center py-2">
                  {copy.noUpdate}
                </div>
              ) : (
                <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-amber-200 truncate">
                      {quarantinedPkg.fileName}
                    </span>
                    <span className="text-[11px] font-bold text-amber-300 whitespace-nowrap">
                      {remainingDays > 0 ? `${remainingDays} ${copy.daysLeft}` : copy.readyToApprove}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleApproveUpdate}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${st.solidBtn}`}
                    >
                      {copy.approveBtn}
                    </button>
                    <button
                      type="button"
                      onClick={handleRejectUpdate}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl border border-red-500/40 bg-red-950/40 hover:bg-red-900/40 text-red-300 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{copy.rejectBtn}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
