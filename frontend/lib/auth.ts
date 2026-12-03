'use client';

import { clearAuthStorage } from './api';

export function logoutUser() {
  if (typeof window === 'undefined') return;
  clearAuthStorage();
  window.location.href = '/login';
}
