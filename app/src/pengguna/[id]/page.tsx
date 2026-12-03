'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Ban,
  User,
  Edit3,
  CheckCircle2,
  ArrowRight,
  Download,
  Shield,
} from 'lucide-react';
import { userService } from '@/services/userService';

interface UserDetailPageProps {
  params: Promise<{ id: string }>;
}

function formatDate(value: unknown): string {
  if (!value) return '-';
  const str = String(value);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateTime(value: unknown): string {
  if (!value) return '-';
  const str = String(value);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;
  return parsed.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function UserDetailPage({ params }: UserDetailPageProps) {
  const [userId, setUserId] = useState<string>('');
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);
  const [showAllActivities, setShowAllActivities] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    params.then((resolvedParams) => {
      setUserId(resolvedParams.id);
    });
  }, [params]);

  const loadUserDetail = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const resData = await userService.getUserDetail(id);
      const raw = resData?.data ?? resData;
      const activities = Array.isArray(raw?.activities)
        ? raw.activities.map((act: any) => ({
            date: formatDateTime(act.date || act.created_at || act.timestamp),
            action: act.action || act.activity || act.event || '-',
            feature: act.feature || act.module || '-',
            tagBg: act.tagBg || 'bg-amber-50 text-amber-600',
          }))
        : [];

      const regDate = formatDate(raw?.registerDate || raw?.created_at || raw?.createdAt);
      setUser({
        id: raw?.id ?? id,
        name: raw?.name || raw?.nama || 'Tanpa Nama',
        email: raw?.email || '-',
        role: String(raw?.role || 'user').toLowerCase(),
        status: raw?.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
        registerDate: regDate,
        lastLogin: formatDateTime(raw?.lastLogin || raw?.last_login),
        joinedSince: raw?.joinedSince || `Bergabung sejak ${regDate}`,
        activities,
      });
    } catch (err: any) {
      console.error('Gagal memuat data user:', err);
      setError(err?.message || 'Gagal memuat detail pengguna.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    loadUserDetail(userId);
  }, [userId, loadUserDetail]);

  const handleToggleStatus = async () => {
    if (!user) return;
    const nextStatus = user.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    const confirmMsg =
      nextStatus === 'Nonaktif'
        ? `Bekukan akun ${user.name}?`
        : `Aktifkan kembali akun ${user.name}?`;

    if (!confirm(confirmMsg)) return;

    setIsUpdatingStatus(true);
    setError(null);
    try {
      await userService.updateUserStatus(user.id, nextStatus);
      await loadUserDetail(String(user.id));
    } catch (err: any) {
      setError(err?.message || 'Gagal mengubah status pengguna.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleRoleChange = async (nextRole: 'admin' | 'user') => {
    if (!user || user.role === nextRole) return;
    if (!confirm(`Ubah role ${user.name} menjadi "${nextRole}"?`)) return;

    setIsUpdatingRole(true);
    setError(null);
    try {
      await userService.updateUserRole(user.id, nextRole);
      await loadUserDetail(String(user.id));
    } catch (err: any) {
      setError(err?.message || 'Gagal mengubah role pengguna.');
    } finally {
      setIsUpdatingRole(false);
    }
  };

  if (isLoading) {
    return <p className="text-sm text-gray-500">Memuat data pengguna...</p>;
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <Link
          href="/pengguna"
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Link>
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-600">
          {error || 'Data pengguna tidak ditemukan.'}
        </div>
      </div>
    );
  }

  const displayedActivities = showAllActivities
    ? user.activities
    : user.activities.slice(0, 5);

  return (
    <>
      <Link
        href="/pengguna"
        className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 mb-4 font-medium"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali
      </Link>

      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Detail Pengguna</h1>
          <p className="text-xs text-gray-400 mt-1">
            Rincian profil, status akun, role, dan log aktivitas pengguna.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex w-full sm:w-auto justify-center items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 font-semibold text-xs rounded-xl hover:bg-gray-50 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Ekspor / Cetak
          </button>
          <button
            type="button"
            disabled={isUpdatingStatus}
            onClick={handleToggleStatus}
            className={`flex w-full sm:w-auto justify-center items-center gap-2 px-4 py-2 font-semibold text-xs rounded-xl cursor-pointer disabled:opacity-50 ${
              user.status === 'Aktif'
                ? 'bg-red-50 text-red-500 hover:bg-red-100'
                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
            }`}
          >
            <Ban className="w-4 h-4" />
            {isUpdatingStatus
              ? 'Memproses...'
              : user.status === 'Aktif'
                ? 'Bekukan Akun'
                : 'Aktifkan Akun'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 flex flex-col items-center justify-center text-center shadow-xs">
          <div className="relative mb-3">
            <div className="w-24 h-24 rounded-full bg-blue-100 text-blue-500 flex items-center justify-center">
              <User className="w-12 h-12" />
            </div>
            <CheckCircle2
              className={`w-6 h-6 fill-white absolute bottom-0 right-0 ${
                user.status === 'Aktif' ? 'text-emerald-500' : 'text-red-500'
              }`}
            />
          </div>

          <h2 className="text-lg font-bold text-gray-800">{user.name}</h2>
          <p className="text-xs text-gray-400 mb-3">{user.email}</p>

          <span
            className={`text-xs font-semibold px-4 py-1 rounded-full mb-4 ${
              user.status === 'Aktif'
                ? 'bg-emerald-100 text-emerald-600'
                : 'bg-red-100 text-red-500'
            }`}
          >
            {user.status}
          </span>

          <button
            type="button"
            disabled={isUpdatingStatus}
            onClick={handleToggleStatus}
            className="flex items-center gap-2 px-6 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 w-full justify-center mb-4 cursor-pointer disabled:opacity-50"
          >
            <Edit3 className="w-3.5 h-3.5 text-amber-500" />
            {user.status === 'Aktif' ? 'Ubah ke Nonaktif' : 'Ubah ke Aktif'}
          </button>

          <p className="text-[11px] text-gray-400">{user.joinedSince}</p>
        </div>

        <div className="min-w-0 lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-gray-800 text-sm">Informasi Akun</h3>
              <span className="text-xs text-gray-400 font-mono">ID: {user.id}</span>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2">
                <span className="text-gray-400">Nama Lengkap</span>
                <span className="text-gray-400">:</span>
                <span className="font-bold text-gray-800 break-words">{user.name}</span>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2">
                <span className="text-gray-400">Email</span>
                <span className="text-gray-400">:</span>
                <span className="font-bold text-gray-800 break-all">{user.email}</span>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2 items-center">
                <span className="text-gray-400">Status</span>
                <span className="text-gray-400">:</span>
                <span>
                  <span
                    className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] inline-block ${
                      user.status === 'Aktif'
                        ? 'bg-emerald-100 text-emerald-600'
                        : 'bg-red-100 text-red-500'
                    }`}
                  >
                    {user.status}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2 items-center">
                <span className="text-gray-400 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5" /> Role Akses
                </span>
                <span className="text-gray-400">:</span>
                <div className="flex items-center gap-2">
                  <select
                    value={user.role === 'admin' ? 'admin' : 'user'}
                    disabled={isUpdatingRole}
                    onChange={(e) =>
                      handleRoleChange(e.target.value as 'admin' | 'user')
                    }
                    className="px-2.5 py-1 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none cursor-pointer disabled:opacity-50"
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2">
                <span className="text-gray-400">Tanggal Daftar</span>
                <span className="text-gray-400">:</span>
                <span className="font-medium text-gray-700">{user.registerDate}</span>
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2">
                <span className="text-gray-400">Terakhir Login</span>
                <span className="text-gray-400">:</span>
                <span className="font-bold text-gray-800">{user.lastLogin}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 sm:p-6">
        <div className="mb-4">
          <h3 className="font-bold text-gray-800 text-sm">Riwayat Aktivitas</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Aktivitas pengguna di aplikasi dari audit log
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs text-gray-600">
            <thead className="bg-gray-50 text-[11px] text-gray-400 uppercase font-semibold border-b border-gray-200">
              <tr>
                <th className="p-3 pl-4">TANGGAL</th>
                <th className="p-3">AKSI</th>
                <th className="p-3">FITUR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayedActivities.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-gray-400">
                    Belum ada riwayat aktivitas untuk pengguna ini.
                  </td>
                </tr>
              ) : (
                displayedActivities.map((act: any, idx: number) => (
                  <tr key={idx} className="hover:bg-gray-50/60">
                    <td className="p-4 pl-4 text-gray-500 font-medium">{act.date}</td>
                    <td className="p-4 font-bold text-gray-800">{act.action}</td>
                    <td className="p-4">
                      {act.feature && act.feature !== '-' ? (
                        <span
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold inline-block ${act.tagBg}`}
                        >
                          {act.feature}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {user.activities.length > 5 && (
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-6 pt-4 border-t border-gray-100 text-xs text-gray-400">
            <p>
              Menampilkan {displayedActivities.length} dari {user.activities.length} aktivitas.
            </p>
            <button
              type="button"
              onClick={() => setShowAllActivities((prev) => !prev)}
              className="text-amber-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
            >
              {showAllActivities ? 'Tampilkan Lebih Sedikit' : 'Lihat Semua Riwayat'}{' '}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
