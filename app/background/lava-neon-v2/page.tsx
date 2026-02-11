"use client";

import dynamic from "next/dynamic";

const LavaNeonV2 = dynamic(
  () => import("@/components/lava-neon-v2").then((mod) => mod.LavaNeonV2),
  { ssr: false }
);

export default function LavaNeonV2Page() {
  return <LavaNeonV2 />;
}
