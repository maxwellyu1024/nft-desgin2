"use client";

import dynamic from "next/dynamic";

const LiquidGlassV2 = dynamic(
  () => import("@/components/liquid-glass-v2").then((mod) => mod.LiquidGlassV2),
  { ssr: false }
);

export default function LiquidGlassV2Page() {
  return <LiquidGlassV2 />;
}
