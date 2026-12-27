import React, { useState } from 'react';
import { AlertCircle, ArrowUpRight } from 'lucide-react';
import { Account } from '../types/atm';
import { calculateNoteBreakdown, formatCurrency } from '../utils/atmEngine';

interface WithdrawTabProps {
  account: Account;
  withdrawnToday: number;
  onWithdraw: (amount: number, note: string) => { ok: boolean; error?: string };
}

const FAST_CASH = [500, 1000, 2000, 3000, 5000, 10000];

export default function WithdrawTab({
  account,
  withdrawnToday,
  onWithdraw,
}: WithdrawTabProps) {
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const remainingDaily = Math.max(0, account.dailyLimit - withdrawnToday);
  const parsedAmount = Number(amountInput);
  const isValidMultiple =
    Number.isInteger(parsedAmount) && parsedAmount > 0 && parsedAmount % 100 === 0;
  const notePreview = isValidMultiple ? calculateNoteBreakdown(parsedAmount) : [];
  const exceedsBalance = parsedAmount > account.balance;
  const exceedsDaily = parsedAmount > remainingDaily;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onWithdraw(Number(amountInput), note);
    if (!res.ok) {
      setError(res.error ?? 'Withdrawal failed.');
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
            <h2 className="text-xl font-semibold text-slate-900">
              Cash Withdrawal
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Dispenses simulated currency notes in multiples of ₹100.
            </p>
          </div>
          <ArrowUpRight className="h-6 w-6 text-slate-700 shrink-0" />
        </div>

        {/* Account Limits Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-slate-100 pb-5 mb-6 text-sm">
          <div>
            <p className="text-xs text-slate-500">Available Balance</p>
            <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
              {formatCurrency(account.balance)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Remaining Daily Limit</p>
            <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-0.5">
              {formatCurrency(remainingDaily)}
            </p>
          </div>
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
            <p className="text-xs font-medium text-slate-600 mb-2">Fast Cash</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {FAST_CASH.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(amt));
                    setError(null);
                  }}
                  className={`rounded-lg border px-2 py-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                    Number(amountInput) === amt
                      ? 'border-slate-900 bg-slate-900 text-white'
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
              htmlFor="withdraw-amount"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Withdrawal Amount (Multiples of ₹100)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-base text-slate-500">
                ₹
              </span>
              <input
                id="withdraw-amount"
                type="number"
                min="100"
                step="100"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setError(null);
                }}
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-4 py-3 font-mono text-lg font-medium text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>
            {parsedAmount > 0 && !isValidMultiple && (
              <p className="mt-1.5 text-xs text-red-700">
                Amount must be a whole multiple of ₹100.
              </p>
            )}
            {exceedsBalance && (
              <p className="mt-1.5 text-xs text-red-700">
                Entered amount exceeds your available balance.
              </p>
            )}
            {!exceedsBalance && exceedsDaily && (
              <p className="mt-1.5 text-xs text-red-700">
                Entered amount exceeds your remaining daily withdrawal limit.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="withdraw-note"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Remark (Optional)
            </label>
            <input
              id="withdraw-note"
              type="text"
              maxLength={60}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Hostel rent / personal expense"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          {notePreview.length > 0 && !exceedsBalance && !exceedsDaily && (
            <div className="border-t border-slate-200 pt-5">
              <p className="text-xs font-medium text-slate-600 mb-2.5">
                Estimated Cash Dispenser Notes
              </p>
              <div className="grid grid-cols-3 gap-2">
                {notePreview.map((item) => (
                  <div
                    key={item.denomination}
                    className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-center"
                  >
                    <p className="font-mono text-xs text-slate-500">
                      ₹{item.denomination} note
                    </p>
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
                      × {item.count}
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-600">
                Balance after withdrawal:{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(account.balance - parsedAmount)}
                </span>
              </p>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Withdraw Cash
          </button>
        </form>
      </div>
    </div>
  );
}
