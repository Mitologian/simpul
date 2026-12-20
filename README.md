# Simpul

App business matching milik Coach Dedy Dahlan: asisten AI, modul 121, Network, dan Simpul (pencocokan dan intro double opt-in).

Acuan produk: dokumen "Konsep Final: Platform Business Matching" dan mockup v4 (desain "Asisten dulu").

## Teknologi

- Next.js 16 (App Router) + TypeScript
- Postgres di Supabase (region Singapura), akses lewat Drizzle ORM
- Login Coach: Supabase Auth, link masuk ke email (`COACH_EMAIL` saja)
- Hosting: Cloudflare Workers lewat adapter OpenNext (menyusul)
- Model AI: lapisan penyedia yang bisa diganti lewat `AI_PENYEDIA` (deepseek bawaan, atau claude)

## Menjalankan di lokal

```bash
npm install
cp .env.example .env.local   # isi DATABASE_URL ke Postgres lokal
npm run db:migrate
npm run db:contoh             # data contoh, hanya untuk database lokal
npm run dev
```

Tanpa `NEXT_PUBLIC_SUPABASE_URL`, login dilewati di mode pengembangan. Di produksi login selalu wajib.

## Struktur

- `src/db/schema.ts`: skema database (profil, sesi 121, jadwal, referral, simpul, link sekali pakai, bank pertanyaan, chat, riset, pengaturan)
- `src/lib/data.ts`: query baca
- `src/lib/aksi.ts`: aksi Coach (setujui, lewati, hasil, fee, jadwal, link)
- `src/app/(coach)`: halaman sisi Coach (Asisten, Simpul, 121, Network, Catat 121)
- `src/app/i/[token]`: link isi sendiri untuk user (tanpa login)
- `src/app/o/[token]`: halaman opt-in perkenalan untuk user (tanpa login)

## Aturan

- Repo 121 tracker lama (`Mitologian/dd121tracker`) hanya dibaca. Datanya diimpor ke sini.
- Japri opt-in dikirim ke pembeli dulu, lalu ke klien Coach setelah pembeli mau.
- Prospek hasil riset hanya berisi data bisnis publik dengan sumber tercatat (UU PDP).
