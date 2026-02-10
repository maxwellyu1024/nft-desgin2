"use client";

import dynamic from "next/dynamic";

const FloatingBubbles = dynamic(
  () => import("@/components/floating-bubbles").then((mod) => mod.FloatingBubbles),
  { ssr: false }
);

export default function FloatingBubblesPage() {
  return <FloatingBubbles />;
}
