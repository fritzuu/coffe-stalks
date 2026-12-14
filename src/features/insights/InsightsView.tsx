import { motion } from "framer-motion";
import { Award, Coffee, Compass, MapPin, Sparkles, Star, Wallet } from "lucide-react";
import { useMemo } from "react";
import watermarkUrl from "../../assets/vectors/watermark-pattern.svg";
import { ResolvedImage } from "../../components/ResolvedImage";
import type { PlaceWithVisits } from "../../db/types";
import { EASE_EDITORIAL, staggerContainer, staggerItem } from "../../lib/motion";

interface InsightsViewProps {
  places: PlaceWithVisits[];
  onSelectPlace: (place: PlaceWithVisits) => void;
}

function formatRupiah(amount: number): string {
  if (amount <= 0) return "Rp 0";
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function InsightsView({ places, onSelectPlace }: InsightsViewProps) {
  const analytics = useMemo(() => {
    const visitedPlaces = places.filter((p) => p.status === "visited");
    const allVisits = visitedPlaces.flatMap((p) => p.visits);

    const brewCounts = new Map<string, number>();
    const flavorCounts = new Map<string, number>();
    const cityCounts = new Map<string, number>();

    let totalSpend = 0;
    let pricedVisits = 0;

    for (const p of visitedPlaces) {
      const city = p.area.split(",").pop()?.trim() || p.area;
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

    const topBrews = Array.from(brewCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const topFlavors = Array.from(flavorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
    const cities = Array.from(cityCounts.entries()).sort((a, b) => b[1] - a[1]);

    const topSpots = [...visitedPlaces]
      .filter((p) => p.averageRating !== null)
      .sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0))
      .slice(0, 3);

    const dominantBrew = topBrews[0]?.[0] ?? "Explorer";
    const dominantFlavor = topFlavors[0]?.[0] ?? "Balanced";

    let personaTitle = "Roastery Nomad";
    let personaDesc = "Penjelajah rasa yang selalu penasaran dengan sudut kedai baru.";
    if (dominantBrew.includes("V60") || dominantBrew.includes("Manual")) {
      personaTitle = "Slow Bar Connoisseur";
      personaDesc = `Cenderung menyukai seduhan manual bernuansa ${dominantFlavor.toLowerCase()} dengan suasana tenang.`;
    } else if (dominantBrew.includes("Latte") || dominantBrew.includes("Espresso")) {
      personaTitle = "Espresso Craft Loyalist";
      personaDesc = `Penikmat keseimbangan body espresso dan karakter ${dominantFlavor.toLowerCase()} di tiap kedai.`;
    }

    return {
      visitedCount: visitedPlaces.length,
      totalVisits: allVisits.length,
      totalSpend,
      avgPrice: pricedVisits > 0 ? Math.round(totalSpend / pricedVisits) : 0,
      topBrews,
      topFlavors,
      cities,
      topSpots,
      personaTitle,
      personaDesc,
    };
  }, [places]);

  const maxFlavorCount = analytics.topFlavors[0]?.[1] ?? 1;

  return (
    <section className="px-4 pt-5 pb-32">
      <header>
        <p className="font-editorial-italic text-base text-[var(--ink-walnut)]">
          Profil selera &amp; perjalanan kopimu
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[var(--ink-espresso)]">
          Coffee DNA
        </h1>
      </header>

      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="mt-4 space-y-4"
      >
        {/* Persona Editorial Card */}
        <motion.div
          variants={staggerItem}
          className="relative overflow-hidden rounded-[26px] bg-[var(--brand-forest)] p-5 text-[var(--canvas-cream)] shadow-[0_18px_36px_-14px_rgba(30,63,50,0.45)]"
          style={{
            backgroundImage: `url("${watermarkUrl}")`,
            backgroundSize: "190px 190px",
          }}
        >
          <div className="relative z-10">
            <span className="font-mono-meta inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F5DDB6]">
              <Sparkles className="h-3 w-3 text-[var(--accent-crema)]" />
              TASTE ARCHETYPE
            </span>
            <h2 className="font-display mt-3 text-2xl font-bold leading-tight">
              {analytics.personaTitle}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#D7E4DC]">
              {analytics.personaDesc}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <div className="flex items-center gap-1.5 text-[#D7E4DC]">
                  <Wallet className="h-3.5 w-3.5 text-[var(--accent-crema)]" />
                  <span className="font-mono-meta text-[10px] uppercase">Total Kopi</span>
                </div>
                <p className="font-mono-meta mt-1 text-base font-bold text-white">
                  {formatRupiah(analytics.totalSpend)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-xs">
                <div className="flex items-center gap-1.5 text-[#D7E4DC]">
                  <Coffee className="h-3.5 w-3.5 text-[var(--accent-crema)]" />
                  <span className="font-mono-meta text-[10px] uppercase">Rata-Rata / Cup</span>
                </div>
                <p className="font-mono-meta mt-1 text-base font-bold text-[#F5DDB6]">
                  {formatRupiah(analytics.avgPrice)}
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Flavor Notes Distribution */}
        <motion.div
          variants={staggerItem}
          className="rounded-[24px] border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-4 editorial-shadow"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[var(--ink-espresso)]">
              Spektrum Rasa
            </h3>
            <span className="font-mono-meta text-[10px] uppercase tracking-wider text-[var(--ink-walnut)]">
              Flavor Notes
            </span>
          </div>

          {analytics.topFlavors.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--ink-walnut)]">
              Tambahkan flavor notes saat mencatat kunjungan agar profil rasamu muncul di sini.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {analytics.topFlavors.map(([flavor, count], idx) => {
                const widthPct = Math.max(18, Math.round((count / maxFlavorCount) * 100));
                return (
                  <div key={flavor} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink-espresso)]">
                        {flavor}
                      </span>
                      <span className="font-mono-meta text-[11px] text-[var(--ink-walnut)]">
                        {count}x
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-parchment)]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${widthPct}%` }}
                        transition={{
                          duration: 0.65,
                          delay: 0.1 + idx * 0.08,
                          ease: EASE_EDITORIAL,
                        }}
                        className="h-full rounded-full"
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
        </motion.div>

        {/* Top Rated Coffee Shops */}
        <motion.div
          variants={staggerItem}
          className="rounded-[24px] border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-4 editorial-shadow"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[var(--ink-espresso)]">
              Spot Paling Berkesan
            </h3>
            <Award className="h-4 w-4 text-[var(--accent-crema)]" />
          </div>

          {analytics.topSpots.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--ink-walnut)]">
              Belum ada kedai yang dinilai.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {analytics.topSpots.map((place, idx) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => onSelectPlace(place)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border-linen)]/70 bg-[var(--canvas-cream)] p-2 text-left transition-transform active:scale-[0.98]"
                >
                  <span className="font-mono-meta flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--brand-forest)] text-xs font-bold text-[var(--canvas-cream)]">
                    {idx + 1}
                  </span>
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[var(--surface-parchment)]">
                    <ResolvedImage
                      path={place.latestVisit?.coffeePhotoPath}
                      alt={place.name}
                      className="h-full w-full object-cover"
                      fallback={
                        <div className="flex h-full w-full items-center justify-center text-[var(--ink-walnut)]">
                          <Coffee className="h-4 w-4" />
                        </div>
                      }
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display truncate text-sm font-bold text-[var(--ink-espresso)]">
                      {place.name}
                    </p>
                    <p className="truncate text-[11px] text-[var(--ink-walnut)]">
                      {place.area}
                    </p>
                  </div>
                  <span className="font-mono-meta inline-flex items-center gap-1 rounded-full bg-[var(--surface-elevated)] px-2.5 py-1 text-xs font-bold text-[var(--ink-espresso)]">
                    <Star className="h-3 w-3 fill-[var(--accent-crema)] text-[var(--accent-crema)]" />
                    {place.averageRating?.toFixed(1)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </motion.div>

        {/* Cities Conquered */}
        <motion.div
          variants={staggerItem}
          className="rounded-[24px] border border-[var(--border-linen)] bg-[var(--surface-parchment)]/75 p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[var(--ink-espresso)]">
              Kota yang Ditaklukkan
            </h3>
            <Compass className="h-4 w-4 text-[var(--brand-forest)]" />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {analytics.cities.length === 0 ? (
              <span className="text-xs text-[var(--ink-walnut)]">
                Belum ada jejak kota.
              </span>
            ) : (
              analytics.cities.map(([city, count]) => (
                <span
                  key={city}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-espresso)]"
                >
                  <MapPin className="h-3 w-3 text-[var(--accent-terracotta)]" />
                  {city}
                  <span className="font-mono-meta text-[10px] text-[var(--ink-walnut)]">
                    · {count}
                  </span>
                </span>
              ))
            )}
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
