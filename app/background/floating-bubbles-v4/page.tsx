"use client";

import dynamic from "next/dynamic";

const FloatingBubblesV4 = dynamic(
  () => import("@/components/floating-bubbles-v4").then((mod) => mod.FloatingBubblesV4),
  { ssr: false }
);

export default function FloatingBubblesV4Page() {
  return <FloatingBubblesV4 />;
}
