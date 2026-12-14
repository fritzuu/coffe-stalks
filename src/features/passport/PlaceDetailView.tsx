import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Calendar,
  Coffee,
  Edit3,
  ImageIcon,
  MapPin,
  Plus,
  Share2,
  Star,
  Store,
  Trash2,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits, UpdatePlaceInput } from "../../db/types";
import { EASE_EDITORIAL, SPRING_SNAPPY } from "../../lib/motion";

interface PlaceDetailViewProps {
  place: PlaceWithVisits;
  onBack: () => void;
  onAddRevisit: (place: PlaceWithVisits) => void;
  onOpenShareCard: (place: PlaceWithVisits) => void;
  onUpdatePlace: (id: string, input: UpdatePlaceInput) => Promise<void>;
  onDeletePlace: (id: string) => Promise<void>;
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

function formatPrice(priceIdr: number | null): string | null {
  if (priceIdr === null || priceIdr <= 0) return null;
  return `Rp ${priceIdr.toLocaleString("id-ID")}`;
}

export function PlaceDetailView({
  place,
  onBack,
  onAddRevisit,
  onOpenShareCard,
  onUpdatePlace,
  onDeletePlace,
}: PlaceDetailViewProps) {
  const [heroPhotoTab, setHeroPhotoTab] = useState<"coffee" | "interior">("coffee");
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(place.name);
  const [editArea, setEditArea] = useState(place.area);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const latest = place.latestVisit;
  const isWishlist = place.status === "wishlist";
  const hasBothPhotos = Boolean(latest?.coffeePhotoPath && latest?.interiorPhotoPath);
  const activeHeroPath =
    heroPhotoTab === "coffee"
      ? latest?.coffeePhotoPath ?? latest?.interiorPhotoPath
      : latest?.interiorPhotoPath ?? latest?.coffeePhotoPath;

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setSavingEdit(true);
    try {
      await onUpdatePlace(place.id, {
        name: editName,
        area: editArea,
      });
      setEditing(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal menyimpan perubahan.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    setActionError(null);
    setDeleting(true);
    try {
      await onDeletePlace(place.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal menghapus tempat.");
      setDeleting(false);
    }
  };

  const formattedPrice = formatPrice(latest?.priceIdr ?? null);

  return (
    <article className="pb-32">
      {/* Full-Bleed Magazine Hero with Genesis Soft Fade */}
      <div className="relative h-[320px] w-full overflow-hidden bg-[var(--surface-parchment)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={heroPhotoTab}
            initial={{ opacity: 0.2, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.2 }}
            transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
            className="h-full w-full"
          >
            <ResolvedImage
              path={activeHeroPath}
              alt={place.name}
              className="h-full w-full object-cover"
              fallback={
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[var(--ink-walnut)]">
                  <Coffee className="h-10 w-10 opacity-40" />
                  <span className="font-editorial-italic text-base">
                    Belum ada foto tersimpan
                  </span>
                </div>
              }
            />
          </motion.div>
        </AnimatePresence>

        {/* Soft Top Vignette & Bottom Milk-Cream Fade */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#1E1612]/45 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[var(--canvas-cream)] via-[var(--canvas-cream)]/65 to-transparent" />

        {/* Floating Glass Navigation Controls */}
        <div className="absolute top-4 right-4 left-4 z-10 flex items-center justify-between gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onBack}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#FAF7F0]/90 px-3.5 text-xs font-bold text-[#1E1612] shadow-md backdrop-blur-md"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Paspor</span>
          </motion.button>

          <div className="flex items-center gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => onOpenShareCard(place)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--brand-forest)] px-4 text-xs font-bold text-[var(--canvas-cream)] shadow-md"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Kartu Share</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setEditName(place.name);
                setEditArea(place.area);
                setEditing((v) => !v);
              }}
              className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#FAF7F0]/90 text-[#1E1612] shadow-md backdrop-blur-md"
              aria-label="Edit tempat"
            >
              <Edit3 className="h-4 w-4" />
            </motion.button>
          </div>
        </div>

        {/* Photo Switcher Pill (Kopi vs Interior) */}
        {hasBothPhotos && (
          <div className="absolute right-4 bottom-8 z-10 inline-flex rounded-full bg-[#1E1612]/72 p-1 backdrop-blur-md">
            {(
              [
                { id: "coffee", label: "Kopi", icon: Coffee },
                { id: "interior", label: "Ruang", icon: ImageIcon },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = heroPhotoTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHeroPhotoTab(tab.id)}
                  className={`relative inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-colors ${
                    active ? "text-[#1E1612]" : "text-[#FAF7F0]/80"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="detail-photo-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-full bg-[#FAF7F0]"
                    />
                  )}
                  <Icon className="relative z-10 h-3 w-3" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Editorial Body */}
      <div className="relative -mt-6 px-4">
        {actionError && (
          <div
            role="alert"
            className="mb-3 rounded-2xl border border-[var(--state-danger)]/35 bg-[var(--state-danger)]/10 px-3.5 py-2.5 text-xs text-[var(--state-danger)]"
          >
            {actionError}
          </div>
        )}

        {/* Inline Edit Drawer */}
        <AnimatePresence>
          {editing && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleSaveEdit}
              className="mb-4 space-y-3 overflow-hidden rounded-[22px] border border-[var(--brand-forest)]/30 bg-[var(--surface-elevated)] p-4 shadow-md"
            >
              <p className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-forest)]">
                EDIT INFO COFFEE SHOP
              </p>
              <label className="block">
                <span className="text-xs font-semibold text-[var(--ink-espresso)]">
                  Nama Tempat
                </span>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-linen)] bg-[var(--canvas-cream)] px-3 text-sm text-[var(--ink-espresso)]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-[var(--ink-espresso)]">
                  Area / Kota
                </span>
                <input
                  type="text"
                  required
                  value={editArea}
                  onChange={(e) => setEditArea(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-linen)] bg-[var(--canvas-cream)] px-3 text-sm text-[var(--ink-espresso)]"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="min-h-[40px] rounded-full border border-[var(--border-linen)] px-4 text-xs font-semibold text-[var(--ink-walnut)]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="min-h-[40px] rounded-full bg-[var(--brand-forest)] px-5 text-xs font-semibold text-[var(--canvas-cream)] disabled:opacity-60"
                >
                  {savingEdit ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Title & Metadata */}
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-mono-meta rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                isWishlist
                  ? "bg-[var(--brand-forest)]/12 text-[var(--brand-forest)]"
                  : "bg-[var(--accent-terracotta)]/12 text-[var(--accent-terracotta)]"
              }`}
            >
              {isWishlist ? "Wishlist" : `${place.visitCount}x Dicap`}
            </span>
            {latest?.brewMethod && (
              <span className="font-mono-meta rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-espresso)]">
                {latest.brewMethod}
              </span>
            )}
            {formattedPrice && (
              <span className="font-mono-meta inline-flex items-center gap-1 rounded-full bg-[var(--surface-parchment)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-espresso)]">
                <Wallet className="h-2.5 w-2.5 text-[var(--accent-crema)]" />
                {formattedPrice}
              </span>
            )}
          </div>

          <h1 className="font-display mt-2 text-3xl font-bold leading-tight tracking-tight text-[var(--ink-espresso)]">
            {place.name}
          </h1>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-walnut)]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
              {place.area}
            </span>
            <span className="font-mono-meta text-[11px]">
              {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
            </span>
          </div>
        </header>

        {/* Dual Rating Progress Card */}
        {(place.averageCoffeeRating !== null || place.averagePlaceRating !== null) && (
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-[20px] border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-3.5 editorial-shadow">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-walnut)]">
                  <Coffee className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                  Kopi
                </span>
                <span className="font-mono-meta text-base font-bold text-[var(--ink-espresso)]">
                  {place.averageCoffeeRating?.toFixed(1) ?? "—"}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-parchment)]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${((place.averageCoffeeRating ?? 0) / 5) * 100}%`,
                  }}
                  transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                  className="h-full rounded-full bg-[var(--accent-terracotta)]"
                />
              </div>
            </div>

            <div className="rounded-[20px] border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-3.5 editorial-shadow">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-walnut)]">
                  <Store className="h-3.5 w-3.5 text-[var(--brand-forest)]" />
                  Tempat
                </span>
                <span className="font-mono-meta text-base font-bold text-[var(--ink-espresso)]">
                  {place.averagePlaceRating?.toFixed(1) ?? "—"}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-parchment)]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${((place.averagePlaceRating ?? 0) / 5) * 100}%`,
                  }}
                  transition={{ duration: 0.6, delay: 0.08, ease: EASE_EDITORIAL }}
                  className="h-full rounded-full bg-[var(--brand-forest)]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tasting Notes & Latest Visit */}
        {latest ? (
          <section className="mt-4 rounded-[24px] border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-4 editorial-shadow">
            <div className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--border-linen)] pb-2.5">
              <span className="font-display text-base font-bold text-[var(--ink-espresso)]">
                {latest.menuOrdered ?? "Kunjungan Terbaru"}
              </span>
              <span className="font-mono-meta inline-flex items-center gap-1 text-[10px] text-[var(--ink-walnut)]">
                <Calendar className="h-3 w-3" />
                {formatLongDate(latest.visitedAt)}
              </span>
            </div>

            {latest.notes && (
              <blockquote className="font-editorial-italic mt-3 text-lg leading-relaxed text-[var(--ink-espresso)]">
                “{latest.notes}”
              </blockquote>
            )}

            {latest.flavorNotes.length > 0 && (
              <div className="mt-3">
                <p className="font-mono-meta text-[9px] uppercase tracking-[0.16em] text-[var(--ink-walnut)]">
                  Flavor Notes
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {latest.flavorNotes.map((note) => (
                    <span
                      key={note}
                      className="rounded-full bg-[var(--accent-crema)]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#8A5A1A]"
                    >
                      {note}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {latest.tags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {latest.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[var(--border-linen)] bg-[var(--canvas-cream)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-walnut)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onAddRevisit(place)}
              className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-full bg-[var(--brand-forest)] text-xs font-bold text-[var(--canvas-cream)] shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Catat Kunjungan Lagi (Re-Visit)
            </motion.button>
          </section>
        ) : (
          <section className="mt-4 rounded-[24px] border border-dashed border-[var(--brand-forest)]/40 bg-[var(--surface-elevated)] p-5 text-center">
            <p className="font-editorial-italic text-lg text-[var(--ink-espresso)]">
              Masih ada di daftar Wishlist. Sudah sempat mampir?
            </p>
            <button
              type="button"
              onClick={() => onAddRevisit(place)}
              className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] px-6 text-xs font-bold text-[var(--canvas-cream)]"
            >
              <Plus className="h-4 w-4" />
              Cap Sekarang
            </button>
          </section>
        )}

        {/* Visit History Timeline */}
        {place.visits.length > 1 && (
          <section className="mt-5">
            <h2 className="font-mono-meta mb-2.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-walnut)]">
              Riwayat Kunjungan ({place.visits.length})
            </h2>
            <div className="space-y-2">
              {place.visits.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="font-display truncate text-sm font-bold text-[var(--ink-espresso)]">
                      {v.menuOrdered ?? "Kunjungan"}
                    </p>
                    <p className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                      {formatLongDate(v.visitedAt)}
                      {v.priceIdr ? ` · Rp ${v.priceIdr.toLocaleString("id-ID")}` : ""}
                    </p>
                  </div>
                  {v.rating !== null && (
                    <span className="font-mono-meta inline-flex items-center gap-1 rounded-full bg-[var(--surface-parchment)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink-espresso)]">
                      <Star className="h-3 w-3 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
                      {v.coffeeRating ?? v.rating}/{v.placeRating ?? v.rating}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Danger Zone */}
        <section className="mt-6 border-t border-dashed border-[var(--border-linen)] pt-4">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[var(--state-danger)]/30 bg-[var(--state-danger)]/5 text-xs font-semibold text-[var(--state-danger)]"
            >
              <Trash2 className="h-4 w-4" />
              Hapus Coffee Shop dari Paspor
            </button>
          ) : (
            <div className="rounded-2xl border border-[var(--state-danger)]/40 bg-[var(--state-danger)]/10 p-4">
              <p className="text-xs font-semibold text-[var(--state-danger)]">
                Yakin hapus “{place.name}” beserta semua riwayat &amp; fotonya?
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[40px] flex-1 rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--ink-espresso)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="min-h-[40px] flex-1 rounded-full bg-[var(--state-danger)] text-xs font-semibold text-white disabled:opacity-60"
                >
                  {deleting ? "Menghapus..." : "Ya, Hapus"}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </article>
  );
}
