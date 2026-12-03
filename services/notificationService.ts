import { apiFetch } from '@/lib/api';

export interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  type: string;
  status: string;
  isRead: boolean;
  link: string;
}

function formatTime(value: unknown): string {
  if (!value) return 'Baru saja';
  const str = String(value);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) {
    return str;
  }
  return parsed.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function extractList(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.notifications)) return payload.notifications;
  if (Array.isArray(payload?.data?.notifications)) return payload.data.notifications;
  return [];
}

export const notificationService = {
  getNotifications: async (): Promise<NotificationItem[]> => {
    const res = await apiFetch<any>('/notifications');
    const raw = extractList(res);

    return raw.map((item: any, idx: number) => {
      const id = String(item.id ?? idx + 1);
      const userId = item.userId ?? item.user_id;
      const userName = item.nama || item.name || item.userName;
      const userEmail = item.email || item.userEmail;

      const title =
        item.title ||
        (userName ? 'Pendaftaran Pengguna Baru' : item.type ? `Notifikasi ${item.type}` : 'Notifikasi Sistem');

      const desc =
        item.desc ||
        item.description ||
        item.pesan ||
        item.message ||
        (userName
          ? `${userName}${userEmail ? ` (${userEmail})` : ''} baru saja mendaftar.`
          : 'Aktivitas terbaru pada sistem UKu.');

      const time = formatTime(
        item.time || item.tanggal || item.created_at || item.createdAt
      );

      const link =
        item.link ||
        (userId ? `/pengguna/${userId}` : '/notifikasi');

      return {
        id,
        title: String(title),
        desc: String(desc),
        time,
        type: String(item.type || 'Sistem'),
        status: String(item.status || 'Aktif'),
        isRead: Boolean(item.isRead ?? item.is_read ?? false),
        link,
      };
    });
  },
};
