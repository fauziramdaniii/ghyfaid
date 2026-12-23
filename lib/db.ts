import { mkdirSync } from "node:fs";
import type { Pool, PoolClient } from "pg";
import type { PGlite } from "@electric-sql/pglite";

export type Row = Record<string, any>;
export type Query = <T = Row>(text: string, params?: unknown[]) => Promise<T[]>;
type Db = { query: Query; tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T>; exec: (sql: string) => Promise<void>; close: () => Promise<void> };

async function connect(): Promise<Db> {
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import("pg");
    const pool: Pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
    const run = (c: Pool | PoolClient): Query => async (text, params) => (await c.query(text, params as any[])).rows as any;
    return {
      query: run(pool),
      exec: async (sql) => { await pool.query(sql); },
      close: () => pool.end(),
      async tx(fn) {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const out = await fn(run(c));
          await c.query("commit");
          return out;
        } catch (e) {
          await c.query("rollback").catch(() => {});
          throw e;
        } finally {
          c.release();
        }
      },
    };
  }
  if (process.env.SITE_LIVE === "true") throw new Error("DATABASE_URL wajib diisi saat SITE_LIVE=true");
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR || ".data/pg";
  mkdirSync(dir, { recursive: true });
  const lite: PGlite = await PGlite.create(dir);
  return {
    query: async (text, params) => (await lite.query(text, params as any[])).rows as any,
    exec: async (sql) => { await lite.exec(sql); },
    close: () => lite.close(),
    tx: (fn) => lite.transaction((t) => fn(async (text, params) => (await t.query(text, params as any[])).rows as any)) as any,
  };
}

const g = globalThis as unknown as { __ghyfaDb?: Promise<Db> };
export const db = () =>
  (g.__ghyfaDb ??= connect().catch((e) => { g.__ghyfaDb = undefined; throw e; }));
export const query: Query = async (text, params) => (await db()).query(text, params);
export const tx = async <T,>(fn: (q: Query) => Promise<T>) => (await db()).tx(fn);
