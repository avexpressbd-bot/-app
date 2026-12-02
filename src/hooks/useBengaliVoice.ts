import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionResultEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function useBengaliVoice() {
  const [isSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionConstructor()));
  const [listeningField, setListeningField] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    setListeningField(null);
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const startListening = useCallback(
    (fieldId: string, onTranscript: (text: string) => void) => {
      setVoiceNotice(null);

      if (listeningField === fieldId) {
        stopListening();
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore
        }
        recognitionRef.current = null;
      }

      const SpeechCtor = getSpeechRecognitionConstructor();
      if (!SpeechCtor) {
        setVoiceNotice(
          'দুঃখিত, আপনার ব্রাউজারে বাংলা ভয়েস টাইপিং সাপোর্ট নেই। অনুগ্রহ করে Google Chrome বা Edge ব্যবহার করুন অথবা কী-বোর্ডে লিখুন।'
        );
        return;
      }

      try {
        const recognition = new SpeechCtor();
        recognition.lang = 'bn-BD';
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          setListeningField(fieldId);
          setVoiceNotice(null);
        };

        recognition.onresult = (event: SpeechRecognitionResultEvent) => {
          const transcript = event.results?.[0]?.[0]?.transcript?.trim();
          if (transcript) {
            onTranscript(transcript);
          }
        };

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setVoiceNotice(
              'মাইক্রোফোন ব্যবহারের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস থেকে মাইক্রোফোন চালু করুন।'
            );
          } else if (event.error === 'no-speech') {
            setVoiceNotice('কোনো কথা শোনা যায়নি। মাইক্রোফোনের কাছে পরিষ্কারভাবে আবার বলুন।');
          } else if (event.error === 'network') {
            setVoiceNotice('ভয়েস টাইপিংয়ের জন্য ইন্টারনেট সংযোগ প্রয়োজন।');
          } else if (event.error !== 'aborted') {
            setVoiceNotice('ভয়েস টাইপিংয়ে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন বা টাইপ করুন।');
          }
          setListeningField(null);
        };

        recognition.onend = () => {
          setListeningField(null);
          recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch {
        setVoiceNotice('ভয়েস টাইপিং চালু করা যায়নি। অনুগ্রহ করে হাতে লিখে ইনপুট দিন।');
        setListeningField(null);
      }
    },
    [listeningField, stopListening]
  );

  const clearNotice = useCallback(() => {
    setVoiceNotice(null);
  }, []);

  return {
    isSupported,
    listeningField,
    voiceNotice,
    startListening,
    stopListening,
    clearNotice,
  };
}
