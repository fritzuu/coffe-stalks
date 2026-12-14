import { ArrowLeft, ArrowRight, DownloadSimple, SpinnerGap, Stamp } from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useState } from "react";
import type { BookSettings, PlaceWithVisits } from "../../db/types";
import { pageFlipVariants, staggerContainer, staggerItem } from "../../lib/motion";
import { savePngArtifactNative, triggerHaptic } from "../../lib/native";
import { renderStampSheetPng } from "./stampSheetRenderer";

interface StampSheetPageProps {
  settings: BookSettings;
  places: PlaceWithVisits[];
  pageNumber: number;
  totalPages: number;
  direction: number;
  onSelectPlace: (placeId: string) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
}

const TILTS = [-4, 3, -2, 4, -3, 2];

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--";
  return d
    .toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    })
    .toUpperCase();
}

export function StampSheetPage({
  settings,
  places,
  pageNumber,
  totalPages,
  direction,
  onSelectPlace,
  onPrevPage,
  onNextPage,
}: StampSheetPageProps) {
  const [exporting, setExporting] = useState(false);
  const [exportNote, setExportNote] = useState<string | null>(null);

  const visited = places.filter((p) => p.status === "visited");

  const handleExportPoster = async () => {
    setExporting(true);
    setExportNote(null);
    try {
      const { blob, dataUrl, filename } = await renderStampSheetPng(settings, places);
      const nativeSaved = await savePngArtifactNative(filename, blob);
      if (nativeSaved) {
        setExportNote(`Tersimpan di perangkat: ${nativeSaved.fileName}`);
      } else {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setExportNote(`Poster PNG diunduh: ${filename}`);
      }
      triggerHaptic("stamp");
    } catch (err) {
      setExportNote(
        err instanceof Error ? err.message : "Gagal mengekspor Lembar Stempel."
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="overflow-hidden [perspective:1400px]">
      <motion.section
        key="stamp-sheet"
        custom={direction}
        variants={pageFlipVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="book-leaf min-h-[calc(100dvh-76px)] px-6 pt-5 pb-28"
        aria-label="Lembar Stempel Paspor"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-linen)] pb-2">
          <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
            LAMPIRAN · LEMBAR STEMPEL
          </span>
          <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
            HAL. {String(pageNumber).padStart(2, "0")} /{" "}
            {String(totalPages).padStart(2, "0")}
          </span>
        </div>

        <header className="mt-4 flex items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--ink-espresso)]">
              Lembar Stempel
            </h1>
            <p className="font-editorial-italic text-lg text-[var(--ink-walnut)]">
              {visited.length} cap tinta terkumpul di buku ini
            </p>
          </div>
          <button
            type="button"
            disabled={exporting || visited.length === 0}
            onClick={handleExportPoster}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-md bg-[var(--brand-forest)] px-3.5 text-xs font-semibold text-[var(--canvas-cream)] disabled:opacity-50"
          >
            {exporting ? (
              <SpinnerGap size={15} className="animate-spin" />
            ) : (
              <DownloadSimple size={15} weight="duotone" />
            )}
            <span>Poster PNG</span>
          </button>
        </header>

        {exportNote && (
          <p className="mt-3 border-l-2 border-[var(--brand-forest)] pl-3 text-xs text-[var(--brand-forest)]">
            {exportNote}
          </p>
        )}

        {visited.length === 0 ? (
          <div className="mt-10 border-y border-[var(--border-linen)] py-10 text-center">
            <Stamp
              size={36}
              weight="duotone"
              className="mx-auto text-[var(--ink-walnut)]"
            />
            <p className="font-display mt-3 text-lg font-bold text-[var(--ink-espresso)]">
              Lembar Stempel Masih Bersih
            </p>
            <p className="mt-1 text-xs text-[var(--ink-walnut)]">
              Setiap coffee shop yang kamu cap akan meninggalkan tinta stempel di halaman ini.
            </p>
          </div>
        ) : (
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6"
          >
            {visited.map((place, idx) => {
              const tilt = TILTS[idx % TILTS.length] ?? 0;
              const ink =
                idx % 3 === 0
                  ? "var(--accent-terracotta)"
                  : idx % 3 === 1
                    ? "var(--brand-forest)"
                    : "#8A5A1A";
              const dateStr = formatDate(place.latestVisit?.visitedAt ?? place.createdAt);

              return (
                <motion.button
                  key={place.id}
                  type="button"
                  variants={staggerItem}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => {
                    triggerHaptic("flip");
                    onSelectPlace(place.id);
                  }}
                  style={{ rotate: `${tilt}deg`, color: ink }}
                  className="flex flex-col items-center justify-center py-2 text-center transition-transform hover:scale-105"
                  aria-label={`Buka halaman ${place.name}`}
                >
                  <svg viewBox="0 0 120 92" className="h-24 w-32" aria-hidden="true">
                    {place.stampStyle === "double-rect" ? (
                      <>
                        <rect
                          x="6"
                          y="8"
                          width="108"
                          height="76"
                          rx="5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                        />
                        <rect
                          x="12"
                          y="14"
                          width="96"
                          height="64"
                          rx="2"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                          strokeDasharray="4 2"
                        />
                      </>
                    ) : place.stampStyle === "roastery-oval" ? (
                      <>
                        <ellipse
                          cx="60"
                          cy="46"
                          rx="54"
                          ry="38"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                        />
                        <ellipse
                          cx="60"
                          cy="46"
                          rx="46"
                          ry="30"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        />
                      </>
                    ) : (
                      <>
                        <circle
                          cx="60"
                          cy="46"
                          r="40"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeDasharray="5 3"
                        />
                        <circle
                          cx="60"
                          cy="46"
                          r="32"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.2"
                        />
                      </>
                    )}
                    <text
                      x="60"
                      y="38"
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fill="currentColor"
                    >
                      {place.name.length > 15
                        ? `${place.name.slice(0, 14)}…`
                        : place.name}
                    </text>
                    <text
                      x="60"
                      y="54"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="currentColor"
                    >
                      {dateStr}
                    </text>
                    <text
                      x="60"
                      y="67"
                      textAnchor="middle"
                      fontSize="7.2"
                      fill="currentColor"
                      letterSpacing="0.8"
                    >
                      {(place.chapter || place.area).slice(0, 14).toUpperCase()}
                    </text>
                  </svg>
                </motion.button>
              );
            })}
          </motion.div>
        )}

        <footer className="mt-8 flex items-center justify-between border-t border-[var(--border-linen)] pt-3">
          <button
            type="button"
            onClick={() => {
              triggerHaptic("flip");
              onPrevPage();
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 text-xs font-semibold text-[var(--ink-espresso)]"
          >
            <ArrowLeft size={15} weight="bold" />
            <span>Halaman Sebelumnya</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic("flip");
              onNextPage();
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 text-xs font-semibold text-[var(--ink-espresso)]"
          >
            <span>Kolofon &amp; DNA</span>
            <ArrowRight size={15} weight="bold" />
          </button>
        </footer>
      </motion.section>
    </div>
  );
}
