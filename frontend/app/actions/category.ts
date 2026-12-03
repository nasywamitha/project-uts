'use server';

import { cookies } from 'next/headers';
import { getApiBaseUrl } from '@/lib/api';

export type ActionState = {
  success: boolean;
  message: string;
  errors?: {
    name?: string[];
    type?: string[];
  };
};

export async function createCategoryAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const name = formData.get('name');
  const type = formData.get('type');
  const icon = formData.get('icon');

  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  try {
    const res = await fetch(`${getApiBaseUrl()}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ name, type, icon }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        success: false,
        message: data.message || 'Gagal menambahkan kategori.',
      };
    }

    return {
      success: true,
      message: 'Kategori berhasil ditambahkan!',
    };
  } catch (error) {
    console.error('Error server action:', error);
    return {
      success: false,
      message: 'Terjadi kesalahan pada koneksi server.',
    };
  }
}
