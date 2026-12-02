import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Transaction } from '../types';
import { formatOptionalDate, formatTaka, toBengaliNumber } from '../utils/formatters';

interface AllTransactionsViewProps {
  transactions: Transaction[];
  onOpenCustomer: (customerId: string) => void;
  onAddNewEntry: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (entryId: string) => void;
}

export function AllTransactionsView({
  transactions,
  onOpenCustomer,
  onAddNewEntry,
  onEditTransaction,
  onDeleteTransaction,
}: AllTransactionsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'DUE' | 'PAID'>('ALL');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (!q) return true;
      return (
        tx.customerName.toLowerCase().includes(q) ||
        tx.customerId.toLowerCase().includes(q) ||
        tx.note.toLowerCase().includes(q)
      );
    });
  }, [transactions, searchQuery, typeFilter]);

  const totalDue = filtered
    .filter((t) => t.type === 'DUE')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalPaid = filtered
    .filter((t) => t.type === 'PAID')
    .reduce((acc, t) => acc + t.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-zinc-900">সকল লেনদেনের খাতা</h2>
          <p className="text-xs sm:text-sm text-zinc-500">
            মোট {toBengaliNumber(filtered.length)}টি এন্ট্রি · বাকি {formatTaka(totalDue)} · আদায়{' '}
            {formatTaka(totalPaid)}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddNewEntry}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন লেনদেন</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="কাস্টমার, আইডি বা বিবরণ (যেমন: চা) লিখে খুঁজুন..."
            className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-white border border-zinc-300 rounded-xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setTypeFilter('ALL')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === 'ALL' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
            }`}
          >
            সবগুলো
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('DUE')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === 'DUE' ? 'bg-white text-red-700 shadow-xs' : 'text-zinc-600'
            }`}
          >
            বাকি নিলো
          </button>
          <button
            type="button"
            onClick={() => setTypeFilter('PAID')}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === 'PAID' ? 'bg-white text-emerald-700 shadow-xs' : 'text-zinc-600'
            }`}
          >
            টাকা দিলো
          </button>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-500">
            কোনো লেনদেন পাওয়া যায়নি।
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {filtered.map((tx) => {
              const isDue = tx.type === 'DUE';
              return (
                <li key={tx.entryId} className="p-4 hover:bg-zinc-50/70 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenCustomer(tx.customerId)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-1.5">
                        {isDue ? (
                          <ArrowUpRight className="w-4 h-4 text-red-700 shrink-0" />
                        ) : (
                          <ArrowDownLeft className="w-4 h-4 text-emerald-700 shrink-0" />
                        )}
                        <span className="text-sm font-semibold text-zinc-900 truncate">
                          {tx.customerName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-zinc-700 break-words">{tx.note}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
                        <span className={isDue ? 'text-red-700 font-medium' : 'text-emerald-700 font-medium'}>
                          {isDue ? 'বাকি নিলো' : 'টাকা দিলো'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{tx.customerId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatOptionalDate(tx.date)}</span>
                      </div>
                    </button>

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
                        aria-label="এডিট করুন"
                        title="এডিট করুন"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-teal-800 hover:bg-teal-50"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmId(confirmId === tx.entryId ? null : tx.entryId)
                        }
                        aria-label="মুছুন"
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {confirmId === tx.entryId && (
                    <div className="mt-2 flex items-center justify-end gap-2 text-xs">
                      <span className="text-zinc-600">মুছে ফেলবেন?</span>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="px-2.5 py-1 rounded-md border border-zinc-300 bg-white text-zinc-700"
                      >
                        না
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmId(null);
                          onDeleteTransaction(tx.entryId);
                        }}
                        className="px-2.5 py-1 rounded-md bg-red-700 text-white font-medium"
                      >
                        হ্যাঁ, মুছুন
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
