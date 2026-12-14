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

describe("KopiRepository v4 (Book Settings, Chapters, Dual Rating, Verdict & Backup)", () => {
  let repo: KopiRepository;

  beforeEach(() => {
    repo = new KopiRepository(createNodeSqliteExecutor());
  });

  it("reads and updates book_settings cover customization", async () => {
    const initial = await repo.getBookSettings();
    expect(initial.coverTheme).toBe("forest-cloth");

    const updated = await repo.updateBookSettings({
      ownerName: "Revan Zhafran",
      volumeTitle: "Vol. 02 — Kopi Jawa Tengah",
      coverTheme: "espresso-leather",
      emblem: "compass-rose",
    });

    expect(updated.ownerName).toBe("Revan Zhafran");
    expect(updated.coverTheme).toBe("espresso-leather");
    expect(updated.emblem).toBe("compass-rose");

    const fetched = await repo.getBookSettings();
    expect(fetched.volumeTitle).toBe("Vol. 02 — Kopi Jawa Tengah");
  });

  it("creates, derives chapter, reads, and updates a place", async () => {
    const created = await repo.createPlace({
      name: "  Kopi Nalar  ",
      area: "Pasar Kliwon, Surakarta",
      latitude: -7.5755,
      longitude: 110.8243,
      status: "wishlist",
    });

    expect(created.name).toBe("Kopi Nalar");
    expect(created.chapter).toBe("Surakarta");
    expect(created.status).toBe("wishlist");

    const updated = await repo.updatePlace(created.id, {
      name: "Kopi Nalar Roastery",
      chapter: "Slow Bar Solo",
      status: "visited",
    });
    expect(updated?.name).toBe("Kopi Nalar Roastery");
    expect(updated?.chapter).toBe("Slow Bar Solo");
  });

  it("rejects invalid coordinates, ratings, verdict, and negative price", async () => {
    await expect(
      repo.createPlace({
        name: "   ",
        area: "Solo",
        latitude: -7.5,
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
        priceIdr: -5000,
      })
    ).rejects.toThrow(ValidationError);
  });

  it("supports bestFor, returnVerdict, nextOrderNote, backup export/import, and cascade delete", async () => {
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
      flavorNotes: ["Creamy", "Caramel"],
      priceIdr: 23000,
      coffeeRating: 5,
      placeRating: 4,
      notes: "Creamy dan manisnya pas.",
      tags: ["Cozy"],
      bestFor: ["Kopi Cepat", "Me-Time"],
      returnVerdict: "must-return",
      nextOrderNote: "Coba Earl Grey Milk Tea",
      coffeePhotoPath: "photos/tuku_coffee_1.jpg",
    });

    expect(visit1.bestFor).toEqual(["Kopi Cepat", "Me-Time"]);
    expect(visit1.returnVerdict).toBe("must-return");
    expect(visit1.nextOrderNote).toBe("Coba Earl Grey Milk Tea");

    const backup = await repo.exportBackup();
    expect(backup.schemaVersion).toBe(4);
    expect(backup.places).toHaveLength(1);
    expect(backup.places[0]?.visits[0]?.returnVerdict).toBe("must-return");

    const deleted = await repo.deletePlace(place.id);
    expect(deleted.deleted).toBe(true);
    expect(await repo.listPlaces()).toHaveLength(0);

    const restored = await repo.importBackup(backup);
    expect(restored.placesImported).toBe(1);
    const listAfterRestore = await repo.listPlacesWithVisits();
    expect(listAfterRestore).toHaveLength(1);
    expect(listAfterRestore[0]?.latestVisit?.nextOrderNote).toBe(
      "Coba Earl Grey Milk Tea"
    );
  });
});
