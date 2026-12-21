import {Delete, Lock} from 'lucide-react';
import {useEffect, useState} from 'react';
import {verifyPin} from '../utils/crypto';

export function PinLockScreen({
  appName,
  pinSalt,
  pinHash,
  onUnlocked,
}: {
  appName: string;
  pinSalt: string;
  pinHash: string;
  onUnlocked: () => void;
}) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const pushDigit = (d: string) => {
    if (checking || digits.length >= 6) return;
    setError('');
    setDigits((prev) => prev + d);
  };

  const popDigit = () => {
    if (checking) return;
    setError('');
    setDigits((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    if (digits.length === 6) {
      setChecking(true);
      verifyPin(digits, pinSalt, pinHash).then((ok) => {
        if (ok) {
          onUnlocked();
        } else {
          setError('PIN salah. Silakan coba lagi.');
          setDigits('');
        }
        setChecking(false);
      });
    }
  }, [digits, pinSalt, pinHash, onUnlocked]);

  const handleManualUnlock = async () => {
    if (digits.length < 4) {
      setError('Masukkan minimal 4 digit PIN.');
      return;
    }
    setChecking(true);
    const ok = await verifyPin(digits, pinSalt, pinHash);
    if (ok) {
      onUnlocked();
    } else {
      setError('PIN salah. Silakan coba lagi.');
      setDigits('');
    }
    setChecking(false);
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'OK', '0', 'DEL'];

  return (
    <div className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[var(--bg-canvas)] px-6 py-10 pt-safe pb-safe">
      <div className="w-full max-w-xs flex flex-col items-center text-center">
        <div className="w-14 h-14 rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] flex items-center justify-center mb-4">
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-semibold text-[var(--text-primary)]">{appName}</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">Masukkan PIN untuk membuka aplikasi</p>

        <div className="flex items-center gap-3 mt-7 mb-2">
          {Array.from({length: 6}).map((_, i) => (
            <span
              key={i}
              className={`w-3.5 h-3.5 rounded-full border-2 transition-colors ${
                i < digits.length
                  ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)]'
                  : 'border-[var(--border-strong)]'
              }`}
            />
          ))}
        </div>

        <p className="text-xs text-red-600 dark:text-red-400 h-5 mt-1">{error}</p>

        <div className="grid grid-cols-3 gap-3 w-full mt-5">
          {keys.map((k) => {
            if (k === 'DEL') {
              return (
                <button
                  key={k}
                  type="button"
                  onClick={popDigit}
                  className="h-16 rounded-2xl bg-[var(--bg-subtle)] text-[var(--text-primary)] flex items-center justify-center active:scale-95 transition-transform"
                  aria-label="Hapus digit"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }
            if (k === 'OK') {
              return (
                <button
                  key={k}
                  type="button"
                  onClick={handleManualUnlock}
                  disabled={checking}
                  className="h-16 rounded-2xl bg-[var(--accent-primary)] text-white text-sm font-semibold active:scale-95 transition-transform"
                >
                  Masuk
                </button>
              );
            }
            return (
              <button
                key={k}
                type="button"
                onClick={() => pushDigit(k)}
                className="h-16 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] text-xl font-semibold font-num text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:scale-95 transition-transform"
              >
                {k}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[var(--text-muted)] mt-6 leading-relaxed">
          PIN berfungsi sebagai kunci layar aplikasi, bukan enkripsi penuh database. Simpan file backup JSON secara berkala.
        </p>
      </div>
    </div>
  );
}
