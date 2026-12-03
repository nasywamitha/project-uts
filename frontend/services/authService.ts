import { api } from '@/lib/axios';

export interface LoginResponse {
  message?: string;
  token?: string;
  user?: {
    id: string | number;
    nama?: string;
    name?: string;
    email: string;
    role?: string;
  };
  data?: {
    token?: string;
    user?: {
      id: string | number;
      nama?: string;
      name?: string;
      email: string;
      role?: string;
    };
  };
}

export const loginUser = async (credentials: {
  email: string;
  password: string;
}): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>('/auth/login', credentials);
  return response.data;
};

export const registerUser = async (userData: {
  nama: string;
  email: string;
  password: string;
  whatsapp?: string;
  role?: string;
}) => {
  const response = await api.post('/auth/register', userData);
  return response.data;
};

export const logoutAdmin = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

export const forgotPassword = async (email: string) => {
  const response = await api.post('/auth/lupa-sandi', { email });
  return response.data;
};

export const getAdminProfile = async () => {
  const response = await api.get('/settings/profile');
  return response.data;
};

export const updateAdminProfile = async (data: {
  name?: string;
  jabatan?: string;
  phone?: string;
}) => {
  const response = await api.put('/settings/profile', data);
  return response.data;
};

export const updateAdminPassword = async (data: {
  oldPassword: string;
  newPassword: string;
}) => {
  const response = await api.put('/settings/password', data);
  return response.data;
};

export const getRolesAndAccess = async () => {
  const response = await api.get('/settings/roles');
  return response.data;
};
