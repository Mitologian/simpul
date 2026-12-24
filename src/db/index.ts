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
  // max_pipeline 1 WAJIB: pooler Supabase (Supavisor sebelum 2.10, port 6543) tidak pernah menjawab kueri yang dikirim
  // menyusul di koneksi yang masih sibuk, jadi halaman dengan kueri lebih banyak dari koneksinya menggantung selamanya.
  // query_timeout: kalau database tetap diam, halaman menampilkan galat dan tombol Coba lagi, bukan berputar terus.
  return drizzle(postgres(url, { prepare: false, max: 4, max_pipeline: 1, fetch_types: false, connect_timeout: 8, query_timeout: 12 }), { schema });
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
