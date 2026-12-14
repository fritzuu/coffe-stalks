import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import {
  ArrowLeftRight,
  Check,
  Coffee,
  Download,
  Loader2,
  Share2,
  Star,
  X,
} from "lucide-react";
import { useState } from "react";
import appIconUrl from "../../assets/images/app-icon.png";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";
import { SPRING_GENTLE, SPRING_SNAPPY } from "../../lib/motion";
import {
  CARD_THEMES,
  renderCollectorCardPng,
  type CardAspect,
  type CardTemplate,
  type CardTheme,
} from "./cardRenderer";

interface CollectorCardModalProps {
  place: PlaceWithVisits;
  serialNumber: number;
  onClose: () => void;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "2026";
  return d
    .toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
}

export function CollectorCardModal({
  place,
  serialNumber,
  onClose,
}: CollectorCardModalProps) {
  const [template, setTemplate] = useState<CardTemplate>("collector");
  const [aspect, setAspect] = useState<CardAspect>("4:5");
  const [theme, setTheme] = useState<CardTheme>("cream");
  const [primaryPhoto, setPrimaryPhoto] = useState<"coffee" | "interior">("coffee");
  const [exporting, setExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Framer Motion Physics 3D Tilt
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(50);

  const rotateX = useSpring(rawRx, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawRy, { stiffness: 260, damping: 24 });
  const sheenBg = useMotionTemplate`radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(255,255,255,0.45), transparent 58%)`;

  const palette = CARD_THEMES[theme];
  const latest = place.latestVisit;
  const serialCode = `#${String(serialNumber).padStart(3, "0")}`;

  const mainPhotoPath =
    primaryPhoto === "coffee"
      ? latest?.coffeePhotoPath ?? latest?.interiorPhotoPath
      : latest?.interiorPhotoPath ?? latest?.coffeePhotoPath;
  const subPhotoPath =
    primaryPhoto === "coffee" ? latest?.interiorPhotoPath : latest?.coffeePhotoPath;
  const canSwapPhoto = Boolean(latest?.coffeePhotoPath && latest?.interiorPhotoPath);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawRy.set((px - 0.5) * 14);
    rawRx.set((0.5 - py) * 14);
    sheenX.set(px * 100);
    sheenY.set(py * 100);
  };

  const handlePointerLeave = () => {
    rawRx.set(0);
    rawRy.set(0);
    sheenX.set(50);
    sheenY.set(50);
  };

  const handleExport = async (mode: "download" | "share") => {
    setExporting(true);
    setStatusMessage(null);
    try {
      const { blob, dataUrl, filename } = await renderCollectorCardPng({
        place,
        serialNumber,
        aspect,
        theme,
        template,
        primaryPhoto,
      });

      if (mode === "share" && typeof navigator !== "undefined" && navigator.share) {
        const file = new File([blob], filename, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${place.name} — CoffeStalks`,
            text: `Stempel baru di ${place.name} (${place.area}) via CoffeStalks`,
            files: [file],
          });
          setStatusMessage("Kartu berhasil dibagikan!");
          return;
        }
      }

      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setStatusMessage(`PNG tersimpan: ${filename}`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Gagal mengekspor Collector Card."
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Collector Card ${place.name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1612]/72 p-4 backdrop-blur-md"
    >
      <motion.div
        initial={{ y: 28, scale: 0.95, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 20, scale: 0.96, opacity: 0 }}
        transition={SPRING_GENTLE}
        className="flex max-h-[92dvh] w-full max-w-[404px] flex-col overflow-y-auto rounded-[28px] border border-[var(--border-linen)] bg-[var(--canvas-cream)] p-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-walnut)]">
              CARD STUDIO
            </p>
            <h2 className="font-display text-xl font-bold text-[var(--ink-espresso)]">
              Bagikan Memori
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-espresso)]"
            aria-label="Tutup Collector Card"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Template Switcher (3 Artistic Styles) */}
        <div className="mt-3 flex gap-1 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)] p-1">
          {(
            [
              { id: "collector", label: "Collector" },
              { id: "magazine", label: "Magazine" },
              { id: "ticket", label: "Ticket" },
            ] as const
          ).map((item) => {
            const active = template === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTemplate(item.id)}
                className={`relative min-h-[34px] flex-1 rounded-xl text-xs font-bold transition-colors ${
                  active ? "text-[var(--canvas-cream)]" : "text-[var(--ink-walnut)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="card-template-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-xl bg-[var(--brand-forest)]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Ratio, Theme & Photo Swap */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-0.5">
            {(["4:5", "9:16"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setAspect(r)}
                className={`min-h-[30px] rounded-full px-2.5 font-mono-meta text-[11px] font-semibold transition-colors ${
                  aspect === r
                    ? "bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
                    : "text-[var(--ink-walnut)]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {canSwapPhoto && (
              <button
                type="button"
                onClick={() =>
                  setPrimaryPhoto((p) => (p === "coffee" ? "interior" : "coffee"))
                }
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-2.5 text-[10px] font-semibold text-[var(--ink-espresso)]"
              >
                <ArrowLeftRight className="h-3 w-3" />
                <span>Foto</span>
              </button>
            )}

            {(Object.keys(CARD_THEMES) as CardTheme[]).map((t) => {
              const p = CARD_THEMES[t];
              const active = theme === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  aria-label={`Tema ${p.label}`}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform ${
                    active
                      ? "scale-110 border-[var(--accent-terracotta)]"
                      : "border-[var(--border-linen)]"
                  }`}
                  style={{ backgroundColor: p.bg }}
                >
                  {active && (
                    <Check
                      className="h-3.5 w-3.5"
                      style={{ color: t === "forest" ? "#FAF7F0" : "#1E1612" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Physics 3D Card Stage */}
        <div className="mt-4 flex justify-center [perspective:1000px]">
          <motion.div
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            style={{
              rotateX,
              rotateY,
              transformStyle: "preserve-3d",
              backgroundColor: palette.bg,
              borderColor: palette.border,
              color: palette.ink,
            }}
            className={`relative w-full overflow-hidden rounded-[24px] border shadow-xl ${
              aspect === "9:16" ? "max-w-[262px]" : "max-w-[308px]"
            } ${template === "magazine" ? "p-0" : "p-3.5"}`}
          >
            {/* Dynamic Paper Sheen */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 opacity-45"
              style={{ background: sheenBg }}
            />

            {template === "magazine" ? (
              <div className="relative">
                <div
                  className={`relative w-full overflow-hidden ${
                    aspect === "9:16" ? "aspect-[3/4]" : "aspect-[4/3]"
                  }`}
                >
                  <ResolvedImage
                    path={mainPhotoPath}
                    alt={place.name}
                    className="h-full w-full object-cover"
                    fallback={
                      <div className="flex h-full w-full items-center justify-center opacity-50">
                        <Coffee className="h-8 w-8" />
                      </div>
                    }
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
                    style={{
                      background: `linear-gradient(to top, ${palette.bg}, transparent)`,
                    }}
                  />
                  <span className="font-mono-meta absolute top-3 left-3 rounded-full bg-[#1E1612]/75 px-2.5 py-1 text-[9px] font-bold tracking-[0.14em] text-[#FAF7F0]">
                    COFFESTALKS · {serialCode}
                  </span>
                </div>

                <div className="px-4 pb-4">
                  <p
                    className="font-mono-meta text-[9px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: palette.accent }}
                  >
                    {latest?.brewMethod ?? "COFFEE JOURNAL"} ·{" "}
                    {formatShortDate(latest?.visitedAt ?? place.createdAt)}
                  </p>
                  <h3 className="font-display mt-1 text-xl font-bold leading-tight">
                    {place.name}
                  </h3>
                  <p className="mt-0.5 text-[11px]" style={{ color: palette.muted }}>
                    {place.area}
                  </p>
                  {latest?.menuOrdered && (
                    <p className="font-editorial-italic mt-2 text-base">
                      “{latest.menuOrdered}”
                    </p>
                  )}

                  <div
                    className="mt-3 flex items-center justify-between border-t pt-2.5"
                    style={{ borderColor: palette.border }}
                  >
                    <div className="flex items-center gap-1.5">
                      <img
                        src={appIconUrl}
                        alt="CoffeStalks"
                        className="h-4 w-4 rounded-sm object-cover"
                      />
                      <span className="font-display text-xs font-bold">CoffeStalks</span>
                    </div>
                    <span
                      className="font-mono-meta text-[10px] font-semibold"
                      style={{ color: palette.muted }}
                    >
                      KOPI {place.averageCoffeeRating?.toFixed(1) ?? "—"} · VIBE{" "}
                      {place.averagePlaceRating?.toFixed(1) ?? "—"}
                    </span>
                  </div>
                </div>
              </div>
            ) : template === "ticket" ? (
              <div
                className="rounded-[18px] border p-3"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <div className="flex items-center justify-between font-mono-meta text-[9px] font-bold tracking-wider">
                  <span style={{ color: palette.muted }}>BOARDING PASS</span>
                  <span style={{ color: palette.accent }}>NO. {serialCode}</span>
                </div>

                <div
                  className="my-2 border-t border-dashed"
                  style={{ borderColor: palette.border }}
                />

                <div
                  className={`overflow-hidden rounded-xl ${
                    aspect === "9:16" ? "aspect-[4/4]" : "aspect-[16/10]"
                  }`}
                >
                  <ResolvedImage
                    path={mainPhotoPath}
                    alt={place.name}
                    className="h-full w-full object-cover"
                    fallback={
                      <div className="flex h-full w-full items-center justify-center opacity-50">
                        <Coffee className="h-7 w-7" />
                      </div>
                    }
                  />
                </div>

                <h3 className="font-display mt-2.5 truncate text-base font-bold">
                  {place.name}
                </h3>
                <p
                  className="font-mono-meta truncate text-[10px]"
                  style={{ color: palette.muted }}
                >
                  {place.area} · {place.latitude.toFixed(2)}, {place.longitude.toFixed(2)}
                </p>
                <p className="mt-1.5 truncate text-[11px] font-semibold">
                  {latest?.menuOrdered ?? "Specialty Coffee"}
                </p>

                <div
                  className="mt-3 flex items-end justify-between border-t border-dashed pt-2.5"
                  style={{ borderColor: palette.border }}
                >
                  {/* Mini visual barcode */}
                  <div className="flex h-6 items-stretch gap-[2px] opacity-85">
                    {[2, 1, 3, 1, 2, 1, 3, 2, 1, 2, 3, 1, 2].map((w, idx) => (
                      <span
                        key={idx}
                        style={{ width: `${w}px`, backgroundColor: palette.ink }}
                      />
                    ))}
                  </div>
                  <div className="text-right">
                    <p className="font-mono-meta text-xs font-bold">
                      ★ {place.averageRating?.toFixed(1) ?? "5.0"}
                    </p>
                    <p
                      className="font-mono-meta text-[9px]"
                      style={{ color: palette.muted }}
                    >
                      {formatShortDate(latest?.visitedAt ?? place.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* COLLECTOR NOTCHED TEMPLATE */
              <div
                className="relative rounded-[18px] border p-3"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <div className="mb-[-12px] flex justify-center">
                  <span
                    className="font-mono-meta relative z-10 rounded-full px-3 py-1 text-[9px] font-bold tracking-[0.14em] shadow-sm"
                    style={{ backgroundColor: palette.pillBg, color: palette.pillText }}
                  >
                    COFFESTALKS · {serialCode} ·{" "}
                    {place.status === "wishlist" ? "WISHLIST" : "VISITED"}
                  </span>
                </div>

                <div
                  className={`relative overflow-hidden rounded-2xl border-2 ${
                    aspect === "9:16" ? "aspect-[4/5]" : "aspect-[4/3]"
                  }`}
                  style={{ borderColor: palette.bg, backgroundColor: palette.bg }}
                >
                  <ResolvedImage
                    path={mainPhotoPath}
                    alt={place.name}
                    className="h-full w-full object-cover"
                    fallback={
                      <div className="flex h-full w-full items-center justify-center opacity-50">
                        <Coffee className="h-8 w-8" />
                      </div>
                    }
                  />
                  {subPhotoPath && subPhotoPath !== mainPhotoPath && (
                    <div className="absolute right-2 bottom-4 w-[34%] rotate-2 rounded-md bg-white p-1 pb-2 shadow-md">
                      <div className="aspect-[4/3] overflow-hidden rounded-sm">
                        <ResolvedImage
                          path={subPhotoPath}
                          alt="Interior"
                          className="h-full w-full object-cover"
                          fallback={<div className="h-full w-full bg-[#E6D8C3]" />}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-[-12px] flex justify-center">
                  <span
                    className="font-mono-meta relative z-10 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold text-[#FAF7F0] shadow-sm"
                    style={{ backgroundColor: palette.accent }}
                  >
                    <Star className="h-3 w-3 fill-current" />
                    {place.averageRating !== null
                      ? `${place.averageRating.toFixed(1)} / 5.0`
                      : "NEXT STOP"}
                  </span>
                </div>

                <div className="mt-3">
                  <h3 className="font-display truncate text-base font-bold leading-snug">
                    {place.name}
                  </h3>
                  <p className="truncate text-[11px]" style={{ color: palette.muted }}>
                    {place.area}
                  </p>
                  {latest?.menuOrdered && (
                    <p className="font-editorial-italic mt-1 truncate text-sm">
                      “{latest.menuOrdered}”
                    </p>
                  )}

                  <div
                    className="mt-2.5 grid grid-cols-2 divide-x rounded-xl border py-2 text-center"
                    style={{ backgroundColor: palette.bg, borderColor: palette.border }}
                  >
                    <div>
                      <p
                        className="font-mono-meta text-[9px] uppercase"
                        style={{ color: palette.muted }}
                      >
                        Coffee
                      </p>
                      <p className="font-mono-meta text-sm font-bold">
                        {place.averageCoffeeRating?.toFixed(1) ?? "—"}
                      </p>
                    </div>
                    <div style={{ borderColor: palette.border }}>
                      <p
                        className="font-mono-meta text-[9px] uppercase"
                        style={{ color: palette.muted }}
                      >
                        Place
                      </p>
                      <p className="font-mono-meta text-sm font-bold">
                        {place.averagePlaceRating?.toFixed(1) ?? "—"}
                      </p>
                    </div>
                  </div>

                  <div
                    className="mt-3 flex items-center justify-between border-t border-dashed pt-2.5"
                    style={{ borderColor: palette.border }}
                  >
                    <div className="flex items-center gap-1.5">
                      <img
                        src={appIconUrl}
                        alt="CoffeStalks"
                        className="h-5 w-5 rounded-md object-cover"
                      />
                      <span className="font-display text-xs font-bold">CoffeStalks</span>
                    </div>
                    <span
                      className="font-mono-meta text-[10px]"
                      style={{ color: palette.muted }}
                    >
                      {formatShortDate(latest?.visitedAt ?? place.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {statusMessage && (
          <p className="mt-3 rounded-xl bg-[var(--surface-parchment)] px-3 py-2 text-center text-xs font-medium text-[var(--ink-espresso)]">
            {statusMessage}
          </p>
        )}

        {/* Export Actions */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={exporting}
            onClick={() => handleExport("download")}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-4 text-xs font-bold text-[var(--ink-espresso)] disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>Simpan PNG</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={exporting}
            onClick={() => handleExport("share")}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--brand-forest)] px-4 text-xs font-bold text-[var(--canvas-cream)] shadow-sm disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            <span>Share Sosmed</span>
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
