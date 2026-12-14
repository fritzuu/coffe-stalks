import {
  ArrowLeft,
  DownloadSimple,
  HardDrives,
  UploadSimple,
} from "@phosphor-icons/react";
import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AlbumBackupData, BookSettings, PlaceWithVisits } from "../../db/types";
import { EASE_EDITORIAL, pageFlipVariants } from "../../lib/motion";
import {
  formatBytes,
  getNativeStorageStats,
  triggerHaptic,
  validateAlbumBackupNative,
  writeAlbumBackupNative,
  type AlbumStorageStats,
} from "../../lib/native";

interface ColophonDnaPageProps {
  settings: BookSettings;
  places: PlaceWithVisits[];
  pageNumber: number;
  totalPages: number;
  direction: number;
  onSelectPlace: (placeId: string) => void;
  onPrevPage: () => void;
  onExportBackup: () => Promise<AlbumBackupData>;
  onImportBackup: (backup: AlbumBackupData) => Promise<{ placesImported: number }>;
}

function formatRupiah(amount: number): string {
  if (amount <= 0) return "Rp 0";
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function ColophonDnaPage({
  settings,
  places,
  pageNumber,
  totalPages,
  direction,
  onSelectPlace,
  onPrevPage,
  onExportBackup,
  onImportBackup,
}: ColophonDnaPageProps) {
  const [storageStats, setStorageStats] = useState<AlbumStorageStats | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [busyBackup, setBusyBackup] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    getNativeStorageStats().then(setStorageStats);
  }, [places.length]);

  const dna = useMemo(() => {
    const visited = places.filter((p) => p.status === "visited");
    const allVisits = visited.flatMap((p) => p.visits);

    const brewCounts = new Map<string, number>();
    const flavorCounts = new Map<string, number>();
    const cityCounts = new Map<string, number>();

    let totalSpend = 0;
    let pricedVisits = 0;

    for (const p of visited) {
      const city = p.chapter || p.area.split(",").pop()?.trim() || p.area;
      cityCounts.set(city, (cityCounts.get(city) ?? 0) + 1);
    }

    for (const v of allVisits) {
      if (v.brewMethod) {
        brewCounts.set(v.brewMethod, (brewCounts.get(v.brewMethod) ?? 0) + 1);
      }
      for (const note of v.flavorNotes) {
        flavorCounts.set(note, (flavorCounts.get(note) ?? 0) + 1);
      }
      if (v.priceIdr !== null && v.priceIdr > 0) {
        totalSpend += v.priceIdr;
        pricedVisits += 1;
      }
    }

    const topBrews = Array.from(brewCounts.entries()).sort((a, b) => b[1] - a[1]);
    const topFlavors = Array.from(flavorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const topSpots = [...visited]
      .filter((p) => p.averageRating !== null)
      .sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0))
      .slice(0, 3);
    const cities = Array.from(cityCounts.entries()).sort((a, b) => b[1] - a[1]);

    const dominantBrew = topBrews[0]?.[0] ?? "Explorer";
    const dominantFlavor = topFlavors[0]?.[0] ?? "Balanced";

    let archetype = "Roastery Nomad";
    let desc = "Penjelajah rasa yang selalu penasaran dengan sudut kedai baru.";
    if (dominantBrew.includes("V60") || dominantBrew.includes("Manual")) {
      archetype = "Slow Bar Connoisseur";
      desc = `Condong ke seduhan manual bernuansa ${dominantFlavor.toLowerCase()} dengan suasana tenang.`;
    } else if (dominantBrew.includes("Latte") || dominantBrew.includes("Espresso")) {
      archetype = "Espresso Craft Loyalist";
      desc = `Menyukai keseimbangan body espresso dan karakter ${dominantFlavor.toLowerCase()}.`;
    }

    return {
      archetype,
      desc,
      totalSpend,
      avgPrice: pricedVisits > 0 ? Math.round(totalSpend / pricedVisits) : 0,
      topFlavors,
      topSpots,
      cities,
    };
  }, [places]);

  const maxFlavor = dna.topFlavors[0]?.[1] ?? 1;

  const handleExportJson = async () => {
    setBusyBackup(true);
    setBackupError(null);
    setBackupMessage(null);
    try {
      const payload = await onExportBackup();
      const rawJson = JSON.stringify(payload, null, 2);

      const nativeResult = await writeAlbumBackupNative(rawJson);
      if (nativeResult) {
        setBackupMessage(
          `Backup tersimpan aman di perangkat: ${nativeResult.fileName} (${formatBytes(nativeResult.sizeBytes)})`
        );
        getNativeStorageStats().then(setStorageStats);
      } else {
        const blob = new Blob([rawJson], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `coffestalks-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setBackupMessage("File backup JSON berhasil diunduh.");
      }
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : "Gagal mengekspor backup album."
      );
    } finally {
      setBusyBackup(false);
    }
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    setBusyBackup(true);
    setBackupError(null);
    setBackupMessage(null);
    try {
      const raw = await file.text();
      // Validate in Rust first when running inside Tauri Android/Desktop
      await validateAlbumBackupNative(raw);
      const parsed = JSON.parse(raw) as AlbumBackupData;
      if (!parsed || !Array.isArray(parsed.places) || !parsed.bookSettings) {
        throw new Error("Struktur JSON backup tidak valid.");
      }
      const res = await onImportBackup(parsed);
      setBackupMessage(
        `Restore selesai: ${res.placesImported} halaman kedai baru ditambahkan ke bukumu.`
      );
      triggerHaptic("stamp");
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : "Gagal memulihkan file backup."
      );
    } finally {
      setBusyBackup(false);
    }
  };

  return (
    <div className="overflow-hidden [perspective:1400px]">
      <motion.section
        key="colophon-dna"
        custom={direction}
        variants={pageFlipVariants}
        initial="enter"
        animate="center"
        exit="exit"
        className="book-leaf min-h-[calc(100dvh-76px)] px-6 pt-5 pb-28"
        aria-label="Kolofon, Coffee DNA dan Backup"
      >
        {/* Running Folio */}
        <div className="flex items-center justify-between border-b border-[var(--border-linen)] pb-2">
          <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
            KOLOFON &amp; COFFEE DNA
          </span>
          <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
            HAL. {String(pageNumber).padStart(2, "0")} /{" "}
            {String(totalPages).padStart(2, "0")}
          </span>
        </div>

        {/* Taste Archetype Editorial Lead (Zero Nested Cards) */}
        <header className="mt-5 border-b border-[var(--border-linen)] pb-5">
          <p className="font-mono-meta text-xs text-[var(--accent-terracotta)]">
            KARAKTER SELERA · {settings.ownerName.toUpperCase()}
          </p>
          <h1 className="font-display mt-1 text-3xl font-bold leading-tight text-[var(--ink-espresso)]">
            {dna.archetype}
          </h1>
          <p className="font-editorial-italic mt-1.5 text-lg text-[var(--ink-walnut)]">
            {dna.desc}
          </p>

          <div className="mt-4 grid grid-cols-2 border-t border-[var(--border-linen)] pt-3">
            <div>
              <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                TOTAL KOPI TERCATAT
              </p>
              <p className="font-mono-meta mt-0.5 text-lg font-bold text-[var(--ink-espresso)]">
                {formatRupiah(dna.totalSpend)}
              </p>
            </div>
            <div className="border-l border-[var(--border-linen)] pl-4">
              <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                RATA-RATA / CUP
              </p>
              <p className="font-mono-meta mt-0.5 text-lg font-bold text-[var(--brand-forest)]">
                {formatRupiah(dna.avgPrice)}
              </p>
            </div>
          </div>
        </header>

        {/* Minimalist Ink-Line Flavor Spectrum */}
        <div className="mt-5 border-b border-[var(--border-linen)] pb-5">
          <h2 className="font-mono-meta text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brand-forest)]">
            SPEKTRUM RASA
          </h2>

          {dna.topFlavors.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--ink-walnut)]">
              Tambahkan flavor notes saat mencatat kunjungan untuk melihat spektrum rasamu.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {dna.topFlavors.map(([flavor, count], idx) => {
                const pct = Math.max(16, Math.round((count / maxFlavor) * 100));
                return (
                  <div key={flavor}>
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-semibold text-[var(--ink-espresso)]">
                        {flavor}
                      </span>
                      <span className="font-mono-meta text-[var(--ink-walnut)]">
                        {count}x
                      </span>
                    </div>
                    <div className="mt-1 h-[5px] w-full bg-[var(--surface-parchment)]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{
                          duration: 0.55,
                          delay: idx * 0.06,
                          ease: EASE_EDITORIAL,
                        }}
                        className="h-full"
                        style={{
                          backgroundColor:
                            idx === 0
                              ? "var(--accent-terracotta)"
                              : idx === 1
                                ? "var(--brand-forest)"
                                : "var(--accent-crema)",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top 3 Spots (Printed Dotted Leaders) */}
        <div className="mt-5 border-b border-[var(--border-linen)] pb-5">
          <h2 className="font-mono-meta text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brand-forest)]">
            SPOT PALING BERKESAN
          </h2>
          {dna.topSpots.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--ink-walnut)]">
              Belum ada kedai yang dinilai.
            </p>
          ) : (
            <ol className="mt-2 space-y-1">
              {dna.topSpots.map((spot, idx) => (
                <li key={spot.id}>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("flip");
                      onSelectPlace(spot.id);
                    }}
                    className="flex min-h-[40px] w-full items-baseline gap-2 text-left"
                  >
                    <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                      0{idx + 1}.
                    </span>
                    <span className="font-display truncate text-base font-semibold text-[var(--ink-espresso)]">
                      {spot.name}
                    </span>
                    <span aria-hidden="true" className="toc-leader mb-1 h-2 flex-1" />
                    <span className="font-mono-meta text-xs font-bold text-[var(--ink-espresso)]">
                      ★ {spot.averageRating?.toFixed(1)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Cities Visited */}
        <div className="mt-5 border-b border-[var(--border-linen)] pb-5">
          <h2 className="font-mono-meta text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brand-forest)]">
            JEJAK KOTA
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-espresso)]">
            {dna.cities.length === 0
              ? "Belum ada kota tercatat."
              : dna.cities.map(([city, n]) => `${city} (${n})`).join("  ·  ")}
          </p>
        </div>

        {/* Offline Backup & Rust Native Storage Ledger */}
        <div className="mt-5">
          <h2 className="font-mono-meta text-xs font-semibold uppercase tracking-[0.14em] text-[var(--brand-forest)]">
            ARSIP &amp; BACKUP OFFLINE
          </h2>
          <p className="mt-1 text-xs text-[var(--ink-walnut)]">
            Seluruh buku tersimpan 100% lokal di perangkatmu. Cadangkan berkala ke file
            JSON agar aman saat pindah HP.
          </p>

          {storageStats && (
            <p className="font-mono-meta mt-2 flex items-center gap-1.5 text-xs text-[var(--ink-espresso)]">
              <HardDrives size={14} weight="duotone" className="text-[var(--brand-forest)]" />
              <span>
                {storageStats.photoCount} foto · {storageStats.exportCount} poster ·{" "}
                {storageStats.backupCount} backup ({formatBytes(storageStats.totalBytes)})
              </span>
            </p>
          )}

          {backupMessage && (
            <p className="mt-2.5 border-l-2 border-[var(--brand-forest)] pl-3 text-xs text-[var(--brand-forest)]">
              {backupMessage}
            </p>
          )}
          {backupError && (
            <p
              role="alert"
              className="mt-2.5 border-l-2 border-[var(--state-danger)] pl-3 text-xs text-[var(--state-danger)]"
            >
              {backupError}
            </p>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busyBackup}
              onClick={handleExportJson}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[var(--ink-espresso)] px-3 text-xs font-semibold text-[var(--canvas-cream)] disabled:opacity-60"
            >
              <DownloadSimple size={15} weight="duotone" />
              <span>Backup JSON</span>
            </button>

            <button
              type="button"
              disabled={busyBackup}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[var(--ink-espresso)]/35 bg-transparent px-3 text-xs font-semibold text-[var(--ink-espresso)] disabled:opacity-60"
            >
              <UploadSimple size={15} weight="duotone" />
              <span>Restore JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                handleRestoreFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
        </div>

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
            <span>Lembar Stempel</span>
          </button>
          <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
            AKHIR VOLUME
          </span>
        </footer>
      </motion.section>
    </div>
  );
}
