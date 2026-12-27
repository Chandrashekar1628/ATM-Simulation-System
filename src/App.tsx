import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  FileText,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  UserRound,
  X,
} from 'lucide-react';
import AccountDetailsTab from './components/AccountDetailsTab';
import DepositTab from './components/DepositTab';
import HistoryTab from './components/HistoryTab';
import JavaSourceKit from './components/JavaSourceKit';
import LoginView from './components/LoginView';
import OverviewTab from './components/OverviewTab';
import PinTab from './components/PinTab';
import ReceiptModal from './components/ReceiptModal';
import RegisterView from './components/RegisterView';
import TransferTab from './components/TransferTab';
import WithdrawTab from './components/WithdrawTab';
import {
  AppSection,
  BankState,
  DashboardTab,
  ReceiptData,
  RegistrationInput,
  Transaction,
} from './types/atm';
import {
  authenticateUser,
  calculateNoteBreakdown,
  getTodayWithdrawnAmount,
  loadBankState,
  logoutUser,
  maskCardNumber,
  performChangePin,
  performDeposit,
  performTransfer,
  performWithdrawal,
  registerNewAccount,
  resetBankState,
} from './utils/atmEngine';

const NAV_ITEMS: { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'deposit', label: 'Deposit', icon: ArrowDownLeft },
  { id: 'withdraw', label: 'Withdraw', icon: ArrowUpRight },
  { id: 'transfer', label: 'Transfer', icon: ArrowLeftRight },
  { id: 'history', label: 'Mini Statement', icon: FileText },
  { id: 'details', label: 'Account Details', icon: UserRound },
  { id: 'pin', label: 'Change PIN', icon: KeyRound },
];

export default function App() {
  const [bankState, setBankState] = useState<BankState>(() => loadBankState());
  const [section, setSection] = useState<AppSection>('atm');
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [showRegister, setShowRegister] = useState(false);
  const [prefillAccountNumber, setPrefillAccountNumber] = useState<string | undefined>(
    undefined
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const activeAccount = useMemo(
    () =>
      bankState.sessionAccountNumber
        ? bankState.accounts.find(
            (a) => a.accountNumber === bankState.sessionAccountNumber
          ) ?? null
        : null,
    [bankState]
  );

  const accountTransactions = useMemo(() => {
    if (!activeAccount) return [];
    return bankState.transactions.filter(
      (tx) => tx.accountNumber === activeAccount.accountNumber
    );
  }, [bankState.transactions, activeAccount]);

  const withdrawnToday = useMemo(() => {
    if (!activeAccount) return 0;
    return getTodayWithdrawnAmount(bankState, activeAccount.accountNumber);
  }, [bankState, activeAccount]);

  const showToast = (msg: string) => setToast(msg);

  const handleLogin = (identifier: string, pin: string) => {
    const res = authenticateUser(bankState, identifier, pin);
    setBankState(res.state);
    if (res.ok) {
      setActiveTab('overview');
      setShowRegister(false);
      setPrefillAccountNumber(undefined);
      setSection('atm');
      showToast('Signed in successfully.');
    }
    return { ok: res.ok, error: res.error };
  };

  const handleRegister = (input: RegistrationInput) => {
    const res = registerNewAccount(bankState, input);
    if (res.ok) {
      setBankState(res.state);
      showToast('New account created successfully.');
    }
    return { ok: res.ok, error: res.error, account: res.account };
  };

  const handleLogout = () => {
    const next = logoutUser(bankState);
    setBankState(next);
    setActiveTab('overview');
    setShowRegister(false);
    setMobileMenuOpen(false);
    setReceipt(null);
    showToast('Session ended securely.');
  };

  const handleResetDemo = () => {
    const fresh = resetBankState();
    setBankState(fresh);
    setReceipt(null);
    showToast('Demo accounts restored to initial balances.');
  };

  const handleDeposit = (amount: number, note: string) => {
    if (!activeAccount) return { ok: false, error: 'Session expired.' };
    const res = performDeposit(bankState, activeAccount.accountNumber, amount, note);
    if (res.ok) {
      setBankState(res.state);
      if (res.receipt) setReceipt(res.receipt);
      showToast('Cash deposit completed.');
    }
    return { ok: res.ok, error: res.error };
  };

  const handleWithdraw = (amount: number, note: string) => {
    if (!activeAccount) return { ok: false, error: 'Session expired.' };
    const res = performWithdrawal(
      bankState,
      activeAccount.accountNumber,
      amount,
      note
    );
    if (res.ok) {
      setBankState(res.state);
      if (res.receipt) setReceipt(res.receipt);
      showToast('Cash withdrawal completed.');
    }
    return { ok: res.ok, error: res.error };
  };

  const handleTransfer = (
    recipientAccountNumber: string,
    amount: number,
    note: string
  ) => {
    if (!activeAccount) return { ok: false, error: 'Session expired.' };
    const res = performTransfer(
      bankState,
      activeAccount.accountNumber,
      recipientAccountNumber,
      amount,
      note
    );
    if (res.ok) {
      setBankState(res.state);
      if (res.receipt) setReceipt(res.receipt);
      showToast('Money transfer completed.');
    }
    return { ok: res.ok, error: res.error };
  };

  const handleChangePin = (
    currentPin: string,
    newPin: string,
    confirmPin: string
  ) => {
    if (!activeAccount) return { ok: false, error: 'Session expired.' };
    const res = performChangePin(
      bankState,
      activeAccount.accountNumber,
      currentPin,
      newPin,
      confirmPin
    );
    if (res.ok) {
      setBankState(res.state);
      showToast('ATM PIN updated successfully.');
    }
    return { ok: res.ok, error: res.error };
  };

  const handleViewReceipt = (tx: Transaction) => {
    if (!activeAccount) return;
    setReceipt({
      transaction: tx,
      holderName: activeAccount.holderName,
      maskedCard: maskCardNumber(activeAccount.cardNumber),
      branch: activeAccount.branch,
      noteBreakdown:
        tx.type === 'WITHDRAWAL' ? calculateNoteBreakdown(tx.amount) : undefined,
    });
  };

  const selectDashboardTab = (tab: DashboardTab) => {
    setSection('atm');
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9] text-slate-900">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setSection('atm')}
            className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 rounded"
          >
            <Landmark className="h-5 w-5 text-blue-700 shrink-0" aria-hidden="true" />
            Horizon Bank
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => setSection('atm')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                section === 'atm'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-700'
                  : ''
              }`}
            >
              ATM Terminal
            </button>
            <button
              type="button"
              onClick={() => setSection('java-kit')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                section === 'java-kit'
                  ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-700'
                  : ''
              }`}
            >
              Java &amp; MySQL Source
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {activeAccount ? (
              <>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label="Toggle navigation menu"
                  className="md:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
                >
                  {mobileMenuOpen ? (
                    <X className="h-5 w-5" />
                  ) : (
                    <Menu className="h-5 w-5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setSection(section === 'atm' ? 'java-kit' : 'atm')
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {section === 'atm' ? (
                  <>
                    <Code2 className="h-3.5 w-3.5" />
                    Java Source Kit
                  </>
                ) : (
                  'Back to ATM'
                )}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Drawer for logged-in users */}
        {activeAccount && mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = section === 'atm' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectDashboardTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setSection('java-kit');
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                section === 'java-kit'
                  ? 'bg-blue-50 text-blue-800'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Code2 className="h-4 w-4 shrink-0" />
              Java &amp; MySQL Source
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {section === 'java-kit' ? (
          <JavaSourceKit />
        ) : !activeAccount ? (
          showRegister ? (
            <RegisterView
              existingAccounts={bankState.accounts}
              onRegister={handleRegister}
              onBackToLogin={(createdAccNo) => {
                setShowRegister(false);
                if (createdAccNo) {
                  setPrefillAccountNumber(createdAccNo);
                }
              }}
            />
          ) : (
            <LoginView
              accounts={bankState.accounts}
              initialIdentifier={prefillAccountNumber}
              onLogin={handleLogin}
              onResetDemo={handleResetDemo}
              onOpenJavaKit={() => setSection('java-kit')}
              onOpenRegister={() => setShowRegister(true)}
            />
          )
        ) : (
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              {/* Desktop Sidebar */}
              <aside className="no-print hidden md:block w-60 shrink-0 rounded-2xl border border-slate-200 bg-white p-3">
                <div className="px-3 pt-2 pb-4 border-b border-slate-100 mb-2">
                  <p className="text-xs text-slate-500">Signed in as</p>
                  <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                    {activeAccount.holderName}
                  </p>
                  <p className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                    {activeAccount.accountNumber}
                  </p>
                </div>
                <nav aria-label="ATM actions" className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectDashboardTab(item.id)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </button>
                    );
                  })}
                </nav>
              </aside>

              {/* Workspace Viewport */}
              <div className="flex-1 min-w-0 w-full">
                {activeTab === 'overview' && (
                  <OverviewTab
                    account={activeAccount}
                    transactions={accountTransactions}
                    withdrawnToday={withdrawnToday}
                    onNavigate={selectDashboardTab}
                    onViewReceipt={handleViewReceipt}
                  />
                )}
                {activeTab === 'deposit' && (
                  <DepositTab
                    account={activeAccount}
                    onDeposit={handleDeposit}
                  />
                )}
                {activeTab === 'withdraw' && (
                  <WithdrawTab
                    account={activeAccount}
                    withdrawnToday={withdrawnToday}
                    onWithdraw={handleWithdraw}
                  />
                )}
                {activeTab === 'transfer' && (
                  <TransferTab
                    account={activeAccount}
                    allAccounts={bankState.accounts}
                    onTransfer={handleTransfer}
                  />
                )}
                {activeTab === 'history' && (
                  <HistoryTab
                    account={activeAccount}
                    transactions={accountTransactions}
                    onViewReceipt={handleViewReceipt}
                  />
                )}
                {activeTab === 'details' && (
                  <AccountDetailsTab
                    account={activeAccount}
                    onNavigate={selectDashboardTab}
                  />
                )}
                {activeTab === 'pin' && (
                  <PinTab
                    account={activeAccount}
                    onChangePin={handleChangePin}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-slate-200 bg-white mt-auto">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Horizon Bank ATM Simulation · College Mini-Project Demonstration
          </span>
          <span>Simulated accounts and balances only · No real banking services</span>
        </div>
      </footer>

      {/* Receipt Modal */}
      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />

      {/* Subtle Toast Banner */}
      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg animate-atm-in"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
