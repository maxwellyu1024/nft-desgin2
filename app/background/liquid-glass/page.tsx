"use client";

import dynamic from "next/dynamic";

const LiquidGlass = dynamic(
  () => import("@/components/liquid-glass").then((mod) => mod.LiquidGlass),
  { ssr: false }
);

export default function LiquidGlassPage() {
  return <LiquidGlass />;
}
