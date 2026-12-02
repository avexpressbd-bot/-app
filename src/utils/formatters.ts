const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const ENGLISH_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function toBengaliNumber(input: string | number): string {
  return String(input).replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

export function toEnglishDigits(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => {
    const idx = BENGALI_DIGITS.indexOf(ch);
    return idx >= 0 ? ENGLISH_DIGITS[idx] : ch;
  });
}

export function formatTaka(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const absFormatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(Math.abs(safe));
  const prefix = safe < 0 ? '-৳ ' : '৳ ';
  return `${prefix}${toBengaliNumber(absFormatted)}`;
}

export function formatOptionalDate(dateStr?: string): string {
  if (!dateStr || !dateStr.trim()) {
    return 'তারিখ ছাড়া';
  }
  const trimmed = dateStr.trim();
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return toBengaliNumber(trimmed);
  }
  const months = [
    'জানুয়ারি',
    'ফেব্রুয়ারি',
    'মার্চ',
    'এপ্রিল',
    'মে',
    'জুন',
    'জুলাই',
    'আগস্ট',
    'সেপ্টেম্বর',
    'অক্টোবর',
    'নভেম্বর',
    'ডিসেম্বর',
  ];
  const day = toBengaliNumber(parsed.getDate());
  const month = months[parsed.getMonth()];
  const year = toBengaliNumber(parsed.getFullYear());
  return `${day} ${month}, ${year}`;
}

export function buildSuggestedCustomerId(name: string, phone: string): string {
  const cleanName = name.trim().replace(/\s+/g, '-');
  const cleanPhone = toEnglishDigits(phone).replace(/[^0-9+]/g, '').trim();
  if (cleanName && cleanPhone) {
    return `${cleanName}-${cleanPhone}`;
  }
  if (cleanName) {
    return cleanName;
  }
  return cleanPhone;
}

export function getTodayInputValue(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
