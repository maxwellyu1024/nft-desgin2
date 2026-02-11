"use client";

import dynamic from "next/dynamic";

const Bubble = dynamic(
  () => import("@/components/bubble").then((mod) => mod.Bubble),
  { ssr: false }
);

export default function BubblePage() {
  return <Bubble />;
}
