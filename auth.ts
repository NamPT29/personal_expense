import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// Khởi tạo các hàm của NextAuth v5
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        // Validate email và password bằng Zod
        const parsedCredentials = z
          .object({
            email: z.string().email(),
            password: z.string().min(6),
          })
          .safeParse(credentials);

        if (parsedCredentials.success) {
          const { email, password } = parsedCredentials.data;

          // Tìm user theo email trong MySQL database
          const user = await prisma.user.findUnique({
            where: { email },
          });
          
          if (!user) return null;

          // So sánh mật khẩu đã hash
          const passwordsMatch = await bcrypt.compare(password, user.password);
          if (passwordsMatch) {
            // Trả về thông tin user cho JWT callback
            return {
              id: user.id,
              email: user.email,
              name: user.name,
            };
          }
        }
        
        return null;
      },
    }),
  ],
  callbacks: {
    // Đính kèm ID người dùng vào token JWT
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    // Đưa ID người dùng từ JWT sang Session client-side
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
});
