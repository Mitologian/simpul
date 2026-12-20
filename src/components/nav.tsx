"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ikon } from "./ikon";

const MENU = [
  { href: "/", label: "Asisten", ikon: "asisten" },
  { href: "/simpul", label: "Simpul", ikon: "simpul" },
  { href: "/121", label: "121", ikon: "t121" },
  { href: "/network", label: "Network", ikon: "network" },
];
const aktif = (p: string, h: string) => (h === "/" ? p === "/" : p.startsWith(h));

export function Tabs({ antrean }: { antrean: number }) {
  const p = usePathname();
  return (
    <nav className="tabs desk" aria-label="Menu utama">
      {MENU.map((m) => (
        <Link key={m.href} href={m.href} className={aktif(p, m.href) ? "on" : ""} aria-current={aktif(p, m.href) ? "page" : undefined}>
          {m.label}{m.href === "/simpul" && antrean > 0 && <em>{antrean}</em>}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav({ antrean }: { antrean: number }) {
  const p = usePathname();
  const item = (m: (typeof MENU)[number]) => (
    <Link key={m.href} href={m.href} className={aktif(p, m.href) ? "on" : ""} aria-current={aktif(p, m.href) ? "page" : undefined}>
      <Ikon n={m.ikon} />{m.label}{m.href === "/simpul" && antrean > 0 && <em>{antrean}</em>}
    </Link>
  );
  return (
    <nav className="bn" aria-label="Menu utama">
      {item(MENU[0])}{item(MENU[1])}
      <div><Link href="/catat" className="mic" aria-label="Catat 121"><Ikon n="mic" /></Link></div>
      {item(MENU[2])}{item(MENU[3])}
    </nav>
  );
}
