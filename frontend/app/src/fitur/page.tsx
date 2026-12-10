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

  return (
    <>
      <UsageHeader
        onExport={handleExportCsv}
        canExport={Boolean(data?.details?.length)}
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