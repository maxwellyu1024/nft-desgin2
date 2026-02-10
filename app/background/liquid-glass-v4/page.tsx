"use client";

import dynamic from "next/dynamic";

const LiquidGlassV4 = dynamic(
  () => import("@/components/liquid-glass-v4").then((mod) => mod.LiquidGlassV4),
  { ssr: false }
);

export default function LiquidGlassV4Page() {
  return <LiquidGlassV4 />;
}
