import { motion } from "framer-motion";
import { Bookmark, Star } from "lucide-react";
import type { PlaceWithVisits } from "../../db/types";
import { SPRING_STAMP, staggerItem } from "../../lib/motion";

interface StampCardProps {
  place: PlaceWithVisits;
  index: number;
  onSelect: (place: PlaceWithVisits) => void;
}

const ROTATIONS = [-3, 2, -2, 3];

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
  const angle = ROTATIONS[index % ROTATIONS.length] ?? 0;
  const stampDate = formatShortDate(place.latestVisit?.visitedAt ?? place.createdAt);
  const accentColor = isWishlist ? "var(--brand-forest)" : "var(--accent-terracotta)";

  return (
    <motion.button
      type="button"
      variants={staggerItem}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.96 }}
      transition={SPRING_STAMP}
      onClick={() => onSelect(place)}
      className="group relative flex min-h-[192px] flex-col justify-between rounded-[22px] border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-3.5 text-left editorial-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-terracotta)]"
      aria-label={`Buka detail ${place.name}`}
    >
      {/* Authentic Ink Stamp Graphic */}
      <div className="flex items-start justify-between gap-2">
        <motion.div
          initial={{ rotate: angle - 6, scale: 1.08 }}
          animate={{ rotate: angle, scale: 1 }}
          whileHover={{ rotate: 0, scale: 1.08 }}
          transition={SPRING_STAMP}
          className="relative flex h-16 w-16 shrink-0 items-center justify-center"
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
                strokeWidth="2.4"
                strokeDasharray="4 2.5"
              />
              <circle
                cx="40"
                cy="40"
                r="29"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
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
                fontSize="7.8"
                fontFamily="IBM Plex Mono, monospace"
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
                strokeWidth="2.4"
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
                fontSize="7.8"
                fontFamily="IBM Plex Mono, monospace"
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
                strokeWidth="2.3"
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
                fontSize="7.8"
                fontFamily="IBM Plex Mono, monospace"
                fill="currentColor"
              >
                {stampDate}
              </text>
            </svg>
          )}
        </motion.div>

        {isWishlist ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-forest)]/30 bg-[var(--brand-forest)]/8 px-2 py-0.5 text-[10px] font-semibold text-[var(--brand-forest)]">
            <Bookmark className="h-2.5 w-2.5" />
            Target
          </span>
        ) : (
          <span className="font-mono-meta rounded-full bg-[var(--surface-parchment)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-walnut)]">
            {place.visitCount}x
          </span>
        )}
      </div>

      {/* Place identity */}
      <div className="mt-3">
        <h3 className="font-display line-clamp-2 text-base font-bold leading-snug text-[var(--ink-espresso)]">
          {place.name}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--ink-walnut)]">
          {place.area}
        </p>
      </div>

      {/* Footer rating / metadata */}
      <div className="mt-3 flex items-center justify-between border-t border-dashed border-[var(--border-linen)] pt-2">
        <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
          {place.latitude.toFixed(2)}, {place.longitude.toFixed(2)}
        </span>
        {place.averageRating !== null ? (
          <span className="font-mono-meta inline-flex items-center gap-0.5 text-xs font-bold text-[var(--ink-espresso)]">
            <Star className="h-3 w-3 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
            {place.averageRating.toFixed(1)}
          </span>
        ) : (
          <span className="text-[10px] font-semibold text-[var(--brand-forest)]">
            Belum dicap
          </span>
        )}
      </div>
    </motion.button>
  );
}
