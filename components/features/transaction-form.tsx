"use client";

import { useState, useEffect } from "react";
import { createTransaction, updateTransaction } from "@/app/actions/transaction-actions";
import { Loader2, X } from "lucide-react";
import { z } from "zod";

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
  date: string; // ISO string or date string
  description?: string | null;
}

interface TransactionFormProps {
  transaction?: Transaction | null; // Nếu có thì là Chỉnh sửa, ngược lại là Thêm mới
  categories: Category[];
  onClose: (budgetMessage?: string | null) => void;
}

// Client validation schema bằng Zod
const clientSchema = z.object({
  amount: z.number().positive("Số tiền phải lớn hơn 0"),
  type: z.enum(["INCOME", "EXPENSE"]),
  categoryId: z.string().min(1, "Vui lòng chọn danh mục phân loại"),
  date: z.string().min(1, "Vui lòng chọn ngày giao dịch"),
  description: z.string().max(200, "Ghi chú tối đa 200 ký tự").optional().nullable(),
});

export default function TransactionForm({ transaction, categories, onClose }: TransactionFormProps) {
  const isEditMode = !!transaction;

  const [amount, setAmount] = useState<string>("");
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ amount?: string; categoryId?: string; date?: string; description?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  // Lấy chuỗi ngày hôm nay định dạng YYYY-MM-DD để chặn chọn tương lai ở client-side
  const todayStr = new Date().toLocaleDateString("en-CA"); // Trả về dạng YYYY-MM-DD theo múi giờ địa phương

  // Đồng bộ thông tin khi mở Modal sửa
  useEffect(() => {
    if (transaction) {
      setAmount(transaction.amount.toString());
      setType(transaction.type);
      setCategoryId(transaction.categoryId);
      // Cắt chuỗi ISO lấy định dạng YYYY-MM-DD
      const formattedDate = new Date(transaction.date).toLocaleDateString("en-CA");
      setDate(formattedDate);
      setDescription(transaction.description || "");
    } else {
      // Thêm mới: Mặc định chọn ngày hôm nay
      setDate(todayStr);
      // Mặc định chọn danh mục đầu tiên thuộc loại EXPENSE (nếu có)
      const expenseCats = categories.filter((c) => c.type === "EXPENSE");
      if (expenseCats.length > 0) {
        setCategoryId(expenseCats[0].id);
      }
    }
  }, [transaction, categories, todayStr]);

  // Bộ lọc danh mục theo loại (Thu/Chi) hiện tại để tránh nhầm lẫn
  const filteredCategories = categories.filter((c) => c.type === type);

  // Khi thay đổi loại giao dịch, tự động cập nhật danh mục mặc định tương ứng với loại đó
  const handleTypeChange = (newType: "INCOME" | "EXPENSE") => {
    setType(newType);
    const matchedCats = categories.filter((c) => c.type === newType);
    if (matchedCats.length > 0) {
      setCategoryId(matchedCats[0].id);
    } else {
      setCategoryId("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setIsLoading(false);

    const numAmount = parseFloat(amount);
    const validation = clientSchema.safeParse({
      amount: isNaN(numAmount) ? 0 : numAmount,
      type,
      categoryId,
      date,
      description: description.trim() || null,
    });

    if (!validation.success) {
      const tempErrors: typeof fieldErrors = {};
      validation.error.issues.forEach((err) => {
        if (err.path[0]) {
          tempErrors[err.path[0] as keyof typeof fieldErrors] = err.message;
        }
      });
      setFieldErrors(tempErrors);
      return;
    }

    setIsLoading(true);

    try {
      let response;
      const dataPayload = {
        amount: numAmount,
        type,
        categoryId,
        date,
        description: description.trim() || null,
      };

      if (isEditMode && transaction) {
        response = await updateTransaction(transaction.id, dataPayload);
      } else {
        response = await createTransaction(dataPayload);
      }

      if (response && response.error) {
        setError(response.error);
      } else {
        // Truyền thông tin cảnh báo vượt ngân sách về lớp cha hiển thị Toast
        onClose(response && response.isOverBudget ? response.budgetMessage : null);
      }
    } catch (err) {
      setError("Đã xảy ra lỗi bất thường. Vui lòng kiểm tra và thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      {/* Modal Container */}
      <div 
        className="w-full max-w-md bg-surface rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-border-custom overflow-hidden animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-border-custom flex items-center justify-between">
          <h3 className="font-semibold text-text-primary text-base">
            {isEditMode ? "Chỉnh sửa giao dịch" : "Ghi nhận giao dịch mới"}
          </h3>
          <button 
            onClick={() => onClose(null)}
            className="text-text-muted hover:text-text-primary p-1 rounded-lg hover:bg-surface-alt transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-danger-custom/15 text-danger-custom text-xs font-medium">
              {error}
            </div>
          )}

          {/* Loại Giao Dịch */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Loại giao dịch
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleTypeChange("EXPENSE")}
                className={`py-2 px-3 rounded-xl border text-sm font-semibold text-center transition-all cursor-pointer ${
                  type === "EXPENSE"
                    ? "border-danger-custom/25 bg-danger-custom/5 text-danger-custom"
                    : "border-border-custom text-text-secondary hover:bg-surface-alt"
                }`}
              >
                Chi tiêu (-)
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handleTypeChange("INCOME")}
                className={`py-2 px-3 rounded-xl border text-sm font-semibold text-center transition-all cursor-pointer ${
                  type === "INCOME"
                    ? "border-success-custom/25 bg-success-custom/5 text-success-custom"
                    : "border-border-custom text-text-secondary hover:bg-surface-alt"
                }`}
              >
                Thu nhập (+)
              </button>
            </div>
          </div>

          {/* Số Tiền */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Số tiền
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                disabled={isLoading}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className={`w-full px-3.5 py-2 rounded-xl bg-surface-alt border ${
                  fieldErrors.amount ? "border-danger-custom" : "border-border-custom"
                } text-text-primary placeholder-text-muted text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition`}
                required
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-text-secondary">
                USD
              </span>
            </div>
            {fieldErrors.amount && (
              <p className="text-xs text-danger-custom mt-1.5">{fieldErrors.amount}</p>
            )}
          </div>

          {/* Danh mục và Ngày Giao dịch */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Danh mục */}
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Danh mục
              </label>
              <select
                disabled={isLoading}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition cursor-pointer"
                required
              >
                {filteredCategories.length === 0 ? (
                  <option value="" disabled>Chưa có danh mục</option>
                ) : (
                  filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon} {c.name}
                    </option>
                  ))
                )}
              </select>
              {filteredCategories.length === 0 && (
                <p className="text-[10px] text-accent mt-1">Hãy tạo danh mục trước!</p>
              )}
            </div>

            {/* Ngày giao dịch */}
            <div>
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                Ngày giao dịch
              </label>
              <input
                type="date"
                max={todayStr}
                disabled={isLoading}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl bg-surface-alt border ${
                  fieldErrors.date ? "border-danger-custom" : "border-border-custom"
                } text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition cursor-pointer`}
                required
              />
              {fieldErrors.date && (
                <p className="text-xs text-danger-custom mt-1.5">{fieldErrors.date}</p>
              )}
            </div>
          </div>

          {/* Ghi chú */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Ghi chú
            </label>
            <textarea
              disabled={isLoading}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nhập thông tin chi tiết về giao dịch..."
              rows={2}
              maxLength={200}
              className="w-full px-3.5 py-2 rounded-xl bg-surface-alt border border-border-custom text-text-primary placeholder-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition resize-none"
            />
            {fieldErrors.description && (
              <p className="text-xs text-danger-custom mt-1.5">{fieldErrors.description}</p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-border-custom flex justify-end gap-3">
            <button
              type="button"
              onClick={() => onClose(null)}
              className="px-4 py-2 text-xs font-semibold text-text-secondary border border-border-custom rounded-xl hover:bg-surface-alt transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading || filteredCategories.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary-custom hover:bg-slate-800 rounded-xl flex items-center gap-1.5 transition-all shadow-sm cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Đang ghi nhận...
                </>
              ) : (
                isEditMode ? "Cập nhật" : "Ghi nhận"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
