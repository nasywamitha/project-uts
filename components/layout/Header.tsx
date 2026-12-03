'use client';

import { useEffect, useState, FormEvent } from 'react';
import { Bell, Check, UserPlus, Info, Search, LogOut, Settings } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { settingsService } from '@/services/settingsService';
import { logoutAdmin } from '@/services/authService';
import {
  notificationService,
  NotificationItem,
} from '@/services/notificationService';
import { clearAuthStorage } from '@/lib/api';

export default function Header() {
  const { user } = useAuth();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState('');
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loadingLogout, setLoadingLogout] = useState(false);
  const [profileFallback, setProfileFallback] = useState<{
    name?: string;
    email?: string;
    role?: string;
  } | null>(null);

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

    const loadNotifications = () => {
      notificationService
        .getNotifications()
        .then((items) => {
          if (active) setNotifications(items);
        })
        .catch(() => {
          if (active) setNotifications([]);
        });
    };

    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const displayName =
    user?.name || profileFallback?.name || 'Admin';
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

  const unreadCount = notifications.filter(
    (item) => !item.isRead && !readIds[item.id]
  ).length;

  const markAllRead = () => {
    const next: Record<string, boolean> = {};
    notifications.forEach((n) => {
      next[n.id] = true;
    });
    setReadIds(next);
  };

  const handleGlobalSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) {
      router.push('/pengguna');
      return;
    }
    router.push(`/pengguna?search=${encodeURIComponent(q)}`);
  };

  const handleLogout = async () => {
    setLoadingLogout(true);
    try {
      await logoutAdmin();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      clearAuthStorage();
      window.location.href = '/login';
    }
  };

  return (
    <header className="flex justify-between items-center gap-2 sm:gap-4 mb-6 sm:mb-8 relative z-40">
      {/* Input Pencarian Global Header */}
      <form onSubmit={handleGlobalSearch} className="relative w-32 sm:w-72 lg:w-96 shrink">
        <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Cari pengguna berdasarkan nama/email..."
          className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </form>

      {/* Notifikasi & Profil Admin */}
      <div className="flex items-center gap-2 sm:gap-4 relative shrink-0">
        {/* Tombol Lonceng Notifikasi */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setIsNotifOpen(!isNotifOpen);
              setIsProfileOpen(false);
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
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-[11px] text-amber-600 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" /> Tandai Dibaca
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-400">
                    Belum ada notifikasi terbaru.
                  </div>
                ) : (
                  notifications.slice(0, 6).map((item) => {
                    const isRead = item.isRead || Boolean(readIds[item.id]);
                    const isUserNotif =
                      item.title.toLowerCase().includes('pengguna') ||
                      item.link.startsWith('/pengguna/');
                    const Icon = isUserNotif ? UserPlus : Info;
                    const color = isUserNotif
                      ? 'text-blue-500 bg-blue-50'
                      : 'text-amber-500 bg-amber-50';

                    return (
                      <Link
                        key={item.id}
                        href={item.link}
                        onClick={() => {
                          setReadIds((prev) => ({ ...prev, [item.id]: true }));
                          setIsNotifOpen(false);
                        }}
                        className={`p-3.5 flex gap-3 hover:bg-gray-50 transition block ${
                          !isRead ? 'bg-amber-50/20' : ''
                        }`}
                      >
                        <div className={`p-2 rounded-xl h-fit ${color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-gray-800 truncate">{item.title}</p>
                          <p className="text-[11px] text-gray-500 mt-0.5 leading-snug line-clamp-2">
                            {item.desc}
                          </p>
                          <span className="text-[10px] text-gray-400 mt-1.5 block">
                            {item.time}
                          </span>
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
