import { useState } from 'react';
import { User } from 'firebase/auth';
import { CloudUpload, Database, LogIn, LogOut, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { toBengaliNumber } from '../utils/formatters';

interface SettingsFirebaseViewProps {
  user: User | null;
  isLoggingIn: boolean;
  isSyncing: boolean;
  localCustomerCount: number;
  localTransactionCount: number;
  onGoogleLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  onSyncLocalToFirebase: () => Promise<void>;
  onResetDemoData: () => void;
  onClearAllData: () => void;
}

export function SettingsFirebaseView({
  user,
  isLoggingIn,
  isSyncing,
  localCustomerCount,
  localTransactionCount,
  onGoogleLogin,
  onLogout,
  onSyncLocalToFirebase,
  onResetDemoData,
  onClearAllData,
}: SettingsFirebaseViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Firebase Auth & Cloud Sync Card */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-zinc-900">
              Firebase ক্লাউড ডেটাবেস সংযোগ
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              বর্তমান অবস্থা:{' '}
              <span className={user ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                {user
                  ? 'Firebase Firestore লাইভ সংযুক্ত'
                  : 'লোকাল স্টোরেজ মোড (লগইন করা হয়নি)'}
              </span>
            </p>
          </div>
          <Database className="w-5 h-5 text-teal-700 shrink-0" />
        </div>

        {user ? (
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                <p className="text-sm font-bold text-zinc-900 truncate">
                  {user.displayName || 'দোকানদার অ্যাকাউন্ট'}
                </p>
              </div>
              <p className="mt-0.5 text-xs sm:text-sm text-zinc-600 font-mono truncate">
                {user.email}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                আপনার সব কাস্টমার ও বাকি-জমার হিসাব রিয়েল-টাইমে Firebase Firestore-এ সংরক্ষিত হচ্ছে।
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {(localCustomerCount > 0 || localTransactionCount > 0) && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={onSyncLocalToFirebase}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-900 text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>
                    {isSyncing
                      ? 'আপলোড হচ্ছে...'
                      : `লোকাল ডেটা Firebase-এ পাঠান (${toBengaliNumber(localCustomerCount)} জন)`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onLogout}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-800 text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4" />
                <span>লগআউট</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200 space-y-3">
            <p className="text-sm text-zinc-800 leading-relaxed">
              Google অ্যাকাউন্ট দিয়ে লগইন করলে মোল্লা ভ্যারাইটিজ ষ্টোরের সব হিসাব সরাসরি{' '}
              <strong>Firebase Firestore</strong> ক্লাউড ডেটাবেসে সেভ হবে—ফলে যেকোনো মোবাইল বা
              কম্পিউটার থেকে একসাথে লাইভ হিসাব দেখতে ও এডিট করতে পারবেন।
            </p>
            <button
              type="button"
              disabled={isLoggingIn}
              onClick={onGoogleLogin}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>{isLoggingIn ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন করুন'}</span>
            </button>
          </div>
        )}
      </section>

      {/* Local Storage / Offline Fallback Info & Controls */}
      {!user && (
        <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-bold text-zinc-900">লোকাল স্টোরেজ ও নমুনা ডেটা (অফলাইন মোড)</h3>
          <p className="mt-1 text-sm text-zinc-600">
            লগইন না করা অবস্থায় আপনার ডিভাইসের ব্রাউজারে{' '}
            {toBengaliNumber(localCustomerCount)} জন কাস্টমার ও{' '}
            {toBengaliNumber(localTransactionCount)}টি লেনদেন সংরক্ষিত আছে।
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onResetDemoData}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-sm font-medium text-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>নমুনা ডেটা লোড করুন</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmClear((v) => !v)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-sm font-medium text-red-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>সব লোকাল ডেটা মুছুন</span>
            </button>
          </div>

          {confirmClear && (
            <div className="mt-3 p-3.5 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-red-900">
                আপনি কি নিশ্চিত? ডিভাইসের লোকাল স্টোরেজ থেকে সব কাস্টমার ও লেনদেন মুছে যাবে।
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-xs font-medium text-zinc-700"
                >
                  বাতিল
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClear(false);
                    onClearAllData();
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold"
                >
                  হ্যাঁ, সব মুছুন
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
