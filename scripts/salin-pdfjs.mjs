// Salin pembaca PDF (pdf.js) ke public/vendor. Dimuat browser saat Coach upload PDF,
// jadi tidak ikut bundle Worker (batas 3 MB di Workers Free).
import { copyFileSync, mkdirSync } from "node:fs";
const asal = "node_modules/pdfjs-dist/legacy/build/";
const tujuan = "public/vendor/pdfjs/";
mkdirSync(tujuan, { recursive: true });
for (const f of ["pdf.min.mjs", "pdf.worker.min.mjs"]) copyFileSync(asal + f, tujuan + f);
