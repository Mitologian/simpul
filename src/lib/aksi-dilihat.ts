"use server";
import { db, schema as s } from "@/db";
import { wajibCoach } from "./auth";
import { bacaDilihat, KUNCI_DILIHAT } from "./dilihat";
import { TAB_DILIHAT, tandai, type TabDilihat } from "./dilihat-dasar";

/** Dipanggil setelah tab benar-benar tampil. `pada` = saat halaman dibuat, supaya kartu yang masuk sesudahnya tetap dihitung baru. */
export async function tandaiDilihat(tab: TabDilihat, pada: string) {
  await wajibCoach();
  const waktu = Date.parse(pada);
  if (!TAB_DILIHAT.includes(tab) || !Number.isFinite(waktu)) return;
  const lama = await bacaDilihat();
  if (Date.parse(lama[tab]?.terakhir ?? "") >= waktu) return;
  const nilai = tandai(lama, tab, new Date(Math.min(waktu, Date.now())));
  await db.insert(s.settings).values({ kunci: KUNCI_DILIHAT, nilai }).onConflictDoUpdate({ target: s.settings.kunci, set: { nilai, updatedAt: new Date() } });
}
