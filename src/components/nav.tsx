"use client";
import { useEffect, useState } from "react";
import { TombolBicara } from "./bicara";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ikon } from "./ikon";
import { ACARA_DILIHAT } from "./tandai-dilihat";
import type { JumlahBaru, TabDilihat } from "@/lib/dilihat-dasar";

const MENU = [
  { href: "/", label: "Asisten", ikon: "asisten" },
  { href: "/simpul", label: "Simpul", ikon: "simpul" },
  { href: "/121", label: "121", ikon: "t121" },
  { href: "/network", label: "Network", ikon: "network" },
];
const aktif = (p: string, h: string) => (h === "/" ? p === "/" : p.startsWith(h));

/** Angka di menu Simpul: usulan baru yang belum dilihat. Berkurang begitu tabnya dibuka, dan ikut angka server saat halaman dimuat lagi. */
function useBaru(baru: JumlahBaru) {
  const [x, setX] = useState({ dari: baru, n: baru });
  if (x.dari !== baru) setX({ dari: baru, n: baru });
  useEffect(() => {
    const lihat = (e: Event) => setX((l) => ({ ...l, n: { ...l.n, [(e as CustomEvent<TabDilihat>).detail]: 0 } }));
    window.addEventListener(ACARA_DILIHAT, lihat);
    return () => window.removeEventListener(ACARA_DILIHAT, lihat);
  }, []);
  return x.n.coach + x.n.network + x.n.pembeli;
}

export function Tabs({ baru }: { baru: JumlahBaru }) {
  const n = useBaru(baru);
  const p = usePathname();
  return (
    <nav className="tabs desk" aria-label="Menu utama">
      {MENU.map((m) => (
        <Link key={m.href} href={m.href} className={aktif(p, m.href) ? "on" : ""} aria-current={aktif(p, m.href) ? "page" : undefined}>
          {m.label}{m.href === "/simpul" && n > 0 && <em aria-label={`${n} usulan baru`}>{n}</em>}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav({ baru }: { baru: JumlahBaru }) {
  const n = useBaru(baru);
  const p = usePathname();
  const item = (m: (typeof MENU)[number]) => (
    <Link key={m.href} href={m.href} className={aktif(p, m.href) ? "on" : ""} aria-current={aktif(p, m.href) ? "page" : undefined}>
      <Ikon n={m.ikon} />{m.label}{m.href === "/simpul" && n > 0 && <em aria-label={`${n} usulan baru`}>{n}</em>}
    </Link>
  );
  return (
    <nav className="bn" aria-label="Menu utama">
      {item(MENU[0])}{item(MENU[1])}
      <TombolBicara />
      {item(MENU[2])}{item(MENU[3])}
    </nav>
  );
}
