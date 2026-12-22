/* Kartu nama digital Coach Dedy. Tanpa pustaka. Isi datang dari Simpul, menu Profil saya. */
(() => {
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const mulai = JSON.parse($('#data').textContent), CH = mulai.chapter;
let D = mulai.isi;
const pratinjau = new URLSearchParams(location.search).has('pratinjau') && parent !== window;
const NOMOR = '628112060043', KUNCI = 'kartu-dedy';

const isiPenuh = {
  wa: '<path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 7c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41Z"/>',
  li: '<path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13Zm1.78 13.02H3.56V9h3.56v11.45Z"/>',
  yt: '<path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"/>',
  main: '<path d="M7 4v16l13-8z"/>',
};
const garis = {
  kontak: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6"/>', bagi: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/>', web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', kan: '<path d="m9 5 7 7-7 7"/>', kir: '<path d="m15 5-7 7 7 7"/>',
  bni: '<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/>', gains: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', bisnis: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
  sphere: '<circle cx="12" cy="12" r="3"/><circle cx="4.5" cy="5" r="2"/><circle cx="19.5" cy="5" r="2"/><circle cx="4.5" cy="19" r="2"/><circle cx="19.5" cy="19" r="2"/><path d="m6 6.5 4 3.5M18 6.5 14 10M6 17.5 10 14M18 17.5 14 14"/>', klien: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 8h6M9 12h6M9 16h3"/>',
};
const ik = (n) => isiPenuh[n] ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${isiPenuh[n]}</svg>` : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${garis[n]}</svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Teks tetap: Indonesia sebagai kunci, Inggris sebagai isi. */
const EN = {
  'Mari berkenalan': "Let's connect", 'Senang berkenalan': 'Nice to meet you', Nama: 'Name', Bisnis: 'Business', Pekerjaan: 'What you do', Perusahaan: 'Company', 'Pemilik bisnis': 'Business owner', Lainnya: 'Other', 'Pilih chapter': 'Choose chapter', 'Chapter lain': 'Other chapter', 'Pilih dari daftar': 'Choose from list', 'Ketik nama chapter': 'Type your chapter',
  'Kita kenal dari mana?': 'How do we know each other?', 'Simpan dan lanjut': 'Save and continue', 'Menyimpan': 'Saving',
  'Data ini hanya dipakai Coach Dedy untuk menghubungi Anda kembali.': 'Coach Dedy only uses this to get back to you.',
  'Isi nama Anda.': 'Enter your name.', 'Nomor WhatsApp belum lengkap.': 'That WhatsApp number looks incomplete.', 'Isi nama bisnis atau perusahaan.': 'Enter your business or company name.', 'Pilih atau ketik chapter Anda.': 'Choose or type your chapter.', 'Pilih salah satu.': 'Choose one.',
  'Belum tersimpan. Periksa koneksi, lalu coba lagi.': 'Not saved yet. Check your connection and try again.', 'Sedang ramai. Coba lagi beberapa menit lagi.': 'It is busy right now. Try again in a few minutes.',
  Simpan: 'Save', Bagikan: 'Share', 'Giliran Anda': 'Your turn', 'Lengkapi profil bisnis, sekitar 3 menit, supaya saya bisa mencarikan referral.': 'Complete your business profile, about 3 minutes, so I can find you referrals.', 'Ceritakan kebutuhan Anda, sekitar 2 menit. Saya bantu carikan yang tepat.': 'Tell me what you need, about 2 minutes. I will help you find the right fit.',
  'Mau ke website yang mana?': 'Which website?', Tutup: 'Close', Kembali: 'Back', 'Kartu berikutnya': 'Next card', 'Kembali ke kartu pertama': 'Back to first card', 'Kartu link, geser ke samping': 'Link cards, swipe sideways', 'Tautan disalin.': 'Link copied.', 'Pesan disalin.': 'Message copied.', 'Belum bisa menyalin di browser ini.': 'Copying is not supported in this browser.', 'Bukan Anda? Isi ulang': 'Not you? Start over',
  Klien: 'Clients', 'Cara merujuk saya': 'How to refer me', 'Berikutnya:': 'Next:', 'Perbesar foto': 'Enlarge photo', Bahasa: 'Language',
};
let saya = null;
try { if (!pratinjau) saya = JSON.parse(localStorage.getItem(KUNCI)); } catch { /* penyimpanan dimatikan */ }
// Link langsung untuk orang yang sudah dikenal Coach: tanpa isian. Tidak diingat, supaya kartu nama biasa tetap meminta isian.
if (mulai.langsung) {
  saya ??= { nama: '', bisnis: '', asal: 'bni', giliran: null };
  if (!location.hash) history.replaceState(null, '', '#biogains');
}
const ingat = () => { try { if (!pratinjau) { if (saya) localStorage.setItem(KUNCI, JSON.stringify(saya)); else localStorage.removeItem(KUNCI); } } catch { /* tidak apa-apa */ } };
let lang = 'id';
try { lang = localStorage.getItem(KUNCI + '-bahasa') === 'en' ? 'en' : 'id'; } catch { /* bawaan */ }

const _ = (t) => esc(lang === 'en' ? EN[t] ?? t : t);
const T = (p) => esc((lang === 'en' && p.en) || p.id);
const baris = (p) => ((lang === 'en' && p.en) || p.id).split('\n').map((x) => x.trim()).filter(Boolean);
const aman = (u) => (/^(https?:\/\/|\/i\/)/i.test(u) ? u : '#');
const luar = (u) => `href="${esc(aman(u))}" target="_blank" rel="noopener"`;
const gb = (f) => `style="background-image:url('${esc(f)}')"`;
const lgb = () => `<div class="lgb" role="group" aria-label="${_('Bahasa')}">${['id', 'en'].map((l) => `<button type="button" data-lang="${l}" aria-pressed="${lang === l}">${l.toUpperCase()}</button>`).join('')}</div>`;
const halus = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
const waLink = () => {
  const n = !saya?.nama ? '' : lang === 'en' ? `Hi Coach Dedy, I'm ${saya.nama}${saya.bisnis ? ` from ${saya.bisnis}` : ''}. Nice to meet you!` : `Halo Coach Dedy, saya ${saya.nama}${saya.bisnis ? ` dari ${saya.bisnis}` : ''}. Senang berkenalan!`;
  return `https://wa.me/${NOMOR}${n ? `?text=${encodeURIComponent(n)}` : ''}`;
};
let waktuKabar;
const kabar = (t) => { const k = $('#kabar'); k.textContent = lang === 'en' ? EN[t] ?? t : t; k.className = 'ada'; clearTimeout(waktuKabar); waktuKabar = setTimeout(() => { k.className = ''; }, 2600); };

/* ---------- Layar ---------- */
const ASAL = [['bni', 'BNI'], ['pemilik', 'Pemilik bisnis'], ['perusahaan', 'Perusahaan'], ['lain', 'Lainnya']];
const isian = { nama: '', wa: '', bisnis: '', asal: mulai.asal || 'bni', chapter: '', ketik: false, situs: '' };
let salah = [], galat = '', sibuk = false;
const PESAN = { nama: 'Isi nama Anda.', wa: 'Nomor WhatsApp belum lengkap.', bisnis: 'Isi nama bisnis atau perusahaan.', chapter: 'Pilih atau ketik chapter Anda.', asal: 'Pilih salah satu.' };
const labelBisnis = () => (isian.asal === 'perusahaan' ? 'Perusahaan' : isian.asal === 'lain' ? 'Pekerjaan' : 'Bisnis');
const kolom = (k, label, attr) => `<label class="${salah.includes(k) ? 'slh' : ''}">${label}<input name="${k}" value="${esc(isian[k])}" ${salah.includes(k) ? 'aria-invalid="true"' : ''} ${attr}></label>`;

const LAYAR = {
  cover: () => ['ga', `<div class="foto"></div>${lgb()}<div class="bwh"><h1>Dedy Dahlan</h1><p>${T(D.peran)}</p><a class="cta" href="#isian">${_('Mari berkenalan')}</a></div>`],
  isian: () => ['gb', `<div class="foto"></div><div class="gul"><div class="nm"><i></i>Dedy Dahlan</div>${lgb()}<form class="kar" novalidate><h1 class="j">${_('Senang berkenalan')}</h1>
    <div class="gr">${kolom('nama', _('Nama'), 'autocomplete="name" maxlength="100"')}${kolom('wa', 'WhatsApp', 'type="tel" inputmode="tel" autocomplete="tel" placeholder="08" maxlength="30"')}${kolom('bisnis', _(labelBisnis()), 'autocomplete="organization" maxlength="140"')}
    ${isian.asal === 'bni' ? (isian.ketik || !CH.length ? kolom('chapter', 'Chapter', `placeholder="${_('Ketik nama chapter')}" autocomplete="off" maxlength="60"`) : `<label class="${salah.includes('chapter') ? 'slh' : ''}">Chapter<select name="chapter"><option value="">${_('Pilih chapter')}</option>${CH.map((c) => `<option ${c === isian.chapter ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="*">${_('Chapter lain')}</option></select></label>`) : ''}</div>
    ${isian.asal === 'bni' && isian.ketik && CH.length ? `<button type="button" class="dft" data-daftar>${_('Pilih dari daftar')}</button>` : ''}
    <div class="ch" role="group" aria-label="${_('Kita kenal dari mana?')}">${ASAL.map(([k, l]) => `<button type="button" data-asal="${k}" class="${k === isian.asal ? 'on' : ''}" aria-pressed="${k === isian.asal}">${_(l)}</button>`).join('')}</div>
    <input class="jbk" name="situs" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="glt" role="alert">${_(galat)}</p>
    <button class="cta" ${sibuk ? 'disabled' : ''}>${_(sibuk ? 'Menyimpan' : 'Simpan dan lanjut')}</button><p class="ktr">${_('Data ini hanya dipakai Coach Dedy untuk menghubungi Anda kembali.')}</p></form></div>`],
  link: () => {
    const j = saya?.asal === 'bni' ? 'bni' : 'non', d = D[j], K = d.kartu.filter((c) => c.on && c.u), nama = esc((saya?.nama ?? '').split(' ')[0]), sub = nama ? T(d.sub) : T(D.peran), sapa = nama ? `${T(d.sapa)}${j === 'bni' ? ' ' : '<br>'}${nama}` : 'Dedy Dahlan';
    const atas = j === 'bni' ? `<div class="top"><div><i></i><span><h1 class="j">${sapa}</h1><p class="s">${sub}</p></span>${lgb()}</div></div>`
      : `<div class="hd"><span><h1 class="j">${sapa}</h1>${sub ? `<p class="s">${sub}</p>` : ''}</span><div class="kn">${lgb()}<img src="/kartu/img/tanda-tangan.webp" alt="Tanda tangan Dedy Dahlan" width="92" height="45"></div></div>`;
    const giliran = saya?.giliran ? `<a class="gt" ${luar(saya.giliran)}><span><b>${_('Giliran Anda')}</b><small>${_(saya.asal === 'perusahaan' ? 'Ceritakan kebutuhan Anda, sekitar 2 menit. Saya bantu carikan yang tepat.' : 'Lengkapi profil bisnis, sekitar 3 menit, supaya saya bisa mencarikan referral.')}</small></span>${ik('kan')}</a>` : '';
    return [j === 'bni' ? 'gm' : 'gc', `<div class="gul">${atas}<div class="pb"><div class="aks"><a ${luar(waLink())}><i>${ik('wa')}</i>WhatsApp</a><a href="/kartu/dedy-dahlan.vcf" download="Coach-Dedy-Dahlan.vcf"><i>${ik('kontak')}</i>${_('Simpan')}</a><button data-bagi><i>${ik('bagi')}</i>${_('Bagikan')}</button><button data-web aria-haspopup="dialog"><i>${ik('web')}</i>Website</button></div>
    ${K.length ? `<div class="gsr"><div class="krs" tabindex="0" role="group" aria-label="${_('Kartu link, geser ke samping')}">${K.map(poster).join('')}</div>${K.length > 1 ? `<button class="pnh" aria-label="${_('Kartu berikutnya')}">${ik('kan')}</button><div class="ttg" aria-hidden="true">${K.map((x, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>` : ''}
    ${giliran}<div class="sos"><a ${luar('https://www.linkedin.com/in/dedydahlan/')} aria-label="LinkedIn">${ik('li')}</a><a ${luar('https://www.instagram.com/dedydahlan/')} aria-label="Instagram">${ik('ig')}</a><a ${luar('https://www.youtube.com/dedydahlan')} aria-label="YouTube">${ik('yt')}</a></div><button class="ln" data-ulang>${_(nama ? 'Bukan Anda? Isi ulang' : 'Mari berkenalan')}</button></div></div>`];
  },
  biogains: () => {
    const g = D.bio.find((x) => x.k === bagian) ?? D.bio[0], n = D.bio.findIndex((x) => x.k === g.k), lanjut = D.bio[n + 1];
    return ['ga', `<div class="kp"><a class="bk" href="#link" aria-label="${_('Kembali')}">${ik('kir')}</a><span class="bni">BNI</span><div><b>Dedy Dahlan</b><small>Bio GAINS</small></div>${lgb()}<a class="wab" ${luar(waLink())} aria-label="WhatsApp">${ik('wa')}</a></div>
    <div class="gul" id="isi-bio"><div class="bnr"></div><div class="pb"><h1 class="j">${T(g.judul)}</h1>${g.k === 'rujuk' ? isiRujuk(g) : g.blok.map(blok).join('')}
    ${lanjut ? `<button class="gt" data-bag="${lanjut.k}"><span><small>${_('Berikutnya:')}</small><b>${T(lanjut.judul)}</b></span>${ik('kan')}</button>` : ''}</div></div>
    <nav class="tab" aria-label="Bio GAINS">${NAV.map(([k, l]) => `<button data-bag="${k}" class="${k === g.k ? 'on' : ''}" ${k === g.k ? 'aria-current="true"' : ''}>${ik(k)}${_(l)}</button>`).join('')}</nav>`];
  },
};
const NAV = [['bni', 'BNI'], ['gains', 'Bio GAINS'], ['bisnis', 'Bisnis'], ['sphere', 'Sphere'], ['klien', 'Klien']];
const tuju = (u) => (u === 'biogains' ? 'href="#biogains"' : u === 'profil' ? 'href="/hi/profil"' : luar(u));
const video = (u) => /youtu\.?be/.test(u);
const poster = (c) => `<a class="pos ${c.utuh ? 'utuh' : ''}" ${gb(c.f)} ${tuju(c.u)}>${video(c.u) ? `<i class="pl">${ik('main')}</i>` : ''}<span><b>${T(c.t)}</b><small>${T(c.s)}</small></span></a>`;

/* ---------- Biogains ---------- */
let bagian = 'bni', ukuran = 'bread';
const jd = (b) => (T(b.judul) ? `<h2 class="jd">${T(b.judul)}</h2>` : '');
const BLOK = {
  baris: (b) => b.isi.map((x) => `<div class="brs"><span>${T(x.a)}</span><span>${T(x.b)}</span></div>`).join(''),
  nomor: (b) => b.isi.map((x, i) => `<div class="hur"><b>${i + 1}</b><div><strong>${T(x.a)}</strong>${T(x.b)}</div></div>`).join(''),
  huruf: (b) => b.isi.map((x) => `<div class="hur"><b>${esc([...((lang === 'en' && x.a.en) || x.a.id).trim()][0] ?? '')}</b><div><strong>${T(x.a)}</strong>${T(x.b)}</div></div>`).join(''),
  daftar: (b) => `<ul class="d-${b.gaya}">${baris(b.teks).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`,
  pesan: (b) => ((lang === 'en' && b.teks.en) || b.teks.id).split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<button class="psn" data-salin>${esc(x)}</button>`).join(''),
  foto: (b) => `<div class="gl">${b.foto.map((f) => `<button data-besar="${esc(f)}" aria-label="${_('Perbesar foto')}" ${gb(f)}></button>`).join('')}</div>`,
  video: (b) => `<a class="vid" ${gb(b.f)} ${luar(b.u)}><i class="pl">${ik('main')}</i><span><b>${T(b.judul)}</b></span></a>`,
};
const blok = (b) => (b.j === 'video' ? (b.u ? BLOK.video(b) : '') : b.j === 'foto' && !b.foto.length ? '' : jd(b) + BLOK[b.j](b));
const isiRujuk = (g) => g.blok.filter((b) => !b.ukuran).map(blok).join('') + `<div class="ukr" role="group">${[['bread', '🍞 Bread'], ['cheese', '🧀 Cheese'], ['meat', '🥩 Meat']].map(([k, l]) => `<button data-ukuran="${k}" aria-pressed="${k === ukuran}">${l}</button>`).join('')}</div>` + g.blok.filter((b) => b.ukuran === ukuran).map(blok).join('');

/* ---------- Gambar layar ---------- */
let kini = '', sudahAyun = false;
const akar = $('#akar');
function pilihLayar() {
  const h = location.hash.slice(1);
  // Tamu mengisi dulu (keputusan Coach, 22 Des 2026). Link langsung ke Biogains juga lewat isian.
  if (h === 'biogains') return saya || pratinjau ? 'biogains' : 'isian';
  if (h === 'isian') return 'isian';
  return saya ? 'link' : 'cover';
}
function gambar(baru = true) {
  const l = pilihLayar(), [kelas, html] = LAYAR[l]();
  const gul = $('.gul', akar)?.scrollTop ?? 0, krs = $('.krs', akar)?.scrollLeft ?? 0, ganti = baru || kini !== l;
  document.documentElement.lang = lang;
  akar.className = kelas; akar.innerHTML = html; kini = l;
  if (!ganti) { if ($('.gul', akar)) $('.gul', akar).scrollTop = gul; if ($('.krs', akar)) $('.krs', akar).scrollLeft = krs; }
  if (l === 'link') pasangGeser();
}
function pasangGeser() {
  const k = $('.krs', akar), t = $$('.ttg i', akar), pn = $('.pnh', akar); if (!pn) return;
  const lebar = () => k.children[1].offsetLeft - k.children[0].offsetLeft, habis = () => k.scrollLeft >= k.scrollWidth - k.clientWidth - 4;
  const tandai = () => { const n = habis() ? t.length - 1 : Math.min(t.length - 1, Math.round(k.scrollLeft / lebar())); t.forEach((x, i) => x.classList.toggle('on', i === n)); pn.classList.toggle('balik', habis()); pn.setAttribute('aria-label', lang === 'en' ? EN[habis() ? 'Kembali ke kartu pertama' : 'Kartu berikutnya'] : habis() ? 'Kembali ke kartu pertama' : 'Kartu berikutnya'); };
  k.addEventListener('scroll', tandai, { passive: true }); tandai();
  pn.addEventListener('click', () => k.scrollTo({ left: habis() ? 0 : k.scrollLeft + lebar(), behavior: halus }));
  if (!sudahAyun && halus === 'smooth') { sudahAyun = true; k.classList.add('ayun'); }
}
const lembar = (html, label) => { tutup(); const f = document.activeElement; akar.insertAdjacentHTML('beforeend', `<div class="trw" data-tutup><div class="lbw" role="dialog" aria-modal="true" aria-label="${label}">${html}</div></div>`); const t = $('.trw', akar); t._f = f; $('a,button', t)?.focus(); };
const tutup = () => { const t = $('.trw', akar); if (t) { t.remove(); t._f?.focus?.(); } };

async function salin(teks, sukses) {
  try { await navigator.clipboard.writeText(teks); kabar(sukses); } catch { kabar('Belum bisa menyalin di browser ini.'); }
}
async function kirim() {
  if (sibuk) return;
  const angka = isian.wa.replace(/\D/g, '');
  salah = [...(isian.nama.trim().length < 2 ? ['nama'] : []), ...(angka.length < 9 ? ['wa'] : []), ...(isian.bisnis.trim() || isian.asal === 'lain' ? [] : ['bisnis']), ...(isian.asal === 'bni' && !isian.chapter.trim() ? ['chapter'] : [])];
  if (salah.length) { galat = PESAN[salah[0]]; gambar(false); $(`[name=${salah[0]}]`, akar)?.focus(); return; }
  galat = ''; sibuk = true; gambar(false);
  let r = null;
  try {
    if (pratinjau) r = { ok: true, giliran: null };
    else {
      const { nama, wa, bisnis, asal, chapter, situs } = isian, p = await fetch('/api/publik/kartu', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nama, wa, bisnis, asal, chapter, situs }) });
      r = await p.json(); if (p.status === 429) galat = 'Sedang ramai. Coba lagi beberapa menit lagi.';
    }
  } catch { r = null; }
  sibuk = false;
  if (!r?.ok) { salah = r?.salah ?? []; galat ||= salah.length ? PESAN[salah[0]] : 'Belum tersimpan. Periksa koneksi, lalu coba lagi.'; gambar(false); if (salah.length) $(`[name=${salah[0]}]`, akar)?.focus(); return; }
  salah = [];
  saya = { nama: isian.nama.trim(), bisnis: isian.bisnis.trim(), asal: isian.asal, giliran: r.giliran };
  ingat(); location.replace('#link'); gambar();
}

/* ---------- Kejadian ---------- */
addEventListener('hashchange', () => gambar());
document.addEventListener('submit', (e) => { e.preventDefault(); kirim(); });
document.addEventListener('input', (e) => { const k = e.target.name; if (k in isian && !(k === 'chapter' && e.target.value === '*')) { isian[k] = e.target.value; e.target.closest('label')?.classList.remove('slh'); } });
document.addEventListener('change', (e) => { if (e.target.name === 'chapter' && e.target.value === '*') { isian.ketik = true; isian.chapter = ''; gambar(false); $('[name=chapter]', akar).focus(); } });
document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest(s); let x;
  if ((x = q('[data-lang]'))) { lang = x.dataset.lang; try { if (!pratinjau) localStorage.setItem(KUNCI + '-bahasa', lang); } catch { /* tidak apa-apa */ } gambar(false); $(`[data-lang=${lang}]`, akar)?.focus(); }
  else if ((x = q('[data-asal]'))) { isian.asal = x.dataset.asal; salah = []; galat = ''; gambar(false); $(`[data-asal=${isian.asal}]`, akar).focus(); }
  else if (q('[data-daftar]')) { isian.ketik = false; isian.chapter = ''; gambar(false); $('[name=chapter]', akar).focus(); }
  else if ((x = q('[data-bag]'))) { bagian = x.dataset.bag; gambar(); }
  else if ((x = q('[data-ukuran]'))) { ukuran = x.dataset.ukuran; gambar(false); $(`[data-ukuran=${ukuran}]`, akar).focus(); }
  else if ((x = q('[data-salin]'))) salin(x.textContent, 'Pesan disalin.');
  else if ((x = q('[data-besar]'))) lembar(`<img src="${esc(x.dataset.besar)}" alt=""><button class="ln" data-tutup>${_('Tutup')}</button>`, _('Perbesar foto'));
  else if (q('[data-web]')) lembar(`<h2 class="j">${_('Mau ke website yang mana?')}</h2>${D.web.filter((w) => w.on && w.u).map((w) => `<a ${tuju(w.u)}><i ${gb(w.f)}></i><span><b>${T(w.t)}</b><small>${esc(w.u.replace(/^https?:\/\/(www\.)?/, ''))}. ${T(w.s)}</small></span>${ik('kan')}</a>`).join('')}<button class="ln" data-tutup>${_('Tutup')}</button>`, 'Website');
  else if (q('[data-bagi]')) { const url = location.origin + '/hi'; if (navigator.share) navigator.share({ title: 'Coach Dedy Dahlan', url }).catch(() => {}); else salin(url, 'Tautan disalin.'); }
  else if (q('[data-ulang]')) { saya = null; Object.assign(isian, { nama: '', wa: '', bisnis: '', chapter: '', ketik: false }); ingat(); location.hash = '#isian'; }
  else if (e.target.matches('[data-tutup]')) tutup();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') tutup();
  const t = $('.trw', akar);
  if (e.key === 'Tab' && t) { const f = $$('a,button', t), a = f[0], b = f.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); } else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); } }
});

/* Pratinjau di Profil saya: isi yang belum disimpan dikirim dari editor. */
if (pratinjau) {
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.jenis !== 'kartu') return;
    D = e.data.isi;
    const lama = kini + (saya?.asal ?? '') + bagian;
    if (e.data.layar === 'web' || e.data.layar === 'bni') saya = { nama: 'Sari', bisnis: '', asal: 'bni', giliran: '#' };
    if (e.data.layar === 'non') saya = { nama: 'Sari', bisnis: '', asal: 'pemilik', giliran: '#' };
    if (e.data.layar === 'cover') saya = null;
    if (e.data.layar === 'bio' && e.data.bagian) bagian = e.data.bagian;
    const h = e.data.layar === 'bio' ? '#biogains' : '';
    if (location.hash !== h) history.replaceState(null, '', location.pathname + location.search + h);
    sudahAyun = true;
    gambar(lama !== pilihLayar() + (saya?.asal ?? '') + bagian);
  });
  parent.postMessage({ jenis: 'kartu-siap' }, location.origin);
}
gambar();
})();
