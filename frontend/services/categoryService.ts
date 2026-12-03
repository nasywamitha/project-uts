import { apiFetch } from '@/lib/api';

export type CategoryType = 'expense' | 'income';

export interface CategoryPayload {
  name: string;
  type: CategoryType | string;
  icon: string;
}

export function normalizeCategoryType(type: string): CategoryType {
  const lower = String(type || '').trim().toLowerCase();
  if (lower === 'income' || lower === 'pemasukan') return 'income';
  return 'expense';
}

export function formatCategoryTypeLabel(type: string): string {
  return normalizeCategoryType(type) === 'income' ? 'Pemasukan' : 'Pengeluaran';
}

export const categoryService = {
  getWebCategories: async (type?: CategoryType | string) => {
    const query = type
      ? `?type=${encodeURIComponent(normalizeCategoryType(type))}`
      : '';
    return apiFetch<unknown>(`/categories/web${query}`);
  },

  createWebCategory: async (payload: CategoryPayload) => {
    return apiFetch<unknown>('/categories/web', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        type: normalizeCategoryType(payload.type),
      }),
    });
  },

  updateWebCategory: async (id: string | number, payload: CategoryPayload) => {
    return apiFetch<unknown>(
      `/categories/web/${encodeURIComponent(String(id))}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          ...payload,
          type: normalizeCategoryType(payload.type),
        }),
      }
    );
  },

  deleteWebCategory: async (id: string | number) => {
    return apiFetch<unknown>(
      `/categories/web/${encodeURIComponent(String(id))}`,
      {
        method: 'DELETE',
      }
    );
  },

  getCategoriesByType: async (type?: CategoryType | string) => {
    const query = type
      ? `?type=${encodeURIComponent(normalizeCategoryType(type))}`
      : '';
    return apiFetch<unknown>(`/categories${query}`);
  },

  createCategory: async (payload: CategoryPayload) => {
    return apiFetch<unknown>('/categories', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        type: normalizeCategoryType(payload.type),
      }),
    });
  },

  updateCategory: async (id: string | number, payload: CategoryPayload) => {
    return apiFetch<unknown>(
      `/categories/${encodeURIComponent(String(id))}`,
      {
        method: 'PUT',
        body: JSON.stringify({
          ...payload,
          type: normalizeCategoryType(payload.type),
        }),
      }
    );
  },

  deleteCategoryById: async (id: string | number) => {
    return apiFetch<unknown>(
      `/categories/${encodeURIComponent(String(id))}`,
      {
        method: 'DELETE',
      }
    );
  },
};
