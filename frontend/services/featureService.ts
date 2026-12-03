import { apiFetch } from '@/lib/api';

export const featureService = {
  getUsageStats: async (range?: string) => {
    const query = range ? `?range=${encodeURIComponent(range)}` : '';
    const json = await apiFetch<{ data?: unknown } & Record<string, unknown>>(
      `/feature-usage${query}`
    );
    return json?.data ?? json;
  },
};
