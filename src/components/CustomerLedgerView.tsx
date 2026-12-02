import { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Pencil,
  Phone,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { Customer, CustomerSummary, Transaction, TransactionType } from '../types';
import { formatOptionalDate, formatTaka, toBengaliNumber } from '../utils/formatters';

interface CustomerLedgerViewProps {
  customer: CustomerSummary | null;
  transactions: Transaction[];
  onBack?: () => void;
  onAddTransaction: (customerId: string, type: TransactionType) => void;
  onEditCustomer: (customer: Customer) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (entryId: string) => void;
  onDeleteCustomer: (customerId: string) => void;
}

export function CustomerLedgerView({
  customer,
  transactions,
  onBack,
  onAddTransaction,
  onEditCustomer,
  onEditTransaction,
  onDeleteTransaction,
  onDeleteCustomer,
}: CustomerLedgerViewProps) {
  const [confirmDeleteCustomer, setConfirmDeleteCustomer] = useState(false);
  const [confirmDeleteTxId, setConfirmDeleteTxId] = useState<string | null>(null);

  if (!customer) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[380px]">
        <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-zinc-500 flex items-center justify-center mb-3">
          <UserCheck className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-zinc-900">কাস্টমার নির্বাচন করুন</h3>
        <p className="mt-1 text-sm text-zinc-500 max-w-xs">
          বাম দিকের তালিকা থেকে যেকোনো কাস্টমারের নামের উপর ট্যাপ করে তাঁর বাকি ও জমার হিসাব দেখুন।
        </p>
      </div>
    );
  }

  const customerTransactions = transactions.filter((t) => t.customerId === customer.customerId);

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-zinc-200">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="তালিকায় ফিরে যান"
                className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-zinc-700 hover:bg-zinc-100 shrink-0 lg:hidden"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-zinc-900 truncate">
                {customer.name}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-zinc-500">
                <span className="font-mono">{customer.customerId}</span>
                {customer.phone && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={`tel:${customer.phone}`}
                      className="inline-flex items-center gap-1 text-teal-800 hover:underline font-mono tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {customer.phone}
                    </a>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                onEditCustomer({
                  customerId: customer.customerId,
                  name: customer.name,
                  phone: customer.phone,
                  createdAt: customer.createdAt,
                })
              }
              aria-label="কাস্টমারের তথ্য এডিট করুন"
              title="কাস্টমারের তথ্য এডিট করুন"
              className="min-h-[44px] px-2.5 inline-flex items-center gap-1 rounded-xl text-xs font-medium text-teal-800 hover:bg-teal-50 transition-colors shrink-0 whitespace-nowrap"
            >
              <Pencil className="w-4 h-4" />
              <span>এডিট</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteCustomer((prev) => !prev)}
              aria-label="কাস্টমার মুছুন"
              title="কাস্টমার মুছুন"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-red-700 hover:bg-red-50 transition-colors shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {confirmDeleteCustomer && (
          <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm text-red-900">
              এই কাস্টমার এবং তাঁর সকল লেনদেন মুছে ফেলতে চান?
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteCustomer(false)}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-white border border-zinc-300 text-xs font-medium text-zinc-700"
              >
                না
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteCustomer(false);
                  onDeleteCustomer(customer.customerId);
                }}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-red-700 text-xs font-semibold text-white hover:bg-red-800"
              >
                হ্যাঁ, মুছুন
              </button>
            </div>
          </div>
        )}

        {/* Balance Metrics */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3 pt-4 border-t border-zinc-100">
          <div>
            <p className="text-xs text-zinc-500">মোট বাকি</p>
            <p className="mt-0.5 text-sm sm:text-base font-bold text-zinc-900 tabular-nums">
              {formatTaka(customer.totalDue)}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">মোট জমা</p>
            <p className="mt-0.5 text-sm sm:text-base font-bold text-emerald-700 tabular-nums">
              {formatTaka(customer.totalPaid)}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500">
              {customer.netBalance > 0
                ? 'বর্তমান বাকি'
                : customer.netBalance < 0
                  ? 'অগ্রিম জমা'
                  : 'হিসাব পরিশোধ'}
            </p>
            <p
              className={`mt-0.5 text-sm sm:text-base font-bold tabular-nums ${
                customer.netBalance > 0
                  ? 'text-red-700'
                  : customer.netBalance < 0
                    ? 'text-teal-700'
                    : 'text-emerald-700'
              }`}
            >
              {formatTaka(Math.abs(customer.netBalance))}
            </p>
          </div>
        </div>

        {/* Quick Due / Paid Action Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onAddTransaction(customer.customerId, 'DUE')}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowUpRight className="w-4 h-4 shrink-0" />
            <span>বাকি নিলো</span>
          </button>
          <button
            type="button"
            onClick={() => onAddTransaction(customer.customerId, 'PAID')}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowDownLeft className="w-4 h-4 shrink-0" />
            <span>টাকা দিলো</span>
          </button>
        </div>
      </div>

      {/* Transaction History */}
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-zinc-900">
            লেনদেনের বিবরণ ({toBengaliNumber(customerTransactions.length)}টি)
          </h3>
        </div>

        {customerTransactions.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">
            এই কাস্টমারের এখনো কোনো বাকি বা জমার হিসাব লেখা হয়নি।
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {customerTransactions.map((tx) => {
              const isDue = tx.type === 'DUE';
              const isConfirming = confirmDeleteTxId === tx.entryId;
              return (
                <li key={tx.entryId} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-zinc-900 break-words">
                        {tx.note || (isDue ? 'দোকানের বাকি' : 'নগদ জমা')}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
                        <span className={isDue ? 'text-red-700 font-medium' : 'text-emerald-700 font-medium'}>
                          {isDue ? 'বাকি নিলো' : 'টাকা দিলো'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatOptionalDate(tx.date)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`text-sm sm:text-base font-bold tabular-nums mr-1 ${
                          isDue ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {isDue ? '+' : '-'}
                        {formatTaka(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditTransaction(tx)}
                        aria-label="এন্ট্রি এডিট করুন"
                        title="এন্ট্রি এডিট করুন"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-teal-800 hover:bg-teal-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteTxId(isConfirming ? null : tx.entryId)
                        }
                        aria-label="এন্ট্রি মুছুন"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isConfirming && (
                    <div className="mt-2 flex items-center justify-end gap-2 text-xs">
                      <span className="text-zinc-600">এই এন্ট্রিটি মুছবেন?</span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTxId(null)}
                        className="px-2.5 py-1 rounded-md border border-zinc-300 bg-white text-zinc-700"
                      >
                        না
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteTxId(null);
                          onDeleteTransaction(tx.entryId);
                        }}
                        className="px-2.5 py-1 rounded-md bg-red-700 text-white font-medium"
                      >
                        মুছুন
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
