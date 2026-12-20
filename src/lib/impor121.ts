/**
 * Pemetaan data 121 Notebook (Google Sheet tab Sessions, Referrals, Schedule)
 * ke skema Simpul. Fungsi murni, tanpa akses database, supaya mudah dites.
 * Satu baris Sessions = satu sesi; profil orang = gabungan sesi per pid,
 * dengan isian terbaru yang tidak kosong.
 */
export type Baris = Record<string, string>;
export type Data121 = { sessions: Baris[]; referrals: Baris[]; schedule: Baris[] };

const isi = (v: string | undefined) => (v ?? "").trim();
const hidup = (r: Baris) => !isi(r.deleted);

export type ProfilImpor = {
  idLama: string;
  nama: string;
  bisnis: string;
  industri: string | null;
  subIndustri: string | null;
  wa: string | null;
  produk: string | null;
  mitraSearah: string | null;
  kedalaman: number;
  data: Record<string, string>;
};

const KOLOM_DATA = ["chapter", "bread", "cheese", "meat", "trigger", "klien", "good", "bad"] as const;
const LABEL_DATA: Record<string, string> = {
  chapter: "chapter", bread: "bread", cheese: "cheese", meat: "meat", trigger: "triggerWords", klien: "contohKlien", good: "goodReferral", bad: "badReferral",
};

export function petakanProfil(data: Data121): ProfilImpor[] {
  const per = new Map<string, Baris[]>();
  for (const s of data.sessions.filter(hidup)) {
    const pid = isi(s.pid);
    if (!pid) continue;
    per.set(pid, [...(per.get(pid) ?? []), s]);
  }
  const out: ProfilImpor[] = [];
  for (const [pid, rows] of per) {
    rows.sort((a, b) => (isi(a.date) < isi(b.date) ? -1 : 1));
    // Isian terbaru yang tidak kosong menang.
    const ambil = (k: string) => {
      for (let i = rows.length - 1; i >= 0; i--) if (isi(rows[i][k])) return isi(rows[i][k]);
      return "";
    };
    const nama = ambil("name") || "Tanpa nama";
    const d: Record<string, string> = {};
    for (const k of KOLOM_DATA) { const v = ambil(k); if (v) d[LABEL_DATA[k]] = v; }
    const depth = Math.min(3, Math.max(1, Number(ambil("depth")) || 1));
    out.push({
      idLama: pid,
      nama,
      bisnis: ambil("bname") || ambil("bisnis").split("\n")[0].slice(0, 80) || nama,
      industri: ambil("cat") || null,
      subIndustri: ambil("klas") || null,
      wa: ambil("wa") || null,
      produk: ambil("bisnis") || null,
      mitraSearah: ambil("sphere") || null,
      kedalaman: depth,
      data: d,
    });
  }
  return out;
}

export type SesiImpor = {
  idLama: string; pid: string; tanggal: string; chapter: string | null; klasifikasi: string | null;
  kedalaman: number | null; catatan: Record<string, string>; nextStep: string | null;
};

export function petakanSesi(data: Data121): SesiImpor[] {
  return data.sessions.filter(hidup).filter((s) => isi(s.pid) && /^\d{4}-\d{2}-\d{2}/.test(isi(s.date))).map((s) => {
    const c: Record<string, string> = {};
    for (const k of ["bread", "cheese", "meat", "trigger", "sphere", "klien", "good", "bad", "notes"]) if (isi(s[k])) c[k] = isi(s[k]);
    return {
      idLama: isi(s.id) || `${isi(s.pid)}-${isi(s.date)}`,
      pid: isi(s.pid),
      tanggal: isi(s.date).slice(0, 10),
      chapter: isi(s.chapter) || null,
      klasifikasi: isi(s.klas) || null,
      kedalaman: isi(s.depth) ? Math.min(3, Math.max(1, Number(s.depth) || 1)) : null,
      catatan: c,
      nextStep: isi(s.next) || null,
    };
  });
}

export type ReferralImpor = { idLama: string; pid: string; tanggal: string; arah: "masuk" | "keluar"; deskripsi: string; status: string; nilai: number | null };

export function petakanReferral(data: Data121): ReferralImpor[] {
  return data.referrals.filter(hidup).filter((r) => isi(r.pid) && isi(r.date)).map((r) => ({
    idLama: isi(r.id) || `${isi(r.pid)}-${isi(r.date)}-${isi(r.dir)}`,
    pid: isi(r.pid),
    tanggal: isi(r.date).slice(0, 10),
    arah: isi(r.dir) === "in" ? "masuk" : "keluar",
    deskripsi: isi(r.desc) || (isi(r.dir) === "in" ? "Dapat referral" : "Beri referral"),
    status: isi(r.status) || "diproses",
    nilai: Number(String(r.value ?? "").replace(/\D/g, "")) || null,
  }));
}

export type JadwalImpor = { idLama: string; pid: string; mulai: string; tempat: string | null; agenda: string | null; gcalEventId: string | null; batal: boolean; selesai: boolean };

/** Waktu di sheet tanpa zona, dianggap WIB (UTC+7). */
export function petakanJadwal(data: Data121): JadwalImpor[] {
  return data.schedule.filter(hidup).filter((r) => isi(r.pid) && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(isi(r.start))).map((r) => ({
    idLama: isi(r.id) || `${isi(r.pid)}-${isi(r.start)}`,
    pid: isi(r.pid),
    mulai: isi(r.start).slice(0, 16) + ":00+07:00",
    tempat: isi(r.place) || null,
    agenda: isi(r.agenda) || null,
    gcalEventId: isi(r.eventId) || null,
    batal: isi(r.status) === "cancelled",
    selesai: isi(r.status) === "done",
  }));
}
