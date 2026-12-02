import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  CloudUpload,
  LayoutDashboard,
  ListOrdered,
  LogIn,
  Pencil,
  Plus,
  Search,
  Settings,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  auth,
  firebaseProjectId,
  firestoreDatabaseId,
  googleProvider,
} from './firebase';
import {
  ActiveTab,
  Customer,
  CustomerFilter,
  CustomerSummary,
  ToastMessage,
  Transaction,
  TransactionType,
} from './types';
import {
  clearAllLocalData,
  loadLocalCustomers,
  loadLocalTransactions,
  resetDemoLocalData,
  saveLocalCustomers,
  saveLocalTransactions,
} from './services/storageService';
import {
  addCustomerToFirestore,
  addTransactionToFirestore,
  deleteCustomerFromFirestore,
  deleteTransactionFromFirestore,
  subscribeToCustomers,
  subscribeToTransactions,
  syncLocalDataToFirestore,
  updateCustomerInFirestore,
  updateTransactionInFirestore,
} from './services/firebaseLedgerService';
import { formatTaka, toBengaliNumber } from './utils/formatters';
import { useBengaliVoice } from './hooks/useBengaliVoice';
import { VoiceInputButton } from './components/VoiceInputButton';
import { SummaryStrip } from './components/SummaryStrip';
import { CustomerModal } from './components/CustomerModal';
import { TransactionModal } from './components/TransactionModal';
import { CustomerLedgerView } from './components/CustomerLedgerView';
import { AllTransactionsView } from './components/AllTransactionsView';
import { SettingsFirebaseView } from './components/SettingsFirebaseView';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const [localCustomers, setLocalCustomers] = useState<Customer[]>(() => loadLocalCustomers());
  const [localTransactions, setLocalTransactions] = useState<Transaction[]>(() =>
    loadLocalTransactions()
  );
  const [cloudCustomers, setCloudCustomers] = useState<Customer[]>([]);
  const [cloudTransactions, setCloudTransactions] = useState<Transaction[]>([]);
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [customerFilter, setCustomerFilter] = useState<CustomerFilter>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(() => {
    const initial = loadLocalCustomers();
    return initial[0]?.customerId || null;
  });
  const [mobileLedgerOpen, setMobileLedgerOpen] = useState(false);

  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [txModalState, setTxModalState] = useState<{
    isOpen: boolean;
    customerId?: string;
    type: TransactionType;
    editingTransaction?: Transaction | null;
  }>({ isOpen: false, type: 'DUE', editingTransaction: null });

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const { isSupported, listeningField, voiceNotice, startListening, clearNotice } =
    useBengaliVoice();

  // Propagate fatal Firestore permission errors to ErrorBoundary
  if (firestoreError) {
    throw firestoreError;
  }

  const isCloudActive = Boolean(authReady && user && user.emailVerified);
  const customers = isCloudActive ? cloudCustomers : localCustomers;
  const transactions = isCloudActive ? cloudTransactions : localTransactions;

  const showToast = useCallback((text: string, variant: ToastMessage['variant'] = 'success') => {
    const id = String(Date.now());
    setToast({ id, text, variant });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleBackendError = useCallback(
    (err: unknown, fallbackMessage: string) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Free daily read units per project')) {
        const upgradeUrl = `https://console.firebase.google.com/project/${firebaseProjectId}/firestore/databases/${firestoreDatabaseId}/data?openUpgradeDialog=true`;
        showToast(
          `Firestore ফ্রি দৈনিক লিমিট শেষ হয়েছে। পরবর্তী দিন রিসেট হবে অথবা আপগ্রেড করুন: ${upgradeUrl}`,
          'error'
        );
        return;
      }
      if (msg.includes('Quota exceeded')) {
        showToast('Firebase Firestore কোটা শেষ হয়েছে। আগামীকাল আবার রিসেট হবে।', 'error');
        return;
      }
      if (msg.includes('Missing or insufficient permissions')) {
        setFirestoreError(err instanceof Error ? err : new Error(msg));
        return;
      }
      showToast(fallbackMessage, 'error');
    },
    [showToast]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setCloudCustomers([]);
        setCloudTransactions([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // Firestore real-time listeners (only when auth is ready and user is authenticated)
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;

    const unsubCustomers = subscribeToCustomers(
      user.uid,
      (items) => {
        setCloudCustomers(items);
        setSelectedCustomerId((prev) => {
          if (prev && items.some((c) => c.customerId === prev)) return prev;
          return items[0]?.customerId || null;
        });
      },
      (err) => handleBackendError(err, 'Firebase থেকে কাস্টমার লোড করতে সমস্যা হয়েছে।')
    );

    const unsubTransactions = subscribeToTransactions(
      user.uid,
      (items) => {
        setCloudTransactions(items);
      },
      (err) => handleBackendError(err, 'Firebase থেকে লেনদেন লোড করতে সমস্যা হয়েছে।')
    );

    return () => {
      unsubCustomers();
      unsubTransactions();
    };
  }, [authReady, user, handleBackendError]);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!result.user.emailVerified) {
        showToast('লগইন সফল হলেও আপনার ইমেইল ভেরিফাইড নয়।', 'info');
      } else {
        showToast(`${result.user.displayName || result.user.email}-এর সাথে Firebase সংযুক্ত হয়েছে!`, 'success');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        showToast('লগইন উইন্ডো বন্ধ করা হয়েছে।', 'info');
      } else if (code === 'auth/popup-blocked') {
        showToast('ব্রাউজার পপ-আপ ব্লক করেছে। অনুগ্রহ করে পপ-আপ অনুমতি দিন।', 'error');
      } else {
        showToast('Google লগইন করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।', 'error');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setSelectedCustomerId(localCustomers[0]?.customerId || null);
      showToast('লগআউট সম্পন্ন হয়েছে। এখন লোকাল মোডে চলছে।', 'info');
    } catch {
      showToast('লগআউট করতে সমস্যা হয়েছে।', 'error');
    }
  };

  const handleSyncLocalToFirebase = async () => {
    if (!user || !user.emailVerified) return;
    setIsSyncing(true);
    try {
      const res = await syncLocalDataToFirestore(
        user.uid,
        localCustomers,
        localTransactions,
        cloudCustomers,
        cloudTransactions
      );
      if (res.addedCustomers === 0 && res.addedTransactions === 0) {
        showToast('লোকাল ডেটা ইতিমধ্যেই Firebase-এ রয়েছে।', 'info');
      } else {
        showToast(
          `${toBengaliNumber(res.addedCustomers)} জন কাস্টমার ও ${toBengaliNumber(res.addedTransactions)}টি লেনদেন Firebase-এ আপলোড হয়েছে।`,
          'success'
        );
      }
    } catch (err) {
      handleBackendError(err, 'লোকাল ডেটা Firebase-এ পাঠাতে সমস্যা হয়েছে।');
    } finally {
      setIsSyncing(false);
    }
  };

  // Compute per-customer summaries and store totals
  const customerSummaries = useMemo<CustomerSummary[]>(() => {
    const statsMap = new Map<
      string,
      { totalDue: number; totalPaid: number; count: number; lastDate: string }
    >();

    for (const tx of transactions) {
      const current = statsMap.get(tx.customerId) || {
        totalDue: 0,
        totalPaid: 0,
        count: 0,
        lastDate: '',
      };
      if (tx.type === 'DUE') {
        current.totalDue += tx.amount;
      } else {
        current.totalPaid += tx.amount;
      }
      current.count += 1;
      if (tx.date && tx.date > current.lastDate) {
        current.lastDate = tx.date;
      }
      statsMap.set(tx.customerId, current);
    }

    return customers.map((c) => {
      const st = statsMap.get(c.customerId) || {
        totalDue: 0,
        totalPaid: 0,
        count: 0,
        lastDate: '',
      };
      return {
        ...c,
        totalDue: st.totalDue,
        totalPaid: st.totalPaid,
        netBalance: st.totalDue - st.totalPaid,
        transactionCount: st.count,
        lastActivityDate: st.lastDate,
      };
    });
  }, [customers, transactions]);

  const storeTotals = useMemo(() => {
    let totalDueGiven = 0;
    let totalPaidReceived = 0;
    for (const tx of transactions) {
      if (tx.type === 'DUE') totalDueGiven += tx.amount;
      else totalPaidReceived += tx.amount;
    }
    const totalNetDue = customerSummaries.reduce(
      (sum, c) => sum + Math.max(0, c.netBalance),
      0
    );
    const customersWithDueCount = customerSummaries.filter((c) => c.netBalance > 0).length;
    return {
      totalNetDue,
      totalDueGiven,
      totalPaidReceived,
      totalCustomers: customers.length,
      customersWithDueCount,
    };
  }, [transactions, customerSummaries, customers.length]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customerSummaries
      .filter((c) => {
        if (customerFilter === 'has-due' && c.netBalance <= 0) return false;
        if (customerFilter === 'settled' && c.netBalance > 0) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.customerId.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.netBalance - a.netBalance);
  }, [customerSummaries, searchQuery, customerFilter]);

  const selectedCustomer = useMemo(
    () => customerSummaries.find((c) => c.customerId === selectedCustomerId) || null,
    [customerSummaries, selectedCustomerId]
  );

  const orderedTransactions = useMemo(() => {
    return [...transactions].reverse();
  }, [transactions]);

  // CRUD Handlers
  const handleSaveCustomer = async (newCustomer: Customer) => {
    if (isCloudActive && user) {
      try {
        const saved = await addCustomerToFirestore(user.uid, newCustomer);
        setSelectedCustomerId(saved.customerId);
        setActiveTab('dashboard');
        showToast(`${saved.name} কাস্টমার Firebase-এ সেভ হয়েছে।`, 'success');
      } catch (err) {
        handleBackendError(err, 'Firebase-এ কাস্টমার সেভ করতে সমস্যা হয়েছে।');
        throw err;
      }
      return;
    }

    const withDocId: Customer = {
      ...newCustomer,
      docId: newCustomer.docId || `cust_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    };
    const updated = [withDocId, ...localCustomers];
    setLocalCustomers(updated);
    saveLocalCustomers(updated);
    setSelectedCustomerId(withDocId.customerId);
    setActiveTab('dashboard');
    showToast(`${withDocId.name} সফলভাবে লোকাল স্টোরেজে যুক্ত হয়েছে।`, 'success');
  };

  const handleUpdateCustomer = async (oldCustomerId: string, updatedCustomer: Customer) => {
    if (isCloudActive && user) {
      const existingDoc = cloudCustomers.find((c) => c.customerId === oldCustomerId);
      const docId = updatedCustomer.docId || existingDoc?.docId;
      if (!docId) {
        showToast('কাস্টমার ডকুমেন্ট আইডি পাওয়া যায়নি।', 'error');
        return;
      }
      const relatedTxIds = cloudTransactions
        .filter((t) => t.customerId === oldCustomerId || t.customerDocId === docId)
        .map((t) => t.entryId);
      try {
        await updateCustomerInFirestore(user.uid, docId, updatedCustomer, relatedTxIds);
        if (selectedCustomerId === oldCustomerId) {
          setSelectedCustomerId(updatedCustomer.customerId);
        }
        showToast(`${updatedCustomer.name}-এর তথ্য Firebase-এ আপডেট হয়েছে।`, 'success');
      } catch (err) {
        handleBackendError(err, 'Firebase-এ কাস্টমার আপডেট করতে সমস্যা হয়েছে।');
        throw err;
      }
      return;
    }

    const updatedCustomers = localCustomers.map((c) =>
      c.customerId === oldCustomerId ? updatedCustomer : c
    );
    const updatedTransactions = localTransactions.map((t) =>
      t.customerId === oldCustomerId
        ? {
            ...t,
            customerId: updatedCustomer.customerId,
            customerName: updatedCustomer.name,
          }
        : t
    );

    setLocalCustomers(updatedCustomers);
    setLocalTransactions(updatedTransactions);
    saveLocalCustomers(updatedCustomers);
    saveLocalTransactions(updatedTransactions);
    if (selectedCustomerId === oldCustomerId) {
      setSelectedCustomerId(updatedCustomer.customerId);
    }
    showToast(`${updatedCustomer.name}-এর তথ্য সফলভাবে আপডেট হয়েছে।`, 'success');
  };

  const handleSaveTransaction = async (newTx: Transaction) => {
    const typeLabel = newTx.type === 'DUE' ? 'বাকি' : 'জমা';

    if (isCloudActive && user) {
      const parentCustomer = cloudCustomers.find((c) => c.customerId === newTx.customerId);
      const customerDocId = newTx.customerDocId || parentCustomer?.docId;
      if (!customerDocId) {
        showToast('কাস্টমার খুঁজে পাওয়া যায়নি।', 'error');
        return;
      }
      try {
        await addTransactionToFirestore(user.uid, newTx, customerDocId);
        showToast(
          `${newTx.customerName}-এর ${formatTaka(newTx.amount)} ${typeLabel} Firebase-এ সেভ হয়েছে।`,
          'success'
        );
      } catch (err) {
        handleBackendError(err, 'Firebase-এ লেনদেন সেভ করতে সমস্যা হয়েছে।');
        throw err;
      }
      return;
    }

    const updated = [...localTransactions, newTx];
    setLocalTransactions(updated);
    saveLocalTransactions(updated);
    showToast(
      `${newTx.customerName}-এর ${formatTaka(newTx.amount)} ${typeLabel} সেভ হয়েছে।`,
      'success'
    );
  };

  const handleUpdateTransaction = async (updatedTx: Transaction) => {
    if (isCloudActive && user) {
      const parentCustomer = cloudCustomers.find((c) => c.customerId === updatedTx.customerId);
      const customerDocId = updatedTx.customerDocId || parentCustomer?.docId;
      if (!customerDocId) {
        showToast('কাস্টমার খুঁজে পাওয়া যায়নি।', 'error');
        return;
      }
      try {
        await updateTransactionInFirestore(user.uid, updatedTx, customerDocId);
        showToast('লেনদেনটি Firebase-এ আপডেট হয়েছে।', 'success');
      } catch (err) {
        handleBackendError(err, 'Firebase-এ লেনদেন আপডেট করতে সমস্যা হয়েছে।');
        throw err;
      }
      return;
    }

    const updated = localTransactions.map((t) =>
      t.entryId === updatedTx.entryId ? updatedTx : t
    );
    setLocalTransactions(updated);
    saveLocalTransactions(updated);
    showToast('লেনদেনটি সফলভাবে আপডেট হয়েছে।', 'success');
  };

  const handleDeleteTransaction = async (entryId: string) => {
    if (isCloudActive && user) {
      try {
        await deleteTransactionFromFirestore(user.uid, entryId);
        showToast('লেনদেনটি Firebase থেকে মুছে ফেলা হয়েছে।', 'success');
      } catch (err) {
        handleBackendError(err, 'Firebase থেকে লেনদেন মুছতে সমস্যা হয়েছে।');
      }
      return;
    }

    const updated = localTransactions.filter((t) => t.entryId !== entryId);
    setLocalTransactions(updated);
    saveLocalTransactions(updated);
    showToast('লেনদেনটি মুছে ফেলা হয়েছে।', 'success');
  };

  const handleDeleteCustomer = async (customerId: string) => {
    if (isCloudActive && user) {
      const target = cloudCustomers.find((c) => c.customerId === customerId);
      if (!target?.docId) return;
      const relatedTxIds = cloudTransactions
        .filter((t) => t.customerId === customerId || t.customerDocId === target.docId)
        .map((t) => t.entryId);
      try {
        await deleteCustomerFromFirestore(user.uid, target.docId, relatedTxIds);
        setMobileLedgerOpen(false);
        showToast('কাস্টমার ও তাঁর হিসাব Firebase থেকে মুছে ফেলা হয়েছে।', 'success');
      } catch (err) {
        handleBackendError(err, 'Firebase থেকে কাস্টমার মুছতে সমস্যা হয়েছে।');
      }
      return;
    }

    const updatedCustomers = localCustomers.filter((c) => c.customerId !== customerId);
    const updatedTx = localTransactions.filter((t) => t.customerId !== customerId);
    setLocalCustomers(updatedCustomers);
    setLocalTransactions(updatedTx);
    saveLocalCustomers(updatedCustomers);
    saveLocalTransactions(updatedTx);
    setMobileLedgerOpen(false);
    setSelectedCustomerId(updatedCustomers[0]?.customerId || null);
    showToast('কাস্টমার মুছে ফেলা হয়েছে।', 'success');
  };

  const handleResetDemoData = () => {
    const seeded = resetDemoLocalData();
    setLocalCustomers(seeded.customers);
    setLocalTransactions(seeded.transactions);
    setSelectedCustomerId(seeded.customers[0]?.customerId || null);
    showToast('নমুনা ডেটা লোড করা হয়েছে।', 'success');
  };

  const handleClearAllData = () => {
    clearAllLocalData();
    setLocalCustomers([]);
    setLocalTransactions([]);
    setSelectedCustomerId(null);
    showToast('সব লোকাল ডেটা মুছে ফেলা হয়েছে।', 'info');
  };

  const openNewCustomerModal = () => {
    setEditingCustomer(null);
    setIsCustomerModalOpen(true);
  };

  const openEditCustomerModal = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsCustomerModalOpen(true);
  };

  const openTransactionModal = (customerId?: string, type: TransactionType = 'DUE') => {
    setTxModalState({
      isOpen: true,
      customerId: customerId || selectedCustomerId || customers[0]?.customerId,
      type,
      editingTransaction: null,
    });
  };

  const openEditTransactionModal = (tx: Transaction) => {
    setTxModalState({
      isOpen: true,
      customerId: tx.customerId,
      type: tx.type,
      editingTransaction: tx,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-zinc-900">
      {/* Top Bar Contract: Zone 1 (Brand) — Zone 2 (4 Nav Links) — Zone 3 (1 Primary CTA) */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              setMobileLedgerOpen(false);
            }}
            className="text-lg sm:text-xl font-bold tracking-tight text-teal-900 whitespace-nowrap shrink-0 text-left"
          >
            মোল্লা ভ্যারাইটিজ ষ্টোর
          </button>

          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600"
          >
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'dashboard'
                  ? 'text-teal-800 font-semibold underline underline-offset-8 decoration-2'
                  : 'hover:text-zinc-900'
              }`}
            >
              ড্যাশবোর্ড
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('transactions')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'transactions'
                  ? 'text-teal-800 font-semibold underline underline-offset-8 decoration-2'
                  : 'hover:text-zinc-900'
              }`}
            >
              দৈনিক হিসাব
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('new-customer')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'new-customer'
                  ? 'text-teal-800 font-semibold underline underline-offset-8 decoration-2'
                  : 'hover:text-zinc-900'
              }`}
            >
              নতুন কাস্টমার
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'settings'
                  ? 'text-teal-800 font-semibold underline underline-offset-8 decoration-2'
                  : 'hover:text-zinc-900'
              }`}
            >
              Firebase সেটিংস
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => openTransactionModal()}
              className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>বাকি / জমা লিখুন</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-10 space-y-5">
        {/* Toast Banner */}
        {toast && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
              toast.variant === 'error'
                ? 'bg-red-50 border-red-200 text-red-900'
                : toast.variant === 'info'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <span className="break-all">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs underline shrink-0"
            >
              বন্ধ করুন
            </button>
          </div>
        )}

        {/* Sync & Firebase Connection Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-zinc-600">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>চা ও দোকানের বাকি-জমার হিসাব</span>
            <span aria-hidden="true">·</span>
            <span className={isCloudActive ? 'text-emerald-700 font-medium' : 'text-zinc-600'}>
              {isCloudActive
                ? `Firebase সংযুক্ত (${user?.email})`
                : 'লোকাল স্টোরেজ মোড (অফলাইন/লগইন ছাড়া)'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {isCloudActive ? (
              localCustomers.length > 0 &&
              cloudCustomers.length === 0 && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleSyncLocalToFirebase}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:underline disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  <span>
                    {isSyncing ? 'আপলোড হচ্ছে...' : 'লোকাল ডেটা Firebase-এ আনুন'}
                  </span>
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={isLoggingIn}
                onClick={handleGoogleLogin}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:underline disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{isLoggingIn ? 'লগইন হচ্ছে...' : 'Google দিয়ে Firebase সংযুক্ত করুন'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Views */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5">
            <div className={mobileLedgerOpen ? 'hidden lg:block' : 'block'}>
              <SummaryStrip
                totalNetDue={storeTotals.totalNetDue}
                totalDueGiven={storeTotals.totalDueGiven}
                totalPaidReceived={storeTotals.totalPaidReceived}
                totalCustomers={storeTotals.totalCustomers}
                customersWithDueCount={storeTotals.customersWithDueCount}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Search, Filter & Customer List */}
              <div
                className={`lg:col-span-7 space-y-4 ${
                  mobileLedgerOpen ? 'hidden lg:block' : 'block'
                }`}
              >
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex items-center gap-2 flex-1">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          clearNotice();
                        }}
                        placeholder="নাম, মোবাইল বা আইডি দিয়ে খুঁজুন..."
                        className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-white border border-zinc-300 rounded-xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
                      />
                    </div>
                    <VoiceInputButton
                      isSupported={isSupported}
                      isListening={listeningField === 'search'}
                      label="ভয়েসে কাস্টমার খুঁজুন"
                      onClick={() =>
                        startListening('search', (spoken) => {
                          setSearchQuery(spoken);
                        })
                      }
                    />
                  </div>

                  <button
                    type="button"
                    onClick={openNewCustomerModal}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-teal-700 bg-teal-50 hover:bg-teal-100 text-teal-900 text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="w-4 h-4 shrink-0" />
                    <span>নতুন কাস্টমার</span>
                  </button>
                </div>

                {voiceNotice && (
                  <div
                    role="status"
                    className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900"
                  >
                    {voiceNotice}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <div className="inline-grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setCustomerFilter('all')}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        customerFilter === 'all'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      সব ({toBengaliNumber(customerSummaries.length)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerFilter('has-due')}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        customerFilter === 'has-due'
                          ? 'bg-white text-red-700 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      বাকি আছে ({toBengaliNumber(storeTotals.customersWithDueCount)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerFilter('settled')}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        customerFilter === 'settled'
                          ? 'bg-white text-emerald-700 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      পরিশোধিত
                    </button>
                  </div>
                </div>

                {/* Customer List */}
                <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                  {filteredCustomers.length === 0 ? (
                    <div className="p-8 text-center">
                      <p className="text-sm font-medium text-zinc-700">
                        {customers.length === 0
                          ? isCloudActive
                            ? 'আপনার Firebase খাতায় এখনো কোনো কাস্টমার নেই।'
                            : 'এখনো কোনো কাস্টমার যুক্ত করা হয়নি।'
                          : 'আপনার খোঁজা অনুযায়ী কোনো কাস্টমার পাওয়া যায়নি।'}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={openNewCustomerModal}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>নতুন কাস্টমার যুক্ত করুন</span>
                        </button>
                        {isCloudActive &&
                          customers.length === 0 &&
                          localCustomers.length > 0 && (
                            <button
                              type="button"
                              disabled={isSyncing}
                              onClick={handleSyncLocalToFirebase}
                              className="min-h-[44px] px-4 py-2 rounded-xl border border-teal-700 bg-teal-50 text-teal-900 text-sm font-semibold inline-flex items-center gap-1.5"
                            >
                              <CloudUpload className="w-4 h-4" />
                              <span>লোকাল ডেটা আপলোড করুন</span>
                            </button>
                          )}
                      </div>
                    </div>
                  ) : (
                    <ul className="divide-y divide-zinc-100">
                      {filteredCustomers.map((c) => {
                        const isSelected = c.customerId === selectedCustomerId;
                        return (
                          <li
                            key={c.docId || c.customerId}
                            className={`transition-colors ${
                              isSelected ? 'bg-teal-50/60' : 'hover:bg-zinc-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 p-3.5 sm:p-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCustomerId(c.customerId);
                                  setMobileLedgerOpen(true);
                                }}
                                className="flex-1 min-w-0 text-left min-h-[44px] flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm sm:text-base font-semibold text-zinc-900 truncate">
                                    {c.name}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
                                    <span className="font-mono truncate max-w-[170px] sm:max-w-none">
                                      {c.customerId}
                                    </span>
                                    {c.phone && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono tabular-nums">{c.phone}</span>
                                      </>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span>{toBengaliNumber(c.transactionCount)}টি এন্ট্রি</span>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <p
                                    className={`text-sm sm:text-base font-bold tabular-nums ${
                                      c.netBalance > 0
                                        ? 'text-red-700'
                                        : c.netBalance < 0
                                          ? 'text-teal-700'
                                          : 'text-emerald-700'
                                    }`}
                                  >
                                    {formatTaka(Math.abs(c.netBalance))}
                                  </p>
                                  <p className="text-[11px] text-zinc-500">
                                    {c.netBalance > 0
                                      ? 'বাকি পাওনা'
                                      : c.netBalance < 0
                                        ? 'অগ্রিম জমা'
                                        : 'পরিশোধিত'}
                                  </p>
                                </div>
                              </button>

                              {/* Quick Action Buttons */}
                              <div className="flex items-center gap-1 sm:gap-1.5 pl-1 sm:pl-2 sm:border-l border-zinc-100 shrink-0">
                                <button
                                  type="button"
                                  title="বাকি নিলো"
                                  onClick={() => openTransactionModal(c.customerId, 'DUE')}
                                  className="hidden sm:inline-flex min-h-[38px] px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 text-xs font-semibold items-center gap-1 whitespace-nowrap shrink-0"
                                >
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                  <span>বাকি</span>
                                </button>
                                <button
                                  type="button"
                                  title="টাকা দিলো"
                                  onClick={() => openTransactionModal(c.customerId, 'PAID')}
                                  className="hidden sm:inline-flex min-h-[38px] px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold items-center gap-1 whitespace-nowrap shrink-0"
                                >
                                  <ArrowDownLeft className="w-3.5 h-3.5" />
                                  <span>জমা</span>
                                </button>
                                <button
                                  type="button"
                                  title="কাস্টমারের তথ্য এডিট করুন"
                                  aria-label={`${c.name}-এর তথ্য এডিট করুন`}
                                  onClick={() =>
                                    openEditCustomerModal({
                                      docId: c.docId,
                                      customerId: c.customerId,
                                      name: c.name,
                                      phone: c.phone,
                                      createdAt: c.createdAt,
                                    })
                                  }
                                  className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-zinc-500 hover:text-teal-800 hover:bg-teal-50 shrink-0"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <ChevronRight className="w-4 h-4 text-zinc-400 sm:hidden shrink-0" />
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right Column */}
              <div
                className={`lg:col-span-5 lg:sticky lg:top-20 ${
                  mobileLedgerOpen ? 'block' : 'hidden lg:block'
                }`}
              >
                <CustomerLedgerView
                  customer={selectedCustomer}
                  transactions={orderedTransactions}
                  onBack={() => setMobileLedgerOpen(false)}
                  onAddTransaction={(cid, t) => openTransactionModal(cid, t)}
                  onEditCustomer={openEditCustomerModal}
                  onEditTransaction={openEditTransactionModal}
                  onDeleteTransaction={handleDeleteTransaction}
                  onDeleteCustomer={handleDeleteCustomer}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <AllTransactionsView
            transactions={orderedTransactions}
            onOpenCustomer={(cid) => {
              setSelectedCustomerId(cid);
              setActiveTab('dashboard');
              setMobileLedgerOpen(true);
            }}
            onAddNewEntry={() => openTransactionModal()}
            onEditTransaction={openEditTransactionModal}
            onDeleteTransaction={handleDeleteTransaction}
          />
        )}

        {activeTab === 'new-customer' && (
          <CustomerModal
            isOpen={true}
            isInline={true}
            existingCustomers={customers}
            onSaveCustomer={handleSaveCustomer}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsFirebaseView
            user={user}
            isLoggingIn={isLoggingIn}
            isSyncing={isSyncing}
            localCustomerCount={localCustomers.length}
            localTransactionCount={localTransactions.length}
            onGoogleLogin={handleGoogleLogin}
            onLogout={handleLogout}
            onSyncLocalToFirebase={handleSyncLocalToFirebase}
            onResetDemoData={handleResetDemoData}
            onClearAllData={handleClearAllData}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              setMobileLedgerOpen(false);
            }}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'dashboard' ? 'text-teal-800 font-semibold' : 'text-zinc-500'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span className="text-[11px] leading-tight">ড্যাশবোর্ড</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('transactions')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'transactions' ? 'text-teal-800 font-semibold' : 'text-zinc-500'
            }`}
          >
            <ListOrdered className="w-5 h-5" />
            <span className="text-[11px] leading-tight">লেনদেন</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('new-customer')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'new-customer' ? 'text-teal-800 font-semibold' : 'text-zinc-500'
            }`}
          >
            <Users className="w-5 h-5" />
            <span className="text-[11px] leading-tight">নতুন কাস্টমার</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'settings' ? 'text-teal-800 font-semibold' : 'text-zinc-500'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span className="text-[11px] leading-tight">সেটিংস</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      <CustomerModal
        isOpen={isCustomerModalOpen}
        existingCustomers={customers}
        editingCustomer={editingCustomer}
        onClose={() => {
          setIsCustomerModalOpen(false);
          setEditingCustomer(null);
        }}
        onSaveCustomer={handleSaveCustomer}
        onUpdateCustomer={handleUpdateCustomer}
      />

      <TransactionModal
        isOpen={txModalState.isOpen}
        customers={customers}
        initialCustomerId={txModalState.customerId}
        initialType={txModalState.type}
        editingTransaction={txModalState.editingTransaction}
        onClose={() =>
          setTxModalState((prev) => ({
            ...prev,
            isOpen: false,
            editingTransaction: null,
          }))
        }
        onSaveTransaction={handleSaveTransaction}
        onUpdateTransaction={handleUpdateTransaction}
      />
    </div>
  );
}
