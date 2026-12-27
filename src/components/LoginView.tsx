import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Delete,
  Eye,
  EyeOff,
  Keyboard,
  RotateCcw,
  UserPlus,
} from 'lucide-react';
import { Account } from '../types/atm';
import { formatCurrency, normalizeIdentifier } from '../utils/atmEngine';
import DebitCardVisual from './DebitCardVisual';

const LOGIN_BACKDROP = '/src/assets/images/atm_login_backdrop_1798349232243.jpg';

interface LoginViewProps {
  accounts: Account[];
  initialIdentifier?: string;
  onLogin: (identifier: string, pin: string) => { ok: boolean; error?: string };
  onResetDemo: () => void;
  onOpenJavaKit: () => void;
  onOpenRegister: () => void;
}

export default function LoginView({
  accounts,
  initialIdentifier,
  onLogin,
  onResetDemo,
  onOpenJavaKit,
  onOpenRegister,
}: LoginViewProps) {
  const [identifier, setIdentifier] = useState(initialIdentifier || '1001002001');
  useEffect(() => {
    if (initialIdentifier) {
      setIdentifier(initialIdentifier);
      setPin('');
      setError(null);
    }
  }, [initialIdentifier]);
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showKeypad, setShowKeypad] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const normalized = normalizeIdentifier(identifier);
  const matchedAccount = accounts.find(
    (a) => a.accountNumber === normalized || a.cardNumber === normalized
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onLogin(identifier, pin);
    if (!res.ok) {
      setError(res.error ?? 'Authentication failed.');
    } else {
      setError(null);
    }
  };

  const handleSelectDemo = (acc: Account) => {
    setIdentifier(acc.cardNumber);
    setPin(acc.pin);
    setError(null);
  };

  const handleKeypadDigit = (digit: string) => {
    setError(null);
    if (pin.length < 4) {
      setPin((prev) => prev + digit);
    }
  };

  const handleKeypadBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleReset = () => {
    onResetDemo();
    setError(null);
    setPin('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 lg:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm items-stretch">
        {/* Left Visual ATM Terminal Panel */}
        <div className="lg:col-span-6 relative bg-slate-900 text-white p-8 sm:p-10 flex flex-col justify-between min-h-[420px]">
          {!imgFailed && (
            <img
              src={LOGIN_BACKDROP}
              alt="Modern bank lobby interior"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/92 via-slate-900/72 to-slate-900/60"
          />

          <div className="relative space-y-3">
            <p className="text-xs font-medium text-slate-300">
              Java Mini-Project · Simulated Banking Terminal
            </p>
            <h1
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-white leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Horizon Bank ATM Simulation
            </h1>
            <p className="text-sm sm:text-base text-slate-200 max-w-md leading-relaxed">
              Sign in with a demo account or 16-digit card number and 4-digit PIN
              to check balances, deposit or withdraw cash, transfer funds, and
              review mini statements.
            </p>
          </div>

          <div className="relative my-8 flex justify-center lg:justify-start">
            <DebitCardVisual
              cardNumber={matchedAccount?.cardNumber ?? identifier}
              holderName={matchedAccount?.holderName ?? 'Enter Card or Account'}
              expiry={matchedAccount?.expiry ?? '08/29'}
              accountType={matchedAccount?.accountType ?? 'Debit'}
              revealFull={true}
            />
          </div>

          <div className="relative flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5 text-xs text-slate-300">
            <span>Simulated accounts only · No real money</span>
            <button
              type="button"
              onClick={onOpenJavaKit}
              className="inline-flex items-center gap-1.5 text-white font-medium hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              View Java &amp; MySQL Source
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Right Login Form Panel */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  Card &amp; PIN Sign In
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Enter your account number or ATM card number with your 4-digit PIN.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowKeypad((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <Keyboard className="h-3.5 w-3.5" />
                {showKeypad ? 'Hide Keypad' : 'Keypad'}
              </button>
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

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="atm-identifier"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  Account Number or ATM Card Number
                </label>
                <input
                  id="atm-identifier"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. 1001002001 or 4532891024814821"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
                {matchedAccount && (
                  <p className="mt-1.5 text-xs text-emerald-700">
                    Account recognized: {matchedAccount.holderName} ·{' '}
                    {matchedAccount.accountType}
                    {matchedAccount.isLocked ? ' · Locked' : ''}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="atm-pin"
                  className="block text-sm font-medium text-slate-800 mb-1.5"
                >
                  4-Digit ATM PIN
                </label>
                <div className="relative">
                  <input
                    id="atm-pin"
                    type={showPin ? 'text' : 'password'}
                    inputMode="numeric"
                    maxLength={4}
                    autoComplete="off"
                    value={pin}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setPin(val);
                      setError(null);
                    }}
                    placeholder="••••"
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 pr-11 font-mono text-base tracking-[0.4em] text-slate-900 placeholder:tracking-[0.2em] placeholder:text-slate-400 tabular-nums focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-700 rounded"
                  >
                    {showPin ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {showKeypad && (
                <div className="grid grid-cols-3 gap-2 pt-1 pb-2">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleKeypadDigit(digit)}
                      className="rounded-lg border border-slate-200 bg-slate-50 py-3 font-mono text-base font-semibold text-slate-900 hover:bg-slate-100 active:scale-[0.98] transition-all tabular-nums"
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPin('')}
                    className="rounded-lg border border-slate-200 bg-slate-50 py-3 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeypadDigit('0')}
                    className="rounded-lg border border-slate-200 bg-slate-50 py-3 font-mono text-base font-semibold text-slate-900 hover:bg-slate-100 active:scale-[0.98] transition-all tabular-nums"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleKeypadBackspace}
                    aria-label="Backspace"
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 py-3 text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    <Delete className="h-4 w-4" />
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                Sign In to ATM
              </button>

              <button
                type="button"
                onClick={onOpenRegister}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 active:scale-[0.99] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
              >
                <UserPlus className="h-4 w-4 text-blue-700" />
                Create New Account
              </button>
            </form>
          </div>

          {/* Demo Accounts Quick-Fill List */}
          <div className="mt-8 border-t border-slate-200 pt-6">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-xs font-semibold text-slate-700">
                Quick-Fill Demo Accounts (Click to Autofill)
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-700 rounded"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo Data
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-medium">Holder</th>
                    <th className="py-2 pr-3 font-medium">Account</th>
                    <th className="py-2 pr-3 font-medium">PIN</th>
                    <th className="py-2 font-medium text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {accounts.map((acc) => (
                    <tr
                      key={acc.accountNumber}
                      onClick={() => handleSelectDemo(acc)}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-2.5 pr-3 font-medium text-slate-900 whitespace-nowrap">
                        {acc.holderName}
                        {acc.isLocked && (
                          <span className="ml-1.5 text-red-700 font-normal">
                            (Locked)
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {acc.accountNumber}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-800 tabular-nums whitespace-nowrap">
                        {acc.pin}
                      </td>
                      <td className="py-2.5 font-mono text-slate-900 text-right tabular-nums whitespace-nowrap">
                        {formatCurrency(acc.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
