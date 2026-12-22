import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { wajibCoach } from "@/lib/auth";
import { BALIK, periksaMinta } from "@/lib/mcp-dasar";
import { alamatMcp, asalApp, buatKode } from "@/lib/sambungan";

const KUNCI = ["client_id", "redirect_uri", "response_type", "code_challenge", "code_challenge_method", "resource", "state"];

async function jawab(f: FormData) {
  "use server";
  await wajibCoach();
  const r = periksaMinta(Object.fromEntries(f), alamatMcp(asalApp(await headers())));
  if (!r.ok) throw new Error(r.galat);
  const u = new URL(BALIK);
  if (f.get("jawab") === "izinkan") u.searchParams.set("code", await buatKode(r.minta.challenge));
  else u.searchParams.set("error", "access_denied");
  if (r.minta.state) u.searchParams.set("state", r.minta.state);
  redirect(u.href);
}

/** Halaman persetujuan: Coach mengizinkan Claude membuka Network. */
export default async function Sambung({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibCoach();
  const sp = await searchParams;
  const r = periksaMinta(sp, alamatMcp(asalApp(await headers())));
  return (
    <main style={{ maxWidth: 460, paddingTop: "10vh" }}>
      <div className="logo" style={{ fontSize: 26 }}><i>●●</i>Simpul</div>
      {!r.ok ? <p role="alert" style={{ color: "var(--redt)", fontWeight: 600, marginTop: 16 }}>{r.galat}</p> : (
        <form action={jawab} className="card" style={{ marginTop: 20 }}>
          <h1>Izinkan Claude membuka Network?</h1>
          <p style={{ marginTop: 12 }}><b>Claude bisa:</b> membaca semua profil Network termasuk WhatsApp dan email, menambah orang, mengisi atau mengubah profil, serta membaca dan menambah catatan 121.</p>
          <p style={{ marginTop: 8 }}><b>Claude tidak bisa:</b> menghapus apa pun, mengubah catatan 121 lama, atau membuka peluang, simpul, dan pembeli.</p>
          <p className="sub" style={{ marginTop: 12 }}>Izin dikirim ke <b>{new URL(BALIK).hostname}</b> dan berlaku sampai diputuskan di Pengaturan. Setiap perubahan tercatat di riwayat profil. Lanjutkan hanya kalau Coach sendiri yang baru saja menekan Hubungkan di Claude.</p>
          {KUNCI.map((k) => <input key={k} type="hidden" name={k} value={typeof sp[k] === "string" ? sp[k] : ""} />)}
          <button className="btn full" name="jawab" value="izinkan" style={{ marginTop: 16 }}>Izinkan</button>
          <button className="btn full line" name="jawab" value="tolak" style={{ marginTop: 8 }}>Batal</button>
        </form>
      )}
    </main>
  );
}
