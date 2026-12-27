import { useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Account, DashboardTab } from '../types/atm';
import {
  formatCardNumber,
  formatCurrency,
  formatDateOnly,
  maskCardNumber,
} from '../utils/atmEngine';
import DebitCardVisual from './DebitCardVisual';

interface AccountDetailsTabProps {
  account: Account;
  onNavigate: (tab: DashboardTab) => void;
}

export default function AccountDetailsTab({
  account,
  onNavigate,
}: AccountDetailsTabProps) {
  const [showCardNumber, setShowCardNumber] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked silently
    }
  };

  return (
    <div className="space-y-6 animate-atm-in">
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="flex items-center gap-3">
            <UserRound className="h-6 w-6 text-blue-700 shrink-0" />
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Account Details
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {account.accountType} Account · Opened{' '}
                {formatDateOnly(account.createdAt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('pin')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Change ATM PIN
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Details Grid */}
          <dl className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Full Name</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {account.holderName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Account Number</dt>
              <dd className="mt-1 flex items-center gap-2 font-mono font-semibold text-slate-900 tabular-nums">
                {account.accountNumber}
                <button
                  type="button"
                  onClick={() => handleCopy('acc', account.accountNumber)}
                  aria-label="Copy account number"
                  className="text-slate-400 hover:text-blue-700"
                >
                  {copiedId === 'acc' ? (
                    <Check className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Mobile Number</dt>
              <dd className="mt-1 font-mono text-slate-900 tabular-nums">
                {account.mobile}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email Address</dt>
              <dd className="mt-1 text-slate-900 break-all">{account.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Date of Birth</dt>
              <dd className="mt-1 text-slate-900 tabular-nums">
                {formatDateOnly(account.dateOfBirth)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Available Balance</dt>
              <dd className="mt-1 font-mono font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(account.balance)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Residential Address</dt>
              <dd className="mt-1 text-slate-900 leading-relaxed">
                {account.address}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Home Branch</dt>
              <dd className="mt-1 text-slate-900">{account.branch}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">IFSC Code</dt>
              <dd className="mt-1 font-mono text-slate-900">{account.ifsc}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Daily Withdrawal Limit</dt>
              <dd className="mt-1 font-mono text-slate-900 tabular-nums">
                {formatCurrency(account.dailyLimit)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Linked Debit Card</dt>
              <dd className="mt-1 flex items-center gap-2 font-mono text-slate-900 tabular-nums">
                <span>
                  {showCardNumber
                    ? formatCardNumber(account.cardNumber)
                    : maskCardNumber(account.cardNumber)}
                </span>
                <button
                  type="button"
                  onClick={() => setShowCardNumber((v) => !v)}
                  aria-label={showCardNumber ? 'Mask card number' : 'Reveal card number'}
                  className="text-slate-400 hover:text-slate-900"
                >
                  {showCardNumber ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </dd>
            </div>
          </dl>

          {/* Card & Security Column */}
          <div className="xl:col-span-5 space-y-5">
            <div className="flex justify-center xl:justify-end">
              <DebitCardVisual
                cardNumber={account.cardNumber}
                holderName={account.holderName}
                expiry={account.expiry}
                accountType={account.accountType}
                revealFull={showCardNumber}
              />
            </div>
            <div className="border-t border-slate-200 pt-4 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <p>
                ATM PIN is never displayed in account details. In the companion
                Spring Boot + MySQL backend, PINs are stored as BCrypt hashes
                inside the <span className="font-mono text-slate-800">pin_hash</span>{' '}
                column.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
