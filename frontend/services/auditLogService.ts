import { apiFetch } from '@/lib/api';

export interface AuditLogItem {
  id: string;
  actorName: string;
  actorEmail: string;
  action: string;
  entity: string;
  detail: string;
  createdAt: string;
}

function extractLogs(res: unknown): Record<string, unknown>[] {
  if (Array.isArray(res)) return res as Record<string, unknown>[];
  const obj = res as Record<string, unknown> | null;
  if (Array.isArray(obj?.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(obj?.logs)) return obj.logs as Record<string, unknown>[];
  if (Array.isArray(obj?.auditLogs)) {
    return obj.auditLogs as Record<string, unknown>[];
  }
  return [];
}

function formatDateTime(val: unknown): string {
  if (!val) return '-';
  const d = new Date(String(val));
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const auditLogService = {
  getAuditLogs: async (limit = 50): Promise<AuditLogItem[]> => {
    const res = await apiFetch<unknown>(
      `/audit-logs?limit=${encodeURIComponent(String(limit))}`
    );
    const list = extractLogs(res);

    return list.map((item, idx) => {
      const userObj =
        (item.user as Record<string, unknown> | undefined) ||
        (item.actor as Record<string, unknown> | undefined) ||
        {};
      const detailRaw =
        item.detail ?? item.details ?? item.description ?? item.metadata ?? '';
      const detailStr =
        typeof detailRaw === 'object' && detailRaw !== null
          ? JSON.stringify(detailRaw)
          : String(detailRaw || '-');

      return {
        id: String(item.id ?? idx + 1),
        actorName: String(
          item.userName ||
            item.user_name ||
            item.actorName ||
            userObj.nama ||
            userObj.name ||
            (item.user_id || item.userId
              ? `User #${String(item.user_id || item.userId)}`
              : 'Sistem')
        ),
        actorEmail: String(
          item.userEmail || item.email || userObj.email || '-'
        ),
        action: String(item.action || item.event || item.activity || '-'),
        entity: String(
          item.entity || item.resource || item.feature || item.target || '-'
        ),
        detail: detailStr,
        createdAt: formatDateTime(
          item.created_at || item.createdAt || item.timestamp
        ),
      };
    });
  },
};
