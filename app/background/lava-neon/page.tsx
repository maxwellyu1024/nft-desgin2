"use client";

import dynamic from "next/dynamic";

const LavaNeon = dynamic(
  () => import("@/components/lava-neon").then((mod) => mod.LavaNeon),
  { ssr: false }
);

export default function LavaNeonPage() {
  return <LavaNeon />;
}
