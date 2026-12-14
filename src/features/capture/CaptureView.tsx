import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera,
  Check,
  Coffee,
  ImagePlus,
  Loader2,
  MapPin,
  Stamp,
  Star,
  Store,
  Wallet,
  X,
} from "lucide-react";
import { useState } from "react";
import {
  BREW_METHODS,
  FLAVOR_NOTES,
  QUICK_TAGS,
  type PlaceStatus,
  type PlaceWithVisits,
} from "../../db/types";
import { SPRING_SNAPPY, SPRING_STAMP, stepSlideVariants } from "../../lib/motion";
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
  brewMethod?: string;
  flavorNotes: string[];
  priceIdr?: number | null;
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
    <div className="flex items-center justify-between rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 py-2.5">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-xs font-bold text-[var(--ink-espresso)]">{label}</span>
      </div>
      <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <motion.button
              key={star}
              type="button"
              whileTap={{ scale: 0.8 }}
              animate={{ scale: active ? 1 : 0.92 }}
              transition={SPRING_STAMP}
              onClick={() => onChange(star)}
              aria-label={`${label} ${star} bintang`}
              className="flex h-9 w-8 items-center justify-center rounded-lg"
            >
              <Star
                className={`h-5 w-5 transition-colors ${
                  active
                    ? "fill-[var(--accent-crema)] text-[var(--accent-crema)]"
                    : "text-[var(--border-linen)]"
                }`}
              />
            </motion.button>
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

  // 3 steps for visited: 0 = Visual & Status, 1 = Lokasi, 2 = Rasa & Rating
  // For revisit: skip Lokasi -> step 0 = Visual, step 1 = Rasa & Rating
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const [placeName, setPlaceName] = useState(revisitPlace?.name ?? "");
  const [status, setStatus] = useState<PlaceStatus>("visited");
  const [location, setLocation] = useState<PickedLocation>({
    latitude: revisitPlace?.latitude ?? DEFAULT_MAP_CENTER.latitude,
    longitude: revisitPlace?.longitude ?? DEFAULT_MAP_CENTER.longitude,
    area: revisitPlace?.area ?? "Pasar Kliwon, Surakarta",
  });

  const [coffeePhoto, setCoffeePhoto] = useState<StagedPhoto | null>(null);
  const [interiorPhoto, setInteriorPhoto] = useState<StagedPhoto | null>(null);
  const [photoBusy, setPhotoBusy] = useState<"coffee" | "interior" | null>(null);

  const [menuOrdered, setMenuOrdered] = useState("");
  const [brewMethod, setBrewMethod] = useState<string>("V60 / Pour Over");
  const [flavorNotes, setFlavorNotes] = useState<string[]>([]);
  const [priceText, setPriceText] = useState("");
  const [coffeeRating, setCoffeeRating] = useState<number>(5);
  const [placeRating, setPlaceRating] = useState<number>(4);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stepLabels = isRevisit
    ? ["Foto", "Rasa & Rating"]
    : status === "wishlist"
      ? ["Mode", "Lokasi"]
      : ["Foto", "Lokasi", "Rasa & Rating"];

  const lastStepIndex = stepLabels.length - 1;

  const goToStep = (next: number) => {
    setErrorMsg(null);
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const handleNextStep = () => {
    setErrorMsg(null);
    // Validate location step before advancing to step 2
    if (!isRevisit && step === 1) {
      if (placeName.trim().length === 0) {
        setErrorMsg("Nama coffee shop wajib diisi dulu.");
        return;
      }
      if (location.area.trim().length === 0) {
        setErrorMsg("Area / kota wajib diisi.");
        return;
      }
    }
    goToStep(Math.min(lastStepIndex, step + 1));
  };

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

  const toggleItem = (
    item: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (placeName.trim().length === 0) {
      setErrorMsg("Nama coffee shop wajib diisi.");
      if (!isRevisit) goToStep(1);
      return;
    }
    if (location.area.trim().length === 0) {
      setErrorMsg("Area / kota wajib diisi.");
      if (!isRevisit) goToStep(1);
      return;
    }

    const numericPrice = priceText.replace(/[^0-9]/g, "");
    const priceIdr = numericPrice ? Number.parseInt(numericPrice, 10) : null;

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
        brewMethod: status === "visited" ? brewMethod : undefined,
        flavorNotes: status === "visited" ? flavorNotes : [],
        priceIdr: status === "visited" ? priceIdr : null,
        coffeeRating: status === "visited" ? coffeeRating : null,
        placeRating: status === "visited" ? placeRating : null,
        notes: status === "visited" ? notes.trim() : undefined,
        tags: status === "visited" ? selectedTags : [],
        coffeePhotoPath,
        interiorPhotoPath,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan kunjungan ke paspor."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isVisualStep = step === 0;
  const isLocationStep = !isRevisit && step === 1;
  const isTasteStep = (isRevisit && step === 1) || (!isRevisit && step === 2);

  return (
    <section className="px-4 pt-5 pb-32">
      {/* Header + Animated Stepper */}
      <header className="flex items-start justify-between gap-2">
        <div>
          <p className="font-editorial-italic text-base text-[var(--ink-walnut)]">
            {isRevisit ? "Catat kunjungan baru di" : "Abadikan momen seduhanmu"}
          </p>
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-[var(--ink-espresso)]">
            {isRevisit ? revisitPlace?.name : "Cap Coffee Shop"}
          </h1>
        </div>
        {isRevisit && onCancelRevisit && (
          <button
            type="button"
            onClick={onCancelRevisit}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-espresso)]"
            aria-label="Batal tambah kunjungan"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </header>

      {/* Stepper Bar */}
      <div className="mt-4 flex items-center gap-2">
        {stepLabels.map((lbl, idx) => {
          const active = idx === step;
          const done = idx < step;
          return (
            <button
              key={lbl}
              type="button"
              onClick={() => idx <= step && goToStep(idx)}
              className="flex flex-1 flex-col gap-1.5 text-left"
            >
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-parchment)]">
                <motion.div
                  initial={false}
                  animate={{ width: done || active ? "100%" : "0%" }}
                  transition={SPRING_SNAPPY}
                  className={`h-full rounded-full ${
                    done
                      ? "bg-[var(--brand-forest)]"
                      : active
                        ? "bg-[var(--accent-terracotta)]"
                        : "bg-transparent"
                  }`}
                />
              </div>
              <span
                className={`font-mono-meta inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${
                  active
                    ? "text-[var(--ink-espresso)]"
                    : done
                      ? "text-[var(--brand-forest)]"
                      : "text-[var(--ink-walnut)]/60"
                }`}
              >
                {done && <Check className="h-2.5 w-2.5" />}
                {idx + 1}. {lbl}
              </span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="mt-3 rounded-2xl border border-[var(--state-danger)]/35 bg-[var(--state-danger)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--state-danger)]"
        >
          {errorMsg}
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="mt-4">
        <div className="overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            {/* STEP 1: FOTO DULU & STATUS */}
            {isVisualStep && (
              <motion.div
                key="step-visual"
                custom={direction}
                variants={stepSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-4"
              >
                {!isRevisit && (
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-parchment)]/80 p-1">
                    {(
                      [
                        { id: "visited", label: "Sudah Mampir", icon: Stamp },
                        { id: "wishlist", label: "Simpan Wishlist", icon: Bookmark },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = status === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStatus(opt.id)}
                          className={`relative flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition-colors ${
                            active
                              ? "text-[var(--canvas-cream)]"
                              : "text-[var(--ink-walnut)]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="capture-status-pill"
                              transition={SPRING_SNAPPY}
                              className={`absolute inset-0 rounded-xl ${
                                opt.id === "visited"
                                  ? "bg-[var(--accent-terracotta)]"
                                  : "bg-[var(--brand-forest)]"
                              }`}
                            />
                          )}
                          <Icon className="relative z-10 h-3.5 w-3.5" />
                          <span className="relative z-10">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {status === "visited" ? (
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        {
                          kind: "coffee" as const,
                          title: "Foto Kopi",
                          sub: "Cangkir / menu utama",
                          staged: coffeePhoto,
                          clear: () => setCoffeePhoto(null),
                          tilt: "-rotate-1",
                          icon: <Camera className="h-6 w-6 text-[var(--accent-terracotta)]" />,
                        },
                        {
                          kind: "interior" as const,
                          title: "Foto Ruang",
                          sub: "Interior / suasana",
                          staged: interiorPhoto,
                          clear: () => setInteriorPhoto(null),
                          tilt: "rotate-1",
                          icon: <ImagePlus className="h-6 w-6 text-[var(--brand-forest)]" />,
                        },
                      ] as const
                    ).map((slot) => (
                      <div
                        key={slot.kind}
                        className={`relative rounded-[22px] border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-2.5 editorial-shadow transition-transform ${slot.tilt}`}
                      >
                        {slot.staged ? (
                          <>
                            <div className="aspect-[3/4] overflow-hidden rounded-[15px]">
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
                              className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#1E1612]/80 text-white backdrop-blur-xs"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                            <p className="font-mono-meta mt-2 text-center text-[10px] font-semibold text-[var(--ink-walnut)]">
                              {slot.title} · {Math.round(slot.staged.compressed.sizeBytes / 1024)}KB
                            </p>
                          </>
                        ) : (
                          <label className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-2 rounded-[15px] border border-dashed border-[var(--border-linen)] bg-[var(--canvas-cream)] px-3 text-center transition-colors hover:bg-[var(--surface-parchment)]/60">
                            {photoBusy === slot.kind ? (
                              <Loader2 className="h-6 w-6 animate-spin text-[var(--brand-forest)]" />
                            ) : (
                              slot.icon
                            )}
                            <div>
                              <p className="font-display text-sm font-bold text-[var(--ink-espresso)]">
                                {slot.title}
                              </p>
                              <p className="mt-0.5 text-[10px] text-[var(--ink-walnut)]">
                                {slot.sub}
                              </p>
                            </div>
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
                ) : (
                  <div className="rounded-[24px] border border-dashed border-[var(--brand-forest)]/40 bg-[var(--surface-elevated)] p-5 text-center">
                    <Bookmark className="mx-auto h-7 w-7 text-[var(--brand-forest)]" />
                    <h2 className="font-display mt-2 text-lg font-bold text-[var(--ink-espresso)]">
                      Simpan ke Daftar Incarnmu
                    </h2>
                    <p className="mt-1 text-xs text-[var(--ink-walnut)]">
                      Cukup tandai nama &amp; pin lokasinya di langkah berikutnya. Nanti
                      kalau sudah mampir, tinggal ubah jadi Dicap + upload fotonya.
                    </p>
                  </div>
                )}

                <p className="text-center text-[11px] text-[var(--ink-walnut)]">
                  Foto opsional &amp; otomatis dikompres hemat memori (&lt;300KB).
                </p>
              </motion.div>
            )}

            {/* STEP 2: LOKASI & PINPOINT */}
            {isLocationStep && (
              <motion.div
                key="step-location"
                custom={direction}
                variants={stepSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-3.5"
              >
                <label className="block">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-espresso)]">
                    <MapPin className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                    Nama Coffee Shop
                  </span>
                  <input
                    type="text"
                    required
                    value={placeName}
                    onChange={(e) => setPlaceName(e.target.value)}
                    placeholder="Contoh: Kopi Nalar Slow Bar"
                    className="mt-1 min-h-[46px] w-full rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/65 focus:border-[var(--brand-forest)] focus:outline-none"
                  />
                </label>

                <LocationPicker value={location} onChange={handleLocationChange} />
              </motion.div>
            )}

            {/* STEP 3: RASA, METODE SEDUH, HARGA & DUAL RATING */}
            {isTasteStep && (
              <motion.div
                key="step-taste"
                custom={direction}
                variants={stepSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-bold text-[var(--ink-espresso)]">
                      Menu yang Dipesan
                    </span>
                    <input
                      type="text"
                      value={menuOrdered}
                      onChange={(e) => setMenuOrdered(e.target.value)}
                      placeholder="V60 Flores Bajawa"
                      className="mt-1 min-h-[44px] w-full rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/65 focus:border-[var(--brand-forest)] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink-espresso)]">
                      <Wallet className="h-3 w-3 text-[var(--accent-crema)]" />
                      Harga (Opsional, Rp)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={priceText}
                      onChange={(e) => setPriceText(e.target.value)}
                      placeholder="38000"
                      className="font-mono-meta mt-1 min-h-[44px] w-full rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-3.5 text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/65 focus:border-[var(--brand-forest)] focus:outline-none"
                    />
                  </label>
                </div>

                {/* Brew Method */}
                <div>
                  <span className="text-xs font-bold text-[var(--ink-espresso)]">
                    Metode Seduh
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {BREW_METHODS.map((method) => {
                      const active = brewMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setBrewMethod(method)}
                          className={`min-h-[34px] rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                            active
                              ? "border-[var(--brand-forest)] bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                              : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-walnut)]"
                          }`}
                        >
                          {method}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dual Rating */}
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

                {/* Flavor Notes */}
                <div>
                  <span className="text-xs font-bold text-[var(--ink-espresso)]">
                    Flavor Notes
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {FLAVOR_NOTES.map((note) => {
                      const active = flavorNotes.includes(note);
                      return (
                        <button
                          key={note}
                          type="button"
                          onClick={() => toggleItem(note, setFlavorNotes)}
                          className={`min-h-[34px] rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                            active
                              ? "border-[var(--accent-crema)] bg-[var(--accent-crema)] text-[#FAF7F0]"
                              : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-walnut)]"
                          }`}
                        >
                          {note}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vibe Tags */}
                <div>
                  <span className="text-xs font-bold text-[var(--ink-espresso)]">
                    Vibe Tempat
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {QUICK_TAGS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleItem(tag, setSelectedTags)}
                          className={`min-h-[34px] rounded-full border px-3 text-[11px] font-semibold transition-colors ${
                            active
                              ? "border-[var(--ink-espresso)] bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
                              : "border-[var(--border-linen)] bg-[var(--surface-elevated)] text-[var(--ink-walnut)]"
                          }`}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tasting Notes */}
                <label className="block">
                  <span className="text-xs font-bold text-[var(--ink-espresso)]">
                    Catatan Singkat
                  </span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Kesan rasa, spot duduk favorit, atau alasan ingin balik lagi..."
                    className="mt-1 w-full rounded-2xl border border-[var(--border-linen)] bg-[var(--surface-elevated)] p-3 text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/65 focus:border-[var(--brand-forest)] focus:outline-none"
                  />
                </label>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Step Controls */}
        <div className="mt-6 flex items-center gap-2.5">
          {step > 0 && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => goToStep(step - 1)}
              className="flex min-h-[50px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-linen)] bg-[var(--surface-elevated)] px-5 text-xs font-bold text-[var(--ink-espresso)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali</span>
            </motion.button>
          )}

          {step < lastStepIndex ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleNextStep}
              disabled={photoBusy !== null}
              className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--brand-forest)] px-6 text-sm font-bold text-[var(--canvas-cream)] shadow-md disabled:opacity-60"
            >
              <span>Lanjut ke {stepLabels[step + 1]}</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          ) : (
            <motion.button
              type="submit"
              whileTap={{ scale: 0.96 }}
              disabled={submitting || photoBusy !== null}
              className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--accent-terracotta)] px-6 text-sm font-bold text-[var(--canvas-cream)] shadow-md disabled:opacity-60"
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
                    : "Simpan Wishlist"}
              </span>
            </motion.button>
          )}
        </div>
      </form>
    </section>
  );
}
