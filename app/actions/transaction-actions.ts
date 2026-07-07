"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { revalidatePath } from "next/cache";

// Định nghĩa Zod Schema validate đầu vào
const transactionSchema = z.object({
  amount: z.number().positive("Số tiền phải lớn hơn 0"),
  type: z.enum(["INCOME", "EXPENSE"]),
  categoryId: z.string().min(1, "Danh mục không được để trống"),
  date: z.string().min(1, "Ngày giao dịch không được để trống"),
  description: z.string().max(200, "Ghi chú không quá 200 ký tự").optional().nullable(),
});

/**
 * Thêm mới một giao dịch
 */
export async function createTransaction(data: z.infer<typeof transactionSchema>) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }

  const parsed = transactionSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { amount, type, categoryId, date, description } = parsed.data;

  // Validate: Ngày không được ở tương lai
  const txDate = new Date(date);
  const now = new Date();
  if (txDate.getTime() > now.getTime() + 5 * 60 * 1000) { // Đệm thêm 5 phút do lệch đồng hồ server/client
    return { error: "Ngày giao dịch không được ở tương lai." };
  }

  try {
    // Validate: Category phải tồn tại và thuộc sở hữu của User
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category || category.userId !== session.user.id) {
      return { error: "Danh mục không hợp lệ hoặc không thuộc quyền sở hữu của bạn." };
    }

    await prisma.transaction.create({
      data: {
        amount,
        type,
        categoryId,
        userId: session.user.id,
        date: txDate,
        description: description?.trim() || null,
      },
    });

    const budgetCheck = await checkBudgetLimit(session.user.id, categoryId, txDate);

    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    revalidatePath("/budget");

    return {
      success: true,
      isOverBudget: budgetCheck.isOverBudget,
      budgetMessage: budgetCheck.budgetMessage,
    };
  } catch (error) {
    console.error("Lỗi tạo giao dịch:", error);
    return { error: "Đã xảy ra lỗi khi ghi nhận giao dịch." };
  }
}

/**
 * Cập nhật giao dịch
 */
export async function updateTransaction(id: string, data: z.infer<typeof transactionSchema>) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }

  const parsed = transactionSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { amount, type, categoryId, date, description } = parsed.data;

  // Validate: Ngày không được ở tương lai
  const txDate = new Date(date);
  const now = new Date();
  if (txDate.getTime() > now.getTime() + 5 * 60 * 1000) {
    return { error: "Ngày giao dịch không được ở tương lai." };
  }

  try {
    // Kiểm tra giao dịch tồn tại và thuộc quyền sở hữu
    const transaction = await prisma.transaction.findUnique({
      where: { id },
    });

    if (!transaction || transaction.userId !== session.user.id) {
      return { error: "Giao dịch không tồn tại hoặc bạn không có quyền sửa." };
    }

    // Validate: Category mới phải tồn tại và thuộc về User
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
    });

    if (!category || category.userId !== session.user.id) {
      return { error: "Danh mục mới không hợp lệ hoặc không thuộc về bạn." };
    }

    await prisma.transaction.update({
      where: { id },
      data: {
        amount,
        type,
        categoryId,
        date: txDate,
        description: description?.trim() || null,
      },
    });

    const budgetCheck = await checkBudgetLimit(session.user.id, categoryId, txDate);

    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    revalidatePath("/budget");

    return {
      success: true,
      isOverBudget: budgetCheck.isOverBudget,
      budgetMessage: budgetCheck.budgetMessage,
    };
  } catch (error) {
    console.error("Lỗi cập nhật giao dịch:", error);
    return { error: "Đã xảy ra lỗi khi cập nhật giao dịch." };
  }
}

/**
 * Xóa giao dịch
 */
export async function deleteTransaction(id: string) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }

  try {
    const transaction = await prisma.transaction.findUnique({
      where: { id },
    });

    if (!transaction || transaction.userId !== session.user.id) {
      return { error: "Giao dịch không tồn tại hoặc bạn không có quyền xóa." };
    }

    await prisma.transaction.delete({
      where: { id },
    });

    revalidatePath("/transactions");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Lỗi xóa giao dịch:", error);
    return { error: "Đã xảy ra lỗi khi xóa giao dịch." };
  }
}

interface GetTransactionsParams {
  month?: string; // Định dạng YYYY-MM
  categoryId?: string;
  type?: "INCOME" | "EXPENSE";
  page?: number;
  limit?: number;
}

/**
 * Lấy danh sách giao dịch phân trang kèm bộ lọc và tổng số liệu tài chính theo bộ lọc
 */
export async function getTransactions({
  month,
  categoryId,
  type,
  page = 1,
  limit = 10,
}: GetTransactionsParams = {}) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }

  const userId = session.user.id;
  const skip = (page - 1) * limit;

  // Xây dựng mệnh đề filter của Prisma
  const whereClause: any = { userId };

  if (categoryId) {
    whereClause.categoryId = categoryId;
  }
  if (type) {
    whereClause.type = type;
  }
  
  // Lọc theo tháng
  if (month) {
    const [yearStr, monthStr] = month.split("-");
    const year = parseInt(yearStr);
    const mIndex = parseInt(monthStr) - 1; // 0-indexed trong JS Date
    
    const startDate = new Date(year, mIndex, 1);
    const endDate = new Date(year, mIndex + 1, 1); // Đầu tháng sau
    
    whereClause.date = {
      gte: startDate,
      lt: endDate,
    };
  }

  try {
    // 1. Lấy danh sách giao dịch phân trang
    const transactions = await prisma.transaction.findMany({
      where: whereClause,
      orderBy: { date: "desc" },
      skip,
      take: limit,
      include: {
        category: {
          select: {
            name: true,
            icon: true,
            type: true,
          },
        },
      },
    });

    // 2. Tính tổng số dòng để phân trang
    const totalCount = await prisma.transaction.count({
      where: whereClause,
    });

    // 3. Tính toán tổng tài chính (Tổng thu, Tổng chi, Số dư) của các dòng KHỚP VỚI BỘ LỌC (bỏ qua giới hạn trang skip/take)
    // Tách riêng Thu/Chi để tính chính xác
    const incomeAggregate = await prisma.transaction.aggregate({
      where: {
        ...whereClause,
        type: "INCOME",
      },
      _sum: {
        amount: true,
      },
    });

    const expenseAggregate = await prisma.transaction.aggregate({
      where: {
        ...whereClause,
        type: "EXPENSE",
      },
      _sum: {
        amount: true,
      },
    });

    const totalIncome = incomeAggregate._sum.amount ? Number(incomeAggregate._sum.amount) : 0;
    const totalExpense = expenseAggregate._sum.amount ? Number(expenseAggregate._sum.amount) : 0;
    const balance = totalIncome - totalExpense;

    // Định dạng lại Decimal -> number để tránh lỗi serialize của Next.js Server Actions
    const formattedTransactions = transactions.map((t) => ({
      ...t,
      amount: Number(t.amount),
      date: t.date.toISOString(),
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    }));

    return {
      success: true,
      data: {
        transactions: formattedTransactions,
        totalCount,
        totalPages: Math.ceil(totalCount / limit) || 1,
        currentPage: page,
        summary: {
          totalIncome,
          totalExpense,
          balance,
        },
      },
    };
  } catch (error) {
    console.error("Lỗi lấy danh sách giao dịch:", error);
    return { error: "Không thể tải danh sách giao dịch." };
  }
}

interface GetChartDataParams {
  rangeType: "week" | "month" | "3months" | "6months" | "12months" | "custom";
  customStart?: string;
  customEnd?: string;
}

/**
 * Lấy dữ liệu Line Chart và Pie Chart động cho Dashboard theo các bộ lọc thời gian nâng cao
 */
export async function getDashboardChartData({
  rangeType,
  customStart,
  customEnd,
}: GetChartDataParams) {
  const session = await auth();
  if (!session || !session.user || !session.user.id) {
    return { error: "Bạn chưa đăng nhập hệ thống." };
  }
  const userId = session.user.id;

  let startDate: Date;
  let endDate: Date;
  let groupByMode: "day" | "month" = "month";

  const now = new Date();

  if (rangeType === "week") {
    // 7 ngày qua (bao gồm cả hôm nay)
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    groupByMode = "day";
  } else if (rangeType === "month") {
    // 30 ngày qua (bao gồm cả hôm nay)
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    groupByMode = "day";
  } else if (rangeType === "3months") {
    startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    groupByMode = "month";
  } else if (rangeType === "6months") {
    startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    groupByMode = "month";
  } else if (rangeType === "12months") {
    startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    groupByMode = "month";
  } else if (rangeType === "custom" && customStart && customEnd) {
    startDate = new Date(customStart + "T00:00:00");
    endDate = new Date(customEnd + "T23:59:59");
    
    // Tính toán số ngày chênh lệch
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    groupByMode = diffDays <= 60 ? "day" : "month";
  } else {
    // Mặc định 6 tháng
    startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0);
    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    groupByMode = "month";
  }

  try {
    // 1. TRUY VẤN XU HƯỚNG TÀI CHÍNH (TREND DATA)
    let trendData: { name: string; thu: number; chi: number }[] = [];

    if (groupByMode === "day") {
      // Gom nhóm theo NGÀY
      const dayList: { name: string; dateStr: string; thu: number; chi: number }[] = [];
      const currentCursor = new Date(startDate);
      
      while (currentCursor <= endDate) {
        const dateStr = currentCursor.toLocaleDateString("en-CA");
        const formattedLabel = `${currentCursor.getDate()}/${currentCursor.getMonth() + 1}`;
        dayList.push({
          name: formattedLabel,
          dateStr,
          thu: 0,
          chi: 0,
        });
        currentCursor.setDate(currentCursor.getDate() + 1);
      }

      // Lấy tất cả giao dịch trong khoảng lọc
      const txs = await prisma.transaction.findMany({
        where: {
          userId,
          date: { gte: startDate, lte: endDate },
        },
        select: {
          amount: true,
          type: true,
          date: true,
        },
      });

      // Cộng dồn vào từng ngày
      for (const tx of txs) {
        const txDateStr = tx.date.toLocaleDateString("en-CA");
        const matchedDay = dayList.find((d) => d.dateStr === txDateStr);
        if (matchedDay) {
          const val = Number(tx.amount);
          if (tx.type === "INCOME") {
            matchedDay.thu += val;
          } else {
            matchedDay.chi += val;
          }
        }
      }

      trendData = dayList.map((d) => ({
        name: d.name,
        thu: Number(d.thu.toFixed(2)),
        chi: Number(d.chi.toFixed(2)),
      }));
    } else {
      // Gom nhóm theo THÁNG
      const monthsList: { year: number; month: number; name: string }[] = [];
      const currentCursor = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
      
      while (currentCursor <= endDate) {
        monthsList.push({
          year: currentCursor.getFullYear(),
          month: currentCursor.getMonth(),
          name: `Thg ${currentCursor.getMonth() + 1}`,
        });
        currentCursor.setMonth(currentCursor.getMonth() + 1);
      }

      // Lấy aggregates các tháng song song
      trendData = await Promise.all(
        monthsList.map(async ({ year, month, name }) => {
          const start = new Date(year, month, 1);
          const end = new Date(year, month + 1, 1);
          
          const [incAgg, expAgg] = await Promise.all([
            prisma.transaction.aggregate({
              where: { userId, type: "INCOME", date: { gte: start, lt: end } },
              _sum: { amount: true },
            }),
            prisma.transaction.aggregate({
              where: { userId, type: "EXPENSE", date: { gte: start, lt: end } },
              _sum: { amount: true },
            }),
          ]);

          return {
            name,
            thu: incAgg._sum.amount ? Number(Number(incAgg._sum.amount).toFixed(2)) : 0,
            chi: expAgg._sum.amount ? Number(Number(expAgg._sum.amount).toFixed(2)) : 0,
          };
        })
      );
    }

    // 2. TRUY VẤN BIỂU ĐỒ TRÒN (PIE CHART - Tỷ lệ chi tiêu)
    const expenseByCategory = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        date: { gte: startDate, lte: endDate },
      },
      _sum: {
        amount: true,
      },
    });

    const userCategories = await prisma.category.findMany({
      where: { userId },
    });

    const categoryData = expenseByCategory
      .map((item) => {
        const cat = userCategories.find((c) => c.id === item.categoryId);
        return {
          name: cat ? `${cat.icon} ${cat.name}` : "Khác",
          value: item._sum.amount ? Number(Number(item._sum.amount).toFixed(2)) : 0,
        };
      })
      .filter((item) => item.value > 0);

    return {
      success: true,
      data: {
        trendData,
        categoryData,
      },
    };
  } catch (error) {
    console.error("Lỗi lấy dữ liệu biểu đồ động:", error);
    return { error: "Không thể lấy dữ liệu biểu đồ." };
  }
}

/**
 * Hàm kiểm tra phụ trợ xem chi tiêu của danh mục có vượt quá hạn mức ngân sách tháng không
 */
async function checkBudgetLimit(userId: string, categoryId: string, txDate: Date) {
  const month = txDate.getMonth() + 1;
  const year = txDate.getFullYear();

  // 1. Lấy ngân sách
  const budget = await prisma.budget.findUnique({
    where: {
      userId_categoryId_month_year: {
        userId,
        categoryId,
        month,
        year,
      },
    },
  });

  if (!budget) {
    return { isOverBudget: false };
  }

  // 2. Tính tổng chi tiêu
  const startDate = new Date(year, month - 1, 1, 0, 0, 0);
  const endDate = new Date(year, month, 1, 0, 0, 0);

  const expenseAggregate = await prisma.transaction.aggregate({
    where: {
      userId,
      categoryId,
      type: "EXPENSE",
      date: { gte: startDate, lt: endDate },
    },
    _sum: {
      amount: true,
    },
  });

  const totalSpent = expenseAggregate._sum.amount ? Number(expenseAggregate._sum.amount) : 0;
  const limitAmount = Number(budget.amount);

  if (totalSpent > limitAmount) {
    const category = await prisma.category.findUnique({
      where: { id: categoryId },
      select: { name: true, icon: true },
    });

    return {
      isOverBudget: true,
      budgetMessage: `Cảnh báo: Danh mục ${category?.icon || ""} ${category?.name || ""} đã chi tiêu vượt hạn mức ngân sách tháng này! (Đã tiêu: $${totalSpent.toFixed(2)} / Hạn mức: $${limitAmount.toFixed(2)})`,
    };
  }

  return { isOverBudget: false };
}
