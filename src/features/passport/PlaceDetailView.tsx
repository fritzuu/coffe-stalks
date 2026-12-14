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
} from "lucide-react";
import { useState } from "react";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits, UpdatePlaceInput } from "../../db/types";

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

export function PlaceDetailView({
  place,
  onBack,
  onAddRevisit,
  onOpenShareCard,
  onUpdatePlace,
  onDeletePlace,
}: PlaceDetailViewProps) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(place.name);
  const [editArea, setEditArea] = useState(place.area);
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const latest = place.latestVisit;
  const isWishlist = place.status === "wishlist";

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

  return (
    <article className="animate-soft-reveal px-4 pt-4 pb-28">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3 text-sm font-medium text-[var(--ink-espresso)] active:scale-[0.98]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Paspor</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onOpenShareCard(place)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-3.5 text-xs font-semibold text-[var(--canvas-cream)] shadow-xs active:scale-[0.98]"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Kartu Share</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditName(place.name);
              setEditArea(place.area);
              setEditing((v) => !v);
            }}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-espresso)]"
            aria-label="Edit tempat"
            title="Edit nama/area"
          >
            <Edit3 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-[var(--state-danger)]/35 bg-[var(--state-danger)]/10 px-3 py-2 text-xs text-[var(--state-danger)]"
        >
          {actionError}
        </div>
      )}

      {/* Inline Edit Panel */}
      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="mt-3 space-y-3 rounded-2xl border border-[var(--brand-forest)]/30 bg-[var(--surface-elevated)] p-4 shadow-sm"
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
              className="min-h-[40px] rounded-xl border border-[var(--border-linen)] px-3.5 text-xs font-semibold text-[var(--ink-walnut)]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="min-h-[40px] rounded-xl bg-[var(--brand-forest)] px-4 text-xs font-semibold text-[var(--canvas-cream)] disabled:opacity-60"
            >
              {savingEdit ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      )}

      {/* Place Header Card */}
      <header className="mt-4 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)] p-4">
        <div className="flex items-start justify-between gap-2">
          <h1 className="font-display text-2xl font-bold leading-tight text-[var(--ink-espresso)]">
            {place.name}
          </h1>
          <span
            className={`font-mono-meta shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
              isWishlist
                ? "border-[var(--brand-forest)]/40 bg-[var(--brand-forest)]/10 text-[var(--brand-forest)]"
                : "border-[var(--accent-terracotta)]/40 bg-[var(--accent-terracotta)]/10 text-[var(--accent-terracotta)]"
            }`}
          >
            {isWishlist ? "Wishlist" : `${place.visitCount}x Cap`}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-walnut)]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
            {place.area}
          </span>
          <span className="font-mono-meta">
            {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
          </span>
        </div>

        {/* Dual Rating Strip */}
        {(place.averageCoffeeRating !== null || place.averagePlaceRating !== null) && (
          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-dashed border-[var(--border-linen)] pt-3">
            <div className="flex items-center gap-2 rounded-xl bg-[var(--surface-elevated)] px-3 py-2">
              <Coffee className="h-4 w-4 text-[var(--accent-terracotta)]" />
              <div>
                <p className="font-mono-meta text-[10px] uppercase text-[var(--ink-walnut)]">
                  Kopi
                </p>
                <p className="font-mono-meta text-sm font-bold text-[var(--ink-espresso)]">
                  {place.averageCoffeeRating !== null
                    ? `${place.averageCoffeeRating.toFixed(1)} / 5`
                    : "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-[var(--surface-elevated)] px-3 py-2">
              <Store className="h-4 w-4 text-[var(--brand-forest)]" />
              <div>
                <p className="font-mono-meta text-[10px] uppercase text-[var(--ink-walnut)]">
                  Tempat
                </p>
                <p className="font-mono-meta text-sm font-bold text-[var(--ink-espresso)]">
                  {place.averagePlaceRating !== null
                    ? `${place.averagePlaceRating.toFixed(1)} / 5`
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 2-Slot Polaroid Photo Pair */}
      <section className="mt-4">
        <h2 className="font-mono-meta mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--ink-walnut)]">
          Memori Visual
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <figure className="rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-2 shadow-sm">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-[var(--surface-parchment)]">
              <ResolvedImage
                path={latest?.coffeePhotoPath}
                alt={`Foto kopi di ${place.name}`}
                className="h-full w-full object-cover"
                fallback={
                  <div className="flex h-full flex-col items-center justify-center gap-1 text-[var(--ink-walnut)]">
                    <Coffee className="h-6 w-6 opacity-60" />
                    <span className="text-[11px]">Belum ada foto</span>
                  </div>
                }
              />
            </div>
            <figcaption className="font-mono-meta mt-2 text-center text-[11px] uppercase tracking-wider text-[var(--ink-walnut)]">
              Foto Kopi
            </figcaption>
          </figure>

          <figure className="rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-2 shadow-sm">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-[var(--surface-parchment)]">
              <ResolvedImage
                path={latest?.interiorPhotoPath}
                alt={`Foto interior ${place.name}`}
                className="h-full w-full object-cover"
                fallback={
                  <div className="flex h-full flex-col items-center justify-center gap-1 text-[var(--ink-walnut)]">
                    <ImageIcon className="h-6 w-6 opacity-60" />
                    <span className="text-[11px]">Belum ada foto</span>
                  </div>
                }
              />
            </div>
            <figcaption className="font-mono-meta mt-2 text-center text-[11px] uppercase tracking-wider text-[var(--ink-walnut)]">
              Foto Interior
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Latest Visit Details */}
      {latest ? (
        <section className="mt-4 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-4">
          <div className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--border-linen)] pb-2.5">
            <span className="text-xs font-semibold text-[var(--ink-espresso)]">
              {latest.menuOrdered ?? "Kunjungan Tanpa Menu Tercatat"}
            </span>
            <span className="font-mono-meta inline-flex items-center gap-1 text-[11px] text-[var(--ink-walnut)]">
              <Calendar className="h-3 w-3" />
              {formatLongDate(latest.visitedAt)}
            </span>
          </div>

          {latest.notes && (
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-espresso)]">
              “{latest.notes}”
            </p>
          )}

          {latest.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {latest.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--border-linen)] bg-[var(--surface-parchment)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-walnut)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onAddRevisit(place)}
            className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--brand-forest)]/30 bg-[var(--brand-forest)]/8 text-xs font-semibold text-[var(--brand-forest)] active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            Tambah Kunjungan Baru (Re-Visit)
          </button>
        </section>
      ) : (
        <section className="mt-4 rounded-2xl border border-dashed border-[var(--brand-forest)]/40 bg-[var(--surface-elevated)] p-4 text-center">
          <p className="text-sm text-[var(--ink-walnut)]">
            Tempat ini masih ada di daftar Wishlist. Sudah sempat mampir?
          </p>
          <button
            type="button"
            onClick={() => onAddRevisit(place)}
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] px-5 py-2 text-sm font-semibold text-[var(--canvas-cream)]"
          >
            <Plus className="h-4 w-4" />
            Ubah Jadi Dicap
          </button>
        </section>
      )}

      {/* Visit History */}
      {place.visits.length > 1 && (
        <section className="mt-4">
          <h2 className="font-mono-meta mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--ink-walnut)]">
            Riwayat Kunjungan ({place.visits.length})
          </h2>
          <div className="space-y-2">
            {place.visits.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-linen)] bg-[var(--surface-parchment)] px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--ink-espresso)]">
                    {v.menuOrdered ?? "Kunjungan"}
                  </p>
                  <p className="font-mono-meta text-[11px] text-[var(--ink-walnut)]">
                    {formatLongDate(v.visitedAt)}
                  </p>
                </div>
                {v.rating !== null && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-espresso)]">
                    <Star className="h-3.5 w-3.5 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
                    {v.coffeeRating ?? v.rating} · {v.placeRating ?? v.rating}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Danger Zone: Delete Place */}
      <section className="mt-6 border-t border-dashed border-[var(--border-linen)] pt-4">
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--state-danger)]/30 bg-[var(--state-danger)]/5 text-xs font-semibold text-[var(--state-danger)]"
          >
            <Trash2 className="h-4 w-4" />
            Hapus Coffee Shop dari Paspor
          </button>
        ) : (
          <div className="rounded-2xl border border-[var(--state-danger)]/40 bg-[var(--state-danger)]/10 p-3.5">
            <p className="text-xs font-semibold text-[var(--state-danger)]">
              Yakin hapus “{place.name}” beserta semua riwayat &amp; fotonya?
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[40px] flex-1 rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--ink-espresso)]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="min-h-[40px] flex-1 rounded-xl bg-[var(--state-danger)] text-xs font-semibold text-white disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        )}
      </section>
    </article>
  );
}
