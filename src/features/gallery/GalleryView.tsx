import { motion } from "framer-motion";
import { Coffee, Share2, Sparkles, Star } from "lucide-react";
import { useMemo, useState } from "react";
import emptyPassportArt from "../../assets/images/empty-passport.jpg";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";
import { SPRING_SNAPPY, staggerContainer, staggerItem } from "../../lib/motion";

type GalleryFilter = "all" | "coffee" | "interior";

interface GalleryFrame {
  key: string;
  kind: "coffee" | "interior";
  photoPath: string;
  place: PlaceWithVisits;
  menu: string | null;
  brewMethod: string | null;
  visitedAt: string;
  tall: boolean;
}

interface GalleryViewProps {
  places: PlaceWithVisits[];
  onSelectPlace: (place: PlaceWithVisits) => void;
  onOpenShareCard: (place: PlaceWithVisits) => void;
  onOpenCapture: () => void;
}

function formatDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

export function GalleryView({
  places,
  onSelectPlace,
  onOpenShareCard,
  onOpenCapture,
}: GalleryViewProps) {
  const [kindFilter, setKindFilter] = useState<GalleryFilter>("all");
  const [areaFilter, setAreaFilter] = useState<string>("all");

  const areas = useMemo(() => {
    const set = new Set<string>();
    for (const p of places) {
      if (p.visits.length > 0) {
        const city = p.area.split(",").pop()?.trim() || p.area;
        set.add(city);
      }
    }
    return Array.from(set);
  }, [places]);

  const frames = useMemo(() => {
    const list: GalleryFrame[] = [];
    let counter = 0;
    for (const place of places) {
      const city = place.area.split(",").pop()?.trim() || place.area;
      if (areaFilter !== "all" && city !== areaFilter) continue;

      for (const visit of place.visits) {
        if (visit.coffeePhotoPath && (kindFilter === "all" || kindFilter === "coffee")) {
          list.push({
            key: `${visit.id}-coffee`,
            kind: "coffee",
            photoPath: visit.coffeePhotoPath,
            place,
            menu: visit.menuOrdered,
            brewMethod: visit.brewMethod,
            visitedAt: visit.visitedAt,
            tall: counter % 3 === 0,
          });
          counter += 1;
        }
        if (
          visit.interiorPhotoPath &&
          (kindFilter === "all" || kindFilter === "interior")
        ) {
          list.push({
            key: `${visit.id}-interior`,
            kind: "interior",
            photoPath: visit.interiorPhotoPath,
            place,
            menu: visit.menuOrdered,
            brewMethod: visit.brewMethod,
            visitedAt: visit.visitedAt,
            tall: counter % 3 === 1,
          });
          counter += 1;
        }
      }
    }
    return list;
  }, [places, kindFilter, areaFilter]);

  const leftCol = frames.filter((_, idx) => idx % 2 === 0);
  const rightCol = frames.filter((_, idx) => idx % 2 === 1);

  const renderCard = (frame: GalleryFrame) => (
    <motion.article
      key={frame.key}
      variants={staggerItem}
      layout
      className="group relative overflow-hidden rounded-[22px] border border-[var(--border-linen)]/80 bg-[var(--surface-elevated)] p-1.5 editorial-shadow"
    >
      <button
        type="button"
        onClick={() => onSelectPlace(frame.place)}
        className="block w-full text-left"
      >
        <div
          className={`relative w-full overflow-hidden rounded-[17px] bg-[var(--surface-parchment)] ${
            frame.tall ? "aspect-[3/4]" : "aspect-[4/3]"
          }`}
        >
          <ResolvedImage
            path={frame.photoPath}
            alt={`${frame.kind === "coffee" ? "Kopi" : "Interior"} ${frame.place.name}`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            fallback={
              <div className="flex h-full w-full items-center justify-center text-[var(--ink-walnut)]">
                <Coffee className="h-6 w-6 opacity-50" />
              </div>
            }
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1E1612]/75 via-[#1E1612]/20 to-transparent" />

          <span className="font-mono-meta absolute top-2 left-2 rounded-full bg-[#1E1612]/65 px-2 py-0.5 text-[9px] font-medium uppercase tracking-wider text-[#FAF7F0] backdrop-blur-md">
            {frame.kind === "coffee" ? "Kopi" : "Ruang"}
          </span>

          {frame.place.averageRating !== null && (
            <span className="font-mono-meta absolute right-2 bottom-2 inline-flex items-center gap-0.5 rounded-full bg-[#FAF7F0]/92 px-2 py-0.5 text-[10px] font-bold text-[#1E1612]">
              <Star className="h-2.5 w-2.5 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
              {frame.place.averageRating.toFixed(1)}
            </span>
          )}
        </div>

        <div className="px-1.5 pt-2 pb-1">
          <h3 className="font-display line-clamp-1 text-sm font-semibold text-[var(--ink-espresso)]">
            {frame.place.name}
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--ink-walnut)]">
            {frame.menu ?? frame.place.area}
          </p>
        </div>
      </button>

      <div className="mt-1 flex items-center justify-between border-t border-dashed border-[var(--border-linen)] px-1.5 pt-1.5 pb-0.5">
        <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
          {formatDateShort(frame.visitedAt)}
        </span>
        <button
          type="button"
          onClick={() => onOpenShareCard(frame.place)}
          aria-label={`Bagikan kartu ${frame.place.name}`}
          className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--surface-parchment)] px-2 text-[10px] font-semibold text-[var(--brand-forest)] active:scale-95"
        >
          <Share2 className="h-2.5 w-2.5" />
          <span>Kartu</span>
        </button>
      </div>
    </motion.article>
  );

  return (
    <section className="px-4 pt-5 pb-32">
      {/* Editorial Header */}
      <header className="flex items-end justify-between gap-2">
        <div>
          <p className="font-editorial-italic text-base text-[var(--ink-walnut)]">
            Scrapbook visual kopi &amp; suasana
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--ink-espresso)]">
            Galeri Memori
          </h1>
        </div>
        <span className="font-mono-meta rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--brand-forest)]">
          {frames.length} Foto
        </span>
      </header>

      {/* Kind Segmented Switcher */}
      <div className="mt-4 flex items-center gap-1.5 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)]/80 p-1">
        {(
          [
            { key: "all", label: "Semua Frame" },
            { key: "coffee", label: "Foto Kopi" },
            { key: "interior", label: "Interior" },
          ] as const
        ).map((item) => {
          const active = kindFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setKindFilter(item.key)}
              className={`relative min-h-[38px] flex-1 rounded-xl text-xs font-semibold transition-colors ${
                active ? "text-[var(--canvas-cream)]" : "text-[var(--ink-walnut)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="gallery-kind-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl bg-[var(--brand-forest)] shadow-xs"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* City Chips */}
      {areas.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setAreaFilter("all")}
            className={`min-h-[34px] shrink-0 rounded-full border px-3 text-xs font-medium transition-colors ${
              areaFilter === "all"
                ? "border-[var(--ink-espresso)] bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
                : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-walnut)]"
            }`}
          >
            Semua Kota
          </button>
          {areas.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setAreaFilter(city)}
              className={`min-h-[34px] shrink-0 rounded-full border px-3 text-xs font-medium transition-colors ${
                areaFilter === city
                  ? "border-[var(--ink-espresso)] bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
                  : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-walnut)]"
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      )}

      {/* Masonry Scrapbook Grid */}
      {frames.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-[24px] border border-dashed border-[var(--border-linen)] bg-[var(--surface-elevated)] px-5 py-8 text-center">
          <img
            src={emptyPassportArt}
            alt="Galeri masih kosong"
            className="aspect-[4/5] w-32 rounded-2xl object-cover shadow-sm"
          />
          <h2 className="font-display mt-4 text-lg font-bold text-[var(--ink-espresso)]">
            Belum Ada Foto Tersimpan
          </h2>
          <p className="mt-1 max-w-[250px] text-xs text-[var(--ink-walnut)]">
            Mulai abadikan foto cangkir kopi &amp; sudut kedai favoritmu untuk mengisi
            scrapbook ini.
          </p>
          <button
            type="button"
            onClick={onOpenCapture}
            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] px-5 text-xs font-bold text-[var(--canvas-cream)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Abadikan Kopi Pertama
          </button>
        </div>
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="mt-4 grid grid-cols-2 items-start gap-3"
        >
          <div className="space-y-3">{leftCol.map(renderCard)}</div>
          <div className="space-y-3 pt-4">{rightCol.map(renderCard)}</div>
        </motion.div>
      )}
    </section>
  );
}
