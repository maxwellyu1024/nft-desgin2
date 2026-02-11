"use client";

import dynamic from "next/dynamic";

const LiquidGlassV6 = dynamic(
  () => import("@/components/liquid-glass-v6").then((mod) => mod.LiquidGlassV6),
  { ssr: false }
);

export default function LiquidGlassV6Page() {
  return <LiquidGlassV6 />;
}
