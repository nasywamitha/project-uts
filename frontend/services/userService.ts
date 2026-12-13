import { apiFetch } from '@/lib/api';
import { UsersResponse } from '@/types/user';

export interface GetWebUsersParams {
  search?: string;
  status?: string;
  sort?: 'asc' | 'desc';
}

export interface CreateWebUserPayload {
  nama: string;
  email: string;
  whatsapp?: string;
  password: string;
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

  createUser: async (payload: CreateWebUserPayload) => {
    return apiFetch<unknown>('/users/web', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        role: 'user',
      }),
    });
  },

  getUserDetail: async (id: string | number) => {
    return apiFetch<unknown>(`/users/web/${encodeURIComponent(String(id))}`);
  },

  updateUserStatus: async (
    id: string | number,
    status: 'Aktif' | 'Nonaktif'
  ) => {
    return apiFetch<unknown>(
      `/users/web/${encodeURIComponent(String(id))}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );
  },

  deleteUser: async (id: string | number) => {
    return apiFetch<unknown>(
      `/users/web/${encodeURIComponent(String(id))}`,
      {
        method: 'DELETE',
      }
    );
  },

  getAdminUsers: async () => {
    return apiFetch<unknown>('/users');
  },

  getAdminUserById: async (id: string | number) => {
    return apiFetch<unknown>(`/users/${encodeURIComponent(String(id))}`);
  },

  updateUserRole: async (id: string | number, role: 'admin' | 'user') => {
    return apiFetch<unknown>(
      `/users/${encodeURIComponent(String(id))}/role`,
      {
        method: 'PUT',
        body: JSON.stringify({ role }),
      }
    );
  },
};