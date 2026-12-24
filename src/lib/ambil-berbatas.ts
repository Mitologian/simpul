/** fetch dengan batas waktu, supaya layanan luar yang macet tidak ikut menggantung halaman. */
const BATAS_MS = 6000;
export const ambilBerbatas: typeof fetch = (masuk, init) =>
  fetch(masuk, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(BATAS_MS)]) : AbortSignal.timeout(BATAS_MS) });
