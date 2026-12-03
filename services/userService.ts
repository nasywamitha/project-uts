import { apiFetch } from '@/lib/api';
import { UsersResponse } from '@/types/user';

export interface GetWebUsersParams {
  search?: string;
  status?: string;
  sort?: 'asc' | 'desc';
}

export const userService = {
  getAllUsers: async (params?: GetWebUsersParams): Promise<UsersResponse> => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status && params.status !== 'Semua') {
      query.set('status', params.status);
    }
    if (params?.sort) query.set('sort', params.sort);

    const qs = query.toString();
    return apiFetch<UsersResponse>(`/users/web${qs ? `?${qs}` : ''}`);
  },

  getUserDetail: async (id: string | number) => {
    return apiFetch<any>(`/users/web/${encodeURIComponent(String(id))}`);
  },

  updateUserStatus: async (
    id: string | number,
    status: 'Aktif' | 'Nonaktif'
  ) => {
    return apiFetch<any>(`/users/web/${encodeURIComponent(String(id))}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  getAdminUsers: async () => {
    return apiFetch<any>('/users');
  },

  getAdminUserById: async (id: string | number) => {
    return apiFetch<any>(`/users/${encodeURIComponent(String(id))}`);
  },

  updateUserRole: async (id: string | number, role: 'admin' | 'user') => {
    return apiFetch<any>(`/users/${encodeURIComponent(String(id))}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  },
};
