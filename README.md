# Simpul

App business matching milik Coach Dedy Dahlan: asisten AI, modul 121, Network, dan Simpul (pencocokan dan intro double opt-in).

Acuan produk: dokumen "Konsep Final: Platform Business Matching" dan mockup v4 (desain "Asisten dulu").

## Teknologi

- Next.js 16 (App Router) + TypeScript
- Postgres di Supabase (region Singapura), akses lewat Drizzle ORM
- Login Coach: Supabase Auth, link masuk ke email (`COACH_EMAIL` saja)
- Hosting: Cloudflare Workers lewat adapter OpenNext (`wrangler.jsonc`, `worker.ts` untuk cron)
- Model AI: lapisan penyedia yang bisa diganti lewat `AI_PENYEDIA` (deepseek bawaan, atau claude)
- Transkripsi suara: OpenAI (`gpt-transcribe`). Riset internet: pencarian Tavily + model AI

## Menjalankan di lokal

```bash
npm install
cp .env.example .env.local   # isi DATABASE_URL ke Postgres lokal
npm run db:migrate
npm run db:contoh             # data contoh, hanya untuk database lokal
npm run dev
```

Tanpa `NEXT_PUBLIC_SUPABASE_URL`, login dilewati di mode pengembangan. Di produksi login selalu wajib.

## Deploy ke Cloudflare

Cloudflare Workers Builds terhubung ke repo ini dan deploy otomatis setiap push ke `main`.

- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx opennextjs-cloudflare deploy`
- Variabel dan secret (Build variables **dan** Worker settings): semua isi `.env.example`. `NEXT_PUBLIC_*` wajib ada saat build.
- Cron (UTC, di `wrangler.jsonc`): `0 18 * * *` kerja malam (bobot, riset, pencocokan, 01.00 WIB) dan `30 23 * * *` laporan pagi (06.30 WIB). `worker.ts` memanggil `/api/cron/*` dengan `CRON_SECRET`.
- Bisa mulai di Workers Free (bundle sekitar 1,8 MB gzip, batas 3 MB). Batas CPU gratis 10 ms per request; kalau sering muncul galat 1102 atau kerja malam terhenti, pindah ke Workers Paid dan pasang `limits.cpu_ms` di `wrangler.jsonc`.
- `src/middleware.ts` sengaja tidak diganti ke `proxy.ts`: adapter baru resmi mendukung middleware edge.

## Koneksi Claude

`/api/mcp` membuat Claude bisa membaca, menambah, dan melengkapi profil Network serta mencatat 121 (tanpa hapus). Coach menambahkannya sebagai custom connector di Claude lalu memberi izin di `/sambung`; izin diputuskan di Pengaturan.
Izin memakai OAuth dengan PKCE dan hanya menerima alamat balik `claude.ai`. Kode dan token disimpan sebagai hash di tabel `koneksi_claude`. Kolom yang boleh diisi ada di `src/lib/mcp-dasar.ts`.

Uji di runtime Workers secara lokal: isi `.dev.vars`, lalu `npm run preview`.

## Kartu nama digital

- `/hi` pintu untuk semua tamu, `/hi/biogains` pilihan BNI sudah terisi, `/hi/langsung` Biogains tanpa isian untuk yang sudah dikenal, `/hi/profil` profil lengkap untuk yang sudah mengisi. Tampilannya HTML dan skrip biasa di `public/kartu/`, terpisah dari gaya app.
- Isi diubah Coach di Profil saya (settings `kartu`, bawaan di `src/lib/kartu-awal.ts`). Foto unggahan ada di tabel `kartu_foto`.
- Isian tamu dicatat di tabel `kenalan`, lalu masuk ke Network, pool pembeli, atau menunggu dipilah. Nomor yang sudah tercatat tidak pernah ditampilkan atau ditimpa lewat halaman publik.

## Database produksi

Workflow GitHub `Database` menjalankan migrasi dan bank pertanyaan setiap ada perubahan di `drizzle/`, atau manual dari tab Actions. Butuh secret repo `DATABASE_URL` (Supabase, Session pooler). Pilihan `impor-121` mengimpor 121 Notebook (secret `IMPOR_URL`, `IMPOR_TOKEN`).

## Struktur

- `src/db/schema.ts`: skema database (profil, sesi 121, jadwal, referral, simpul, link sekali pakai, bank pertanyaan, chat, riset, pengaturan)
- `src/lib/data.ts`: query baca
- `src/lib/aksi.ts`: aksi Coach (setujui, lewati, hasil, fee, jadwal, link)
- `src/app/(coach)`: halaman sisi Coach (Asisten, Simpul, 121, Network, Catat 121)
- `src/app/i/[token]`: link isi sendiri untuk user (tanpa login)
- `src/app/o/[token]`: halaman opt-in perkenalan untuk user (tanpa login)
- `src/lib/form.ts`: form adaptif (bank pertanyaan, cabang jawaban), murni dan teruji
- `src/lib/cocok.ts`: mesin pencocokan lima jalur dan skor yang belajar, murni dan teruji
- `src/lib/ai/`: penyedia model AI (DeepSeek, Claude)
- `src/lib/asisten.ts`: alat baca database untuk asisten, laporan pagi
- `src/lib/riset.ts`: riset internet dalam batas harian
- `src/app/api/cron/*`: kerja terjadwal

## Aturan

- Repo 121 tracker lama (`Mitologian/dd121tracker`) hanya dibaca. Datanya diimpor ke sini.
- Japri opt-in dikirim ke pembeli dulu, lalu ke klien Coach setelah pembeli mau.
- Prospek hasil riset hanya berisi data bisnis publik dengan sumber tercatat (UU PDP).
