'use client';

import { Calendar, Download, RefreshCw } from 'lucide-react';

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

export default function UsageHeader({
  onExport,
  canExport = false,
  month,
  onMonthChange,
  onRefresh,
  isRefreshing = false,
}: UsageHeaderProps) {
  const monthLabel = formatMonthLabel(month);
  const fallbackMonth = new Date().toISOString().slice(0, 7);
  const inputValue =
    month && /^\d{4}-\d{2}$/.test(month) ? month : fallbackMonth;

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
        <div className="relative inline-flex items-center">
          <div className="flex items-center justify-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 transition">
            <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Periode: {monthLabel}</span>
          </div>

          {onMonthChange && (
            <input
              type="month"
              value={inputValue}
              onChange={(e) => {
                if (e.target.value) {
                  onMonthChange(e.target.value);
                }
              }}
              aria-label="Pilih periode bulan"
              title="Klik untuk mengganti bulan"
              className="absolute inset-0 z-10 w-full h-full opacity-0 cursor-pointer"
            />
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