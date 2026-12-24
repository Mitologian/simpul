"use client";
import Link from "next/link";

export default function Galat({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card empty" role="alert" style={{ marginTop: 16 }}>
      <h2>Halaman ini gagal dimuat</h2>
      <p className="muted" style={{ marginTop: 6 }}>Coba lagi. Kalau tetap gagal, kirim kode ini ke Claude: <b>{error.digest ?? error.message.slice(0, 80)}</b></p>
      <div className="row" style={{ justifyContent: "center", marginTop: 12 }}>
        <button className="btn sm" onClick={reset}>Coba lagi</button>
        <Link prefetch={false} className="btn sm line" href="/network">Ke Network</Link>
      </div>
    </div>
  );
}
