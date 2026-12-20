import type { MetadataRoute } from "next";

/** Supaya Simpul bisa dipasang di layar HP dan terbuka layar penuh seperti aplikasi. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Simpul",
    short_name: "Simpul",
    description: "Business matching Coach Dedy Dahlan",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#c8102e",
    lang: "id",
    icons: [
      { src: "/ikon/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/ikon/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/ikon/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
