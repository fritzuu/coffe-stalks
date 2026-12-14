import { Bookmark, Star } from "lucide-react";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";

interface StampCardProps {
  place: PlaceWithVisits;
  index: number;
  onSelect: (place: PlaceWithVisits) => void;
}

const ROTATIONS = ["-rotate-2", "rotate-1", "-rotate-1", "rotate-2"];

function formatShortDate(iso: string): string {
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

export function StampCard({ place, index, onSelect }: StampCardProps) {
  const isWishlist = place.status === "wishlist";
  const rotation = ROTATIONS[index % ROTATIONS.length] ?? "rotate-0";
  const stampDate = formatShortDate(place.latestVisit?.visitedAt ?? place.createdAt);
  const accentColor = isWishlist ? "var(--accent-wishlist)" : "var(--accent-visited)";

  return (
    <button
      type="button"
      onClick={() => onSelect(place)}
      className="group relative flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 text-left shadow-[0_2px_0_rgba(36,26,21,0.06)] transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-visited)] min-h-[188px]"
      aria-label={`Buka detail ${place.name}`}
    >
      {/* Top stamp graphic */}
      <div className="flex items-start justify-between gap-2">
        <div
          className={`relative flex h-16 w-16 shrink-0 items-center justify-center transition-transform group-hover:scale-105 ${rotation}`}
          style={{ color: accentColor }}
        >
          {place.stampStyle === "classic-round" && (
            <svg viewBox="0 0 80 80" className="h-16 w-16" aria-hidden="true">
              <circle
                cx="40"
                cy="40"
                r="36"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeDasharray="4 2"
              />
              <circle
                cx="40"
                cy="40"
                r="29"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <text
                x="40"
                y="37"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="currentColor"
                letterSpacing="1.2"
              >
                {isWishlist ? "WISHLIST" : "VISITED"}
              </text>
              <text
                x="40"
                y="50"
                textAnchor="middle"
                fontSize="8"
                fontFamily="monospace"
                fill="currentColor"
              >
                {stampDate}
              </text>
            </svg>
          )}

          {place.stampStyle === "double-rect" && (
            <svg viewBox="0 0 84 68" className="h-14 w-16" aria-hidden="true">
              <rect
                x="3"
                y="6"
                width="78"
                height="56"
                rx="6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <rect
                x="8"
                y="11"
                width="68"
                height="46"
                rx="3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <text
                x="42"
                y="31"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="currentColor"
                letterSpacing="1.1"
              >
                {isWishlist ? "TARGET" : "STAMPED"}
              </text>
              <text
                x="42"
                y="45"
                textAnchor="middle"
                fontSize="8"
                fontFamily="monospace"
                fill="currentColor"
              >
                {stampDate}
              </text>
            </svg>
          )}

          {place.stampStyle === "roastery-oval" && (
            <svg viewBox="0 0 88 68" className="h-14 w-16" aria-hidden="true">
              <ellipse
                cx="44"
                cy="34"
                rx="40"
                ry="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
              />
              <ellipse
                cx="44"
                cy="34"
                rx="33"
                ry="21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <text
                x="44"
                y="31"
                textAnchor="middle"
                fontSize="8"
                fontWeight="700"
                fill="currentColor"
                letterSpacing="1"
              >
                {isWishlist ? "NEXT STOP" : "ROASTERY"}
              </text>
              <text
                x="44"
                y="44"
                textAnchor="middle"
                fontSize="8"
                fontFamily="monospace"
                fill="currentColor"
              >
                {stampDate}
              </text>
            </svg>
          )}
        </div>

        {/* Visit count or wishlist pill */}
        {isWishlist ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-wishlist)]/30 bg-[var(--accent-wishlist)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--accent-wishlist)]">
            <Bookmark className="h-3 w-3" />
            Wishlist
          </span>
        ) : (
          <span className="font-mono-meta rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
            {place.visitCount}x cap
          </span>
        )}
      </div>

      {/* Optional mini photo memory strip for visited places */}
      {!isWishlist && place.latestVisit?.coffeePhotoPath && (
        <div className="mt-2.5 aspect-[16/9] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <ResolvedImage
            path={place.latestVisit.coffeePhotoPath}
            alt={`Foto kopi ${place.name}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            fallback={<div className="h-full w-full bg-[var(--bg-surface)]" />}
          />
        </div>
      )}

      {/* Place identity */}
      <div className="mt-3">
        <h3 className="font-display line-clamp-2 text-base font-semibold leading-snug text-[var(--ink-primary)]">
          {place.name}
        </h3>
        <p className="mt-1 line-clamp-1 text-xs text-[var(--ink-secondary)]">
          {place.area}
        </p>
      </div>

      {/* Footer rating / metadata */}
      <div className="mt-3 flex items-center justify-between border-t border-dashed border-[var(--border-hairline)] pt-2">
        <span className="font-mono-meta text-[11px] text-[var(--ink-secondary)]">
          {place.latitude.toFixed(2)}, {place.longitude.toFixed(2)}
        </span>
        {place.averageRating !== null ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-primary)]">
            <Star className="h-3.5 w-3.5 fill-[var(--accent-highlight)] text-[var(--accent-highlight)]" />
            {place.averageRating.toFixed(1)}
          </span>
        ) : (
          <span className="text-[11px] font-medium text-[var(--accent-wishlist)]">
            Belum dicap
          </span>
        )}
      </div>
    </button>
  );
}
