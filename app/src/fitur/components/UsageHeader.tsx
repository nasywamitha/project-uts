import { Calendar, Download } from 'lucide-react';

interface UsageHeaderProps {
  onExport?: () => void;
  canExport?: boolean;
}

export default function UsageHeader({ onExport, canExport = false }: UsageHeaderProps) {
  const now = new Date();
  const monthLabel = now.toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Statistik Penggunaan Fitur</h1>
        <p className="text-xs text-gray-400 mt-1">
          Lihat seberapa sering fitur aplikasi digunakan oleh pengguna.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center justify-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600">
          <Calendar className="w-4 h-4 text-amber-500" /> Periode: {monthLabel}
        </div>
        <button
          type="button"
          onClick={onExport}
          disabled={!canExport}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 hover:bg-gray-50 transition cursor-pointer disabled:opacity-50"
        >
          <Download className="w-4 h-4" /> Ekspor CSV
        </button>
      </div>
    </div>
  );
}
