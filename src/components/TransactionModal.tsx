import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Calendar, Check, X } from 'lucide-react';
import { Customer, Transaction, TransactionType } from '../types';
import { getTodayInputValue, toBengaliNumber, toEnglishDigits } from '../utils/formatters';
import { useBengaliVoice } from '../hooks/useBengaliVoice';
import { VoiceInputButton } from './VoiceInputButton';

interface TransactionModalProps {
  isOpen: boolean;
  customers: Customer[];
  initialCustomerId?: string;
  initialType?: TransactionType;
  editingTransaction?: Transaction | null;
  onClose: () => void;
  onSaveTransaction: (tx: Transaction) => Promise<void> | void;
  onUpdateTransaction?: (tx: Transaction) => Promise<void> | void;
}

const QUICK_AMOUNTS = [10, 20, 50, 100, 200, 500];
const DUE_PRESETS = ['চা', 'দুধ চা', 'বিস্কুট', 'চা ও বিস্কুট', 'সিগারেট', 'পান-সুপারি', 'নাস্তা'];
const PAID_PRESETS = ['নগদ জমা', 'বিকাশ পেমেন্ট', 'আংশিক পরিশোধ', 'পুরো টাকা পরিশোধ'];

export function TransactionModal({
  isOpen,
  customers,
  initialCustomerId,
  initialType = 'DUE',
  editingTransaction = null,
  onClose,
  onSaveTransaction,
  onUpdateTransaction,
}: TransactionModalProps) {
  const [selectedCustomerId, setSelectedCustomerId] = useState(initialCustomerId || '');
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountInput, setAmountInput] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(''); // Optional! Empty by default
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { isSupported, listeningField, voiceNotice, startListening, clearNotice } =
    useBengaliVoice();

  const isEditMode = Boolean(editingTransaction);

  useEffect(() => {
    if (isOpen) {
      if (editingTransaction) {
        setSelectedCustomerId(editingTransaction.customerId);
        setType(editingTransaction.type);
        setAmountInput(String(editingTransaction.amount));
        setNote(editingTransaction.note);
        setDate(editingTransaction.date || '');
      } else {
        setSelectedCustomerId(initialCustomerId || customers[0]?.customerId || '');
        setType(initialType);
        setAmountInput('');
        setNote('');
        setDate('');
      }
      setFormError(null);
      clearNotice();
    }
  }, [isOpen, editingTransaction, initialCustomerId, initialType, customers, clearNotice]);

  if (!isOpen) return null;

  const selectedCustomer = customers.find((c) => c.customerId === selectedCustomerId);
  const presets = type === 'DUE' ? DUE_PRESETS : PAID_PRESETS;

  const handleQuickAmount = (val: number) => {
    const current = Number(toEnglishDigits(amountInput)) || 0;
    setAmountInput(String(current + val));
  };

  const handlePresetNote = (item: string) => {
    setNote((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return item;
      if (trimmed.includes(item)) return trimmed;
      return `${trimmed}, ${item}`;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedCustomer) {
      setFormError('অনুগ্রহ করে একজন কাস্টমার নির্বাচন করুন।');
      return;
    }

    const numericAmount = Number(toEnglishDigits(amountInput).replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError('অনুগ্রহ করে সঠিক টাকার পরিমাণ লিখুন।');
      return;
    }

    const trimmedNote = note.trim() || (type === 'DUE' ? 'দোকানের বাকি' : 'নগদ জমা');

    setIsSubmitting(true);
    try {
      if (editingTransaction && onUpdateTransaction) {
        await onUpdateTransaction({
          entryId: editingTransaction.entryId,
          customerDocId: selectedCustomer.docId || editingTransaction.customerDocId,
          customerId: selectedCustomer.customerId,
          customerName: selectedCustomer.name,
          type,
          amount: numericAmount,
          note: trimmedNote,
          date: date.trim(),
        });
      } else {
        await onSaveTransaction({
          entryId: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          customerDocId: selectedCustomer.docId,
          customerId: selectedCustomer.customerId,
          customerName: selectedCustomer.name,
          type,
          amount: numericAmount,
          note: trimmedNote,
          date: date.trim(), // Empty string if shopkeeper leaves date blank
        });
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'হিসাব সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-tx-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-zinc-200 p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="w-10 h-1.5 bg-zinc-300 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 id="modal-tx-title" className="text-lg font-bold text-zinc-900">
            {isEditMode ? 'লেনদেন এডিট করুন' : 'নতুন লেনদেন লিখুন'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Type Selector */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => setType('DUE')}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              type === 'DUE'
                ? 'bg-red-700 text-white shadow-xs'
                : 'text-zinc-700 hover:text-zinc-900'
            }`}
          >
            <ArrowUpRight className="w-4 h-4 shrink-0" />
            <span>বাকি নিলো</span>
          </button>
          <button
            type="button"
            onClick={() => setType('PAID')}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              type === 'PAID'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'text-zinc-700 hover:text-zinc-900'
            }`}
          >
            <ArrowDownLeft className="w-4 h-4 shrink-0" />
            <span>টাকা দিলো</span>
          </button>
        </div>

        {customers.length === 0 ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
            লেনদেন লেখার আগে অনুগ্রহ করে কমপক্ষে একজন কাস্টমার যুক্ত করুন।
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Customer Select */}
            <div>
              <label
                htmlFor="tx-customer"
                className="block text-sm font-medium text-zinc-800 mb-1.5"
              >
                কাস্টমার নির্বাচন করুন <span className="text-red-600">*</span>
              </label>
              <select
                id="tx-customer"
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-base text-zinc-900 focus:border-teal-700 focus:outline-none"
              >
                {customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.name} ({c.customerId})
                  </option>
                ))}
              </select>
            </div>

            {/* Amount Input */}
            <div>
              <label htmlFor="tx-amount" className="block text-sm font-medium text-zinc-800 mb-1.5">
                টাকার পরিমাণ (৳) <span className="text-red-600">*</span>
              </label>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="যেমন: ৫০ বা 50"
                className="w-full min-h-[48px] px-4 py-2.5 bg-white border border-zinc-300 rounded-xl text-xl font-bold text-zinc-900 tabular-nums placeholder:text-zinc-400 placeholder:font-normal placeholder:text-base focus:border-teal-700 focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleQuickAmount(amt)}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-xs font-semibold text-zinc-800 tabular-nums whitespace-nowrap shrink-0"
                  >
                    +৳ {toBengaliNumber(amt)}
                  </button>
                ))}
                {amountInput && (
                  <button
                    type="button"
                    onClick={() => setAmountInput('')}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 whitespace-nowrap shrink-0"
                  >
                    মুছুন
                  </button>
                )}
              </div>
            </div>

            {/* Note / Description with Bengali Voice Typing */}
            <div>
              <label htmlFor="tx-note" className="block text-sm font-medium text-zinc-800 mb-1.5">
                বিবরণ / নোট (যেমন: চা, বিস্কুট, নগদ জমা)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="tx-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={type === 'DUE' ? 'যেমন: ২ কাপ দুধ চা ও বিস্কুট' : 'যেমন: নগদ জমা'}
                  className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-base text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
                />
                <VoiceInputButton
                  isSupported={isSupported}
                  isListening={listeningField === 'note'}
                  label="ভয়েসে বিবরণ বা নোট বলুন"
                  onClick={() =>
                    startListening('note', (spoken) => {
                      setNote((prev) => (prev ? `${prev} ${spoken}` : spoken));
                    })
                  }
                />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {presets.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handlePresetNote(item)}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-900 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Date Field */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="tx-date" className="block text-sm font-medium text-zinc-800">
                  তারিখ <span className="text-xs font-normal text-zinc-500">(ঐচ্ছিক — না দিলেও হবে)</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDate(getTodayInputValue())}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 py-1 px-2 rounded-lg hover:bg-teal-50 whitespace-nowrap shrink-0"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    আজকের তারিখ
                  </button>
                  {date && (
                    <button
                      type="button"
                      onClick={() => setDate('')}
                      className="text-xs font-medium text-zinc-500 hover:text-zinc-900 py-1 px-2 rounded-lg hover:bg-zinc-100 whitespace-nowrap shrink-0"
                    >
                      বাদ দিন
                    </button>
                  )}
                </div>
              </div>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-sm text-zinc-900 focus:border-teal-700 focus:outline-none"
              />
            </div>

            {voiceNotice && (
              <div
                role="status"
                className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900"
              >
                {voiceNotice}
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`min-h-[48px] flex-1 px-6 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
                  type === 'DUE'
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'সেভ হচ্ছে...'
                    : isEditMode
                      ? 'আপডেট সেভ করুন'
                      : type === 'DUE'
                        ? 'বাকি সেভ করুন'
                        : 'জমা সেভ করুন'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
