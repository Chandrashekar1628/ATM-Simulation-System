import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  UserRound,
  Wallet,
} from 'lucide-react';
import { Account, DashboardTab, Transaction } from '../types/atm';
import {
  formatCurrency,
  formatTimestamp,
  maskCardNumber,
} from '../utils/atmEngine';
import DebitCardVisual from './DebitCardVisual';

interface OverviewTabProps {
  account: Account;
  transactions: Transaction[];
  withdrawnToday: number;
  onNavigate: (tab: DashboardTab) => void;
  onViewReceipt: (tx: Transaction) => void;
}

const TX_LABELS: Record<Transaction['type'], string> = {
  DEPOSIT: 'Cash Deposit',
  WITHDRAWAL: 'Cash Withdrawal',
  TRANSFER_OUT: 'Transfer Sent',
  TRANSFER_IN: 'Transfer Received',
};

export default function OverviewTab({
  account,
  transactions,
  withdrawnToday,
  onNavigate,
  onViewReceipt,
}: OverviewTabProps) {
  const [hideBalance, setHideBalance] = useState(false);
  const [copiedAcc, setCopiedAcc] = useState(false);

  const recent = transactions.slice(0, 5);
  const totalIn = transactions
    .filter((t) => t.type === 'DEPOSIT' || t.type === 'TRANSFER_IN')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalOut = transactions
    .filter((t) => t.type === 'WITHDRAWAL' || t.type === 'TRANSFER_OUT')
    .reduce((sum, t) => sum + t.amount, 0);
  const limitPct = Math.min(
    100,
    Math.round((withdrawnToday / account.dailyLimit) * 100)
  );
  const maxFlow = Math.max(totalIn, totalOut, 1);

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(account.accountNumber);
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 1800);
    } catch {
      // Clipboard blocked silently
    }
  };

  const quickActions: {
    tab: DashboardTab;
    label: string;
    detail: string;
    icon: typeof Wallet;
  }[] = [
    {
      tab: 'deposit',
      label: 'Cash Deposit',
      detail: 'Add simulated funds',
      icon: ArrowDownLeft,
    },
    {
      tab: 'withdraw',
      label: 'Cash Withdrawal',
      detail: '₹100, ₹200, ₹500 notes',
      icon: ArrowUpRight,
    },
    {
      tab: 'transfer',
      label: 'Money Transfer',
      detail: 'Send to demo account',
      icon: ArrowLeftRight,
    },
    {
      tab: 'history',
      label: 'Mini Statement',
      detail: 'Full history & CSV',
      icon: FileText,
    },
    {
      tab: 'details',
      label: 'Account Details',
      detail: 'Profile & card info',
      icon: UserRound,
    },
    {
      tab: 'pin',
      label: 'Change PIN',
      detail: 'Update 4-digit PIN',
      icon: KeyRound,
    },
  ];

  return (
    <div className="space-y-8 animate-atm-in">
      {/* Primary Balance + Card Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-slate-600">Available Balance</p>
                <div className="mt-1.5 flex items-center gap-3">
                  <p className="font-mono text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {hideBalance
                      ? '₹ ••,•••.••'
                      : formatCurrency(account.balance)}
                  </p>
                  <button
                    type="button"
                    onClick={() => setHideBalance((v) => !v)}
                    aria-label={hideBalance ? 'Show balance' : 'Hide balance'}
                    className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-blue-700"
                  >
                    {hideBalance ? (
                      <Eye className="h-5 w-5" />
                    ) : (
                      <EyeOff className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>
              <Wallet className="h-6 w-6 text-slate-400 shrink-0" aria-hidden="true" />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span>{account.accountType} Account</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleCopyAccount}
                className="inline-flex items-center gap-1 font-mono text-slate-800 hover:text-blue-700 tabular-nums transition-colors"
              >
                {account.accountNumber}
                {copiedAcc ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>
              <span aria-hidden="true">·</span>
              <span>{account.branch}</span>
            </div>
          </div>

          <div className="mt-8 border-t border-slate-100 pt-5 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">Daily ATM Withdrawal Limit Used</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {formatCurrency(withdrawnToday)} / {formatCurrency(account.dailyLimit)}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  limitPct >= 90 ? 'bg-red-600' : 'bg-blue-700'
                }`}
                style={{ width: `${limitPct}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('deposit')}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <ArrowDownLeft className="h-4 w-4" />
                Deposit Cash
              </button>
              <button
                type="button"
                onClick={() => onNavigate('withdraw')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <ArrowUpRight className="h-4 w-4" />
                Withdraw Cash
              </button>
              <button
                type="button"
                onClick={() => onNavigate('transfer')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <ArrowLeftRight className="h-4 w-4" />
                Transfer
              </button>
            </div>
          </div>
        </div>

        {/* Linked Card Visual & Cash Flow Summary */}
        <div className="xl:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-6">
          <div className="flex justify-center">
            <DebitCardVisual
              cardNumber={account.cardNumber}
              holderName={account.holderName}
              expiry={account.expiry}
              accountType={account.accountType}
              revealFull={false}
            />
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Linked Card: {maskCardNumber(account.cardNumber)}</span>
              <span className="font-mono">{account.ifsc}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div>
                <p className="text-xs text-slate-500">Total Credits</p>
                <p className="font-mono text-sm font-semibold text-emerald-700 tabular-nums mt-0.5">
                  +{formatCurrency(totalIn)}
                </p>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${Math.round((totalIn / maxFlow) * 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Debits</p>
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
                  -{formatCurrency(totalOut)}
                </p>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-700"
                    style={{ width: `${Math.round((totalOut / maxFlow) * 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <section>
        <h2 className="text-base font-semibold text-slate-900 mb-3">
          ATM Operations
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.tab}
                type="button"
                onClick={() => onNavigate(action.tab)}
                className="group rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-slate-300 hover:bg-slate-50 transition-all focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                <Icon
                  className="h-5 w-5 text-blue-700 mb-3 transition-transform group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold text-slate-900">
                  {action.label}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{action.detail}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mini Statement (Recent 5) */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Mini Statement
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Last 5 transactions on account {account.accountNumber}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-sm font-medium text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap shrink-0"
          >
            View All ({transactions.length})
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-slate-600">No transactions yet on this account.</p>
            <button
              type="button"
              onClick={() => onNavigate('deposit')}
              className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Make First Deposit
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 pl-6 pr-3 font-medium">Reference</th>
                  <th className="py-3 px-3 font-medium">Type &amp; Details</th>
                  <th className="py-3 px-3 font-medium">Date &amp; Time</th>
                  <th className="py-3 px-3 font-medium text-right">Amount</th>
                  <th className="py-3 pl-3 pr-6 font-medium text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((tx) => {
                  const isCredit =
                    tx.type === 'DEPOSIT' || tx.type === 'TRANSFER_IN';
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 pl-6 pr-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {tx.referenceId}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium text-slate-900">
                          {TX_LABELS[tx.type]}
                        </p>
                        <p className="text-xs text-slate-500">
                          {tx.counterpartyName
                            ? `${tx.counterpartyName} · ${tx.description}`
                            : tx.description}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatTimestamp(tx.timestamp)}
                      </td>
                      <td
                        className={`py-3.5 px-3 font-mono font-semibold text-right tabular-nums whitespace-nowrap ${
                          isCredit ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(tx)}
                          className="text-xs font-medium text-blue-700 hover:underline"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
