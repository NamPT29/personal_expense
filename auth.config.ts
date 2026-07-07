import type { NextAuthConfig } from "next-auth";

// Cấu hình Edge-compatible của NextAuth v5 để chạy được trong Middleware.
export const authConfig = {
  trustHost: true, // Tin tưởng host để tránh lỗi UntrustedHost trên localhost
  pages: {
    signIn: "/login", // Trang đăng nhập tùy chỉnh
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isOnDashboard = nextUrl.pathname.startsWith("/dashboard");
      const isOnAuthRoute = nextUrl.pathname === "/login" || nextUrl.pathname === "/register";

      // Nếu đang cố gắng truy cập dashboard
      if (isOnDashboard) {
        if (isLoggedIn) return true;
        return false; // Chuyển hướng người dùng chưa đăng nhập về trang đăng nhập (/login)
      }

      // Nếu đã đăng nhập mà vẫn cố vào trang đăng nhập hoặc đăng ký
      if (isOnAuthRoute) {
        if (isLoggedIn) {
          return Response.redirect(new URL("/dashboard", nextUrl));
        }
        return true;
      }

      return true;
    },
  },
  providers: [], // Sẽ được cấu hình chi tiết ở auth.ts sử dụng các API Node.js
} satisfies NextAuthConfig;
