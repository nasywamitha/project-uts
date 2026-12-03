'use client';

import { useState, useEffect } from 'react';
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

export default function FeatureUsagePage() {
  const [data, setData] = useState<FeatureUsageData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    featureService
      .getUsageStats()
      .then((resData) => {
        if (!active) return;
        setData((resData as FeatureUsageData) || null);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Gagal memuat data statistik fitur:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data statistik fitur.'
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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
    link.download = `statistik-fitur-${new Date().toISOString().slice(0, 10)}.csv`;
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
      />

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
