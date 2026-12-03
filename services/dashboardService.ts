import { apiFetch, apiFetchBlob } from '@/lib/api';

export const dashboardService = {
  getDashboardData: async (month?: string) => {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return apiFetch(`/dashboard/web${query}`);
  },

  exportDashboardCsv: async (month?: string): Promise<Blob> => {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return apiFetchBlob(`/dashboard/web/export${query}`, {
      headers: {
        Accept: 'text/csv',
      },
    });
  },
};
