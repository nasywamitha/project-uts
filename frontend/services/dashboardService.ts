import { apiFetch, apiFetchBlob } from '@/lib/api';

export const dashboardService = {
  getDashboardData: async (month?: string) => {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return apiFetch<unknown>(`/dashboard/web${query}`);
  },

  exportDashboardCsv: async (month?: string): Promise<Blob> => {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return apiFetchBlob(`/dashboard/web/export${query}`, {
      headers: {
        Accept: 'text/csv',
      },
    });
  },

  downloadReport: async (month?: string) => {
    const blob = await dashboardService.exportDashboardCsv(month);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = month
      ? `laporan-dashboard-${month}.csv`
      : 'laporan-dashboard.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
