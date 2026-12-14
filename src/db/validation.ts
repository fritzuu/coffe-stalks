import type {
  CoverEmblem,
  CoverTheme,
  CreatePlaceInput,
  CreateVisitInput,
  PlaceStatus,
  ReturnVerdict,
  StampStyle,
  UpdateBookSettingsInput,
  UpdatePlaceInput,
  UpdateVisitInput,
} from "./types";

export class ValidationError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

const VALID_STATUSES: readonly PlaceStatus[] = ["visited", "wishlist"];
const VALID_STAMP_STYLES: readonly StampStyle[] = [
  "classic-round",
  "double-rect",
  "roastery-oval",
];
const VALID_COVER_THEMES: readonly CoverTheme[] = [
  "forest-cloth",
  "espresso-leather",
  "terracotta-linen",
  "warm-kraft",
];
const VALID_COVER_EMBLEMS: readonly CoverEmblem[] = [
  "coffee-seal",
  "compass-rose",
  "leaf-crest",
];
const VALID_VERDICTS: readonly ReturnVerdict[] = [
  "must-return",
  "occasional",
  "once-enough",
];

export function validateNonEmptyText(
  value: string,
  field: string,
  maxLength = 120
): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(field, `${field} wajib diisi.`);
  }
  if (trimmed.length > maxLength) {
    throw new ValidationError(
      field,
      `${field} maksimal ${maxLength} karakter.`
    );
  }
  return trimmed;
}

export function validateLatitude(latitude: number): number {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    throw new ValidationError(
      "latitude",
      "Latitude harus berupa angka antara -90 dan 90."
    );
  }
  return latitude;
}

export function validateLongitude(longitude: number): number {
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new ValidationError(
      "longitude",
      "Longitude harus berupa angka antara -180 dan 180."
    );
  }
  return longitude;
}

export function validateStatus(status: string): PlaceStatus {
  if (!VALID_STATUSES.includes(status as PlaceStatus)) {
    throw new ValidationError(
      "status",
      "Status harus 'visited' atau 'wishlist'."
    );
  }
  return status as PlaceStatus;
}

export function validateStampStyle(style: string): StampStyle {
  if (!VALID_STAMP_STYLES.includes(style as StampStyle)) {
    throw new ValidationError("stampStyle", "Gaya stempel tidak dikenali.");
  }
  return style as StampStyle;
}

export function validateCoverTheme(theme: string): CoverTheme {
  if (!VALID_COVER_THEMES.includes(theme as CoverTheme)) {
    throw new ValidationError("coverTheme", "Tema sampul tidak dikenali.");
  }
  return theme as CoverTheme;
}

export function validateCoverEmblem(emblem: string): CoverEmblem {
  if (!VALID_COVER_EMBLEMS.includes(emblem as CoverEmblem)) {
    throw new ValidationError("emblem", "Emblem sampul tidak dikenali.");
  }
  return emblem as CoverEmblem;
}

export function validateReturnVerdict(
  verdict: string | null | undefined
): ReturnVerdict | null {
  if (verdict === null || verdict === undefined || verdict === "") return null;
  if (!VALID_VERDICTS.includes(verdict as ReturnVerdict)) {
    throw new ValidationError("returnVerdict", "Verdict kunjungan tidak valid.");
  }
  return verdict as ReturnVerdict;
}

export function validateRating(
  rating: number | null | undefined,
  field = "rating"
): number | null {
  if (rating === null || rating === undefined) {
    return null;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ValidationError(
      field,
      `${field} harus bilangan bulat antara 1 sampai 5.`
    );
  }
  return rating;
}

export function validatePriceIdr(
  priceIdr: number | null | undefined
): number | null {
  if (priceIdr === null || priceIdr === undefined) return null;
  if (!Number.isFinite(priceIdr) || priceIdr < 0 || priceIdr > 10_000_000) {
    throw new ValidationError(
      "priceIdr",
      "Harga harus antara Rp 0 hingga Rp 10.000.000."
    );
  }
  return Math.round(priceIdr);
}

export function deriveOverallRating(
  rating: number | null,
  coffeeRating: number | null,
  placeRating: number | null
): number | null {
  if (rating !== null) return rating;
  if (coffeeRating !== null && placeRating !== null) {
    return Math.round((coffeeRating + placeRating) / 2);
  }
  return coffeeRating ?? placeRating ?? null;
}

export function validateTags(tags: string[] | undefined): string[] {
  if (!tags) return [];
  const cleaned = tags
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t.length <= 40);
  return Array.from(new Set(cleaned)).slice(0, 10);
}

export function validateIsoDate(value: string, field: string): string {
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    throw new ValidationError(field, `${field} harus format tanggal ISO valid.`);
  }
  return new Date(parsed).toISOString();
}

export function validateOptionalText(
  value: string | null | undefined,
  field: string,
  maxLength: number
): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > maxLength) {
    throw new ValidationError(
      field,
      `${field} maksimal ${maxLength} karakter.`
    );
  }
  return trimmed;
}

export function deriveChapterFromArea(area: string): string {
  const parts = area
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return parts[parts.length - 1] ?? area.trim();
}

export function pickDefaultStampStyle(seed: string): StampStyle {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return VALID_STAMP_STYLES[hash % VALID_STAMP_STYLES.length] ?? "classic-round";
}

export function sanitizeBookSettings(
  input: UpdateBookSettingsInput
): UpdateBookSettingsInput {
  const out: UpdateBookSettingsInput = {};
  if (input.ownerName !== undefined) {
    out.ownerName = validateNonEmptyText(input.ownerName, "ownerName", 60);
  }
  if (input.volumeTitle !== undefined) {
    out.volumeTitle = validateNonEmptyText(input.volumeTitle, "volumeTitle", 80);
  }
  if (input.coverTheme !== undefined) {
    out.coverTheme = validateCoverTheme(input.coverTheme);
  }
  if (input.emblem !== undefined) {
    out.emblem = validateCoverEmblem(input.emblem);
  }
  return out;
}

export function sanitizeCreatePlace(input: CreatePlaceInput): {
  name: string;
  area: string;
  chapter: string | null;
  latitude: number;
  longitude: number;
  status: PlaceStatus;
  stampStyle: StampStyle;
} {
  const name = validateNonEmptyText(input.name, "name", 100);
  const area = validateNonEmptyText(input.area, "area", 120);
  const chapter =
    validateOptionalText(input.chapter, "chapter", 60) ??
    deriveChapterFromArea(area);
  const latitude = validateLatitude(input.latitude);
  const longitude = validateLongitude(input.longitude);
  const status = validateStatus(input.status);
  const stampStyle = input.stampStyle
    ? validateStampStyle(input.stampStyle)
    : pickDefaultStampStyle(name);

  return { name, area, chapter, latitude, longitude, status, stampStyle };
}

export function sanitizeUpdatePlace(input: UpdatePlaceInput): UpdatePlaceInput {
  const out: UpdatePlaceInput = {};
  if (input.name !== undefined) {
    out.name = validateNonEmptyText(input.name, "name", 100);
  }
  if (input.area !== undefined) {
    out.area = validateNonEmptyText(input.area, "area", 120);
  }
  if (input.chapter !== undefined) {
    out.chapter = validateOptionalText(input.chapter, "chapter", 60);
  }
  if (input.latitude !== undefined) {
    out.latitude = validateLatitude(input.latitude);
  }
  if (input.longitude !== undefined) {
    out.longitude = validateLongitude(input.longitude);
  }
  if (input.status !== undefined) {
    out.status = validateStatus(input.status);
  }
  if (input.stampStyle !== undefined) {
    out.stampStyle = validateStampStyle(input.stampStyle);
  }
  return out;
}

export function sanitizeCreateVisit(input: CreateVisitInput): {
  placeId: string;
  visitedAt: string;
  menuOrdered: string | null;
  brewMethod: string | null;
  flavorNotes: string[];
  priceIdr: number | null;
  rating: number | null;
  coffeeRating: number | null;
  placeRating: number | null;
  notes: string | null;
  tags: string[];
  bestFor: string[];
  returnVerdict: ReturnVerdict | null;
  nextOrderNote: string | null;
  coffeePhotoPath: string | null;
  interiorPhotoPath: string | null;
} {
  const placeId = validateNonEmptyText(input.placeId, "placeId", 80);
  const visitedAt = input.visitedAt
    ? validateIsoDate(input.visitedAt, "visitedAt")
    : new Date().toISOString();
  const menuOrdered = validateOptionalText(input.menuOrdered, "menuOrdered", 120);
  const brewMethod = validateOptionalText(input.brewMethod, "brewMethod", 60);
  const flavorNotes = validateTags(input.flavorNotes);
  const priceIdr = validatePriceIdr(input.priceIdr);
  const coffeeRating = validateRating(input.coffeeRating, "coffeeRating");
  const placeRating = validateRating(input.placeRating, "placeRating");
  const explicitRating = validateRating(input.rating, "rating");
  const rating = deriveOverallRating(explicitRating, coffeeRating, placeRating);
  const notes = validateOptionalText(input.notes, "notes", 1000);
  const tags = validateTags(input.tags);
  const bestFor = validateTags(input.bestFor);
  const returnVerdict = validateReturnVerdict(input.returnVerdict);
  const nextOrderNote = validateOptionalText(
    input.nextOrderNote,
    "nextOrderNote",
    160
  );
  const coffeePhotoPath = validateOptionalText(
    input.coffeePhotoPath,
    "coffeePhotoPath",
    512
  );
  const interiorPhotoPath = validateOptionalText(
    input.interiorPhotoPath,
    "interiorPhotoPath",
    512
  );

  return {
    placeId,
    visitedAt,
    menuOrdered,
    brewMethod,
    flavorNotes,
    priceIdr,
    rating,
    coffeeRating,
    placeRating,
    notes,
    tags,
    bestFor,
    returnVerdict,
    nextOrderNote,
    coffeePhotoPath,
    interiorPhotoPath,
  };
}

export function sanitizeUpdateVisit(input: UpdateVisitInput): UpdateVisitInput {
  const out: UpdateVisitInput = {};
  if (input.visitedAt !== undefined) {
    out.visitedAt = validateIsoDate(input.visitedAt, "visitedAt");
  }
  if (input.menuOrdered !== undefined) {
    out.menuOrdered = validateOptionalText(input.menuOrdered, "menuOrdered", 120);
  }
  if (input.brewMethod !== undefined) {
    out.brewMethod = validateOptionalText(input.brewMethod, "brewMethod", 60);
  }
  if (input.flavorNotes !== undefined) {
    out.flavorNotes = validateTags(input.flavorNotes);
  }
  if (input.priceIdr !== undefined) {
    out.priceIdr = validatePriceIdr(input.priceIdr);
  }
  if (input.rating !== undefined) {
    out.rating = validateRating(input.rating, "rating");
  }
  if (input.coffeeRating !== undefined) {
    out.coffeeRating = validateRating(input.coffeeRating, "coffeeRating");
  }
  if (input.placeRating !== undefined) {
    out.placeRating = validateRating(input.placeRating, "placeRating");
  }
  if (input.notes !== undefined) {
    out.notes = validateOptionalText(input.notes, "notes", 1000);
  }
  if (input.tags !== undefined) {
    out.tags = validateTags(input.tags);
  }
  if (input.bestFor !== undefined) {
    out.bestFor = validateTags(input.bestFor);
  }
  if (input.returnVerdict !== undefined) {
    out.returnVerdict = validateReturnVerdict(input.returnVerdict);
  }
  if (input.nextOrderNote !== undefined) {
    out.nextOrderNote = validateOptionalText(
      input.nextOrderNote,
      "nextOrderNote",
      160
    );
  }
  if (input.coffeePhotoPath !== undefined) {
    out.coffeePhotoPath = validateOptionalText(
      input.coffeePhotoPath,
      "coffeePhotoPath",
      512
    );
  }
  if (input.interiorPhotoPath !== undefined) {
    out.interiorPhotoPath = validateOptionalText(
      input.interiorPhotoPath,
      "interiorPhotoPath",
      512
    );
  }
  return out;
}
