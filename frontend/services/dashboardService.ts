const rawBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const API_URL = rawBaseUrl.replace(/\/+$/, '');

export const dashboardService = {
  getDashboardData: async (month?: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const query = month ? `?month=${encodeURIComponent(month)}` : '';

    const res = await fetch(`${API_URL}/dashboard/web${query}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Gagal mengambil data dashboard (HTTP ${res.status})`);
    }

    return res.json();
  },

  downloadReport: async (month?: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const query = month ? `?month=${encodeURIComponent(month)}` : '';

    const res = await fetch(`${API_URL}/dashboard/web/export${query}`, {
      method: 'GET',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!res.ok) {
      throw new Error(`Gagal mengunduh laporan (HTTP ${res.status})`);
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = month ? `laporan-dashboard-${month}.csv` : 'laporan-dashboard.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};