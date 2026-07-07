import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import type { NextRequest, NextFetchEvent } from "next/server";

const authHandler = NextAuth(authConfig).auth;

// Định nghĩa kiểu signature của Next.js Proxy/Middleware để biên dịch Type-safe
type ProxyHandler = (
  req: NextRequest,
  ev: NextFetchEvent
) => Promise<Response | undefined> | Response | undefined;

// Export trình xử lý Proxy từ NextAuth đã được ép kiểu tương thích thông qua trung gian 'unknown'
export const proxy = authHandler as unknown as ProxyHandler;

export const config = {
  // Áp dụng proxy cho các route để kiểm tra đăng nhập (loại trừ static files, API, v.v.)
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
