import React, { useState } from 'react';
import { AlertCircle, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { Account } from '../types/atm';
import { formatCurrency, normalizeIdentifier } from '../utils/atmEngine';

interface TransferTabProps {
  account: Account;
  allAccounts: Account[];
  onTransfer: (
    recipientAccountNumber: string,
    amount: number,
    note: string
  ) => { ok: boolean; error?: string };
}

export default function TransferTab({
  account,
  allAccounts,
  onTransfer,
}: TransferTabProps) {
  const otherAccounts = allAccounts.filter(
    (a) => a.accountNumber !== account.accountNumber
  );

  const [recipientInput, setRecipientInput] = useState(
    otherAccounts[0]?.accountNumber ?? ''
  );
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  const normalizedRecipient = normalizeIdentifier(recipientInput);
  const matchedRecipient = allAccounts.find(
    (a) => a.accountNumber === normalizedRecipient
  );
  const isSelf = normalizedRecipient === account.accountNumber;
  const parsedAmount = Number(amountInput);
  const isPreviewValid = Number.isFinite(parsedAmount) && parsedAmount > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onTransfer(recipientInput, Number(amountInput), note);
    if (!res.ok) {
      setError(res.error ?? 'Transfer failed.');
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
              Money Transfer
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Transfer simulated funds instantaneously between demo bank accounts.
            </p>
          </div>
          <ArrowLeftRight className="h-6 w-6 text-blue-700 shrink-0" />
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
          {/* Quick Recipient Directory */}
          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">
              Select Demo Beneficiary
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {otherAccounts.map((acc) => (
                <button
                  key={acc.accountNumber}
                  type="button"
                  onClick={() => {
                    setRecipientInput(acc.accountNumber);
                    setError(null);
                  }}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    normalizedRecipient === acc.accountNumber
                      ? 'border-blue-700 bg-blue-50/70'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <p className="text-sm font-medium text-slate-900 truncate">
                    {acc.holderName}
                  </p>
                  <p className="font-mono text-xs text-slate-600 tabular-nums mt-0.5">
                    {acc.accountNumber}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="transfer-recipient"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Recipient Account Number
            </label>
            <input
              id="transfer-recipient"
              type="text"
              inputMode="numeric"
              value={recipientInput}
              onChange={(e) => {
                setRecipientInput(e.target.value);
                setError(null);
              }}
              placeholder="e.g. 1001002002"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
            {isSelf && (
              <p className="mt-1.5 text-xs text-red-700">
                Cannot transfer to your own active account.
              </p>
            )}
            {!isSelf && matchedRecipient && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified recipient: {matchedRecipient.holderName} ·{' '}
                {matchedRecipient.accountType} ({matchedRecipient.ifsc})
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="transfer-amount"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Transfer Amount (INR)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-base text-slate-500">
                ₹
              </span>
              <input
                id="transfer-amount"
                type="number"
                min="1"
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
            <p className="mt-1.5 text-xs text-slate-500">
              Available balance:{' '}
              <span className="font-mono text-slate-800 tabular-nums">
                {formatCurrency(account.balance)}
              </span>
            </p>
          </div>

          <div>
            <label
              htmlFor="transfer-note"
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Transfer Note (Optional)
            </label>
            <input
              id="transfer-note"
              type="text"
              maxLength={60}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Lab project expenses"
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          {isPreviewValid && !isSelf && matchedRecipient && (
            <div className="border-t border-slate-200 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Your Remaining Balance</p>
                <p
                  className={`font-mono font-semibold tabular-nums mt-0.5 ${
                    parsedAmount > account.balance
                      ? 'text-red-700'
                      : 'text-slate-900'
                  }`}
                >
                  {formatCurrency(account.balance - parsedAmount)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">
                  Recipient ({matchedRecipient.holderName})
                </p>
                <p className="font-mono font-semibold text-emerald-700 tabular-nums mt-0.5">
                  +{formatCurrency(parsedAmount)}
                </p>
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Send Money
          </button>
        </form>
      </div>
    </div>
  );
}
