"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { revalidatePath } from "next/cache";

// Định nghĩa Zod Schema để validate dữ liệu đầu vào
const budgetSchema = z.object({
  categoryId: z.string().min(1, "Danh mục không được để trống"),
  amount: z.number().positive("Hạn mức ngân sách phải lớn hơn 0"),
  month: z.number().min(1, "Tháng không hợp lệ").max(12, "Tháng không hợp lệ"),
  year: z.number().min(2000, "Năm không hợp lệ").max(2100, "Năm không hợp lệ"),
});

/**
 * Đặt hoặc cập nhật hạn mức ngân sách cho một danh mục chi tiêu trong tháng
 */
export async function setBudget(rawData: z.infer<typeof budgetSchema>) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }
  const userId = session.user.id;

  // Validate dữ liệu bằng Zod
  const validation = budgetSchema.safeParse(rawData);
  if (!validation.success) {
    return { error: validation.error.issues[0].message };
  }

  const { categoryId, amount, month, year } = validation.data;

  try {
    // Kiểm tra xem danh mục có thuộc về user hiện tại và có phải loại EXPENSE hay không
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category || category.userId !== userId) {
      return { error: "Danh mục không tồn tại hoặc không thuộc về tài khoản của bạn." };
    }

    if (category.type !== "EXPENSE") {
      return { error: "Chỉ được đặt hạn mức chi tiêu cho danh mục loại Chi tiêu." };
    }

    // Thực hiện upsert ngân sách nhờ khóa composite unique
    await prisma.budget.upsert({
      where: {
        userId_categoryId_month_year: {
          userId,
          categoryId,
          month,
          year,
        },
      },
      update: {
        amount,
      },
      create: {
        userId,
        categoryId,
        amount,
        month,
        year,
      },
    });

    revalidatePath("/budget");
    revalidatePath("/dashboard");

    return { success: true, message: "Thiết lập hạn mức ngân sách thành công!" };
  } catch (error) {
    console.error("Lỗi đặt hạn mức ngân sách:", error);
    return { error: "Không thể thiết lập hạn mức ngân sách." };
  }
}

/**
 * Lấy trạng thái ngân sách và phần trăm sử dụng của tất cả danh mục trong tháng/năm
 */
export async function getBudgetStatus(month: number, year: number) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }
  const userId = session.user.id;

  try {
    // 1. Lấy tất cả danh mục loại EXPENSE của user
    const expenseCategories = await prisma.category.findMany({
      where: { userId, type: "EXPENSE" },
      orderBy: { name: "asc" },
    });

    // 2. Lấy hạn mức ngân sách đã thiết lập trong tháng/năm này
    const budgets = await prisma.budget.findMany({
      where: { userId, month, year },
    });

    // 3. Tính toán tổng chi tiêu thực tế từng danh mục trong tháng/năm này
    const startDate = new Date(year, month - 1, 1, 0, 0, 0);
    const endDate = new Date(year, month, 1, 0, 0, 0);

    const expenseGroupBy = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        date: { gte: startDate, lt: endDate },
      },
      _sum: {
        amount: true,
      },
    });

    // 4. Tổ hợp dữ liệu trạng thái ngân sách
    const budgetStatuses = expenseCategories.map((cat) => {
      const budget = budgets.find((b) => b.categoryId === cat.id);
      const spentInfo = expenseGroupBy.find((g) => g.categoryId === cat.id);

      const limitAmount = budget ? Number(budget.amount) : 0;
      const spentAmount = spentInfo?._sum.amount ? Number(spentInfo._sum.amount) : 0;
      const remainingAmount = limitAmount > 0 ? limitAmount - spentAmount : 0;
      const percentage = limitAmount > 0 ? (spentAmount / limitAmount) * 100 : 0;

      return {
        categoryId: cat.id,
        categoryName: cat.name,
        categoryIcon: cat.icon,
        limitAmount,
        spentAmount,
        remainingAmount,
        percentage: Number(percentage.toFixed(1)),
        isSet: !!budget,
      };
    });

    return {
      success: true,
      data: budgetStatuses,
    };
  } catch (error) {
    console.error("Lỗi lấy trạng thái ngân sách:", error);
    return { error: "Không thể lấy trạng thái ngân sách." };
  }
}
