import Database from "@tauri-apps/plugin-sql";
import { DB_URL } from "./schema";
import type { SqlExecutor } from "./types";

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    "__TAURI_INTERNALS__" in window
  );
}

export async function createTauriSqlExecutor(): Promise<SqlExecutor> {
  const db = await Database.load(DB_URL);
  await db.execute("PRAGMA foreign_keys = ON");

  return {
    async execute(sql: string, bindValues: unknown[] = []) {
      const res = await db.execute(sql, bindValues);
      return { rowsAffected: res.rowsAffected };
    },
    async select<T>(sql: string, bindValues: unknown[] = []) {
      return db.select<T[]>(sql, bindValues);
    },
  };
}
