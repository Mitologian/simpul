"use client";
import { useEffect } from "react";
import { tandaiDilihat } from "@/lib/aksi-dilihat";
import type { TabDilihat } from "@/lib/dilihat-dasar";

export const ACARA_DILIHAT = "simpul-dilihat";

/** Menandai tab sudah dibuka dan langsung mengurangi angka di menu tanpa memuat ulang halaman. */
export function TandaiDilihat({ tab, pada }: { tab: TabDilihat; pada: string }) {
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(ACARA_DILIHAT, { detail: tab }));
    tandaiDilihat(tab, pada).catch(() => {});
  }, [tab, pada]);
  return null;
}
