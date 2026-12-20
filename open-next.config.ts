import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Semua halaman Coach dinamis, jadi tidak perlu cache tambahan (R2, KV) untuk versi pertama.
export default defineCloudflareConfig();
