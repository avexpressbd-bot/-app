import { formatTaka, toBengaliNumber } from '../utils/formatters';

interface SummaryStripProps {
  totalNetDue: number;
  totalDueGiven: number;
  totalPaidReceived: number;
  totalCustomers: number;
  customersWithDueCount: number;
}

export function SummaryStrip({
  totalNetDue,
  totalDueGiven,
  totalPaidReceived,
  totalCustomers,
  customersWithDueCount,
}: SummaryStripProps) {
  return (
    <section aria-label="দোকানের সারসংক্ষেপ" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
        <p className="text-xs sm:text-sm font-medium text-zinc-600">দোকানের মোট পাওনা</p>
        <p
          className={`mt-1.5 text-xl sm:text-2xl font-bold tabular-nums tracking-tight ${
            totalNetDue > 0 ? 'text-red-700' : 'text-emerald-700'
          }`}
        >
          {formatTaka(totalNetDue)}
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          {totalNetDue > 0 ? 'বাকি আদায়যোগ্য' : 'কোনো বাকি নেই'}
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
        <p className="text-xs sm:text-sm font-medium text-zinc-600">মোট বাকি দেওয়া</p>
        <p className="mt-1.5 text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums tracking-tight">
          {formatTaka(totalDueGiven)}
        </p>
        <p className="mt-1 text-xs text-zinc-500">সর্বমোট বাকি খাতা</p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
        <p className="text-xs sm:text-sm font-medium text-zinc-600">মোট টাকা আদায়</p>
        <p className="mt-1.5 text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums tracking-tight">
          {formatTaka(totalPaidReceived)}
        </p>
        <p className="mt-1 text-xs text-zinc-500">মোট নগদ জমা</p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5">
        <p className="text-xs sm:text-sm font-medium text-zinc-600">মোট কাস্টমার</p>
        <p className="mt-1.5 text-xl sm:text-2xl font-bold text-zinc-900 tabular-nums tracking-tight">
          {toBengaliNumber(totalCustomers)} জন
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          বাকি আছে {toBengaliNumber(customersWithDueCount)} জনের
        </p>
      </div>
    </section>
  );
}
