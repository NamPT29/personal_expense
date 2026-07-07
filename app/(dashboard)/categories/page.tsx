import { getCategories } from "@/app/actions/category-actions";
import CategoryList from "@/components/features/category-list";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quản Lý Danh Mục | Personal Expense",
  description: "Thiết lập các danh mục thu chi cá nhân cho tài khoản của bạn.",
};

export default async function CategoriesPage() {
  const response = await getCategories();
  
  // Trích xuất danh sách danh mục (nếu có lỗi thì khởi tạo mảng rỗng)
  const categories = response.success && response.data ? response.data : [];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
          Quản lý danh mục
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Thiết lập các danh mục thu nhập và chi tiêu để phân loại giao dịch tài chính cá nhân.
        </p>
      </div>

      {/* Main Content Area */}
      <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <CategoryList initialCategories={categories} />
      </div>
    </div>
  );
}
