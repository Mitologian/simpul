/**
 * Isi hi.dedydahlan.com (repo Mitologian/hi-dedydahlan) tanpa form, tanpa pencatat lama, dan tanpa pasang aplikasi.
 * WhatsApp langsung terbuka karena tamu sudah mengisi di kartu nama.
 */
export const PROFIL_HTML = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<script>/* Tamu mengisi kartu nama dulu. Kalau penyimpanan dimatikan, halaman tetap terbuka. */try{if(!localStorage.getItem('kartu-dedy'))location.replace('/hi#isian')}catch{}</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Coach Dedy Dahlan | I help people connect</title>
<meta name="description" content="Coach Dedy Dahlan membantu Anda membangun hubungan yang diingat, disukai, dan dipercaya. Simpan kontak dan terhubung lewat WhatsApp.">
<meta name="theme-color" content="#1a1410">
<link rel="icon" href="/kartu/ikon/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/kartu/ikon/favicon-32.png">
<link rel="apple-touch-icon" href="/kartu/ikon/apple-touch-icon.png">
<link rel="manifest" href="/kartu/ikon/kartu.webmanifest">
<meta property="og:type" content="website">
<meta property="og:title" content="Coach Dedy Dahlan | I help people connect">
<meta property="og:description" content="Coach, penulis, dan pembicara. Simpan kontak dan terhubung lewat WhatsApp.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Albert+Sans:ital,wght@0,300..800;1,300..800&family=Archivo:wdth,wght@62..125,700..900&display=swap" rel="stylesheet">
<style>
/* Token dari dedydahlan.com (src/styles/global.css, palet P1 Terracotta) */
:root{
  color-scheme:only light;
  --dark:#1a1410; --dark-2:#251d16; --darker:#120d0a; --ivory:#f5ede0;
  --accent:#d97b4f; --accent-deep:#b25c37;
  --light:#f8f3ea; --light-2:#efe4d3; --card:#fffdf9; --ink:#241c16; --ink-soft:#75695b;
  --ivory-dim:rgba(245,237,224,.64); --dark-line:rgba(245,237,224,.12); --ink-line:rgba(36,28,22,.1);
  --glow:rgba(217,123,79,.32);
  --font-display:'Archivo','Arial Narrow',sans-serif;
  --font-body:'Albert Sans','Helvetica Neue',Arial,sans-serif;
  --gutter:20px;
}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{font-family:var(--font-body);background:var(--light);color:var(--ink);-webkit-font-smoothing:antialiased;line-height:1.6;overflow-x:hidden;padding-bottom:calc(84px + env(safe-area-inset-bottom))}
img{max-width:100%;height:auto;display:block}
a{color:inherit;text-decoration:none}
ul{list-style:none}
.wrap{max-width:600px;margin:0 auto;padding:0 var(--gutter)}

/* Tema seksi, sama seperti tema-terang / krem / gelap di situs utama */
.seksi{padding:64px 0;background:var(--s-bg);color:var(--s-text)}
.terang{--s-bg:var(--light);--s-text:var(--ink);--s-muted:var(--ink-soft);--s-line:var(--ink-line);--s-card:var(--card);--s-accent:var(--accent-deep);--s-soft:var(--light-2)}
.krem{--s-bg:var(--light-2);--s-text:var(--ink);--s-muted:var(--ink-soft);--s-line:var(--ink-line);--s-card:var(--card);--s-accent:var(--accent-deep);--s-soft:var(--light)}
.gelap{--s-bg:var(--dark);--s-text:var(--ivory);--s-muted:var(--ivory-dim);--s-line:var(--dark-line);--s-card:rgba(37,29,22,.72);--s-accent:var(--accent);--s-soft:rgba(245,237,224,.08)}

.eyebrow{font-size:11px;font-weight:500;letter-spacing:.28em;text-transform:uppercase;color:var(--s-accent,var(--accent));margin-bottom:18px}
.h-section{font-family:var(--font-display);font-stretch:75%;font-weight:800;text-transform:uppercase;font-size:clamp(34px,9vw,46px);line-height:1;letter-spacing:-.005em;text-wrap:balance;margin-bottom:18px}
.h-section em{font-style:normal;color:var(--s-accent)}
.body{font-size:16px;line-height:1.75;color:var(--s-muted)}
.body+.body{margin-top:14px}
.h3{font-size:20px;font-weight:700;line-height:1.25;letter-spacing:-.015em}
.tag{font-size:11px;letter-spacing:.16em;text-transform:uppercase;font-weight:500;color:var(--s-accent)}

.btn-primary{display:inline-flex;align-items:center;justify-content:center;min-height:48px;background:var(--accent);color:var(--dark);padding:0 26px;border-radius:999px;font:500 14px var(--font-body);border:0;cursor:pointer;box-shadow:0 10px 30px -10px rgba(217,123,79,.6);transition:background-color .2s}
.btn-primary:hover{background:#e58c61}
.btn-ghost{display:inline-flex;align-items:center;justify-content:center;min-height:48px;border:1px solid var(--s-line,var(--dark-line));color:var(--s-text,var(--ivory));background:transparent;padding:0 24px;border-radius:999px;font:500 14px var(--font-body);cursor:pointer;transition:border-color .2s}
.btn-ghost:hover{border-color:rgba(217,123,79,.6)}
.block{width:100%}
.text-link{font-size:14px;font-weight:600;color:var(--s-accent);border-bottom:1px solid currentColor;padding-bottom:2px}

/* Nav */
.nav{position:sticky;top:0;z-index:20;background:rgba(26,20,16,.9);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--dark-line);color:var(--ivory)}
.nav .wrap{display:flex;align-items:center;justify-content:space-between;height:60px}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:17px}
.brand img{width:28px;height:auto;flex:none}
.lang{display:flex;border:1px solid var(--dark-line);border-radius:999px;padding:3px}
.lang button{background:none;border:0;color:var(--ivory-dim);font:500 12px var(--font-body);padding:6px 12px;border-radius:999px;cursor:pointer;min-width:40px}
.lang button.on{background:var(--accent);color:var(--dark)}

/* Hero */
.hero{position:relative;background:var(--dark);color:var(--ivory);overflow:hidden;--s-line:var(--dark-line);--s-text:var(--ivory);--s-accent:var(--accent)}
.hero-glow{position:absolute;inset:0;background:radial-gradient(70% 45% at 60% 72%,var(--glow) 0%,transparent 70%),radial-gradient(40% 30% at 95% 100%,rgba(217,123,79,.14) 0%,transparent 70%)}
.hero .wrap{position:relative}
.hero-text{padding:48px 0 8px}
.hero h1{font-family:var(--font-display);font-stretch:75%;font-weight:800;text-transform:uppercase;font-size:clamp(56px,16vw,84px);line-height:.94;letter-spacing:-.005em}
.hero h1 em{display:block;color:var(--accent);font-style:normal}
.lead{margin-top:22px;font-size:17px;line-height:1.7;color:var(--ivory-dim)}
.actions{margin-top:28px;display:flex;flex-wrap:wrap;gap:12px}
.micro{margin-top:14px;font-size:13px;color:var(--ivory-dim)}
.portrait{position:relative;display:flex;justify-content:center;align-items:flex-end;margin-top:24px;min-height:360px}
.ring{position:absolute;width:300px;height:300px;max-width:86%;border-radius:50%;border:1px solid rgba(217,123,79,.35);bottom:90px;left:50%;transform:translateX(-50%)}
.potret{position:relative;z-index:1;width:min(360px,86%);height:auto}
.sig{position:absolute;right:0;bottom:36px;z-index:2;display:flex;flex-direction:column;align-items:flex-end;filter:drop-shadow(0 2px 14px rgba(0,0,0,.55))}
.sig img{width:180px;height:auto}
.sig span{margin-top:4px;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--ivory-dim)}

/* Tombol ikon */
.btn-primary svg,.btn-ghost svg{width:20px;height:20px;flex:none}
.btn-primary,.btn-ghost{gap:10px}
.quick{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:30px;max-width:380px}
.qa{display:flex;flex-direction:column;align-items:center;gap:9px;background:none;border:0;color:var(--s-text,var(--ivory));font:500 12.5px var(--font-body);cursor:pointer;padding:0}
.qa .ic{width:60px;height:60px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--dark-line);background:rgba(245,237,224,.04);transition:border-color .2s,transform .15s,background-color .2s}
.qa .ic svg{width:24px;height:24px}
.qa:hover .ic{border-color:rgba(217,123,79,.6)}
.qa:active .ic{transform:scale(.94)}
.qa.wa .ic{background:var(--accent);border-color:var(--accent);color:var(--dark);box-shadow:0 10px 30px -10px rgba(217,123,79,.7)}
.qa.wa .ic svg{width:27px;height:27px}
.quick.on-end{margin:26px auto 0}
.wa-big{min-height:56px;padding:0 30px;font-size:16px;font-weight:600}
.wa-big svg{width:24px;height:24px}

/* Bukti */
.proof-label{font-size:14px;color:var(--s-muted);margin-bottom:14px}
.names{display:flex;flex-wrap:wrap;gap:8px 18px;font-size:15px;font-weight:600;color:var(--s-text)}
.creds{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px;padding-top:22px;border-top:1px solid var(--s-line)}
.creds li{font-size:12.5px;font-weight:500;padding:6px 12px;border-radius:999px;background:var(--s-soft)}

/* Tentang */
.about-photo{border-radius:18px;overflow:hidden;margin-bottom:28px;aspect-ratio:16/10}
.about-photo img{width:100%;height:100%;object-fit:cover}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:26px}
.stat{background:var(--s-card);border:1px solid var(--s-line);border-radius:18px;padding:18px}
.stat b{display:block;font-family:var(--font-display);font-stretch:75%;font-weight:800;font-size:44px;line-height:1;color:var(--s-accent)}
.stat span{display:block;margin-top:6px;font-size:13px;line-height:1.45;color:var(--s-muted)}

/* Layanan */
.svc{display:grid;grid-template-columns:40px 1fr;gap:4px 14px;padding:22px 0;border-top:1px solid var(--s-line)}
.svc:last-of-type{border-bottom:1px solid var(--s-line)}
.svc-no{font-family:var(--font-display);font-stretch:75%;font-weight:800;font-size:22px;color:var(--s-accent);line-height:1.2}
.svc .tag{display:block;margin:4px 0 8px}
.svc .body{font-size:15px}
.svc .text-link{display:inline-block;margin-top:10px}
.tmm{margin-top:32px;background:var(--s-card);border:1px solid var(--s-line);border-radius:18px;padding:24px 20px}
.tmm-label{font-size:12px;color:var(--s-muted);margin-bottom:16px}
.tmm ol{list-style:none;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.tmm b{display:block;font-size:17px;font-weight:700}
.tmm span{display:block;font-size:12.5px;line-height:1.45;color:var(--s-muted);margin-top:2px}

/* Galeri */
.gallery{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
.gallery figure{position:relative;border-radius:16px;overflow:hidden;aspect-ratio:2/3;background:var(--dark-2)}
.gallery img{width:100%;height:100%;object-fit:cover}
.gallery figcaption{position:absolute;inset:auto 0 0 0;padding:36px 14px 14px;background:linear-gradient(transparent,rgba(18,13,10,.85))}
.gallery figcaption small{display:block;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--accent)}
.gallery figcaption b{display:block;font-size:15px;font-weight:700;color:var(--ivory)}

/* Synergy */
.duo{display:grid;gap:12px;margin-top:24px}
.duo a{display:block;background:var(--s-card);border:1px solid var(--s-line);border-radius:18px;padding:20px;transition:border-color .2s}
.duo a:hover{border-color:rgba(178,92,55,.5)}
.duo .body{font-size:15px;margin-top:6px}
.duo .go{display:inline-block;margin-top:10px;font-size:13px;font-weight:600;color:var(--s-accent)}

/* Buku */
.book{display:grid;grid-template-columns:120px 1fr;gap:20px;align-items:center}
.book img{width:100%;height:auto;aspect-ratio:868/1276;object-fit:contain;border-radius:4px;box-shadow:0 18px 40px -16px rgba(36,28,22,.45)}
.quotes{display:grid;gap:12px;margin-top:28px}
.quote{background:var(--s-card);border:1px solid var(--s-line);border-radius:18px;padding:20px}
.quote p{font-size:15.5px;line-height:1.65;color:var(--s-text)}
.quote p::before{content:'\\201C';display:block;font-family:var(--font-display);font-weight:800;font-size:40px;line-height:.8;color:var(--s-accent);margin-bottom:6px}
.quote cite{display:block;margin-top:12px;font-style:normal;font-size:13px;color:var(--s-muted)}
.quote cite b{color:var(--s-text);font-weight:700}

/* Penutup */
.ajakan{position:relative;overflow:hidden;text-align:center}
.ajakan::before{content:'';position:absolute;inset:0;background:radial-gradient(60% 50% at 50% 30%,rgba(217,123,79,.18),transparent 70%)}
.ajakan .wrap{position:relative}
.ajakan .body{max-width:440px;margin:0 auto}
.ajakan .actions{justify-content:center}
.social{display:flex;justify-content:center;gap:14px;margin-top:30px;padding-top:28px;border-top:1px solid var(--dark-line)}
.social a{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:var(--ivory-dim);border:1px solid var(--dark-line);transition:color .2s,border-color .2s}
.social a svg{width:20px;height:20px}
.social a:hover{color:var(--accent);border-color:rgba(217,123,79,.6)}
footer{background:var(--darker);color:var(--ivory-dim);font-size:13px;text-align:center;padding:28px var(--gutter) 24px;line-height:1.8}
footer a{color:var(--ivory)}

/* Dock */
.dock{position:fixed;left:0;right:0;bottom:0;z-index:30;padding:12px var(--gutter) calc(12px + env(safe-area-inset-bottom));background:linear-gradient(rgba(26,20,16,0),rgba(26,20,16,.92) 40%)}
.dock .btn-primary{display:flex;width:100%;max-width:560px;margin:0 auto}

/* Pilihan konteks */
.ctx-label{font-size:13px;font-weight:500;color:var(--ink);margin:18px 0 8px}
.ctx{display:flex;flex-wrap:wrap;gap:8px}
.ctx button{min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(36,28,22,.16);background:var(--card);color:var(--ink);font:500 13.5px var(--font-body);cursor:pointer;transition:background-color .15s,border-color .15s}
.ctx button[aria-checked="true"]{background:var(--ink);border-color:var(--ink);color:var(--ivory)}
/* Hadiah */

.toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);background:var(--ink);color:var(--ivory);padding:10px 18px;border-radius:999px;font-size:14px;z-index:60;opacity:0;pointer-events:none;transition:opacity .2s;max-width:calc(100% - 40px);text-align:center}
.toast.show{opacity:1}
.rise-in{animation:rise .9s cubic-bezier(.22,1,.36,1) both}
@keyframes rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@media (min-width:720px){
  .seksi{padding:88px 0}
  .stats{grid-template-columns:1fr 1fr}
  .gallery{grid-template-columns:repeat(4,1fr)}
  .wrap{max-width:720px}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.rise-in{animation:none}}
</style>
</head>
<body>

<header class="nav">
  <div class="wrap">
    <a class="brand" href="/hi" aria-label="Kembali ke kartu nama"><img src="/kartu/img/logo-dd.png" alt="" width="28" height="15">Coach Dedy Dahlan</a>
    <div class="lang" role="group" aria-label="Bahasa">
      <button data-lang="id" class="on">ID</button>
      <button data-lang="en">EN</button>
    </div>
  </div>
</header>

<main>
<!-- HERO (gelap, seperti situs utama) -->
<section class="hero">
  <div class="hero-glow" aria-hidden="true"></div>
  <div class="wrap">
    <div class="hero-text rise-in">
      <p class="eyebrow" data-i18n="hero_eyebrow">Coach · Penulis · Pembicara</p>
      <h1>I help people <em>connect.</em></h1>
      <p class="lead" data-i18n="hero_lead">Klien, mitra, dan peluang hampir semuanya datang lewat orang lain. Saya melatih cara Anda membawa diri, berbicara, mendengarkan, dan membangun kepercayaan, supaya Anda diingat, disukai, dan dipercaya.</p>
      <div class="quick">
        <a class="qa wa" href="https://wa.me/628112060043" target="_blank" rel="noopener"><span class="ic"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41Z"/></svg></span><span data-i18n="q_wa">WhatsApp</span></a>
        <a class="qa" href="/kartu/dedy-dahlan.vcf" download="Coach-Dedy-Dahlan.vcf"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/><path d="M19 8v6M16 11h6"/></svg></span><span data-i18n="q_save">Simpan</span></a>
        <button class="qa" data-share><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg></span><span data-i18n="q_share">Bagikan</span></button>
        <a class="qa" href="https://dedydahlan.com" target="_blank" rel="noopener"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg></span><span>Website</span></a>
      </div>
    </div>
    <div class="portrait">
      <div class="ring" aria-hidden="true"></div>
      <img class="potret" src="/kartu/img/potret.webp" alt="Coach Dedy Dahlan" width="900" height="1238" fetchpriority="high">
      <div class="sig">
        <img src="/kartu/img/tanda-tangan.webp" alt="Tanda tangan Dedy Dahlan" width="493" height="243">
        <span>Founder &amp; CEO, Mitologi Inspira</span>
      </div>
    </div>
  </div>
</section>

<!-- BUKTI -->
<section class="seksi terang" style="padding-top:44px;padding-bottom:44px">
  <div class="wrap">
    <p class="proof-label" data-i18n="proof_label">Lebih dari 15 tahun bekerja bersama pemimpin dan tim dari</p>
    <ul class="names">
      <li>Samsung Indonesia</li><li>Standard Chartered</li><li>Microsoft Indonesia</li><li>Gudang Garam</li>
      <li>Telkomsigma</li><li>Sinarmas Life</li><li>Danone</li><li>Metro TV News</li>
    </ul>
    <ul class="creds">
      <li>Certified ICF Coach</li>
      <li>Certified MBTI® Practitioner</li>
      <li>Strong Interest Inventory® Practitioner</li>
      <li>Positive Psychology · UPenn</li>
      <li>Launch Director Consultant, BNI</li>
    </ul>
  </div>
</section>

<!-- TENTANG -->
<section class="seksi krem" id="tentang">
  <div class="wrap">
    <div class="about-photo"><img src="/kartu/img/tentang.webp" alt="Coach Dedy Dahlan" loading="lazy" width="1200" height="675"></div>
    <p class="eyebrow" data-i18n="about_eyebrow">Tentang</p>
    <h2 class="h-section" data-i18n="about_h">Saya belajar membangun hubungan dari <em>ibu saya.</em></h2>
    <p class="body" data-i18n="about_p1">Ibu saya bukan pebisnis, bukan tokoh publik. Tapi rumah kami selalu ramai oleh orang yang datang bukan karena ada maunya, melainkan karena merasa disambut. Butuh bertahun-tahun bagi saya untuk memahami apa yang ia lakukan, dan bahwa itu bisa dipelajari siapa saja.</p>
    <p class="body" data-i18n="about_p2">Saya belajar seni rupa di ITB, lalu lebih dari 15 tahun bekerja sebagai coach, trainer, dan konsultan. Hari ini saya membantu founder, pemilik bisnis, dan C-level membangun Relationship Capital: hubungan dengan orang yang siap merekomendasikan Anda.</p>
    <div class="stats">
      <div class="stat"><b>15+</b><span data-i18n="st1">Tahun sebagai coach, trainer, dan konsultan</span></div>
      <div class="stat"><b>7</b><span data-i18n="st2">Buku, salah satunya terlaris nasional</span></div>
    </div>
  </div>
</section>

<!-- WHAT I DO -->
<section class="seksi terang" id="kerja-sama">
  <div class="wrap">
    <p class="eyebrow">What I do for you</p>
    <h2 class="h-section" data-i18n="do_h">Yang saya <em>kerjakan.</em></h2>
    <p class="body" data-i18n="do_p" style="margin-bottom:28px">Beberapa cara saya menemani dan memimpin pengembangan orang, tim, dan organisasi.</p>

    <div class="svc">
      <span class="svc-no">01</span>
      <div>
        <h3 class="h3">Private Coaching</h3>
        <span class="tag" data-i18n="c1_tag">Satu lawan satu · founder dan C-level</span>
        <p class="body" data-i18n="c1_p">Pendampingan private untuk membangun kehadiran, mengubah relasi menjadi rekomendasi, dan merawat jaringan jauh sebelum Anda membutuhkannya.</p>
      </div>
    </div>
    <div class="svc">
      <span class="svc-no">02</span>
      <div>
        <h3 class="h3">Founders Circle</h3>
        <span class="tag" data-i18n="c2_tag">Berkelompok · daftar tunggu angkatan pertama</span>
        <p class="body" data-i18n="c2_p">Pertemuan bertahap bersama sesama founder untuk membangun relasi, referral, dan kemitraan yang menumbuhkan bisnis.</p>
      </div>
    </div>
    <div class="svc">
      <span class="svc-no">03</span>
      <div>
        <h3 class="h3">Speaking</h3>
        <span class="tag">Keynote · seminar · webinar · workshop</span>
        <p class="body" data-i18n="c3_p">Sesi yang hidup, jenaka, dan membekas tentang komunikasi, kehadiran, dan membangun relasi bisnis. Dibawakan dalam Bahasa Indonesia atau Inggris.</p>
      </div>
    </div>
    <div class="svc">
      <span class="svc-no">04</span>
      <div>
        <h3 class="h3">Training</h3>
        <span class="tag" data-i18n="c4_tag">Untuk tim di perusahaan</span>
        <p class="body" data-i18n="c4_p">Program untuk seluruh tim dikerjakan bersama tim saya di Mitologi Inspira.</p>
        <a class="text-link" href="https://mitologiinspira.com" target="_blank" rel="noopener" data-i18n="c4_link">Kunjungi Mitologi Inspira →</a>
      </div>
    </div>

    <div class="tmm">
      <p class="tmm-label" data-i18n="tmm_label">Setiap perubahan butuh tiga hal</p>
      <ol>
        <li><b data-i18n="t1">Tahu</b><span data-i18n="t1d">Melihat pola Anda dengan jujur</span></li>
        <li><b data-i18n="t2">Mau</b><span data-i18n="t2d">Alasan yang kuat dari dalam diri</span></li>
        <li><b data-i18n="t3">Mampu</b><span data-i18n="t3d">Dilatih sampai jadi kebiasaan</span></li>
      </ol>
    </div>
  </div>
</section>

<!-- GALERI -->
<section class="seksi gelap" id="galeri">
  <div class="wrap">
    <p class="eyebrow" data-i18n="gal_eyebrow">Dalam foto</p>
    <h2 class="h-section" data-i18n="gal_h">Di panggung, di ruang kelas, <em>di depan kamera.</em></h2>
    <div class="gallery">
      <figure><img src="/kartu/img/galeri-0.webp" alt="Training session" loading="lazy"><figcaption><small>Speaking</small><b>Training Session</b></figcaption></figure>
      <figure><img src="/kartu/img/galeri-1.webp" alt="1 on 1 coaching" loading="lazy"><figcaption><small>Coaching</small><b>1 on 1 Coaching</b></figcaption></figure>
      <figure><img src="/kartu/img/galeri-2.webp" alt="Media interview" loading="lazy"><figcaption><small>Media</small><b>Media Interviews</b></figcaption></figure>
      <figure><img src="/kartu/img/galeri-3.webp" alt="Coach Dedy Dahlan" loading="lazy"><figcaption><small data-i18n="cap4s">Tentang</small><b>About Me</b></figcaption></figure>
    </div>
  </div>
</section>

<!-- TEAM SYNERGY -->
<section class="seksi krem" id="synergy">
  <div class="wrap">
    <p class="eyebrow" data-i18n="syn_eyebrow">Untuk tim perusahaan</p>
    <h2 class="h-section" data-i18n="syn_h">Team Synergy dengan <em>MBTI® dan Lakon.</em></h2>
    <p class="body" data-i18n="syn_p">Tim yang saling paham bekerja lebih ringan. Lewat Mitologi Inspira, saya dan tim membantu perusahaan membangun sinergi: setiap orang mengenali gaya kerja dan komunikasinya, lalu belajar menyesuaikan diri dengan rekan yang berbeda.</p>
    <div class="duo">
      <a href="https://mitologiinspira.com" target="_blank" rel="noopener">
        <span class="tag">Mitologi Inspira</span>
        <h3 class="h3" style="margin-top:6px" data-i18n="d1_h">Team Synergy with MBTI®</h3>
        <p class="body" data-i18n="d1_p">Program pengembangan tim berbasis MBTI®, dari diagnosis sampai pendampingan berkelanjutan.</p>
        <span class="go">mitologiinspira.com →</span>
      </a>
      <a href="https://lakonprofile.com" target="_blank" rel="noopener">
        <span class="tag">Lakon Profile</span>
        <h3 class="h3" style="margin-top:6px" data-i18n="d2_h">Membaca minat dan peran</h3>
        <p class="body" data-i18n="d2_p">Asesmen minat, potensi, dan peran untuk self awareness yang lebih tajam, bagi individu maupun tim.</p>
        <span class="go">lakonprofile.com →</span>
      </a>
    </div>
  </div>
</section>

<!-- BUKU -->
<section class="seksi terang" id="buku">
  <div class="wrap">
    <p class="eyebrow" data-i18n="book_eyebrow">Buku</p>
    <h2 class="h-section">Tak Kenal Maka <em>Tak Cuan.</em></h2>
    <div class="book">
      <img src="/kartu/img/sampul-buku.webp" alt="Sampul buku Tak Kenal Maka Tak Cuan" loading="lazy" width="868" height="1276">
      <div>
        <span class="tag">The Art of Authentic Connection</span>
        <p class="body" style="margin-top:8px" data-i18n="book_p">Kenapa sebagian orang selalu direkomendasikan dan dibukakan pintu, bahkan sebelum mereka mengetuk? Buku ketujuh saya membedah caranya.</p>
      </div>
    </div>
    <div class="quotes">
      <figure class="quote"><p>Semacam kuliah Networking 101, bagi kita semua yang belum pernah belajar tentang networking, agar gak cuman jadi bonding, tapi sekalian profiting.</p><cite><b>Ben Wirawan</b> · CEO Torch.id</cite></figure>
      <figure class="quote"><p>Buku ini adalah karya yang luar biasa! Setiap halaman membawa kita lebih dekat kepada pemahaman mendalam tentang hubungan yang bermakna.</p><cite><b>Grace Hakim</b> · National Director BNI Indonesia</cite></figure>
      <figure class="quote"><p>Coach Dedy Dahlan meramu apik esensi networking efektif sebagai perpaduan nyata antara seni dan skill. Saya merekomendasikan buku ini utk para pebisnis.</p><cite><b>Lurus Ledyati</b> · Director Arkelindo Group</cite></figure>
    </div>
  </div>
</section>

<!-- AJAKAN + SOSIAL + SIMPAN -->
<section class="seksi gelap ajakan" id="kontak">
  <div class="wrap">
    <p class="eyebrow" data-i18n="end_eyebrow">Tetap terhubung</p>
    <h2 class="h-section" data-i18n="end_h">Senang <em>kenal Anda.</em></h2>
    <p class="body" data-i18n="end_p">Simpan nomor saya dan sapa kapan saja. Ngobrol santai, tukar kabar, atau sekadar diskusi apa yang bisa saya bantu untuk Anda, saya senang mendengarnya.</p>
    <div class="quick on-end">
        <a class="qa wa" href="https://wa.me/628112060043" target="_blank" rel="noopener"><span class="ic"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41Z"/></svg></span><span data-i18n="q_wa">WhatsApp</span></a>
        <a class="qa" href="/kartu/dedy-dahlan.vcf" download="Coach-Dedy-Dahlan.vcf"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7"/><path d="M19 8v6M16 11h6"/></svg></span><span data-i18n="q_save">Simpan</span></a>
        <button class="qa" data-share><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg></span><span data-i18n="q_share">Bagikan</span></button>
        <a class="qa" href="https://dedydahlan.com" target="_blank" rel="noopener"><span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg></span><span>Website</span></a>
      </div>
    <div class="social">
      <a href="https://www.linkedin.com/in/dedydahlan/" target="_blank" rel="noopener" aria-label="LinkedIn"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13Zm1.78 13.02H3.56V9h3.56v11.45Z"/></svg></a>
      <a href="https://www.instagram.com/dedydahlan/" target="_blank" rel="noopener" aria-label="Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6" fill="currentColor"/></svg></a>
      <a href="https://www.youtube.com/dedydahlan" target="_blank" rel="noopener" aria-label="YouTube"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/></svg></a>
    </div>
  </div>
</section>
</main>

<footer>
  <a href="https://dedydahlan.com" target="_blank" rel="noopener">dedydahlan.com</a> · <a href="mailto:mymail@dedydahlan.com">mymail@dedydahlan.com</a><br>
  Mitologi Inspira · Ansaka · Lakon<br>© 2026 Coach Dedy Dahlan
</footer>

<div class="dock"><a class="btn-primary" href="https://wa.me/628112060043" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41Z"/></svg><span data-i18n="cta_wa">WhatsApp saya</span></a></div>

<div class="toast" id="toast"></div>

<script>
const T = {
 id: {
  hero_eyebrow: "Coach · Penulis · Pembicara",
  hero_lead: "Klien, mitra, dan peluang hampir semuanya datang lewat orang lain. Saya melatih cara Anda membawa diri, berbicara, mendengarkan, dan membangun kepercayaan, supaya Anda diingat, disukai, dan dipercaya.",
  q_wa: "WhatsApp",
  q_save: "Simpan",
  q_share: "Bagikan",
  cta_wa: "WhatsApp saya",
  proof_label: "Lebih dari 15 tahun bekerja bersama pemimpin dan tim dari",
  about_eyebrow: "Tentang",
  about_h: "Saya belajar membangun hubungan dari <em>ibu saya.</em>",
  about_p1: "Ibu saya bukan pebisnis, bukan tokoh publik. Tapi rumah kami selalu ramai oleh orang yang datang bukan karena ada maunya, melainkan karena merasa disambut. Butuh bertahun-tahun bagi saya untuk memahami apa yang ia lakukan, dan bahwa itu bisa dipelajari siapa saja.",
  about_p2: "Saya belajar seni rupa di ITB, lalu lebih dari 15 tahun bekerja sebagai coach, trainer, dan konsultan. Hari ini saya membantu founder, pemilik bisnis, dan C-level membangun Relationship Capital: hubungan dengan orang yang siap merekomendasikan Anda.",
  st1: "Tahun sebagai coach, trainer, dan konsultan",
  st2: "Buku, salah satunya terlaris nasional",
  do_h: "Yang saya <em>kerjakan.</em>",
  do_p: "Beberapa cara saya menemani dan memimpin pengembangan orang, tim, dan organisasi.",
  c1_tag: "Satu lawan satu · founder dan C-level",
  c1_p: "Pendampingan private untuk membangun kehadiran, mengubah relasi menjadi rekomendasi, dan merawat jaringan jauh sebelum Anda membutuhkannya.",
  c2_tag: "Berkelompok · daftar tunggu angkatan pertama",
  c2_p: "Pertemuan bertahap bersama sesama founder untuk membangun relasi, referral, dan kemitraan yang menumbuhkan bisnis.",
  c3_p: "Sesi yang hidup, jenaka, dan membekas tentang komunikasi, kehadiran, dan membangun relasi bisnis. Dibawakan dalam Bahasa Indonesia atau Inggris.",
  c4_tag: "Untuk tim di perusahaan",
  c4_p: "Program untuk seluruh tim dikerjakan bersama tim saya di Mitologi Inspira.",
  c4_link: "Kunjungi Mitologi Inspira →",
  tmm_label: "Setiap perubahan butuh tiga hal",
  t1: "Tahu",
  t1d: "Melihat pola Anda dengan jujur",
  t2: "Mau",
  t2d: "Alasan yang kuat dari dalam diri",
  t3: "Mampu",
  t3d: "Dilatih sampai jadi kebiasaan",
  gal_eyebrow: "Dalam foto",
  gal_h: "Di panggung, di ruang kelas, <em>di depan kamera.</em>",
  cap4s: "Tentang",
  syn_eyebrow: "Untuk tim perusahaan",
  syn_h: "Team Synergy dengan <em>MBTI® dan Lakon.</em>",
  syn_p: "Tim yang saling paham bekerja lebih ringan. Lewat Mitologi Inspira, saya dan tim membantu perusahaan membangun sinergi: setiap orang mengenali gaya kerja dan komunikasinya, lalu belajar menyesuaikan diri dengan rekan yang berbeda.",
  d1_h: "Team Synergy with MBTI®",
  d1_p: "Program pengembangan tim berbasis MBTI®, dari diagnosis sampai pendampingan berkelanjutan.",
  d2_h: "Membaca minat dan peran",
  d2_p: "Asesmen minat, potensi, dan peran untuk self awareness yang lebih tajam, bagi individu maupun tim.",
  book_eyebrow: "Buku",
  book_p: "Kenapa sebagian orang selalu direkomendasikan dan dibukakan pintu, bahkan sebelum mereka mengetuk? Buku ketujuh saya membedah caranya.",
  end_eyebrow: "Tetap terhubung",
  end_h: "Senang <em>kenal Anda.</em>",
  end_p: "Simpan nomor saya dan sapa kapan saja. Ngobrol santai, tukar kabar, atau sekadar diskusi apa yang bisa saya bantu untuk Anda, saya senang mendengarnya.",
  t_copied: "Link disalin",
 },
 en: {
  hero_eyebrow: "Coach · Author · Speaker",
  hero_lead: "Clients, partners, and opportunities almost always come through other people. I train how you carry yourself, speak, listen, and build trust, so you are remembered, liked, and trusted.",
  q_wa: "WhatsApp",
  q_save: "Save",
  q_share: "Share",
  cta_wa: "WhatsApp me",
  proof_label: "15+ years working with leaders and teams from",
  about_eyebrow: "About",
  about_h: "I learned to build relationships from <em>my mother.</em>",
  about_p1: "My mother was not a businesswoman or a public figure. Yet our home was always full of people who came not because they wanted something, but because they felt welcome. It took me years to understand what she did, and that anyone can learn it.",
  about_p2: "I studied fine art at ITB, then spent more than 15 years as a coach, trainer, and consultant. Today I help founders, business owners, and C-level leaders build Relationship Capital: relationships with people ready to recommend you.",
  st1: "Years as a coach, trainer, and consultant",
  st2: "Books, one a national bestseller",
  do_h: "What I <em>do.</em>",
  do_p: "A few ways I walk alongside and lead the development of people, teams, and organizations.",
  c1_tag: "One on one · founders and C-level",
  c1_p: "Private guidance to build presence, turn relationships into referrals, and nurture your network long before you need it.",
  c2_tag: "Group · first cohort waitlist",
  c2_p: "Staged sessions with fellow founders to build relationships, referrals, and partnerships that grow your business.",
  c3_p: "Lively, witty, memorable sessions on communication, presence, and business relationships. Delivered in Indonesian or English.",
  c4_tag: "For company teams",
  c4_p: "Programs for whole teams are delivered with my team at Mitologi Inspira.",
  c4_link: "Visit Mitologi Inspira →",
  tmm_label: "Every change takes three things",
  t1: "Know",
  t1d: "See your patterns honestly",
  t2: "Want",
  t2d: "A strong reason from within",
  t3: "Able",
  t3d: "Practiced until it is habit",
  gal_eyebrow: "In photos",
  gal_h: "On stage, in the classroom, <em>in front of the camera.</em>",
  cap4s: "About",
  syn_eyebrow: "For company teams",
  syn_h: "Team Synergy with <em>MBTI® and Lakon.</em>",
  syn_p: "Teams that understand each other work with less friction. Through Mitologi Inspira, my team and I help companies build synergy: each person recognizes their own work and communication style, then learns to adapt to colleagues who differ.",
  d1_h: "Team Synergy with MBTI®",
  d1_p: "MBTI®-based team development, from diagnosis to ongoing partnership.",
  d2_h: "Reading interests and roles",
  d2_p: "Interest, potential, and role assessment for sharper self awareness, for individuals and teams.",
  book_eyebrow: "Book",
  book_p: "Why are some people always recommended, with doors opened before they even knock? My seventh book breaks down how.",
  end_eyebrow: "Stay in touch",
  end_h: "Glad to <em>know you.</em>",
  end_p: "Save my number and say hi anytime. A casual chat, a catch-up, or simply discussing what I can help you with, I would love to hear from you.",
  t_copied: "Link copied",
 }
};
const KUNCI = 'kartu-dedy-bahasa'; // sama dengan kartu nama, supaya pilihan bahasa ikut
let lang = 'id';
try { if (localStorage.getItem(KUNCI) === 'en') lang = 'en'; } catch {}
const kabar = (m) => { const t = document.querySelector('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(kabar.t); kabar.t = setTimeout(() => t.classList.remove('show'), 2800); };
function pakaiBahasa() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.innerHTML = T[lang][el.dataset.i18n]; });
  document.querySelectorAll('.lang button').forEach((b) => { b.classList.toggle('on', b.dataset.lang === lang); b.setAttribute('aria-pressed', b.dataset.lang === lang); });
}
document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => { lang = b.dataset.lang; try { localStorage.setItem(KUNCI, lang); } catch {} pakaiBahasa(); }));
document.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', async () => {
  const url = location.origin + '/hi';
  if (navigator.share) return navigator.share({ title: 'Coach Dedy Dahlan', text: 'I help people connect.', url }).catch(() => {});
  try { await navigator.clipboard.writeText(url); kabar(T[lang].t_copied); } catch {}
}));
pakaiBahasa();
</script>
</body>
</html>
`;
