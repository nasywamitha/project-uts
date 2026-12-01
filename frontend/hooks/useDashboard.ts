import { useState, useEffect } from 'react';
import { dashboardService } from '@/services/dashboardService';

const DEFAULT_DASHBOARD_DATA = {
  stats: { totalPengguna: 0, penggunaAktif: 0, penggunaBaru: 0, totalAktivitas: 0 },
  chart: [],
  features: [],
  recentUsers: [],
};

export function useDashboard(month?: string) {
  const [data, setData] = useState<any>(DEFAULT_DASHBOARD_DATA);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    const getDataFn =
      (dashboardService as any).getDashboardData ||
      (dashboardService as any).getSummary;

    getDataFn(month)
      .then((res: any) => {
        if (isCancelled) return;
        const payload = res?.data ?? res;
        if (payload) {
          setData({
            ...DEFAULT_DASHBOARD_DATA,
            ...payload,
            stats: {
              ...DEFAULT_DASHBOARD_DATA.stats,
              ...(payload.stats || {}),
            },
          });
        }
      })
      .catch((err: any) => {
        if (isCancelled) return;
        console.error('Error fetching dashboard:', err);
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

  return { ...data, isLoading };
}