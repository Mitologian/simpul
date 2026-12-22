import "server-only";
import { bacaIsiKartu, chapterKartu } from "./kartu";

const FONT = "https://fonts.googleapis.com/css2?family=Albert+Sans:wght@300..600&family=Bebas+Neue&family=Montserrat:wght@300..800&family=Plus+Jakarta+Sans:wght@300..600&display=swap";
const KEPALA = { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "frame-ancestors 'self'", "x-robots-tag": "noindex" };

export const balasHtml = (html: string) => new Response(html, { headers: KEPALA });

/**
 * Kerangka kartu nama. Sengaja HTML biasa plus satu skrip kecil di /public/kartu, bukan React:
 * terbuka cepat di ponsel tamu dan gayanya tidak bercampur dengan app Coach.
 */
export async function halamanKartu(asal: "bni" | "", langsung = false) {
  const [isi, chapter] = await Promise.all([bacaIsiKartu(), chapterKartu()]);
  const data = JSON.stringify({ isi, chapter, asal, langsung }).replace(/</g, "\\u003c");
  return balasHtml(`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Coach Dedy Dahlan</title><meta name="description" content="I help people connect."><meta name="theme-color" content="#2b2e33"><meta name="color-scheme" content="only light">
<meta property="og:title" content="Coach Dedy Dahlan"><meta property="og:description" content="I help people connect.">
<link rel="icon" href="/kartu/ikon/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/kartu/ikon/favicon-32.png">
<link rel="apple-touch-icon" href="/kartu/ikon/apple-touch-icon.png">
<link rel="manifest" href="/kartu/ikon/kartu.webmanifest">
<link rel="preload" as="image" href="/kartu/img/cover.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${FONT}">
<link rel="stylesheet" href="/kartu/gaya.css?v=2"></head>
<body><main id="akar"></main><div id="kabar" role="status"></div><noscript>Halaman ini butuh JavaScript. WhatsApp: 0811 2060 043</noscript>
<script id="data" type="application/json">${data}</script><script src="/kartu/app.js"></script></body></html>`);
}
