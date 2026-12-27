import { createInitialBankState } from '../data/seedAccounts';
import {
  Account,
  BankState,
  NoteBreakdown,
  ReceiptData,
  RegistrationInput,
  Transaction,
} from '../types/atm';

const STORAGE_KEY = 'horizon_atm_sim_state_v2';
const MAX_FAILED_ATTEMPTS = 3;
const MAX_DEPOSIT_PER_TX = 100000;
const MIN_TX_AMOUNT = 100;

export function loadBankState(): BankState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialBankState();
      saveBankState(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as BankState;
    if (!Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
      throw new Error('Invalid state');
    }
    return parsed;
  } catch {
    const initial = createInitialBankState();
    saveBankState(initial);
    return initial;
  }
}

export function saveBankState(state: BankState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetBankState(): BankState {
  const fresh = createInitialBankState();
  saveBankState(fresh);
  return fresh;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCardNumber(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function maskCardNumber(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `•••• •••• •••• ${digits.slice(-4)}`;
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function generateReferenceId(): string {
  const num = Math.floor(1000000 + Math.random() * 9000000);
  return `ATM${num}`;
}

function generateId(): string {
  return `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

export function normalizeIdentifier(input: string): string {
  return input.replace(/[\s-]/g, '').trim();
}

export function findAccountByIdentifier(
  state: BankState,
  identifier: string
): Account | undefined {
  const normalized = normalizeIdentifier(identifier);
  return state.accounts.find(
    (acc) => acc.accountNumber === normalized || acc.cardNumber === normalized
  );
}

export function getTodayWithdrawnAmount(
  state: BankState,
  accountNumber: string
): number {
  const todayStr = new Date().toDateString();
  return state.transactions
    .filter(
      (tx) =>
        tx.accountNumber === accountNumber &&
        tx.type === 'WITHDRAWAL' &&
        new Date(tx.timestamp).toDateString() === todayStr
    )
    .reduce((sum, tx) => sum + tx.amount, 0);
}

export function calculateNoteBreakdown(amount: number): NoteBreakdown[] {
  const denominations = [500, 200, 100];
  let remaining = Math.floor(amount);
  const breakdown: NoteBreakdown[] = [];

  for (const denom of denominations) {
    const count = Math.floor(remaining / denom);
    if (count > 0) {
      breakdown.push({ denomination: denom, count });
      remaining -= count * denom;
    }
  }
  return breakdown;
}

export interface ActionResult<T = BankState> {
  ok: boolean;
  error?: string;
  state: T;
  receipt?: ReceiptData;
}

export function authenticateUser(
  state: BankState,
  identifier: string,
  pin: string
): ActionResult {
  const normalizedId = normalizeIdentifier(identifier);
  const cleanPin = pin.trim();

  if (!normalizedId) {
    return { ok: false, error: 'Please enter your Account Number or 16-digit Card Number.', state };
  }
  if (!/^\d{4}$/.test(cleanPin)) {
    return { ok: false, error: 'PIN must be exactly 4 numeric digits.', state };
  }

  const account = findAccountByIdentifier(state, normalizedId);
  if (!account) {
    return {
      ok: false,
      error: 'No account found matching that card or account number.',
      state,
    };
  }

  if (account.isLocked) {
    return {
      ok: false,
      error: 'This demo card is locked after 3 incorrect PIN attempts. Reset Demo Data below to unlock.',
      state,
    };
  }

  if (account.pin !== cleanPin) {
    const attempts = account.failedAttempts + 1;
    const locked = attempts >= MAX_FAILED_ATTEMPTS;
    const nextState: BankState = {
      ...state,
      accounts: state.accounts.map((acc) =>
        acc.accountNumber === account.accountNumber
          ? { ...acc, failedAttempts: attempts, isLocked: locked }
          : acc
      ),
    };
    saveBankState(nextState);
    const remaining = MAX_FAILED_ATTEMPTS - attempts;
    return {
      ok: false,
      error: locked
        ? 'Incorrect PIN. Card has been temporarily locked after 3 failed attempts.'
        : `Incorrect PIN. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before card lock.`,
      state: nextState,
    };
  }

  const nextState: BankState = {
    ...state,
    sessionAccountNumber: account.accountNumber,
    accounts: state.accounts.map((acc) =>
      acc.accountNumber === account.accountNumber
        ? { ...acc, failedAttempts: 0 }
        : acc
    ),
  };
  saveBankState(nextState);
  return { ok: true, state: nextState };
}

export function logoutUser(state: BankState): BankState {
  const nextState: BankState = { ...state, sessionAccountNumber: null };
  saveBankState(nextState);
  return nextState;
}

export function performDeposit(
  state: BankState,
  accountNumber: string,
  amountRaw: number,
  note: string
): ActionResult {
  if (!Number.isFinite(amountRaw) || amountRaw <= 0) {
    return { ok: false, error: 'Please enter a valid positive deposit amount.', state };
  }
  const amount = Math.round(amountRaw * 100) / 100;
  if (amount < MIN_TX_AMOUNT) {
    return { ok: false, error: `Minimum deposit amount is ${formatCurrency(MIN_TX_AMOUNT)}.`, state };
  }
  if (amount > MAX_DEPOSIT_PER_TX) {
    return {
      ok: false,
      error: `Maximum cash deposit per transaction is ${formatCurrency(MAX_DEPOSIT_PER_TX)}.`,
      state,
    };
  }

  const account = state.accounts.find((a) => a.accountNumber === accountNumber);
  if (!account) {
    return { ok: false, error: 'Active account session not found.', state };
  }

  const newBalance = Math.round((account.balance + amount) * 100) / 100;
  const transaction: Transaction = {
    id: generateId(),
    referenceId: generateReferenceId(),
    accountNumber,
    type: 'DEPOSIT',
    amount,
    balanceAfter: newBalance,
    description: note.trim() || 'ATM cash deposit',
    timestamp: new Date().toISOString(),
  };

  const nextState: BankState = {
    ...state,
    accounts: state.accounts.map((a) =>
      a.accountNumber === accountNumber ? { ...a, balance: newBalance } : a
    ),
    transactions: [transaction, ...state.transactions],
  };
  saveBankState(nextState);

  return {
    ok: true,
    state: nextState,
    receipt: {
      transaction,
      holderName: account.holderName,
      maskedCard: maskCardNumber(account.cardNumber),
      branch: account.branch,
    },
  };
}

export function performWithdrawal(
  state: BankState,
  accountNumber: string,
  amountRaw: number,
  note: string
): ActionResult {
  if (!Number.isFinite(amountRaw) || amountRaw <= 0) {
    return { ok: false, error: 'Please enter a valid withdrawal amount.', state };
  }
  if (!Number.isInteger(amountRaw) || amountRaw % 100 !== 0) {
    return {
      ok: false,
      error: 'ATM dispenses notes in multiples of ₹100 only (₹100, ₹200, ₹500).',
      state,
    };
  }

  const account = state.accounts.find((a) => a.accountNumber === accountNumber);
  if (!account) {
    return { ok: false, error: 'Active account session not found.', state };
  }

  if (amountRaw > account.balance) {
    return {
      ok: false,
      error: `Insufficient balance. Your available balance is ${formatCurrency(account.balance)}.`,
      state,
    };
  }

  const withdrawnToday = getTodayWithdrawnAmount(state, accountNumber);
  if (withdrawnToday + amountRaw > account.dailyLimit) {
    const remainingLimit = Math.max(0, account.dailyLimit - withdrawnToday);
    return {
      ok: false,
      error: `Daily withdrawal limit exceeded. Remaining limit today: ${formatCurrency(remainingLimit)}.`,
      state,
    };
  }

  const newBalance = Math.round((account.balance - amountRaw) * 100) / 100;
  const transaction: Transaction = {
    id: generateId(),
    referenceId: generateReferenceId(),
    accountNumber,
    type: 'WITHDRAWAL',
    amount: amountRaw,
    balanceAfter: newBalance,
    description: note.trim() || 'ATM cash withdrawal',
    timestamp: new Date().toISOString(),
  };

  const nextState: BankState = {
    ...state,
    accounts: state.accounts.map((a) =>
      a.accountNumber === accountNumber ? { ...a, balance: newBalance } : a
    ),
    transactions: [transaction, ...state.transactions],
  };
  saveBankState(nextState);

  return {
    ok: true,
    state: nextState,
    receipt: {
      transaction,
      holderName: account.holderName,
      maskedCard: maskCardNumber(account.cardNumber),
      branch: account.branch,
      noteBreakdown: calculateNoteBreakdown(amountRaw),
    },
  };
}

export function performTransfer(
  state: BankState,
  senderAccountNumber: string,
  recipientAccountNumber: string,
  amountRaw: number,
  note: string
): ActionResult {
  const cleanRecipient = normalizeIdentifier(recipientAccountNumber);
  if (!cleanRecipient) {
    return { ok: false, error: 'Please select or enter a recipient account number.', state };
  }
  if (cleanRecipient === senderAccountNumber) {
    return { ok: false, error: 'You cannot transfer funds to your own active account.', state };
  }
  if (!Number.isFinite(amountRaw) || amountRaw <= 0) {
    return { ok: false, error: 'Please enter a valid positive transfer amount.', state };
  }
  const amount = Math.round(amountRaw * 100) / 100;
  if (amount < 1) {
    return { ok: false, error: 'Minimum transfer amount is ₹1.00.', state };
  }

  const sender = state.accounts.find((a) => a.accountNumber === senderAccountNumber);
  const recipient = state.accounts.find((a) => a.accountNumber === cleanRecipient);

  if (!sender) {
    return { ok: false, error: 'Active sender account not found.', state };
  }
  if (!recipient) {
    return {
      ok: false,
      error: `Recipient account "${cleanRecipient}" was not found in the demo bank database.`,
      state,
    };
  }
  if (amount > sender.balance) {
    return {
      ok: false,
      error: `Insufficient funds. Available balance is ${formatCurrency(sender.balance)}.`,
      state,
    };
  }

  const senderNewBalance = Math.round((sender.balance - amount) * 100) / 100;
  const recipientNewBalance = Math.round((recipient.balance + amount) * 100) / 100;
  const ref = generateReferenceId();
  const timestamp = new Date().toISOString();
  const desc = note.trim() || `Account transfer`;

  const outTx: Transaction = {
    id: generateId(),
    referenceId: ref,
    accountNumber: sender.accountNumber,
    type: 'TRANSFER_OUT',
    amount,
    balanceAfter: senderNewBalance,
    counterpartyAccount: recipient.accountNumber,
    counterpartyName: recipient.holderName,
    description: desc,
    timestamp,
  };

  const inTx: Transaction = {
    id: `${generateId()}-in`,
    referenceId: `${ref}R`,
    accountNumber: recipient.accountNumber,
    type: 'TRANSFER_IN',
    amount,
    balanceAfter: recipientNewBalance,
    counterpartyAccount: sender.accountNumber,
    counterpartyName: sender.holderName,
    description: desc,
    timestamp,
  };

  const nextState: BankState = {
    ...state,
    accounts: state.accounts.map((a) => {
      if (a.accountNumber === sender.accountNumber) {
        return { ...a, balance: senderNewBalance };
      }
      if (a.accountNumber === recipient.accountNumber) {
        return { ...a, balance: recipientNewBalance };
      }
      return a;
    }),
    transactions: [outTx, inTx, ...state.transactions],
  };
  saveBankState(nextState);

  return {
    ok: true,
    state: nextState,
    receipt: {
      transaction: outTx,
      holderName: sender.holderName,
      maskedCard: maskCardNumber(sender.cardNumber),
      branch: sender.branch,
    },
  };
}

export function performChangePin(
  state: BankState,
  accountNumber: string,
  currentPin: string,
  newPin: string,
  confirmPin: string
): ActionResult {
  const account = state.accounts.find((a) => a.accountNumber === accountNumber);
  if (!account) {
    return { ok: false, error: 'Active account session not found.', state };
  }
  if (currentPin.trim() !== account.pin) {
    return { ok: false, error: 'Current PIN is incorrect.', state };
  }
  if (!/^\d{4}$/.test(newPin.trim())) {
    return { ok: false, error: 'New PIN must be exactly 4 numeric digits.', state };
  }
  if (newPin.trim() !== confirmPin.trim()) {
    return { ok: false, error: 'New PIN and confirmation PIN do not match.', state };
  }
  if (newPin.trim() === account.pin) {
    return { ok: false, error: 'New PIN must be different from your current PIN.', state };
  }
  if (/^(\d)\1{3}$/.test(newPin.trim())) {
    return { ok: false, error: 'Please avoid repeating the same digit (e.g., 1111).', state };
  }

  const nextState: BankState = {
    ...state,
    accounts: state.accounts.map((a) =>
      a.accountNumber === accountNumber ? { ...a, pin: newPin.trim() } : a
    ),
  };
  saveBankState(nextState);
  return { ok: true, state: nextState };
}

export function exportTransactionsCsv(
  transactions: Transaction[],
  accountNumber: string
): void {
  const headers = [
    'Reference ID',
    'Date & Time',
    'Type',
    'Description',
    'Counterparty',
    'Amount (INR)',
    'Balance After (INR)',
  ];
  const rows = transactions.map((tx) => [
    tx.referenceId,
    formatTimestamp(tx.timestamp),
    tx.type,
    `"${tx.description.replace(/"/g, '""')}"`,
    tx.counterpartyName ? `"${tx.counterpartyName} (${tx.counterpartyAccount})"` : '-',
    tx.type === 'DEPOSIT' || tx.type === 'TRANSFER_IN' ? `+${tx.amount}` : `-${tx.amount}`,
    tx.balanceAfter.toFixed(2),
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `mini-statement-${accountNumber}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatDateOnly(isoOrDate: string): string {
  if (!isoOrDate) return '-';
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return isoOrDate;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateUniqueAccountNumber(existingAccounts: Account[]): string {
  const existing = new Set(existingAccounts.map((a) => a.accountNumber));
  let candidate = '';
  let guard = 0;
  do {
    const suffix = Math.floor(100000 + Math.random() * 900000);
    candidate = `1001${suffix}`;
    guard += 1;
  } while (existing.has(candidate) && guard < 1000);
  return candidate;
}

function generateUniqueCardNumber(existingAccounts: Account[]): string {
  const existing = new Set(existingAccounts.map((a) => a.cardNumber));
  let candidate = '';
  let guard = 0;
  do {
    const middle = String(Math.floor(10000000 + Math.random() * 90000000));
    const tail = String(Math.floor(1000 + Math.random() * 9000));
    candidate = `4532${middle}${tail}`;
    guard += 1;
  } while (existing.has(candidate) && guard < 1000);
  return candidate;
}

export interface RegisterResult {
  ok: boolean;
  error?: string;
  state: BankState;
  account?: Account;
}

export function registerNewAccount(
  state: BankState,
  input: RegistrationInput
): RegisterResult {
  const fullName = input.fullName.trim();
  const accountNumber = normalizeIdentifier(input.accountNumber);
  const mobile = input.mobile.replace(/\D/g, '');
  const email = input.email.trim().toLowerCase();
  const address = input.address.trim();
  const dob = input.dateOfBirth.trim();
  const initialDeposit = Math.round(Number(input.initialDeposit) * 100) / 100;
  const pin = input.pin.trim();
  const confirmPin = input.confirmPin.trim();
  const accountType = input.accountType ?? 'Savings';

  if (fullName.length < 3 || !/^[a-zA-Z\s.'-]+$/.test(fullName)) {
    return {
      ok: false,
      error: 'Please enter a valid full name (at least 3 letters).',
      state,
    };
  }
  if (!/^\d{10}$/.test(accountNumber)) {
    return {
      ok: false,
      error: 'Generated account number must be a unique 10-digit number.',
      state,
    };
  }
  if (state.accounts.some((a) => a.accountNumber === accountNumber)) {
    return {
      ok: false,
      error: 'That account number already exists. Please regenerate a unique number.',
      state,
    };
  }
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    return {
      ok: false,
      error: 'Please enter a valid 10-digit mobile number starting with 6–9.',
      state,
    };
  }
  if (state.accounts.some((a) => a.mobile === mobile)) {
    return {
      ok: false,
      error: 'An account is already registered with this mobile number.',
      state,
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return {
      ok: false,
      error: 'Please enter a valid email address (e.g., name@example.com).',
      state,
    };
  }
  if (state.accounts.some((a) => a.email.toLowerCase() === email)) {
    return {
      ok: false,
      error: 'An account is already registered with this email address.',
      state,
    };
  }
  if (address.length < 8) {
    return {
      ok: false,
      error: 'Please enter a complete residential address (at least 8 characters).',
      state,
    };
  }
  if (!dob) {
    return {
      ok: false,
      error: 'Please select your date of birth.',
      state,
    };
  }
  const dobDate = new Date(dob);
  const now = new Date();
  if (Number.isNaN(dobDate.getTime()) || dobDate >= now) {
    return {
      ok: false,
      error: 'Date of birth must be a valid date in the past.',
      state,
    };
  }
  const ageYears =
    now.getFullYear() -
    dobDate.getFullYear() -
    (now.getMonth() < dobDate.getMonth() ||
    (now.getMonth() === dobDate.getMonth() && now.getDate() < dobDate.getDate())
      ? 1
      : 0);
  if (ageYears < 18) {
    return {
      ok: false,
      error: 'Account holder must be at least 18 years old.',
      state,
    };
  }
  if (!Number.isFinite(initialDeposit) || initialDeposit < 500) {
    return {
      ok: false,
      error: 'Minimum initial deposit amount is ₹500.00.',
      state,
    };
  }
  if (initialDeposit > 500000) {
    return {
      ok: false,
      error: 'Maximum opening cash deposit is ₹5,00,000.00.',
      state,
    };
  }
  if (!/^\d{4}$/.test(pin)) {
    return {
      ok: false,
      error: 'ATM PIN must be exactly 4 numeric digits.',
      state,
    };
  }
  if (/^(\d)\1{3}$/.test(pin)) {
    return {
      ok: false,
      error: 'Please choose a stronger PIN (avoid repeated digits like 1111).',
      state,
    };
  }
  if (pin !== confirmPin) {
    return {
      ok: false,
      error: 'ATM PIN and Confirm PIN do not match.',
      state,
    };
  }

  const cardNumber = generateUniqueCardNumber(state.accounts);
  const createdAt = new Date().toISOString();
  const expiryMonth = String(new Date().getMonth() + 1).padStart(2, '0');
  const expiryYear = String((new Date().getFullYear() + 5) % 100).padStart(2, '0');
  const dailyLimit =
    accountType === 'Current' ? 100000 : accountType === 'Student' ? 25000 : 50000;

  const newAccount: Account = {
    accountNumber,
    cardNumber,
    holderName: fullName,
    accountType,
    branch: 'Main Digital Branch, Bengaluru',
    ifsc: 'HRZN0001001',
    pin,
    balance: initialDeposit,
    dailyLimit,
    expiry: `${expiryMonth}/${expiryYear}`,
    failedAttempts: 0,
    isLocked: false,
    mobile,
    email,
    address,
    dateOfBirth: dob,
    createdAt,
  };

  const openingTx: Transaction = {
    id: generateId(),
    referenceId: generateReferenceId(),
    accountNumber,
    type: 'DEPOSIT',
    amount: initialDeposit,
    balanceAfter: initialDeposit,
    description: 'Initial account opening deposit',
    timestamp: createdAt,
  };

  const nextState: BankState = {
    ...state,
    accounts: [...state.accounts, newAccount],
    transactions: [openingTx, ...state.transactions],
  };
  saveBankState(nextState);

  return {
    ok: true,
    state: nextState,
    account: newAccount,
  };
}
