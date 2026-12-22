import { halamanKartu } from "@/lib/kartu-html";

export const dynamic = "force-dynamic";

/** Langsung ke Biogains tanpa isian, untuk orang yang datanya sudah Coach punya. */
export const GET = () => halamanKartu("bni", true);
