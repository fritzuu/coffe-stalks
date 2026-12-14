import {
  ArrowLeft,
  ArrowRight,
  Coffee,
  ExternalLink,
  Plus,
  RotateCcw,
  Share2,
  Star,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";

interface BookAlbumViewProps {
  places: PlaceWithVisits[];
  onSelectPlace: (place: PlaceWithVisits) => void;
  onOpenShareCard: (place: PlaceWithVisits) => void;
  onOpenCapture: () => void;
}

type CoverThemeKey = "forest" | "espresso" | "terracotta" | "kraft";

const COVER_THEMES: Record<
  CoverThemeKey,
  { label: string; bg: string; fg: string; sub: string; border: string }
> = {
  forest: {
    label: "Roastery Forest",
    bg: "#1E3F32",
    fg: "#FAF2DF",
    sub: "#C8D6CD",
    border: "rgba(250, 242, 223, 0.25)",
  },
  espresso: {
    label: "Espresso Leather",
    bg: "#2A1E19",
    fg: "#F2DFC1",
    sub: "#C7B5A5",
    border: "rgba(242, 223, 193, 0.24)",
  },
  terracotta: {
    label: "Terracotta Linen",
    bg: "#8F3B2E",
    fg: "#FAF2DF",
    sub: "#F0D5C8",
    border: "rgba(250, 242, 223, 0.26)",
  },
  kraft: {
    label: "Warm Kraft",
    bg: "#D2BC9A",
    fg: "#211713",
    sub: "#524136",
    border: "rgba(33, 23, 19, 0.22)",
  },
};

const STORAGE_KEY = "coffestalks_album_cover_theme";

function loadInitialTheme(): CoverThemeKey {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as CoverThemeKey | null;
    if (saved && saved in COVER_THEMES) return saved;
  } catch {
    // ignore storage errors
  }
  return "forest";
}

function formatStampDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "2026";
  return d
    .toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
    })
    .toUpperCase();
}

function formatPriceShort(priceIdr: number | null | undefined): string {
  if (!priceIdr || priceIdr <= 0) return "—";
  return `${Math.round(priceIdr / 1000)}k`;
}

export function BookAlbumView({
  places,
  onSelectPlace,
  onOpenShareCard,
  onOpenCapture,
}: BookAlbumViewProps) {
  const [coverTheme, setCoverTheme] = useState<CoverThemeKey>(loadInitialTheme);
  // 0 = sampul tertutup; 1..places.length = halaman kedai; places.length+1 = lembar stempel; totalLeaves = selesai
  const [current, setCurrent] = useState(0);
  const [swappedMap, setSwappedMap] = useState<Record<string, boolean>>({});
  const swipeStartX = useRef<number | null>(null);

  const theme = COVER_THEMES[coverTheme];

  const visitedPlaces = useMemo(
    () => places.filter((p) => p.status === "visited"),
    [places]
  );

  const coverHighlight = useMemo(() => {
    return (
      visitedPlaces.find((p) => p.latestVisit?.coffeePhotoPath) ??
      visitedPlaces[0] ??
      places[0] ??
      null
    );
  }, [visitedPlaces, places]);

  // Total leaves = 1 (cover) + Math.max(1, places.length) (place pages or 1 blank welcome leaf) + 1 (stamps sheet)
  const placeLeafCount = Math.max(1, places.length);
  const totalLeaves = 1 + placeLeafCount + 1;
  const maxStep = totalLeaves;

  const activePlace: PlaceWithVisits | null =
    current >= 1 && current <= places.length ? places[current - 1] ?? null : null;

  const handleSelectTheme = (key: CoverThemeKey) => {
    setCoverTheme(key);
    try {
      localStorage.setItem(STORAGE_KEY, key);
    } catch {
      // ignore
    }
  };

  const flipNext = () => {
    setCurrent((prev) => Math.min(maxStep, prev + 1));
  };

  const flipPrev = () => {
    setCurrent((prev) => Math.max(0, prev - 1));
  };

  const handleLeafTap = (leafIndex: number) => {
    if (leafIndex < current) {
      flipPrev();
    } else {
      flipNext();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartX.current === null) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (dx < -45) flipNext();
    else if (dx > 45) flipPrev();
  };

  const togglePhotoForPlace = (e: React.MouseEvent, placeId: string) => {
    e.stopPropagation();
    setSwappedMap((prev) => ({ ...prev, [placeId]: !prev[placeId] }));
  };

  const statusText =
    current === 0
      ? "SAMPUL · TERTUTUP"
      : current === maxStep
        ? "SAMPUL BELAKANG"
        : current === totalLeaves - 1
          ? "TERBUKA · LEMBAR STEMPEL"
          : places.length === 0
            ? "TERBUKA · HALAMAN KOSONG"
            : `TERBUKA · HAL. ${String(current).padStart(2, "0")} / ${String(
                places.length + 1
              ).padStart(2, "0")}`;

  const centerIndicator =
    current === 0
      ? "Ketuk buku untuk membuka"
      : current === maxStep
        ? "Akhir Volume 01"
        : current === totalLeaves - 1
          ? `Lembar Stempel (${visitedPlaces.length} cap)`
          : places.length === 0
            ? "Belum ada catatan"
            : `Hal. ${current} dari ${places.length + 1}`;

  return (
    <section
      aria-label="Album Buku CoffeStalks"
      className="flex min-h-[calc(100dvh-20px)] flex-col justify-between px-4 pt-5 pb-28"
    >
      {/* Top Bar: Title + Cover Material Swatches */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-bold tracking-tight text-[var(--ink-espresso)]">
            Album Kopi
          </h1>
          <p className="font-mono-meta mt-0.5 text-[10px] tracking-[0.12em] text-[var(--ink-walnut)]">
            {statusText}
          </p>
        </div>

        <div
          className="flex items-center gap-1.5 rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)]/90 px-2 py-1.5 shadow-sm"
          role="group"
          aria-label="Pilih warna sampul buku"
        >
          {(Object.keys(COVER_THEMES) as CoverThemeKey[]).map((key) => {
            const swatch = COVER_THEMES[key];
            const active = coverTheme === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectTheme(key)}
                aria-label={`Sampul ${swatch.label}`}
                title={swatch.label}
                className={`h-4 w-4 rounded-full border-2 transition-transform ${
                  active
                    ? "scale-115 border-[var(--accent-terracotta)]"
                    : "border-transparent"
                }`}
                style={{ backgroundColor: swatch.bg }}
              />
            );
          })}
        </div>
      </header>

      {/* Single-Page 3D Physical Book Stage */}
      <div
        className="album-stage relative my-3 flex flex-1 items-center justify-center overflow-hidden py-3"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <div
          className={`album-book relative h-[476px] w-[306px] select-none ${
            current > 0 ? "translate-x-2" : ""
          }`}
        >
          {/* Solid Hardcover Back Board */}
          <div
            className="absolute inset-0 rounded-l-lg rounded-r-[20px] transition-colors duration-300"
            style={{
              backgroundColor: theme.bg,
              boxShadow:
                "0 26px 46px -14px rgba(33, 23, 19, 0.45), 9px 5px 0 -2px #f6efe2, 10px 5px 0 -1px #cbbca4",
            }}
          />

          {/* Stacked Paper Edges on Right */}
          <div
            aria-hidden="true"
            className="album-page-edges pointer-events-none absolute top-[7px] -right-[10px] bottom-[7px] w-[11px] rounded-r-[5px] border border-l-0 border-[#c9b99f]"
          />

          {/* LAST LEAF: STAMP SHEET */}
          {(() => {
            const stampLeafIdx = totalLeaves - 1;
            const isFlipped = stampLeafIdx < current;
            return (
              <article
                onClick={() => handleLeafTap(stampLeafIdx)}
                style={{
                  zIndex: isFlipped ? stampLeafIdx + 1 : totalLeaves - stampLeafIdx,
                }}
                className={`album-leaf absolute top-1 right-1 bottom-1 left-0 cursor-pointer ${
                  isFlipped ? "is-flipped" : ""
                }`}
              >
                {/* Front: Passport Stamp Sheet */}
                <div className="album-face album-stamps-bg absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-md rounded-r-[18px] border border-l-0 border-[var(--border-linen)] p-5 pl-6 shadow-sm">
                  <div>
                    <div className="font-mono-meta flex items-center justify-between text-[10px] tracking-[0.08em] text-[var(--ink-walnut)]">
                      <span>LAMPIRAN PASPOR</span>
                      <span>HAL. {String(places.length + 1).padStart(2, "0")}</span>
                    </div>
                    <p className="font-display mt-2.5 text-xl font-bold text-[var(--ink-espresso)]">
                      Lembar Stempel
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--ink-walnut)]">
                      Cap tinta kedai yang sudah kamu singgahi.
                    </p>
                  </div>

                  {visitedPlaces.length === 0 ? (
                    <div className="my-auto text-center">
                      <p className="font-editorial-italic text-lg text-[var(--ink-walnut)]">
                        Belum ada cap tinta di paspor ini.
                      </p>
                    </div>
                  ) : (
                    <div className="my-auto grid grid-cols-2 items-center justify-items-center gap-3 py-2">
                      {visitedPlaces.slice(0, 6).map((place, idx) => {
                        const color =
                          idx % 3 === 0
                            ? "var(--accent-terracotta)"
                            : idx % 3 === 1
                              ? "var(--brand-forest)"
                              : "#8A5A1A";
                        const rot = idx % 2 === 0 ? "-6deg" : "5deg";
                        const shortName =
                          place.name.length > 13
                            ? `${place.name.slice(0, 12)}…`
                            : place.name;
                        const dateStr = formatStampDate(
                          place.latestVisit?.visitedAt ?? place.createdAt
                        );

                        return (
                          <div
                            key={place.id}
                            style={{ color, transform: `rotate(${rot})` }}
                            className="flex flex-col items-center"
                          >
                            {place.stampStyle === "double-rect" ? (
                              <svg viewBox="0 0 118 86" className="h-20 w-28">
                                <rect
                                  x="5"
                                  y="7"
                                  width="108"
                                  height="72"
                                  rx="7"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.4"
                                />
                                <rect
                                  x="12"
                                  y="14"
                                  width="94"
                                  height="58"
                                  rx="4"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.2"
                                  strokeDasharray="4 2"
                                />
                                <text
                                  x="59"
                                  y="40"
                                  textAnchor="middle"
                                  fontSize="9.5"
                                  fontWeight="700"
                                  fill="currentColor"
                                >
                                  {shortName.toUpperCase()}
                                </text>
                                <text
                                  x="59"
                                  y="56"
                                  textAnchor="middle"
                                  fontSize="8.5"
                                  fontFamily="IBM Plex Mono, monospace"
                                  fill="currentColor"
                                >
                                  {dateStr}
                                </text>
                              </svg>
                            ) : (
                              <svg viewBox="0 0 104 104" className="h-22 w-22">
                                <circle
                                  cx="52"
                                  cy="52"
                                  r="45"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.4"
                                  strokeDasharray="5 3"
                                />
                                <circle
                                  cx="52"
                                  cy="52"
                                  r="35"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="1.2"
                                />
                                <text
                                  x="52"
                                  y="48"
                                  textAnchor="middle"
                                  fontSize="8.5"
                                  fontWeight="700"
                                  fill="currentColor"
                                >
                                  {shortName.toUpperCase()}
                                </text>
                                <text
                                  x="52"
                                  y="62"
                                  textAnchor="middle"
                                  fontSize="8"
                                  fontFamily="IBM Plex Mono, monospace"
                                  fill="currentColor"
                                >
                                  {dateStr}
                                </text>
                              </svg>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="font-mono-meta flex items-center justify-between text-[10px] text-[var(--ink-walnut)]">
                    <span>AKHIR VOLUME 01</span>
                    <span>{visitedPlaces.length} CAP</span>
                  </div>
                </div>

                {/* Back: Colophon */}
                <div className="album-face album-face-back absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-[18px] rounded-r-md border border-[var(--border-linen)] bg-[#f1e7d6] p-6 shadow-inner">
                  <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                    KOLOFON
                  </span>
                  <div className="text-center">
                    <p className="font-display text-lg font-bold text-[var(--ink-espresso)]">
                      CoffeStalks
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--ink-walnut)]">
                      Dicatat perlahan, satu cangkir setiap perjalanan.
                    </p>
                  </div>
                  <span className="font-mono-meta text-right text-[10px] text-[var(--ink-walnut)]">
                    VOL. 01 · 2026
                  </span>
                </div>
              </article>
            );
          })()}

          {/* MIDDLE LEAVES: PLACE PAGES (OR 1 WELCOME BLANK PAGE) */}
          {places.length === 0 ? (
            (() => {
              const leafIdx = 1;
              const isFlipped = leafIdx < current;
              return (
                <article
                  onClick={() => handleLeafTap(leafIdx)}
                  style={{ zIndex: isFlipped ? leafIdx + 1 : totalLeaves - leafIdx }}
                  className={`album-leaf absolute top-1 right-1 bottom-1 left-0 cursor-pointer ${
                    isFlipped ? "is-flipped" : ""
                  }`}
                >
                  <div className="album-face album-paper-front absolute inset-0 flex flex-col items-center justify-center rounded-l-md rounded-r-[18px] border border-l-0 border-[var(--border-linen)] p-6 pl-7 text-center">
                    <Coffee className="h-9 w-9 text-[var(--accent-terracotta)]" />
                    <p className="font-display mt-3 text-xl font-bold text-[var(--ink-espresso)]">
                      Halaman Pertama Menunggumu
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-walnut)]">
                      Catat coffee shop pertamamu, nanti foto polaroid dan stempel tintanya
                      langsung terpasang di buku ini.
                    </p>
                  </div>
                  <div className="album-face album-face-back absolute inset-0 rounded-l-[18px] rounded-r-md border border-[var(--border-linen)] bg-[#f1e7d6]" />
                </article>
              );
            })()
          ) : (
            [...places].reverse().map((place) => {
              const placeIndex = places.findIndex((p) => p.id === place.id);
              const leafIdx = placeIndex + 1;
              const isFlipped = leafIdx < current;
              const latest = place.latestVisit;
              const isWishlist = place.status === "wishlist";
              const hasTwoPhotos = Boolean(
                latest?.coffeePhotoPath && latest?.interiorPhotoPath
              );
              const isSwapped = Boolean(swappedMap[place.id]);
              const photoPath = isSwapped
                ? latest?.interiorPhotoPath ?? latest?.coffeePhotoPath
                : latest?.coffeePhotoPath ?? latest?.interiorPhotoPath;
              const stampColor = isWishlist
                ? "var(--brand-forest)"
                : "var(--accent-terracotta)";
              const stampDate = formatStampDate(latest?.visitedAt ?? place.createdAt);
              const primaryTag =
                latest?.flavorNotes[0] ??
                latest?.tags[0] ??
                latest?.brewMethod ??
                (isWishlist ? "Target Wishlist" : "Dicap");

              return (
                <article
                  key={place.id}
                  onClick={() => handleLeafTap(leafIdx)}
                  style={{
                    zIndex: isFlipped ? leafIdx + 1 : totalLeaves - leafIdx,
                  }}
                  className={`album-leaf absolute top-1 right-1 bottom-1 left-0 cursor-pointer ${
                    isFlipped ? "is-flipped" : ""
                  }`}
                >
                  {/* Front: Mounted Polaroid + Tasting Note */}
                  <div className="album-face album-paper-front absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-md rounded-r-[18px] border border-l-0 border-[var(--border-linen)] p-4 pl-6 shadow-sm">
                    <div className="font-mono-meta flex items-center justify-between text-[10px] tracking-[0.08em] text-[var(--ink-walnut)]">
                      <span className="truncate pr-2">
                        {place.area.split(",").pop()?.trim().toUpperCase() || "SPOT"}
                      </span>
                      <span className="shrink-0">
                        HAL. {String(leafIdx).padStart(2, "0")}
                      </span>
                    </div>

                    {/* Mounted Polaroid Frame */}
                    <div
                      className={`relative mt-2 rounded-xl border border-[var(--border-linen)] bg-[#fffdf9] p-2 pb-2.5 shadow-[0_10px_20px_-10px_rgba(33,23,19,0.28)] ${
                        placeIndex % 2 === 0 ? "-rotate-[0.8deg]" : "rotate-[0.7deg]"
                      }`}
                    >
                      {/* Washi Tape */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-4 w-18 -translate-x-1/2 -rotate-2 bg-[#c98a3a]/35"
                      />

                      {/* Organic Ink Stamp */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-3 -right-2 z-10 rotate-10"
                        style={{ color: stampColor }}
                      >
                        <svg viewBox="0 0 76 76" className="h-14 w-14">
                          <circle
                            cx="38"
                            cy="38"
                            r="33"
                            fill="rgba(250,245,235,0.9)"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeDasharray="4 2"
                          />
                          <text
                            x="38"
                            y="36"
                            textAnchor="middle"
                            fontFamily="IBM Plex Mono, monospace"
                            fontSize="7.5"
                            fontWeight="700"
                            fill="currentColor"
                          >
                            {isWishlist ? "WISHLIST" : "VISITED"}
                          </text>
                          <text
                            x="38"
                            y="47"
                            textAnchor="middle"
                            fontFamily="IBM Plex Mono, monospace"
                            fontSize="7"
                            fill="currentColor"
                          >
                            {stampDate}
                          </text>
                        </svg>
                      </div>

                      <div
                        onClick={
                          hasTwoPhotos
                            ? (e) => togglePhotoForPlace(e, place.id)
                            : undefined
                        }
                        className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-[var(--surface-parchment)]"
                      >
                        <ResolvedImage
                          path={photoPath}
                          alt={place.name}
                          className="h-full w-full object-cover"
                          fallback={
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[var(--ink-walnut)]">
                              <Coffee className="h-7 w-7 opacity-60" />
                              <span className="font-editorial-italic text-base">
                                {isWishlist ? "Target kunjungan" : "Tanpa foto"}
                              </span>
                            </div>
                          }
                        />
                      </div>

                      <div className="mt-1.5 flex items-baseline justify-between gap-2 px-0.5">
                        <p className="font-editorial-italic truncate text-base leading-tight text-[var(--ink-espresso)]">
                          {latest?.menuOrdered ?? (isWishlist ? "Daftar incaran" : place.name)}
                        </p>
                        {hasTwoPhotos && (
                          <span className="font-mono-meta shrink-0 text-[9px] text-[var(--brand-forest)] underline underline-offset-2">
                            {isSwapped ? "Kopi" : "Ruang"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Place Heading & Dashed Rating Ledger */}
                    <div className="mt-2">
                      <p className="font-display truncate text-lg font-bold leading-tight text-[var(--ink-espresso)]">
                        {place.name}
                      </p>
                      <p className="truncate text-[11px] text-[var(--ink-walnut)]">
                        {place.area}
                      </p>

                      <div className="font-mono-meta mt-2 flex items-center justify-between border-y border-dashed border-[var(--border-linen)] py-1.5 text-[10px]">
                        <div>
                          <span className="text-[var(--ink-walnut)]">KOPI</span>
                          <p className="flex items-center gap-0.5 text-xs font-bold text-[var(--ink-espresso)]">
                            <Star className="h-3 w-3 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
                            {place.averageCoffeeRating?.toFixed(1) ?? "—"}
                          </p>
                        </div>
                        <div>
                          <span className="text-[var(--ink-walnut)]">TEMPAT</span>
                          <p className="flex items-center gap-0.5 text-xs font-bold text-[var(--ink-espresso)]">
                            <Star className="h-3 w-3 fill-[var(--brand-forest)] text-[var(--brand-forest)]" />
                            {place.averagePlaceRating?.toFixed(1) ?? "—"}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-[var(--ink-walnut)]">HARGA</span>
                          <p className="text-xs font-bold text-[var(--ink-espresso)]">
                            {formatPriceShort(latest?.priceIdr)}
                          </p>
                        </div>
                      </div>

                      <p className="mt-2 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--ink-espresso)]">
                        {latest?.notes
                          ? `“${latest.notes}”`
                          : isWishlist
                            ? "Masuk daftar incaran untuk kunjungan berikutnya."
                            : "Tersimpan rapi dalam koleksi CoffeStalks."}
                      </p>
                    </div>

                    <div className="mt-1 flex items-center justify-between pt-1">
                      <span className="rounded-md bg-[var(--brand-forest)]/12 px-2 py-0.5 text-[10px] font-bold text-[var(--brand-forest)]">
                        {primaryTag}
                      </span>
                      <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                        Ketuk balik →
                      </span>
                    </div>
                  </div>

                  {/* Back of Paper Sheet */}
                  <div className="album-face album-face-back absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-[18px] rounded-r-md border border-[var(--border-linen)] bg-[#f1e7d6] p-6 shadow-inner">
                    <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                      ARSIP HAL. {String(leafIdx).padStart(2, "0")}
                    </span>
                    <div>
                      <p className="font-editorial-italic text-xl leading-snug text-[var(--ink-walnut)]">
                        {latest?.brewMethod
                          ? `Seduhan: ${latest.brewMethod}`
                          : place.name}
                      </p>
                      {latest && latest.flavorNotes.length > 0 && (
                        <p className="mt-2 text-xs text-[var(--ink-walnut)]">
                          Rasa: {latest.flavorNotes.join(" · ")}
                        </p>
                      )}
                    </div>
                    <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                      ← Ketuk untuk mundur
                    </span>
                  </div>
                </article>
              );
            })
          )}

          {/* LEAF 0 (TOP): HARDCOVER */}
          {(() => {
            const isFlipped = 0 < current;
            return (
              <article
                onClick={() => handleLeafTap(0)}
                style={{ zIndex: isFlipped ? 1 : totalLeaves }}
                className={`album-leaf absolute inset-0 cursor-pointer ${
                  isFlipped ? "is-flipped" : ""
                }`}
              >
                {/* Cover Front */}
                <div
                  className="album-face album-cloth-weave absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-lg rounded-r-[20px] p-5 pl-7 transition-colors duration-300"
                  style={{
                    backgroundColor: theme.bg,
                    color: theme.fg,
                    boxShadow:
                      "inset 1px 1px 0 rgba(255,255,255,0.16), 4px 10px 24px rgba(33,23,19,0.25)",
                  }}
                >
                  {/* Spine Groove */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-5"
                    style={{
                      background:
                        "linear-gradient(90deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0.14) 68%, rgba(255,255,255,0.12) 84%, transparent 100%)",
                    }}
                  />
                  {/* Elastic Closure Strap */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-5 w-2.5"
                    style={{
                      background:
                        "linear-gradient(90deg, rgba(0,0,0,0.28), rgba(255,255,255,0.06) 40%, rgba(0,0,0,0.3))",
                      boxShadow: "-2px 0 6px rgba(0,0,0,0.22)",
                    }}
                  />

                  <div className="relative z-10 pr-4">
                    <p
                      className="font-mono-meta text-[10px] tracking-[0.16em]"
                      style={{ color: theme.sub }}
                    >
                      TRAVELER&apos;S COFFEE ALBUM
                    </p>
                    <p className="font-display mt-1.5 text-3xl font-bold leading-none">
                      CoffeStalks
                    </p>
                    <p
                      className="font-editorial-italic mt-1 text-lg"
                      style={{ color: theme.sub }}
                    >
                      Vol. 01 — Jejak Kopi 2026
                    </p>
                  </div>

                  {/* Die-Cut Photo Window */}
                  <div
                    className="relative z-10 mr-4 my-2 aspect-[4/3] overflow-hidden rounded-xl border-2 shadow-inner"
                    style={{ borderColor: theme.border }}
                  >
                    <ResolvedImage
                      path={coverHighlight?.latestVisit?.coffeePhotoPath}
                      alt={coverHighlight?.name ?? "CoffeStalks Cover"}
                      className="h-full w-full object-cover"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center bg-black/20">
                          <Coffee className="h-9 w-9 opacity-70" />
                        </div>
                      }
                    />
                    {coverHighlight && (
                      <span className="font-editorial-italic absolute bottom-2 left-2 rounded-md bg-[#faf5eb]/92 px-2.5 py-0.5 text-sm text-[var(--ink-espresso)] shadow">
                        {coverHighlight.name}
                      </span>
                    )}
                  </div>

                  <div
                    className="font-mono-meta relative z-10 mr-4 flex items-center justify-between border-t pt-2.5 text-[11px]"
                    style={{ borderColor: theme.border, color: theme.sub }}
                  >
                    <span>{places.length} Kedai</span>
                    <span>{visitedPlaces.length} Cap</span>
                  </div>
                </div>

                {/* Inside Front Cover: Ex Libris */}
                <div className="album-face album-face-back absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-[20px] rounded-r-lg border border-[var(--border-linen)] bg-[#e8dcc7] p-6">
                  <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                    EX LIBRIS
                  </span>
                  <div className="rounded-xl border border-dashed border-[var(--ink-walnut)]/60 p-4 text-center">
                    <p className="font-display text-sm font-bold text-[var(--ink-espresso)]">
                      Album Kopi Pribadi
                    </p>
                    <p className="font-editorial-italic mt-1 text-2xl text-[var(--accent-terracotta)]">
                      CoffeStalks
                    </p>
                    <p className="font-mono-meta mt-2 text-[10px] text-[var(--ink-walnut)]">
                      EDISI 2026
                    </p>
                  </div>
                  <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                    ← Ketuk untuk tutup sampul
                  </span>
                </div>
              </article>
            );
          })()}
        </div>
      </div>

      {/* Quick Contextual Actions for Currently Open Page */}
      <div className="space-y-2.5">
        {activePlace ? (
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => onSelectPlace(activePlace)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-espresso)] shadow-xs"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[var(--brand-forest)]" />
              <span>Detail Lengkap</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenShareCard(activePlace)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--brand-forest)] px-3.5 text-xs font-semibold text-[var(--canvas-cream)] shadow-xs"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Kartu Share</span>
            </button>
          </div>
        ) : places.length === 0 && current > 0 ? (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onOpenCapture}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--accent-terracotta)] px-4 text-xs font-semibold text-[var(--canvas-cream)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Catat Kedai Pertama</span>
            </button>
          </div>
        ) : null}

        {/* Tactile Book Controls */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={current === 0}
            onClick={flipPrev}
            className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-espresso)] shadow-xs disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Mundur</span>
          </button>

          <p className="font-mono-meta text-center text-[11px] text-[var(--ink-walnut)]">
            {centerIndicator}
          </p>

          {current === maxStep ? (
            <button
              type="button"
              onClick={() => setCurrent(0)}
              className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-[var(--ink-espresso)] px-3.5 text-xs font-semibold text-[var(--canvas-cream)] shadow-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Tutup</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={flipNext}
              className="inline-flex min-h-[42px] items-center gap-1 rounded-xl bg-[var(--ink-espresso)] px-3.5 text-xs font-semibold text-[var(--canvas-cream)] shadow-xs"
            >
              <span>{current === 0 ? "Buka" : "Balik"}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
