"use server";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { catatJejak } from "./jejak";
import { satukanProfil } from "./satukan";
import { KUNCI_BUKAN_GANDA, bacaBukanGanda } from "./rapikan";
import { butuhRagu, kunciPasangan, terapkanButuh, type PilihanButuh } from "./rapikan-dasar";

const uuid = (f: FormData, k: string) => { const v = String(f.get(k) ?? ""); return /^[0-9a-f-]{36}$/i.test(v) ? v : ""; };

/** Gabungkan dua profil ganda. `ke` = profil yang isiannya diutamakan. */
export async function gabungGanda(f: FormData) {
  await wajibCoach();
  const asal = uuid(f, "asal"), ke = uuid(f, "ke");
  if (!asal || !ke || asal === ke || !(await satukanProfil(asal, ke))) redirect("/network/rapikan?galat=gabung");
  revalidatePath("/", "layout");
  redirect("/network/rapikan");
}

export async function bukanGanda(f: FormData) {
  await wajibCoach();
  const a = uuid(f, "a"), b = uuid(f, "b");
  if (!a || !b) return;
  const nilai = [...new Set([...(await bacaBukanGanda()), kunciPasangan(a, b)])];
  await db.insert(s.settings).values({ kunci: KUNCI_BUKAN_GANDA, nilai }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai, updatedAt: new Date() } });
  revalidatePath("/network/rapikan");
}

const ARTI: Record<PilihanButuh, string> = { mitra: "mitra, bukan pembeli", beli: "memang sering dibeli", keduanya: "sering dibeli dan juga mitra", hapus: "dihapus, tidak sering dibeli" };

/** Simpan keputusan Coach soal isian "rutin dibeli" satu orang. Yang belum dipilih dibiarkan dan tetap tampil. */
export async function simpanButuh(f: FormData) {
  await wajibCoach();
  const id = uuid(f, "id");
  const [p] = id ? await db.select().from(s.profiles).where(and(eq(s.profiles.id, id), isNull(s.profiles.dihapusAt))) : [];
  if (!p) return;
  const pilihan: Record<string, PilihanButuh> = {};
  const ragu = butuhRagu(p);
  for (const item of (Array.isArray(p.data.butuh) ? p.data.butuh : []).map(String)) { const v = String(f.get(`x:${item}`) ?? ""); if (v in ARTI) pilihan[item] = v as PilihanButuh; }
  const n = Object.keys(pilihan).length;
  if (!n) return;
  const h = terapkanButuh(p, pilihan);
  const data: Record<string, unknown> = { ...p.data, butuh: h.butuh };
  if (ragu.every((r) => r.item in pilihan)) data.butuh_dicek = "coach";
  await db.update(s.profiles).set({ mitraSearah: h.mitraSearah, data, asalKolom: h.mitraSearah !== p.mitraSearah ? { ...p.asalKolom, mitraSearah: "coach" } : p.asalKolom, updatedAt: new Date() }).where(eq(s.profiles.id, id));
  await catatJejak({ profileId: id, jenis: "profil", judul: "Isian sering dibeli diperiksa Coach", teks: Object.entries(pilihan).map(([k, v]) => `${k}: ${ARTI[v]}`).join("; ") });
  revalidatePath("/", "layout");
}
