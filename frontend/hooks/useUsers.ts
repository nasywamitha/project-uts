import { useState, useEffect, useCallback } from 'react';
import { User, UserStats } from '@/types/user';
import { userService } from '@/services/userService';

const AVATAR_COLORS = [
  'bg-amber-100 text-amber-700',
  'bg-indigo-100 text-indigo-600',
  'bg-blue-100 text-blue-600',
  'bg-emerald-100 text-emerald-600',
  'bg-purple-100 text-purple-600',
];

export function useUsers(initialSearch = '') {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats>({
    total: 0,
    active: 0,
    inactive: 0,
    thisMonth: '+0',
  });
  const [filter, setFilter] = useState<'Semua' | 'Aktif' | 'Nonaktif'>('Semua');
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [sort, setSort] = useState<'desc' | 'asc'>('desc');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let active = true;

    userService
      .getAllUsers({
        search: debouncedSearch || undefined,
        status: filter !== 'Semua' ? filter : undefined,
        sort,
      })
      .then((resData) => {
        if (!active) return;

        const rawList = Array.isArray(resData?.data)
          ? resData.data
          : Array.isArray(resData)
            ? (resData as User[])
            : [];

        const formattedData: User[] = rawList.map((item, index) => {
          const displayName = item.nama || item.name || 'Tanpa Nama';
          const rawDate = item.registerDate || item.created_at;
          let formattedDate = '-';
          if (rawDate) {
            const parsed = new Date(rawDate);
            formattedDate = Number.isNaN(parsed.getTime())
              ? String(rawDate)
              : parsed.toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                });
          }

          return {
            id: item.id,
            no: index + 1,
            name: displayName,
            email: item.email || '-',
            role: item.role || 'user',
            status: item.status === 'Nonaktif' ? 'Nonaktif' : 'Aktif',
            registerDate: formattedDate,
            initials: displayName.substring(0, 2).toUpperCase(),
            avatarBg: AVATAR_COLORS[index % AVATAR_COLORS.length],
          };
        });

        setUsers(formattedData);
        setError(null);

        if (resData?.stats) {
          setStats({
            total: resData.stats.totalTerdaftar ?? resData.stats.total ?? 0,
            active: resData.stats.penggunaAktif ?? resData.stats.active ?? 0,
            inactive:
              resData.stats.penggunaNonaktif ?? resData.stats.inactive ?? 0,
            thisMonth: `+${
              resData.stats.pendaftarBulanIni ?? resData.stats.thisMonth ?? 0
            }`,
          });
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Error fetching users:', err);
        setError(
          err instanceof Error ? err.message : 'Gagal mengambil data pengguna.'
        );
        setUsers([]);
        setStats({ total: 0, active: 0, inactive: 0, thisMonth: '+0' });
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, filter, sort, refreshTick]);

  const refetchUsers = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  return {
    users,
    stats,
    filter,
    setFilter,
    searchQuery,
    setSearchQuery,
    sort,
    setSort,
    isLoading,
    error,
    refetchUsers,
  };
}
