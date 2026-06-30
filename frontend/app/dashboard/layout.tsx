import { AuthGuard } from "@/components/auth-guard";
import { DashboardSidebar } from "./_components/sidebar";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
        <DashboardSidebar />
        <main className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
