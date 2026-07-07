export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* 1. Header Section Skeleton */}
      <div className="space-y-2">
        <div className="h-7 w-48 bg-surface-alt rounded-lg" />
        <div className="h-4 w-72 bg-surface-alt rounded-lg" />
      </div>

      {/* 2. Top Metric Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div 
            key={i} 
            className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex items-center justify-between"
          >
            <div className="space-y-3 flex-1">
              <div className="h-3.5 w-24 bg-surface-alt rounded-full" />
              <div className="h-7 w-32 bg-surface-alt rounded-lg" />
              <div className="h-3 w-40 bg-surface-alt rounded-full" />
            </div>
            <div className="w-11 h-11 rounded-full bg-surface-alt shrink-0" />
          </div>
        ))}
      </div>

      {/* 3. Charts Section Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Chart box */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
          <div className="space-y-2">
            <div className="h-4 w-60 bg-surface-alt rounded-full" />
            <div className="h-3 w-80 bg-surface-alt rounded-full" />
          </div>
          <div className="h-[280px] w-full bg-surface-alt/45 rounded-xl" />
        </div>

        {/* Pie Chart box */}
        <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
          <div className="space-y-2">
            <div className="h-4 w-44 bg-surface-alt rounded-full" />
            <div className="h-3 w-64 bg-surface-alt rounded-full" />
          </div>
          <div className="h-[200px] w-full flex items-center justify-center">
            <div className="w-36 h-36 rounded-full border-[18px] border-surface-alt" />
          </div>
          <div className="space-y-2 pt-2">
            <div className="h-3 w-full bg-surface-alt rounded-full" />
            <div className="h-3 w-3/4 bg-surface-alt rounded-full" />
          </div>
        </div>
      </div>

      {/* 4. Recent Transactions List Skeleton */}
      <div className="p-6 rounded-2xl bg-surface border border-border-custom shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex justify-between items-center">
          <div className="h-4 w-40 bg-surface-alt rounded-full" />
          <div className="h-3.5 w-16 bg-surface-alt rounded-full" />
        </div>
        
        <div className="divide-y divide-border-custom">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3.5 flex-1">
                <div className="w-9 h-9 rounded-xl bg-surface-alt shrink-0" />
                <div className="space-y-2 min-w-0 flex-1 max-w-xs">
                  <div className="h-3.5 w-24 bg-surface-alt rounded-full" />
                  <div className="h-3 w-16 bg-surface-alt rounded-full" />
                </div>
              </div>
              <div className="h-4 w-16 bg-surface-alt rounded-full shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
