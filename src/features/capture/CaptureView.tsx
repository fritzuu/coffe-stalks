import {
  Bookmark,
  Camera,
  CheckCircle2,
  Coffee,
  ImagePlus,
  Loader2,
  Stamp,
  Star,
  Store,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  QUICK_TAGS,
  type PlaceStatus,
  type PlaceWithVisits,
} from "../../db/types";
import {
  bytesToDataUrl,
  compressImageFile,
  PhotoError,
  saveCompressedPhoto,
  type CompressedPhoto,
} from "../../lib/photo";
import { DEFAULT_MAP_CENTER } from "../map/mapUtils";
import { LocationPicker, type PickedLocation } from "./LocationPicker";

export interface CaptureSubmitPayload {
  existingPlaceId?: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  status: PlaceStatus;
  menuOrdered?: string;
  coffeeRating?: number | null;
  placeRating?: number | null;
  notes?: string;
  tags: string[];
  coffeePhotoPath?: string | null;
  interiorPhotoPath?: string | null;
}

interface CaptureViewProps {
  revisitPlace?: PlaceWithVisits | null;
  onCancelRevisit?: () => void;
  onSubmit: (payload: CaptureSubmitPayload) => Promise<void>;
}

interface StagedPhoto {
  compressed: CompressedPhoto;
  previewUrl: string;
}

function DualStarRow({
  label,
  icon,
  value,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 py-2.5">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-xs font-semibold text-[var(--ink-espresso)]">
          {label}
        </span>
      </div>
      <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              aria-label={`${label} ${star} bintang`}
              className="flex h-9 w-8 items-center justify-center rounded-lg active:scale-90"
            >
              <Star
                className={`h-5 w-5 transition-colors ${
                  active
                    ? "fill-[var(--accent-crema)] text-[var(--accent-crema)]"
                    : "text-[var(--border-linen)]"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CaptureView({
  revisitPlace,
  onCancelRevisit,
  onSubmit,
}: CaptureViewProps) {
  const isRevisit = Boolean(revisitPlace);

  const [placeName, setPlaceName] = useState(revisitPlace?.name ?? "");
  const [status, setStatus] = useState<PlaceStatus>(
    isRevisit ? "visited" : "visited"
  );
  const [location, setLocation] = useState<PickedLocation>({
    latitude: revisitPlace?.latitude ?? DEFAULT_MAP_CENTER.latitude,
    longitude: revisitPlace?.longitude ?? DEFAULT_MAP_CENTER.longitude,
    area: revisitPlace?.area ?? "Pasar Kliwon, Surakarta",
  });

  const [coffeePhoto, setCoffeePhoto] = useState<StagedPhoto | null>(null);
  const [interiorPhoto, setInteriorPhoto] = useState<StagedPhoto | null>(null);
  const [photoBusy, setPhotoBusy] = useState<"coffee" | "interior" | null>(null);

  const [menuOrdered, setMenuOrdered] = useState("");
  const [coffeeRating, setCoffeeRating] = useState<number>(5);
  const [placeRating, setPlaceRating] = useState<number>(4);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [stampedSuccess, setStampedSuccess] = useState(false);

  const handleLocationChange = (next: PickedLocation) => {
    setLocation(next);
    if (next.suggestedName && placeName.trim().length === 0) {
      setPlaceName(next.suggestedName);
    }
  };

  const handlePickPhoto = async (
    kind: "coffee" | "interior",
    file: File | undefined
  ) => {
    if (!file) return;
    setErrorMsg(null);
    setPhotoBusy(kind);
    try {
      const compressed = await compressImageFile(file);
      const previewUrl = bytesToDataUrl(compressed.bytes, compressed.mimeType);
      const staged: StagedPhoto = { compressed, previewUrl };
      if (kind === "coffee") setCoffeePhoto(staged);
      else setInteriorPhoto(staged);
    } catch (err) {
      setErrorMsg(
        err instanceof PhotoError
          ? err.message
          : "Gagal memproses foto. Coba pilih gambar lain."
      );
    } finally {
      setPhotoBusy(null);
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (placeName.trim().length === 0) {
      setErrorMsg("Nama coffee shop wajib diisi.");
      return;
    }
    if (location.area.trim().length === 0) {
      setErrorMsg("Area / kota wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const tempId = revisitPlace?.id ?? `plc_${Date.now()}`;
      let coffeePhotoPath: string | null = null;
      let interiorPhotoPath: string | null = null;

      if (status === "visited") {
        if (coffeePhoto) {
          coffeePhotoPath = await saveCompressedPhoto(
            tempId,
            "coffee",
            coffeePhoto.compressed
          );
        }
        if (interiorPhoto) {
          interiorPhotoPath = await saveCompressedPhoto(
            tempId,
            "interior",
            interiorPhoto.compressed
          );
        }
      }

      await onSubmit({
        existingPlaceId: revisitPlace?.id,
        name: placeName.trim(),
        area: location.area.trim(),
        latitude: location.latitude,
        longitude: location.longitude,
        status,
        menuOrdered: status === "visited" ? menuOrdered.trim() : undefined,
        coffeeRating: status === "visited" ? coffeeRating : null,
        placeRating: status === "visited" ? placeRating : null,
        notes: status === "visited" ? notes.trim() : undefined,
        tags: status === "visited" ? selectedTags : [],
        coffeePhotoPath,
        interiorPhotoPath,
      });

      setStampedSuccess(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan kunjungan ke paspor."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="animate-soft-reveal px-4 pt-5 pb-32">
      {/* Header */}
      <header className="flex items-start justify-between gap-2 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)] p-4">
        <div>
          <p className="font-mono-meta text-[10px] uppercase tracking-[0.18em] text-[var(--ink-walnut)]">
            {isRevisit ? "KUNJUNGAN ULANG · RE-VISIT" : "CAP PASSPORT BARU"}
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-[var(--ink-espresso)]">
            {isRevisit ? revisitPlace?.name : "Tandai Lokasi Kopi"}
          </h1>
          <p className="mt-1 text-xs text-[var(--ink-walnut)]">
            {isRevisit
              ? "Tambahkan memori kopi terbaru, foto, dan dual rating di tempat ini."
              : "Simpan foto kopi & suasana, pinpoint di peta, lalu cap ke paspormu."}
          </p>
        </div>

        {isRevisit && onCancelRevisit && (
          <button
            type="button"
            onClick={onCancelRevisit}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-espresso)]"
            aria-label="Batal tambah kunjungan"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </header>

      {errorMsg && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-[var(--state-danger)]/35 bg-[var(--state-danger)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--state-danger)]"
        >
          {errorMsg}
        </div>
      )}

      {stampedSuccess && (
        <div
          role="status"
          className="animate-stamp-thud mt-4 flex items-center gap-3 rounded-2xl border-2 border-[var(--accent-terracotta)] bg-[var(--surface-elevated)] p-4 shadow-md"
        >
          <CheckCircle2 className="h-6 w-6 shrink-0 text-[var(--accent-terracotta)]" />
          <div>
            <p className="font-display text-sm font-bold text-[var(--ink-espresso)]">
              Tercap di CoffeStalks!
            </p>
            <p className="text-xs text-[var(--ink-walnut)]">
              Memori kopimu berhasil tersimpan secara lokal.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-5">
        {/* BLOK 1: Lokasi & Identitas Tempat */}
        {!isRevisit && (
          <div className="space-y-3 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)]/50 p-3.5">
            <p className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-forest)]">
              1 · LOKASI &amp; STATUS
            </p>

            {/* Visited vs Wishlist Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setStatus("visited")}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                  status === "visited"
                    ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[var(--canvas-cream)]"
                    : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-espresso)]"
                }`}
              >
                <Stamp className="h-4 w-4" />
                <span>Sudah Dikunjungi</span>
              </button>

              <button
                type="button"
                onClick={() => setStatus("wishlist")}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                  status === "wishlist"
                    ? "border-[var(--brand-forest)] bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                    : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-espresso)]"
                }`}
              >
                <Bookmark className="h-4 w-4" />
                <span>Simpan Wishlist</span>
              </button>
            </div>

            <label className="block">
              <span className="text-xs font-semibold text-[var(--ink-espresso)]">
                Nama Coffee Shop
              </span>
              <input
                type="text"
                required
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="Contoh: Kopi Nalar Slow Bar"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3 text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/70 focus:border-[var(--brand-forest)] focus:outline-none"
              />
            </label>

            <LocationPicker value={location} onChange={handleLocationChange} />
          </div>
        )}

        {/* BLOK 2 & 3 only shown when status === "visited" */}
        {status === "visited" && (
          <>
            {/* BLOK 2: 2 Slot Upload Foto (Kopi & Interior) */}
            <div className="space-y-3 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)]/50 p-3.5">
              <p className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-forest)]">
                2 · MEMORI VISUAL (KOMPRES OTOMATIS)
              </p>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    {
                      kind: "coffee" as const,
                      title: "Foto Kopi",
                      staged: coffeePhoto,
                      clear: () => setCoffeePhoto(null),
                      icon: <Camera className="h-5 w-5 text-[var(--accent-terracotta)]" />,
                    },
                    {
                      kind: "interior" as const,
                      title: "Foto Interior",
                      staged: interiorPhoto,
                      clear: () => setInteriorPhoto(null),
                      icon: <ImagePlus className="h-5 w-5 text-[var(--brand-forest)]" />,
                    },
                  ] as const
                ).map((slot) => (
                  <div
                    key={slot.kind}
                    className="relative overflow-hidden rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-2"
                  >
                    {slot.staged ? (
                      <>
                        <div className="aspect-[4/3] overflow-hidden rounded-lg">
                          <img
                            src={slot.staged.previewUrl}
                            alt={slot.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={slot.clear}
                          aria-label={`Hapus ${slot.title}`}
                          className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#231A15]/80 text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <p className="font-mono-meta mt-1.5 text-center text-[10px] text-[var(--ink-walnut)]">
                          {slot.title} · {Math.round(slot.staged.compressed.sizeBytes / 1024)}KB
                        </p>
                      </>
                    ) : (
                      <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-linen)] bg-[var(--canvas-cream)] px-2 text-center hover:bg-[var(--surface-parchment)]">
                        {photoBusy === slot.kind ? (
                          <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-forest)]" />
                        ) : (
                          slot.icon
                        )}
                        <span className="text-xs font-semibold text-[var(--ink-espresso)]">
                          {slot.title}
                        </span>
                        <span className="text-[10px] text-[var(--ink-walnut)]">
                          Tap untuk pilih
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            handlePickPhoto(slot.kind, e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* BLOK 3: Menu, Dual Rating, Tags & Catatan */}
            <div className="space-y-3 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)]/50 p-3.5">
              <p className="font-mono-meta text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--brand-forest)]">
                3 · MENU, DUAL RATING &amp; CATATAN
              </p>

              <label className="block">
                <span className="text-xs font-semibold text-[var(--ink-espresso)]">
                  Menu yang Dipesan
                </span>
                <input
                  type="text"
                  value={menuOrdered}
                  onChange={(e) => setMenuOrdered(e.target.value)}
                  placeholder="Contoh: V60 Flores Bajawa / Iced Oat Latte"
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3 text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/70 focus:border-[var(--brand-forest)] focus:outline-none"
                />
              </label>

              <div className="space-y-2">
                <DualStarRow
                  label="Rating Kopi"
                  icon={<Coffee className="h-4 w-4 text-[var(--accent-terracotta)]" />}
                  value={coffeeRating}
                  onChange={setCoffeeRating}
                />
                <DualStarRow
                  label="Rating Tempat"
                  icon={<Store className="h-4 w-4 text-[var(--brand-forest)]" />}
                  value={placeRating}
                  onChange={setPlaceRating}
                />
              </div>

              {/* Quick Vibe Tags */}
              <div>
                <span className="text-xs font-semibold text-[var(--ink-espresso)]">
                  Vibe Tags
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {QUICK_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`min-h-[36px] rounded-full border px-3 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[var(--brand-forest)] bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                            : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-walnut)]"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-[var(--ink-espresso)]">
                  Catatan Rasa / Suasana
                </span>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tulis tasting notes, spot duduk favorit, atau kesan singkat..."
                  className="mt-1 w-full rounded-xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-3 text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/70 focus:border-[var(--brand-forest)] focus:outline-none"
                />
              </label>
            </div>
          </>
        )}

        {/* Primary CTA */}
        <button
          type="submit"
          disabled={submitting || photoBusy !== null}
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-6 text-sm font-bold text-[var(--canvas-cream)] shadow-md transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : status === "visited" ? (
            <Stamp className="h-4 w-4" />
          ) : (
            <Bookmark className="h-4 w-4" />
          )}
          <span>
            {submitting
              ? "Menyimpan..."
              : status === "visited"
                ? "Stempel ke Paspor"
                : "Simpan ke Wishlist"}
          </span>
        </button>
      </form>
    </section>
  );
}
