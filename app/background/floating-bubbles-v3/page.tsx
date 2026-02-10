"use client";

import dynamic from "next/dynamic";

const FloatingBubblesV3 = dynamic(
  () => import("@/components/floating-bubbles-v3").then((mod) => mod.FloatingBubblesV3),
  { ssr: false }
);

export default function FloatingBubblesV3Page() {
  return <FloatingBubblesV3 />;
}
