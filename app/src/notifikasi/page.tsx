'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bell, RefreshCw, UserPlus, Info } from 'lucide-react';
import {
  notificationService,
  NotificationItem,
} from '@/services/notificationService';

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    notificationService
      .getNotifications()
      .then((list) => {
        if (!active) return;
        setItems(list);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Gagal memuat notifikasi:', err);
        setError(err instanceof Error ? err.message : 'Gagal memuat notifikasi.');
        setItems([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  const handleRefresh = () => {
    setIsLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Notifikasi Sistem</h1>
          <p className="text-xs text-gray-400 mt-1">
            Pemberitahuan pendaftaran pengguna terbaru dan aktivitas penting secara realtime.
          </p>
        </div>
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

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs divide-y divide-gray-100">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-gray-400">
            Memuat notifikasi...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
            <Bell className="w-8 h-8 text-gray-300" />
            <p>Belum ada notifikasi saat ini.</p>
          </div>
        ) : (
          items.map((item) => {
            const isUserNotif =
              item.title.toLowerCase().includes('pengguna') ||
              item.link.startsWith('/pengguna/');
            const Icon = isUserNotif ? UserPlus : Info;
            const badgeColor = isUserNotif
              ? 'bg-blue-50 text-blue-500'
              : 'bg-amber-50 text-amber-500';

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-gray-50/50 transition"
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2.5 rounded-xl shrink-0 ${badgeColor}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-gray-800">{item.title}</p>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600">
                        {item.type}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
                    <p className="text-[11px] text-gray-400 mt-1.5">{item.time}</p>
                  </div>
                </div>
                {item.link && item.link !== '/notifikasi' && (
                  <Link
                    href={item.link}
                    className="px-3 py-1.5 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-lg text-xs font-semibold shrink-0 transition"
                  >
                    Lihat
                  </Link>
                )}
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
