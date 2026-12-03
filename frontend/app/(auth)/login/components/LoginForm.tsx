'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { loginUser } from '@/services/authService';
import { clearAuthStorage } from '@/lib/api';

interface LoginFormProps {
  onError: (message: string) => void;
}

export default function LoginForm({ onError }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    onError('');

    try {
      const data = await loginUser({ email, password });
      const token = data?.token || data?.data?.token;
      const userData = data?.user || data?.data?.user || null;

      if (!token) {
        onError('Token tidak ditemukan dari server.');
        return;
      }

      const resolvedRole = String(userData?.role || '').trim();
      if (resolvedRole && resolvedRole.toLowerCase() !== 'admin') {
        clearAuthStorage();
        onError('Akses ditolak. Hanya akun admin yang diizinkan masuk.');
        return;
      }

      localStorage.setItem('token', token);
      document.cookie = `token=${token}; path=/; max-age=86400; SameSite=Lax`;

      if (userData) {
        const resolvedName = userData.name || userData.nama || '';
        const resolvedEmail = userData.email || email;
        const normalizedRole = resolvedRole || 'admin';

        localStorage.setItem(
          'user',
          JSON.stringify({
            ...userData,
            name: resolvedName,
            nama: resolvedName,
            email: resolvedEmail,
            role: normalizedRole,
          })
        );
        localStorage.setItem('userName', resolvedName);
        localStorage.setItem('userEmail', resolvedEmail);
        localStorage.setItem('userRole', normalizedRole);
      }

      window.dispatchEvent(new Event('auth-updated'));
      window.location.href = '/dashboard';
    } catch (err: unknown) {
      const maybeAxios = err as { response?: { data?: { message?: string } } };
      const errorMessage =
        maybeAxios?.response?.data?.message ||
        (err instanceof Error ? err.message : null) ||
        'Terjadi kesalahan saat masuk. Silakan coba lagi.';
      onError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-gray-900 mb-1">
          Email atau ID Pengguna
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          placeholder="admin@uku.id"
          className="w-full px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="block text-xs font-semibold text-gray-900">
            Kata Sandi
          </label>
          <Link
            href="/lupa-sandi"
            className="text-[11px] font-semibold text-amber-600 hover:underline"
          >
            Lupa kata sandi?
          </Link>
        </div>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          placeholder="Masukkan kata sandi"
          className="w-full px-4 py-3 text-sm text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl transition duration-200 text-sm shadow-md cursor-pointer disabled:opacity-50"
      >
        {isLoading ? 'Memproses...' : 'Login →'}
      </button>
    </form>
  );
}
