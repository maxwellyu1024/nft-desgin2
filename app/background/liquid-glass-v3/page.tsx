"use client";

import dynamic from "next/dynamic";

const LiquidGlassV3 = dynamic(
  () => import("@/components/liquid-glass-v3").then((mod) => mod.LiquidGlassV3),
  { ssr: false }
);

export default function LiquidGlassV3Page() {
  return <LiquidGlassV3 />;
}
