'use client';

import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { api } from '@/lib/axios';
import { clearAuthStorage } from '@/lib/api';

interface GoogleLoginButtonProps {
  onError: (message: string) => void;
}

export default function GoogleLoginButton({ onError }: GoogleLoginButtonProps) {
  const handleSuccess = async (credentialResponse: CredentialResponse) => {
    onError('');

    if (!credentialResponse.credential) {
      onError('Credential Google tidak ditemukan.');
      return;
    }

    try {
      const response = await api.post('/auth/google', {
        token: credentialResponse.credential,
      });

      const authToken = response.data?.token;
      const userData = response.data?.user;

      if (!authToken) {
        onError('Token tidak ditemukan dari server.');
        return;
      }

      const role = String(userData?.role || '').trim();
      if (role && role.toLowerCase() !== 'admin') {
        clearAuthStorage();
        onError('Akses ditolak. Hanya akun admin yang diizinkan masuk.');
        return;
      }

      localStorage.setItem('token', authToken);
      document.cookie = `token=${authToken}; path=/; max-age=86400; SameSite=Lax`;

      if (userData) {
        const resolvedName = userData.name || userData.nama || '';
        const resolvedEmail = userData.email || '';
        const resolvedRole = role || 'admin';

        localStorage.setItem(
          'user',
          JSON.stringify({
            ...userData,
            name: resolvedName,
            nama: resolvedName,
            email: resolvedEmail,
            role: resolvedRole,
          })
        );
        localStorage.setItem('userName', resolvedName);
        localStorage.setItem('userEmail', resolvedEmail);
        localStorage.setItem('userRole', resolvedRole);
      }

      window.dispatchEvent(new Event('auth-updated'));
      window.location.href = '/dashboard';
    } catch (err: unknown) {
      const maybeAxios = err as { response?: { data?: { message?: string } } };
      onError(
        maybeAxios?.response?.data?.message || 'Login dengan Google gagal.'
      );
    }
  };

  return (
    <div className="w-full flex justify-center mb-4">
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => onError('Gagal membuka atau memproses login Google.')}
      />
    </div>
  );
}
