import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Wallet, ArrowDownCircle, ArrowUpCircle, UserCheck, ArrowRight, TrendingUp, TrendingDown } from "lucide-react";
import DashboardCharts from "@/components/features/dashboard-charts";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await auth();
  
  // Kiểm tra đăng nhập bảo mật
  if (!session || !session.user || !session.user.id) {
    redirect("/login");
  }

  const user = session.user;
  const userId = user.id;

  const now = new Date();
  
  // Mốc thời gian tháng hiện tại (Current month)
  const startOfCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  // Mốc thời gian tháng trước (Previous month)
  const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfPrevMonth = startOfCurrentMonth;

  // 1. TRUY VẤN AGGREGATE TỐI ƯU SONG SONG (Thống kê Tháng Hiện Tại và Tháng Trước)
  const [
    currIncomeAggregate,
    currExpenseAggregate,
    prevIncomeAggregate,
    prevExpenseAggregate,
  ] = await Promise.all([
    // Tổng thu tháng này
    prisma.transaction.aggregate({
      where: { userId, type: "INCOME", date: { gte: startOfCurrentMonth, lt: endOfCurrentMonth } },
      _sum: { amount: true },
    }),
    // Tổng chi tháng này
    prisma.transaction.aggregate({
      where: { userId, type: "EXPENSE", date: { gte: startOfCurrentMonth, lt: endOfCurrentMonth } },
      _sum: { amount: true },
    }),
    // Tổng thu tháng trước
    prisma.transaction.aggregate({
      where: { userId, type: "INCOME", date: { gte: startOfPrevMonth, lt: endOfPrevMonth } },
      _sum: { amount: true },
    }),
    // Tổng chi tháng trước
    prisma.transaction.aggregate({
      where: { userId, type: "EXPENSE", date: { gte: startOfPrevMonth, lt: endOfPrevMonth } },
      _sum: { amount: true },
    }),
  ]);

  const currIncome = currIncomeAggregate._sum.amount ? Number(currIncomeAggregate._sum.amount) : 0;
  const currExpense = currExpenseAggregate._sum.amount ? Number(currExpenseAggregate._sum.amount) : 0;
  const currBalance = currIncome - currExpense;

  const prevIncome = prevIncomeAggregate._sum.amount ? Number(prevIncomeAggregate._sum.amount) : 0;
  const prevExpense = prevExpenseAggregate._sum.amount ? Number(prevExpenseAggregate._sum.amount) : 0;
  const prevBalance = prevIncome - prevExpense;

  // Tính phần trăm (%) tăng trưởng so với tháng trước
  const calculateChange = (curr: number, prev: number) => {
    if (prev === 0) {
      return curr > 0 ? { value: "+100%", isPositive: true } : { value: "0%", isPositive: true };
    }
    const diff = ((curr - prev) / prev) * 100;
    const isPositive = diff >= 0;
    return {
      value: `${isPositive ? "+" : ""}${diff.toFixed(1)}%`,
      isPositive,
    };
  };

  const incomeChange = calculateChange(currIncome, prevIncome);
  const expenseChange = calculateChange(currExpense, prevExpense);
  const balanceChange = calculateChange(currBalance, prevBalance);

  // 2. TRUY VẤN XU HƯỚNG TÀI CHÍNH 6 THÁNG GẦN NHẤT (Mặc định cho hiển thị ban đầu)
  const months = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return {
      year: d.getFullYear(),
      month: d.getMonth(),
    };
  }).reverse();

  const trendData = await Promise.all(
    months.map(async ({ year, month }) => {
      const startDate = new Date(year, month, 1);
      const endDate = new Date(year, month + 1, 1);

      const [incAgg, expAgg] = await Promise.all([
        prisma.transaction.aggregate({
          where: { userId, type: "INCOME", date: { gte: startDate, lt: endDate } },
          _sum: { amount: true },
        }),
        prisma.transaction.aggregate({
          where: { userId, type: "EXPENSE", date: { gte: startDate, lt: endDate } },
          _sum: { amount: true },
        }),
      ]);

      return {
        name: `Thg ${month + 1}`,
        thu: incAgg._sum.amount ? Number(incAgg._sum.amount) : 0,
        chi: expAgg._sum.amount ? Number(expAgg._sum.amount) : 0,
      };
    })
  );

  // 3. TRUY VẤN GROUPBY TỐI ƯU (Tỷ lệ chi tiêu theo danh mục tháng này)
  const expenseByCategory = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      type: "EXPENSE",
      date: { gte: startOfCurrentMonth, lt: endOfCurrentMonth },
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
        value: item._sum.amount ? Number(item._sum.amount) : 0,
      };
    })
    .filter((item) => item.value > 0);

  // 4. TRUY VẤN LẤY 5 GIAO DỊCH GẦN NHẤT
  const recentTransactions = await prisma.transaction.findMany({
    where: { userId },
    orderBy: { date: "desc" },
    take: 5,
    include: {
      category: {
        select: {
          name: true,
          icon: true,
        },
      },
    },
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
            Tổng quan tài chính
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Chào mừng trở lại, <span className="text-text-primary font-semibold">{user.email}</span>. Dưới đây là phân tích tháng này của bạn.
          </p>
        </div>
        
        {/* Nút tác vụ nhanh */}
        <Link 
          href="/transactions"
          className="w-fit px-4 py-2 bg-primary-custom hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
        >
          <span>Ghi giao dịch mới</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 1. TOP CARDS METRICS (Thống kê theo tháng hiện tại) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card Số dư */}
        <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div className="space-y-1.5 flex-1 min-w-0">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
              Số dư tháng này
            </span>
            <span className="text-2xl font-bold text-text-primary truncate block">
              {formatCurrency(currBalance)}
            </span>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
              {balanceChange.isPositive ? (
                <span className="text-success-custom flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {balanceChange.value}
                </span>
              ) : (
                <span className="text-danger-custom flex items-center gap-0.5">
                  <TrendingDown className="w-3.5 h-3.5" />
                  {balanceChange.value}
                </span>
              )}
              <span>so với tháng trước</span>
            </div>
          </div>
          <div className="p-3.5 rounded-full bg-accent/10 text-accent shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        {/* Card Tổng thu */}
        <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div className="space-y-1.5 flex-1 min-w-0">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
              Tổng thu tháng này
            </span>
            <span className="text-2xl font-bold text-text-primary truncate block">
              {formatCurrency(currIncome)}
            </span>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
              {incomeChange.isPositive ? (
                <span className="text-success-custom flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  {incomeChange.value}
                </span>
              ) : (
                <span className="text-danger-custom flex items-center gap-0.5">
                  <TrendingDown className="w-3.5 h-3.5" />
                  {incomeChange.value}
                </span>
              )}
              <span>so với tháng trước</span>
            </div>
          </div>
          <div className="p-3.5 rounded-full bg-success-custom/10 text-success-custom shrink-0">
            <ArrowUpCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Card Tổng chi */}
        <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex items-center justify-between">
          <div className="space-y-1.5 flex-1 min-w-0">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
              Tổng chi tháng này
            </span>
            <span className="text-2xl font-bold text-text-primary truncate block">
              {formatCurrency(currExpense)}
            </span>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-text-secondary">
              {expenseChange.isPositive ? (
                <span className="text-danger-custom flex items-center gap-0.5">
                  <TrendingUp className="w-3.5 h-3.5" /> {/* Tăng chi là màu đỏ / tiêu cực */}
                  {expenseChange.value}
                </span>
              ) : (
                <span className="text-success-custom flex items-center gap-0.5">
                  <TrendingDown className="w-3.5 h-3.5" />
                  {expenseChange.value}
                </span>
              )}
              <span>so với tháng trước</span>
            </div>
          </div>
          <div className="p-3.5 rounded-full bg-danger-custom/10 text-danger-custom shrink-0">
            <ArrowDownCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. BIỂU ĐỒ TRỰC QUAN (Recharts) */}
      <DashboardCharts initialTrendData={trendData} initialCategoryData={categoryData} />

      {/* 3. 5 GIAO DỊCH GẦN NHẤT */}
      <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-text-primary text-sm">Giao dịch gần đây</h3>
          <Link 
            href="/transactions" 
            className="text-xs font-bold text-accent hover:text-accent/80 flex items-center gap-1 transition"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-border-custom">
          {recentTransactions.length === 0 ? (
            <div className="py-8 text-center text-text-muted text-xs">
              Chưa ghi nhận bất kỳ giao dịch nào. Hãy bắt đầu bằng cách thêm giao dịch mới!
            </div>
          ) : (
            recentTransactions.map((tx) => {
              const isIncome = tx.type === "INCOME";
              return (
                <div key={tx.id} className="py-3.5 flex items-center justify-between hover:bg-surface-alt/10 px-2 rounded-xl transition duration-200">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-surface-alt border border-border-custom/50 flex items-center justify-center text-base shrink-0 select-none">
                      {tx.category?.icon || "❓"}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-text-primary text-xs truncate">
                        {tx.category?.name || "Danh mục cũ"}
                      </p>
                      <p className="text-[10px] text-text-muted truncate mt-0.5">
                        {tx.description || <span className="italic">Không có ghi chú</span>} • {new Date(tx.date).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                  </div>
                  
                  <span className={`text-xs font-bold shrink-0 ml-4 ${
                    isIncome ? "text-success-custom" : "text-danger-custom"
                  }`}>
                    {isIncome ? "+" : "-"} {formatCurrency(Number(tx.amount))}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
