"use client";

import dynamic from "next/dynamic";

const LiquidGlassV5 = dynamic(
  () => import("@/components/liquid-glass-v5").then((mod) => mod.LiquidGlassV5),
  { ssr: false }
);

export default function LiquidGlassV5Page() {
  return <LiquidGlassV5 />;
}
