import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, UserPlus, X } from 'lucide-react';
import { Customer } from '../types';
import { buildSuggestedCustomerId } from '../utils/formatters';
import { useBengaliVoice } from '../hooks/useBengaliVoice';
import { VoiceInputButton } from './VoiceInputButton';

interface CustomerModalProps {
  isOpen: boolean;
  isInline?: boolean;
  existingCustomers: Customer[];
  editingCustomer?: Customer | null;
  onClose?: () => void;
  onSaveCustomer: (customer: Customer) => Promise<void> | void;
  onUpdateCustomer?: (oldCustomerId: string, customer: Customer) => Promise<void> | void;
}

export function CustomerModal({
  isOpen,
  isInline = false,
  existingCustomers,
  editingCustomer = null,
  onClose,
  onSaveCustomer,
  onUpdateCustomer,
}: CustomerModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [isCustomIdEdited, setIsCustomIdEdited] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { isSupported, listeningField, voiceNotice, startListening, clearNotice } =
    useBengaliVoice();

  const isEditMode = Boolean(editingCustomer);

  useEffect(() => {
    if (!isEditMode && !isCustomIdEdited) {
      setCustomerId(buildSuggestedCustomerId(name, phone));
    }
  }, [name, phone, isCustomIdEdited, isEditMode]);

  useEffect(() => {
    if (isOpen) {
      if (editingCustomer) {
        setName(editingCustomer.name);
        setPhone(editingCustomer.phone);
        setCustomerId(editingCustomer.customerId);
        setIsCustomIdEdited(true);
      } else {
        setName('');
        setPhone('');
        setCustomerId('');
        setIsCustomIdEdited(false);
      }
      setFormError(null);
      clearNotice();
    }
  }, [isOpen, editingCustomer, clearNotice]);

  if (!isOpen) return null;

  const handleResetAutoId = () => {
    setIsCustomIdEdited(false);
    setCustomerId(buildSuggestedCustomerId(name, phone));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedId = customerId.trim();

    if (!trimmedName) {
      setFormError('অনুগ্রহ করে কাস্টমারের নাম লিখুন।');
      return;
    }
    if (!trimmedId) {
      setFormError('অনুগ্রহ করে কাস্টমার আইডি দিন (অথবা নাম ও মোবাইল লিখুন)।');
      return;
    }

    const duplicate = existingCustomers.some(
      (c) =>
        c.customerId.toLowerCase() === trimmedId.toLowerCase() &&
        (!editingCustomer ||
          c.customerId.toLowerCase() !== editingCustomer.customerId.toLowerCase())
    );
    if (duplicate) {
      setFormError(`"${trimmedId}" আইডিটি ইতিমধ্যে রয়েছে। অনুগ্রহ করে ভিন্ন আইডি দিন।`);
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCustomer && onUpdateCustomer) {
        await onUpdateCustomer(editingCustomer.customerId, {
          docId: editingCustomer.docId,
          customerId: trimmedId,
          name: trimmedName,
          phone: trimmedPhone,
          createdAt: editingCustomer.createdAt || new Date().toISOString(),
        });
      } else {
        await onSaveCustomer({
          customerId: trimmedId,
          name: trimmedName,
          phone: trimmedPhone,
          createdAt: new Date().toISOString(),
        });
        setName('');
        setPhone('');
        setCustomerId('');
        setIsCustomIdEdited(false);
      }
      onClose?.();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isEditMode
            ? 'কাস্টমারের তথ্য আপডেট করতে সমস্যা হয়েছে।'
            : 'কাস্টমার যোগ করতে সমস্যা হয়েছে।'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="customer-name" className="block text-sm font-medium text-zinc-800 mb-1.5">
          কাস্টমারের নাম <span className="text-red-600">*</span>
        </label>
        <div className="flex items-center gap-2">
          <input
            id="customer-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="যেমন: মোঃ রহিম মিয়া"
            className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-base text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
          />
          <VoiceInputButton
            isSupported={isSupported}
            isListening={listeningField === 'name'}
            label="ভয়েসে কাস্টমারের নাম বলুন"
            onClick={() =>
              startListening('name', (spoken) => {
                setName((prev) => (prev ? `${prev} ${spoken}` : spoken));
              })
            }
          />
        </div>
      </div>

      <div>
        <label htmlFor="customer-phone" className="block text-sm font-medium text-zinc-800 mb-1.5">
          মোবাইল নম্বর
        </label>
        <input
          id="customer-phone"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="যেমন: 01711000000"
          className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-base text-zinc-900 placeholder:text-zinc-400 font-mono tabular-nums focus:border-teal-700 focus:outline-none"
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label htmlFor="customer-id" className="block text-sm font-medium text-zinc-800">
            কাস্টমার আইডি <span className="text-red-600">*</span>
          </label>
          {isCustomIdEdited && (
            <button
              type="button"
              onClick={handleResetAutoId}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900 py-1 px-2 rounded-lg hover:bg-teal-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              অটো আইডি বসান
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            id="customer-id"
            type="text"
            value={customerId}
            onChange={(e) => {
              setIsCustomIdEdited(true);
              setCustomerId(e.target.value);
            }}
            placeholder="যেমন: রহিম-01711000000"
            className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-base text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
          />
          <VoiceInputButton
            isSupported={isSupported}
            isListening={listeningField === 'customerId'}
            label="ভয়েসে কাস্টমার আইডি বলুন"
            onClick={() =>
              startListening('customerId', (spoken) => {
                setIsCustomIdEdited(true);
                setCustomerId(spoken.replace(/\s+/g, '-'));
              })
            }
          />
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">
          নাম ও মোবাইল লিখলে অটোমেটিক আইডি তৈরি হবে, অথবা আপনি নিজের মতো কাস্টম আইডি লিখতে পারবেন।
        </p>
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

      <div className="flex items-center justify-end gap-3 pt-2">
        {onClose && !isInline && (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0"
          >
            বাতিল করুন
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="min-h-[48px] flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-60 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          {isEditMode ? <Check className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
          <span>
            {isSubmitting
              ? 'সেভ হচ্ছে...'
              : isEditMode
                ? 'পরিবর্তন সেভ করুন'
                : 'কাস্টমার সেভ করুন'}
          </span>
        </button>
      </div>
    </form>
  );

  if (isInline) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 max-w-xl">
        <div className="mb-5">
          <h2 className="text-lg sm:text-xl font-bold text-zinc-900">নতুন কাস্টমার যুক্ত করুন</h2>
          <p className="mt-1 text-sm text-zinc-600">
            কাস্টমারের নাম, মোবাইল নম্বর এবং নিজস্ব কাস্টমার আইডি তৈরি করুন।
          </p>
        </div>
        {formContent}
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-customer-title"
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-zinc-200 p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="w-10 h-1.5 bg-zinc-300 rounded-full mx-auto mb-4 sm:hidden" />
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 id="modal-customer-title" className="text-lg font-bold text-zinc-900">
              {isEditMode ? 'কাস্টমারের তথ্য এডিট করুন' : 'নতুন কাস্টমার যুক্ত করুন'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500">
              {isEditMode
                ? 'নাম, মোবাইল নম্বর বা কাস্টমার আইডি পরিবর্তন করুন'
                : 'নাম ও মোবাইল দিয়ে সহজেই কাস্টমার আইডি তৈরি করুন'}
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        {formContent}
      </div>
    </div>
  );
}
