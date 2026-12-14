import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  ArrowsLeftRight,
  Coffee,
  Export,
  PencilSimple,
  Plus,
  Star,
  Trash,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { ResolvedImage } from "../../components/ResolvedImage";
import {
  RETURN_VERDICT_LABELS,
  type PlaceWithVisits,
  type UpdatePlaceInput,
} from "../../db/types";
import { EASE_EDITORIAL, pageFlipVariants } from "../../lib/motion";
import { openGoogleMapsNative, triggerHaptic } from "../../lib/native";

interface AlbumSpreadPageProps {
  place: PlaceWithVisits;
  pageNumber: number;
  totalPages: number;
  direction: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  onOpenIndex: () => void;
  onAddRevisit: (place: PlaceWithVisits) => void;
  onOpenShareCard: (place: PlaceWithVisits) => void;
  onUpdatePlace: (id: string, input: UpdatePlaceInput) => Promise<void>;
  onDeletePlace: (id: string) => Promise<void>;
}

function formatStampDate(iso: string): string {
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

function formatLongDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function InkStampMark({ place }: { place: PlaceWithVisits }) {
  const isWishlist = place.status === "wishlist";
  const stampDate = formatStampDate(place.latestVisit?.visitedAt ?? place.createdAt);
  const color = isWishlist ? "var(--brand-forest)" : "var(--accent-terracotta)";

  return (
    <div
      className="-rotate-6 select-none opacity-85"
      style={{ color }}
      aria-hidden="true"
    >
      {place.stampStyle === "double-rect" ? (
        <svg viewBox="0 0 88 64" className="h-14 w-20">
          <rect
            x="3"
            y="4"
            width="82"
            height="56"
            rx="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <rect
            x="8"
            y="9"
            width="72"
            height="46"
            rx="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeDasharray="3 2"
          />
          <text
            x="44"
            y="29"
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            fill="currentColor"
            letterSpacing="1.2"
          >
            {isWishlist ? "TARGET" : "STAMPED"}
          </text>
          <text
            x="44"
            y="44"
            textAnchor="middle"
            fontSize="7.8"
            fontFamily="IBM Plex Mono, monospace"
            fill="currentColor"
          >
            {stampDate}
          </text>
        </svg>
      ) : place.stampStyle === "roastery-oval" ? (
        <svg viewBox="0 0 92 64" className="h-14 w-20">
          <ellipse
            cx="46"
            cy="32"
            rx="42"
            ry="27"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          />
          <ellipse
            cx="46"
            cy="32"
            rx="35"
            ry="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
          />
          <text
            x="46"
            y="29"
            textAnchor="middle"
            fontSize="8"
            fontWeight="700"
            fill="currentColor"
            letterSpacing="1.1"
          >
            {isWishlist ? "NEXT STOP" : "ROASTERY"}
          </text>
          <text
            x="46"
            y="43"
            textAnchor="middle"
            fontSize="7.8"
            fontFamily="IBM Plex Mono, monospace"
            fill="currentColor"
          >
            {stampDate}
          </text>
        </svg>
      ) : (
        <svg viewBox="0 0 76 76" className="h-16 w-16">
          <circle
            cx="38"
            cy="38"
            r="34"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeDasharray="4 2"
          />
          <circle
            cx="38"
            cy="38"
            r="27"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
          />
          <text
            x="38"
            y="35"
            textAnchor="middle"
            fontSize="8"
            fontWeight="700"
            fill="currentColor"
            letterSpacing="1.1"
          >
            {isWishlist ? "WISHLIST" : "VISITED"}
          </text>
          <text
            x="38"
            y="48"
            textAnchor="middle"
            fontSize="7.5"
            fontFamily="IBM Plex Mono, monospace"
            fill="currentColor"
          >
            {stampDate}
          </text>
        </svg>
      )}
    </div>
  );
}

export function AlbumSpreadPage({
  place,
  pageNumber,
  totalPages,
  direction,
  onPrevPage,
  onNextPage,
  onOpenIndex,
  onAddRevisit,
  onOpenShareCard,
  onUpdatePlace,
  onDeletePlace,
}: AlbumSpreadPageProps) {
  const [swappedPhoto, setSwappedPhoto] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(place.name);
  const [editArea, setEditArea] = useState(place.area);
  const [editChapter, setEditChapter] = useState(place.chapter ?? "");
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const latest = place.latestVisit;
  const isWishlist = place.status === "wishlist";
  const hasTwoPhotos = Boolean(latest?.coffeePhotoPath && latest?.interiorPhotoPath);
  const mainPhotoPath = swappedPhoto
    ? latest?.interiorPhotoPath ?? latest?.coffeePhotoPath
    : latest?.coffeePhotoPath ?? latest?.interiorPhotoPath;
  const tuckedPhotoPath = swappedPhoto
    ? latest?.coffeePhotoPath
    : latest?.interiorPhotoPath;

  const handleOpenMaps = async () => {
    setActionMsg(null);
    try {
      await openGoogleMapsNative(place.latitude, place.longitude, place.name);
    } catch (err) {
      setActionMsg(
        err instanceof Error ? err.message : "Gagal membuka Google Maps."
      );
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionMsg(null);
    setSavingEdit(true);
    try {
      await onUpdatePlace(place.id, {
        name: editName,
        area: editArea,
        chapter: editChapter || null,
      });
      setEditing(false);
    } catch (err) {
      setActionMsg(
        err instanceof Error ? err.message : "Gagal menyimpan perubahan."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setActionMsg(null);
    try {
      await onDeletePlace(place.id);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Gagal menghapus tempat.");
      setDeleting(false);
    }
  };

  return (
    <div className="overflow-hidden [perspective:1400px]">
      <motion.article
        key={place.id}
        custom={direction}
        variants={pageFlipVariants}
        initial="enter"
        animate="center"
        exit="exit"
        drag={editing ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.16}
        onDragEnd={(_, info) => {
          if (info.offset.x < -64 || info.velocity.x < -340) {
            triggerHaptic("flip");
            onNextPage();
          } else if (info.offset.x > 64 || info.velocity.x > 340) {
            triggerHaptic("flip");
            onPrevPage();
          }
        }}
        className="book-leaf min-h-[calc(100dvh-76px)] px-6 pt-5 pb-28"
        aria-label={`Halaman album ${place.name}`}
      >
        {/* Running Folio Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-linen)] pb-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic("flip");
              onOpenIndex();
            }}
            className="font-mono-meta min-h-[34px] text-xs text-[var(--ink-walnut)] hover:text-[var(--ink-espresso)]"
          >
            BAB · {(place.chapter || place.area).toUpperCase()}
          </button>
          <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
            HAL. {String(pageNumber).padStart(2, "0")} /{" "}
            {String(totalPages).padStart(2, "0")}
          </span>
        </div>

        {/* Title + Authentic Ink Stamp (No Pill Clutter) */}
        <header className="mt-4 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-[var(--ink-espresso)]">
              {place.name}
            </h1>
            <p className="mt-1 text-xs text-[var(--ink-walnut)]">
              {place.area}
            </p>
            <p className="font-mono-meta mt-0.5 text-xs text-[var(--ink-walnut)]">
              {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
            </p>
          </div>
          <InkStampMark place={place} />
        </header>

        {actionMsg && (
          <p
            role="alert"
            className="mt-3 border-l-2 border-[var(--state-danger)] pl-3 text-xs text-[var(--state-danger)]"
          >
            {actionMsg}
          </p>
        )}

        {/* Mounted Photograph Frame (Clean Photo, Zero Overlaid Pills) */}
        <div className="relative mt-4">
          <div className="relative border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-2 shadow-[0_8px_22px_-12px_rgba(30,22,18,0.28)]">
            {/* Tactile Album Photo Corners */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 left-1 z-10 h-3.5 w-3.5 border-t-2 border-l-2 border-[var(--ink-espresso)]/35"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1 right-1 z-10 h-3.5 w-3.5 border-t-2 border-r-2 border-[var(--ink-espresso)]/35"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 left-1 z-10 h-3.5 w-3.5 border-b-2 border-l-2 border-[var(--ink-espresso)]/35"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-1 bottom-1 z-10 h-3.5 w-3.5 border-r-2 border-b-2 border-[var(--ink-espresso)]/35"
            />

            <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--surface-parchment)]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={swappedPhoto ? "alt" : "main"}
                  initial={{ opacity: 0.2 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0.2 }}
                  transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                  className="h-full w-full"
                >
                  <ResolvedImage
                    path={mainPhotoPath}
                    alt={place.name}
                    className="h-full w-full object-cover"
                    fallback={
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[var(--ink-walnut)]">
                        <Coffee size={32} weight="duotone" />
                        <span className="font-editorial-italic text-lg">
                          {isWishlist
                            ? "Menunggu kunjungan pertama"
                            : "Belum ada foto ditempel"}
                        </span>
                      </div>
                    }
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Caption underneath photo print */}
            <div className="mt-2 flex items-center justify-between px-1">
              <span className="font-editorial-italic text-lg leading-none text-[var(--ink-espresso)]">
                {latest?.menuOrdered ?? (isWishlist ? "Daftar incarmu" : place.name)}
              </span>
              {hasTwoPhotos && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic("light");
                    setSwappedPhoto((v) => !v);
                  }}
                  aria-label="Tukar foto kopi dan ruang"
                  className="font-mono-meta inline-flex items-center gap-1 text-xs text-[var(--brand-forest)] underline decoration-[var(--border-linen)] underline-offset-4"
                >
                  <ArrowsLeftRight size={13} weight="bold" />
                  <span>{swappedPhoto ? "Lihat Kopi" : "Lihat Ruang"}</span>
                </button>
              )}
            </div>
          </div>

          {/* Tucked Secondary Polaroid Slip */}
          {hasTwoPhotos && tuckedPhotoPath && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setSwappedPhoto((v) => !v);
              }}
              aria-label="Tukar foto sisipan"
              className="absolute -right-2 bottom-10 z-20 w-20 rotate-3 border border-[var(--border-linen)] bg-white p-1 pb-2.5 shadow-md transition-transform active:scale-95"
            >
              <div className="aspect-square overflow-hidden bg-[var(--surface-parchment)]">
                <ResolvedImage
                  path={tuckedPhotoPath}
                  alt="Foto sisipan"
                  className="h-full w-full object-cover"
                  fallback={<div className="h-full w-full bg-[var(--surface-parchment)]" />}
                />
              </div>
            </button>
          )}
        </div>

        {/* Inline Edit Form (Clean Underlined Editorial Inputs) */}
        <AnimatePresence>
          {editing && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSaveEdit}
              className="mt-5 space-y-3 overflow-hidden border-y border-[var(--brand-forest)]/40 py-4"
            >
              <p className="font-mono-meta text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-forest)]">
                SUNYING DATA HALAMAN
              </p>
              <label className="block">
                <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                  Nama Coffee Shop
                </span>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 min-h-[40px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    Area / Alamat
                  </span>
                  <input
                    type="text"
                    required
                    value={editArea}
                    onChange={(e) => setEditArea(e.target.value)}
                    className="mt-1 min-h-[40px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    Bab / Kota
                  </span>
                  <input
                    type="text"
                    value={editChapter}
                    onChange={(e) => setEditChapter(e.target.value)}
                    className="mt-1 min-h-[40px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="min-h-[38px] px-3 text-xs font-semibold text-[var(--ink-walnut)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="min-h-[38px] rounded-md bg-[var(--brand-forest)] px-4 text-xs font-semibold text-[var(--canvas-cream)] disabled:opacity-60"
                >
                  {savingEdit ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Editorial Tasting Ledger (Flat on Paper, Zero Box Nesting) */}
        {latest ? (
          <div className="mt-5 space-y-4">
            {/* Minimalist Dual Rating + Brew + Price Ledger */}
            <div className="grid grid-cols-3 border-y border-[var(--border-linen)] py-3 text-center">
              <div>
                <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">KOPI</p>
                <p className="font-mono-meta mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-[var(--ink-espresso)]">
                  <Star
                    size={13}
                    weight="fill"
                    className="text-[var(--accent-crema)]"
                  />
                  {place.averageCoffeeRating?.toFixed(1) ?? "—"}
                </p>
              </div>
              <div className="border-x border-[var(--border-linen)]">
                <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">TEMPAT</p>
                <p className="font-mono-meta mt-0.5 inline-flex items-center gap-1 text-sm font-bold text-[var(--ink-espresso)]">
                  <Star
                    size={13}
                    weight="fill"
                    className="text-[var(--brand-forest)]"
                  />
                  {place.averagePlaceRating?.toFixed(1) ?? "—"}
                </p>
              </div>
              <div>
                <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">HARGA</p>
                <p className="font-mono-meta mt-0.5 text-sm font-bold text-[var(--ink-espresso)]">
                  {latest.priceIdr ? `${Math.round(latest.priceIdr / 1000)}k` : "—"}
                </p>
              </div>
            </div>

            {/* Tasting Note Quote */}
            {latest.notes && (
              <blockquote className="border-l-2 border-[var(--accent-terracotta)] pl-3.5 text-sm leading-relaxed text-[var(--ink-espresso)]">
                “{latest.notes}”
              </blockquote>
            )}

            {/* Structured Field Notes (Printed Typographic Rows) */}
            <dl className="space-y-2 text-xs">
              {latest.brewMethod && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono-meta shrink-0 text-[var(--ink-walnut)]">
                    SEDUHAN
                  </dt>
                  <dd className="text-right font-semibold text-[var(--ink-espresso)]">
                    {latest.brewMethod}
                  </dd>
                </div>
              )}
              {latest.flavorNotes.length > 0 && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono-meta shrink-0 text-[var(--ink-walnut)]">
                    RASA
                  </dt>
                  <dd className="text-right font-medium text-[var(--ink-espresso)]">
                    {latest.flavorNotes.join(" · ")}
                  </dd>
                </div>
              )}
              {latest.bestFor.length > 0 && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono-meta shrink-0 text-[var(--ink-walnut)]">
                    COCOK BUAT
                  </dt>
                  <dd className="text-right font-medium text-[var(--ink-espresso)]">
                    {latest.bestFor.join(" · ")}
                  </dd>
                </div>
              )}
              {latest.returnVerdict && (
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="font-mono-meta shrink-0 text-[var(--ink-walnut)]">
                    VERDICT
                  </dt>
                  <dd className="text-right font-bold text-[var(--brand-forest)]">
                    {RETURN_VERDICT_LABELS[latest.returnVerdict]}
                  </dd>
                </div>
              )}
              {latest.nextOrderNote && (
                <div className="border-t border-[var(--border-linen)] pt-2">
                  <dt className="font-mono-meta text-[var(--ink-walnut)]">
                    NEXT TIME COBA
                  </dt>
                  <dd className="font-editorial-italic mt-0.5 text-lg text-[var(--ink-espresso)]">
                    {latest.nextOrderNote}
                  </dd>
                </div>
              )}
            </dl>

            {/* Visit History (if > 1) */}
            {place.visits.length > 1 && (
              <div className="border-t border-[var(--border-linen)] pt-3">
                <p className="font-mono-meta mb-1.5 text-xs text-[var(--ink-walnut)]">
                  RIWAYAT KUNJUNGAN ({place.visits.length}x)
                </p>
                <ul className="space-y-1 text-xs">
                  {place.visits.map((v) => (
                    <li
                      key={v.id}
                      className="flex items-baseline justify-between gap-2 text-[var(--ink-espresso)]"
                    >
                      <span className="truncate font-medium">
                        {v.menuOrdered ?? "Kunjungan"}
                      </span>
                      <span className="font-mono-meta shrink-0 text-[var(--ink-walnut)]">
                        {formatLongDate(v.visitedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5 border-y border-[var(--border-linen)] py-5 text-center">
            <p className="font-editorial-italic text-lg text-[var(--ink-espresso)]">
              Spot ini masih ada di daftar incaranmu.
            </p>
            <button
              type="button"
              onClick={() => onAddRevisit(place)}
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[var(--accent-terracotta)] px-5 text-sm font-semibold text-[var(--canvas-cream)]"
            >
              <Plus size={16} weight="bold" />
              <span>Cap Kunjungan Pertama</span>
            </button>
          </div>
        )}

        {/* Primary Action Strip */}
        <div className="mt-6 grid grid-cols-2 gap-2.5 border-t border-[var(--border-linen)] pt-4">
          <button
            type="button"
            onClick={() => onOpenShareCard(place)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md bg-[var(--brand-forest)] px-3 text-xs font-semibold text-[var(--canvas-cream)]"
          >
            <Export size={16} weight="duotone" />
            <span>Kartu Share</span>
          </button>

          <button
            type="button"
            onClick={handleOpenMaps}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[var(--ink-espresso)]/30 bg-transparent px-3 text-xs font-semibold text-[var(--ink-espresso)]"
          >
            <ArrowSquareOut size={16} weight="duotone" />
            <span>Google Maps</span>
          </button>
        </div>

        {/* Secondary Text Utilities: Re-visit, Edit, Delete */}
        <div className="mt-3 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => onAddRevisit(place)}
            className="inline-flex min-h-[38px] items-center gap-1 font-semibold text-[var(--accent-terracotta)]"
          >
            <Plus size={14} weight="bold" />
            <span>Catat Re-Visit</span>
          </button>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setEditName(place.name);
                setEditArea(place.area);
                setEditChapter(place.chapter ?? "");
                setEditing((v) => !v);
              }}
              className="inline-flex min-h-[38px] items-center gap-1 text-[var(--ink-walnut)] hover:text-[var(--ink-espresso)]"
            >
              <PencilSimple size={14} weight="duotone" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmDelete((v) => !v)}
              className="inline-flex min-h-[38px] items-center gap-1 text-[var(--state-danger)]"
            >
              <Trash size={14} weight="duotone" />
              <span>Hapus</span>
            </button>
          </div>
        </div>

        {confirmDelete && (
          <div className="mt-2 border border-[var(--state-danger)]/40 bg-[var(--state-danger)]/5 p-3">
            <p className="text-xs font-semibold text-[var(--state-danger)]">
              Sobek halaman “{place.name}” beserta seluruh riwayat fotonya?
            </p>
            <div className="mt-2.5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[36px] px-3 text-xs font-semibold text-[var(--ink-espresso)]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="min-h-[36px] rounded-md bg-[var(--state-danger)] px-4 text-xs font-semibold text-white disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        )}

        {/* Bottom Physical Page-Turn Controls */}
        <footer className="mt-6 flex items-center justify-between border-t border-[var(--border-linen)] pt-3">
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
            <span>Berikutnya</span>
            <ArrowRight size={15} weight="bold" />
          </button>
        </footer>
      </motion.article>
    </div>
  );
}
