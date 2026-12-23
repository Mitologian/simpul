/** Kerangka halaman publik (tanpa login). */
export function Publik({ dari, children }: { dari?: string; children: React.ReactNode }) {
  return (
    <main className="publik">
      <div className="logo"><i>●●</i>Simpul</div>
      {dari && <p className="small" style={{ margin: "14px 0 10px" }}>Dari <b>Coach Dedy Dahlan</b>{dari ? ` untuk ${dari}` : ""}</p>}
      {children}
    </main>
  );
}

export function LinkTidakBerlaku({ status }: { status: "tidak_ada" | "dipakai" | "kedaluwarsa" | "diganti" | "tutup" }) {
  const t = {
    tidak_ada: ["Link tidak dikenal", "Periksa lagi link dari Coach."],
    dipakai: ["Link sudah dipakai", "Jawaban Anda sudah diterima. Terima kasih!"],
    diganti: ["Link sudah diganti", "Minta link yang baru ke Coach lewat WhatsApp."],
    tutup: ["Form sedang ditutup", "Hubungi Coach lewat WhatsApp untuk mengisi profil."],
    kedaluwarsa: ["Link sudah kedaluwarsa", "Link berlaku 7 hari. Minta link baru ke Coach lewat WhatsApp."],
  }[status];
  return (
    <Publik>
      <div className="box" style={{ marginTop: 20, textAlign: "center" }}>
        <h2>{t[0]}</h2>
        <p className="muted" style={{ marginTop: 6 }}>{t[1]}</p>
      </div>
    </Publik>
  );
}
