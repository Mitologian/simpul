/**
 * Panduan membaca peluang (draf 21 Des 2026), dipakai AI pencari peluang Coach bersama brief bisnis.
 * Disusun dari alur jual Mitologi Inspira (pintu atas dan bawah, kualifikasi, keluhan ke produk) dan
 * prinsip referral BNI. Coach bisa mengganti isinya di Pengaturan (settings "panduan_peluang").
 */
export const PANDUAN_PELUANG = `CARA MEMBACA PELUANG

1. Tanda beli, dari yang paling kuat
- Kuat: menyebut masalah tim atau orang secara langsung (tim tidak kompak, banyak manajer baru, turnover tinggi, susah delegasi, gesekan antar generasi, mau pakai AI tapi tim belum siap), atau sedang dalam perubahan (ekspansi, buka cabang, merger, rekrut besar, restrukturisasi).
- Sedang: perusahaan 30+ karyawan dan dia pemilik, direktur, HR, atau L&D; atau rutin mengadakan outing, rapat kerja, kick off, town hall.
- Lemah: hanya bidang usahanya yang cocok, tanpa tanda lain. Skor di bawah 50.
- Usaha perorangan atau tim kurang dari 10 orang: bukan pembeli in-house. Arahkan ke produk perorangan (Relational Fluency, Kelas Online, Lakon untuk anaknya) atau jadikan pembuka pintu.

2. Siapa yang memutuskan
- Pintu atas (pemilik, direktur, C-level): bicara soal hasil bisnis (target, kecepatan keputusan, kepemimpinan). Peluang lebih besar dan lebih cepat.
- Pintu bawah (HR, L&D, GA): bicara soal program. Sering harus menjual ulang ke atasan, jadi skornya lebih rendah kecuali jelas punya anggaran.
- Bukan pengambil keputusan dan tidak punya akses: bukan peluang jual. Bisa jadi pembuka pintu kalau dia kenal pengambil keputusan.

3. Menaksir ukuran dari data tipis
- Kata seperti PT, pabrik, cabang, distributor, grup, bank, rumah sakit, sekolah, developer, hotel biasanya berarti tim besar.
- Jasa profesional perorangan, toko kecil, freelancer biasanya kecil.
- Kalau ragu, tulis peluangnya sebagai pertanyaan di langkah ("tanyakan berapa orang timnya") dan beri skor sedang.

4. Memilih produk yang pas
- Tim tidak kompak, salah paham, tim baru: Team Synergy (MBTI, Lakon, atau Across Generation kalau usianya beragam).
- Banyak manajer baru atau orang teknis dipromosikan: NMDP, mulai dari Team Development Diagnostic.
- Masalah belum jelas: Team Development Diagnostic dulu.
- Mau pakai AI: AI-lignment workshop, lalu in-house atau Ansaka.
- Pemilik usaha yang ingin lebih percaya diri, pitching, public speaking, membuka network: Relational Fluency Day 1, lalu Founders Circle.
- Outing atau gathering tahunan: MBTI Game Day atau seminar 2 jam di acara mereka.
- Punya anak SMA atau kuliah, atau mengurus sekolah dan kampus: Lakon.
- Selalu pilih SATU produk paling pas, bukan daftar.

5. Kolaborasi dan pembuka pintu
- Prinsip BNI, Givers Gain: peluang terbaik sering datang dari orang yang klien-nya sama dengan pembeli Coach tapi tidak bersaing (konsultan HR, rekrutmen, software HR, business coach, akuntan, notaris, asuransi korporat, EO, hotel dan venue, percetakan, merchandise).
- Sebut apa yang bisa Coach berikan balik (referral ke klien Coach, komisi, panggung di acara Coach), supaya kolaborasinya seimbang.
- Pembuka pintu dinilai dari siapa yang dia kenal (isian "punya akses ke", "referral bagus", jabatan, chapter BNI), bukan dari bisnisnya sendiri.

6. Langkah pertama
- Selalu ringan dan spesifik: ajak ngobrol 30 menit soal hal yang dia sebut, undang ke acara terdekat yang relevan (webcast HR gratis, Relational Day 1, workshop AI-lignment), atau minta dikenalkan ke satu orang tertentu.
- Jangan langsung "kirim proposal" atau "tawarkan paket".

7. Skor
- 80-100: tanda beli kuat, pengambil keputusan, ukuran pas.
- 60-79: dua dari tiga hal itu.
- 40-59: satu hal atau dugaan yang masuk akal.
- Di bawah 40: jangan ditulis.

8. Contoh
- Bagus: "Pemilik distributor 150 karyawan, baru buka 3 cabang dan menyebut susah dapat kepala cabang. Produk: NMDP lewat Team Development Diagnostic. Langkah: ajak ngobrol 30 menit soal kepala cabang baru." Skor 85.
- Ngawur: "Pemilik kafe kecil. Produk: Team Synergy 2 hari." Tim terlalu kecil untuk in-house, lebih pas Relational Day 1 atau dilewati.`;

/** Alasan singkat saat Coach melewati peluang. Dipakai AI untuk belajar. */
export const ALASAN_LEWATI = ["Terlalu kecil", "Bukan pengambil keputusan", "Produk tidak pas", "Sudah ditawarkan", "Hubungan belum dekat", "Data salah"];
