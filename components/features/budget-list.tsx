"use client";

import { useState, useEffect } from "react";
import { setBudget, getBudgetStatus } from "@/app/actions/budget-actions";
import { Loader2, Plus, Edit2, Calendar, Check, X, AlertTriangle } from "lucide-react";

interface BudgetStatusPoint {
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  limitAmount: number;
  spentAmount: number;
  remainingAmount: number;
  percentage: number;
  isSet: boolean;
}

interface BudgetListProps {
  initialData: BudgetStatusPoint[];
}

export default function BudgetList({ initialData }: BudgetListProps) {
  const [mounted, setMounted] = useState(false);

  // Bộ lọc Tháng/Năm
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  // Dữ liệu ngân sách
  const [budgets, setBudgets] = useState<BudgetStatusPoint[]>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // States quản lý Dialog thiết lập ngân sách
  const [editingBudget, setEditingBudget] = useState<BudgetStatusPoint | null>(null);
  const [inputAmount, setInputAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch trạng thái ngân sách khi đổi Tháng/Năm
  const fetchBudgetStatus = async (month: number, year: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getBudgetStatus(month, year);
      if (response && response.success && response.data) {
        setBudgets(response.data);
      } else if (response && response.error) {
        setError(response.error);
      }
    } catch (err) {
      setError("Không thể tải thông tin ngân sách.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (mounted) {
      fetchBudgetStatus(selectedMonth, selectedYear);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth, selectedYear]);

  // Xử lý gửi form thiết lập ngân sách
  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBudget) return;

    const amountNum = parseFloat(inputAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError("Vui lòng nhập hạn mức lớn hơn 0.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const response = await setBudget({
        categoryId: editingBudget.categoryId,
        amount: amountNum,
        month: selectedMonth,
        year: selectedYear,
      });

      if (response && response.success) {
        setSuccessMsg(response.message || "Thiết lập thành công!");
        setEditingBudget(null);
        setInputAmount("");
        // Load lại danh sách ngân sách cập nhật mới
        await fetchBudgetStatus(selectedMonth, selectedYear);
      } else if (response && response.error) {
        setError(response.error);
      }
    } catch (err) {
      setError("Đã xảy ra lỗi khi lưu hạn mức.");
    } finally {
      setIsSubmitting(false);
      // Tự động tắt thông báo sau 3 giây
      setTimeout(() => {
        setSuccessMsg(null);
      }, 3000);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  };

  // Xác định màu sắc của thanh Tiến trình (Progress Bar)
  const getProgressBarColorClass = (percentage: number) => {
    if (percentage < 70) return "bg-success-custom"; // Xanh lá (< 70%)
    if (percentage <= 100) return "bg-accent";      // Vàng Champagne (70% - 100%)
    return "bg-danger-custom animate-pulse";          // Đỏ rực (> 100% / Vượt ngân sách)
  };

  const getTextColorClass = (percentage: number) => {
    if (percentage < 70) return "text-success-custom";
    if (percentage <= 100) return "text-accent";
    return "text-danger-custom font-bold";
  };

  if (!mounted) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-14 bg-surface rounded-2xl border border-border-custom" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-surface rounded-2xl border border-border-custom" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. THANH ĐIỀU KHIỂN BỘ LỌC THỜI GIAN */}
      <div className="p-4 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 select-none">
          <Calendar className="w-4 h-4 text-accent" />
          <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">
            Thời gian ngân sách:
          </span>
        </div>

        <div className="flex items-center gap-3">
          {/* Bộ chọn tháng */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-1.5 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs font-semibold focus:outline-none cursor-pointer focus:border-accent"
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <option key={i + 1} value={i + 1}>
                Tháng {i + 1}
              </option>
            ))}
          </select>

          {/* Bộ chọn năm */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-1.5 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs font-semibold focus:outline-none cursor-pointer focus:border-accent"
          >
            {Array.from({ length: 5 }).map((_, i) => {
              const yr = now.getFullYear() - 2 + i;
              return (
                <option key={yr} value={yr}>
                  Năm {yr}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Thông báo kết quả phản hồi */}
      {error && (
        <div className="p-3.5 rounded-xl bg-danger-custom/10 border border-danger-custom/15 text-danger-custom text-xs font-semibold animate-fadeIn">
          {error}
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-success-custom/10 border border-success-custom/15 text-success-custom text-xs font-semibold animate-fadeIn">
          {successMsg}
        </div>
      )}

      {/* 2. DANH SÁCH NGÂN SÁCH CÁC DANH MỤC */}
      {isLoading ? (
        <div className="py-20 flex justify-center items-center">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
        </div>
      ) : budgets.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-surface border border-border-custom text-text-muted text-xs">
          Bạn chưa thiết lập danh mục chi tiêu nào. Hãy vào mục "Danh mục" để khởi tạo trước.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
          {budgets.map((b) => (
            <div 
              key={b.categoryId} 
              className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.04)] transition duration-200 flex flex-col justify-between gap-4"
            >
              {/* Header của thẻ danh mục ngân sách */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-surface-alt border border-border-custom flex items-center justify-center text-lg shrink-0">
                    {b.categoryIcon}
                  </span>
                  <div className="min-w-0">
                    <h4 className="font-semibold text-text-primary text-sm truncate">
                      {b.categoryName}
                    </h4>
                    <p className="text-[10px] text-text-muted mt-0.5 uppercase tracking-wider">
                      Ngân sách tháng {selectedMonth}/{selectedYear}
                    </p>
                  </div>
                </div>

                {/* Nút thiết lập/chỉnh sửa */}
                <button
                  onClick={() => {
                    setEditingBudget(b);
                    setInputAmount(b.limitAmount > 0 ? b.limitAmount.toString() : "");
                  }}
                  className="p-2 rounded-lg bg-surface-alt border border-border-custom text-text-secondary hover:text-accent hover:border-accent/40 transition shrink-0 cursor-pointer"
                  title={b.isSet ? "Sửa hạn mức" : "Đặt hạn mức"}
                >
                  {b.isSet ? <Edit2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                </button>
              </div>

              {/* Nội dung ngân sách */}
              <div className="space-y-3.5">
                {b.isSet ? (
                  <>
                    {/* Tiến độ và số tiền */}
                    <div className="flex items-end justify-between gap-4 text-xs font-semibold">
                      <div className="space-y-0.5">
                        <span className="text-[10px] text-text-muted uppercase tracking-wider block">Đã chi tiêu</span>
                        <span className="text-text-primary text-sm">
                          {formatCurrency(b.spentAmount)} <span className="text-text-muted font-normal text-xs">/ {formatCurrency(b.limitAmount)}</span>
                        </span>
                      </div>
                      <div className="text-right">
                        <span className={`${getTextColorClass(b.percentage)} text-sm block`}>
                          {b.percentage}%
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar đổi màu thông minh */}
                    <div className="w-full h-2 rounded-full bg-surface-alt overflow-hidden border border-border-custom/50">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ease-out ${getProgressBarColorClass(b.percentage)}`}
                        style={{ width: `${Math.min(b.percentage, 100)}%` }}
                      />
                    </div>

                    {/* Footer báo trạng thái số dư ngân sách */}
                    <div className="flex items-center justify-between text-[11px] font-medium pt-1 border-t border-border-custom/30">
                      {b.spentAmount > b.limitAmount ? (
                        <div className="flex items-center gap-1 text-danger-custom">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Đã vượt hạn mức {formatCurrency(b.spentAmount - b.limitAmount)}</span>
                        </div>
                      ) : (
                        <span className="text-text-secondary">
                          Còn lại có thể tiêu: <span className="text-success-custom font-semibold">{formatCurrency(b.limitAmount - b.spentAmount)}</span>
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-4 text-center border-2 border-dashed border-border-custom rounded-xl text-text-muted text-xs flex flex-col items-center justify-center gap-2">
                    <span>Chưa thiết lập hạn mức ngân sách tháng này.</span>
                    <button
                      onClick={() => {
                        setEditingBudget(b);
                        setInputAmount("");
                      }}
                      className="px-3 py-1 bg-accent/10 hover:bg-accent/15 text-accent font-semibold text-[10px] rounded-lg border border-accent/20 cursor-pointer transition"
                    >
                      Thiết lập ngay
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. DIALOG MODAL THIẾT LẬP NGÂN SÁCH (POPUP) */}
      {editingBudget && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-surface border border-border-custom rounded-2xl p-6 w-full max-w-sm shadow-[0_20px_50px_rgba(0,0,0,0.15)] space-y-4">
            {/* Header Modal */}
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-text-primary text-sm">
                {editingBudget.isSet ? "Chỉnh sửa hạn mức" : "Thiết lập hạn mức chi"}
              </h3>
              <button 
                onClick={() => setEditingBudget(null)}
                className="p-1.5 rounded-lg bg-surface-alt border border-border-custom hover:bg-surface-alt/80 transition cursor-pointer text-text-muted"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Thông tin danh mục */}
            <div className="p-3 bg-surface-alt rounded-xl border border-border-custom flex items-center gap-3">
              <span className="text-xl">{editingBudget.categoryIcon}</span>
              <div>
                <p className="font-semibold text-text-primary text-xs">{editingBudget.categoryName}</p>
                <p className="text-[9px] text-text-muted mt-0.5">ÁP DỤNG THÁNG {selectedMonth}/{selectedYear}</p>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveBudget} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-text-secondary uppercase tracking-wider">
                  Hạn mức tiền chi tiêu (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Ví dụ: 500.00"
                  value={inputAmount}
                  onChange={(e) => setInputAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingBudget(null)}
                  className="px-3.5 py-2 border border-border-custom rounded-xl text-xs font-semibold hover:bg-surface-alt cursor-pointer transition text-text-secondary"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-primary-custom hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Lưu hạn mức</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
