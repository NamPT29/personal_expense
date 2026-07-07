"use client";

import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, AlertCircle, Loader2, Wallet, ArrowUpCircle, ArrowDownCircle, ChevronLeft, ChevronRight, FilterX, X } from "lucide-react";
import TransactionForm from "./transaction-form";
import { getTransactions, deleteTransaction } from "@/app/actions/transaction-actions";

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  icon: string;
}

interface Transaction {
  id: string;
  amount: number;
  type: "INCOME" | "EXPENSE";
  categoryId: string;
  date: string;
  description?: string | null;
  category?: {
    name: string;
    icon: string;
    type: "INCOME" | "EXPENSE";
  } | null;
}

interface TransactionListProps {
  initialData: {
    transactions: Transaction[];
    totalCount: number;
    totalPages: number;
    currentPage: number;
    summary: {
      totalIncome: number;
      totalExpense: number;
      balance: number;
    };
  };
  categories: Category[];
}

export default function TransactionList({ initialData, categories }: TransactionListProps) {
  // Lấy tháng hiện tại định dạng YYYY-MM
  const currentMonthStr = new Date().toLocaleDateString("en-CA").substring(0, 7);

  // Bộ lọc states
  const [month, setMonth] = useState<string>(currentMonthStr);
  const [categoryId, setCategoryId] = useState<string>("");
  const [type, setType] = useState<"INCOME" | "EXPENSE" | "">("");
  const [page, setPage] = useState<number>(1);

  // Dữ liệu states
  const [data, setData] = useState(initialData);
  const [isLoading, setIsLoading] = useState(false);

  // States quản lý Modals
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  // States xóa
  const [deletingTransaction, setDeletingTransaction] = useState<Transaction | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [budgetWarning, setBudgetWarning] = useState<string | null>(null);

  // Hàm tải dữ liệu động theo bộ lọc
  const fetchFilteredData = async (targetPage: number = page) => {
    setIsLoading(true);
    try {
      const response = await getTransactions({
        month: month || undefined,
        categoryId: categoryId || undefined,
        type: type || undefined,
        page: targetPage,
        limit: 10,
      });

      if (response && response.success && response.data) {
        setData(response.data);
      }
    } catch (err) {
      console.error("Lỗi lấy dữ liệu client-side:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Kích hoạt fetch lại dữ liệu khi bất cứ filter nào thay đổi
  useEffect(() => {
    fetchFilteredData(1);
    setPage(1); // Reset về trang 1 khi lọc
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, categoryId, type]);

  // Kích hoạt fetch lại khi thay đổi trang
  useEffect(() => {
    fetchFilteredData(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  // Hàm reset bộ lọc về mặc định
  const handleResetFilters = () => {
    setMonth(currentMonthStr);
    setCategoryId("");
    setType("");
    setPage(1);
  };

  const handleEdit = (tx: Transaction) => {
    setSelectedTransaction(tx);
    setIsOpenForm(true);
  };

  const handleDeleteRequest = (tx: Transaction) => {
    setDeleteError(null);
    setDeletingTransaction(tx);
  };

  const handleConfirmDelete = async () => {
    if (!deletingTransaction) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await deleteTransaction(deletingTransaction.id);
      if (response && response.error) {
        setDeleteError(response.error);
      } else {
        // Xóa thành công, đóng modal và tải lại dữ liệu hiện tại
        setDeletingTransaction(null);
        fetchFilteredData(page);
      }
    } catch (err) {
      setDeleteError("Đã xảy ra lỗi bất thường khi xóa giao dịch.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Định dạng số tiền tệ USD thân thiện
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  };

  const { transactions, totalPages, summary } = data;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Banner cảnh báo chi tiêu vượt hạn mức ngân sách */}
      {budgetWarning && (
        <div className="p-4 rounded-2xl bg-danger-custom/10 border border-danger-custom/20 text-danger-custom text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{budgetWarning}</span>
          </div>
          <button 
            onClick={() => setBudgetWarning(null)} 
            className="p-1 rounded-lg hover:bg-danger-custom/10 transition cursor-pointer text-danger-custom"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {/* 1. TOP CARDS STATS (Hiển thị tổng hợp theo filter) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card Số Dư */}
        <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
              Số dư lọc
            </span>
            <span className="text-2xl font-bold text-text-primary">
              {formatCurrency(summary.balance)}
            </span>
          </div>
          <div className="p-3 rounded-full bg-accent/10 text-accent">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        {/* Card Tổng Thu */}
        <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
              Tổng Thu lọc
            </span>
            <span className="text-2xl font-bold text-text-primary">
              {formatCurrency(summary.totalIncome)}
            </span>
          </div>
          <div className="p-3 rounded-full bg-success-custom/10 text-success-custom">
            <ArrowUpCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Card Tổng Chi */}
        <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.05)] flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider block">
              Tổng Chi lọc
            </span>
            <span className="text-2xl font-bold text-text-primary">
              {formatCurrency(summary.totalExpense)}
            </span>
          </div>
          <div className="p-3 rounded-full bg-danger-custom/10 text-danger-custom">
            <ArrowDownCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. FILTER BAR */}
      <div className="p-5 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
            {/* Lọc tháng */}
            <div>
              <label className="block text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Chọn tháng
              </label>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent cursor-pointer"
              />
            </div>

            {/* Lọc loại giao dịch */}
            <div>
              <label className="block text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Loại giao dịch
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-1.5 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent cursor-pointer"
              >
                <option value="">Tất cả loại</option>
                <option value="INCOME">Khoản Thu (Thu nhập)</option>
                <option value="EXPENSE">Khoản Chi (Chi tiêu)</option>
              </select>
            </div>

            {/* Lọc danh mục */}
            <div>
              <label className="block text-[10px] font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                Danh mục
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent cursor-pointer"
              >
                <option value="">Tất cả danh mục</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.name} ({cat.type === "INCOME" ? "Thu" : "Chi"})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Buttons Action */}
          <div className="flex items-end gap-2 shrink-0">
            <button
              onClick={handleResetFilters}
              title="Đặt lại bộ lọc"
              className="p-2 rounded-xl border border-border-custom text-text-secondary hover:text-text-primary hover:bg-surface-alt transition-colors cursor-pointer flex items-center justify-center"
            >
              <FilterX className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setSelectedTransaction(null);
                setIsOpenForm(true);
              }}
              className="px-4 py-2 bg-primary-custom hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-sm transition active:scale-[0.98] cursor-pointer flex items-center gap-1.5 h-[34px]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ghi giao dịch</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. TRANSACTION TABLE */}
      <div className="bg-surface rounded-2xl border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden relative min-h-[250px]">
        {isLoading && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-custom bg-surface-alt/40 text-[10px] font-bold text-text-secondary uppercase tracking-wider">
                <th className="px-6 py-4">Danh mục</th>
                <th className="px-6 py-4">Ghi chú</th>
                <th className="px-6 py-4">Ngày giao dịch</th>
                <th className="px-6 py-4 text-right">Số tiền</th>
                <th className="px-6 py-4 text-center">Tác vụ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-custom text-sm">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-text-muted">
                    Không tìm thấy giao dịch nào phù hợp với bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const isIncome = tx.type === "INCOME";
                  return (
                    <tr key={tx.id} className="hover:bg-surface-alt/20 transition-colors">
                      {/* Danh mục */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-lg bg-surface-alt border border-border-custom/50 flex items-center justify-center text-base shrink-0 select-none">
                            {tx.category?.icon || "❓"}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-text-primary truncate">{tx.category?.name || "Danh mục cũ"}</p>
                            <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider block mt-0.5">
                              {isIncome ? "Khoản Thu" : "Khoản Chi"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Ghi chú */}
                      <td className="px-6 py-4 text-text-secondary max-w-[200px] truncate">
                        {tx.description || <span className="text-text-muted/65 italic">-</span>}
                      </td>

                      {/* Ngày */}
                      <td className="px-6 py-4 text-text-secondary font-medium">
                        {new Date(tx.date).toLocaleDateString("vi-VN", {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                        })}
                      </td>

                      {/* Số tiền */}
                      <td className={`px-6 py-4 text-right font-bold ${
                        isIncome ? "text-success-custom" : "text-danger-custom"
                      }`}>
                        {isIncome ? "+" : "-"} {formatCurrency(tx.amount)}
                      </td>

                      {/* Tác vụ */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleEdit(tx)}
                            title="Sửa giao dịch"
                            className="p-1.5 rounded-lg border border-border-custom text-text-secondary hover:text-text-primary hover:bg-surface-alt transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteRequest(tx)}
                            title="Xóa giao dịch"
                            className="p-1.5 rounded-lg border border-border-custom text-text-secondary hover:text-danger-custom hover:border-danger-custom/25 hover:bg-danger-custom/5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 4. PAGINATION CONTROLS */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-border-custom flex items-center justify-between text-xs font-semibold text-text-secondary bg-surface-alt/10">
            <span>
              Trang <span className="text-text-primary font-bold">{page}</span> / <span className="text-text-primary">{totalPages}</span>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((prev) => prev - 1)}
                className="p-1.5 rounded-lg border border-border-custom bg-surface hover:bg-surface-alt transition-colors disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages || isLoading}
                onClick={() => setPage((prev) => prev + 1)}
                className="p-1.5 rounded-lg border border-border-custom bg-surface hover:bg-surface-alt transition-colors disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Render Add/Edit Modal */}
      {isOpenForm && (
        <TransactionForm
          transaction={selectedTransaction}
          categories={categories}
          onClose={(budgetMessage) => {
            setIsOpenForm(false);
            setSelectedTransaction(null);
            if (budgetMessage) {
              setBudgetWarning(budgetMessage);
              // Tự động tắt cảnh báo sau 8 giây
              setTimeout(() => {
                setBudgetWarning(null);
              }, 8000);
            }
            fetchFilteredData(page); // Reload lại trang hiện tại
          }}
        />
      )}

      {/* Custom Confirmation Modal for Transaction Deletion */}
      {deletingTransaction && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-surface rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-border-custom p-6 space-y-4 animate-fadeIn">
            <div className="flex items-center gap-3 text-danger-custom">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="font-semibold text-text-primary text-base">Xác nhận xóa giao dịch</h3>
            </div>
            
            <p className="text-sm text-text-secondary leading-relaxed">
              Bạn có chắc chắn muốn xóa giao dịch phân loại{" "}
              <span className="font-bold text-text-primary">
                "{deletingTransaction.category?.icon || "❓"} {deletingTransaction.category?.name || "Danh mục cũ"}"
              </span>{" "}
              trị giá{" "}
              <span className="font-bold text-text-primary">
                {formatCurrency(deletingTransaction.amount)}
              </span>{" "}
              không? Thao tác này không thể phục hồi.
            </p>

            {deleteError && (
              <div className="p-3 rounded-lg bg-danger-custom/10 border border-danger-custom/15 text-danger-custom text-xs leading-relaxed font-medium">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2 border-t border-border-custom">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingTransaction(null)}
                className="px-4 py-2 text-xs font-semibold text-text-secondary border border-border-custom rounded-xl hover:bg-surface-alt transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-danger-custom hover:bg-red-700 rounded-xl flex items-center gap-1.5 transition-all shadow-sm cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Đang xóa...
                  </>
                ) : (
                  "Đồng ý xóa"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
