"use client";

import dynamic from "next/dynamic";

const CyberpunkScene = dynamic(
  () => import("@/components/cyberpunk-scene").then((mod) => mod.CyberpunkScene),
  { ssr: false }
);

export default function CyberpunkScenePage() {
  return <CyberpunkScene />;
}
