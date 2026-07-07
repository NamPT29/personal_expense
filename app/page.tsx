import { auth } from "@/auth";
import Link from "next/link";
import { Wallet, ArrowRight } from "lucide-react";

export default async function Home() {
  // Lấy session ở Server-side để check trạng thái đăng nhập
  const session = await auth();
  const isLoggedIn = !!session?.user;

  return (
    <main className="min-h-screen bg-bg-main text-text-primary flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="text-center max-w-3xl z-10 space-y-8">
        <div className="inline-flex items-center gap-2.5 px-4.5 py-2 rounded-full bg-surface border border-border-custom text-accent font-semibold text-xs uppercase tracking-wider shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <Wallet className="w-4 h-4 text-accent" />
          <span>Đồ Án Tốt Nghiệp: Ứng Dụng Quản Lý Thu Chi Cá Nhân</span>
        </div>

        <div className="space-y-4">
          <h1 className="text-5xl md:text-6xl font-semibold tracking-tight text-text-primary">
            Kiểm Soát Tài Chính <br />
            <span className="text-accent">
              Dễ Dàng Hơn Bao Giờ Hết
            </span>
          </h1>
          <p className="text-text-secondary text-base md:text-lg max-w-lg mx-auto leading-relaxed">
            Hệ thống quản lý thu chi, phân tích biểu đồ và lập ngân sách tài chính cá nhân trực quan, bảo mật.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-primary-custom hover:bg-slate-800 text-white font-semibold flex items-center justify-center gap-2 group transition active:scale-[0.98] shadow-sm"
            >
              <span>Vào Dashboard của bạn</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform text-white" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-primary-custom hover:bg-slate-800 text-white font-semibold transition active:scale-[0.98] text-center cursor-pointer shadow-sm"
              >
                Đăng Nhập
              </Link>
              <Link
                href="/register"
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-surface border border-border-custom hover:bg-surface-alt hover:text-text-primary text-text-secondary font-semibold transition active:scale-[0.98] text-center cursor-pointer shadow-sm"
              >
                Đăng Ký Tài Khoản
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
