import { BookOpen, Map, Plus } from "lucide-react";

export type AppTab = "passport" | "capture" | "map";

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 left-1/2 z-30 w-full max-w-[440px] -translate-x-1/2 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md"
    >
      <div className="grid grid-cols-3 items-center gap-2">
        <button
          type="button"
          onClick={() => onChangeTab("passport")}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-xs font-semibold transition-colors ${
            activeTab === "passport"
              ? "text-[var(--accent-visited)]"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
          aria-current={activeTab === "passport" ? "page" : undefined}
        >
          <BookOpen className="h-5 w-5" />
          <span>Passport</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab("capture")}
          className={`mx-auto -mt-5 flex min-h-[52px] min-w-[104px] items-center justify-center gap-1.5 rounded-full border-2 border-[var(--bg-canvas)] px-4 text-sm font-bold shadow-md transition-transform active:scale-95 ${
            activeTab === "capture"
              ? "bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
              : "bg-[var(--accent-visited)] text-[var(--bg-canvas)]"
          }`}
          aria-current={activeTab === "capture" ? "page" : undefined}
        >
          <Plus className="h-4 w-4 stroke-[2.6]" />
          <span>Cap</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab("map")}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-xs font-semibold transition-colors ${
            activeTab === "map"
              ? "text-[var(--accent-visited)]"
              : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          }`}
          aria-current={activeTab === "map" ? "page" : undefined}
        >
          <Map className="h-5 w-5" />
          <span>Peta</span>
        </button>
      </div>
    </nav>
  );
}
