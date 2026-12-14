import type {
  AlbumBackupData,
  BookSettings,
  CoverEmblem,
  CoverTheme,
  CreatePlaceInput,
  CreateVisitInput,
  PassportStats,
  Place,
  PlaceStatus,
  PlaceWithVisits,
  ReturnVerdict,
  SqlExecutor,
  StampStyle,
  UpdateBookSettingsInput,
  UpdatePlaceInput,
  UpdateVisitInput,
  Visit,
} from "./types";
import {
  deriveChapterFromArea,
  deriveOverallRating,
  sanitizeBookSettings,
  sanitizeCreatePlace,
  sanitizeCreateVisit,
  sanitizeUpdatePlace,
  sanitizeUpdateVisit,
} from "./validation";

interface PlaceRow {
  id: string;
  name: string;
  area: string;
  chapter: string | null;
  latitude: number;
  longitude: number;
  status: PlaceStatus;
  stamp_style: StampStyle;
  created_at: string;
  updated_at: string;
}

interface VisitRow {
  id: string;
  place_id: string;
  visited_at: string;
  menu_ordered: string | null;
  brew_method: string | null;
  flavor_notes_json: string | null;
  price_idr: number | null;
  rating: number | null;
  coffee_rating: number | null;
  place_rating: number | null;
  notes: string | null;
  tags_json: string;
  best_for_json: string | null;
  return_verdict: ReturnVerdict | null;
  next_order_note: string | null;
  coffee_photo_path: string | null;
  interior_photo_path: string | null;
  created_at: string;
}

interface BookSettingsRow {
  id: number;
  owner_name: string;
  volume_title: string;
  cover_theme: CoverTheme;
  emblem: CoverEmblem;
  updated_at: string;
}

const PLACE_SELECT_COLS = `id, name, area, chapter, latitude, longitude, status, stamp_style, created_at, updated_at`;
const VISIT_SELECT_COLS = `id, place_id, visited_at, menu_ordered, brew_method, flavor_notes_json, price_idr, rating, coffee_rating, place_rating, notes, tags_json, best_for_json, return_verdict, next_order_note, coffee_photo_path, interior_photo_path, created_at`;

export const DEFAULT_BOOK_SETTINGS: BookSettings = {
  ownerName: "Penjelajah Kopi",
  volumeTitle: "Vol. 01 — Jejak Kopi 2026",
  coverTheme: "forest-cloth",
  emblem: "coffee-seal",
  updatedAt: "2026-12-14T00:00:00.000Z",
};

function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function mapPlaceRow(row: PlaceRow): Place {
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    chapter: row.chapter ?? deriveChapterFromArea(row.area),
    latitude: row.latitude,
    longitude: row.longitude,
    status: row.status,
    stampStyle: row.stamp_style,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseStringArrayJson(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
    return [];
  } catch {
    return [];
  }
}

function mapVisitRow(row: VisitRow): Visit {
  const coffeeRating = row.coffee_rating ?? row.rating;
  const placeRating = row.place_rating ?? row.rating;
  const rating = deriveOverallRating(row.rating, coffeeRating, placeRating);

  return {
    id: row.id,
    placeId: row.place_id,
    visitedAt: row.visited_at,
    menuOrdered: row.menu_ordered,
    brewMethod: row.brew_method ?? null,
    flavorNotes: parseStringArrayJson(row.flavor_notes_json),
    priceIdr: row.price_idr ?? null,
    rating,
    coffeeRating,
    placeRating,
    notes: row.notes,
    tags: parseStringArrayJson(row.tags_json),
    bestFor: parseStringArrayJson(row.best_for_json),
    returnVerdict: row.return_verdict ?? null,
    nextOrderNote: row.next_order_note ?? null,
    coffeePhotoPath: row.coffee_photo_path,
    interiorPhotoPath: row.interior_photo_path,
    createdAt: row.created_at,
  };
}

function averageOf(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null);
  if (valid.length === 0) return null;
  const avg = valid.reduce((sum, v) => sum + v, 0) / valid.length;
  return Math.round(avg * 10) / 10;
}

export class KopiRepository {
  private readonly sql: SqlExecutor;

  constructor(executor: SqlExecutor) {
    this.sql = executor;
  }

  async getBookSettings(): Promise<BookSettings> {
    const rows = await this.sql.select<BookSettingsRow>(
      `SELECT id, owner_name, volume_title, cover_theme, emblem, updated_at
       FROM book_settings WHERE id = 1`
    );
    const row = rows[0];
    if (!row) return { ...DEFAULT_BOOK_SETTINGS };
    return {
      ownerName: row.owner_name,
      volumeTitle: row.volume_title,
      coverTheme: row.cover_theme,
      emblem: row.emblem,
      updatedAt: row.updated_at,
    };
  }

  async updateBookSettings(input: UpdateBookSettingsInput): Promise<BookSettings> {
    const existing = await this.getBookSettings();
    const clean = sanitizeBookSettings(input);
    const next: BookSettings = {
      ownerName: clean.ownerName ?? existing.ownerName,
      volumeTitle: clean.volumeTitle ?? existing.volumeTitle,
      coverTheme: clean.coverTheme ?? existing.coverTheme,
      emblem: clean.emblem ?? existing.emblem,
      updatedAt: new Date().toISOString(),
    };

    await this.sql.execute(
      `INSERT INTO book_settings (id, owner_name, volume_title, cover_theme, emblem, updated_at)
       VALUES (1, $1, $2, $3, $4, $5)
       ON CONFLICT(id) DO UPDATE SET
         owner_name = excluded.owner_name,
         volume_title = excluded.volume_title,
         cover_theme = excluded.cover_theme,
         emblem = excluded.emblem,
         updated_at = excluded.updated_at`,
      [
        next.ownerName,
        next.volumeTitle,
        next.coverTheme,
        next.emblem,
        next.updatedAt,
      ]
    );
    return next;
  }

  async createPlace(input: CreatePlaceInput): Promise<Place> {
    const clean = sanitizeCreatePlace(input);
    const id = input.id?.trim() || generateId("plc");
    const now = new Date().toISOString();

    await this.sql.execute(
      `INSERT INTO places (id, name, area, chapter, latitude, longitude, status, stamp_style, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        id,
        clean.name,
        clean.area,
        clean.chapter,
        clean.latitude,
        clean.longitude,
        clean.status,
        clean.stampStyle,
        now,
        now,
      ]
    );

    const created = await this.getPlaceById(id);
    if (!created) {
      throw new Error("Gagal membaca tempat yang baru disimpan.");
    }
    return created;
  }

  async getPlaceById(id: string): Promise<Place | null> {
    const rows = await this.sql.select<PlaceRow>(
      `SELECT ${PLACE_SELECT_COLS} FROM places WHERE id = $1`,
      [id]
    );
    const row = rows[0];
    return row ? mapPlaceRow(row) : null;
  }

  async listPlaces(status?: PlaceStatus): Promise<Place[]> {
    const rows = status
      ? await this.sql.select<PlaceRow>(
          `SELECT ${PLACE_SELECT_COLS} FROM places WHERE status = $1 ORDER BY updated_at DESC`,
          [status]
        )
      : await this.sql.select<PlaceRow>(
          `SELECT ${PLACE_SELECT_COLS} FROM places ORDER BY updated_at DESC`
        );
    return rows.map(mapPlaceRow);
  }

  async updatePlace(id: string, input: UpdatePlaceInput): Promise<Place | null> {
    const existing = await this.getPlaceById(id);
    if (!existing) return null;

    const clean = sanitizeUpdatePlace(input);
    const updatedAt = new Date().toISOString();
    const nextArea = clean.area ?? existing.area;
    const nextChapter =
      input.chapter !== undefined
        ? (clean.chapter ?? deriveChapterFromArea(nextArea))
        : existing.chapter;

    await this.sql.execute(
      `UPDATE places
       SET name = $1, area = $2, chapter = $3, latitude = $4, longitude = $5, status = $6, stamp_style = $7, updated_at = $8
       WHERE id = $9`,
      [
        clean.name ?? existing.name,
        nextArea,
        nextChapter,
        clean.latitude ?? existing.latitude,
        clean.longitude ?? existing.longitude,
        clean.status ?? existing.status,
        clean.stampStyle ?? existing.stampStyle,
        updatedAt,
        id,
      ]
    );

    return this.getPlaceById(id);
  }

  async deletePlace(id: string): Promise<{ deleted: boolean; photoPaths: string[] }> {
    const visits = await this.listVisitsByPlace(id);
    const photoPaths: string[] = [];
    for (const v of visits) {
      if (v.coffeePhotoPath) photoPaths.push(v.coffeePhotoPath);
      if (v.interiorPhotoPath) photoPaths.push(v.interiorPhotoPath);
    }

    await this.sql.execute(`PRAGMA foreign_keys = ON`);
    const result = await this.sql.execute(`DELETE FROM places WHERE id = $1`, [id]);
    return {
      deleted: result.rowsAffected > 0,
      photoPaths,
    };
  }

  async createVisit(input: CreateVisitInput): Promise<Visit> {
    const clean = sanitizeCreateVisit(input);
    const place = await this.getPlaceById(clean.placeId);
    if (!place) {
      throw new Error(`Tempat dengan id '${clean.placeId}' tidak ditemukan.`);
    }

    const id = input.id?.trim() || generateId("vst");
    const now = new Date().toISOString();

    await this.sql.execute(
      `INSERT INTO visits (
         id, place_id, visited_at, menu_ordered, brew_method, flavor_notes_json,
         price_idr, rating, coffee_rating, place_rating, notes, tags_json,
         best_for_json, return_verdict, next_order_note,
         coffee_photo_path, interior_photo_path, created_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
      [
        id,
        clean.placeId,
        clean.visitedAt,
        clean.menuOrdered,
        clean.brewMethod,
        JSON.stringify(clean.flavorNotes),
        clean.priceIdr,
        clean.rating,
        clean.coffeeRating,
        clean.placeRating,
        clean.notes,
        JSON.stringify(clean.tags),
        JSON.stringify(clean.bestFor),
        clean.returnVerdict,
        clean.nextOrderNote,
        clean.coffeePhotoPath,
        clean.interiorPhotoPath,
        now,
      ]
    );

    if (place.status !== "visited") {
      await this.updatePlace(place.id, { status: "visited" });
    } else {
      await this.sql.execute(`UPDATE places SET updated_at = $1 WHERE id = $2`, [
        now,
        place.id,
      ]);
    }

    const created = await this.getVisitById(id);
    if (!created) {
      throw new Error("Gagal membaca kunjungan yang baru disimpan.");
    }
    return created;
  }

  async getVisitById(id: string): Promise<Visit | null> {
    const rows = await this.sql.select<VisitRow>(
      `SELECT ${VISIT_SELECT_COLS} FROM visits WHERE id = $1`,
      [id]
    );
    const row = rows[0];
    return row ? mapVisitRow(row) : null;
  }

  async listVisitsByPlace(placeId: string): Promise<Visit[]> {
    const rows = await this.sql.select<VisitRow>(
      `SELECT ${VISIT_SELECT_COLS} FROM visits WHERE place_id = $1 ORDER BY visited_at DESC`,
      [placeId]
    );
    return rows.map(mapVisitRow);
  }

  async updateVisit(id: string, input: UpdateVisitInput): Promise<Visit | null> {
    const existing = await this.getVisitById(id);
    if (!existing) return null;

    const clean = sanitizeUpdateVisit(input);
    const nextVisitedAt = clean.visitedAt ?? existing.visitedAt;
    const nextMenu =
      input.menuOrdered !== undefined ? (clean.menuOrdered ?? null) : existing.menuOrdered;
    const nextBrewMethod =
      input.brewMethod !== undefined ? (clean.brewMethod ?? null) : existing.brewMethod;
    const nextFlavorNotes = clean.flavorNotes ?? existing.flavorNotes;
    const nextPriceIdr =
      input.priceIdr !== undefined ? (clean.priceIdr ?? null) : existing.priceIdr;
    const nextCoffeeRating =
      input.coffeeRating !== undefined
        ? (clean.coffeeRating ?? null)
        : existing.coffeeRating;
    const nextPlaceRating =
      input.placeRating !== undefined
        ? (clean.placeRating ?? null)
        : existing.placeRating;
    const nextRating =
      input.rating !== undefined
        ? (clean.rating ?? null)
        : deriveOverallRating(null, nextCoffeeRating, nextPlaceRating) ?? existing.rating;
    const nextNotes =
      input.notes !== undefined ? (clean.notes ?? null) : existing.notes;
    const nextTags = clean.tags ?? existing.tags;
    const nextBestFor = clean.bestFor ?? existing.bestFor;
    const nextVerdict =
      input.returnVerdict !== undefined
        ? (clean.returnVerdict ?? null)
        : existing.returnVerdict;
    const nextOrderNote =
      input.nextOrderNote !== undefined
        ? (clean.nextOrderNote ?? null)
        : existing.nextOrderNote;
    const nextCoffeePhoto =
      input.coffeePhotoPath !== undefined
        ? (clean.coffeePhotoPath ?? null)
        : existing.coffeePhotoPath;
    const nextInteriorPhoto =
      input.interiorPhotoPath !== undefined
        ? (clean.interiorPhotoPath ?? null)
        : existing.interiorPhotoPath;

    await this.sql.execute(
      `UPDATE visits
       SET visited_at = $1, menu_ordered = $2, brew_method = $3, flavor_notes_json = $4,
           price_idr = $5, rating = $6, coffee_rating = $7, place_rating = $8, notes = $9,
           tags_json = $10, best_for_json = $11, return_verdict = $12, next_order_note = $13,
           coffee_photo_path = $14, interior_photo_path = $15
       WHERE id = $16`,
      [
        nextVisitedAt,
        nextMenu,
        nextBrewMethod,
        JSON.stringify(nextFlavorNotes),
        nextPriceIdr,
        nextRating,
        nextCoffeeRating,
        nextPlaceRating,
        nextNotes,
        JSON.stringify(nextTags),
        JSON.stringify(nextBestFor),
        nextVerdict,
        nextOrderNote,
        nextCoffeePhoto,
        nextInteriorPhoto,
        id,
      ]
    );

    return this.getVisitById(id);
  }

  async deleteVisit(id: string): Promise<{ deleted: boolean; photoPaths: string[] }> {
    const existing = await this.getVisitById(id);
    if (!existing) return { deleted: false, photoPaths: [] };

    const photoPaths: string[] = [];
    if (existing.coffeePhotoPath) photoPaths.push(existing.coffeePhotoPath);
    if (existing.interiorPhotoPath) photoPaths.push(existing.interiorPhotoPath);

    const result = await this.sql.execute(`DELETE FROM visits WHERE id = $1`, [id]);
    return {
      deleted: result.rowsAffected > 0,
      photoPaths,
    };
  }

  async listPlacesWithVisits(status?: PlaceStatus): Promise<PlaceWithVisits[]> {
    const places = await this.listPlaces(status);
    const visitsRows = await this.sql.select<VisitRow>(
      `SELECT ${VISIT_SELECT_COLS} FROM visits ORDER BY visited_at DESC`
    );

    const visitsByPlace = new Map<string, Visit[]>();
    for (const row of visitsRows) {
      const visit = mapVisitRow(row);
      const list = visitsByPlace.get(visit.placeId) ?? [];
      list.push(visit);
      visitsByPlace.set(visit.placeId, list);
    }

    return places.map((place) => {
      const visits = visitsByPlace.get(place.id) ?? [];
      const averageCoffeeRating = averageOf(visits.map((v) => v.coffeeRating));
      const averagePlaceRating = averageOf(visits.map((v) => v.placeRating));
      const perVisitOverall = visits.map((v) => {
        if (v.coffeeRating !== null && v.placeRating !== null) {
          return (v.coffeeRating + v.placeRating) / 2;
        }
        return v.rating;
      });
      const averageRating = averageOf(perVisitOverall);

      return {
        ...place,
        visits,
        visitCount: visits.length,
        latestVisit: visits[0] ?? null,
        averageRating,
        averageCoffeeRating,
        averagePlaceRating,
      };
    });
  }

  async getStats(): Promise<PassportStats> {
    const places = await this.listPlacesWithVisits();
    const visited = places.filter((p) => p.status === "visited");
    const wishlist = places.filter((p) => p.status === "wishlist");
    const uniqueAreas = new Set(
      visited.map((p) => p.area.trim().toLowerCase())
    ).size;
    const totalStamps = visited.reduce((sum, p) => sum + Math.max(1, p.visitCount), 0);

    return {
      totalPlaces: places.length,
      visitedPlaces: visited.length,
      wishlistPlaces: wishlist.length,
      uniqueAreas,
      totalStamps,
    };
  }

  async exportBackup(): Promise<AlbumBackupData> {
    const [bookSettings, places] = await Promise.all([
      this.getBookSettings(),
      this.listPlacesWithVisits(),
    ]);
    return {
      schemaVersion: 4,
      exportedAt: new Date().toISOString(),
      bookSettings,
      places,
    };
  }

  async importBackup(backup: AlbumBackupData): Promise<{ placesImported: number }> {
    await this.updateBookSettings({
      ownerName: backup.bookSettings.ownerName,
      volumeTitle: backup.bookSettings.volumeTitle,
      coverTheme: backup.bookSettings.coverTheme,
      emblem: backup.bookSettings.emblem,
    });

    let imported = 0;
    for (const p of backup.places) {
      const existing = await this.getPlaceById(p.id);
      if (!existing) {
        await this.createPlace({
          id: p.id,
          name: p.name,
          area: p.area,
          chapter: p.chapter,
          latitude: p.latitude,
          longitude: p.longitude,
          status: p.status,
          stampStyle: p.stampStyle,
        });
        imported += 1;
      }

      for (const v of p.visits) {
        const existingVisit = await this.getVisitById(v.id);
        if (!existingVisit) {
          await this.createVisit({
            id: v.id,
            placeId: p.id,
            visitedAt: v.visitedAt,
            menuOrdered: v.menuOrdered,
            brewMethod: v.brewMethod,
            flavorNotes: v.flavorNotes,
            priceIdr: v.priceIdr,
            rating: v.rating,
            coffeeRating: v.coffeeRating,
            placeRating: v.placeRating,
            notes: v.notes,
            tags: v.tags,
            bestFor: v.bestFor,
            returnVerdict: v.returnVerdict,
            nextOrderNote: v.nextOrderNote,
            coffeePhotoPath: v.coffeePhotoPath,
            interiorPhotoPath: v.interiorPhotoPath,
          });
        }
      }
    }

    return { placesImported: imported };
  }
}
