import { halamanKartu } from "@/lib/kartu-html";

export const dynamic = "force-dynamic";

/** Jalan pintas untuk anggota BNI: kartu yang sama, pilihan BNI sudah terisi. */
export const GET = () => halamanKartu("bni");
