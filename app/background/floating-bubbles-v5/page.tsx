"use client";

import dynamic from "next/dynamic";

const FloatingBubblesV5 = dynamic(
  () => import("@/components/floating-bubbles-v5").then((mod) => mod.FloatingBubblesV5),
  { ssr: false }
);

export default function FloatingBubblesV5Page() {
  return <FloatingBubblesV5 />;
}
