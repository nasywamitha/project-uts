'use client';

import { Calendar, ChevronLeft, ChevronRight, Download, RefreshCw } from 'lucide-react';

export interface UsageHeaderProps {
  onExport?: () => void;
  canExport?: boolean;
  month?: string;
  onMonthChange?: (month: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

function formatMonthLabel(monthStr?: string): string {
  if (monthStr && /^\d{4}-\d{2}$/.test(monthStr)) {
    const [year, m] = monthStr.split('-').map(Number);
    const date = new Date(Date.UTC(year, (m || 1) - 1, 1));
    return date.toLocaleDateString('id-ID', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  return new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
}

function shiftMonth(monthStr: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthStr);
  const now = new Date();
  const baseYear = match ? Number(match[1]) : now.getUTCFullYear();
  const baseMonthIndex = match ? Number(match[2]) - 1 : now.getUTCMonth();

  const d = new Date(Date.UTC(baseYear, baseMonthIndex + deltaMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export default function UsageHeader({
  onExport,
  canExport = false,
  month,
  onMonthChange,
  onRefresh,
  isRefreshing = false,
}: UsageHeaderProps) {
  const fallbackMonth = new Date().toISOString().slice(0, 7);
  const currentMonth =
    month && /^\d{4}-\d{2}$/.test(month) ? month : fallbackMonth;
  const monthLabel = formatMonthLabel(currentMonth);

  return (
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Statistik Penggunaan Fitur
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Lihat seberapa sering fitur aplikasi digunakan oleh pengguna.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600">
          <Calendar className="w-4 h-4 text-amber-500 shrink-0 ml-1" />
          <span className="whitespace-nowrap">Periode: {monthLabel}</span>

          {onMonthChange && (
            <>
              <button
                type="button"
                onClick={() => onMonthChange(shiftMonth(currentMonth, -1))}
                aria-label="Bulan sebelumnya"
                title="Bulan sebelumnya"
                className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <input
                type="month"
                value={currentMonth}
                onChange={(e) => {
                  if (e.target.value) {
                    onMonthChange(e.target.value);
                  }
                }}
                aria-label="Pilih periode bulan"
                className="px-2 py-1 bg-gray-50 border border-gray-200 rounded-lg text-[11px] font-semibold text-gray-700 cursor-pointer focus:outline-none"
              />

              <button
                type="button"
                onClick={() => onMonthChange(shiftMonth(currentMonth, 1))}
                aria-label="Bulan berikutnya"
                title="Bulan berikutnya"
                className="p-1 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center justify-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
            />
            Muat Ulang
          </button>
        )}

        <button
          type="button"
          onClick={onExport}
          disabled={!canExport}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" /> Ekspor CSV
        </button>
      </div>
    </div>
  );
}