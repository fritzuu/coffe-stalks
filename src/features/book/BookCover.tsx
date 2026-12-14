import {
  ArrowRight,
  BookmarkSimple,
  Check,
  CoffeeBean,
  Compass,
  Leaf,
  PencilSimple,
  X,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import type {
  BookSettings,
  CoverEmblem,
  CoverTheme,
  PassportStats,
  UpdateBookSettingsInput,
} from "../../db/types";
import { bookCoverVariants, EASE_EDITORIAL, SPRING_SNAPPY } from "../../lib/motion";
import { triggerHaptic } from "../../lib/native";

interface BookCoverProps {
  settings: BookSettings;
  stats: PassportStats;
  lastPageLabel?: string | null;
  onOpenBook: () => void;
  onResumeLastPage?: () => void;
  onUpdateSettings: (input: UpdateBookSettingsInput) => Promise<void>;
}

const COVER_STYLES: Record<
  CoverTheme,
  {
    label: string;
    bg: string;
    spine: string;
    foil: string;
    sub: string;
    border: string;
    ribbon: string;
  }
> = {
  "forest-cloth": {
    label: "Roastery Cloth",
    bg: "#1E3F32",
    spine: "#132920",
    foil: "#E5C17B",
    sub: "#C7D6CD",
    border: "rgba(229, 193, 123, 0.42)",
    ribbon: "#B84A39",
  },
  "espresso-leather": {
    label: "Espresso Leather",
    bg: "#281D18",
    spine: "#18110E",
    foil: "#E5C17B",
    sub: "#CBBCAE",
    border: "rgba(229, 193, 123, 0.36)",
    ribbon: "#C98A3A",
  },
  "terracotta-linen": {
    label: "Terracotta Linen",
    bg: "#8F3B2E",
    spine: "#67281E",
    foil: "#FAF2DF",
    sub: "#F0D5C8",
    border: "rgba(250, 242, 223, 0.42)",
    ribbon: "#1E3F32",
  },
  "warm-kraft": {
    label: "Warm Kraft",
    bg: "#D9C5A5",
    spine: "#BBA380",
    foil: "#1E1612",
    sub: "#4C3E34",
    border: "rgba(30, 22, 18, 0.32)",
    ribbon: "#B84A39",
  },
};

function renderEmblem(emblem: CoverEmblem, color: string) {
  const props = { size: 36, weight: "duotone" as const, style: { color } };
  if (emblem === "compass-rose") return <Compass {...props} />;
  if (emblem === "leaf-crest") return <Leaf {...props} />;
  return <CoffeeBean {...props} />;
}

export function BookCover({
  settings,
  stats,
  lastPageLabel,
  onOpenBook,
  onResumeLastPage,
  onUpdateSettings,
}: BookCoverProps) {
  const [editingCover, setEditingCover] = useState(false);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [volumeTitle, setVolumeTitle] = useState(settings.volumeTitle);
  const [coverTheme, setCoverTheme] = useState<CoverTheme>(settings.coverTheme);
  const [emblem, setEmblem] = useState<CoverEmblem>(settings.emblem);
  const [saving, setSaving] = useState(false);

  const activeTheme = COVER_STYLES[editingCover ? coverTheme : settings.coverTheme];

  const handleOpen = () => {
    triggerHaptic("flip");
    onOpenBook();
  };

  const handleSaveCover = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateSettings({
        ownerName: ownerName.trim() || "Penjelajah Kopi",
        volumeTitle: volumeTitle.trim() || "Vol. 01 — Jejak Kopi 2026",
        coverTheme,
        emblem,
      });
      setEditingCover(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className="flex min-h-[calc(100dvh-76px)] flex-col justify-between px-4 pt-6 pb-24"
      aria-label="Sampul Buku CoffeStalks"
    >
      {/* Top quiet colophon line */}
      <div className="flex items-center justify-between">
        <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
          HAL. 00 · SAMPUL
        </span>
        <button
          type="button"
          onClick={() => {
            setOwnerName(settings.ownerName);
            setVolumeTitle(settings.volumeTitle);
            setCoverTheme(settings.coverTheme);
            setEmblem(settings.emblem);
            setEditingCover((v) => !v);
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[var(--ink-espresso)] underline decoration-[var(--border-linen)] underline-offset-4"
        >
          {editingCover ? (
            <>
              <X size={15} weight="regular" />
              <span>Tutup</span>
            </>
          ) : (
            <>
              <PencilSimple size={15} weight="duotone" />
              <span>Ubah Sampul</span>
            </>
          )}
        </button>
      </div>

      {/* Physical 3D Cloth-Bound Book Object */}
      <div className="my-5 flex flex-1 items-center justify-center [perspective:1400px]">
        <motion.div
          variants={bookCoverVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          drag={editingCover ? false : "x"}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={{ left: 0.25, right: 0.05 }}
          onDragEnd={(_, info) => {
            if (info.offset.x < -55 || info.velocity.x < -300) {
              handleOpen();
            }
          }}
          className="relative flex w-full max-w-[348px] select-none"
        >
          {/* Cloth Ribbon Bookmark peeking from top */}
          {lastPageLabel && onResumeLastPage && !editingCover && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic("flip");
                onResumeLastPage();
              }}
              aria-label={`Lanjut baca ${lastPageLabel}`}
              className="absolute -top-3 right-8 z-20 flex items-center gap-1 px-2.5 pt-2 pb-3 text-xs font-semibold text-[#FAF7F0] shadow-md transition-transform active:translate-y-0.5"
              style={{
                backgroundColor: activeTheme.ribbon,
                clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%)",
              }}
            >
              <BookmarkSimple size={13} weight="fill" />
              <span className="max-w-[116px] truncate">{lastPageLabel}</span>
            </button>
          )}

          {/* Main Hardcover Body */}
          <div
            onClick={editingCover ? undefined : handleOpen}
            role={editingCover ? undefined : "button"}
            tabIndex={editingCover ? undefined : 0}
            onKeyDown={(e) => {
              if (!editingCover && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                handleOpen();
              }
            }}
            aria-label={editingCover ? undefined : "Buka Buku Album CoffeStalks"}
            className="book-cloth-weave relative flex min-h-[476px] flex-1 flex-col justify-between overflow-hidden rounded-l-md rounded-r-2xl p-6 shadow-[0_24px_48px_-14px_rgba(30,22,18,0.45)] transition-colors duration-300"
            style={{ backgroundColor: activeTheme.bg }}
          >
            {/* Left Bound Spine + Debossed Groove */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-6"
              style={{
                background: `linear-gradient(90deg, ${activeTheme.spine} 0%, rgba(0,0,0,0.22) 72%, rgba(255,255,255,0.08) 84%, transparent 100%)`,
              }}
            />

            {/* Foil-Stamped Inner Frame */}
            <div
              className="relative ml-4 flex flex-1 flex-col justify-between border p-5"
              style={{ borderColor: activeTheme.border }}
            >
              {/* Top Edition Mark */}
              <div className="flex items-center justify-between">
                <span
                  className="font-mono-meta text-xs"
                  style={{ color: activeTheme.sub }}
                >
                  FIELD ALBUM
                </span>
                <span
                  className="font-mono-meta text-xs"
                  style={{ color: activeTheme.foil }}
                >
                  NO. 01
                </span>
              </div>

              {/* Center Debossed Emblem & Gold Foil Title */}
              <div className="my-8 text-center">
                <div
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border"
                  style={{ borderColor: activeTheme.border }}
                >
                  {renderEmblem(
                    editingCover ? emblem : settings.emblem,
                    activeTheme.foil
                  )}
                </div>

                <h1
                  className="font-display mt-5 text-3xl font-bold tracking-tight"
                  style={{ color: activeTheme.foil }}
                >
                  CoffeStalks
                </h1>
                <p
                  className="font-editorial-italic mt-1.5 text-lg"
                  style={{ color: activeTheme.sub }}
                >
                  {editingCover ? volumeTitle : settings.volumeTitle}
                </p>

                <div
                  className="mx-auto mt-5 h-px w-16"
                  style={{ backgroundColor: activeTheme.border }}
                />

                <p
                  className="mt-4 text-xs font-medium tracking-wide"
                  style={{ color: activeTheme.sub }}
                >
                  Milik{" "}
                  <strong style={{ color: activeTheme.foil }}>
                    {editingCover ? ownerName : settings.ownerName}
                  </strong>
                </p>
              </div>

              {/* Bottom Foil Statistics Line (Clean Typography, Zero Boxes) */}
              <div
                className="flex items-center justify-between border-t pt-3 font-mono-meta text-xs"
                style={{
                  borderColor: activeTheme.border,
                  color: activeTheme.sub,
                }}
              >
                <span>{stats.visitedPlaces} Kedai</span>
                <span>·</span>
                <span>{stats.uniqueAreas} Kota</span>
                <span>·</span>
                <span>{stats.totalStamps} Cap</span>
              </div>
            </div>
          </div>

          {/* Physical Stacked Paper Edges on Right */}
          <div
            aria-hidden="true"
            className="book-page-stack my-2 w-3 shrink-0 rounded-r-sm border-y border-r border-[#C9B9A0] shadow-inner"
          />
        </motion.div>
      </div>

      {/* Inline Cover Editor OR Open Book Prompt */}
      <AnimatePresence mode="wait">
        {editingCover ? (
          <motion.form
            key="cover-editor"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
            onSubmit={handleSaveCover}
            className="space-y-3 border-t border-[var(--border-linen)] pt-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                  Nama Pemilik
                </span>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="mt-1 min-h-[42px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                  Judul Volume
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={volumeTitle}
                  onChange={(e) => setVolumeTitle(e.target.value)}
                  className="mt-1 min-h-[42px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                {(Object.keys(COVER_STYLES) as CoverTheme[]).map((key) => {
                  const swatch = COVER_STYLES[key];
                  const active = coverTheme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCoverTheme(key)}
                      aria-label={`Sampul ${swatch.label}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform ${
                        active
                          ? "scale-105 border-[var(--accent-terracotta)]"
                          : "border-[var(--border-linen)]"
                      }`}
                      style={{ backgroundColor: swatch.bg }}
                    >
                      {active && (
                        <Check
                          size={15}
                          weight="bold"
                          style={{ color: swatch.foil }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: "coffee-seal", label: "Biji", icon: CoffeeBean },
                    { id: "compass-rose", label: "Kompas", icon: Compass },
                    { id: "leaf-crest", label: "Daun", icon: Leaf },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = emblem === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setEmblem(item.id)}
                      aria-label={`Emblem ${item.label}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-md border transition-colors ${
                        active
                          ? "border-[var(--ink-espresso)] bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
                          : "border-[var(--border-linen)] bg-[var(--surface-parchment)] text-[var(--ink-espresso)]"
                      }`}
                    >
                      <Icon size={17} weight="duotone" />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[46px] w-full rounded-md bg-[var(--brand-forest)] text-sm font-semibold text-[var(--canvas-cream)] disabled:opacity-60"
            >
              {saving ? "Menyimpan Sampul..." : "Simpan Perubahan Sampul"}
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="cover-cta"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-between border-t border-[var(--border-linen)] pt-3"
          >
            <p className="text-xs text-[var(--ink-walnut)]">
              Geser sampul ke kiri atau ketuk untuk membuka
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={SPRING_SNAPPY}
              onClick={handleOpen}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[var(--ink-espresso)] px-4 text-sm font-semibold text-[var(--canvas-cream)]"
            >
              <span>Buka Buku</span>
              <ArrowRight size={16} weight="bold" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
