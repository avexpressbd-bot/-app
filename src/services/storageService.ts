import { Customer, Transaction } from '../types';

const CUSTOMERS_KEY = 'molla_store_customers_v1';
const TRANSACTIONS_KEY = 'molla_store_transactions_v1';
const INITIALIZED_KEY = 'molla_store_initialized_v1';

const SEED_CUSTOMERS: Customer[] = [
  {
    docId: 'cust_demo_1',
    customerId: 'রহিম-01711000000',
    name: 'মোঃ রহিম মিয়া',
    phone: '01711000000',
    createdAt: '2026-11-28T09:00:00.000Z',
  },
  {
    docId: 'cust_demo_2',
    customerId: 'করিম-01812345678',
    name: 'আব্দুল করিম',
    phone: '01812345678',
    createdAt: '2026-11-29T10:30:00.000Z',
  },
  {
    docId: 'cust_demo_3',
    customerId: 'সেলিম-01911223344',
    name: 'সেলিম ড্রাইভার',
    phone: '01911223344',
    createdAt: '2026-11-30T14:15:00.000Z',
  },
];

const SEED_TRANSACTIONS: Transaction[] = [
  {
    entryId: 'tx_demo_1',
    customerDocId: 'cust_demo_1',
    customerId: 'রহিম-01711000000',
    customerName: 'মোঃ রহিম মিয়া',
    type: 'DUE',
    amount: 120,
    note: 'দুধ চা ৪ কাপ, বিস্কুট ও কেক',
    date: '2026-11-30',
  },
  {
    entryId: 'tx_demo_2',
    customerDocId: 'cust_demo_1',
    customerId: 'রহিম-01711000000',
    customerName: 'মোঃ রহিম মিয়া',
    type: 'PAID',
    amount: 50,
    note: 'নগদ জমা',
    date: '2026-12-01',
  },
  {
    entryId: 'tx_demo_3',
    customerDocId: 'cust_demo_2',
    customerId: 'করিম-01812345678',
    customerName: 'আব্দুল করিম',
    type: 'DUE',
    amount: 260,
    note: 'রং চা, পান-সুপারি ও বেনসন',
    date: '',
  },
  {
    entryId: 'tx_demo_4',
    customerDocId: 'cust_demo_3',
    customerId: 'সেলিম-01911223344',
    customerName: 'সেলিম ড্রাইভার',
    type: 'DUE',
    amount: 150,
    note: 'সকালের নাস্তা ও চা',
    date: '2026-11-29',
  },
  {
    entryId: 'tx_demo_5',
    customerDocId: 'cust_demo_3',
    customerId: 'সেলিম-01911223344',
    customerName: 'সেলিম ড্রাইভার',
    type: 'PAID',
    amount: 150,
    note: 'পুরো টাকা পরিশোধ',
    date: '2026-12-01',
  },
];

export function loadLocalCustomers(): Customer[] {
  try {
    const initialized = localStorage.getItem(INITIALIZED_KEY);
    if (!initialized) {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(SEED_CUSTOMERS));
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(SEED_TRANSACTIONS));
      localStorage.setItem(INITIALIZED_KEY, 'true');
      return SEED_CUSTOMERS;
    }
    const raw = localStorage.getItem(CUSTOMERS_KEY);
    return raw ? (JSON.parse(raw) as Customer[]) : [];
  } catch {
    return [];
  }
}

export function loadLocalTransactions(): Transaction[] {
  try {
    const initialized = localStorage.getItem(INITIALIZED_KEY);
    if (!initialized) {
      localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(SEED_CUSTOMERS));
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(SEED_TRANSACTIONS));
      localStorage.setItem(INITIALIZED_KEY, 'true');
      return SEED_TRANSACTIONS;
    }
    const raw = localStorage.getItem(TRANSACTIONS_KEY);
    return raw ? (JSON.parse(raw) as Transaction[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalCustomers(customers: Customer[]): void {
  try {
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLocalTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify([]));
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify([]));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {
    // Ignore
  }
}

export function resetDemoLocalData(): { customers: Customer[]; transactions: Transaction[] } {
  try {
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(SEED_CUSTOMERS));
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(SEED_TRANSACTIONS));
    localStorage.setItem(INITIALIZED_KEY, 'true');
  } catch {
    // Ignore
  }
  return { customers: SEED_CUSTOMERS, transactions: SEED_TRANSACTIONS };
}
