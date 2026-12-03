import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  async rewrites() {
    return [
      { source: '/dashboard', destination: '/src/dashboard' },
      { source: '/kategori', destination: '/src/kategori' },
      { source: '/pengguna', destination: '/src/pengguna' },
      { source: '/pengguna/:id', destination: '/src/pengguna/:id' },
      { source: '/fitur', destination: '/src/fitur' },
      { source: '/verifikasi-ai', destination: '/src/verifikasi-ai' },
      { source: '/audit-logs', destination: '/src/audit-logs' },
      { source: '/notifikasi', destination: '/src/notifikasi' },
      { source: '/pengaturan', destination: '/src/pengaturan' },
    ];
  },
};

export default nextConfig;
