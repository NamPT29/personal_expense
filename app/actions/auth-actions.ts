"use server";

import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { AuthError } from "next-auth";

// Định nghĩa Schema validate bằng Zod cho Đăng ký
const registerSchema = z
  .object({
    email: z.string().email("Email không đúng định dạng"),
    password: z.string().min(6, "Mật khẩu tối thiểu phải có 6 ký tự"),
    confirmPassword: z.string().min(6, "Mật khẩu xác nhận tối thiểu phải có 6 ký tự"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

// Định nghĩa Schema validate bằng Zod cho Đăng nhập
const loginSchema = z.object({
  email: z.string().email("Email không đúng định dạng"),
  password: z.string().min(6, "Mật khẩu tối thiểu phải có 6 ký tự"),
});

/**
 * Server Action xử lý Đăng ký tài khoản mới
 */
export async function registerUser(data: z.infer<typeof registerSchema>) {
  // Validate dữ liệu ở phía Server để đảm bảo an toàn
  const parsed = registerSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { email, password } = parsed.data;

  try {
    // Kiểm tra xem Email đã tồn tại trong DB chưa
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { error: "Email này đã được đăng ký sử dụng." };
    }

    // Mã hóa mật khẩu bằng bcryptjs
    const hashedPassword = await bcrypt.hash(password, 10);

    // Lưu người dùng mới vào database
    const newUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    // Seed sẵn 6 danh mục mặc định cho người dùng mới
    await prisma.category.createMany({
      data: [
        { userId: newUser.id, name: "Ăn uống", type: "EXPENSE", icon: "🍔" },
        { userId: newUser.id, name: "Di chuyển", type: "EXPENSE", icon: "🚗" },
        { userId: newUser.id, name: "Mua sắm", type: "EXPENSE", icon: "🛒" },
        { userId: newUser.id, name: "Giải trí", type: "EXPENSE", icon: "🎉" },
        { userId: newUser.id, name: "Lương", type: "INCOME", icon: "💵" },
        { userId: newUser.id, name: "Thưởng", type: "INCOME", icon: "🏆" },
      ],
    });

    return { success: true };
  } catch (error) {
    console.error("Lỗi đăng ký:", error);
    return { error: "Có lỗi xảy ra trong quá trình tạo tài khoản." };
  }
}

/**
 * Server Action xử lý Đăng nhập
 */
export async function loginUser(data: z.infer<typeof loginSchema>) {
  // Validate dữ liệu đầu vào
  const parsed = loginSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { email, password } = parsed.data;

  try {
    // Gọi phương thức signIn của NextAuth với provider credentials
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/dashboard",
    });
    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Email hoặc mật khẩu không chính xác." };
        default:
          return { error: "Đã xảy ra lỗi trong quá trình đăng nhập." };
      }
    }
    // LƯU Ý: Phải throw error nếu đó là lỗi Redirect của Next.js (NEXT_REDIRECT)
    // để Client-side có thể chuyển hướng trang thành công.
    throw error;
  }
}

/**
 * Server Action xử lý Đăng xuất
 */
export async function logoutUser() {
  try {
    await signOut({ redirectTo: "/login" });
  } catch (error) {
    // LƯU Ý: Tương tự như signIn, signOut cũng throw ra lỗi Redirect, cần phải re-throw
    throw error;
  }
}
