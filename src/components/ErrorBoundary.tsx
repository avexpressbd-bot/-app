import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function formatErrorMessage(rawMessage: string): string {
  try {
    const parsed = JSON.parse(rawMessage) as { error?: string; operationType?: string };
    if (parsed && parsed.error) {
      if (parsed.error.includes('Missing or insufficient permissions')) {
        return 'Firebase ডেটাবেস অনুমতি পাওয়া যায়নি। অনুগ্রহ করে ভেরিফাইড Google অ্যাকাউন্ট দিয়ে লগইন করে আবার চেষ্টা করুন।';
      }
      return `ডেটাবেস ত্রুটি: ${parsed.error}`;
    }
  } catch {
    // Not a JSON FirestoreErrorInfo string
  }
  return rawMessage || 'অ্যাপ চালু করতে একটি অপ্রত্যাশিত সমস্যা হয়েছে।';
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: formatErrorMessage(error?.message || ''),
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] text-zinc-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-zinc-900">মোল্লা ভ্যারাইটিজ ষ্টোর</h1>
            <p className="text-sm text-red-700">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800"
            >
              পৃষ্ঠা রিলোড করুন
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
