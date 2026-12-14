import {
  BookOpenText,
  ListBullets,
  MapTrifold,
  Plus,
  Stamp,
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { SPRING_SNAPPY } from "../lib/motion";
import { triggerHaptic } from "../lib/native";

export type AppTab = "book" | "index" | "capture" | "map" | "stamps";

interface BottomNavProps {
  activeTab: AppTab;
  onChangeTab: (tab: AppTab) => void;
}

const LEFT_ITEMS: ReadonlyArray<{
  id: AppTab;
  label: string;
  icon: typeof BookOpenText;
}> = [
  { id: "book", label: "Buku", icon: BookOpenText },
  { id: "index", label: "Indeks", icon: ListBullets },
];

const RIGHT_ITEMS: ReadonlyArray<{
  id: AppTab;
  label: string;
  icon: typeof MapTrifold;
}> = [
  { id: "map", label: "Peta", icon: MapTrifold },
  { id: "stamps", label: "Stempel", icon: Stamp },
];

export function BottomNav({ activeTab, onChangeTab }: BottomNavProps) {
  const renderItem = (item: {
    id: AppTab;
    label: string;
    icon: typeof BookOpenText;
  }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          triggerHaptic("light");
          onChangeTab(item.id);
        }}
        aria-current={isActive ? "page" : undefined}
        className={`relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${
          isActive
            ? "text-[var(--brand-forest)]"
            : "text-[var(--ink-walnut)] hover:text-[var(--ink-espresso)]"
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="paper-index-underline"
            transition={SPRING_SNAPPY}
            className="absolute top-0 right-3 left-3 h-[2px] bg-[var(--brand-forest)]"
          />
        )}
        <Icon size={20} weight={isActive ? "duotone" : "regular"} />
        <span className="leading-none">{item.label}</span>
      </button>
    );
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center">
      <nav
        aria-label="Navigasi Utama"
        className="flex w-full max-w-[440px] items-center justify-between border-t border-[var(--border-linen)] bg-[var(--surface-parchment)] px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        {LEFT_ITEMS.map(renderItem)}

        {/* Wax Seal Terracotta Capture Button */}
        <motion.button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            onChangeTab("capture");
          }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_SNAPPY}
          aria-label="Cap"
          aria-current={activeTab === "capture" ? "page" : undefined}
          className={`mx-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[var(--canvas-cream)] shadow-md transition-colors ${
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
            <Plus size={20} weight="bold" />
          </motion.span>
        </motion.button>

        {RIGHT_ITEMS.map(renderItem)}
      </nav>
    </div>
  );
}
