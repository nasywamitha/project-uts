'use client';

import { Suspense, useState, FormEvent } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, X } from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { registerUser } from '@/services/authService';
import UserStatsCards from './components/UserStatsCards';
import UserTableSection from './components/UserTableSection';

function UsersPageContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const {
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
    refetch,
  } = useUsers(initialSearch);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    nama: '',
    email: '',
    whatsapp: '',
    password: '',
  });
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (formState.password.length < 8) {
      setFormError('Password minimal 8 karakter.');
      return;
    }

    setIsSubmitting(true);
    try {
      await registerUser({
        nama: formState.nama.trim(),
        email: formState.email.trim(),
        whatsapp: formState.whatsapp.trim() || undefined,
        password: formState.password,
        role: 'user',
      });

      setFormState({ nama: '', email: '', whatsapp: '', password: '' });
      setIsAddModalOpen(false);
      await refetch();
    } catch (err: any) {
      setFormError(
        err?.response?.data?.message || err?.message || 'Gagal menambahkan pengguna.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Data Pengguna</h1>
          <p className="text-xs text-gray-400 mt-1">
            Kelola akun pengguna aplikasi dan status aksesibilitas secara terpusat.
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setIsAddModalOpen(true);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-amber-500 text-white font-semibold text-xs rounded-xl hover:bg-amber-600 transition w-full sm:w-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambah Pengguna
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
          {error}
        </div>
      )}

      <UserStatsCards stats={stats} />

      <UserTableSection
        users={users}
        isLoading={isLoading}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filter={filter}
        setFilter={setFilter}
        sort={sort}
        setSort={setSort}
      />

      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUser}
            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl border border-gray-100 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-800">Tambah Pengguna Baru</h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 text-red-600 font-medium">
                {formError}
              </div>
            )}

            <div>
              <label className="block font-bold text-gray-700 mb-1">Nama Lengkap *</label>
              <input
                type="text"
                required
                value={formState.nama}
                onChange={(e) => setFormState((p) => ({ ...p, nama: e.target.value }))}
                placeholder="Nama pengguna"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Email *</label>
              <input
                type="email"
                required
                value={formState.email}
                onChange={(e) => setFormState((p) => ({ ...p, email: e.target.value }))}
                placeholder="user@email.com"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Nomor WhatsApp</label>
              <input
                type="text"
                value={formState.whatsapp}
                onChange={(e) => setFormState((p) => ({ ...p, whatsapp: e.target.value }))}
                placeholder="081234567890"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">Password *</label>
              <input
                type="password"
                required
                value={formState.password}
                onChange={(e) => setFormState((p) => ({ ...p, password: e.target.value }))}
                placeholder="Minimal 8 karakter"
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl font-bold text-white bg-amber-500 hover:bg-amber-600 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Pengguna'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={<p className="text-xs text-gray-400">Memuat data pengguna...</p>}>
      <UsersPageContent />
    </Suspense>
  );
}
