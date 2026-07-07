"use client";

import { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, AlertCircle, Loader2 } from "lucide-react";
import CategoryForm from "./category-form";
import { deleteCategory } from "@/app/actions/category-actions";

interface Category {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  icon: string;
}

interface CategoryListProps {
  initialCategories: Category[];
}

export default function CategoryList({ initialCategories }: CategoryListProps) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [activeTab, setActiveTab] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  
  // States điều khiển Modal Form (Thêm/Sửa)
  const [isOpenForm, setIsOpenForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  // States điều khiển Modal Xác nhận xoá
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Đồng bộ state khi initialCategories từ server component thay đổi (revalidate)
  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  // Lọc danh mục theo tab hiện tại
  const filteredCategories = categories.filter((c) => c.type === activeTab);

  const handleEdit = (category: Category) => {
    setSelectedCategory(category);
    setIsOpenForm(true);
  };

  const handleDeleteRequest = (category: Category) => {
    setDeleteError(null);
    setDeletingCategory(category);
  };

  const handleConfirmDelete = async () => {
    if (!deletingCategory) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const response = await deleteCategory(deletingCategory.id);
      if (response && response.error) {
        setDeleteError(response.error);
      } else {
        // Xoá thành công, đóng modal xác nhận
        setDeletingCategory(null);
      }
    } catch (err) {
      setDeleteError("Đã xảy ra lỗi hệ thống khi xóa danh mục.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tab Control & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-border-custom pb-1 gap-4">
        {/* Tab filters */}
        <div className="flex gap-6">
          <button
            onClick={() => setActiveTab("EXPENSE")}
            className={`pb-3 text-sm font-semibold transition-all relative cursor-pointer ${
              activeTab === "EXPENSE" ? "text-danger-custom font-bold" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Khoản Chi (Chi tiêu)
            {activeTab === "EXPENSE" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-danger-custom rounded-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab("INCOME")}
            className={`pb-3 text-sm font-semibold transition-all relative cursor-pointer ${
              activeTab === "INCOME" ? "text-success-custom font-bold" : "text-text-secondary hover:text-text-primary"
            }`}
          >
            Khoản Thu (Thu nhập)
            {activeTab === "INCOME" && (
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-success-custom rounded-full" />
            )}
          </button>
        </div>

        {/* Action Button */}
        <button
          onClick={() => {
            setSelectedCategory(null);
            setIsOpenForm(true);
          }}
          className="w-fit px-4 py-2 text-xs font-semibold text-white bg-primary-custom hover:bg-slate-800 rounded-xl shadow-sm transition-all active:scale-[0.97] cursor-pointer flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Thêm danh mục</span>
        </button>
      </div>

      {/* Grid List Categories */}
      {filteredCategories.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-surface border border-border-custom/50 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
          <AlertCircle className="w-8 h-8 text-text-muted mx-auto mb-3" />
          <p className="text-sm font-medium text-text-secondary">Chưa có danh mục nào trong tab này.</p>
          <p className="text-xs text-text-muted mt-1">Hãy nhấn nút "Thêm danh mục" ở trên để tạo mới.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className="bg-surface rounded-2xl p-5 border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-center justify-between hover:shadow-[0_4px_16px_rgba(0,0,0,0.03)] transition-all duration-300"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/15 flex items-center justify-center text-xl shrink-0 select-none">
                  {cat.icon}
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold text-text-primary text-sm truncate">{cat.name}</h4>
                  <span className="text-[10px] text-text-muted font-semibold uppercase tracking-wider block mt-0.5">
                    {cat.type === "INCOME" ? "Thu nhập" : "Chi tiêu"}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 ml-2">
                <button
                  onClick={() => handleEdit(cat)}
                  title="Sửa danh mục"
                  className="p-2 rounded-lg border border-border-custom text-text-secondary hover:text-text-primary hover:bg-surface-alt transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteRequest(cat)}
                  title="Xoá danh mục"
                  className="p-2 rounded-lg border border-border-custom text-text-secondary hover:text-danger-custom hover:border-danger-custom/20 hover:bg-danger-custom/5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Render Add/Edit Category Modal Form */}
      {isOpenForm && (
        <CategoryForm
          category={selectedCategory}
          onClose={() => {
            setIsOpenForm(false);
            setSelectedCategory(null);
          }}
        />
      )}

      {/* Custom Confirmation Modal for Deletion */}
      {deletingCategory && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-surface rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-border-custom p-6 space-y-4 animate-fadeIn">
            <div className="flex items-center gap-3 text-danger-custom">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="font-semibold text-text-primary text-base">Xác nhận xóa danh mục</h3>
            </div>
            
            <p className="text-sm text-text-secondary leading-relaxed">
              Bạn có chắc chắn muốn xóa danh mục{" "}
              <span className="font-bold text-text-primary">
                "{deletingCategory.icon} {deletingCategory.name}"
              </span>
              ? Thao tác này không thể hoàn tác.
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
                onClick={() => setDeletingCategory(null)}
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
