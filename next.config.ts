import type { NextConfig } from "next";

// Semua halaman sisi Coach dinamis (data pribadi, selalu terbaru), jadi Cache Components tidak dipakai.
const nextConfig: NextConfig = {
  // Simpul berisi data network, jadi tidak boleh masuk hasil pencarian. Dibatasi per host supaya kartu nama
  // tetap bisa diindeks kalau nanti dipasang di hi.dedydahlan.com.
  headers: async () => [
    { source: "/:path*", has: [{ type: "host", value: "simpul.dedydahlan.com" }], headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
  ],
};

export default nextConfig;
