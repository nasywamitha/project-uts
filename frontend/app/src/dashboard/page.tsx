'use client';

import { useState, useCallback, useRef } from 'react';
import {
  Calendar,
  Download,
  FileSpreadsheet,
  BarChart3,
  X,
  Ban,
  User as UserIcon,
  Edit3,
  CheckCircle2,
} from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';
import { dashboardService } from '@/services/dashboardService';
import { userService } from '@/services/userService';
import DashboardStats, { DashboardStatsData } from './components/DashboardStats';
import ActivityChart from './components/ActivityChart';
import RecentUsersTable from './components/RecentUsersTable';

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

type FeatureItem = {
  name: string;
  val?: string | number;
  percentage?: number;
  count?: number;
  color?: string;
};

const normalizeUserId = (rawId: unknown): string => {
  const str = String(rawId ?? '').trim();
  const withoutPrefix = str.replace(/^USR[-_]?/i, '');
  return withoutPrefix || str;
};

const getCurrentMonthValue = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

const formatMonthLabel = (monthValue: string) => {
  if (!monthValue || !/^\d{4}-\d{2}$/.test(monthValue)) return monthValue;
  const [yearStr, monthStr] = monthValue.split('-');
  const date = new Date(Number(yearStr), Number(monthStr) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthValue;

  const formatted = new Intl.DateTimeFormat('id-ID', {
    month: 'short',
    year: 'numeric',
  }).format(date);

  return `Bulan Ini (${formatted})`;
};

export default function DashboardPage() {
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthValue());
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [isDownloadingCsv, setIsDownloadingCsv] = useState<boolean>(false);
  const monthInputRef = useRef<HTMLInputElement | null>(null);

  const {
    stats,
    chart = [],
    features = [],
    recentUsers = [],
    isLoading,
    error,
  } = useDashboard(selectedMonth) as {
    stats: DashboardStatsData & Record<string, unknown>;
    chart: Record<string, unknown>[];
    features: FeatureItem[];
    recentUsers: Array<{
      id: string | number;
      name: string;
      nama?: string;
      email: string;
      registerDate: string;
      createdAt?: string;
      created_at?: string;
      status: 'Aktif' | 'Nonaktif';
    }>;
    isLoading: boolean;
    error: string | null;
  };

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [detailUser, setDetailUser] = useState<UserDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);

  const selectedYear = selectedMonth.split('-')[0] || String(new Date().getFullYear());

  const handleOpenMonthPicker = () => {
    const input = monthInputRef.current;
    if (!input) return;

    try {
      if (typeof input.showPicker === 'function') {
        input.showPicker();
      } else {
        input.focus();
        input.click();
      }
    } catch {
      input.focus();
      input.click();
    }
  };

  const openDetailModal = useCallback(async (selected: Record<string, unknown>) => {
    const cleanId = normalizeUserId(selected?.id ?? selected?.userId ?? selected?.user_id);
    const initialName = String(selected?.name || selected?.nama || 'Pengguna');
    const initialEmail = String(selected?.email || '-');
    const initialStatus: 'Aktif' | 'Nonaktif' =
      selected?.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif';
    const initialRegisterDate = String(
      selected?.registerDate || selected?.createdAt || selected?.created_at || '-'
    );

    setIsModalOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetailUser({
      id: cleanId,
      name: initialName,
      email: initialEmail,
      status: initialStatus,
      registerDate: initialRegisterDate,
      joinedSince: 'Data akun aktif',
      lastLogin: '-',
      activities: [],
    });

    try {
      const resData = await userService.getUserDetail(cleanId);
      const d = (resData as { data?: Record<string, unknown> })?.data;
      if (!d) {
        throw new Error('Gagal memuat detail pengguna');
      }

      setDetailUser({
        id: (d.id as string | number) ?? cleanId,
        name: String(d.name || d.nama || initialName),
        email: String(d.email || initialEmail),
        status: d.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
        registerDate: String(
          d.registerDate || d.createdAt || d.created_at || initialRegisterDate
        ),
        joinedSince: String(d.joinedSince || 'Data akun aktif'),
        lastLogin: String(d.lastLogin || '-'),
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
    const cleanId = normalizeUserId(detailUser.id);

    try {
      const resData = await userService.updateUserStatus(cleanId, nextStatus);
      const finalStatus: 'Aktif' | 'Nonaktif' =
        (resData as { data?: { status?: string } })?.data?.status === 'Nonaktif'
          ? 'Nonaktif'
          : nextStatus;

      setDetailUser((prev) => (prev ? { ...prev, status: finalStatus } : prev));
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

  const handleDownloadCsv = async () => {
    if (isDownloadingCsv) return;
    setIsDownloadingCsv(true);
    try {
      await dashboardService.downloadReport(selectedMonth);
    } catch (err: unknown) {
      alert(
        err instanceof Error ? err.message : 'Gagal mengunduh laporan CSV.'
      );
    } finally {
      setIsDownloadingCsv(false);
    }
  };

  const handleDownloadReport = async () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);

    try {
      const { jsPDF } = await import('jspdf');
      const autoTable = (await import('jspdf-autotable')).default;

      const doc = new jsPDF();

      doc.setFontSize(16);
      doc.text('Laporan Dashboard', 14, 18);

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Periode: ${formatMonthLabel(selectedMonth)}`, 14, 26);
      doc.setTextColor(0);

      const s = stats || {};
      const statRows = [
        ['Total Pengguna', String(s.totalUsers ?? s.totalPengguna ?? '-')],
        ['Pengguna Aktif', String(s.activeUsers ?? s.penggunaAktif ?? '-')],
        ['Pengguna Baru', String(s.newUsers ?? s.penggunaBaru ?? '-')],
        ['Total Aktivitas', String(s.totalActivities ?? s.totalAktivitas ?? '-')],
      ];

      autoTable(doc, {
        startY: 32,
        head: [['Ringkasan Statistik', 'Nilai']],
        body: statRows,
        theme: 'grid',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [217, 119, 6] },
      });

      const afterStatsY =
        (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
          ?.finalY ?? 75;

      doc.setFontSize(12);
      doc.text('Penggunaan Fitur', 14, afterStatsY + 12);

      const featureRows =
        Array.isArray(features) && features.length > 0
          ? features.map((feat) => [
              String(feat.name ?? '-'),
              String(
                feat.val ??
                  (feat.percentage !== undefined ? `${feat.percentage}%` : feat.count ?? '-')
              ),
            ])
          : [['Belum ada data penggunaan fitur', '-']];

      autoTable(doc, {
        startY: afterStatsY + 16,
        head: [['Fitur', 'Persentase / Nilai']],
        body: featureRows,
        theme: 'striped',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [55, 65, 81] },
      });

      const afterFeaturesY =
        (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
          ?.finalY ?? 120;

      doc.setFontSize(12);
      doc.text('Pengguna Terbaru', 14, afterFeaturesY + 12);

      const recentRows =
        Array.isArray(recentUsers) && recentUsers.length > 0
          ? recentUsers.map((u) => [
              String(u.name ?? u.nama ?? '-'),
              String(u.email ?? '-'),
              String(u.registerDate ?? u.createdAt ?? '-'),
              String(u.status ?? 'Aktif'),
            ])
          : [['Belum ada pengguna terbaru', '-', '-', '-']];

      autoTable(doc, {
        startY: afterFeaturesY + 16,
        head: [['Nama', 'Email', 'Tanggal Daftar', 'Status']],
        body: recentRows,
        theme: 'striped',
        styles: { fontSize: 10 },
        headStyles: { fillColor: [55, 65, 81] },
      });

      doc.save(`laporan-dashboard-${selectedMonth}.pdf`);
    } catch (err: unknown) {
      console.error('Error unduh laporan PDF:', err);
      alert(err instanceof Error ? err.message : 'Gagal mengunduh laporan PDF.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const isActive = detailUser?.status !== 'Nonaktif';

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="relative">
            <button
              type="button"
              onClick={handleOpenMonthPicker}
              className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 text-gray-600 font-semibold text-xs rounded-xl hover:bg-gray-100 transition cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
              <span>{formatMonthLabel(selectedMonth)}</span>
            </button>
            <input
              ref={monthInputRef}
              type="month"
              value={selectedMonth}
              onChange={(e) => {
                if (e.target.value) setSelectedMonth(e.target.value);
              }}
              aria-label="Pilih bulan laporan"
              className="opacity-0 pointer-events-none absolute left-0 bottom-0 w-1 h-1"
              tabIndex={-1}
            />
          </div>

          <button
            type="button"
            disabled={isDownloadingCsv}
            onClick={handleDownloadCsv}
            className="flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 text-gray-700 font-semibold text-xs rounded-xl hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>{isDownloadingCsv ? 'Mengunduh...' : 'Ekspor CSV'}</span>
          </button>

          <button
            type="button"
            disabled={isDownloadingPdf}
            onClick={handleDownloadReport}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white font-semibold text-xs rounded-xl hover:bg-amber-600 transition cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloadingPdf ? 'Mengunduh...' : 'Unduh PDF'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <DashboardStats stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {Array.isArray(chart) && chart.length > 0 ? (
          <div className="lg:col-span-2">
            <ActivityChart data={chart} />
          </div>
        ) : (
          <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-sm font-bold text-gray-800">Aktivitas Pengguna</h3>
                <p className="text-[11px] text-gray-400">Jumlah pengguna aktif per bulan</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 bg-amber-50 text-amber-600 rounded-lg">
                Tahun {selectedYear}
              </span>
            </div>
            <div className="h-64 flex flex-col items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-200 text-xs text-gray-400 gap-2">
              <BarChart3 className="w-8 h-8 text-gray-300" />
              <span>
                {isLoading ? 'Memuat data aktivitas pengguna...' : 'Belum ada data aktivitas pengguna.'}
              </span>
            </div>
          </div>
        )}

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-800 mb-1">Penggunaan Fitur</h3>
            <p className="text-[11px] text-gray-400 mb-4">Fitur yang paling sering digunakan</p>
          </div>

          {!features || features.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-xs text-gray-400 text-center p-4">
              <p>{isLoading ? 'Memuat data fitur...' : 'Belum ada data penggunaan fitur.'}</p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {features.map((feat, i) => {
                const rawPct =
                  feat.percentage ??
                  (typeof feat.val === 'string' ? parseFloat(feat.val) : feat.val) ??
                  feat.count ??
                  0;
                const pctNumber = Math.min(100, Math.max(0, Number(rawPct) || 0));
                const displayVal =
                  feat.val ??
                  (feat.percentage !== undefined
                    ? `${feat.percentage}%`
                    : `${feat.count ?? 0}`);
                const colorVal = String(feat.color || '#f59e0b');
                const isBgClass = colorVal.startsWith('bg-');

                return (
                  <div key={feat.name || i}>
                    <div className="flex justify-between font-semibold mb-1 text-gray-700">
                      <span>{feat.name}</span>
                      <span>{displayVal}</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={`${isBgClass ? colorVal : ''} h-full rounded-full`}
                        style={{
                          width: `${pctNumber}%`,
                          ...(isBgClass ? {} : { backgroundColor: colorVal }),
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div />
        </div>
      </div>

      <RecentUsersTable
        users={recentUsers}
        onSelectUser={(user) => openDetailModal(user as unknown as Record<string, unknown>)}
      />

      {isModalOpen && detailUser && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={closeDetailModal}
        >
          <div
            className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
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
