import React from 'react';
import { AlertTriangle, Trash2, Loader2, X, ShieldAlert } from 'lucide-react';

interface AdminConfirmModalProps {
  isOpen: boolean;
  title: string;
  itemName?: string;
  itemType?: string;
  description?: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  recoverableNote?: string;
  recoveryNote?: string;
  isLoading?: boolean;
  isProcessing?: boolean;
  errorMessage?: string | null;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const AdminConfirmModal: React.FC<AdminConfirmModalProps> = ({
  isOpen,
  title,
  itemName,
  itemType,
  description,
  message,
  confirmLabel = 'Confirm Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  recoverableNote,
  recoveryNote,
  isLoading = false,
  isProcessing = false,
  errorMessage = null,
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  const busy = isLoading || isProcessing;
  const bodyText = description || message || '';
  const backupNote = recoverableNote || recoveryNote;
  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-confirm-title"
    >
      <div className="w-full max-w-md bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-stone-100 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isDanger
                  ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400'
                  : isWarning
                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400'
                  : 'bg-sky-100 dark:bg-sky-950/60 text-[#1c355e] dark:text-sky-400'
              }`}
            >
              {isDanger ? <Trash2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            </div>
            <div>
              <h3
                id="admin-confirm-title"
                className="font-serif text-base font-bold text-stone-900 dark:text-stone-100"
              >
                {title}
              </h3>
              {itemType && (
                <span className="text-[11px] font-mono uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  {itemType}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
            aria-label="Close confirmation dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {itemName && (
            <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-850 border border-stone-200 dark:border-stone-800">
              <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 mb-1">
                Selected Item
              </div>
              <div className="font-semibold text-stone-900 dark:text-stone-100 break-words">
                {itemName}
              </div>
            </div>
          )}

          {bodyText && (
            <p className="text-stone-600 dark:text-stone-300 leading-relaxed">{bodyText}</p>
          )}

          {backupNote && (
            <div className="p-2.5 rounded-lg bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/70 text-[11px] text-sky-900 dark:text-sky-200 flex items-start gap-2">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{backupNote}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-stone-50 dark:bg-stone-950/50 border-t border-stone-100 dark:border-stone-800">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 text-xs font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-50 cursor-pointer transition"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs disabled:opacity-60 cursor-pointer transition ${
              isDanger
                ? 'bg-red-600 hover:bg-red-700'
                : isWarning
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-[#1c355e] hover:bg-[#102344]'
            }`}
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{busy ? 'Processing...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
