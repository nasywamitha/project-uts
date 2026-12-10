import { apiFetch } from '@/lib/api';

export type FeatureUsageParams =
  | string
  | {
      month?: string;
      date?: string;
      range?: 'month' | 'week' | string;
      status?: string;
    };

export const featureService = {
  getUsageStats: async (params?: FeatureUsageParams) => {
    const searchParams = new URLSearchParams();

    if (typeof params === 'string') {
      if (params.trim()) {
        searchParams.set('range', params.trim());
      }
    } else if (params && typeof params === 'object') {
      if (params.month?.trim()) {
        searchParams.set('month', params.month.trim());
      }
      if (params.date?.trim()) {
        searchParams.set('date', params.date.trim());
      }
      if (params.range?.trim()) {
        searchParams.set('range', params.range.trim());
      }
      if (params.status?.trim() && params.status !== 'ALL') {
        searchParams.set('status', params.status.trim());
      }
    }

    const queryString = searchParams.toString();
    const endpoint = queryString
      ? `/feature-usage?${queryString}`
      : '/feature-usage';

    const json = await apiFetch<{ data?: unknown } & Record<string, unknown>>(
      endpoint
    );
    return json?.data ?? json;
  },
};