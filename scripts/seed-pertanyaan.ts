/** Salin bank pertanyaan awal ke tabel questions. Pertanyaan yang sudah ada tidak ditimpa. */
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "../src/db/schema";
import { FORM_DASAR } from "../src/lib/form";

const sql = postgres(process.env.DATABASE_URL!, { prepare: false, max_pipeline: 1 });
const db = drizzle(sql, { schema });

async function main() {
  const baru = await db
    .insert(schema.questions)
    .values(FORM_DASAR.map((q) => ({ kunci: q.kunci, teks: q.teks, tipe: q.tipe, opsi: q.opsi, syarat: q.syarat, kolomProfil: q.kolomProfil, urutan: q.urutan })))
    .onConflictDoNothing({ target: schema.questions.kunci })
    .returning({ kunci: schema.questions.kunci });
  console.log(`${baru.length} pertanyaan baru, ${FORM_DASAR.length - baru.length} sudah ada.`);
  await sql.end();
}
main();
