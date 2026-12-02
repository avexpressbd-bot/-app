import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Customer, Transaction } from '../types';

const SAFE_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.slice(0, 128);
}

function sanitizeSafeId(candidate: string | undefined, prefix: string): string {
  const cleaned = (candidate || '').trim();
  if (cleaned && cleaned.length <= 128 && SAFE_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return makeSafeDocId(prefix);
}

function clampStr(val: string | undefined, maxLen: number): string {
  return String(val || '').trim().slice(0, maxLen);
}

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string') {
    return ts;
  }
  return new Date().toISOString();
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export function subscribeToCustomers(
  uid: string,
  onData: (customers: Customer[]) => void,
  onError: (err: unknown) => void
): () => void {
  const path = `shops/${uid}/customers`;
  const q = query(collection(db, 'shops', uid, 'customers'), where('ownerUid', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Array<Customer & { _ms: number }> = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          docId: String(data.docId || d.id),
          customerId: String(data.customerId || ''),
          name: String(data.name || ''),
          phone: String(data.phone || ''),
          createdAt: timestampToIso(data.createdAt),
          _ms: timestampToMs(data.createdAt),
        };
      });
      items.sort((a, b) => b._ms - a._ms);
      onData(items.map(({ _ms: _, ...rest }) => rest));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeToTransactions(
  uid: string,
  onData: (transactions: Transaction[]) => void,
  onError: (err: unknown) => void
): () => void {
  const path = `shops/${uid}/transactions`;
  const q = query(collection(db, 'shops', uid, 'transactions'), where('ownerUid', '==', uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Transaction[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          entryId: String(data.entryId || d.id),
          customerDocId: String(data.customerDocId || ''),
          customerId: String(data.customerId || ''),
          customerName: String(data.customerName || ''),
          type: data.type === 'PAID' ? 'PAID' : 'DUE',
          amount: Number(data.amount) || 0,
          note: String(data.note || ''),
          date: data.date ? String(data.date) : '',
          createdAtMs: timestampToMs(data.createdAt),
        };
      });
      items.sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function addCustomerToFirestore(uid: string, customer: Customer): Promise<Customer> {
  const docId = sanitizeSafeId(customer.docId, 'cust');
  const path = `shops/${uid}/customers/${docId}`;
  const payload = {
    docId,
    ownerUid: uid,
    customerId: clampStr(customer.customerId, 120) || docId,
    name: clampStr(customer.name, 120) || 'কাস্টমার',
    phone: clampStr(customer.phone, 30),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'shops', uid, 'customers', docId), payload);
    return {
      docId,
      customerId: payload.customerId,
      name: payload.name,
      phone: payload.phone,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCustomerInFirestore(
  uid: string,
  docId: string,
  updatedCustomer: Customer,
  relatedTransactionEntryIds: string[]
): Promise<void> {
  const safeDocId = sanitizeSafeId(docId, 'cust');
  const path = `shops/${uid}/customers/${safeDocId}`;
  const cleanCustomerId = clampStr(updatedCustomer.customerId, 120);
  const cleanName = clampStr(updatedCustomer.name, 120);
  const cleanPhone = clampStr(updatedCustomer.phone, 30);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'shops', uid, 'customers', safeDocId), {
      customerId: cleanCustomerId,
      name: cleanName,
      phone: cleanPhone,
      updatedAt: serverTimestamp(),
    });

    for (const entryId of relatedTransactionEntryIds) {
      batch.update(doc(db, 'shops', uid, 'transactions', entryId), {
        customerId: cleanCustomerId,
        customerName: cleanName,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomerFromFirestore(
  uid: string,
  docId: string,
  relatedTransactionEntryIds: string[]
): Promise<void> {
  const safeDocId = sanitizeSafeId(docId, 'cust');
  const path = `shops/${uid}/customers/${safeDocId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'shops', uid, 'customers', safeDocId));
    for (const entryId of relatedTransactionEntryIds) {
      batch.delete(doc(db, 'shops', uid, 'transactions', entryId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addTransactionToFirestore(
  uid: string,
  tx: Transaction,
  customerDocId: string
): Promise<void> {
  const entryId = sanitizeSafeId(tx.entryId, 'tx');
  const safeCustomerDocId = sanitizeSafeId(customerDocId, 'cust');
  const path = `shops/${uid}/transactions/${entryId}`;
  const amount = Math.max(0.01, Number(tx.amount) || 0);

  try {
    await setDoc(doc(db, 'shops', uid, 'transactions', entryId), {
      entryId,
      ownerUid: uid,
      customerDocId: safeCustomerDocId,
      customerId: clampStr(tx.customerId, 120),
      customerName: clampStr(tx.customerName, 120),
      type: tx.type === 'PAID' ? 'PAID' : 'DUE',
      amount,
      note: clampStr(tx.note, 300),
      date: clampStr(tx.date, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransactionInFirestore(
  uid: string,
  tx: Transaction,
  customerDocId: string
): Promise<void> {
  const entryId = sanitizeSafeId(tx.entryId, 'tx');
  const safeCustomerDocId = sanitizeSafeId(customerDocId, 'cust');
  const path = `shops/${uid}/transactions/${entryId}`;
  const amount = Math.max(0.01, Number(tx.amount) || 0);

  try {
    await updateDoc(doc(db, 'shops', uid, 'transactions', entryId), {
      customerDocId: safeCustomerDocId,
      customerId: clampStr(tx.customerId, 120),
      customerName: clampStr(tx.customerName, 120),
      type: tx.type === 'PAID' ? 'PAID' : 'DUE',
      amount,
      note: clampStr(tx.note, 300),
      date: clampStr(tx.date, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransactionFromFirestore(
  uid: string,
  entryId: string
): Promise<void> {
  const safeEntryId = sanitizeSafeId(entryId, 'tx');
  const path = `shops/${uid}/transactions/${safeEntryId}`;
  try {
    await deleteDoc(doc(db, 'shops', uid, 'transactions', safeEntryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncLocalDataToFirestore(
  uid: string,
  localCustomers: Customer[],
  localTransactions: Transaction[],
  existingFirestoreCustomers: Customer[],
  existingFirestoreTransactions: Transaction[]
): Promise<{ addedCustomers: number; addedTransactions: number }> {
  const customerIdToDocId = new Map<string, string>();
  for (const fc of existingFirestoreCustomers) {
    if (fc.docId) {
      customerIdToDocId.set(fc.customerId, fc.docId);
    }
  }

  const existingEntryIds = new Set(existingFirestoreTransactions.map((t) => t.entryId));
  const batch = writeBatch(db);
  let addedCustomers = 0;
  let addedTransactions = 0;

  for (const lc of localCustomers) {
    if (customerIdToDocId.has(lc.customerId)) continue;
    const docId = sanitizeSafeId(lc.docId, 'cust');
    customerIdToDocId.set(lc.customerId, docId);
    batch.set(doc(db, 'shops', uid, 'customers', docId), {
      docId,
      ownerUid: uid,
      customerId: clampStr(lc.customerId, 120) || docId,
      name: clampStr(lc.name, 120) || 'কাস্টমার',
      phone: clampStr(lc.phone, 30),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    addedCustomers += 1;
  }

  for (const lt of localTransactions) {
    const safeEntryId = sanitizeSafeId(lt.entryId, 'tx');
    if (existingEntryIds.has(safeEntryId)) continue;
    const parentDocId = customerIdToDocId.get(lt.customerId);
    if (!parentDocId) continue;
    const amount = Math.max(0.01, Number(lt.amount) || 0);

    batch.set(doc(db, 'shops', uid, 'transactions', safeEntryId), {
      entryId: safeEntryId,
      ownerUid: uid,
      customerDocId: parentDocId,
      customerId: clampStr(lt.customerId, 120),
      customerName: clampStr(lt.customerName, 120),
      type: lt.type === 'PAID' ? 'PAID' : 'DUE',
      amount,
      note: clampStr(lt.note, 300),
      date: clampStr(lt.date, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    addedTransactions += 1;
  }

  if (addedCustomers > 0 || addedTransactions > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `shops/${uid}/sync`);
    }
  }

  return { addedCustomers, addedTransactions };
}
