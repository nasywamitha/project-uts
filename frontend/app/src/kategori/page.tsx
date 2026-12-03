'use client';

import { useState, useEffect } from 'react';
import CategoryForm from './components/CategoryForm';
import EditCategoryModal from './components/EditCategoryModal';
import DeleteCategoryModal from './components/DeleteCategoryModal';
import { iconMap } from '@/lib/iconMap';
import {
  categoryService,
  CategoryType,
  formatCategoryTypeLabel,
  normalizeCategoryType,
} from '@/services/categoryService';
import { Plus, FolderTree } from 'lucide-react';

type Category = {
  id: string;
  name: string;
  icon: string;
  type: string;
};

export default function CategoryPage() {
  const [activeTab, setActiveTab] = useState<CategoryType>('expense');
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  useEffect(() => {
    let active = true;

    categoryService
      .getWebCategories(activeTab)
      .then((res) => {
        if (!active) return;
        const wrapped = res as { data?: unknown };
        const rawList = Array.isArray(wrapped?.data)
          ? wrapped.data
          : Array.isArray(res)
            ? res
            : [];

        const formattedCategories: Category[] = (
          rawList as Array<Record<string, unknown>>
        ).map((item) => ({
          id: String(item.id),
          name: String(item.name ?? ''),
          icon: String(item.icon ?? 'utensils'),
          type: normalizeCategoryType(String(item.type ?? activeTab)),
        }));

        setCategories(formattedCategories);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Error fetching categories:', err);
        setError(err instanceof Error ? err.message : 'Gagal memuat kategori.');
        setCategories([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, refreshTick]);

  const triggerRefresh = () => {
    setIsLoading(true);
    setRefreshTick((t) => t + 1);
  };

  const confirmDelete = async () => {
    if (!selectedCategory) return;
    try {
      await categoryService.deleteWebCategory(selectedCategory.id);
      setIsDeleteModalOpen(false);
      setSelectedCategory(null);
      triggerRefresh();
    } catch (err: unknown) {
      console.error('Error deleting category:', err);
      alert(err instanceof Error ? err.message : 'Gagal menghapus kategori.');
    }
  };

  const activeLabel = formatCategoryTypeLabel(activeTab);

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Kategori Keuangan</h1>
          <p className="text-xs text-gray-400 mt-1">
            Kelola kategori yang tersedia di aplikasi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Kategori</span>
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <div className="flex w-full sm:w-fit gap-2 mb-6 bg-gray-100 p-1 rounded-xl">
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setActiveTab('expense');
          }}
          className={`flex-1 sm:flex-none px-4 sm:px-5 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeTab === 'expense' ? 'bg-amber-500 text-white' : 'text-gray-500'
          }`}
        >
          Pengeluaran
        </button>
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setActiveTab('income');
          }}
          className={`flex-1 sm:flex-none px-4 sm:px-5 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
            activeTab === 'income' ? 'bg-amber-500 text-white' : 'text-gray-500'
          }`}
        >
          Pemasukan
        </button>
      </div>

      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              activeTab === 'expense' ? 'bg-red-500' : 'bg-emerald-500'
            }`}
          />
          <h2 className="font-bold text-gray-800 text-sm">Kategori {activeLabel}</h2>
          <span
            className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              activeTab === 'expense'
                ? 'bg-red-100 text-red-600'
                : 'bg-emerald-100 text-emerald-600'
            }`}
          >
            {categories.length} Kategori
          </span>
        </div>
        <span className="text-xs text-gray-400">
          {activeTab === 'expense'
            ? 'Kebutuhan alokasi biaya'
            : 'Kategori pemasukan yang tersedia'}
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm text-gray-600">
          <thead className="bg-gray-50 text-[11px] text-gray-400 uppercase font-semibold border-b border-gray-200">
            <tr>
              <th className="p-4 pl-6">Nama Kategori</th>
              <th className="p-4 text-center">Ikon</th>
              <th className="p-4 text-center">Tipe</th>
              <th className="p-4 text-right pr-6">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-xs text-gray-400">
                  Memuat daftar kategori...
                </td>
              </tr>
            ) : categories.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-6 text-center text-xs text-gray-400">
                  Belum ada kategori {activeLabel.toLowerCase()}.
                </td>
              </tr>
            ) : (
              categories.map((item) => {
                const IconComponent = iconMap[item.icon];
                return (
                  <tr key={item.id} className="hover:bg-gray-50/60">
                    <td className="p-4 pl-6 font-bold text-gray-800">{item.name}</td>
                    <td className="p-4 text-center">
                      <div className="w-9 h-9 bg-amber-100/70 text-amber-600 rounded-xl inline-flex items-center justify-center">
                        {IconComponent ? (
                          <IconComponent className="w-5 h-5" />
                        ) : (
                          <FolderTree className="w-4 h-4" />
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <span className="bg-indigo-50 text-indigo-500 px-3 py-1 rounded-full text-xs font-medium inline-block">
                        {formatCategoryTypeLabel(item.type)}
                      </span>
                    </td>
                    <td className="p-4 text-right pr-6 space-x-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(item);
                          setIsEditModalOpen(true);
                        }}
                        className="text-xs font-semibold text-gray-500 hover:text-amber-600 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory(item);
                          setIsDeleteModalOpen(true);
                        }}
                        className="text-xs font-semibold text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl border border-gray-100 relative">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 text-lg font-bold cursor-pointer"
            >
              ✕
            </button>
            <CategoryForm
              defaultType={activeTab}
              onSuccess={() => {
                setIsAddModalOpen(false);
                triggerRefresh();
              }}
            />
          </div>
        </div>
      )}

      <EditCategoryModal
        key={editingCategory?.id || 'edit-none'}
        isOpen={isEditModalOpen}
        category={editingCategory}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingCategory(null);
        }}
        onSuccess={triggerRefresh}
      />

      <DeleteCategoryModal
        isOpen={isDeleteModalOpen}
        category={selectedCategory}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmDelete}
      />
    </>
  );
}
