"use client";
import { useFormStatus } from "react-dom";

/** Tombol kirim yang menunjukkan asisten sedang menjawab. */
export function TombolKirim() {
  const { pending } = useFormStatus();
  return <button className="btn sm" disabled={pending} aria-busy={pending}>{pending ? "Menjawab…" : "Kirim"}</button>;
}

/** Tombol kirim umum dengan label saat menunggu. */
export function Kirim({ label, sibuk, className = "btn sm" }: { label: string; sibuk: string; className?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} aria-busy={pending}>{pending ? sibuk : label}</button>;
}
