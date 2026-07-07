"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Tag, ArrowLeftRight, Settings, PiggyBank } from "lucide-react";

export default function SidebarNav() {
  const pathname = usePathname();

  // Định nghĩa các đường dẫn hoạt động trong ứng dụng
  const links = [
    { 
      href: "/dashboard", 
      label: "Tổng quan", 
      icon: Home, 
      active: pathname === "/dashboard" 
    },
    { 
      href: "/categories", 
      label: "Danh mục", 
      icon: Tag, 
      active: pathname === "/categories" || pathname.startsWith("/categories/") 
    },
    { 
      href: "/transactions", 
      label: "Giao dịch", 
      icon: ArrowLeftRight, 
      active: pathname === "/transactions" || pathname.startsWith("/transactions/") 
    },
    { 
      href: "/budget", 
      label: "Hạn mức chi", 
      icon: PiggyBank, 
      active: pathname === "/budget" || pathname.startsWith("/budget/") 
    },
  ];

  return (
    <nav className="p-4 space-y-1">
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
              link.active
                ? "bg-accent/10 text-accent font-semibold border border-accent/5 shadow-sm"
                : "text-text-secondary hover:bg-surface-alt/70 hover:text-text-primary"
            }`}
          >
            <Icon className={`w-4 h-4 ${link.active ? "text-accent" : "text-text-secondary"}`} />
            <span>{link.label}</span>
          </Link>
        );
      })}
      
      {/* Các liên kết tạm thời bị khoá đối với module này */}
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-text-secondary cursor-not-allowed font-medium select-none opacity-50">
        <Settings className="w-4 h-4 text-text-secondary" />
        <span className="flex items-center gap-1 justify-between w-full">
          <span>Cài đặt</span>
          <span className="text-[10px] bg-surface text-text-muted px-1.5 py-0.5 rounded-full border border-border-custom font-normal">Lock</span>
        </span>
      </div>
    </nav>
  );
}
