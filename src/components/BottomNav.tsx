import { motion } from "framer-motion";
import { BookMarked, BookOpen, Map, Plus, Sparkles } from "lucide-react";
import { SPRING_SNAPPY } from "../lib/motion";

export type AppTab = "passport" | "album" | "capture" | "map" | "insights";

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const LEFT_ITEMS: ReadonlyArray<{ id: AppTab; label: string; icon: typeof BookOpen }> = [
  { id: "passport", label: "Paspor", icon: BookOpen },
  { id: "album", label: "Album", icon: BookMarked },
];

const RIGHT_ITEMS: ReadonlyArray<{ id: AppTab; label: string; icon: typeof Map }> = [
  { id: "map", label: "Peta", icon: Map },
  { id: "insights", label: "DNA", icon: Sparkles },
];

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const renderNavItem = (item: { id: AppTab; label: string; icon: typeof BookOpen }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onChangeTab(item.id)}
        aria-current={isActive ? "page" : undefined}
        className={`relative flex min-h-[46px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1.5 text-[10px] font-semibold transition-colors ${
          isActive
            ? "text-[var(--canvas-cream)]"
            : "text-[var(--ink-walnut)] hover:text-[var(--ink-espresso)]"
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="floating-nav-pill"
            transition={SPRING_SNAPPY}
            className="absolute inset-0.5 rounded-full bg-[var(--brand-forest)] shadow-sm"
          />
        )}
        <Icon className="relative z-10 h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.85} />
        <span className="relative z-10 leading-none">{item.label}</span>
      </button>
    );
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[max(0.85rem,env(safe-area-inset-bottom))]">
      <nav
        aria-label="Navigasi Utama"
        className="pointer-events-auto flex w-full max-w-[404px] items-center justify-between gap-1 rounded-full border border-[var(--border-linen)]/90 bg-[var(--surface-elevated)]/92 p-1.5 shadow-[0_14px_36px_-10px_rgba(30,22,18,0.28)] backdrop-blur-xl"
      >
        {LEFT_ITEMS.map(renderNavItem)}

        {/* Center Tactile Capture Button */}
        <motion.button
          type="button"
          onClick={() => onChangeTab("capture")}
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          transition={SPRING_SNAPPY}
          aria-label="Cap"
          aria-current={activeTab === "capture" ? "page" : undefined}
          className={`relative mx-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-full shadow-[0_8px_20px_-4px_rgba(184,74,57,0.55)] transition-colors ${
            activeTab === "capture"
              ? "bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
              : "bg-[var(--accent-terracotta)] text-[var(--canvas-cream)]"
          }`}
        >
          <motion.span
            animate={{ rotate: activeTab === "capture" ? 45 : 0 }}
            transition={SPRING_SNAPPY}
            className="flex items-center justify-center"
          >
            <Plus className="h-5 w-5 stroke-[2.6]" />
          </motion.span>
        </motion.button>

        {RIGHT_ITEMS.map(renderNavItem)}
      </nav>
    </div>
  );
}
