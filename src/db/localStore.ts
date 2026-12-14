import { SNAPSHOT_PLACES, computeStats } from "../features/passport/mockData";
import { deleteStoredPhotos } from "../lib/photo";
import { DEFAULT_BOOK_SETTINGS, KopiRepository } from "./repository";
import { createTauriSqlExecutor, isTauriRuntime } from "./tauriExecutor";
import type {
  AlbumBackupData,
  BookSettings,
  CreatePlaceInput,
  CreateVisitInput,
  PassportStats,
  Place,
  PlaceWithVisits,
  UpdateBookSettingsInput,
  UpdatePlaceInput,
  UpdateVisitInput,
  Visit,
} from "./types";
import {
  deriveChapterFromArea,
  sanitizeBookSettings,
  sanitizeCreatePlace,
  sanitizeCreateVisit,
  sanitizeUpdatePlace,
  sanitizeUpdateVisit,
} from "./validation";

const LEGACY_KEYS = [
  "coffestalks_places_v3",
  "coffestalks_places_v2",
  "coffestalks_places_v1",
];
const STORAGE_KEY = "coffestalks_places_v4";
const BOOK_SETTINGS_KEY = "coffestalks_book_settings_v4";

export interface CoffeStalksStore {
  getBookSettings(): Promise<BookSettings>;
  updateBookSettings(input: UpdateBookSettingsInput): Promise<BookSettings>;
  listPlacesWithVisits(): Promise<PlaceWithVisits[]>;
  getStats(): Promise<PassportStats>;
  createPlace(input: CreatePlaceInput): Promise<Place>;
  updatePlace(id: string, input: UpdatePlaceInput): Promise<Place | null>;
  deletePlace(id: string): Promise<boolean>;
  createVisit(input: CreateVisitInput): Promise<Visit>;
  updateVisit(id: string, input: UpdateVisitInput): Promise<Visit | null>;
  deleteVisit(id: string): Promise<boolean>;
  exportBackup(): Promise<AlbumBackupData>;
  importBackup(backup: AlbumBackupData): Promise<{ placesImported: number }>;
}

function generateLocalId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeVisit(v: Visit): Visit {
  return {
    ...v,
    brewMethod: v.brewMethod ?? null,
    flavorNotes: Array.isArray(v.flavorNotes) ? v.flavorNotes : [],
    priceIdr: typeof v.priceIdr === "number" ? v.priceIdr : null,
    tags: Array.isArray(v.tags) ? v.tags : [],
    bestFor: Array.isArray(v.bestFor) ? v.bestFor : [],
    returnVerdict: v.returnVerdict ?? null,
    nextOrderNote: v.nextOrderNote ?? null,
  };
}

function recomputePlaceAggregates(place: PlaceWithVisits): PlaceWithVisits {
  const visits = [...place.visits]
    .map(normalizeVisit)
    .sort((a, b) => b.visitedAt.localeCompare(a.visitedAt));
  const avg = (nums: Array<number | null>): number | null => {
    const valid = nums.filter((n): n is number => n !== null);
    if (valid.length === 0) return null;
    return Math.round((valid.reduce((s, n) => s + n, 0) / valid.length) * 10) / 10;
  };

  const averageCoffeeRating = avg(visits.map((v) => v.coffeeRating));
  const averagePlaceRating = avg(visits.map((v) => v.placeRating));
  const averageRating = avg(
    visits.map((v) =>
      v.coffeeRating !== null && v.placeRating !== null
        ? (v.coffeeRating + v.placeRating) / 2
        : v.rating
    )
  );

  return {
    ...place,
    chapter: place.chapter ?? deriveChapterFromArea(place.area),
    visits,
    visitCount: visits.length,
    latestVisit: visits[0] ?? null,
    averageRating,
    averageCoffeeRating,
    averagePlaceRating,
  };
}

class BrowserLocalStore implements CoffeStalksStore {
  private loadSettings(): BookSettings {
    if (typeof window === "undefined") return { ...DEFAULT_BOOK_SETTINGS };
    try {
      const raw = window.localStorage.getItem(BOOK_SETTINGS_KEY);
      if (!raw) return { ...DEFAULT_BOOK_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<BookSettings>;
      return {
        ownerName: parsed.ownerName || DEFAULT_BOOK_SETTINGS.ownerName,
        volumeTitle: parsed.volumeTitle || DEFAULT_BOOK_SETTINGS.volumeTitle,
        coverTheme: parsed.coverTheme || DEFAULT_BOOK_SETTINGS.coverTheme,
        emblem: parsed.emblem || DEFAULT_BOOK_SETTINGS.emblem,
        updatedAt: parsed.updatedAt || DEFAULT_BOOK_SETTINGS.updatedAt,
      };
    } catch {
      return { ...DEFAULT_BOOK_SETTINGS };
    }
  }

  private saveSettings(settings: BookSettings): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(BOOK_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }

  async getBookSettings(): Promise<BookSettings> {
    return this.loadSettings();
  }

  async updateBookSettings(input: UpdateBookSettingsInput): Promise<BookSettings> {
    const current = this.loadSettings();
    const clean = sanitizeBookSettings(input);
    const next: BookSettings = {
      ownerName: clean.ownerName ?? current.ownerName,
      volumeTitle: clean.volumeTitle ?? current.volumeTitle,
      coverTheme: clean.coverTheme ?? current.coverTheme,
      emblem: clean.emblem ?? current.emblem,
      updatedAt: new Date().toISOString(),
    };
    this.saveSettings(next);
    return next;
  }

  private loadAll(): PlaceWithVisits[] {
    if (typeof window === "undefined") return SNAPSHOT_PLACES;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        let userPlaces: PlaceWithVisits[] = [];
        for (const legacyKey of LEGACY_KEYS) {
          const legacyRaw = window.localStorage.getItem(legacyKey);
          if (!legacyRaw) continue;
          try {
            const legacyParsed = JSON.parse(legacyRaw) as PlaceWithVisits[];
            if (Array.isArray(legacyParsed)) {
              userPlaces = legacyParsed.filter((p) => !p.id.startsWith("plc_demo_"));
              break;
            }
          } catch {
            // ignore corrupted legacy data
          }
        }
        const merged = [...userPlaces, ...SNAPSHOT_PLACES].map(recomputePlaceAggregates);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      }
      const parsed = JSON.parse(raw) as PlaceWithVisits[];
      if (!Array.isArray(parsed)) return SNAPSHOT_PLACES;
      return parsed.map(recomputePlaceAggregates);
    } catch {
      return SNAPSHOT_PLACES.map(recomputePlaceAggregates);
    }
  }

  private saveAll(places: PlaceWithVisits[]): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(places));
    } catch {
      // Ignore quota errors in browser preview mode
    }
  }

  async listPlacesWithVisits(): Promise<PlaceWithVisits[]> {
    return this.loadAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getStats(): Promise<PassportStats> {
    return computeStats(this.loadAll());
  }

  async createPlace(input: CreatePlaceInput): Promise<Place> {
    const clean = sanitizeCreatePlace(input);
    const now = new Date().toISOString();
    const id = input.id?.trim() || generateLocalId("plc");
    const created: PlaceWithVisits = {
      id,
      name: clean.name,
      area: clean.area,
      chapter: clean.chapter,
      latitude: clean.latitude,
      longitude: clean.longitude,
      status: clean.status,
      stampStyle: clean.stampStyle,
      createdAt: now,
      updatedAt: now,
      visits: [],
      visitCount: 0,
      latestVisit: null,
      averageRating: null,
      averageCoffeeRating: null,
      averagePlaceRating: null,
    };

    const all = this.loadAll();
    all.unshift(created);
    this.saveAll(all);
    return created;
  }

  async updatePlace(id: string, input: UpdatePlaceInput): Promise<Place | null> {
    const clean = sanitizeUpdatePlace(input);
    const all = this.loadAll();
    const idx = all.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const existing = all[idx];
    if (!existing) return null;

    const nextArea = clean.area ?? existing.area;
    const updated: PlaceWithVisits = recomputePlaceAggregates({
      ...existing,
      name: clean.name ?? existing.name,
      area: nextArea,
      chapter:
        input.chapter !== undefined
          ? (clean.chapter ?? deriveChapterFromArea(nextArea))
          : existing.chapter,
      latitude: clean.latitude ?? existing.latitude,
      longitude: clean.longitude ?? existing.longitude,
      status: clean.status ?? existing.status,
      stampStyle: clean.stampStyle ?? existing.stampStyle,
      updatedAt: new Date().toISOString(),
    });
    all[idx] = updated;
    this.saveAll(all);
    return updated;
  }

  async deletePlace(id: string): Promise<boolean> {
    const all = this.loadAll();
    const next = all.filter((p) => p.id !== id);
    if (next.length === all.length) return false;
    this.saveAll(next);
    return true;
  }

  async createVisit(input: CreateVisitInput): Promise<Visit> {
    const clean = sanitizeCreateVisit(input);
    const all = this.loadAll();
    const idx = all.findIndex((p) => p.id === clean.placeId);
    if (idx === -1) {
      throw new Error(`Tempat dengan id '${clean.placeId}' tidak ditemukan.`);
    }

    const existing = all[idx];
    if (!existing) {
      throw new Error(`Tempat dengan id '${clean.placeId}' tidak ditemukan.`);
    }

    const now = new Date().toISOString();
    const visit: Visit = {
      id: input.id?.trim() || generateLocalId("vst"),
      placeId: clean.placeId,
      visitedAt: clean.visitedAt,
      menuOrdered: clean.menuOrdered,
      brewMethod: clean.brewMethod,
      flavorNotes: clean.flavorNotes,
      priceIdr: clean.priceIdr,
      rating: clean.rating,
      coffeeRating: clean.coffeeRating,
      placeRating: clean.placeRating,
      notes: clean.notes,
      tags: clean.tags,
      bestFor: clean.bestFor,
      returnVerdict: clean.returnVerdict,
      nextOrderNote: clean.nextOrderNote,
      coffeePhotoPath: clean.coffeePhotoPath,
      interiorPhotoPath: clean.interiorPhotoPath,
      createdAt: now,
    };

    all[idx] = recomputePlaceAggregates({
      ...existing,
      status: "visited",
      updatedAt: now,
      visits: [visit, ...existing.visits],
    });
    this.saveAll(all);
    return visit;
  }

  async updateVisit(id: string, input: UpdateVisitInput): Promise<Visit | null> {
    const clean = sanitizeUpdateVisit(input);
    const all = this.loadAll();
    for (let i = 0; i < all.length; i += 1) {
      const place = all[i];
      if (!place) continue;
      const vIdx = place.visits.findIndex((v) => v.id === id);
      if (vIdx === -1) continue;
      const existing = place.visits[vIdx];
      if (!existing) continue;

      const updatedVisit: Visit = {
        ...existing,
        visitedAt: clean.visitedAt ?? existing.visitedAt,
        menuOrdered:
          input.menuOrdered !== undefined
            ? (clean.menuOrdered ?? null)
            : existing.menuOrdered,
        brewMethod:
          input.brewMethod !== undefined
            ? (clean.brewMethod ?? null)
            : existing.brewMethod,
        flavorNotes: clean.flavorNotes ?? existing.flavorNotes,
        priceIdr:
          input.priceIdr !== undefined
            ? (clean.priceIdr ?? null)
            : existing.priceIdr,
        coffeeRating:
          input.coffeeRating !== undefined
            ? (clean.coffeeRating ?? null)
            : existing.coffeeRating,
        placeRating:
          input.placeRating !== undefined
            ? (clean.placeRating ?? null)
            : existing.placeRating,
        rating:
          input.rating !== undefined ? (clean.rating ?? null) : existing.rating,
        notes:
          input.notes !== undefined ? (clean.notes ?? null) : existing.notes,
        tags: clean.tags ?? existing.tags,
        bestFor: clean.bestFor ?? existing.bestFor,
        returnVerdict:
          input.returnVerdict !== undefined
            ? (clean.returnVerdict ?? null)
            : existing.returnVerdict,
        nextOrderNote:
          input.nextOrderNote !== undefined
            ? (clean.nextOrderNote ?? null)
            : existing.nextOrderNote,
        coffeePhotoPath:
          input.coffeePhotoPath !== undefined
            ? (clean.coffeePhotoPath ?? null)
            : existing.coffeePhotoPath,
        interiorPhotoPath:
          input.interiorPhotoPath !== undefined
            ? (clean.interiorPhotoPath ?? null)
            : existing.interiorPhotoPath,
      };

      const nextVisits = [...place.visits];
      nextVisits[vIdx] = updatedVisit;
      all[i] = recomputePlaceAggregates({
        ...place,
        visits: nextVisits,
        updatedAt: new Date().toISOString(),
      });
      this.saveAll(all);
      return updatedVisit;
    }
    return null;
  }

  async deleteVisit(id: string): Promise<boolean> {
    const all = this.loadAll();
    for (let i = 0; i < all.length; i += 1) {
      const place = all[i];
      if (!place) continue;
      const nextVisits = place.visits.filter((v) => v.id !== id);
      if (nextVisits.length !== place.visits.length) {
        all[i] = recomputePlaceAggregates({
          ...place,
          visits: nextVisits,
          updatedAt: new Date().toISOString(),
        });
        this.saveAll(all);
        return true;
      }
    }
    return false;
  }

  async exportBackup(): Promise<AlbumBackupData> {
    return {
      schemaVersion: 4,
      exportedAt: new Date().toISOString(),
      bookSettings: this.loadSettings(),
      places: this.loadAll(),
    };
  }

  async importBackup(backup: AlbumBackupData): Promise<{ placesImported: number }> {
    await this.updateBookSettings({
      ownerName: backup.bookSettings.ownerName,
      volumeTitle: backup.bookSettings.volumeTitle,
      coverTheme: backup.bookSettings.coverTheme,
      emblem: backup.bookSettings.emblem,
    });

    const current = this.loadAll();
    const existingIds = new Set(current.map((p) => p.id));
    let imported = 0;

    for (const p of backup.places) {
      if (!existingIds.has(p.id)) {
        current.unshift(recomputePlaceAggregates(p));
        existingIds.add(p.id);
        imported += 1;
      }
    }
    this.saveAll(current);
    return { placesImported: imported };
  }
}

class TauriSqliteStore implements CoffeStalksStore {
  private readonly repo: KopiRepository;

  constructor(repo: KopiRepository) {
    this.repo = repo;
  }

  getBookSettings(): Promise<BookSettings> {
    return this.repo.getBookSettings();
  }

  updateBookSettings(input: UpdateBookSettingsInput): Promise<BookSettings> {
    return this.repo.updateBookSettings(input);
  }

  listPlacesWithVisits(): Promise<PlaceWithVisits[]> {
    return this.repo.listPlacesWithVisits();
  }

  getStats(): Promise<PassportStats> {
    return this.repo.getStats();
  }

  createPlace(input: CreatePlaceInput): Promise<Place> {
    return this.repo.createPlace(input);
  }

  updatePlace(id: string, input: UpdatePlaceInput): Promise<Place | null> {
    return this.repo.updatePlace(id, input);
  }

  async deletePlace(id: string): Promise<boolean> {
    const res = await this.repo.deletePlace(id);
    if (res.deleted && res.photoPaths.length > 0) {
      await deleteStoredPhotos(res.photoPaths);
    }
    return res.deleted;
  }

  createVisit(input: CreateVisitInput): Promise<Visit> {
    return this.repo.createVisit(input);
  }

  updateVisit(id: string, input: UpdateVisitInput): Promise<Visit | null> {
    return this.repo.updateVisit(id, input);
  }

  async deleteVisit(id: string): Promise<boolean> {
    const res = await this.repo.deleteVisit(id);
    if (res.deleted && res.photoPaths.length > 0) {
      await deleteStoredPhotos(res.photoPaths);
    }
    return res.deleted;
  }

  exportBackup(): Promise<AlbumBackupData> {
    return this.repo.exportBackup();
  }

  importBackup(backup: AlbumBackupData): Promise<{ placesImported: number }> {
    return this.repo.importBackup(backup);
  }
}

let cachedStorePromise: Promise<CoffeStalksStore> | null = null;

export function getCoffeStalksStore(): Promise<CoffeStalksStore> {
  if (!cachedStorePromise) {
    cachedStorePromise = (async () => {
      if (isTauriRuntime()) {
        try {
          const executor = await createTauriSqlExecutor();
          return new TauriSqliteStore(new KopiRepository(executor));
        } catch {
          return new BrowserLocalStore();
        }
      }
      return new BrowserLocalStore();
    })();
  }
  return cachedStorePromise;
}
