'use client';

import { useState, useEffect } from 'react';
import {
  Bot,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { aiService, PendingAiItem } from '@/services/aiService';

export default function AiVerificationPage() {
  const [items, setItems] = useState<PendingAiItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [verifyingItem, setVerifyingItem] = useState<{
    item: PendingAiItem;
    decision: 'approved' | 'rejected';
  } | null>(null);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    aiService
      .getPending()
      .then((data) => {
        if (!active) return;
        setItems(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Gagal memuat daftar verifikasi AI:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat daftar verifikasi AI.'
        );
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

  const handleConfirmVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingItem) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await aiService.verifyAnalysis(verifyingItem.item.id, {
        status: verifyingItem.decision,
        ...(note.trim() ? { note: note.trim() } : {}),
      });

      setItems((prev) => prev.filter((x) => x.id !== verifyingItem.item.id));
      setVerifyingItem(null);
      setNote('');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memverifikasi hasil analisis AI.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredItems = items.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.userName.toLowerCase().includes(q) ||
      item.userEmail.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.promptType.toLowerCase().includes(q) ||
      item.input.toLowerCase().includes(q)
    );
  });

  const getRiskBadge = (risk: string) => {
    const r = risk.toLowerCase();
    if (r.includes('high') || r.includes('tinggi')) {
      return 'bg-red-100 text-red-600';
    }
    if (r.includes('medium') || r.includes('sedang')) {
      return 'bg-amber-100 text-amber-700';
    }
    if (r.includes('low') || r.includes('rendah')) {
      return 'bg-emerald-100 text-emerald-700';
    }
    return 'bg-gray-100 text-gray-600';
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Verifikasi AI</h1>
          <p className="text-xs text-gray-400 mt-1">
            Tinjau dan verifikasi hasil analisis AI Financial Advisor yang masih berstatus pending.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 font-semibold text-xs rounded-xl hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          Muat Ulang
        </button>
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
              placeholder="Cari pengguna, input, atau ringkasan..."
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 w-fit">
            {filteredItems.length} Menunggu Verifikasi
          </span>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Memuat daftar analisis AI pending...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400 flex flex-col items-center gap-2">
            <Bot className="w-8 h-8 text-gray-300" />
            <p>Tidak ada hasil analisis AI yang perlu diverifikasi saat ini.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 rounded-2xl border border-gray-200 bg-gray-50/40 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-gray-800">
                        {item.userName}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        ({item.userEmail})
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-600">
                        {item.promptType}
                      </span>
                      {item.riskLevel !== '-' && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${getRiskBadge(
                            item.riskLevel
                          )}`}
                        >
                          <AlertTriangle className="w-3 h-3" /> Risiko: {item.riskLevel}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1">
                      ID: #{item.id} • {item.createdAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setNote('');
                        setVerifyingItem({ item, decision: 'rejected' });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100 transition cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" /> Tolak
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNote('');
                        setVerifyingItem({ item, decision: 'approved' });
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-white hover:bg-emerald-600 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Setujui
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="bg-white p-3 rounded-xl border border-gray-100">
                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">
                      Input Pengguna
                    </p>
                    <p className="text-gray-700 leading-relaxed">{item.input}</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-100">
                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">
                      Ringkasan Analisis AI
                    </p>
                    <p className="text-gray-800 font-medium leading-relaxed">
                      {item.summary}
                    </p>
                    <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-gray-500">
                      {item.categorySuggestion !== '-' && (
                        <span>
                          Kategori: <strong className="text-gray-700">{item.categorySuggestion}</strong>
                        </span>
                      )}
                      {item.totalAmount !== null && (
                        <span>
                          Nominal:{' '}
                          <strong className="text-gray-700">
                            Rp {Number(item.totalAmount || 0).toLocaleString('id-ID')}
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {(item.insights.length > 0 || item.actionableAdvice.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {item.insights.length > 0 && (
                      <div className="bg-white p-3 rounded-xl border border-gray-100">
                        <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">
                          Insights
                        </p>
                        <ul className="list-disc pl-4 space-y-1 text-gray-600">
                          {item.insights.map((ins, i) => (
                            <li key={i}>{ins}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {item.actionableAdvice.length > 0 && (
                      <div className="bg-white p-3 rounded-xl border border-gray-100">
                        <p className="text-[10px] font-bold text-gray-400 uppercase mb-1">
                          Saran Tindak Lanjut
                        </p>
                        <ul className="list-disc pl-4 space-y-1 text-gray-600">
                          {item.actionableAdvice.map((adv, i) => (
                            <li key={i}>{adv}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {verifyingItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmVerify}
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl border border-gray-100 space-y-4 text-xs"
          >
            <h3 className="text-base font-bold text-gray-800">
              {verifyingItem.decision === 'approved'
                ? 'Setujui Analisis AI'
                : 'Tolak Analisis AI'}
            </h3>
            <p className="text-gray-500">
              Anda akan menandai analisis AI milik{' '}
              <span className="font-bold text-gray-800">
                {verifyingItem.item.userName}
              </span>{' '}
              sebagai{' '}
              <span className="font-bold">{verifyingItem.decision}</span>.
            </p>

            <div>
              <label className="block font-bold text-gray-700 mb-1">
                Catatan Admin (Opsional)
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Tambahkan catatan verifikasi..."
                className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setVerifyingItem(null)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`flex-1 py-2.5 rounded-xl font-bold text-white cursor-pointer disabled:opacity-50 ${
                  verifyingItem.decision === 'approved'
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : 'bg-red-500 hover:bg-red-600'
                }`}
              >
                {isSubmitting ? 'Menyimpan...' : 'Konfirmasi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
