import { useMemo, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import { Account, Transaction } from '../types/atm';
import {
  exportTransactionsCsv,
  formatCurrency,
  formatTimestamp,
} from '../utils/atmEngine';

interface HistoryTabProps {
  account: Account;
  transactions: Transaction[];
  onViewReceipt: (tx: Transaction) => void;
}

type FilterType = 'ALL' | 'DEPOSIT' | 'WITHDRAWAL' | 'TRANSFER';

const TX_LABELS: Record<Transaction['type'], string> = {
  DEPOSIT: 'Cash Deposit',
  WITHDRAWAL: 'Cash Withdrawal',
  TRANSFER_OUT: 'Transfer Sent',
  TRANSFER_IN: 'Transfer Received',
};

export default function HistoryTab({
  account,
  transactions,
  onViewReceipt,
}: HistoryTabProps) {
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter === 'DEPOSIT' && tx.type !== 'DEPOSIT') return false;
      if (filter === 'WITHDRAWAL' && tx.type !== 'WITHDRAWAL') return false;
      if (
        filter === 'TRANSFER' &&
        tx.type !== 'TRANSFER_OUT' &&
        tx.type !== 'TRANSFER_IN'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tx.referenceId.toLowerCase().includes(q) ||
        tx.description.toLowerCase().includes(q) ||
        (tx.counterpartyName?.toLowerCase().includes(q) ?? false) ||
        (tx.counterpartyAccount?.includes(q) ?? false)
      );
    });
  }, [transactions, filter, query]);

  const filterButtons: { id: FilterType; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'DEPOSIT', label: 'Deposits' },
    { id: 'WITHDRAWAL', label: 'Withdrawals' },
    { id: 'TRANSFER', label: 'Transfers' },
  ];

  return (
    <div className="space-y-6 animate-atm-in">
      <div className="print-surface rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {/* Header & Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Transaction History &amp; Mini Statement
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Account {account.accountNumber} · {account.holderName} ·{' '}
              {filtered.length} record{filtered.length === 1 ? '' : 's'} shown
            </p>
          </div>
          <div className="no-print flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportTransactionsCsv(filtered, account.accountNumber)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Statement
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="no-print flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/50 px-6 py-3.5">
          <div
            role="tablist"
            aria-label="Filter transactions"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 self-start"
          >
            {filterButtons.map((btn) => (
              <button
                key={btn.id}
                type="button"
                role="tab"
                aria-selected={filter === btn.id}
                onClick={() => setFilter(btn.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === btn.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference, remark, or name"
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>
        </div>

        {/* Ledger Table */}
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-800">
              No matching transactions found
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing your search or switching the transaction filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 pl-6 pr-3 font-medium">Reference ID</th>
                  <th className="py-3 px-3 font-medium">Date &amp; Time</th>
                  <th className="py-3 px-3 font-medium">Type &amp; Remarks</th>
                  <th className="py-3 px-3 font-medium text-right">Amount</th>
                  <th className="py-3 px-3 font-medium text-right">Balance After</th>
                  <th className="no-print py-3 pl-3 pr-6 font-medium text-right">
                    Receipt
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => {
                  const isCredit =
                    tx.type === 'DEPOSIT' || tx.type === 'TRANSFER_IN';
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 pl-6 pr-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {tx.referenceId}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatTimestamp(tx.timestamp)}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium text-slate-900">
                          {TX_LABELS[tx.type]}
                        </p>
                        <p className="text-xs text-slate-500">
                          {tx.counterpartyName
                            ? `${tx.counterpartyName} (${tx.counterpartyAccount}) · ${tx.description}`
                            : tx.description}
                        </p>
                      </td>
                      <td
                        className={`py-3.5 px-3 font-mono font-semibold text-right tabular-nums whitespace-nowrap ${
                          isCredit ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-slate-900 text-right tabular-nums whitespace-nowrap">
                        {formatCurrency(tx.balanceAfter)}
                      </td>
                      <td className="no-print py-3.5 pl-3 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(tx)}
                          className="text-xs font-medium text-blue-700 hover:underline"
                        >
                          Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
