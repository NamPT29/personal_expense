"use client";

import { useState } from "react";
import { loginUser } from "@/app/actions/auth-actions";
import { Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { z } from "zod";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  // Xử lý gửi Form đăng nhập
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setIsLoading(true);

    // Validate nhanh ở Client bằng Zod
    const emailSchema = z.string().email("Email không đúng định dạng");
    const passwordSchema = z.string().min(6, "Mật khẩu tối thiểu phải 6 ký tự");

    const emailVal = emailSchema.safeParse(email);
    const passwordVal = passwordSchema.safeParse(password);

    const tempErrors: { email?: string; password?: string } = {};
    if (!emailVal.success) {
      tempErrors.email = emailVal.error.issues[0].message;
    }
    if (!passwordVal.success) {
      tempErrors.password = passwordVal.error.issues[0].message;
    }

    if (Object.keys(tempErrors).length > 0) {
      setFieldErrors(tempErrors);
      setIsLoading(false);
      return;
    }

    try {
      const result = await loginUser({ email, password });
      if (result && result.error) {
        setError(result.error);
      }
    } catch (err: any) {
      // NextAuth ném lỗi REDIRECT khi login thành công, điều này bình thường và Next.js sẽ chuyển hướng.
      // Chỉ hiển thị lỗi nếu thực sự là lỗi runtime hoặc lỗi kết nối.
      if (err.message && err.message.includes("NEXT_REDIRECT")) {
        return;
      }
      setError("Đã xảy ra lỗi bất thường. Vui lòng kiểm tra lại.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md p-8 rounded-2xl bg-surface border border-border-custom shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
          Chào Mừng Trở Lại
        </h1>
        <p className="text-sm text-text-secondary mt-1.5">
          Đăng nhập vào tài khoản quản lý thu chi của bạn
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-danger-custom/10 border border-danger-custom/20 text-danger-custom text-sm flex items-start gap-2.5 animate-fadeIn">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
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
              disabled={isLoading}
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
              disabled={isLoading}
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

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 px-4 rounded-lg bg-primary-custom hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Đang đăng nhập...
            </>
          ) : (
            "Đăng Nhập"
          )}
        </button>
      </form>

      <div className="text-center mt-6">
        <p className="text-xs text-text-secondary">
          Chưa có tài khoản?{" "}
          <Link
            href="/register"
            className="text-accent hover:text-accent/80 font-semibold transition"
          >
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
