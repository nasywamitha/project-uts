import { apiFetch } from '@/lib/api';
import { AdminProfile } from '@/types/settings.types';

export interface AdminAccessItem {
  id: number | string;
  name: string;
  email: string;
  jabatan: string | null;
  role: string;
}

export interface ActiveSessionItem {
  id: number | string;
  device: string;
  location?: string;
  status?: string;
  lastActive?: string;
  isCurrent?: boolean;
}

export const settingsService = {
  getProfile: async () => {
    return apiFetch<{ data: AdminProfile; message?: string }>('/settings/profile');
  },

  updateProfile: async (data: {
    name: string;
    jabatan: string;
    phone: string;
  }) => {
    return apiFetch<{ data: AdminProfile; message?: string }>('/settings/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  updatePassword: async (data: {
    oldPassword: string;
    newPassword: string;
  }) => {
    return apiFetch<unknown>('/settings/password', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  getAdmins: async (): Promise<AdminAccessItem[]> => {
    const result = await apiFetch<Record<string, unknown>>('/settings/admins');
    const nested = result?.data as Record<string, unknown> | undefined;

    const rawList = Array.isArray(result)
      ? result
      : Array.isArray(result?.data)
        ? result.data
        : Array.isArray(result?.admins)
          ? result.admins
          : Array.isArray(nested?.admins)
            ? nested.admins
            : [];

    return (rawList as Array<Record<string, unknown>>).map((item) => ({
      id: (item.id as string | number) ?? '',
      name: String(item.name || item.nama || ''),
      email: String(item.email || ''),
      jabatan: item.jabatan ? String(item.jabatan) : null,
      role: String(item.role || 'Admin'),
    }));
  },

  getRoles: async (): Promise<AdminAccessItem[]> => {
    const result = await apiFetch<Record<string, unknown>>('/settings/roles');
    const rawList = Array.isArray(result)
      ? result
      : Array.isArray(result?.data)
        ? result.data
        : [];
    return (rawList as Array<Record<string, unknown>>).map((item) => ({
      id: (item.id as string | number) ?? '',
      name: String(item.name || item.nama || ''),
      email: String(item.email || ''),
      jabatan: item.jabatan ? String(item.jabatan) : null,
      role: String(item.role || 'Admin'),
    }));
  },

  updateAdminJabatan: async (
    id: number | string,
    data: { jabatan: string }
  ) => {
    return apiFetch<unknown>(
      `/settings/admins/${encodeURIComponent(String(id))}`,
      {
        method: 'PUT',
        body: JSON.stringify({ ...data, role: 'Admin' }),
      }
    );
  },

  createAdmin: async (data: {
    name: string;
    email: string;
    password: string;
    jabatan: string;
  }) => {
    return apiFetch<unknown>('/settings/admins', {
      method: 'POST',
      body: JSON.stringify({ ...data, role: 'Admin' }),
    });
  },

  deleteAdmin: async (id: number | string) => {
    return apiFetch<unknown>(
      `/settings/admins/${encodeURIComponent(String(id))}`,
      {
        method: 'DELETE',
      }
    );
  },

  getSessions: async (): Promise<ActiveSessionItem[]> => {
    const result = await apiFetch<
      ActiveSessionItem[] | { data?: ActiveSessionItem[] }
    >('/settings/sessions');
    return Array.isArray(result) ? result : result?.data || [];
  },

  terminateSession: async (id: number | string) => {
    return apiFetch<unknown>(
      `/settings/session/${encodeURIComponent(String(id))}`,
      {
        method: 'DELETE',
      }
    );
  },

  logoutAll: async () => {
    return apiFetch<unknown>('/settings/logout-all', {
      method: 'POST',
    });
  },
};