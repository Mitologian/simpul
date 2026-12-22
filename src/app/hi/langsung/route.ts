export const dynamic = "force-dynamic";

/** Alamat lama, sekarang /hi/biogains. Dipertahankan supaya link yang sudah dibagikan tetap jalan. */
export const GET = () => new Response(null, { status: 307, headers: { location: "/hi/biogains", "x-robots-tag": "noindex" } });
