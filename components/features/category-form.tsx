"use client";

import { useState, useEffect } from "react";
import { createCategory, updateCategory } from "@/app/actions/category-actions";
import { Loader2, X } from "lucide-react";
import { z } from "zod";

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  icon: string;
}

interface CategoryFormProps {
  category?: Category | null; // Nếu có category tức là đang Chỉnh sửa, ngược lại là Thêm mới
  onClose: () => void;
}

// Client-side Zod Schema
const clientSchema = z.object({
  name: z.string().min(1, "Tên danh mục không được để trống").max(30, "Tên danh mục không quá 30 kí tự"),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().min(1, "Emoji không được để trống").max(4, "Emoji tối đa 4 kí tự"),
});

export default function CategoryForm({ category, onClose }: CategoryFormProps) {
  const isEditMode = !!category;
  
  const [name, setName] = useState("");
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [icon, setIcon] = useState("🍔"); // Default icon
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; type?: string; icon?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  // Pre-fill dữ liệu nếu ở chế độ Chỉnh sửa
  useEffect(() => {
    if (category) {
      setName(category.name);
      setType(category.type);
      setIcon(category.icon);
    }
  }, [category]);

  // Bộ sưu tập emoji phổ biến để người dùng tiện click nhanh
  const popularEmojis = ["🍔", "🚗", "🛒", "🎉", "💵", "🏆", "🏠", "💡", "🩺", "📚", "✈️", "☕", "🎮", "📈"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setIsLoading(true);

    const validation = clientSchema.safeParse({ name, type, icon });
    if (!validation.success) {
      const tempErrors: typeof fieldErrors = {};
      validation.error.issues.forEach((err) => {
        if (err.path[0]) {
          tempErrors[err.path[0] as keyof typeof fieldErrors] = err.message;
        }
      });
      setFieldErrors(tempErrors);
      setIsLoading(false);
      return;
    }

    try {
      let response;
      if (isEditMode && category) {
        response = await updateCategory(category.id, { name, type, icon });
      } else {
        response = await createCategory({ name, type, icon });
      }

      if (response && response.error) {
        setError(response.error);
      } else {
        // Thành công: Đóng modal
        onClose();
      }
    } catch (err) {
      setError("Đã xảy ra lỗi bất thường. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      {/* Modal Card */}
      <div 
        className="w-full max-w-md bg-surface rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-border-custom overflow-hidden animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-border-custom flex items-center justify-between">
          <h3 className="font-semibold text-text-primary text-base">
            {isEditMode ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}
          </h3>
          <button 
            onClick={onClose}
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

          {/* Tên Danh mục */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Tên danh mục
            </label>
            <input
              type="text"
              disabled={isLoading}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Ăn uống, Hóa đơn..."
              className={`w-full px-3.5 py-2 rounded-xl bg-surface-alt border ${
                fieldErrors.name ? "border-danger-custom" : "border-border-custom"
              } text-text-primary placeholder-text-muted text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition`}
              required
            />
            {fieldErrors.name && (
              <p className="text-xs text-danger-custom mt-1.5">{fieldErrors.name}</p>
            )}
          </div>

          {/* Loại Danh mục */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Loại danh mục
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setType("EXPENSE")}
                className={`py-2 px-3 rounded-xl border text-sm font-semibold text-center transition-all cursor-pointer ${
                  type === "EXPENSE"
                    ? "border-danger-custom/25 bg-danger-custom/5 text-danger-custom"
                    : "border-border-custom text-text-secondary hover:bg-surface-alt"
                }`}
              >
                Chi tiêu (Khoản Chi)
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => setType("INCOME")}
                className={`py-2 px-3 rounded-xl border text-sm font-semibold text-center transition-all cursor-pointer ${
                  type === "INCOME"
                    ? "border-success-custom/25 bg-success-custom/5 text-success-custom"
                    : "border-border-custom text-text-secondary hover:bg-surface-alt"
                }`}
              >
                Thu nhập (Khoản Thu)
              </button>
            </div>
          </div>

          {/* Biểu tượng Emoji */}
          <div>
            <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              Biểu tượng (Emoji)
            </label>
            <div className="flex gap-2.5">
              <input
                type="text"
                disabled={isLoading}
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                maxLength={4}
                className="w-12 h-10 text-center text-lg rounded-xl bg-surface-alt border border-border-custom text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent transition"
                required
              />
              {/* Emojis gợi ý nhanh */}
              <div className="flex-1 flex flex-wrap gap-1.5 items-center bg-surface-alt border border-border-custom/50 rounded-xl p-1.5 max-h-[84px] overflow-y-auto">
                {popularEmojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => setIcon(emoji)}
                    className="w-7 h-7 text-base flex items-center justify-center hover:bg-surface rounded-lg transition-colors cursor-pointer select-none active:scale-95"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
            {fieldErrors.icon && (
              <p className="text-xs text-danger-custom mt-1.5">{fieldErrors.icon}</p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-2 border-t border-border-custom flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-text-secondary border border-border-custom rounded-xl hover:bg-surface-alt transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 text-xs font-semibold text-white bg-primary-custom hover:bg-slate-800 rounded-xl flex items-center gap-1.5 transition-all shadow-sm cursor-pointer active:scale-95 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                isEditMode ? "Cập nhật" : "Tạo mới"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
