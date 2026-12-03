'use client';

import { useState, useEffect } from 'react';
import { ScrollText, RefreshCw, Search } from 'lucide-react';
import { auditLogService, AuditLogItem } from '@/services/auditLogService';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [limit, setLimit] = useState<number>(50);
  const [refreshTick, setRefreshTick] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    auditLogService
      .getAuditLogs(limit)
      .then((data) => {
        if (!active) return;
        setLogs(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Gagal memuat audit log:', err);
        setError(err instanceof Error ? err.message : 'Gagal memuat audit log.');
        setLogs([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [limit, refreshTick]);

  const handleRefresh = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  };

  const filteredLogs = logs.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.actorName.toLowerCase().includes(q) ||
      item.actorEmail.toLowerCase().includes(q) ||
      item.action.toLowerCase().includes(q) ||
      item.entity.toLowerCase().includes(q) ||
      item.detail.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Audit Log Sistem</h1>
          <p className="text-xs text-gray-400 mt-1">
            Pantau riwayat aktivitas pengguna dan perubahan penting di dalam sistem.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={limit}
            onChange={(e) => {
              setIsLoading(true);
              setLimit(Number(e.target.value));
            }}
            aria-label="Jumlah Log"
            className="px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 focus:outline-none cursor-pointer"
          >
            <option value={25}>25 Log Terbaru</option>
            <option value={50}>50 Log Terbaru</option>
            <option value={100}>100 Log Terbaru</option>
          </select>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 font-semibold text-xs rounded-xl hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari aksi, aktor, atau detail..."
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
          <span className="text-xs text-gray-400">
            Menampilkan {filteredLogs.length} entri log
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs text-gray-600">
            <thead className="bg-gray-50 text-[11px] text-gray-400 uppercase font-semibold border-b border-gray-200">
              <tr>
                <th className="p-3 pl-4">WAKTU</th>
                <th className="p-3">AKTOR</th>
                <th className="p-3">AKSI</th>
                <th className="p-3">MODUL / ENTITAS</th>
                <th className="p-3 pr-4">DETAIL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    Memuat audit log sistem...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-2">
                      <ScrollText className="w-7 h-7 text-gray-300" />
                      <span>Belum ada data audit log.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50/60">
                    <td className="p-4 pl-4 text-gray-500 whitespace-nowrap">
                      {log.createdAt}
                    </td>
                    <td className="p-4">
                      <p className="font-bold text-gray-800">{log.actorName}</p>
                      {log.actorEmail !== '-' && (
                        <p className="text-[10px] text-gray-400">{log.actorEmail}</p>
                      )}
                    </td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-semibold text-[11px] inline-block">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-4 text-gray-700 font-medium">{log.entity}</td>
                    <td className="p-4 pr-4 text-gray-500 max-w-md truncate" title={log.detail}>
                      {log.detail}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
