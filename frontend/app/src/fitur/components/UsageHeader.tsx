'use client';

import { useState, useRef, useEffect } from 'react';
import { Calendar, Download, RefreshCw, X } from 'lucide-react';

export interface UsageHeaderProps {
  onExport?: () => void;
  canExport?: boolean;
  onExportPdf?: () => void;
  canExportPdf?: boolean;
  month?: string;
  onMonthChange?: (month: string) => void;
  selectedDate?: string;
  onDateChange?: (date: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr',
  'Mei', 'Jun', 'Jul', 'Agu',
  'Sep', 'Okt', 'Nov', 'Des',
];

function formatShortMonthLabel(monthStr?: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthStr || '');
  if (match) {
    const year = match[1];
    const idx = Math.min(11, Math.max(0, Number(match[2]) - 1));
    return `${MONTHS_SHORT[idx]} ${year}`;
  }
  const now = new Date();
  return `${MONTHS_SHORT[now.getMonth()]} ${now.getFullYear()}`;
}

export default function UsageHeader({
  onExport,
  canExport = false,
  onExportPdf,
  canExportPdf,
  month,
  onMonthChange,
  selectedDate = '',
  onDateChange,
  onRefresh,
  isRefreshing = false,
}: UsageHeaderProps) {
  const [openPicker, setOpenPicker] = useState(false);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const now = new Date();
  const currentMonthStr = `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, '0')}`;

  const activeMonthStr =
    month && /^\d{4}-\d{2}$/.test(month) ? month : currentMonthStr;
  const [activeYearStr, activeMonthIdxStr] = activeMonthStr.split('-');
  const [pickerYear, setPickerYear] = useState<number>(
    Number(activeYearStr) || now.getFullYear()
  );

  useEffect(() => {
    const y = Number(activeMonthStr.split('-')[0]);
    if (y) setPickerYear(y);
  }, [activeMonthStr]);

  useEffect(() => {
    if (!openPicker) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setOpenPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openPicker]);

  const handleSelectMonth = (monthIndexZeroBased: number) => {
    const mStr = String(monthIndexZeroBased + 1).padStart(2, '0');
    onMonthChange?.(`${pickerYear}-${mStr}`);
    onDateChange?.('');
    setOpenPicker(false);
  };

  const handleClear = () => {
    onDateChange?.('');
    onMonthChange?.('');
    setOpenPicker(false);
  };

  const handleThisMonth = () => {
    setPickerYear(now.getFullYear());
    onDateChange?.('');
    onMonthChange?.(currentMonthStr);
    setOpenPicker(false);
  };

  const selectedMonthNum = Number(activeMonthIdxStr) - 1;
  const buttonLabel = selectedDate
    ? `Tanggal: ${selectedDate}`
    : `Bulan Ini (${formatShortMonthLabel(activeMonthStr)})`;

  const isPdfEnabled = canExportPdf !== undefined ? canExportPdf : canExport;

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
        <div className="relative" ref={pickerRef}>
          <button
            type="button"
            onClick={() => setOpenPicker((prev) => !prev)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-gray-500 shrink-0" />
            <span>{buttonLabel}</span>
          </button>

          {openPicker && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-2xl shadow-lg p-3 z-30">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-100">
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y - 1)}
                  className="px-2 py-1 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg cursor-pointer"
                >
                  &lt;
                </button>
                <span className="text-xs font-bold text-gray-800">
                  {pickerYear}
                </span>
                <button
                  type="button"
                  onClick={() => setPickerYear((y) => y + 1)}
                  className="px-2 py-1 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg cursor-pointer"
                >
                  &gt;
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5 mb-3">
                {MONTHS_SHORT.map((label, idx) => {
                  const isSelected =
                    !selectedDate &&
                    Number(activeYearStr) === pickerYear &&
                    selectedMonthNum === idx;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handleSelectMonth(idx)}
                      className={`py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        isSelected
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              {onDateChange && (
                <div className="mb-3 pt-2 border-t border-gray-100">
                  <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                    Atau pilih tanggal spesifik
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => {
                        onDateChange(e.target.value);
                        if (e.target.value) {
                          onMonthChange?.(e.target.value.slice(0, 7));
                          setOpenPicker(false);
                        }
                      }}
                      className="w-full px-2 py-1 text-xs border border-gray-200 rounded-lg text-gray-700"
                    />
                    {selectedDate && (
                      <button
                        type="button"
                        onClick={() => onDateChange('')}
                        title="Hapus tanggal spesifik"
                        className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs font-semibold">
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-blue-600 hover:underline cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleThisMonth}
                  className="text-blue-600 hover:underline cursor-pointer"
                >
                  This month
                </button>
              </div>
            </div>
          )}
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center justify-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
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
          className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4 text-gray-500" />
          <span>Ekspor CSV</span>
        </button>

        <button
          type="button"
          onClick={onExportPdf}
          disabled={!isPdfEnabled || !onExportPdf}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4 text-white" />
          <span>Unduh PDF</span>
        </button>
      </div>
    </div>
  );
}