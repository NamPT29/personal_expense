import { Metadata } from "next";
import { getTransactions } from "@/app/actions/transaction-actions";
import { getCategories } from "@/app/actions/category-actions";
import TransactionList from "@/components/features/transaction-list";

export const metadata: Metadata = {
  title: "Sổ Giao Dịch | Personal Expense",
  description: "Quản lý và ghi nhận các giao dịch thu nhập và chi tiêu của bạn.",
};

export default async function TransactionsPage() {
  // Lấy chuỗi tháng hiện tại (định dạng YYYY-MM) làm bộ lọc mặc định khi tải trang lần đầu
  const currentMonthStr = new Date().toLocaleDateString("en-CA").substring(0, 7);

  // Fetch song song (parallel fetch) danh sách categories và transactions đầu tiên để tối ưu hiệu năng
  const [categoriesResponse, transactionsResponse] = await Promise.all([
    getCategories(),
    getTransactions({
      month: currentMonthStr,
      page: 1,
      limit: 10,
    }),
  ]);

  const categories = categoriesResponse.success && categoriesResponse.data ? categoriesResponse.data : [];
  
  // Thiết lập initial data mặc định nếu xảy ra lỗi
  const initialData = transactionsResponse.success && transactionsResponse.data
    ? transactionsResponse.data
    : {
        transactions: [],
        totalCount: 0,
        totalPages: 1,
        currentPage: 1,
        summary: {
          totalIncome: 0,
          totalExpense: 0,
          balance: 0,
        },
      };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">
          Sổ giao dịch
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Theo dõi và kiểm soát chi tiết các khoản thu nhập và chi tiêu hàng tháng.
        </p>
      </div>

      {/* Main Content Render */}
      <TransactionList 
        initialData={initialData as any} 
        categories={categories as any} 
      />
    </div>
  );
}
