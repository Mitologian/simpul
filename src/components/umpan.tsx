"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { adaGalat, kabarSelesai } from "@/lib/umpan-dasar";

type Kabar = { id: number; teks: string; jenis: "ok" | "proses" | "gagal" };
const BISA_DITEKAN = "button,a[href],summary,[role=button],[role=tab],label.btn";
const judulAksi = (h: HeadersInit | undefined) => (h ? new Headers(h).has("next-action") : false);

/**
 * Tanda untuk semua tombol di Simpul, dipasang sekali di layout:
 * ditekan (berdenyut), diproses (tombol berputar dan terkunci), selesai atau gagal (kabar singkat), dan garis saat pindah halaman.
 * Tombol bisa memberi kalimatnya sendiri lewat data-kabar, atau data-kabar="" supaya diam.
 */
export function Umpan() {
  const [kabar, setKabar] = useState<Kabar | null>(null);
  const [pindah, setPindah] = useState("");
  const alamat = `${usePathname()}?${useSearchParams()}`;
  const alamatKini = useRef(alamat);
  // Sudah sampai: jangan muncul lagi kalau Coach kembali ke alamat semula.
  if (pindah !== "" && pindah !== alamat) setPindah("");

  useEffect(() => { alamatKini.current = alamat; }, [alamat]);

  useEffect(() => {
    let nomor = 0, tutup: ReturnType<typeof setTimeout> | undefined, batas: ReturnType<typeof setTimeout> | undefined;
    let akhir: { el: HTMLElement; label: string; pada: number } | null = null;
    // Label dicatat saat ditekan, karena sebagian tombol langsung berganti tulisan.
    const catat = (el: HTMLElement) => { akhir = { el, label: el.innerText || el.getAttribute("aria-label") || "", pada: Date.now() }; };
    const tampil = (teks: string, jenis: Kabar["jenis"]) => {
      clearTimeout(tutup);
      setKabar({ id: ++nomor, teks, jenis });
      if (jenis !== "proses") tutup = setTimeout(() => setKabar(null), jenis === "gagal" ? 5000 : 2200);
    };

    const tekan = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>(BISA_DITEKAN);
      if (!el) return;
      el.setAttribute("data-tekan", "");
      setTimeout(() => el.removeAttribute("data-tekan"), 220);
    };
    const mulaiPindah = () => {
      setPindah(alamatKini.current);
      clearTimeout(batas);
      batas = setTimeout(() => setPindah(""), 12_000);
    };
    const klik = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>("button,a[href]");
      if (!el) return;
      if (el.tagName === "BUTTON") {
        // Tombol yang masih diproses tidak bisa terkirim dua kali.
        if (el.hasAttribute("data-sibuk")) { e.preventDefault(); e.stopPropagation(); return; }
        catat(el);
        return;
      }
      const a = el as HTMLAnchorElement;
      // Link WhatsApp yang sekaligus menyimpan status, misalnya Tawarkan.
      if (a.dataset.kabar) catat(a);
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank" || a.hasAttribute("download") || a.origin !== location.origin) return;
      if (a.pathname === location.pathname && a.search === location.search) return;
      mulaiPindah();
    };
    const kirim = (e: SubmitEvent) => {
      if (e.submitter instanceof HTMLElement && !akhir) catat(e.submitter);
      // Formulir saringan biasa memuat halaman baru.
      if ((e.target as HTMLFormElement).getAttribute("action")?.startsWith("/")) mulaiPindah();
    };

    const asli = window.fetch;
    const bungkus: typeof fetch = async (masuk, init) => {
      // Hanya aksi yang dipicu tombol. Aksi latar, misalnya menandai tab sudah dilihat, tidak diberi kabar.
      if (init?.method !== "POST" || !judulAksi(init.headers) || !akhir || Date.now() - akhir.pada > 1500) return asli(masuk, init);
      const { el, label } = akhir;
      akhir = null;
      const teks = kabarSelesai({ khusus: el.dataset.kabar, label, alasan: Boolean(el.closest(".lwf")) });
      el.setAttribute("data-sibuk", "");
      const lama = setTimeout(() => tampil("Sedang diproses…", "proses"), 1200);
      const beres = () => { clearTimeout(lama); el.removeAttribute("data-sibuk"); setKabar((k) => (k?.jenis === "proses" ? null : k)); };
      try {
        const r = await asli(masuk, init);
        const salinan = r.clone();
        void salinan.text().then((isi) => {
          beres();
          if (!r.ok) tampil("Gagal. Coba tekan lagi.", "gagal");
          // Kalau aksinya menolak, halaman sendiri yang menjelaskan sebabnya.
          else if (teks && !adaGalat(isi, r.headers.get("x-action-redirect"))) tampil(teks, "ok");
        }, beres);
        return r;
      } catch (g) {
        beres();
        if (!(g instanceof DOMException && g.name === "AbortError")) tampil("Gagal. Periksa koneksi, lalu coba lagi.", "gagal");
        throw g;
      }
    };
    window.fetch = bungkus;
    document.addEventListener("pointerdown", tekan, true);
    document.addEventListener("click", klik, true);
    document.addEventListener("submit", kirim, true);
    return () => {
      if (window.fetch === bungkus) window.fetch = asli;
      document.removeEventListener("pointerdown", tekan, true);
      document.removeEventListener("click", klik, true);
      document.removeEventListener("submit", kirim, true);
      clearTimeout(tutup); clearTimeout(batas);
    };
  }, []);

  return (
    <>
      {pindah !== "" && pindah === alamat && <div className="garis-pindah" aria-hidden />}
      <div className="umpan" role="status" aria-live="polite">{kabar && <span key={kabar.id} className={kabar.jenis}><i aria-hidden>{kabar.jenis === "ok" ? "✓" : kabar.jenis === "gagal" ? "!" : ""}</i>{kabar.teks}</span>}</div>
    </>
  );
}
