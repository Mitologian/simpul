/**
 * Membaca isi file di browser Coach, jadi server (Cloudflare Workers Free, CPU 10 ms) tidak ikut berat.
 * Didukung: txt, md, csv, json, docx, pdf. Hasilnya teks biasa untuk dianalisa AI.
 */
export const TERIMA = ".txt,.md,.csv,.json,.docx,.pdf,text/plain,text/markdown,text/csv,application/json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const MAKS_BYTE = 15 * 1024 * 1024;
export const MAKS_HURUF = 60_000;

export type IsiFile = { nama: string; teks: string; terpotong: boolean };

const ekstensi = (nama: string) => nama.toLowerCase().split(".").pop() ?? "";

const entitas: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const dekode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : entitas[e.toLowerCase()]);

/** Teks dari XML dokumen Word: paragraf jadi baris baru, tab dan sel tabel dipisah tab. */
export function teksDocxXml(xml: string) {
  return dekode(
    xml
      .replace(/<w:tab\/>/g, "\t")
      .replace(/<w:br[^>]*\/>/g, "\n")
      .replace(/<\/w:p>\s*<\/w:tc>/g, "\t")
      .replace(/<\/w:tc>/g, "\t")
      .replace(/\t?<\/w:tr>/g, "\n")
      .replace(/<\/w:p>/g, "\n")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function bacaDocx(buf: ArrayBuffer) {
  const { unzipSync, strFromU8 } = await import("fflate");
  const isi = unzipSync(new Uint8Array(buf), { filter: (f) => f.name === "word/document.xml" });
  const xml = isi["word/document.xml"];
  if (!xml) throw new Error("File Word tidak bisa dibaca");
  return teksDocxXml(strFromU8(xml));
}

/** pdf.js dimuat dari /vendor (disalin saat build), tidak dibundel. */
const PDFJS = "/vendor/pdfjs/pdf.min.mjs";

async function bacaPdf(buf: ArrayBuffer) {
  const pdfjs = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ new URL(PDFJS, location.origin).href)) as typeof import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/vendor/pdfjs/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const halaman: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const isi = await (await doc.getPage(i)).getTextContent();
    halaman.push(isi.items.map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : "") : "")).join(""));
  }
  await doc.cleanup();
  return halaman.join("\n\n").replace(/[ \t]+\n/g, "\n").trim();
}

export async function bacaFile(file: File): Promise<IsiFile> {
  if (file.size > MAKS_BYTE) throw new Error("File lebih dari 15 MB");
  const ext = ekstensi(file.name);
  let teks: string;
  if (ext === "docx") teks = await bacaDocx(await file.arrayBuffer());
  else if (ext === "pdf") teks = await bacaPdf(await file.arrayBuffer());
  else if (["txt", "md", "csv", "json"].includes(ext) || file.type.startsWith("text/")) teks = (await file.text()).trim();
  else throw new Error("Jenis file belum didukung. Pakai txt, csv, docx, atau pdf");
  if (!teks) throw new Error(ext === "pdf" ? "PDF ini berupa gambar hasil scan, teksnya tidak terbaca" : "File kosong");
  return { nama: file.name, teks: teks.slice(0, MAKS_HURUF), terpotong: teks.length > MAKS_HURUF };
}
