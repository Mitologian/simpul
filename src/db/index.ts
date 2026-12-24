import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import * as schema from "./schema";

type DB = PostgresJsDatabase<typeof schema>;

function buat(): DB {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diisi. Lihat .env.example.");
  // Supabase pooler (transaction mode) tidak mendukung prepared statements.
  // Di Workers koneksi dibuka baru setiap permintaan, jadi hemat: sedikit koneksi (batas pooler dan CPU),
  // tanpa kueri tambahan untuk tipe array, dan gagal cepat supaya halaman tidak menggantung 30 detik.
  return drizzle(postgres(url, { prepare: false, max: 3, fetch_types: false, connect_timeout: 8 }), { schema });
}

/**
 * Di Cloudflare Workers, koneksi tidak boleh dipakai lintas permintaan, jadi satu klien
 * per permintaan (disimpan per ExecutionContext). Di Node (lokal), satu klien bersama.
 */
const perPermintaan = new WeakMap<object, DB>();
const global_ = globalThis as unknown as { simpulDb?: DB };

function ambil(): DB {
  let ctx: object | undefined;
  try {
    ctx = getCloudflareContext().ctx as object;
  } catch {
    ctx = undefined;
  }
  if (ctx) {
    let d = perPermintaan.get(ctx);
    if (!d) perPermintaan.set(ctx, (d = buat()));
    return d;
  }
  return (global_.simpulDb ??= buat());
}

export const db: DB = new Proxy({} as DB, {
  get(_t, prop) {
    const d = ambil();
    const v = Reflect.get(d, prop, d);
    return typeof v === "function" ? v.bind(d) : v;
  },
});
export { schema };
