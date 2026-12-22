const P: Record<string, React.ReactNode> = {
  asisten: <><path d="M4 5h16v11H9l-5 4z" /><path d="M8 10h8M8 13h5" /></>,
  simpul: <><circle cx="6" cy="12" r="3" /><circle cx="18" cy="12" r="3" /><path d="M9 12h6" /></>,
  t121: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  network: <><circle cx="12" cy="5" r="2.5" /><circle cx="5" cy="18" r="2.5" /><circle cx="19" cy="18" r="2.5" /><path d="M12 7.5v4M12 11.5l-5.5 4.5M12 11.5l5.5 4.5" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  clip: <path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8" />,
  kartu: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="11" r="2" /><path d="M5.5 16a3 3 0 0 1 6 0M14.5 10H18M14.5 14H18" /></>,
  profil: <><circle cx="10" cy="8" r="4" /><path d="M3 20a7 7 0 0 1 9.5-6.5M14 20l.6-2.6 4.9-4.9a1.4 1.4 0 0 1 2 2l-4.9 4.9z" /></>,
  kenalan: <><circle cx="9" cy="8" r="4" /><path d="M2 20a7 7 0 0 1 14 0M19 8v6M16 11h6" /></>,
  atur: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.5" /><circle cx="8" cy="17" r="2.5" /></>,
  send: <path d="M4 12l16-8-6 16-2-7z" />,
};
export function Ikon({ n }: { n: keyof typeof P | string }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{P[n]}</svg>;
}
export function Ring({ n, fg = "#fff", bg = "rgba(255,255,255,.28)", tx = "#fff", size }: { n: number; fg?: string; bg?: string; tx?: string; size?: number }) {
  const C = 2 * Math.PI * 32;
  return (
    <svg className="ring" viewBox="0 0 78 78" style={size ? { width: size, height: size } : undefined} role="img" aria-label={`${n} dari 4 121 minggu ini`}>
      <circle cx="39" cy="39" r="32" fill="none" stroke={bg} strokeWidth="8" />
      <circle cx="39" cy="39" r="32" fill="none" stroke={fg} strokeOpacity={n ? 1 : 0} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(C * Math.min(n, 4)) / 4} ${C}`} transform="rotate(-90 39 39)" />
      <text x="39" y="45" textAnchor="middle" fontWeight="800" fontSize="18" fill={tx}>{n}/4</text>
    </svg>
  );
}
