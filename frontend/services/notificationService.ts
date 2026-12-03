import { apiFetch } from '@/lib/api';

export type NotifType = 'user' | 'security' | 'system';

export interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  type: NotifType;
  status: string;
  isRead: boolean;
  link: string;
}

function formatTime(value: unknown): string {
  if (!value) return 'Baru saja';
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

function extractList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  const obj = payload as Record<string, unknown> | null;
  if (Array.isArray(obj?.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(obj?.notifications)) {
    return obj.notifications as Record<string, unknown>[];
  }
  return [];
}

export const notificationService = {
  getNotifications: async (): Promise<NotificationItem[]> => {
    const res = await apiFetch<unknown>('/notifications');
    const raw = extractList(res);

    return raw.map((item, idx) => {
      const id = String(item.id ?? `notif-${idx}`);
      const userId = item.userId ?? item.user_id;
      const userName = item.nama || item.name || item.userName;
      const userEmail = item.email || item.userEmail;

      const title =
        item.title ||
        item.judul ||
        (userName ? 'Pendaftaran Pengguna Baru' : 'Notifikasi Baru');

      const desc =
        item.desc ||
        item.deskripsi ||
        item.description ||
        item.pesan ||
        item.message ||
        (userName
          ? `${String(userName)}${userEmail ? ` (${String(userEmail)})` : ''} baru saja mendaftar.`
          : '');

      const rawType = String(item.type || '').toLowerCase();
      const type: NotifType =
        rawType === 'user' || Boolean(userId || userName)
          ? 'user'
          : rawType === 'security'
            ? 'security'
            : 'system';

      const link = String(
        item.link || (userId ? `/pengguna/${String(userId)}` : '/notifikasi')
      );

      return {
        id,
        title: String(title),
        desc: String(desc),
        time: formatTime(
          item.time || item.waktu || item.tanggal || item.created_at || item.createdAt
        ),
        type,
        status: String(item.status || 'Aktif'),
        isRead: Boolean(item.isRead ?? item.is_read ?? false),
        link,
      };
    });
  },

  markAsRead: async (id: string) => {
    return apiFetch(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  markAllAsRead: async () => {
    return apiFetch('/notifications/read-all', {
      method: 'PATCH',
    });
  },
};
