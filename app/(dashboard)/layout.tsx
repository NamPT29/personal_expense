import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { logoutUser } from "@/app/actions/auth-actions";
import { LogOut, Wallet } from "lucide-react";
import SidebarNav from "@/components/features/sidebar-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Lấy session ở Server-side
  const session = await auth();

  // Phòng vệ: Nếu không có session thì chuyển hướng về /login
  if (!session || !session.user) {
    redirect("/login");
  }

  const userEmail = session.user.email;
  const userName = session.user.name || userEmail?.split("@")[0] || "Thành viên";

  return (
    <div className="min-h-screen bg-bg-main text-text-primary flex flex-col md:flex-row">
      {/* Sidebar Panel */}
      <aside className="w-full md:w-64 bg-surface-alt border-b md:border-b-0 md:border-r border-border-custom flex flex-col justify-between shrink-0">
        <div>
          {/* Logo */}
          <div className="p-6 border-b border-border-custom flex items-center gap-2">
            <Wallet className="w-6 h-6 text-accent" />
            <span className="font-semibold text-lg text-text-primary tracking-tight">
              Quản Lý Thu Chi
            </span>
          </div>
          
          {/* Navigation Links Client Component */}
          <SidebarNav />
        </div>

        {/* User Section & Logout Button */}
        <div className="p-4 border-t border-border-custom space-y-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent font-bold shrink-0 text-sm">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="font-semibold text-sm text-text-primary truncate">{userName}</p>
              <p className="text-xs text-text-secondary truncate">{userEmail}</p>
            </div>
          </div>
          
          <form action={logoutUser}>
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-border-custom bg-surface text-text-primary hover:bg-surface-alt text-sm font-semibold cursor-pointer transition-all active:scale-[0.97]"
            >
              <LogOut className="w-4 h-4 text-text-secondary" />
              <span>Đăng xuất</span>
            </button>
          </form>
        </div>
      </aside>

      {/* Main Board View */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
