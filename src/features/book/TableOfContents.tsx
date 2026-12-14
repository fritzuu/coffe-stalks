import {
  BookmarkSimple,
  BookOpen,
  MagnifyingGlass,
  Plus,
  Stamp,
  X,
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import emptyPassportArt from "../../assets/images/empty-passport.jpg";
import type { BookSettings, PlaceWithVisits } from "../../db/types";
import { EASE_EDITORIAL, staggerContainer, staggerItem } from "../../lib/motion";
import { triggerHaptic } from "../../lib/native";

export type TocFilter = "all" | "visited" | "wishlist";

interface TableOfContentsProps {
  settings: BookSettings;
  places: PlaceWithVisits[];
  lastVisitedPlaceId: string | null;
  onOpenPlacePage: (placeId: string) => void;
  onOpenCover: () => void;
  onOpenStampSheet: () => void;
  onOpenColophon: () => void;
  onOpenCapture: () => void;
}

export function TableOfContents({
  settings,
  places,
  lastVisitedPlaceId,
  onOpenPlacePage,
  onOpenCover,
  onOpenStampSheet,
  onOpenColophon,
  onOpenCapture,
}: TableOfContentsProps) {
  const [filter, setFilter] = useState<TocFilter>("all");
  const [query, setQuery] = useState("");

  const pageNumberById = useMemo(() => {
    const map = new Map<string, number>();
    places.forEach((p, idx) => map.set(p.id, idx + 2));
    return map;
  }, [places]);

  const lastPlace = useMemo(
    () => places.find((p) => p.id === lastVisitedPlaceId) ?? null,
    [places, lastVisitedPlaceId]
  );

  const groupedChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = places.filter((p) => {
      if (filter !== "all" && p.status !== filter) return false;
      if (!q) return true;
      const hay = [
        p.name,
        p.area,
        p.chapter ?? "",
        p.latestVisit?.menuOrdered ?? "",
        p.latestVisit?.brewMethod ?? "",
        ...(p.latestVisit?.flavorNotes ?? []),
        ...(p.latestVisit?.bestFor ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    const chapters = new Map<string, PlaceWithVisits[]>();
    for (const p of filtered) {
      const chap = p.chapter?.trim() || p.area.split(",").pop()?.trim() || "Lainnya";
      const list = chapters.get(chap) ?? [];
      list.push(p);
      chapters.set(chap, list);
    }

    return Array.from(chapters.entries());
  }, [places, filter, query]);

  const stampSheetPage = places.length + 2;
  const colophonPage = places.length + 3;

  return (
    <section
      className="book-leaf min-h-[calc(100dvh-76px)] px-6 pt-6 pb-28"
      aria-label="Daftar Isi Album CoffeStalks"
    >
      {/* Top Running Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-linen)] pb-2.5">
        <button
          type="button"
          onClick={() => {
            triggerHaptic("flip");
            onOpenCover();
          }}
          className="font-mono-meta inline-flex min-h-[36px] items-center gap-1.5 text-xs text-[var(--ink-walnut)] hover:text-[var(--ink-espresso)]"
        >
          <BookOpen size={15} weight="duotone" />
          <span>Sampul</span>
        </button>
        <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
          HAL. 01 · DAFTAR ISI
        </span>
      </div>

      {/* Book Title & Editorial Heading */}
      <header className="mt-5">
        <p className="font-editorial-italic text-lg text-[var(--ink-walnut)]">
          {settings.volumeTitle}
        </p>
        <h1 className="font-display mt-0.5 text-3xl font-bold tracking-tight text-[var(--ink-espresso)]">
          Daftar Isi
        </h1>
      </header>

      {/* Ribbon Resume Strip (only if user has a last opened page) */}
      {lastPlace && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic("flip");
            onOpenPlacePage(lastPlace.id);
          }}
          className="mt-4 flex min-h-[44px] w-full items-center justify-between border-y border-[var(--border-linen)] py-2.5 text-left"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-terracotta)]">
            <BookmarkSimple size={16} weight="duotone" />
            <span>Pita pembatas: {lastPlace.name}</span>
          </span>
          <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
            hal. {String(pageNumberById.get(lastPlace.id) ?? 2).padStart(2, "0")}
          </span>
        </button>
      )}

      {/* Editorial Underlined Search + Clean Text Tabs (Zero Rounded Pill Cluster) */}
      <div className="mt-4 flex items-center gap-2 border-b border-[var(--ink-espresso)]/25 pb-1">
        <MagnifyingGlass
          size={16}
          weight="regular"
          className="shrink-0 text-[var(--ink-walnut)]"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama kedai, bab, menu, atau cocok buat..."
          className="min-h-[38px] w-full bg-transparent text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/70 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="text-[var(--ink-walnut)]"
          >
            <X size={15} />
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center gap-5 border-b border-[var(--border-linen)]">
        {(
          [
            { id: "all", label: `Semua (${places.length})` },
            {
              id: "visited",
              label: `Dicap (${places.filter((p) => p.status === "visited").length})`,
            },
            {
              id: "wishlist",
              label: `Wishlist (${places.filter((p) => p.status === "wishlist").length})`,
            },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`relative min-h-[38px] pb-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "text-[var(--ink-espresso)]"
                  : "text-[var(--ink-walnut)] hover:text-[var(--ink-espresso)]"
              }`}
            >
              {tab.label}
              {active && (
                <motion.span
                  layoutId="toc-underline"
                  transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent-terracotta)]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Chapters & Dotted-Leader Printed Index */}
      {groupedChapters.length === 0 ? (
        <div className="mt-8 flex flex-col items-center py-6 text-center">
          <img
            src={emptyPassportArt}
            alt="Halaman kosong CoffeStalks"
            className="aspect-[4/5] w-28 border border-[var(--border-linen)] object-cover"
          />
          <h2 className="font-display mt-4 text-lg font-bold text-[var(--ink-espresso)]">
            {query ? "Tidak ada entri yang cocok" : "Lembaran Buku Masih Kosong"}
          </h2>
          <p className="mt-1 max-w-[250px] text-xs text-[var(--ink-walnut)]">
            {query
              ? "Coba kata kunci lain untuk menelusuri isi albummu."
              : "Mulai catat coffee shop pertamamu agar tertulis di daftar isi buku ini."}
          </p>
          {!query && (
            <button
              type="button"
              onClick={onOpenCapture}
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[var(--accent-terracotta)] px-5 text-sm font-semibold text-[var(--canvas-cream)]"
            >
              <Plus size={16} weight="bold" />
              <span>Tulis Halaman Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-6 space-y-6"
        >
          {groupedChapters.map(([chapterName, chapterPlaces], chapterIdx) => (
            <motion.div key={chapterName} variants={staggerItem}>
              <div className="mb-2 flex items-baseline justify-between">
                <h2 className="font-mono-meta text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brand-forest)]">
                  BAB {String(chapterIdx + 1).padStart(2, "0")} — {chapterName}
                </h2>
                <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                  {chapterPlaces.length} spot
                </span>
              </div>

              <ol className="space-y-1">
                {chapterPlaces.map((place) => {
                  const pageNo = pageNumberById.get(place.id) ?? 2;
                  const isWishlist = place.status === "wishlist";
                  return (
                    <li key={place.id}>
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic("flip");
                          onOpenPlacePage(place.id);
                        }}
                        aria-label={`Buka halaman ${place.name}`}
                        className="group flex min-h-[48px] w-full flex-col justify-center py-1.5 text-left transition-colors hover:bg-[var(--surface-parchment)]/55"
                      >
                        <div className="flex w-full items-baseline gap-2">
                          <span className="font-display truncate text-lg font-semibold text-[var(--ink-espresso)] group-hover:text-[var(--accent-terracotta)]">
                            {place.name}
                          </span>
                          <span
                            aria-hidden="true"
                            className="toc-leader mb-1 h-2 flex-1"
                          />
                          <span className="font-mono-meta shrink-0 text-xs font-semibold text-[var(--ink-espresso)]">
                            {String(pageNo).padStart(2, "0")}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-[var(--ink-walnut)]">
                          <span className="truncate">
                            {isWishlist
                              ? `Target · ${place.area}`
                              : place.latestVisit?.menuOrdered
                                ? `${place.latestVisit.menuOrdered}`
                                : place.area}
                          </span>
                          {place.averageRating !== null && (
                            <span className="font-mono-meta shrink-0 text-xs text-[var(--ink-walnut)]">
                              ★ {place.averageRating.toFixed(1)}
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Back Matter Index: Stamp Sheet & Colophon */}
      <div className="mt-8 border-t border-[var(--border-linen)] pt-4">
        <p className="font-mono-meta mb-2 text-xs uppercase tracking-[0.14em] text-[var(--ink-walnut)]">
          LAMPIRAN BELAKANG
        </p>

        <button
          type="button"
          onClick={() => {
            triggerHaptic("flip");
            onOpenStampSheet();
          }}
          className="flex min-h-[44px] w-full items-baseline gap-2 py-1 text-left"
        >
          <span className="inline-flex items-center gap-1.5 font-display text-lg font-semibold text-[var(--ink-espresso)]">
            <Stamp size={17} weight="duotone" className="text-[var(--accent-terracotta)]" />
            <span>Lembar Stempel Paspor</span>
          </span>
          <span aria-hidden="true" className="toc-leader mb-1 h-2 flex-1" />
          <span className="font-mono-meta text-xs font-semibold text-[var(--ink-espresso)]">
            {String(stampSheetPage).padStart(2, "0")}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic("flip");
            onOpenColophon();
          }}
          className="flex min-h-[44px] w-full items-baseline gap-2 py-1 text-left"
        >
          <span className="font-display text-lg font-semibold text-[var(--ink-espresso)]">
            Kolofon, Coffee DNA &amp; Backup
          </span>
          <span aria-hidden="true" className="toc-leader mb-1 h-2 flex-1" />
          <span className="font-mono-meta text-xs font-semibold text-[var(--ink-espresso)]">
            {String(colophonPage).padStart(2, "0")}
          </span>
        </button>
      </div>
    </section>
  );
}
