"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV4 = dynamic(
  () => import("@/components/lava-lamp-procedural-v4").then((mod) => mod.LavaLampProceduralV4),
  { ssr: false }
);

export default function LavaLampProceduralV4Page() {
  return <LavaLampProceduralV4 />;
}
