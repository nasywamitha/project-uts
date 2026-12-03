'use client';

import { Calendar, Download, BarChart3 } from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';
import DashboardStats from './components/DashboardStats';
import ActivityChart from './components/ActivityChart';
import RecentUsersTable from './components/RecentUsersTable';

function formatMonthLabel(monthStr: string): string {
  if (!monthStr) return '-';
  const [year, month] = monthStr.split('-').map(Number);
  if (!year || !month) return monthStr;
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
}

export default function DashboardPage() {
  const {
    stats,
    chart = [],
    features = [],
    recentUsers = [],
    month,
    setMonth,
    isLoading,
    isExporting,
    error,
    exportCsv,
  } = useDashboard();

  const selectedYear = month?.split('-')[0] || String(new Date().getFullYear());

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-xs text-gray-400 mt-1">
            Ringkasan statistik pengguna dan aktivitas sistem UKu ({formatMonthLabel(month)}).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <label className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 text-gray-700 font-semibold text-xs rounded-xl hover:bg-gray-100 transition cursor-pointer">
            <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-label="Filter Bulan Dashboard"
              className="bg-transparent text-xs font-semibold text-gray-700 focus:outline-none cursor-pointer"
            />
          </label>
          <button
            type="button"
            onClick={exportCsv}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-white font-semibold text-xs rounded-xl hover:bg-amber-600 transition cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            {isExporting ? 'Mengunduh...' : 'Unduh Laporan'}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <DashboardStats stats={stats} />

      {/* Charts & Feature Usage Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grafik Aktivitas Pengguna */}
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
                {isLoading ? 'Memuat data aktivitas...' : 'Belum ada data aktivitas pengguna.'}
              </span>
            </div>
          </div>
        )}

        {/* Penggunaan Fitur */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-800 mb-1">Penggunaan Fitur</h3>
            <p className="text-[11px] text-gray-400 mb-4">Fitur yang paling sering digunakan</p>
          </div>

          {!features || features.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-xs text-gray-400 text-center p-4">
              <p>{isLoading ? 'Memuat penggunaan fitur...' : 'Belum ada data penggunaan fitur.'}</p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {features.map((feat: any, i: number) => {
                const rawPct =
                  feat.percentage ??
                  (typeof feat.val === 'string'
                    ? parseFloat(feat.val)
                    : feat.val) ??
                  feat.count ??
                  0;
                const pctNumber = Math.min(100, Math.max(0, Number(rawPct) || 0));
                const displayVal =
                  feat.percentage !== undefined
                    ? `${feat.percentage}%`
                    : feat.val ?? `${feat.count ?? 0}`;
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

      {/* Recent Users Table Component */}
      <RecentUsersTable users={recentUsers} />
    </>
  );
}
