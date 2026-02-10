"use client";

import dynamic from "next/dynamic";

const FloatingBubblesV2 = dynamic(
  () => import("@/components/floating-bubbles-v2").then((mod) => mod.FloatingBubblesV2),
  { ssr: false }
);

export default function FloatingBubblesV2Page() {
  return <FloatingBubblesV2 />;
}
