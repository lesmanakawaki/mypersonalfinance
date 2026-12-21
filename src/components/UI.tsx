import {AlertTriangle, CheckCircle2, Download, Info, Share2, X} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {formatNumericInput, parseNumericInput} from '../utils/format';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      className="no-print fixed top-[calc(var(--safe-top)+0.75rem)] left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon =
          t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertTriangle : Info;
        const tone =
          t.type === 'success'
            ? 'bg-emerald-700 text-white border-emerald-600'
            : t.type === 'error'
              ? 'bg-red-700 text-white border-red-600'
              : 'bg-slate-900 text-white border-slate-700 dark:bg-slate-800';
        return (
          <div
            key={t.id}
            className={`pointer-events-auto animate-fade-in flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium ${tone}`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="p-1 -mr-1 rounded-lg hover:bg-white/15 transition-colors"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function SheetModal({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-[2px] animate-fade-in"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-2xl animate-sheet-in pb-safe`}
      >
        <div className="sm:hidden w-10 h-1 rounded-full bg-[var(--border-strong)] mx-auto mt-2.5 shrink-0" />
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--border-color)] shrink-0">
          <h2 className="text-base font-semibold text-[var(--text-primary)] truncate">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Konfirmasi',
  cancelLabel = 'Batal',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <SheetModal open={open} title={title} onClose={onCancel} maxWidth="max-w-sm">
      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{description}</p>
      <div className="flex items-center justify-end gap-2.5 mt-6">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors whitespace-nowrap"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`min-h-[44px] px-5 py-2 rounded-xl text-sm font-medium text-white transition-colors whitespace-nowrap disabled:opacity-60 ${
            danger
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)]'
          }`}
        >
          {loading ? 'Memproses...' : confirmLabel}
        </button>
      </div>
    </SheetModal>
  );
}

export function CurrencyInput({
  value,
  onChange,
  currency = 'Rp',
  placeholder = '0',
  error,
  autoFocus = false,
  id,
}: {
  value: number;
  onChange: (num: number) => void;
  currency?: string;
  placeholder?: string;
  error?: string;
  autoFocus?: boolean;
  id?: string;
}) {
  const display = value > 0 ? formatNumericInput(String(value)) : '';
  return (
    <div>
      <div
        className={`flex items-center rounded-xl border bg-[var(--bg-surface)] px-3.5 transition-colors focus-within:ring-2 focus-within:ring-[var(--accent-primary)]/25 ${
          error
            ? 'border-red-500 focus-within:border-red-500'
            : 'border-[var(--border-color)] focus-within:border-[var(--accent-primary)]'
        }`}
      >
        <span className="text-base font-semibold text-[var(--text-muted)] mr-2 select-none">
          {currency}
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          value={display}
          onChange={(e) => onChange(parseNumericInput(e.target.value))}
          placeholder={placeholder}
          className="w-full min-h-[48px] bg-transparent text-xl font-semibold font-num text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:outline-none"
        />
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4">
      <div className="w-12 h-12 rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-muted)] flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function PWAInstallButton({fullWidth = false}: {fullWidth?: boolean}) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium transition-colors whitespace-nowrap ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        Install Aplikasi
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-sm font-medium transition-colors whitespace-nowrap ${
          fullWidth ? 'w-full' : ''
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        {isIOS ? 'Panduan Install iPhone' : 'Cara Install Aplikasi'}
      </button>

      <SheetModal open={showGuide} title="Install My Personal Finance" onClose={() => setShowGuide(false)} maxWidth="max-w-sm">
        <div className="space-y-4 text-sm text-[var(--text-secondary)]">
          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]">
            <p className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[var(--accent-primary)]" />
              iPhone / iPad (Safari)
            </p>
            <ol className="list-decimal list-inside mt-2 space-y-1 text-xs leading-relaxed">
              <li>Buka aplikasi ini melalui browser Safari.</li>
              <li>Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah.</li>
              <li>Gulir lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</li>
              <li>Ketuk <strong>Tambah</strong>. Aplikasi siap digunakan offline.</li>
            </ol>
          </div>
          <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)]">
            <p className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Download className="w-4 h-4 text-[var(--accent-primary)]" />
              Android (Chrome)
            </p>
            <ol className="list-decimal list-inside mt-2 space-y-1 text-xs leading-relaxed">
              <li>Ketuk ikon menu titik tiga (⋮) di pojok kanan atas Chrome.</li>
              <li>Pilih <strong>Install aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</li>
              <li>Konfirmasi instalasi agar aset tersimpan penuh untuk mode pesawat.</li>
            </ol>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="w-full min-h-[44px] rounded-xl bg-[var(--accent-primary)] text-white font-medium hover:bg-[var(--accent-primary-hover)] transition-colors"
          >
            Mengerti
          </button>
        </div>
      </SheetModal>
    </>
  );
}
