'use client';

import { useState, useEffect, useCallback } from 'react';
import { featureService } from '@/services/featureService';

import UsageHeader from './components/UsageHeader';
import UsageCharts from './components/UsageCharts';
import UsageTable from './components/UsageTable';

export default function FeatureUsagePage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const resData = await featureService.getUsageStats();
      setData(resData);
    } catch (err: any) {
      console.error('Gagal memuat data statistik fitur:', err);
      setError(err?.message || 'Gagal memuat data statistik fitur.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleExportCsv = () => {
    const rows = Array.isArray(data?.details) ? data.details : [];
    const header = ['Nama Fitur', 'Deskripsi', 'Penggunaan', 'Status'];
    const csvRows = [
      header.join(','),
      ...rows.map((r: any) =>
        [
          `"${String(r.name ?? '').replace(/"/g, '""')}"`,
          `"${String(r.desc ?? '').replace(/"/g, '""')}"`,
          `"${String(r.usage ?? '').replace(/"/g, '""')}"`,
          `"${String(r.status ?? '').replace(/"/g, '""')}"`,
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `statistik-fitur-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  return (
    <>
      <UsageHeader onExport={handleExportCsv} canExport={Boolean(data?.details?.length)} />

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <UsageCharts data={data} isLoading={isLoading} />

      <div id="usage-table-section">
        <UsageTable details={data?.details} isLoading={isLoading} />
      </div>
    </>
  );
}
