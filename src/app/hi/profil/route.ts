import { balasHtml } from "@/lib/kartu-html";
import { PROFIL_HTML } from "./halaman";

export const dynamic = "force-dynamic";

/** Profil lengkap Coach (isi hi.dedydahlan.com) tanpa form, WhatsApp langsung terbuka. */
export const GET = () => balasHtml(PROFIL_HTML);
