import { useState, useEffect } from 'react';
import { dashboardService } from '@/services/dashboardService';

const DEFAULT_DASHBOARD_DATA = {
  stats: {
    totalPengguna: 0,
    penggunaAktif: 0,
    penggunaBaru: 0,
    totalAktivitas: 0,
  },
  chart: [],
  features: [],
  recentUsers: [],
};

export function useDashboard(month?: string) {
  const [data, setData] = useState<typeof DEFAULT_DASHBOARD_DATA & Record<string, unknown>>(
    DEFAULT_DASHBOARD_DATA
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    dashboardService
      .getDashboardData(month)
      .then((res: unknown) => {
        if (isCancelled) return;
        const wrapped = res as { data?: Record<string, unknown> } & Record<string, unknown>;
        const payload = wrapped?.data ?? wrapped;
        if (payload) {
          setData({
            ...DEFAULT_DASHBOARD_DATA,
            ...payload,
            stats: {
              ...DEFAULT_DASHBOARD_DATA.stats,
              ...((payload.stats as Record<string, number>) || {}),
            },
          });
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (isCancelled) return;
        console.error('Error fetching dashboard:', err);
        setError(
          err instanceof Error ? err.message : 'Gagal mengambil data dashboard.'
        );
        setData(DEFAULT_DASHBOARD_DATA);
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [month]);

  return { ...data, isLoading, error };
}
