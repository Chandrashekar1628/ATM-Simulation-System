import React, { useState } from 'react';
import { AlertCircle, ArrowDownLeft } from 'lucide-react';
import { Account } from '../types/atm';
import { formatCurrency } from '../utils/atmEngine';

interface DepositTabProps {
  account: Account;
  onDeposit: (amount: number, note: string) => { ok: boolean; error?: string };
}

const PRESET_AMOUNTS = [500, 1000, 2000, 5000, 10000, 25000];

export default function DepositTab({ account, onDeposit }: DepositTabProps) {
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const parsedAmount = Number(amountInput);
  const isPreviewValid = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const projectedBalance = isPreviewValid
    ? account.balance + parsedAmount
    : account.balance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onDeposit(Number(amountInput), note);
    if (!res.ok) {
      setError(res.error ?? 'Deposit failed.');
      return;
    }
    setError(null);
    setAmountInput('');
    setNote('');
  };

  return (
    <div className="max-w-2xl animate-atm-in">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Cash Deposit</h2>
            <p className="text-sm text-slate-600 mt-1">
              Insert simulated cash into account{' '}
              <span className="font-mono text-slate-900 tabular-nums">
                {account.accountNumber}
              </span>
              . Minimum ₹100 · Maximum ₹1,00,000 per deposit.
            </p>
          </div>
          <ArrowDownLeft className="h-6 w-6 text-emerald-700 shrink-0" />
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

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">Quick Select</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {PRESET_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(amt));
                    setError(null);
                  }}
                  className={`rounded-lg border px-2 py-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                    Number(amountInput) === amt
                      ? 'border-blue-700 bg-blue-700 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  ₹{amt.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="deposit-amount"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Deposit Amount (INR)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-base text-slate-500">
                ₹
              </span>
              <input
                id="deposit-amount"
                type="number"
                min="100"
                max="100000"
                step="any"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setError(null);
                }}
                placeholder="0.00"
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-4 py-3 font-mono text-lg font-medium text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="deposit-note"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Remark (Optional)
            </label>
            <input
              id="deposit-note"
              type="text"
              maxLength={60}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Monthly savings deposit"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          {/* Before -> After Balance Preview */}
          <div className="border-t border-slate-200 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Current Balance</p>
              <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                {formatCurrency(account.balance)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Projected Balance After Deposit</p>
              <p className="font-mono font-semibold text-emerald-700 tabular-nums mt-0.5">
                {formatCurrency(projectedBalance)}
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Confirm Cash Deposit
          </button>
        </form>
      </div>
    </div>
  );
}
