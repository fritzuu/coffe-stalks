import {
  ArrowLeft,
  ArrowRight,
  BookmarkSimple,
  Camera,
  Check,
  Coffee,
  Image,
  MapPin,
  SpinnerGap,
  Stamp,
  Star,
  Storefront,
  X,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import {
  BEST_FOR_OPTIONS,
  BREW_METHODS,
  FLAVOR_NOTES,
  QUICK_TAGS,
  RETURN_VERDICT_LABELS,
  type PlaceStatus,
  type PlaceWithVisits,
  type ReturnVerdict,
} from "../../db/types";
import { SPRING_SNAPPY, SPRING_STAMP, stepSlideVariants } from "../../lib/motion";
import { triggerHaptic } from "../../lib/native";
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
  chapter?: string;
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
  bestFor: string[];
  returnVerdict?: ReturnVerdict | null;
  nextOrderNote?: string;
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
    <div className="flex items-center justify-between border-b border-[var(--border-linen)] py-2.5">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-xs font-semibold text-[var(--ink-espresso)]">{label}</span>
      </div>
      <div className="flex items-center gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <motion.button
              key={star}
              type="button"
              whileTap={{ scale: 0.8 }}
              transition={SPRING_STAMP}
              onClick={() => {
                triggerHaptic("light");
                onChange(star);
              }}
              aria-label={`${label} ${star} bintang`}
              className="flex h-9 w-8 items-center justify-center"
            >
              <Star
                size={20}
                weight={active ? "fill" : "regular"}
                className={
                  active ? "text-[var(--accent-crema)]" : "text-[var(--border-linen)]"
                }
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

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);

  const [placeName, setPlaceName] = useState(revisitPlace?.name ?? "");
  const [chapter, setChapter] = useState(revisitPlace?.chapter ?? "");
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
  const [bestFor, setBestFor] = useState<string[]>([]);
  const [returnVerdict, setReturnVerdict] = useState<ReturnVerdict>("must-return");
  const [nextOrderNote, setNextOrderNote] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const stepLabels = isRevisit
    ? ["Foto", "Rasa & Catatan"]
    : status === "wishlist"
      ? ["Mode", "Lokasi"]
      : ["Foto", "Lokasi", "Rasa & Catatan"];

  const lastStepIndex = stepLabels.length - 1;

  const goToStep = (next: number) => {
    setErrorMsg(null);
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const handleNextStep = () => {
    setErrorMsg(null);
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
    triggerHaptic("flip");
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
        chapter: chapter.trim() || undefined,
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
        bestFor: status === "visited" ? bestFor : [],
        returnVerdict: status === "visited" ? returnVerdict : null,
        nextOrderNote: status === "visited" ? nextOrderNote.trim() : undefined,
        coffeePhotoPath,
        interiorPhotoPath,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan halaman ke buku."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isVisualStep = step === 0;
  const isLocationStep = !isRevisit && step === 1;
  const isTasteStep = (isRevisit && step === 1) || (!isRevisit && step === 2);

  return (
    <section className="book-leaf min-h-[calc(100dvh-76px)] px-6 pt-5 pb-28">
      <header className="flex items-start justify-between gap-2 border-b border-[var(--border-linen)] pb-3">
        <div>
          <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
            {isRevisit ? "TAMBAH CATATAN KUNJUNGAN" : "HALAMAN BARU"}
          </p>
          <h1 className="font-display mt-0.5 text-2xl font-bold leading-tight text-[var(--ink-espresso)]">
            {isRevisit ? revisitPlace?.name : "Tulis Lembar Kopi"}
          </h1>
        </div>
        {isRevisit && onCancelRevisit && (
          <button
            type="button"
            onClick={onCancelRevisit}
            className="flex h-10 w-10 items-center justify-center border border-[var(--border-linen)] text-[var(--ink-espresso)]"
            aria-label="Batal tambah kunjungan"
          >
            <X size={16} />
          </button>
        )}
      </header>

      {/* Editorial Progress Rule */}
      <div className="mt-4 flex items-center gap-3">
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
              <div className="h-[3px] w-full bg-[var(--surface-parchment)]">
                <motion.div
                  initial={false}
                  animate={{ width: done || active ? "100%" : "0%" }}
                  transition={SPRING_SNAPPY}
                  className={`h-full ${
                    done
                      ? "bg-[var(--brand-forest)]"
                      : active
                        ? "bg-[var(--accent-terracotta)]"
                        : "bg-transparent"
                  }`}
                />
              </div>
              <span
                className={`font-mono-meta inline-flex items-center gap-1 text-xs ${
                  active
                    ? "font-semibold text-[var(--ink-espresso)]"
                    : done
                      ? "text-[var(--brand-forest)]"
                      : "text-[var(--ink-walnut)]/65"
                }`}
              >
                {done && <Check size={12} weight="bold" />}
                {idx + 1}. {lbl}
              </span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="mt-3 border-l-2 border-[var(--state-danger)] pl-3 text-xs font-medium text-[var(--state-danger)]"
        >
          {errorMsg}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-5">
        <div className="overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            {/* STEP 1: FOTO & STATUS */}
            {isVisualStep && (
              <motion.div
                key="step-visual"
                custom={direction}
                variants={stepSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-5"
              >
                {!isRevisit && (
                  <div className="grid grid-cols-2 border border-[var(--border-linen)]">
                    {(
                      [
                        { id: "visited", label: "Sudah Mampir", icon: Stamp },
                        { id: "wishlist", label: "Daftar Wishlist", icon: BookmarkSimple },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = status === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setStatus(opt.id)}
                          className={`flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? opt.id === "visited"
                                ? "bg-[var(--accent-terracotta)] text-[var(--canvas-cream)]"
                                : "bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                              : "bg-transparent text-[var(--ink-walnut)]"
                          }`}
                        >
                          <Icon size={16} weight={active ? "fill" : "duotone"} />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {status === "visited" ? (
                  <div className="grid grid-cols-2 gap-3.5">
                    {(
                      [
                        {
                          kind: "coffee" as const,
                          title: "Foto Kopi",
                          sub: "Cangkir / menu utama",
                          staged: coffeePhoto,
                          clear: () => setCoffeePhoto(null),
                          tilt: "-rotate-1",
                          icon: (
                            <Camera
                              size={26}
                              weight="duotone"
                              className="text-[var(--accent-terracotta)]"
                            />
                          ),
                        },
                        {
                          kind: "interior" as const,
                          title: "Foto Ruang",
                          sub: "Interior / sudut meja",
                          staged: interiorPhoto,
                          clear: () => setInteriorPhoto(null),
                          tilt: "rotate-1",
                          icon: (
                            <Image
                              size={26}
                              weight="duotone"
                              className="text-[var(--brand-forest)]"
                            />
                          ),
                        },
                      ] as const
                    ).map((slot) => (
                      <div
                        key={slot.kind}
                        className={`relative border border-[var(--border-linen)] bg-white p-2 pb-3 shadow-sm ${slot.tilt}`}
                      >
                        {slot.staged ? (
                          <>
                            <div className="aspect-[3/4] overflow-hidden">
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
                              className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center bg-[#1E1612]/80 text-white"
                            >
                              <X size={14} weight="bold" />
                            </button>
                            <p className="font-mono-meta mt-2 text-center text-xs text-[var(--ink-walnut)]">
                              {slot.title} ·{" "}
                              {Math.round(slot.staged.compressed.sizeBytes / 1024)}KB
                            </p>
                          </>
                        ) : (
                          <label className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-[var(--border-linen)] bg-[var(--canvas-cream)] px-3 text-center">
                            {photoBusy === slot.kind ? (
                              <SpinnerGap
                                size={24}
                                className="animate-spin text-[var(--brand-forest)]"
                              />
                            ) : (
                              slot.icon
                            )}
                            <div>
                              <p className="font-display text-sm font-bold text-[var(--ink-espresso)]">
                                {slot.title}
                              </p>
                              <p className="mt-0.5 text-xs text-[var(--ink-walnut)]">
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
                  <div className="border-y border-[var(--border-linen)] py-6 text-center">
                    <BookmarkSimple
                      size={28}
                      weight="duotone"
                      className="mx-auto text-[var(--brand-forest)]"
                    />
                    <h2 className="font-display mt-2 text-lg font-bold text-[var(--ink-espresso)]">
                      Simpan ke Daftar Incarnmu
                    </h2>
                    <p className="mt-1 text-xs text-[var(--ink-walnut)]">
                      Cukup tandai nama &amp; pin lokasinya di langkah berikutnya. Nanti
                      saat mampir tinggal tempel foto dan beri cap.
                    </p>
                  </div>
                )}

                <p className="text-center text-xs text-[var(--ink-walnut)]">
                  Foto opsional &amp; otomatis dikompres hemat memori (&lt;300KB).
                </p>
              </motion.div>
            )}

            {/* STEP 2: LOKASI, NAMA & BAB */}
            {isLocationStep && (
              <motion.div
                key="step-location"
                custom={direction}
                variants={stepSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="inline-flex items-center gap-1 font-mono-meta text-xs text-[var(--ink-walnut)]">
                      <MapPin
                        size={14}
                        weight="duotone"
                        className="text-[var(--accent-terracotta)]"
                      />
                      NAMA COFFEE SHOP
                    </span>
                    <input
                      type="text"
                      required
                      value={placeName}
                      onChange={(e) => setPlaceName(e.target.value)}
                      placeholder="Kopi Nalar Slow Bar"
                      className="mt-1 min-h-[44px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/60 focus:border-[var(--brand-forest)] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                      BAB / KOTA (OPSIONAL)
                    </span>
                    <input
                      type="text"
                      value={chapter}
                      onChange={(e) => setChapter(e.target.value)}
                      placeholder="Otomatis dari kota"
                      className="mt-1 min-h-[44px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] placeholder:text-[var(--ink-walnut)]/60 focus:border-[var(--brand-forest)] focus:outline-none"
                    />
                  </label>
                </div>

                <LocationPicker value={location} onChange={handleLocationChange} />
              </motion.div>
            )}

            {/* STEP 3: RASA, DUAL RATING, COCOK BUAT & VERDICT */}
            {isTasteStep && (
              <motion.div
                key="step-taste"
                custom={direction}
                variants={stepSlideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="space-y-5"
              >
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                      MENU DIPESAN
                    </span>
                    <input
                      type="text"
                      value={menuOrdered}
                      onChange={(e) => setMenuOrdered(e.target.value)}
                      placeholder="V60 Flores Bajawa"
                      className="mt-1 min-h-[42px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                      HARGA (RP)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={priceText}
                      onChange={(e) => setPriceText(e.target.value)}
                      placeholder="38000"
                      className="font-mono-meta mt-1 min-h-[42px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                    />
                  </label>
                </div>

                {/* Dual Rating */}
                <div>
                  <DualStarRow
                    label="Rating Kopi"
                    icon={
                      <Coffee
                        size={17}
                        weight="duotone"
                        className="text-[var(--accent-terracotta)]"
                      />
                    }
                    value={coffeeRating}
                    onChange={setCoffeeRating}
                  />
                  <DualStarRow
                    label="Rating Tempat"
                    icon={
                      <Storefront
                        size={17}
                        weight="duotone"
                        className="text-[var(--brand-forest)]"
                      />
                    }
                    value={placeRating}
                    onChange={setPlaceRating}
                  />
                </div>

                {/* Brew Method */}
                <div>
                  <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    METODE SEDUH
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {BREW_METHODS.map((method) => {
                      const active = brewMethod === method;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setBrewMethod(method)}
                          className={`min-h-[34px] border px-2.5 text-xs font-medium transition-colors ${
                            active
                              ? "border-[var(--brand-forest)] bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                              : "border-[var(--border-linen)] bg-transparent text-[var(--ink-espresso)]"
                          }`}
                        >
                          {method}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Flavor Notes */}
                <div>
                  <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    FLAVOR NOTES
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {FLAVOR_NOTES.map((note) => {
                      const active = flavorNotes.includes(note);
                      return (
                        <button
                          key={note}
                          type="button"
                          onClick={() => toggleItem(note, setFlavorNotes)}
                          className={`min-h-[34px] border px-2.5 text-xs font-medium transition-colors ${
                            active
                              ? "border-[var(--accent-crema)] bg-[var(--accent-crema)] text-[#FAF7F0]"
                              : "border-[var(--border-linen)] bg-transparent text-[var(--ink-espresso)]"
                          }`}
                        >
                          {note}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cocok Buat (Best For) */}
                <div>
                  <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    COCOK BUAT
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {BEST_FOR_OPTIONS.map((opt) => {
                      const active = bestFor.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleItem(opt, setBestFor)}
                          className={`min-h-[34px] border px-2.5 text-xs font-medium transition-colors ${
                            active
                              ? "border-[var(--ink-espresso)] bg-[var(--ink-espresso)] text-[var(--canvas-cream)]"
                              : "border-[var(--border-linen)] bg-transparent text-[var(--ink-espresso)]"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Return Verdict */}
                <div>
                  <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    VERDICT BALIK LAGI
                  </p>
                  <div className="mt-1.5 grid grid-cols-3 border border-[var(--border-linen)]">
                    {(Object.keys(RETURN_VERDICT_LABELS) as ReturnVerdict[]).map(
                      (key) => {
                        const active = returnVerdict === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setReturnVerdict(key)}
                            className={`min-h-[38px] text-xs font-semibold transition-colors ${
                              active
                                ? "bg-[var(--brand-forest)] text-[var(--canvas-cream)]"
                                : "bg-transparent text-[var(--ink-walnut)]"
                            }`}
                          >
                            {RETURN_VERDICT_LABELS[key]}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Vibe Tags */}
                <div>
                  <p className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    VIBE KEDAI
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {QUICK_TAGS.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleItem(tag, setSelectedTags)}
                          className={`min-h-[34px] border px-2.5 text-xs font-medium transition-colors ${
                            active
                              ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)] text-[var(--canvas-cream)]"
                              : "border-[var(--border-linen)] bg-transparent text-[var(--ink-walnut)]"
                          }`}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Next Time Coba & Tasting Notes */}
                <label className="block">
                  <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    NEXT TIME COBA (PENGINGAT)
                  </span>
                  <input
                    type="text"
                    value={nextOrderNote}
                    onChange={(e) => setNextOrderNote(e.target.value)}
                    placeholder="Contoh: Coba Cold Brew Kenya atau duduk dekat jendela"
                    className="mt-1 min-h-[42px] w-full border-b border-[var(--ink-espresso)]/35 bg-transparent text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="font-mono-meta text-xs text-[var(--ink-walnut)]">
                    CATATAN RASA &amp; SUASANA
                  </span>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Tulis kesanmu seperti di buku catatan..."
                    className="mt-1.5 w-full border border-[var(--border-linen)] bg-white p-3 text-sm text-[var(--ink-espresso)] focus:border-[var(--brand-forest)] focus:outline-none"
                  />
                </label>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Step Controls */}
        <div className="mt-6 flex items-center gap-2.5 border-t border-[var(--border-linen)] pt-4">
          {step > 0 && (
            <button
              type="button"
              onClick={() => goToStep(step - 1)}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 border border-[var(--ink-espresso)]/30 px-4 text-xs font-semibold text-[var(--ink-espresso)]"
            >
              <ArrowLeft size={15} weight="bold" />
              <span>Kembali</span>
            </button>
          )}

          {step < lastStepIndex ? (
            <button
              type="button"
              onClick={handleNextStep}
              disabled={photoBusy !== null}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-md bg-[var(--brand-forest)] px-5 text-sm font-semibold text-[var(--canvas-cream)] disabled:opacity-60"
            >
              <span>Lanjut ke {stepLabels[step + 1]}</span>
              <ArrowRight size={16} weight="bold" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting || photoBusy !== null}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-md bg-[var(--accent-terracotta)] px-5 text-sm font-semibold text-[var(--canvas-cream)] disabled:opacity-60"
            >
              {submitting ? (
                <SpinnerGap size={16} className="animate-spin" />
              ) : status === "visited" ? (
                <Stamp size={17} weight="duotone" />
              ) : (
                <BookmarkSimple size={17} weight="duotone" />
              )}
              <span>
                {submitting
                  ? "Menyimpan..."
                  : status === "visited"
                    ? "Stempel ke Buku"
                    : "Simpan ke Wishlist"}
              </span>
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
