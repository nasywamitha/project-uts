'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, UserPlus, ShieldAlert, Info, Search, LogOut, Settings } from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { settingsService } from '@/services/settingsService';

type NotifType = 'user' | 'security' | 'system';

interface NotificationItem {
  id: string | number;
  title: string;
  desc: string;
  time: string;
  isRead: boolean;
  type?: NotifType;
  link?: string;
}

const rawBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const API_URL = rawBaseUrl.replace(/\/+$/, '');
const POLL_INTERVAL_MS = 15000;
const READ_IDS_STORAGE_KEY = 'uku_read_notification_ids';

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [];

const getReadIdsFromStorage = (): Set<string> => {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(READ_IDS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
};

const saveReadIdsToStorage = (ids: Set<string>) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(READ_IDS_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Abaikan jika storage tidak tersedia
  }
};

const getNotifVisual = (type?: NotifType) => {
  switch (type) {
    case 'user':
      return { icon: UserPlus, color: 'text-blue-500 bg-blue-50' };
    case 'security':
      return { icon: ShieldAlert, color: 'text-red-500 bg-red-50' };
    default:
      return { icon: Info, color: 'text-amber-500 bg-amber-50' };
  }
};

export default function Header() {
  const { user } = useAuth() as { user: any };

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(DEFAULT_NOTIFICATIONS);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loadingLogout, setLoadingLogout] = useState(false);
  const [profileFallback, setProfileFallback] = useState<{
    name?: string;
    email?: string;
    role?: string;
  } | null>(null);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    let active = true;
    settingsService
      .getProfile()
      .then((res: any) => {
        if (!active) return;
        const data = res?.data || res;
        if (data) {
          setProfileFallback({
            name: data.name || data.nama,
            email: data.email,
            role: data.role,
          });
        }
      })
      .catch(() => {
        // Biarkan pakai data dari useAuth bila endpoint profil belum merespons
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchRealtimeNotifications = useCallback(async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const readIds = getReadIdsFromStorage();

    try {
      const res = await fetch(`${API_URL}/notifications`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const json = await res.json();
      const list = Array.isArray(json) ? json : json?.data || [];

      if (Array.isArray(list)) {
        const mapped: NotificationItem[] = list.map((item: any, idx: number) => {
          const id = item.id ?? `notif-${idx}`;
          const isAlreadyRead = Boolean(item.isRead ?? item.is_read) || readIds.has(String(id));
          return {
            id,
            title: item.title || item.judul || 'Notifikasi Baru',
            desc: item.desc || item.deskripsi || item.message || '',
            time: item.time || item.waktu || 'Baru saja',
            isRead: isAlreadyRead,
            type: item.type || 'system',
            link: item.link || '/notifikasi',
          };
        });
        setNotifications(mapped);
        return;
      }
    } catch {
      // Pertahankan daftar dari state/database tanpa menyisipkan dummy
    }

    setNotifications((prev) =>
      prev.map((item) => ({
        ...item,
        isRead: item.isRead || readIds.has(String(item.id)),
      }))
    );
  }, []);

  useEffect(() => {
    fetchRealtimeNotifications();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchRealtimeNotifications();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchRealtimeNotifications();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [fetchRealtimeNotifications]);

  const markItemAsRead = async (id: string | number) => {
    const readIds = getReadIdsFromStorage();
    readIds.add(String(id));
    saveReadIdsToStorage(readIds);

    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    try {
      await fetch(`${API_URL}/notifications/${encodeURIComponent(String(id))}/read`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch {
      // Abaikan jika endpoint PATCH belum tersedia di backend
    }
  };

  const handleMarkAllRead = async () => {
    const readIds = getReadIdsFromStorage();
    notifications.forEach((item) => readIds.add(String(item.id)));
    saveReadIdsToStorage(readIds);

    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    try {
      await fetch(`${API_URL}/notifications/read-all`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch {
      // Abaikan jika endpoint PATCH belum tersedia di backend
    }
  };

  const displayName =
    user?.name || user?.nama || profileFallback?.name || 'Admin';
  const displayEmail =
    user?.email || profileFallback?.email || '-';
  const displayRole =
    user?.role || profileFallback?.role || 'Admin';

  const getInitials = (name: string) => {
    const clean = (name || 'Admin').trim();
    if (!clean) return 'AD';
    return clean
      .split(/\s+/)
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const handleLogout = async () => {
    setLoadingLogout(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      localStorage.removeItem('userName');
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userRole');

      document.cookie = 'token=; path=/; max-age=0; SameSite=Lax';
      window.location.href = '/login';
    }
  };

  return (
    <header className="flex justify-between items-center gap-2 sm:gap-4 mb-6 sm:mb-8 relative z-40">
      {/* Input Pencarian Global Header */}
      <div className="relative w-32 sm:w-72 lg:w-96 shrink">
        <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
        <input
          type="text"
          placeholder="Cari transaksi, pengguna, data..."
          suppressHydrationWarning
          className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </div>

      {/* Notifikasi & Profil Admin */}
      <div className="flex items-center gap-2 sm:gap-4 relative shrink-0">
        {/* Tombol Lonceng Notifikasi */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              const nextOpen = !isNotifOpen;
              setIsNotifOpen(nextOpen);
              setIsProfileOpen(false);
              if (nextOpen) {
                fetchRealtimeNotifications();
              }
            }}
            className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition relative bg-white cursor-pointer"
          >
            <Bell className="w-4 h-4 text-gray-600" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Dropdown Menu Notifikasi */}
          {isNotifOpen && (
            <div className="absolute right-0 mt-3 w-[min(20rem,calc(100vw-5rem))] bg-white rounded-2xl border border-gray-200 shadow-xl z-50 overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-xs text-gray-800">Notifikasi</h4>
                  <span className="bg-amber-100 text-amber-700 font-semibold px-2 py-0.5 rounded-full text-[10px]">
                    {unreadCount} Baru
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] text-amber-600 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3 h-3" /> Tandai Dibaca
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-400">
                    Belum ada notifikasi dari database.
                  </div>
                ) : (
                  notifications.map((item) => {
                    const { icon: Icon, color } = getNotifVisual(item.type);
                    return (
                      <Link
                        key={item.id}
                        href={item.link || '/notifikasi'}
                        onClick={() => {
                          markItemAsRead(item.id);
                          setIsNotifOpen(false);
                        }}
                        className={`p-3.5 flex gap-3 hover:bg-gray-50 transition block ${
                          !item.isRead ? 'bg-amber-50/20' : ''
                        }`}
                      >
                        <div className={`p-2 rounded-xl h-fit ${color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs font-bold text-gray-800">{item.title}</p>
                          <p className="text-[11px] text-gray-500 mt-0.5 leading-snug">{item.desc}</p>
                          <span className="text-[10px] text-gray-400 mt-1.5 block">{item.time}</span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>

              <Link
                href="/notifikasi"
                onClick={() => setIsNotifOpen(false)}
                className="block text-center py-3 bg-gray-50 text-xs font-bold text-amber-600 hover:bg-gray-100 transition border-t border-gray-100"
              >
                Lihat Semua Notifikasi →
              </Link>
            </div>
          )}
        </div>

        {/* Profil Admin & Dropdown Logout */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsProfileOpen(!isProfileOpen);
              setIsNotifOpen(false);
            }}
            className="flex items-center gap-3 focus:outline-none hover:opacity-80 transition cursor-pointer p-1 rounded-xl"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold text-xs">
              {getInitials(displayName)}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-bold text-gray-800 leading-tight">
                {displayName}
              </p>
              <p className="text-[10px] text-gray-400">{displayRole}</p>
            </div>
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-3 w-56 bg-white rounded-2xl border border-gray-200 shadow-2xl z-50 overflow-hidden">
              <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                <p className="text-xs font-bold text-gray-800">{displayName}</p>
                <p className="text-[11px] text-gray-500 truncate mt-0.5">
                  {displayEmail}
                </p>
              </div>

              <div className="p-1.5">
                <Link
                  href="/pengaturan"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 rounded-xl transition font-medium cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-gray-400" />
                  Pengaturan Akun
                </Link>
              </div>

              <div className="p-1.5 border-t border-gray-100 bg-gray-50/30">
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loadingLogout}
                  className="w-full flex items-center justify-between px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-xl transition font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <LogOut className="w-4 h-4 text-red-500" />
                    {loadingLogout ? 'Keluar...' : 'Keluar Sesi'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}