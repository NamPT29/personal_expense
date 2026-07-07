"use client";

import { useState } from "react";
import { registerUser } from "@/app/actions/auth-actions";
import { Mail, Lock, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";

export default function RegisterForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);

  // Xử lý gửi Form Đăng ký tài khoản
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setFieldErrors({});
    setIsLoading(true);

    // Schema validate Client-side bằng Zod
    const schema = z
      .object({
        email: z.string().email("Email không đúng định dạng"),
        password: z.string().min(6, "Mật khẩu tối thiểu phải 6 ký tự"),
        confirmPassword: z.string().min(6, "Mật khẩu xác nhận tối thiểu phải 6 ký tự"),
      })
      .refine((data) => data.password === data.confirmPassword, {
        message: "Mật khẩu xác nhận không trùng khớp",
        path: ["confirmPassword"],
      });

    const validation = schema.safeParse({ email, password, confirmPassword });

    if (!validation.success) {
      const tempErrors: typeof fieldErrors = {};
      validation.error.issues.forEach((err) => {
        if (err.path[0]) {
          tempErrors[err.path[0] as keyof typeof fieldErrors] = err.message;
        }
      });
      setFieldErrors(tempErrors);
      setIsLoading(false);
      return;
    }

    try {
      const response = await registerUser({ email, password, confirmPassword });
      
      if (response && response.error) {
        setError(response.error);
      } else if (response && response.success) {
        setSuccess("Đăng ký tài khoản thành công! Đang chuyển hướng sang trang đăng nhập...");
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        // Đợi 2 giây để người dùng đọc thông báo rồi chuyển hướng
        setTimeout(() => {
          router.push("/login");
        }, 2000);
      }
    } catch (err) {
      setError("Đã xảy ra lỗi hệ thống khi đăng ký. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md p-8 rounded-2xl bg-surface border border-border-custom shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
          Tạo Tài Khoản
        </h1>
        <p className="text-sm text-text-secondary mt-1.5">
          Bắt đầu hành trình tối ưu hóa chi tiêu cá nhân của bạn
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-danger-custom/10 border border-danger-custom/20 text-danger-custom text-sm flex items-start gap-2.5 animate-fadeIn">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 rounded-xl bg-success-custom/10 border border-success-custom/20 text-success-custom text-sm flex items-start gap-2.5 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
            Địa chỉ Email
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
              <Mail className="w-4 h-4" />
            </div>
            <input
              type="email"
              disabled={isLoading || !!success}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface-alt border ${
                fieldErrors.email ? "border-danger-custom" : "border-border-custom"
              } text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition`}
              placeholder="name@example.com"
              required
            />
          </div>
          {fieldErrors.email && (
            <p className="text-xs text-danger-custom mt-1.5">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
            Mật khẩu
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
              <Lock className="w-4 h-4" />
            </div>
            <input
              type="password"
              disabled={isLoading || !!success}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface-alt border ${
                fieldErrors.password ? "border-danger-custom" : "border-border-custom"
              } text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition`}
              placeholder="••••••••"
              required
            />
          </div>
          {fieldErrors.password && (
            <p className="text-xs text-danger-custom mt-1.5">{fieldErrors.password}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
            Xác nhận mật khẩu
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-muted">
              <Lock className="w-4 h-4" />
            </div>
            <input
              type="password"
              disabled={isLoading || !!success}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 rounded-lg bg-surface-alt border ${
                fieldErrors.confirmPassword ? "border-danger-custom" : "border-border-custom"
              } text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition`}
              placeholder="••••••••"
              required
            />
          </div>
          {fieldErrors.confirmPassword && (
            <p className="text-xs text-danger-custom mt-1.5">{fieldErrors.confirmPassword}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading || !!success}
          className="w-full py-2.5 px-4 rounded-lg bg-primary-custom hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none mt-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Đang tạo tài khoản...
            </>
          ) : (
            "Đăng Ký Tài Khoản"
          )}
        </button>
      </form>

      <div className="text-center mt-6">
        <p className="text-xs text-text-secondary">
          Đã có tài khoản?{" "}
          <Link
            href="/login"
            className="text-accent hover:text-accent/80 font-semibold transition"
          >
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
