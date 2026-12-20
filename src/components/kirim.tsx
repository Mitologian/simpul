"use client";
import { useFormStatus } from "react-dom";

/** Tombol kirim yang menunjukkan asisten sedang menjawab. */
export function TombolKirim() {
  const { pending } = useFormStatus();
  return <button className="btn sm" disabled={pending} aria-busy={pending}>{pending ? "Menjawab…" : "Kirim"}</button>;
}
