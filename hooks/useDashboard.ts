import { useState, useEffect, useCallback } from 'react';
import { dashboardService } from '@/services/dashboardService';

function getCurrentMonthString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatDateDisplay(value: unknown): string {
  if (!value) return '-';
  const str = String(value);
  const date = new Date(str);
  if (Number.isNaN(date.getTime())) return str;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function useDashboard() {
  const [month, setMonth] = useState<string>(getCurrentMonthString);
  const [data, setData] = useState<any>({
    stats: {
      totalPengguna: 0,
      penggunaAktif: 0,
      penggunaBaru: 0,
      totalAktivitas: 0,
    },
    chart: [],
    features: [],
    recentUsers: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async (selectedMonth: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await dashboardService.getDashboardData(selectedMonth);
      const payload = res?.data ?? res ?? {};

      const rawRecent = Array.isArray(payload.recentUsers)
        ? payload.recentUsers
        : [];
      const normalizedRecent = rawRecent.map((u: any) => ({
        id: u.id,
        name: u.name || u.nama || 'Tanpa Nama',
        email: u.email || '-',
        registerDate: formatDateDisplay(
          u.registerDate || u.created_at || u.createdAt || u.date
        ),
        status: u.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
      }));

      setData({
        stats: payload.stats ?? {
          totalPengguna: 0,
          penggunaAktif: 0,
          penggunaBaru: 0,
          totalAktivitas: 0,
        },
        chart:
          payload.chart ||
          payload.chartAktivitas ||
          payload.activityChart ||
          [],
        features: payload.features || payload.penggunaanFitur || [],
        recentUsers: normalizedRecent,
      });
    } catch (err: any) {
      console.error('Error fetching dashboard:', err);
      setError(err?.message || 'Gagal mengambil data dashboard.');
      setData({
        stats: {
          totalPengguna: 0,
          penggunaAktif: 0,
          penggunaBaru: 0,
          totalAktivitas: 0,
        },
        chart: [],
        features: [],
        recentUsers: [],
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(month);
  }, [month, fetchDashboard]);

  const exportCsv = useCallback(async () => {
    setIsExporting(true);
    setError(null);
    try {
      const blob = await dashboardService.exportDashboardCsv(month);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `laporan-dashboard-${month}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Error exporting CSV:', err);
      setError(err?.message || 'Gagal mengunduh laporan CSV.');
    } finally {
      setIsExporting(false);
    }
  }, [month]);

  return {
    ...data,
    month,
    setMonth,
    isLoading,
    isExporting,
    error,
    exportCsv,
    refetch: () => fetchDashboard(month),
  };
}
