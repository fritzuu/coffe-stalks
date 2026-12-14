import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { KopiRepository } from "./repository";
import { SCHEMA_SQL } from "./schema";
import type { SqlExecutor } from "./types";
import { ValidationError } from "./validation";

function createNodeSqliteExecutor(): SqlExecutor {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA_SQL);

  const normalizeParams = (sql: string, bindValues: unknown[] = []) => {
    const convertedSql = sql.replace(/\$(\d+)/g, "?");
    return { convertedSql, params: bindValues as (string | number | null)[] };
  };

  return {
    async execute(sql: string, bindValues: unknown[] = []) {
      const { convertedSql, params } = normalizeParams(sql, bindValues);
      if (params.length === 0) {
        db.exec(convertedSql);
        return { rowsAffected: 0 };
      }
      const stmt = db.prepare(convertedSql);
      const res = stmt.run(...params);
      return { rowsAffected: Number(res.changes ?? 0) };
    },
    async select<T>(sql: string, bindValues: unknown[] = []) {
      const { convertedSql, params } = normalizeParams(sql, bindValues);
      const stmt = db.prepare(convertedSql);
      return stmt.all(...params) as T[];
    },
  };
}

describe("KopiRepository (SQLite CRUD, Dual Rating, Brew Metadata & Validation)", () => {
  let repo: KopiRepository;

  beforeEach(() => {
    repo = new KopiRepository(createNodeSqliteExecutor());
  });

  it("creates, reads, lists, and updates a place", async () => {
    const created = await repo.createPlace({
      name: "  Kopi Nalar  ",
      area: "Pasar Kliwon, Surakarta",
      latitude: -7.5755,
      longitude: 110.8243,
      status: "wishlist",
    });

    expect(created.name).toBe("Kopi Nalar");
    expect(created.status).toBe("wishlist");
    expect(created.stampStyle).toBeTruthy();

    const fetched = await repo.getPlaceById(created.id);
    expect(fetched?.id).toBe(created.id);

    const updated = await repo.updatePlace(created.id, {
      name: "Kopi Nalar Roastery",
      status: "visited",
    });
    expect(updated?.name).toBe("Kopi Nalar Roastery");
    expect(updated?.status).toBe("visited");

    const visitedOnly = await repo.listPlaces("visited");
    expect(visitedOnly).toHaveLength(1);
    expect(await repo.listPlaces("wishlist")).toHaveLength(0);
  });

  it("rejects invalid coordinates, empty name, invalid dual ratings, and negative price", async () => {
    await expect(
      repo.createPlace({
        name: "   ",
        area: "Solo",
        latitude: -7.5,
        longitude: 110.8,
        status: "visited",
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      repo.createPlace({
        name: "Kopi Utara",
        area: "Solo",
        latitude: 95,
        longitude: 110.8,
        status: "visited",
      })
    ).rejects.toThrow(ValidationError);

    const place = await repo.createPlace({
      name: "Kopi Selatan",
      area: "Solo",
      latitude: -7.56,
      longitude: 110.82,
      status: "visited",
    });

    await expect(
      repo.createVisit({
        placeId: place.id,
        coffeeRating: 6,
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      repo.createVisit({
        placeId: place.id,
        placeRating: 0,
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      repo.createVisit({
        placeId: place.id,
        priceIdr: -5000,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("supports dual ratings, brewMethod, flavorNotes, priceIdr, promotes wishlist, and cascades delete", async () => {
    const place = await repo.createPlace({
      name: "Kopi Tuku",
      area: "Kemang, Jakarta Selatan",
      latitude: -6.2607,
      longitude: 106.8135,
      status: "wishlist",
    });

    const visit1 = await repo.createVisit({
      placeId: place.id,
      visitedAt: "2026-12-10T09:00:00.000Z",
      menuOrdered: "Es Kopi Susu Tetangga",
      brewMethod: "Iced Latte",
      flavorNotes: ["Creamy", "Caramel", "Creamy"],
      priceIdr: 23000,
      coffeeRating: 5,
      placeRating: 4,
      notes: "Creamy dan manisnya pas.",
      tags: ["Cozy", "Cozy", "Slow Bar"],
      coffeePhotoPath: "photos/tuku_coffee_1.jpg",
      interiorPhotoPath: "photos/tuku_interior_1.jpg",
    });

    expect(visit1.tags).toEqual(["Cozy", "Slow Bar"]);
    expect(visit1.brewMethod).toBe("Iced Latte");
    expect(visit1.flavorNotes).toEqual(["Creamy", "Caramel"]);
    expect(visit1.priceIdr).toBe(23000);
    expect(visit1.coffeeRating).toBe(5);
    expect(visit1.placeRating).toBe(4);
    expect(visit1.rating).toBe(5);

    const promoted = await repo.getPlaceById(place.id);
    expect(promoted?.status).toBe("visited");

    await repo.createVisit({
      placeId: place.id,
      visitedAt: "2026-12-12T15:30:00.000Z",
      menuOrdered: "V60 Gayo",
      brewMethod: "V60 / Pour Over",
      flavorNotes: ["Fruity", "Bright"],
      priceIdr: 36000,
      coffeeRating: 4,
      placeRating: 5,
      coffeePhotoPath: "photos/tuku_coffee_2.jpg",
    });

    const enriched = await repo.listPlacesWithVisits();
    expect(enriched).toHaveLength(1);
    expect(enriched[0]?.visitCount).toBe(2);
    expect(enriched[0]?.averageCoffeeRating).toBe(4.5);
    expect(enriched[0]?.averagePlaceRating).toBe(4.5);
    expect(enriched[0]?.averageRating).toBe(4.5);
    expect(enriched[0]?.latestVisit?.menuOrdered).toBe("V60 Gayo");
    expect(enriched[0]?.latestVisit?.priceIdr).toBe(36000);

    const stats = await repo.getStats();
    expect(stats).toEqual({
      totalPlaces: 1,
      visitedPlaces: 1,
      wishlistPlaces: 0,
      uniqueAreas: 1,
      totalStamps: 2,
    });

    const deleted = await repo.deletePlace(place.id);
    expect(deleted.deleted).toBe(true);
    expect(deleted.photoPaths.sort()).toEqual([
      "photos/tuku_coffee_1.jpg",
      "photos/tuku_coffee_2.jpg",
      "photos/tuku_interior_1.jpg",
    ]);
    expect(await repo.listVisitsByPlace(place.id)).toHaveLength(0);
  });
});
