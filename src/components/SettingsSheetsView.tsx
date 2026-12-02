import React, { useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Database,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { GOOGLE_APPS_SCRIPT_CODE } from '../utils/appsScriptTemplate';

interface SettingsSheetsViewProps {
  webAppUrl: string;
  lastSyncedAt: string;
  isSyncing: boolean;
  onSaveWebAppUrl: (url: string) => Promise<boolean>;
  onPullFromSheet: () => Promise<void>;
  onPushLocalToSheet: () => Promise<void>;
  onResetDemoData: () => void;
  onClearAllData: () => void;
}

export function SettingsSheetsView({
  webAppUrl,
  lastSyncedAt,
  isSyncing,
  onSaveWebAppUrl,
  onPullFromSheet,
  onPushLocalToSheet,
  onResetDemoData,
  onClearAllData,
}: SettingsSheetsViewProps) {
  const [urlInput, setUrlInput] = useState(webAppUrl);
  const [copied, setCopied] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const isConnected = Boolean(webAppUrl.trim());

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveWebAppUrl(urlInput.trim());
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Web App URL Configuration */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-zinc-900">
              Google Sheets সংযোগ সেটিংস
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              বর্তমান অবস্থা:{' '}
              <span className={isConnected ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                {isConnected ? 'Google Sheets সংযুক্ত' : 'লোকাল স্টোরেজ মোড (অফলাইন/টেস্টিং)'}
              </span>
              {lastSyncedAt && (
                <span className="text-zinc-500"> · সর্বশেষ সিঙ্ক: {lastSyncedAt}</span>
              )}
            </p>
          </div>
          <Database className="w-5 h-5 text-teal-700 shrink-0" />
        </div>

        <form onSubmit={handleSaveSubmit} className="space-y-3">
          <div>
            <label htmlFor="webapp-url" className="block text-sm font-medium text-zinc-800 mb-1.5">
              Google Apps Script Web App URL
            </label>
            <input
              id="webapp-url"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-white border border-zinc-300 rounded-xl text-sm font-mono text-zinc-900 placeholder:text-zinc-400 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={isSyncing}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isSyncing ? 'যাচাই হচ্ছে...' : 'URL সেভ ও পরীক্ষা করুন'}
            </button>

            {isConnected && (
              <>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={onPullFromSheet}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-sm font-medium text-zinc-800 inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>শিট থেকে ডেটা আনুন</span>
                </button>

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={onPushLocalToSheet}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-sm font-medium text-teal-900 inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>লোকাল ডেটা শিটে পাঠান</span>
                </button>
              </>
            )}
          </div>
        </form>
      </section>

      {/* Google Sheets Tab Schema & Setup Steps */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-zinc-900">
            Google Sheets কাঠামো ও সেটআপ নির্দেশিকা
          </h3>
          <p className="mt-1 text-sm text-zinc-600">
            আপনার Google Sheet-এ নিচের দুটি ট্যাব থাকবে (Apps Script রান করলে অটোমেটিক তৈরিও হয়ে যাবে):
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200">
            <p className="text-sm font-bold text-zinc-900">১. Customers শিট</p>
            <p className="mt-1.5 text-xs font-mono text-zinc-700 break-words">
              customerId | name | phone | createdAt
            </p>
          </div>
          <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200">
            <p className="text-sm font-bold text-zinc-900">২. Transactions শিট</p>
            <p className="mt-1.5 text-xs font-mono text-zinc-700 break-words">
              entryId | customerId | customerName | type | amount | note | date
            </p>
          </div>
        </div>

        <ol className="list-decimal list-inside space-y-2 text-sm text-zinc-700 leading-relaxed">
          <li>
            Google Drive-এ একটি নতুন <strong>Google Sheet</strong> তৈরি করুন (যেমন: মোল্লা ভ্যারাইটিজ ষ্টোর খাতা)।
          </li>
          <li>
            মেনু থেকে <strong>Extensions &rarr; Apps Script</strong> এ ক্লিক করুন।
          </li>
          <li>
            নিচের <strong>Google Apps Script (doGet ও doPost)</strong> কোডটি কপি করে আগের সব কোড মুছে পেস্ট করুন এবং সেভ করুন।
          </li>
          <li>
            উপরের ডানদিকে <strong>Deploy &rarr; New deployment</strong>-এ ক্লিক করে <strong>Web app</strong> নির্বাচন করুন।
          </li>
          <li>
            <em>Execute as:</em> <strong>Me</strong> এবং <em>Who has access:</em> <strong>Anyone</strong> সেট করে Deploy করুন।
          </li>
          <li>
            পাওয়া <strong>Web app URL</strong>-টি উপরের ঘরে বসিয়ে &ldquo;URL সেভ ও পরীক্ষা করুন&rdquo; বাটনে চাপুন।
          </li>
        </ol>

        <div className="pt-2 border-t border-zinc-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <button
              type="button"
              onClick={() => setShowScript((s) => !s)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-sm font-medium text-zinc-800 whitespace-nowrap shrink-0"
            >
              {showScript ? 'Apps Script কোড লুকান' : 'Apps Script কোড দেখুন'}
            </button>

            <button
              type="button"
              onClick={handleCopyScript}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'কোড কপি হয়েছে' : 'Apps Script কোড কপি করুন'}</span>
            </button>
          </div>

          {showScript && (
            <pre className="p-4 rounded-xl bg-zinc-950 text-zinc-100 text-xs font-mono overflow-x-auto max-h-96 leading-relaxed">
              <code>{GOOGLE_APPS_SCRIPT_CODE}</code>
            </pre>
          )}
        </div>
      </section>

      {/* Local Fallback Controls */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
        <h3 className="text-base font-bold text-zinc-900">লোকাল স্টোরেজ ও ডেমো ডেটা ব্যবস্থাপনা</h3>
        <p className="mt-1 text-sm text-zinc-600">
          Google Sheets সংযোগ না থাকলেও সব হিসাব আপনার ডিভাইসের ব্রাউজারে নিরাপদে সেভ থাকে।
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
    </div>
  );
}
