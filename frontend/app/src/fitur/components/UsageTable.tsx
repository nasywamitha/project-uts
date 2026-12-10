'use client';

import { useState } from 'react';
import {
  SlidersHorizontal,
  Receipt,
  PieChart as PieChartIcon,
  Wallet,
  PiggyBank,
  Bot,
} from 'lucide-react';

type DetailItem = {
  id?: string | number;
  name: string;
  desc?: string;
  iconType?: string;
  iconBg?: string;
  usage?: string | number;
  status?: string;
  statusBg?: string;
};

export interface UsageTableProps {
  details?: DetailItem[];
  isLoading?: boolean;
  statusFilter?: string;
  onStatusFilterChange?: (status: string) => void;
  statusOptions?: string[];
}

export default function UsageTable({
  details,
  isLoading = false,
  statusFilter,
  onStatusFilterChange,
  statusOptions,
}: UsageTableProps) {
  const [localStatusFilter, setLocalStatusFilter] = useState<string>('ALL');

  const activeFilter =
    statusFilter !== undefined ? statusFilter : localStatusFilter;

  const handleFilterChange = (nextValue: string) => {
    if (onStatusFilterChange) {
      onStatusFilterChange(nextValue);
    } else {
      setLocalStatusFilter(nextValue);
    }
  };

  const renderIcon = (type?: string) => {
    switch (type) {
      case 'receipt':
        return <Receipt className="w-4 h-4" />;
      case 'pie-chart':
        return <PieChartIcon className="w-4 h-4" />;
      case 'wallet':
        return <Wallet className="w-4 h-4" />;
      case 'piggy':
        return <PiggyBank className="w-4 h-4" />;
      case 'bot':
        return <Bot className="w-4 h-4" />;
      default:
        return <Receipt className="w-4 h-4" />;
    }
  };

  const list = Array.isArray(details) ? details : [];

  const derivedStatuses = Array.from(
    new Set([
      ...(statusOptions ?? []),
      ...list.map((d) => String(d.status || '').trim()).filter(Boolean),
    ])
  );

  if (
    activeFilter &&
    activeFilter !== 'ALL' &&
    activeFilter !== 'Semua' &&
    !derivedStatuses.includes(activeFilter)
  ) {
    derivedStatuses.push(activeFilter);
  }

  const filtered =
    !activeFilter || activeFilter === 'ALL' || activeFilter === 'Semua'
      ? list
      : list.filter(
          (item) =>
            String(item.status || '').toLowerCase() ===
            activeFilter.toLowerCase()
        );

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
        <div>
          <h3 className="font-bold text-gray-800 text-sm">
            Rincian Pertumbuhan Fitur
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Tingkat penggunaan dan status performa fitur
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400" />
          <select
            value={activeFilter}
            onChange={(e) => handleFilterChange(e.target.value)}
            aria-label="Filter Status Fitur"
            className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-600 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Semua Status</option>
            {derivedStatuses.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-xs text-gray-600">
          <thead className="bg-gray-50 text-[11px] text-gray-400 uppercase font-semibold border-b border-gray-200">
            <tr>
              <th className="p-3 pl-4">NAMA FITUR</th>
              <th className="p-3">PENGGUNAAN</th>
              <th className="p-3 text-center pr-4">STATUS KINERJA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr>
                <td colSpan={3} className="text-center p-6 text-gray-400">
                  Memuat rincian fitur...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={3} className="text-center p-6 text-gray-400">
                  Belum ada data rincian fitur.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id ?? item.name} className="hover:bg-gray-50/60">
                  <td className="p-4 pl-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          item.iconBg || 'bg-amber-50 text-amber-600'
                        }`}
                      >
                        {renderIcon(item.iconType)}
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 text-xs">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-gray-400">{item.desc}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 font-bold text-gray-800">{item.usage}</td>
                  <td className="p-4 text-center pr-4">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold inline-block ${
                        item.statusBg || 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}