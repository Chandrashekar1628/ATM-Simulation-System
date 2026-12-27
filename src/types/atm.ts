export type TransactionType =
  | 'DEPOSIT'
  | 'WITHDRAWAL'
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN';

export interface Transaction {
  id: string;
  referenceId: string;
  accountNumber: string;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  counterpartyAccount?: string;
  counterpartyName?: string;
  description: string;
  timestamp: string;
}

export interface Account {
  accountNumber: string;
  cardNumber: string;
  holderName: string;
  accountType: 'Savings' | 'Current' | 'Student';
  branch: string;
  ifsc: string;
  pin: string;
  balance: number;
  dailyLimit: number;
  expiry: string;
  failedAttempts: number;
  isLocked: boolean;
  mobile: string;
  email: string;
  address: string;
  dateOfBirth: string;
  createdAt: string;
}

export interface RegistrationInput {
  fullName: string;
  accountNumber: string;
  mobile: string;
  email: string;
  address: string;
  dateOfBirth: string;
  initialDeposit: number;
  pin: string;
  confirmPin: string;
  accountType?: 'Savings' | 'Current' | 'Student';
}

export interface BankState {
  accounts: Account[];
  transactions: Transaction[];
  sessionAccountNumber: string | null;
}

export interface NoteBreakdown {
  denomination: number;
  count: number;
}

export interface ReceiptData {
  transaction: Transaction;
  holderName: string;
  maskedCard: string;
  branch: string;
  noteBreakdown?: NoteBreakdown[];
}

export type DashboardTab =
  | 'overview'
  | 'deposit'
  | 'withdraw'
  | 'transfer'
  | 'history'
  | 'details'
  | 'pin';

export type AppSection = 'atm' | 'java-kit';
