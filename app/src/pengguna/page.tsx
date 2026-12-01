'use client';

import { useState, useCallback } from 'react';
import {
  X,
  Ban,
  User as UserIcon,
  Edit3,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { User } from '@/types/user';
import UserStatsCards from './components/UserStatsCards';
import UserTableSection from './components/UserTableSection';

const rawBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const API_URL = rawBaseUrl.replace(/\/+$/, '');

type UserDetailData = {
  id: string | number;
  name: string;
  email: string;
  status: 'Aktif' | 'Nonaktif';
  registerDate: string;
  joinedSince: string;
  lastLogin: string;
  activities: {
    date: string;
    action: string;
    feature?: string;
    tagBg?: string;
  }[];
};

export default function UsersPage() {
  const {
    users,
    stats,
    filter,
    setFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
    refetchUsers,
  } = useUsers() as ReturnType<typeof useUsers> & {
    refetchUsers?: () => Promise<void> | void;
  };

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [detailUser, setDetailUser] = useState<UserDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);

  const openDetailModal = useCallback(async (selected: User) => {
    setIsModalOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailUser({
      id: selected.id,
      name: selected.name || 'Pengguna',
      email: selected.email || '-',
      status: selected.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
      registerDate: selected.registerDate || '-',
      joinedSince: 'Data akun aktif',
      lastLogin: '-',
      activities: [],
    });

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

    try {
      const res = await fetch(
        `${API_URL}/users/web/${encodeURIComponent(String(selected.id))}`,
        {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          cache: 'no-store',
        }
      );

      const resData = await res.json().catch(() => null);
      if (!res.ok || !resData?.data) {
        throw new Error(resData?.message || 'Gagal memuat detail pengguna');
      }

      const d = resData.data;
      setDetailUser({
        id: d.id ?? selected.id,
        name: d.name || d.nama || selected.name || 'Pengguna',
        email: d.email || selected.email || '-',
        status: d.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
        registerDate: d.registerDate || d.created_at || selected.registerDate || '-',
        joinedSince: d.joinedSince || 'Data akun aktif',
        lastLogin: d.lastLogin || '-',
        activities: Array.isArray(d.activities) ? d.activities : [],
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat detail pengguna';
      setDetailError(message);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDetailModal = () => {
    if (updatingStatus || exportingPdf) return;
    setIsModalOpen(false);
    setDetailError(null);
  };

  const handleChangeStatus = async (targetStatus?: 'Aktif' | 'Nonaktif') => {
    if (!detailUser || updatingStatus) return;

    const nextStatus: 'Aktif' | 'Nonaktif' =
      targetStatus ?? (detailUser.status === 'Aktif' ? 'Nonaktif' : 'Aktif');

    if (nextStatus === detailUser.status) return;

    setUpdatingStatus(true);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

    try {
      const res = await fetch(
        `${API_URL}/users/web/${encodeURIComponent(String(detailUser.id))}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      const resData = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(resData?.message || 'Gagal memperbarui status pengguna');
      }

      const finalStatus: 'Aktif' | 'Nonaktif' =
        resData?.data?.status === 'Nonaktif' ? 'Nonaktif' : nextStatus;

      setDetailUser((prev) => (prev ? { ...prev, status: finalStatus } : prev));

      if (typeof refetchUsers === 'function') {
        await refetchUsers();
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal memperbarui status pengguna';
      alert(message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleExportPdf = async () => {
    if (!detailUser || exportingPdf) return;

    setExportingPdf(true);
    try {
      const { jsPDF } = await import('jspdf');
      const autoTable = (await import('jspdf-autotable')).default;

      const doc = new jsPDF();

      doc.setFontSize(16);
      doc.text('Detail Pengguna', 14, 18);

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`ID Pengguna: ${detailUser.id}`, 14, 26);
      doc.setTextColor(0);

      autoTable(doc, {
        startY: 32,
        head: [['Informasi Akun', 'Detail']],
        body: [
          ['Nama Lengkap', detailUser.name || '-'],
          ['Email', detailUser.email || '-'],
          ['Status', detailUser.status || '-'],
          ['Tanggal Daftar', detailUser.registerDate || '-'],
          ['Terakhir Login', detailUser.lastLogin || '-'],
        ],
        theme: 'grid',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [217, 119, 6] },
      });

      const afterProfileY =
        (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
          ?.finalY ?? 75;

      doc.setFontSize(12);
      doc.text('Riwayat Aktivitas', 14, afterProfileY + 12);

      const activityRows =
        detailUser.activities.length > 0
          ? detailUser.activities.map((act) => [
              act.date || '-',
              act.action || '-',
              act.feature || '-',
            ])
          : [['-', 'Belum ada riwayat aktivitas tercatat', '-']];

      autoTable(doc, {
        startY: afterProfileY + 16,
        head: [['Tanggal', 'Aksi', 'Fitur']],
        body: activityRows,
        theme: 'striped',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [55, 65, 81] },
      });

      const safeName = String(detailUser.name || 'pengguna')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      doc.save(`detail-pengguna-${safeName || detailUser.id}.pdf`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Gagal mengunduh file PDF';
      alert(message);
    } finally {
      setExportingPdf(false);
    }
  };

  const isActive = detailUser?.status !== 'Nonaktif';

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Data Pengguna</h1>
          <p className="text-xs text-gray-400 mt-1">
            Kelola akun pengguna aplikasi dan status aksesibilitas secara terpusat.
          </p>
        </div>
      </div>

      {/* Stats Cards Component */}
      <UserStatsCards stats={stats} />

      {/* Table Section Component */}
      <UserTableSection
        users={users}
        isLoading={isLoading}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filter={filter}
        setFilter={setFilter}
        onSelectUser={openDetailModal}
      />

      {/* Detail User Modal */}
      {isModalOpen && detailUser && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={closeDetailModal}
        >
          <div
            className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 pb-5 border-b border-gray-100">
              <div>
                <h2 className="text-xl font-bold text-gray-800">Detail Pengguna</h2>
                <p className="text-xs text-gray-400 mt-1">
                  Rincian profil, sinkronisasi alokasi mobile app, dan log aktivitas pengguna.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={exportingPdf}
                  onClick={handleExportPdf}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 text-gray-700 font-semibold text-xs rounded-xl hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {exportingPdf ? 'Mengunduh...' : 'Ekspor PDF'}
                </button>
                <button
                  type="button"
                  disabled={updatingStatus || !isActive}
                  onClick={() => handleChangeStatus('Nonaktif')}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-red-50 text-red-500 font-semibold text-xs rounded-xl hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  {isActive ? 'Bekukan Akun' : 'Akun Dibekukan'}
                </button>
                <button
                  type="button"
                  onClick={closeDetailModal}
                  aria-label="Tutup modal"
                  className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {detailLoading ? (
              <p className="text-xs text-gray-500 py-10 text-center">
                Memuat rincian dan log aktivitas pengguna...
              </p>
            ) : detailError ? (
              <div className="my-5 p-4 rounded-xl bg-red-50 text-red-600 text-xs">
                {detailError}
              </div>
            ) : null}

            {/* Top Section: Avatar Card & User Info Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 my-6">
              <div className="lg:col-span-5 bg-gray-50/70 rounded-2xl border border-gray-200 p-5 flex flex-col items-center justify-center text-center">
                <div className="relative mb-3">
                  <div className="w-20 h-20 rounded-full bg-blue-100 text-blue-500 flex items-center justify-center">
                    <UserIcon className="w-10 h-10" />
                  </div>
                  <CheckCircle2
                    className={`w-5 h-5 fill-white absolute bottom-0 right-0 ${
                      isActive ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  />
                </div>

                <h3 className="text-base font-bold text-gray-800">{detailUser.name}</h3>
                <p className="text-xs text-gray-400 mb-3 break-all">{detailUser.email}</p>

                <span
                  className={`text-xs font-semibold px-4 py-1 rounded-full mb-4 ${
                    isActive
                      ? 'bg-emerald-100 text-emerald-600'
                      : 'bg-red-100 text-red-600'
                  }`}
                >
                  {detailUser.status}
                </span>

                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleChangeStatus()}
                  className="flex items-center gap-2 px-5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 w-full justify-center mb-3 disabled:opacity-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-amber-500" />
                  {updatingStatus ? 'Menyimpan...' : 'Ubah Status'}
                </button>

                <p className="text-[11px] text-gray-400">{detailUser.joinedSince}</p>
              </div>

              <div className="min-w-0 lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-5 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-center mb-5">
                    <h3 className="font-bold text-gray-800 text-sm">Informasi Akun</h3>
                    <span className="text-xs text-gray-400 font-mono">
                      ID: {detailUser.id}
                    </span>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2">
                      <span className="text-gray-400">Nama Lengkap</span>
                      <span className="text-gray-400">:</span>
                      <span className="font-bold text-gray-800 break-words">
                        {detailUser.name}
                      </span>
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2">
                      <span className="text-gray-400">Email</span>
                      <span className="text-gray-400">:</span>
                      <span className="font-bold text-gray-800 break-all">
                        {detailUser.email}
                      </span>
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2 items-center">
                      <span className="text-gray-400">Status</span>
                      <span className="text-gray-400">:</span>
                      <span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md font-semibold text-[11px] inline-block ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-600'
                              : 'bg-red-100 text-red-600'
                          }`}
                        >
                          {detailUser.status}
                        </span>
                      </span>
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2">
                      <span className="text-gray-400">Tanggal Daftar</span>
                      <span className="text-gray-400">:</span>
                      <span className="font-medium text-gray-700">
                        {detailUser.registerDate}
                      </span>
                    </div>

                    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,2fr)] gap-2">
                      <span className="text-gray-400">Terakhir Login</span>
                      <span className="text-gray-400">:</span>
                      <span className="font-bold text-gray-800">
                        {detailUser.lastLogin}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Section: Activity Log */}
            <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5">
              <div className="mb-4">
                <h3 className="font-bold text-gray-800 text-sm">Riwayat Aktivitas</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Aktivitas pengguna di aplikasi (tanpa detail keuangan)
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs text-gray-600">
                  <thead className="bg-gray-50 text-[11px] text-gray-400 uppercase font-semibold border-b border-gray-200">
                    <tr>
                      <th className="p-3 pl-4">TANGGAL</th>
                      <th className="p-3">AKSI</th>
                      <th className="p-3">FITUR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {detailUser.activities.length > 0 ? (
                      detailUser.activities.map((act, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/60">
                          <td className="p-3.5 pl-4 text-gray-500 font-medium">
                            {act.date}
                          </td>
                          <td className="p-3.5 font-bold text-gray-800">{act.action}</td>
                          <td className="p-3.5">
                            {act.feature && act.feature !== '-' ? (
                              <span
                                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold inline-block ${
                                  act.tagBg || 'bg-gray-100 text-gray-700'
                                }`}
                              >
                                {act.feature}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-gray-400">
                          Belum ada riwayat aktivitas tercatat untuk pengguna ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-5 pt-4 border-t border-gray-100 text-xs text-gray-400">
                <p>Menampilkan {detailUser.activities.length} aktivitas terbaru.</p>
                <button
                  type="button"
                  onClick={closeDetailModal}
                  className="text-amber-600 font-bold hover:underline self-start sm:self-auto cursor-pointer"
                >
                  Tutup Detail
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}