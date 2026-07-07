import { Metadata } from "next";
import { getBudgetStatus } from "@/app/actions/budget-actions";
import BudgetList from "@/components/features/budget-list";

export const metadata: Metadata = {
  title: "Thiết Lập Hạn Mức Ngân Sách | Personal Expense",
  description: "Đặt hạn mức chi tiêu hàng tháng cho từng danh mục để kiểm soát tài chính.",
};

export default async function BudgetPage() {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // Nạp dữ liệu ngân sách ban đầu của tháng hiện tại
  const response = await getBudgetStatus(currentMonth, currentYear);
  const initialData = response.success && response.data ? response.data : [];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Tiêu đề trang */}
      <div>
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
          Hạn mức ngân sách
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Thiết lập giới hạn chi tiêu hàng tháng cho các danh mục để tránh vung tay quá trán.
        </p>
      </div>

      {/* Render danh sách hạn mức ngân sách */}
      <BudgetList initialData={initialData as any} />
    </div>
  );
}
