import { apiFetch } from '@/lib/api';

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
    return apiFetch<any>('/settings/profile');
  },

  updateProfile: async (data: {
    name: string;
    jabatan: string;
    phone: string;
  }) => {
    return apiFetch<any>('/settings/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  updatePassword: async (data: {
    oldPassword: string;
    newPassword: string;
  }) => {
    return apiFetch<any>('/settings/password', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  getAdmins: async (): Promise<AdminAccessItem[]> => {
    const result = await apiFetch<any>('/settings/admins');

    const rawList = Array.isArray(result)
      ? result
      : Array.isArray(result?.data)
        ? result.data
        : Array.isArray(result?.admins)
          ? result.admins
          : Array.isArray(result?.data?.admins)
            ? result.data.admins
            : [];

    return rawList.map((item: any) => ({
      id: item.id,
      name: item.name || item.nama || '',
      email: item.email || '',
      jabatan: item.jabatan ?? null,
      role: item.role || 'Admin',
    }));
  },

  getRoles: async (): Promise<AdminAccessItem[]> => {
    const result = await apiFetch<any>('/settings/roles');
    const rawList = Array.isArray(result) ? result : result?.data || [];
    return rawList.map((item: any) => ({
      id: item.id,
      name: item.name || item.nama || '',
      email: item.email || '',
      jabatan: item.jabatan ?? null,
      role: item.role || 'Admin',
    }));
  },

  updateAdminJabatan: async (
    id: number | string,
    data: { jabatan: string }
  ) => {
    return apiFetch<any>(`/settings/admins/${encodeURIComponent(String(id))}`, {
      method: 'PUT',
      body: JSON.stringify({ ...data, role: 'Admin' }),
    });
  },

  createAdmin: async (data: {
    name: string;
    email: string;
    password: string;
    jabatan: string;
  }) => {
    return apiFetch<any>('/settings/admins', {
      method: 'POST',
      body: JSON.stringify({ ...data, role: 'Admin' }),
    });
  },

  getSessions: async (): Promise<ActiveSessionItem[]> => {
    const result = await apiFetch<any>('/settings/sessions');
    return Array.isArray(result) ? result : result?.data || [];
  },

  terminateSession: async (id: number | string) => {
    return apiFetch<any>(`/settings/session/${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
    });
  },

  logoutAll: async () => {
    return apiFetch<any>('/settings/logout-all', {
      method: 'POST',
    });
  },
};
