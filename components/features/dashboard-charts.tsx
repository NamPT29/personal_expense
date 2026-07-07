"use client";

import { useState, useEffect, useRef } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { getDashboardChartData } from "@/app/actions/transaction-actions";
import { Loader2, Calendar } from "lucide-react";

interface TrendDataPoint {
  name: string;
  thu: number;
  chi: number;
}

interface CategoryPiePoint {
  name: string;
  value: number;
}

interface DashboardChartsProps {
  initialTrendData: TrendDataPoint[];
  initialCategoryData: CategoryPiePoint[];
}

type RangeType = "week" | "month" | "3months" | "6months" | "12months" | "custom";

const PIE_COLORS = [
  "#B08D57", // Champagne Gold
  "#0D9488", // Teal
  "#1E3A8A", // Indigo
  "#C2410C", // Cam sẫm
  "#4F46E5", // Tím xanh
  "#0F766E", // Teal sẫm
  "#B91C1C", // Đỏ rượu
  "#4B5563", // Xám Slate
];

export default function DashboardCharts({ initialTrendData, initialCategoryData }: DashboardChartsProps) {
  const [mounted, setMounted] = useState(false);

  // Bộ lọc states
  const [rangeType, setRangeType] = useState<RangeType>("6months");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  // Dữ liệu states
  const [trendData, setTrendData] = useState<TrendDataPoint[]>(initialTrendData);
  const [categoryData, setCategoryData] = useState<CategoryPiePoint[]>(initialCategoryData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Đồng bộ ngày hôm nay định dạng YYYY-MM-DD để khóa chặn chọn tương lai
  const todayStr = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Gọi API tải dữ liệu biểu đồ
  const fetchCharts = async () => {
    // Nếu chọn custom mà chưa nhập đủ ngày thì không gọi
    if (rangeType === "custom" && (!customStart || !customEnd)) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await getDashboardChartData({
        rangeType,
        customStart: rangeType === "custom" ? customStart : undefined,
        customEnd: rangeType === "custom" ? customEnd : undefined,
      });

      if (response && response.success && response.data) {
        setTrendData(response.data.trendData);
        setCategoryData(response.data.categoryData);
      } else if (response && response.error) {
        setError(response.error);
      }
    } catch (err) {
      setError("Không thể tải dữ liệu biểu đồ.");
    } finally {
      setIsLoading(false);
    }
  };

  const isFirstRender = useRef(true);

  // Kích hoạt gọi khi thay đổi rangeType không phải custom
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (rangeType !== "custom") {
      fetchCharts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeType]);

  // Kích hoạt gọi khi thay đổi custom ngày
  useEffect(() => {
    if (rangeType === "custom" && customStart && customEnd) {
      // Validate: ngày kết thúc không được nhỏ hơn bắt đầu
      if (new Date(customEnd) < new Date(customStart)) {
        setError("Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.");
        return;
      }
      fetchCharts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customStart, customEnd, rangeType]);

  const formatTooltipValue = (value: any) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    }).format(value);
  };

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
        <div className="lg:col-span-2 h-[360px] bg-surface-alt/40 rounded-2xl border border-border-custom" />
        <div className="h-[360px] bg-surface-alt/40 rounded-2xl border border-border-custom" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* THANH BỘ LỌC THỜI GIAN BIỂU ĐỒ */}
      <div className="p-4 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-1.5 select-none">
            <Calendar className="w-3.5 h-3.5 text-accent" />
            <span>Khoảng thời gian:</span>
          </span>
          
          {/* Dropdown Chọn nhanh */}
          <select
            value={rangeType}
            onChange={(e) => setRangeType(e.target.value as RangeType)}
            className="px-3 py-1.5 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent cursor-pointer transition-all"
          >
            <option value="week">1 Tuần qua (7 ngày)</option>
            <option value="month">1 Tháng qua (30 ngày)</option>
            <option value="3months">3 tháng gần nhất</option>
            <option value="6months">6 tháng gần nhất</option>
            <option value="12months">12 tháng gần nhất</option>
            <option value="custom">Tùy chọn khoảng ngày</option>
          </select>
        </div>

        {/* Cụm input chọn ngày tùy chỉnh (Chỉ hiện khi chọn custom) */}
        {rangeType === "custom" && (
          <div className="flex items-center gap-2 animate-fadeIn">
            <input
              type="date"
              max={todayStr}
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent cursor-pointer"
            />
            <span className="text-text-muted text-xs font-bold">đến</span>
            <input
              type="date"
              max={todayStr}
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-surface-alt border border-border-custom text-text-primary text-xs focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent cursor-pointer"
            />
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-danger-custom/10 border border-danger-custom/15 text-danger-custom text-xs font-semibold">
          {error}
        </div>
      )}

      {/* BIỂU ĐỒ CHÍNH */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 relative">
        {isLoading && (
          <div className="absolute inset-0 bg-white/40 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-2xl">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
          </div>
        )}

        {/* 1. BIỂU ĐỒ ĐƯỜNG: XU HƯỚNG */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
          <div>
            <h3 className="font-semibold text-text-primary text-sm">Xu hướng tài chính</h3>
            <p className="text-xs text-text-secondary mt-0.5">Thống kê so sánh tổng thu và tổng chi tích lũy theo khoảng lọc</p>
          </div>
          
          <div className="h-[280px] w-full text-xs font-semibold">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trendData}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="#9CA3AF" 
                  tickLine={false} 
                  axisLine={false}
                  dy={10}
                />
                <YAxis 
                  stroke="#9CA3AF" 
                  tickLine={false} 
                  axisLine={false}
                  dx={-10}
                />
                <Tooltip 
                  formatter={formatTooltipValue}
                  contentStyle={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E5E7EB",
                    borderRadius: "12px",
                    fontSize: "12px",
                    fontWeight: "bold",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.03)",
                  }}
                />
                <Legend 
                  verticalAlign="top" 
                  height={36} 
                  iconType="circle"
                  iconSize={8}
                />
                <Line
                  name="Khoản Thu (+)"
                  type="monotone"
                  dataKey="thu"
                  stroke="#0D9488"
                  strokeWidth={3}
                  activeDot={{ r: 6 }}
                  dot={{ strokeWidth: 2, r: 3 }}
                />
                <Line
                  name="Khoản Chi (-)"
                  type="monotone"
                  dataKey="chi"
                  stroke="#B91C1C"
                  strokeWidth={3}
                  activeDot={{ r: 6 }}
                  dot={{ strokeWidth: 2, r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. BIỂU ĐỒ TRÒN: CƠ CẤU */}
        <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-4">
          <div>
            <h3 className="font-semibold text-text-primary text-sm">Cơ cấu chi tiêu lọc</h3>
            <p className="text-xs text-text-secondary mt-0.5">Tỷ lệ các khoản chi tiêu theo danh mục trong khoảng lọc</p>
          </div>

          <div className="h-[200px] w-full relative flex items-center justify-center">
            {categoryData.length === 0 ? (
              <div className="text-center text-text-muted text-xs py-12">
                Chưa phát sinh giao dịch chi tiêu nào trong khoảng thời gian này.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={formatTooltipValue} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {categoryData.length > 0 && (
            <div className="max-h-[85px] overflow-y-auto space-y-1.5 pr-1.5 scrollbar-thin text-xs text-text-secondary font-medium">
              {categoryData.map((entry, index) => (
                <div key={entry.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span 
                      className="w-2.5 h-2.5 rounded-full shrink-0" 
                      style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }}
                    />
                    <span className="truncate text-text-primary">{entry.name}</span>
                  </div>
                  <span className="shrink-0 font-semibold">{formatTooltipValue(entry.value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
