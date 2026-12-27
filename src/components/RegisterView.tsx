import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react';
import { Account, RegistrationInput } from '../types/atm';
import {
  formatCardNumber,
  formatCurrency,
  generateUniqueAccountNumber,
} from '../utils/atmEngine';
import DebitCardVisual from './DebitCardVisual';

interface RegisterViewProps {
  existingAccounts: Account[];
  onRegister: (
    input: RegistrationInput
  ) => { ok: boolean; error?: string; account?: Account };
  onBackToLogin: (prefillAccountNumber?: string) => void;
}

export default function RegisterView({
  existingAccounts,
  onRegister,
  onBackToLogin,
}: RegisterViewProps) {
  const [fullName, setFullName] = useState('');
  const [accountNumber, setAccountNumber] = useState(() =>
    generateUniqueAccountNumber(existingAccounts)
  );
  const [accountType, setAccountType] = useState<'Savings' | 'Current' | 'Student'>(
    'Savings'
  );
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [initialDeposit, setInitialDeposit] = useState('1000');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPins, setShowPins] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdAccount, setCreatedAccount] = useState<Account | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleRegenerate = () => {
    setAccountNumber(generateUniqueAccountNumber(existingAccounts));
    setError(null);
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(id);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard blocked silently
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onRegister({
      fullName,
      accountNumber,
      accountType,
      mobile,
      email,
      address,
      dateOfBirth,
      initialDeposit: Number(initialDeposit),
      pin,
      confirmPin,
    });
    if (!res.ok || !res.account) {
      setError(res.error ?? 'Could not complete registration.');
      return;
    }
    setError(null);
    setCreatedAccount(res.account);
  };

  const onlyDigits = (value: string, max: number) =>
    value.replace(/\D/g, '').slice(0, max);

  if (createdAccount) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10 animate-atm-in">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-6">
          <div className="flex items-start gap-3 border-b border-slate-200 pb-6">
            <CheckCircle2 className="h-7 w-7 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-2xl font-semibold text-slate-900">
                Account Created Successfully
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Welcome to Horizon Bank, {createdAccount.holderName}. Your new
                simulated account is active and ready for ATM sign-in.
              </p>
            </div>
          </div>

          <div className="flex justify-center py-2">
            <DebitCardVisual
              cardNumber={createdAccount.cardNumber}
              holderName={createdAccount.holderName}
              expiry={createdAccount.expiry}
              accountType={createdAccount.accountType}
              revealFull={true}
            />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-b border-slate-200 py-5 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Generated Account Number</dt>
              <dd className="mt-1 flex items-center gap-2 font-mono font-semibold text-slate-900 tabular-nums">
                {createdAccount.accountNumber}
                <button
                  type="button"
                  onClick={() => handleCopy('acc', createdAccount.accountNumber)}
                  aria-label="Copy account number"
                  className="text-slate-400 hover:text-blue-700"
                >
                  {copiedField === 'acc' ? (
                    <Check className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Debit Card Number</dt>
              <dd className="mt-1 flex items-center gap-2 font-mono font-semibold text-slate-900 tabular-nums">
                {formatCardNumber(createdAccount.cardNumber)}
                <button
                  type="button"
                  onClick={() => handleCopy('card', createdAccount.cardNumber)}
                  aria-label="Copy card number"
                  className="text-slate-400 hover:text-blue-700"
                >
                  {copiedField === 'card' ? (
                    <Check className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Opening Balance</dt>
              <dd className="mt-1 font-mono font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(createdAccount.balance)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Account Type &amp; IFSC</dt>
              <dd className="mt-1 text-slate-900">
                {createdAccount.accountType} ·{' '}
                <span className="font-mono text-xs">{createdAccount.ifsc}</span>
              </dd>
            </div>
          </dl>

          <p className="text-xs text-slate-600">
            Please save your account number above. In the accompanying Java Spring
            Boot backend, your 4-digit ATM PIN is hashed with{' '}
            <span className="font-mono text-slate-800">BCryptPasswordEncoder</span>{' '}
            before saving to MySQL.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => onBackToLogin(createdAccount.accountNumber)}
              className="flex-1 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              Proceed to ATM Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 lg:py-10 animate-atm-in">
      <div className="mb-5">
        <button
          type="button"
          onClick={() => onBackToLogin()}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to ATM Login
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="border-b border-slate-200 pb-5 mb-6">
            <h1 className="text-2xl font-semibold text-slate-900">
              Create New Account
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Register a new simulated ATM account holder. All fields are validated
              before creating your account.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-700" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Auto-Generated Unique Account Number */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-600">
                  Auto-Generated Unique Account Number
                </p>
                <p className="font-mono text-xl font-semibold text-slate-900 tracking-wider tabular-nums mt-0.5">
                  {accountNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRegenerate}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Regenerate
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="reg-fullname"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. Sneha Nagaraju"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-mobile"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Mobile Number
                </label>
                <input
                  id="reg-mobile"
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => {
                    setMobile(onlyDigits(e.target.value, 10));
                    setError(null);
                  }}
                  placeholder="10-digit mobile (e.g. 9876543210)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  placeholder="name@example.com"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="reg-address"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Residential Address
                </label>
                <textarea
                  id="reg-address"
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setError(null);
                  }}
                  placeholder="House / Street, Area, City, PIN Code"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-dob"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Date of Birth
                </label>
                <input
                  id="reg-dob"
                  type="date"
                  required
                  value={dateOfBirth}
                  onChange={(e) => {
                    setDateOfBirth(e.target.value);
                    setError(null);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
                <p className="mt-1 text-xs text-slate-500">Must be 18 years or older</p>
              </div>

              <div>
                <label
                  htmlFor="reg-deposit"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Initial Deposit Amount (INR)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                    ₹
                  </span>
                  <input
                    id="reg-deposit"
                    type="number"
                    min="500"
                    max="500000"
                    step="any"
                    required
                    value={initialDeposit}
                    onChange={(e) => {
                      setInitialDeposit(e.target.value);
                      setError(null);
                    }}
                    placeholder="1000"
                    className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-4 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Minimum ₹500 · Maximum ₹5,00,000
                </p>
              </div>

              <div className="sm:col-span-2">
                <span className="block text-sm font-medium text-slate-800 mb-1.5">
                  Account Type
                </span>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100">
                  {(['Savings', 'Student', 'Current'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setAccountType(type)}
                      className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        accountType === type
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-pin"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Create 4-Digit ATM PIN
                </label>
                <input
                  id="reg-pin"
                  type={showPins ? 'text' : 'password'}
                  inputMode="numeric"
                  required
                  maxLength={4}
                  autoComplete="new-password"
                  value={pin}
                  onChange={(e) => {
                    setPin(onlyDigits(e.target.value, 4));
                    setError(null);
                  }}
                  placeholder="••••"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-mono text-base tracking-[0.4em] text-slate-900 placeholder:tracking-[0.2em] placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-confirm-pin"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Confirm ATM PIN
                </label>
                <input
                  id="reg-confirm-pin"
                  type={showPins ? 'text' : 'password'}
                  inputMode="numeric"
                  required
                  maxLength={4}
                  autoComplete="new-password"
                  value={confirmPin}
                  onChange={(e) => {
                    setConfirmPin(onlyDigits(e.target.value, 4));
                    setError(null);
                  }}
                  placeholder="••••"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-mono text-base tracking-[0.4em] text-slate-900 placeholder:tracking-[0.2em] placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
              </div>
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
              <span className="text-xs text-slate-500">
                PIN hashed with BCrypt in Spring Boot
              </span>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Create Account
            </button>
          </form>
        </div>

        {/* Side Preview Column */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <p className="text-sm font-semibold text-slate-900">
              Live Card Preview
            </p>
            <div className="flex justify-center">
              <DebitCardVisual
                cardNumber="4532000000000000"
                holderName={fullName || 'New Account Holder'}
                accountType={accountType}
                expiry="12/31"
                revealFull={false}
              />
            </div>
            <dl className="border-t border-slate-100 pt-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Account Number</dt>
                <dd className="font-mono font-medium text-slate-900 tabular-nums">
                  {accountNumber}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Opening Balance</dt>
                <dd className="font-mono font-medium text-emerald-700 tabular-nums">
                  {Number(initialDeposit) > 0
                    ? formatCurrency(Number(initialDeposit))
                    : '₹0.00'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Daily Limit</dt>
                <dd className="font-mono text-slate-900 tabular-nums">
                  {formatCurrency(
                    accountType === 'Current'
                      ? 100000
                      : accountType === 'Student'
                        ? 25000
                        : 50000
                  )}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2 text-xs text-slate-600 leading-relaxed">
            <p className="text-sm font-semibold text-slate-900">
              Validation Checklist
            </p>
            <p>Account number is auto-generated and guaranteed unique.</p>
            <p>Mobile number (10 digits) and email must be valid and unique.</p>
            <p>Applicant must be 18+ years old with at least ₹500 opening deposit.</p>
            <p>4-digit PIN cannot repeat the same digit (e.g. 1111) and must match.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
