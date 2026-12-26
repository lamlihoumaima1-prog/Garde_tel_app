import React from "react";
import { RotateCcw, ShieldAlert } from "lucide-react";
import { IntrusionLogEntry } from "../types";

interface LockoutOverlayProps {
  latestAttempt: IntrusionLogEntry;
  intrusionLog: IntrusionLogEntry[];
  onDismissLockout: () => void;
}

export const LockoutOverlay: React.FC<LockoutOverlayProps> = ({
  latestAttempt,
  intrusionLog,
  onDismissLockout,
}) => {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="lockout-heading"
      className="fixed inset-0 z-50 bg-[#090407]/95 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      <div className="max-w-2xl w-full rounded-xl border border-red-500/60 bg-[#14090D] p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-4 border-b border-red-500/30 pb-5">
          <div className="p-3 rounded-xl border border-red-500/40 bg-red-950/60 shrink-0">
            <ShieldAlert className="w-7 h-7 text-red-400" />
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-red-400">
              إنذار أمني عالي المستوى · LOCKOUT ENGAGED
            </div>
            <h2
              id="lockout-heading"
              className="text-xl sm:text-2xl font-bold text-red-100"
            >
              تم تعليق توليد الختم وتسجيل محاولة الاختراق
            </h2>
            <p className="text-sm text-red-200/80">
              رصد الحارس الثابت خللاً في التحقق من العُقد أو تعارضاً في السياق الجغرافي أو الكود الثلاثي.
            </p>
          </div>
        </div>

        {/* Failed Conditions Detail */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-red-300">
            أسباب الحظر المسجلة في هذه المحاولة:
          </div>
          <ul className="space-y-2 rounded-lg border border-red-500/30 bg-[#0B0407] p-4 text-sm text-red-100 list-disc list-inside">
            {latestAttempt.reasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        </div>

        {/* Recorded Attempt Metadata */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-red-300/80 font-mono-tabular">
          <span dir="ltr">ID: {latestAttempt.id}</span>
          <span aria-hidden="true">·</span>
          <span dir="ltr">{latestAttempt.fingerprintId}</span>
          <span aria-hidden="true">·</span>
          <span>المدينة: {latestAttempt.targetCity}</span>
          <span aria-hidden="true">·</span>
          <span dir="ltr">[{latestAttempt.attemptedComposite}]</span>
        </div>

        {/* Recent Intrusion Log */}
        {intrusionLog.length > 0 && (
          <div className="space-y-2 border-t border-red-500/25 pt-4">
            <div className="text-xs font-semibold text-red-300">
              سجل محاولات الاختراق المرصودة ({intrusionLog.length})
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {intrusionLog.slice(0, 5).map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-500/20 bg-[#0B0407] px-3 py-2 text-xs text-red-200/85"
                >
                  <span className="truncate max-w-md">{entry.reasons[0]}</span>
                  <span dir="ltr" className="font-mono-tabular text-red-400">
                    {new Date(entry.timestamp).toLocaleTimeString("en-GB")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end pt-2">
          <button
            type="button"
            onClick={onDismissLockout}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-semibold px-5 py-3 transition-colors"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>العودة لتصحيح العُقد وإعادة الفحص</span>
          </button>
        </div>
      </div>
    </div>
  );
};
