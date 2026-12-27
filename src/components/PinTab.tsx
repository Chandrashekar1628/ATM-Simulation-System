import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { Account } from '../types/atm';

interface PinTabProps {
  account: Account;
  onChangePin: (
    currentPin: string,
    newPin: string,
    confirmPin: string
  ) => { ok: boolean; error?: string };
}

export default function PinTab({ account, onChangePin }: PinTabProps) {
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(false);
    const res = onChangePin(currentPin, newPin, confirmPin);
    if (!res.ok) {
      setError(res.error ?? 'Could not update PIN.');
      return;
    }
    setError(null);
    setSuccess(true);
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
  };

  const onlyFourDigits = (value: string) => value.replace(/\D/g, '').slice(0, 4);

  return (
    <div className="max-w-xl animate-atm-in">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Change ATM PIN</h2>
            <p className="text-sm text-slate-600 mt-1">
              Update the 4-digit PIN linked to card ending{' '}
              <span className="font-mono text-slate-900 tabular-nums">
                {account.cardNumber.slice(-4)}
              </span>
              .
            </p>
          </div>
          <KeyRound className="h-6 w-6 text-slate-700 shrink-0" />
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-700" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-700" />
            <span>
              Your ATM PIN has been updated successfully. Use your new PIN the next
              time you sign in.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="pin-current"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Current 4-Digit PIN
            </label>
            <input
              id="pin-current"
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={4}
              autoComplete="off"
              value={currentPin}
              onChange={(e) => {
                setCurrentPin(onlyFourDigits(e.target.value));
                setError(null);
              }}
              placeholder="••••"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 font-mono text-base tracking-[0.4em] text-slate-900 placeholder:tracking-[0.2em] placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="pin-new"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              New 4-Digit PIN
            </label>
            <input
              id="pin-new"
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={4}
              autoComplete="off"
              value={newPin}
              onChange={(e) => {
                setNewPin(onlyFourDigits(e.target.value));
                setError(null);
              }}
              placeholder="••••"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 font-mono text-base tracking-[0.4em] text-slate-900 placeholder:tracking-[0.2em] placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="pin-confirm"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Confirm New 4-Digit PIN
            </label>
            <input
              id="pin-confirm"
              type={showPins ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={4}
              autoComplete="off"
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(onlyFourDigits(e.target.value));
                setError(null);
              }}
              placeholder="••••"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 font-mono text-base tracking-[0.4em] text-slate-900 placeholder:tracking-[0.2em] placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setShowPins((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              {showPins ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              {showPins ? 'Hide PIN digits' : 'Show PIN digits'}
            </button>
            <p className="text-xs text-slate-500">
              Avoid repeated digits (e.g., 1111)
            </p>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Update ATM PIN
          </button>
        </form>
      </div>
    </div>
  );
}
