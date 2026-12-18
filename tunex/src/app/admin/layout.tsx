import AdminLayout from "@/app/admin/components/AdminLayout";
import AdminAuthGuard from "@/app/admin/components/AdminAuthGuard";

export const dynamic = "force-dynamic";

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminAuthGuard>
      <AdminLayout>
        {children}
      </AdminLayout>
    </AdminAuthGuard>
  );
}
