import {
  ArrowsLeftRight,
  Check,
  Coffee,
  DownloadSimple,
  Export,
  SpinnerGap,
  Star,
  X,
} from "@phosphor-icons/react";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import { useState } from "react";
import appIconUrl from "../../assets/images/app-icon.png";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";
import { SPRING_GENTLE } from "../../lib/motion";
import { savePngArtifactNative, triggerHaptic } from "../../lib/native";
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
  const [template, setTemplate] = useState<CardTemplate>("magazine");
  const [aspect, setAspect] = useState<CardAspect>("4:5");
  const [theme, setTheme] = useState<CardTheme>("cream");
  const [primaryPhoto, setPrimaryPhoto] = useState<"coffee" | "interior">("coffee");
  const [exporting, setExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(50);

  const rotateX = useSpring(rawRx, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawRy, { stiffness: 260, damping: 24 });
  const sheenBg = useMotionTemplate`radial-gradient(circle at ${sheenX}% ${sheenY}%, rgba(255,255,255,0.4), transparent 58%)`;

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
    rawRy.set((px - 0.5) * 12);
    rawRx.set((0.5 - py) * 12);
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
            text: `Halaman baru di ${place.name} (${place.area}) via CoffeStalks`,
            files: [file],
          });
          setStatusMessage("Kartu berhasil dibagikan!");
          triggerHaptic("stamp");
          return;
        }
      }

      const nativeSaved = await savePngArtifactNative(filename, blob);
      if (nativeSaved) {
        setStatusMessage(`Tersimpan di perangkat: ${nativeSaved.fileName}`);
      } else {
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setStatusMessage(`PNG tersimpan: ${filename}`);
      }
      triggerHaptic("stamp");
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Gagal mengekspor kartu."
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1612]/75 p-4"
    >
      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 16, opacity: 0 }}
        transition={SPRING_GENTLE}
        className="flex max-h-[92dvh] w-full max-w-[404px] flex-col overflow-y-auto border border-[var(--border-linen)] bg-[var(--canvas-cream)] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-linen)] pb-3">
          <div>
            <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
              CETAK KARTU · {serialCode}
            </p>
            <h2 className="font-display text-lg font-bold text-[var(--ink-espresso)]">
              Bagikan Halaman
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center border border-[var(--border-linen)] text-[var(--ink-espresso)]"
            aria-label="Tutup Collector Card"
          >
            <X size={16} />
          </button>
        </div>

        {/* Template Tabs (Flat Bordered Segment) */}
        <div className="mt-3 grid grid-cols-3 border border-[var(--border-linen)]">
          {(
            [
              { id: "magazine", label: "Magazine" },
              { id: "collector", label: "Collector" },
              { id: "ticket", label: "Boarding" },
            ] as const
          ).map((item) => {
            const active = template === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTemplate(item.id)}
                className={`min-h-[36px] text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                    : "text-[var(--ink-walnut)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Ratio, Theme & Photo Swap */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex border border-[var(--border-linen)]">
            {(["4:5", "9:16"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setAspect(r)}
                className={`min-h-[32px] px-3 font-mono-meta text-xs font-semibold ${
                  aspect === r
                    ? "bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
                    : "text-[var(--ink-walnut)]"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {canSwapPhoto && (
              <button
                type="button"
                onClick={() =>
                  setPrimaryPhoto((p) => (p === "coffee" ? "interior" : "coffee"))
                }
                className="inline-flex h-8 items-center gap-1 border border-[var(--border-linen)] px-2.5 text-xs font-semibold text-[var(--ink-espresso)]"
              >
                <ArrowsLeftRight size={13} />
                <span>Tukar Foto</span>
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
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                    active
                      ? "border-[var(--accent-terracotta)]"
                      : "border-[var(--border-linen)]"
                  }`}
                  style={{ backgroundColor: p.bg }}
                >
                  {active && (
                    <Check
                      size={14}
                      weight="bold"
                      style={{ color: t === "forest" ? "#FAF7F0" : "#1E1612" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Tilt Card Preview */}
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
            className={`relative w-full overflow-hidden border shadow-xl ${
              aspect === "9:16" ? "max-w-[258px]" : "max-w-[304px]"
            } ${template === "magazine" ? "p-0" : "p-3.5"}`}
          >
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 opacity-40"
              style={{ background: sheenBg }}
            />

            {template === "magazine" ? (
              <div>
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
                        <Coffee size={32} weight="duotone" />
                      </div>
                    }
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
                    style={{
                      background: `linear-gradient(to top, ${palette.bg}, transparent)`,
                    }}
                  />
                </div>

                <div className="px-4 pb-4">
                  <p
                    className="font-mono-meta text-xs"
                    style={{ color: palette.accent }}
                  >
                    {serialCode} · {formatShortDate(latest?.visitedAt ?? place.createdAt)}
                  </p>
                  <h3 className="font-display mt-1 text-lg font-bold leading-tight">
                    {place.name}
                  </h3>
                  <p className="text-xs" style={{ color: palette.muted }}>
                    {place.area}
                  </p>
                  {latest?.menuOrdered && (
                    <p className="font-editorial-italic mt-1.5 text-lg">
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
                        className="h-4 w-4 object-cover"
                      />
                      <span className="font-display text-xs font-bold">CoffeStalks</span>
                    </div>
                    <span
                      className="font-mono-meta text-xs"
                      style={{ color: palette.muted }}
                    >
                      {place.averageCoffeeRating?.toFixed(1) ?? "—"} /{" "}
                      {place.averagePlaceRating?.toFixed(1) ?? "—"}
                    </span>
                  </div>
                </div>
              </div>
            ) : template === "ticket" ? (
              <div className="p-2">
                <div className="flex items-center justify-between font-mono-meta text-xs">
                  <span style={{ color: palette.muted }}>BOARDING PASS</span>
                  <span style={{ color: palette.accent }}>{serialCode}</span>
                </div>
                <div
                  className="my-2 border-t"
                  style={{ borderColor: palette.border }}
                />
                <div
                  className={`overflow-hidden ${
                    aspect === "9:16" ? "aspect-square" : "aspect-[16/10]"
                  }`}
                >
                  <ResolvedImage
                    path={mainPhotoPath}
                    alt={place.name}
                    className="h-full w-full object-cover"
                    fallback={
                      <div className="flex h-full w-full items-center justify-center opacity-50">
                        <Coffee size={28} weight="duotone" />
                      </div>
                    }
                  />
                </div>
                <h3 className="font-display mt-2.5 truncate text-lg font-bold">
                  {place.name}
                </h3>
                <p
                  className="font-mono-meta truncate text-xs"
                  style={{ color: palette.muted }}
                >
                  {place.area}
                </p>
                <div
                  className="mt-3 flex items-end justify-between border-t pt-2.5"
                  style={{ borderColor: palette.border }}
                >
                  <div className="flex h-5 items-stretch gap-[2px] opacity-85">
                    {[2, 1, 3, 1, 2, 1, 3, 2, 1, 2, 3, 1].map((w, idx) => (
                      <span
                        key={idx}
                        style={{ width: `${w}px`, backgroundColor: palette.ink }}
                      />
                    ))}
                  </div>
                  <span className="font-mono-meta text-xs font-bold">
                    ★ {place.averageRating?.toFixed(1) ?? "5.0"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-2">
                <div
                  className={`relative overflow-hidden border ${
                    aspect === "9:16" ? "aspect-[4/5]" : "aspect-[4/3]"
                  }`}
                  style={{ borderColor: palette.border }}
                >
                  <ResolvedImage
                    path={mainPhotoPath}
                    alt={place.name}
                    className="h-full w-full object-cover"
                    fallback={
                      <div className="flex h-full w-full items-center justify-center opacity-50">
                        <Coffee size={32} weight="duotone" />
                      </div>
                    }
                  />
                  {subPhotoPath && subPhotoPath !== mainPhotoPath && (
                    <div className="absolute right-2 bottom-2 w-[32%] rotate-2 bg-white p-1 pb-2 shadow-md">
                      <div className="aspect-[4/3] overflow-hidden">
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

                <div className="mt-3">
                  <div className="flex items-center justify-between">
                    <span
                      className="font-mono-meta text-xs"
                      style={{ color: palette.accent }}
                    >
                      COFFESTALKS · {serialCode}
                    </span>
                    <span className="font-mono-meta inline-flex items-center gap-0.5 text-xs font-bold">
                      <Star size={12} weight="fill" />
                      {place.averageRating?.toFixed(1) ?? "—"}
                    </span>
                  </div>
                  <h3 className="font-display mt-1 truncate text-lg font-bold">
                    {place.name}
                  </h3>
                  <p className="truncate text-xs" style={{ color: palette.muted }}>
                    {place.area}
                  </p>
                  <div
                    className="mt-2.5 flex items-center justify-between border-t pt-2 font-mono-meta text-xs"
                    style={{ borderColor: palette.border }}
                  >
                    <span>Kopi {place.averageCoffeeRating?.toFixed(1) ?? "—"}</span>
                    <span>Tempat {place.averagePlaceRating?.toFixed(1) ?? "—"}</span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>

        {statusMessage && (
          <p className="mt-3 border-l-2 border-[var(--brand-forest)] pl-3 text-xs text-[var(--ink-espresso)]">
            {statusMessage}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport("download")}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[var(--ink-espresso)]/35 px-3 text-xs font-semibold text-[var(--ink-espresso)] disabled:opacity-60"
          >
            {exporting ? (
              <SpinnerGap size={15} className="animate-spin" />
            ) : (
              <DownloadSimple size={15} weight="duotone" />
            )}
            <span>Simpan PNG</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport("share")}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[var(--brand-forest)] px-3 text-xs font-semibold text-[var(--canvas-cream)] disabled:opacity-60"
          >
            {exporting ? (
              <SpinnerGap size={15} className="animate-spin" />
            ) : (
              <Export size={15} weight="duotone" />
            )}
            <span>Bagikan</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
