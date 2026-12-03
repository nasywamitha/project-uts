import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import AdminGuard from '@/components/layout/AdminGuard';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-white text-gray-800">
      <Sidebar />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8 bg-white">
        <Header />
        <AdminGuard>{children}</AdminGuard>
      </main>
    </div>
  );
}
