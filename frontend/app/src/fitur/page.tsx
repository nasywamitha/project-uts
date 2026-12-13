'use client';

import { useState, useEffect, useCallback } from 'react';
import { featureService } from '@/services/featureService';
import UsageHeader from './components/UsageHeader';
import UsageCharts from './components/UsageCharts';
import UsageTable from './components/UsageTable';

type FeatureUsageData = {
  barChart?: Array<{ name: string; count: number; color: string }>;
  pieChart?: Array<{ name: string; percentage: number; color: string }>;
  totalActivities?: number;
  topFeatureNote?: string;
  details?: Array<{
    id?: string | number;
    name: string;
    desc?: string;
    iconType?: string;
    iconBg?: string;
    usage?: string | number;
    status?: string;
    statusBg?: string;
  }>;
};

const getCurrentMonthStr = () => new Date().toISOString().slice(0, 7);

export default function FeatureUsagePage() {
  const [data, setData] = useState<FeatureUsageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [month, setMonth] = useState<string>(getCurrentMonthStr);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [range, setRange] = useState<'month' | 'week'>('month');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const loadStats = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoading(true);
      try {
        const resData = await featureService.getUsageStats({
          month,
          date: selectedDate || undefined,
          range,
          status: statusFilter,
        });
        setData((resData as FeatureUsageData) || null);
        setError(null);
      } catch (err: unknown) {
        console.error('Gagal memuat data statistik fitur:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data statistik fitur.'
        );
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [month, selectedDate, range, statusFilter]
  );

  useEffect(() => {
    loadStats(false);
  }, [loadStats]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadStats(true);
      }
    }, 20000);

    return () => window.clearInterval(interval);
  }, [loadStats]);

  const handleExportCsv = () => {
    const rows = Array.isArray(data?.details) ? data.details : [];
    const header = ['Nama Fitur', 'Deskripsi', 'Penggunaan', 'Status'];
    const csvRows = [
      header.join(','),
      ...rows.map((r) =>
        [
          `"${String(r.name ?? '').replace(/"/g, '""')}"`,
          `"${String(r.desc ?? '').replace(/"/g, '""')}"`,
          `"${String(r.usage ?? '').replace(/"/g, '""')}"`,
          `"${String(r.status ?? '').replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const periodSuffix = selectedDate || month || 'all';
    link.download = `statistik-fitur-${periodSuffix}-${range}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    const rows = Array.isArray(data?.details) ? data.details : [];
    const periodLabel = selectedDate
      ? `Tanggal: ${selectedDate}`
      : month
        ? `Bulan: ${month}`
        : 'Semua Periode';

    const escapeHtml = (val: unknown) =>
      String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const tableRowsHtml = rows
      .map(
        (r) => `
          <tr>
            <td>${escapeHtml(r.name)}</td>
            <td>${escapeHtml(r.desc || '-')}</td>
            <td style="text-align:right;">${escapeHtml(r.usage ?? 0)}</td>
            <td>${escapeHtml(r.status || '-')}</td>
          </tr>
        `
      )
      .join('');

    const printWindow = window.open('', '_blank', 'width=900,height=650');
    if (!printWindow) {
      window.print();
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <title>Statistik Penggunaan Fitur - ${escapeHtml(periodLabel)}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #1f2937; }
            h1 { margin: 0 0 6px; font-size: 20px; }
            p { margin: 0 0 16px; font-size: 12px; color: #6b7280; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #e5e7eb; padding: 8px 10px; text-align: left; }
            th { background: #f9fafb; font-weight: 600; }
          </style>
        </head>
        <body>
          <h1>Statistik Penggunaan Fitur</h1>
          <p>Periode: ${escapeHtml(periodLabel)} | Total Aktivitas: ${escapeHtml(data?.totalActivities ?? 0)}</p>
          <table>
            <thead>
              <tr>
                <th>Nama Fitur</th>
                <th>Deskripsi</th>
                <th style="text-align:right;">Penggunaan</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml || '<tr><td colspan="4" style="text-align:center;">Tidak ada data</td></tr>'}
            </tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  return (
    <>
      <UsageHeader
        onExport={handleExportCsv}
        canExport={Boolean(data?.details?.length)}
        onExportPdf={handleExportPdf}
        canExportPdf={Boolean(data?.details?.length)}
        month={month}
        onMonthChange={setMonth}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        onRefresh={() => loadStats(false)}
        isRefreshing={isLoading}
      />

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <UsageCharts
        data={data}
        isLoading={isLoading}
        range={range}
        onRangeChange={setRange}
      />

      <div id="usage-table-section">
        <UsageTable
          details={data?.details}
          isLoading={isLoading}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
        />
      </div>
    </>
  );
}