import type { NextConfig } from "next";

// Semua halaman sisi Coach dinamis (data pribadi, selalu terbaru), jadi Cache Components tidak dipakai.
const nextConfig: NextConfig = {
  // Simpul berisi data network, jadi tidak boleh masuk hasil pencarian. Dibatasi per host supaya kartu nama
  // tetap bisa diindeks kalau nanti dipasang di hi.dedydahlan.com.
  // Alamat baku yang dicari Claude saat menyambung (OAuth).
  rewrites: async () => [
    { source: "/.well-known/oauth-protected-resource", destination: "/api/sambung/meta-sumber" },
    { source: "/.well-known/oauth-protected-resource/api/mcp", destination: "/api/sambung/meta-sumber" },
    { source: "/.well-known/oauth-authorization-server", destination: "/api/sambung/meta-server" },
  ],
  headers: async () => [
    // Halaman izin tidak boleh ditampilkan di dalam situs lain.
    { source: "/sambung", headers: [{ key: "X-Frame-Options", value: "DENY" }, { key: "Referrer-Policy", value: "no-referrer" }] },
    { source: "/:path*", has: [{ type: "host", value: "simpul.dedydahlan.com" }], headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
  ],
};

export default nextConfig;
