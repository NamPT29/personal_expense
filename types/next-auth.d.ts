import NextAuth, { type DefaultSession } from "next-auth";

// Mở rộng cấu trúc kiểu dữ liệu của NextAuth để hỗ trợ trường 'id'
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
    } & DefaultSession["user"];
  }

  interface User {
    id?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
  }
}
