import { Mic, MicOff } from 'lucide-react';

interface VoiceInputButtonProps {
  isListening: boolean;
  isSupported: boolean;
  onClick: () => void;
  label?: string;
}

export function VoiceInputButton({
  isListening,
  isSupported,
  onClick,
  label = 'বাংলায় বলুন',
}: VoiceInputButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isListening ? 'ভয়েস টাইপিং বন্ধ করুন' : label}
      title={
        !isSupported
          ? 'আপনার ব্রাউজারে ভয়েস টাইপিং সাপোর্ট নেই (ক্লিক করলে বিস্তারিত দেখাবে)'
          : isListening
            ? 'শুনছি... বন্ধ করতে ক্লিক করুন'
            : label
      }
      className={`min-h-[44px] min-w-[44px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors shrink-0 whitespace-nowrap ${
        isListening
          ? 'bg-red-600 text-white border-red-600 hover:bg-red-700'
          : isSupported
            ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
            : 'bg-zinc-100 text-zinc-600 border-zinc-200 hover:bg-zinc-200'
      }`}
    >
      {isListening ? (
        <>
          <MicOff className="w-4 h-4 shrink-0" />
          <span>শুনছি...</span>
        </>
      ) : (
        <>
          <Mic className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">ভয়েস</span>
        </>
      )}
    </button>
  );
}
