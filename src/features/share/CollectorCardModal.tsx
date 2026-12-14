import { Check, Coffee, Download, Loader2, Share2, Star, X } from "lucide-react";
import { useState } from "react";
import appIconUrl from "../../assets/images/app-icon.png";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";
import {
  CARD_THEMES,
  renderCollectorCardPng,
  type CardAspect,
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
  const [aspect, setAspect] = useState<CardAspect>("4:5");
  const [theme, setTheme] = useState<CardTheme>("cream");
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sheenX: 50, sheenY: 50 });
  const [exporting, setExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const palette = CARD_THEMES[theme];
  const latest = place.latestVisit;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 12;
    const rx = (0.5 - py) * 12;
    setTilt({ rx, ry, sheenX: px * 100, sheenY: py * 100 });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, sheenX: 50, sheenY: 50 });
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Collector Card ${place.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#231A15]/70 p-4 backdrop-blur-sm"
    >
      <div className="animate-soft-reveal flex max-h-[92dvh] w-full max-w-[400px] flex-col overflow-y-auto rounded-3xl border border-[var(--border-linen)] bg-[var(--canvas-cream)] p-4 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--ink-walnut)]">
              COLLECTOR CARD
            </p>
            <h2 className="font-display text-lg font-bold text-[var(--ink-espresso)]">
              Bagikan Memori Kopi
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-espresso)]"
            aria-label="Tutup Collector Card"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Controls: Ratio & Theme */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-[var(--border-linen)] bg-[var(--surface-parchment)] p-1">
            {(["4:5", "9:16"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setAspect(r)}
                className={`min-h-[34px] rounded-lg px-2.5 font-mono-meta text-xs font-semibold transition-colors ${
                  aspect === r
                    ? "bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                    : "text-[var(--ink-walnut)]"
                }`}
              >
                {r === "9:16" ? "9:16 Story" : "4:5 Feed"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {(Object.keys(CARD_THEMES) as CardTheme[]).map((t) => {
              const p = CARD_THEMES[t];
              const active = theme === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  aria-label={`Tema ${p.label}`}
                  title={p.label}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform ${
                    active ? "scale-110 border-[var(--accent-terracotta)]" : "border-[var(--border-linen)]"
                  }`}
                  style={{ backgroundColor: p.bg }}
                >
                  {active && (
                    <Check
                      className="h-4 w-4"
                      style={{ color: t === "forest" ? "#FAF7F0" : "#231A15" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 3D Collectible Card Preview */}
        <div className="mt-4 flex justify-center [perspective:900px]">
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            className={`relative w-full overflow-hidden rounded-[24px] border p-4 shadow-xl transition-transform duration-150 ${
              aspect === "9:16" ? "max-w-[270px]" : "max-w-[310px]"
            }`}
            style={{
              backgroundColor: palette.bg,
              borderColor: palette.border,
              color: palette.ink,
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            }}
          >
            {/* Subtle Paper Sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 opacity-35"
              style={{
                background: `radial-gradient(circle at ${tilt.sheenX}% ${tilt.sheenY}%, rgba(255,255,255,0.55), transparent 60%)`,
              }}
            />

            {/* Inner Surface Frame */}
            <div
              className="relative rounded-[18px] border p-3"
              style={{
                backgroundColor: palette.surface,
                borderColor: palette.border,
              }}
            >
              {/* Top Notched Pill */}
              <div className="mb-[-12px] flex justify-center">
                <span
                  className="font-mono-meta relative z-10 rounded-full px-3 py-1 text-[9px] font-bold tracking-[0.14em] shadow-sm"
                  style={{
                    backgroundColor: palette.pillBg,
                    color: palette.pillText,
                  }}
                >
                  COFFESTALKS · #{String(serialNumber).padStart(3, "0")} ·{" "}
                  {place.status === "wishlist" ? "WISHLIST" : "VISITED"}
                </span>
              </div>

              {/* Photo Collage Frame */}
              <div
                className={`relative overflow-hidden rounded-2xl border-2 ${
                  aspect === "9:16" ? "aspect-[4/5]" : "aspect-[4/3]"
                }`}
                style={{
                  borderColor: palette.bg,
                  backgroundColor: palette.bg,
                }}
              >
                <ResolvedImage
                  path={latest?.coffeePhotoPath}
                  alt={`Foto kopi ${place.name}`}
                  className="h-full w-full object-cover"
                  fallback={
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 opacity-60">
                      <Coffee className="h-8 w-8" />
                      <span className="font-display text-xs">CoffeStalks</span>
                    </div>
                  }
                />

                {latest?.interiorPhotoPath && (
                  <div className="absolute right-2 bottom-4 w-[34%] rotate-2 rounded-md bg-white p-1 pb-2 shadow-md">
                    <div className="aspect-[4/3] overflow-hidden rounded-sm">
                      <ResolvedImage
                        path={latest.interiorPhotoPath}
                        alt={`Interior ${place.name}`}
                        className="h-full w-full object-cover"
                        fallback={<div className="h-full w-full bg-[#E6D8C3]" />}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Notched Pill */}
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

              {/* Editorial Info */}
              <div className="mt-3">
                <h3 className="font-display truncate text-base font-bold leading-snug">
                  {place.name}
                </h3>
                <p
                  className="mt-0.5 truncate text-[11px]"
                  style={{ color: palette.muted }}
                >
                  {place.area}
                </p>
                {latest?.menuOrdered && (
                  <p className="font-editorial-italic mt-1 truncate text-xs">
                    “{latest.menuOrdered}”
                  </p>
                )}

                {/* Dual Rating 2-Col */}
                <div
                  className="mt-2.5 grid grid-cols-2 divide-x rounded-xl border py-2 text-center"
                  style={{
                    backgroundColor: palette.bg,
                    borderColor: palette.border,
                  }}
                >
                  <div>
                    <p
                      className="font-mono-meta text-[9px] uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      Coffee
                    </p>
                    <p className="font-mono-meta text-sm font-bold">
                      {place.averageCoffeeRating !== null
                        ? place.averageCoffeeRating.toFixed(1)
                        : "—"}
                    </p>
                  </div>
                  <div style={{ borderColor: palette.border }}>
                    <p
                      className="font-mono-meta text-[9px] uppercase tracking-wider"
                      style={{ color: palette.muted }}
                    >
                      Place
                    </p>
                    <p className="font-mono-meta text-sm font-bold">
                      {place.averagePlaceRating !== null
                        ? place.averagePlaceRating.toFixed(1)
                        : "—"}
                    </p>
                  </div>
                </div>

                {/* Brand Signature Bar */}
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
                    <span className="font-display text-xs font-bold">
                      CoffeStalks
                    </span>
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
          </div>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <p className="mt-3 rounded-xl bg-[var(--surface-parchment)] px-3 py-2 text-center text-xs font-medium text-[var(--ink-espresso)]">
            {statusMessage}
          </p>
        )}

        {/* Export Actions */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport("download")}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-4 text-xs font-semibold text-[var(--ink-espresso)] active:scale-[0.98] disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>Simpan PNG</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport("share")}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[var(--brand-forest)] px-4 text-xs font-semibold text-[var(--canvas-cream)] shadow-sm active:scale-[0.98] disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            <span>Share Sosmed</span>
          </button>
        </div>
      </div>
    </div>
  );
}
