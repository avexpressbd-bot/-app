import { Customer, StoreSettings, Transaction } from '../types';

const CUSTOMERS_KEY = 'molla_store_customers_v1';
const TRANSACTIONS_KEY = 'molla_store_transactions_v1';
const SETTINGS_KEY = 'molla_store_settings_v1';
const INITIALIZED_KEY = 'molla_store_initialized_v1';

const SEED_CUSTOMERS: Customer[] = [
  {
    customerId: 'রহিম-01711000000',
    name: 'মোঃ রহিম মিয়া',
    phone: '01711000000',
    createdAt: '2026-11-28T09:00:00.000Z',
  },
  {
    customerId: 'করিম-01812345678',
    name: 'আব্দুল করিম',
    phone: '01812345678',
    createdAt: '2026-11-29T10:30:00.000Z',
  },
  {
    customerId: 'সেলিম-01911223344',
    name: 'সেলিম ড্রাইভার',
    phone: '01911223344',
    createdAt: '2026-11-30T14:15:00.000Z',
  },
];

const SEED_TRANSACTIONS: Transaction[] = [
  {
    entryId: 'tx_demo_1',
    customerId: 'রহিম-01711000000',
    customerName: 'মোঃ রহিম মিয়া',
    type: 'DUE',
    amount: 120,
    note: 'দুধ চা ৪ কাপ, বিস্কুট ও কেক',
    date: '2026-11-30',
  },
  {
    entryId: 'tx_demo_2',
    customerId: 'রহিম-01711000000',
    customerName: 'মোঃ রহিম মিয়া',
    type: 'PAID',
    amount: 50,
    note: 'নগদ জমা',
    date: '2026-12-01',
  },
  {
    entryId: 'tx_demo_3',
    customerId: 'করিম-01812345678',
    customerName: 'আব্দুল করিম',
    type: 'DUE',
    amount: 260,
    note: 'রং চা, পান-সুপারি ও বেনসন',
    date: '',
  },
  {
    entryId: 'tx_demo_4',
    customerId: 'সেলিম-01911223344',
    customerName: 'সেলিম ড্রাইভার',
    type: 'DUE',
    amount: 150,
    note: 'সকালের নাস্তা ও চা',
    date: '2026-11-29',
  },
  {
    entryId: 'tx_demo_5',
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

export function loadSettings(): StoreSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return JSON.parse(raw) as StoreSettings;
    }
  } catch {
    // fallback
  }
  return { webAppUrl: '', lastSyncedAt: '' };
}

export function saveSettings(settings: StoreSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function clearAllLocalData(): void {
  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify([]));
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify([]));
  localStorage.setItem(INITIALIZED_KEY, 'true');
}

export function resetDemoLocalData(): { customers: Customer[]; transactions: Transaction[] } {
  localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(SEED_CUSTOMERS));
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(SEED_TRANSACTIONS));
  localStorage.setItem(INITIALIZED_KEY, 'true');
  return { customers: SEED_CUSTOMERS, transactions: SEED_TRANSACTIONS };
}

interface SheetResponse {
  ok: boolean;
  customers?: Customer[];
  transactions?: Transaction[];
  error?: string;
}

export async function fetchFromGoogleSheet(webAppUrl: string): Promise<{
  customers: Customer[];
  transactions: Transaction[];
}> {
  const url = webAppUrl.trim();
  if (!url) {
    throw new Error('Google Apps Script Web App URL দেওয়া হয়নি।');
  }
  const separator = url.includes('?') ? '&' : '?';
  const response = await fetch(`${url}${separator}action=getAll`, {
    method: 'GET',
    redirect: 'follow',
  });
  if (!response.ok) {
    throw new Error(`সার্ভার থেকে সাড়া পাওয়া যায়নি (${response.status})`);
  }
  const data = (await response.json()) as SheetResponse;
  if (!data.ok) {
    throw new Error(data.error || 'Google Sheets থেকে ডেটা পড়তে সমস্যা হয়েছে।');
  }
  return {
    customers: Array.isArray(data.customers)
      ? data.customers.map((c) => ({
          customerId: String(c.customerId || ''),
          name: String(c.name || ''),
          phone: String(c.phone || ''),
          createdAt: String(c.createdAt || ''),
        }))
      : [],
    transactions: Array.isArray(data.transactions)
      ? data.transactions.map((t) => ({
          entryId: String(t.entryId || ''),
          customerId: String(t.customerId || ''),
          customerName: String(t.customerName || ''),
          type: t.type === 'PAID' ? 'PAID' : 'DUE',
          amount: Number(t.amount) || 0,
          note: String(t.note || ''),
          date: t.date ? String(t.date) : '',
        }))
      : [],
  };
}

export async function postToGoogleSheet(
  webAppUrl: string,
  payload: Record<string, unknown>
): Promise<void> {
  const url = webAppUrl.trim();
  if (!url) return;

  // Using text/plain avoids CORS preflight OPTIONS request which Apps Script does not support
  const response = await fetch(url, {
    method: 'POST',
    redirect: 'follow',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Google Sheets আপডেট ব্যর্থ হয়েছে (${response.status})`);
  }

  const data = (await response.json()) as SheetResponse;
  if (!data.ok) {
    throw new Error(data.error || 'Google Sheets এ সেভ করতে সমস্যা হয়েছে।');
  }
}
