import { CheckCircle2, Printer, X } from 'lucide-react';
import { ReceiptData } from '../types/atm';
import { formatCurrency, formatTimestamp } from '../utils/atmEngine';

interface ReceiptModalProps {
  receipt: ReceiptData | null;
  onClose: () => void;
}

const TYPE_LABELS: Record<ReceiptData['transaction']['type'], string> = {
  DEPOSIT: 'Cash Deposit',
  WITHDRAWAL: 'Cash Withdrawal',
  TRANSFER_OUT: 'Transfer Sent',
  TRANSFER_IN: 'Transfer Received',
};

export default function ReceiptModal({ receipt, onClose }: ReceiptModalProps) {
  if (!receipt) return null;

  const { transaction, holderName, maskedCard, branch, noteBreakdown } = receipt;
  const isCredit =
    transaction.type === 'DEPOSIT' || transaction.type === 'TRANSFER_IN';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      <div className="print-surface w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-atm-in">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5 bg-slate-50">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-700 shrink-0" />
            <div>
              <h2 id="receipt-title" className="text-base font-semibold text-slate-900">
                Transaction Receipt
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Horizon Bank ATM · Simulated Demo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="no-print rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Receipt Body */}
        <div className="px-6 py-5 space-y-4">
          <div className="text-center border-b border-dashed border-slate-300 pb-4">
            <p className="text-xs text-slate-500">{TYPE_LABELS[transaction.type]}</p>
            <p
              className={`font-mono text-3xl font-semibold tabular-nums mt-1 ${
                isCredit ? 'text-emerald-700' : 'text-slate-900'
              }`}
            >
              {isCredit ? '+' : '-'}
              {formatCurrency(transaction.amount)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {formatTimestamp(transaction.timestamp)}
            </p>
          </div>

          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Reference ID</dt>
              <dd className="font-mono font-medium text-slate-900 tabular-nums">
                {transaction.referenceId}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Account Holder</dt>
              <dd className="font-medium text-slate-900 text-right">{holderName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Account Number</dt>
              <dd className="font-mono text-slate-900 tabular-nums">
                {transaction.accountNumber}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Card Number</dt>
              <dd className="font-mono text-slate-900 tabular-nums">{maskedCard}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Branch</dt>
              <dd className="text-slate-900 text-right">{branch}</dd>
            </div>
            {transaction.counterpartyName && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">
                  {transaction.type === 'TRANSFER_OUT' ? 'Recipient' : 'Sender'}
                </dt>
                <dd className="text-slate-900 text-right">
                  {transaction.counterpartyName} ({transaction.counterpartyAccount})
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Remarks</dt>
              <dd className="text-slate-900 text-right">{transaction.description}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-slate-200 pt-2.5">
              <dt className="font-medium text-slate-700">Available Balance</dt>
              <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatCurrency(transaction.balanceAfter)}
              </dd>
            </div>
          </dl>

          {noteBreakdown && noteBreakdown.length > 0 && (
            <div className="border-t border-dashed border-slate-300 pt-4">
              <p className="text-xs font-medium text-slate-600 mb-2">
                Simulated Cash Dispenser Breakdown
              </p>
              <div className="grid grid-cols-3 gap-2">
                {noteBreakdown.map((item) => (
                  <div
                    key={item.denomination}
                    className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-center"
                  >
                    <p className="font-mono text-xs text-slate-500">
                      ₹{item.denomination}
                    </p>
                    <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      × {item.count}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-center text-xs text-slate-500 pt-1">
            Simulated college mini-project receipt · No real funds were moved.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="no-print flex items-center gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Printer className="h-4 w-4" />
            Print Receipt
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
