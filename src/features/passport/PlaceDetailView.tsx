import {
  ArrowLeft,
  Calendar,
  Coffee,
  ImageIcon,
  MapPin,
  Plus,
  Star,
} from "lucide-react";
import type { PlaceWithVisits } from "../../db/types";

interface PlaceDetailViewProps {
  place: PlaceWithVisits;
  onBack: () => void;
  onAddRevisit: (place: PlaceWithVisits) => void;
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
}: PlaceDetailViewProps) {
  const latest = place.latestVisit;
  const isWishlist = place.status === "wishlist";

  return (
    <article className="px-4 pt-4 pb-28">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm font-medium text-[var(--ink-primary)] active:scale-[0.98]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Paspor</span>
        </button>

        <span
          className={`font-mono-meta rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${
            isWishlist
              ? "border-[var(--accent-wishlist)]/40 bg-[var(--accent-wishlist)]/10 text-[var(--accent-wishlist)]"
              : "border-[var(--accent-visited)]/40 bg-[var(--accent-visited)]/10 text-[var(--accent-visited)]"
          }`}
        >
          {isWishlist ? "Wishlist" : `${place.visitCount}x Kunjungan`}
        </span>
      </div>

      {/* Place Header Card */}
      <header className="mt-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <h1 className="font-display text-2xl font-bold leading-tight text-[var(--ink-primary)]">
          {place.name}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-[var(--accent-visited)]" />
            {place.area}
          </span>
          <span className="font-mono-meta">
            {place.latitude.toFixed(4)}, {place.longitude.toFixed(4)}
          </span>
        </div>

        {place.averageRating !== null && (
          <div className="mt-3 flex items-center gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => {
              const filled = i < Math.round(place.averageRating ?? 0);
              return (
                <Star
                  key={i}
                  className={`h-4 w-4 ${
                    filled
                      ? "fill-[var(--accent-highlight)] text-[var(--accent-highlight)]"
                      : "text-[var(--border-hairline)]"
                  }`}
                />
              );
            })}
            <span className="font-mono-meta ml-1 text-xs font-semibold text-[var(--ink-primary)]">
              {place.averageRating.toFixed(1)} / 5.0
            </span>
          </div>
        )}
      </header>

      {/* 2-Slot Polaroid Photo Pair (Foto Kopi & Foto Interior) */}
      <section className="mt-4">
        <h2 className="font-mono-meta mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
          Memori Visual
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <figure className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2 shadow-sm">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-[var(--bg-surface)]">
              {latest?.coffeePhotoPath ? (
                <img
                  src={latest.coffeePhotoPath}
                  alt={`Foto kopi di ${place.name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 text-[var(--ink-secondary)]">
                  <Coffee className="h-6 w-6 opacity-60" />
                  <span className="text-[11px]">Belum ada foto</span>
                </div>
              )}
            </div>
            <figcaption className="font-mono-meta mt-2 text-center text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
              Foto Kopi
            </figcaption>
          </figure>

          <figure className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2 shadow-sm">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-[var(--bg-surface)]">
              {latest?.interiorPhotoPath ? (
                <img
                  src={latest.interiorPhotoPath}
                  alt={`Foto interior ${place.name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-1 text-[var(--ink-secondary)]">
                  <ImageIcon className="h-6 w-6 opacity-60" />
                  <span className="text-[11px]">Belum ada foto</span>
                </div>
              )}
            </div>
            <figcaption className="font-mono-meta mt-2 text-center text-[11px] uppercase tracking-wider text-[var(--ink-secondary)]">
              Foto Interior
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Latest Visit Details */}
      {latest ? (
        <section className="mt-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <div className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--border-hairline)] pb-2.5">
            <span className="text-xs font-semibold text-[var(--ink-primary)]">
              {latest.menuOrdered ?? "Kunjungan Tanpa Menu Tercatat"}
            </span>
            <span className="font-mono-meta inline-flex items-center gap-1 text-[11px] text-[var(--ink-secondary)]">
              <Calendar className="h-3 w-3" />
              {formatLongDate(latest.visitedAt)}
            </span>
          </div>

          {latest.notes && (
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-primary)]">
              “{latest.notes}”
            </p>
          )}

          {latest.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {latest.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="mt-4 rounded-2xl border border-dashed border-[var(--accent-wishlist)]/40 bg-[var(--bg-elevated)] p-4 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">
            Tempat ini masih ada di daftar Wishlist. Sudah sempat mampir?
          </p>
          <button
            type="button"
            onClick={() => onAddRevisit(place)}
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-visited)] px-4 py-2 text-sm font-semibold text-[var(--bg-canvas)]"
          >
            <Plus className="h-4 w-4" />
            Ubah Jadi Dicap
          </button>
        </section>
      )}

      {/* Visit History if > 1 */}
      {place.visits.length > 1 && (
        <section className="mt-4">
          <h2 className="font-mono-meta mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
            Riwayat Kunjungan ({place.visits.length})
          </h2>
          <div className="space-y-2">
            {place.visits.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--ink-primary)]">
                    {v.menuOrdered ?? "Kunjungan"}
                  </p>
                  <p className="font-mono-meta text-[11px] text-[var(--ink-secondary)]">
                    {formatLongDate(v.visitedAt)}
                  </p>
                </div>
                {v.rating !== null && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-primary)]">
                    <Star className="h-3.5 w-3.5 fill-[var(--accent-highlight)] text-[var(--accent-highlight)]" />
                    {v.rating}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
