/** Tujuan setelah login, kalau Coach diminta login di tengah menyambungkan Claude. Hanya halaman /sambung. */
export const COOKIE_LANJUT = "simpul_lanjut";
type Toko = { get: (k: string) => { value: string } | undefined; delete: (k: string) => unknown };

export function tujuanMasuk(toko: Toko): string {
  const v = toko.get(COOKIE_LANJUT)?.value ?? "";
  if (v) toko.delete(COOKIE_LANJUT);
  return v.startsWith("/sambung?") ? v : "/";
}
