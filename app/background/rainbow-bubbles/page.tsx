"use client";

import dynamic from "next/dynamic";

const RainbowBubbles = dynamic(
  () => import("@/components/rainbow-bubbles").then((mod) => mod.RainbowBubbles),
  { ssr: false }
);

export default function RainbowBubblesPage() {
  return <RainbowBubbles />;
}
