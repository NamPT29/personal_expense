"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { revalidatePath } from "next/cache";

// Định nghĩa schema validate bằng Zod
const categorySchema = z.object({
  name: z.string().min(1, "Tên danh mục không được để trống").max(50, "Tên danh mục quá dài"),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().min(1, "Icon đại diện không được để trống").max(10, "Icon chỉ nên là 1 kí tự emoji"),
});

/**
 * Lấy danh sách danh mục của User hiện tại đang đăng nhập
 */
export async function getCategories() {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }

  try {
    const categories = await prisma.category.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    });
    return { success: true, data: categories };
  } catch (error) {
    console.error("Lỗi lấy danh mục:", error);
    return { error: "Không thể tải danh sách danh mục." };
  }
}

/**
 * Tạo mới một danh mục
 */
export async function createCategory(data: z.infer<typeof categorySchema>) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }

  const parsed = categorySchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { name, type, icon } = parsed.data;

  try {
    // Kiểm tra trùng lặp (trùng tên và trùng loại của user đó)
    const existingCategory = await prisma.category.findFirst({
      where: {
        userId: session.user.id,
        name: { equals: name.trim() },
        type,
      },
    });

    if (existingCategory) {
      return { error: `Danh mục "${name}" (loại ${type === "INCOME" ? "Thu nhập" : "Chi tiêu"}) đã tồn tại.` };
    }

    await prisma.category.create({
      data: {
        name: name.trim(),
        type,
        icon: icon.trim(),
        userId: session.user.id,
      },
    });

    revalidatePath("/categories");
    return { success: true };
  } catch (error) {
    console.error("Lỗi tạo danh mục:", error);
    return { error: "Đã xảy ra lỗi khi tạo danh mục." };
  }
}

/**
 * Cập nhật thông tin danh mục
 */
export async function updateCategory(id: string, data: z.infer<typeof categorySchema>) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }

  const parsed = categorySchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { name, type, icon } = parsed.data;

  try {
    // Kiểm tra danh mục thuộc quyền sở hữu của user
    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category || category.userId !== session.user.id) {
      return { error: "Bạn không có quyền chỉnh sửa danh mục này." };
    }

    // Kiểm tra trùng lặp với danh mục khác (trùng tên & trùng loại của chính user đó)
    const duplicate = await prisma.category.findFirst({
      where: {
        userId: session.user.id,
        name: { equals: name.trim() },
        type,
        id: { not: id }, // Không kiểm tra chính nó
      },
    });

    if (duplicate) {
      return { error: `Danh mục "${name}" (loại ${type === "INCOME" ? "Thu nhập" : "Chi tiêu"}) đã tồn tại.` };
    }

    await prisma.category.update({
      where: { id },
      data: {
        name: name.trim(),
        type,
        icon: icon.trim(),
      },
    });

    revalidatePath("/categories");
    return { success: true };
  } catch (error) {
    console.error("Lỗi cập nhật danh mục:", error);
    return { error: "Đã xảy ra lỗi khi cập nhật danh mục." };
  }
}

/**
 * Xóa danh mục
 */
export async function deleteCategory(id: string) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }

  try {
    // Kiểm tra sở hữu
    const category = await prisma.category.findUnique({
      where: { id },
    });

    if (!category || category.userId !== session.user.id) {
      return { error: "Bạn không có quyền xóa danh mục này." };
    }

    // Kiểm tra ràng buộc khóa ngoại (đã được sử dụng trong Transaction nào chưa)
    const transactionCount = await prisma.transaction.count({
      where: { categoryId: id },
    });

    if (transactionCount > 0) {
      return {
        error: "Không thể xóa danh mục này vì đã có giao dịch liên kết. Hãy xóa các giao dịch liên quan trước.",
      };
    }

    await prisma.category.delete({
      where: { id },
    });

    revalidatePath("/categories");
    return { success: true };
  } catch (error) {
    console.error("Lỗi xóa danh mục:", error);
    return { error: "Đã xảy ra lỗi khi xóa danh mục." };
  }
}
