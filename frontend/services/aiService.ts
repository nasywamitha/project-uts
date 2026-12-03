import { apiFetch } from '@/lib/api';

export interface PendingAiItem {
  id: string;
  userName: string;
  userEmail: string;
  promptType: string;
  input: string;
  summary: string;
  categorySuggestion: string;
  totalAmount: number | string | null;
  riskLevel: string;
  insights: string[];
  actionableAdvice: string[];
  status: string;
  createdAt: string;
}

function extractArray(res: unknown): Record<string, unknown>[] {
  if (Array.isArray(res)) return res as Record<string, unknown>[];
  const obj = res as Record<string, unknown> | null;
  if (Array.isArray(obj?.data)) return obj.data as Record<string, unknown>[];
  if (Array.isArray(obj?.items)) return obj.items as Record<string, unknown>[];
  if (Array.isArray(obj?.pending)) return obj.pending as Record<string, unknown>[];
  return [];
}

function parseListField(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((v) => String(v));
  if (typeof val === 'string' && val.trim()) return [val.trim()];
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
  });
}

export const aiService = {
  getPending: async (): Promise<PendingAiItem[]> => {
    const res = await apiFetch<unknown>('/ai/pending');
    const rawList = extractArray(res);

    return rawList.map((item, idx) => {
      const analysis =
        (item.data as Record<string, unknown> | undefined) ||
        (item.result as Record<string, unknown> | undefined) ||
        (item.analysis as Record<string, unknown> | undefined) ||
        (item.output as Record<string, unknown> | undefined) ||
        (item.response as Record<string, unknown> | undefined) ||
        item;

      const userObj = (item.user as Record<string, unknown> | undefined) || {};

      return {
        id: String(item.id ?? idx + 1),
        userName: String(
          item.userName ||
            item.user_name ||
            item.nama ||
            userObj.nama ||
            userObj.name ||
            'Pengguna'
        ),
        userEmail: String(
          item.userEmail || item.user_email || userObj.email || '-'
        ),
        promptType: String(
          item.promptType || item.prompt_type || 'financial_insight'
        ),
        input: String(item.input || item.prompt || '-'),
        summary: String(
          analysis?.summary || item.summary || 'Ringkasan analisis AI tersedia.'
        ),
        categorySuggestion: String(
          analysis?.category_suggestion ||
            analysis?.categorySuggestion ||
            item.category_suggestion ||
            '-'
        ),
        totalAmount:
          (analysis?.total_amount as number | string | undefined) ??
          (analysis?.totalAmount as number | string | undefined) ??
          (item.total_amount as number | string | undefined) ??
          null,
        riskLevel: String(
          analysis?.risk_level || analysis?.riskLevel || item.risk_level || '-'
        ),
        insights: parseListField(analysis?.insights ?? item.insights),
        actionableAdvice: parseListField(
          analysis?.actionable_advice ??
            analysis?.actionableAdvice ??
            item.actionable_advice
        ),
        status: String(
          item.verificationStatus ||
            item.verification_status ||
            item.status ||
            'pending'
        ),
        createdAt: formatDateTime(item.created_at || item.createdAt),
      };
    });
  },

  verifyAnalysis: async (
    id: string | number,
    payload: { status: 'approved' | 'rejected'; note?: string }
  ) => {
    return apiFetch<unknown>(`/ai/${encodeURIComponent(String(id))}/verify`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
};
