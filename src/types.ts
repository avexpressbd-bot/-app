export type TransactionType = 'DUE' | 'PAID';

export interface Customer {
  customerId: string;
  name: string;
  phone: string;
  createdAt: string;
}

export interface Transaction {
  entryId: string;
  customerId: string;
  customerName: string;
  type: TransactionType;
  amount: number;
  note: string;
  date: string; // Optional; empty string "" when not provided by shopkeeper
}

export interface CustomerSummary extends Customer {
  totalDue: number;
  totalPaid: number;
  netBalance: number; // totalDue - totalPaid (positive = customer owes store)
  transactionCount: number;
  lastActivityDate: string;
}

export interface StoreSettings {
  webAppUrl: string;
  lastSyncedAt: string;
}

export type ActiveTab = 'dashboard' | 'transactions' | 'new-customer' | 'settings';

export type CustomerFilter = 'all' | 'has-due' | 'settled';

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'success' | 'error' | 'info';
}
