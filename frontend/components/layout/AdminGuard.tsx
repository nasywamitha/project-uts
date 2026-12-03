'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, LogOut } from 'lucide-react';
import { clearAuthStorage, getAuthToken } from '@/lib/api';

export default function AdminGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const [forbiddenMessage, setForbiddenMessage] = useState<string | null>(null);

  useEffect(() => {
    const checkLocalAuth = () => {
      const token = getAuthToken();
      if (!token) {
        clearAuthStorage();
        window.location.href = '/login';
        return;
      }

      const rawUser = localStorage.getItem('user');
      let role = localStorage.getItem('userRole') || '';
      if (!role && rawUser) {
        try {
          const parsed = JSON.parse(rawUser);
          role = parsed?.role || '';
        } catch {
          role = '';
        }
      }

      if (role && role.toLowerCase() !== 'admin') {
        setForbiddenMessage(
          'Akses ditolak. Akun Anda tidak memiliki role admin untuk mengakses konsol ini.'
        );
      }
    };

    checkLocalAuth();

    const handleForbidden = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string }>;
      setForbiddenMessage(
        customEvent.detail?.message ||
          'Akses ditolak (403). Anda tidak memiliki izin admin untuk aksi ini.'
      );
    };

    window.addEventListener('auth-forbidden', handleForbidden);
    return () => {
      window.removeEventListener('auth-forbidden', handleForbidden);
    };
  }, []);

  const handleBackToLogin = () => {
    clearAuthStorage();
    window.location.href = '/login';
  };

  if (forbiddenMessage) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-6 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-800">Akses Ditolak</h2>
            <p className="text-xs text-gray-500 mt-1">{forbiddenMessage}</p>
          </div>
          <button
            type="button"
            onClick={handleBackToLogin}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Kembali ke Login
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
