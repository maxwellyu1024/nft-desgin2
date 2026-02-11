"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV2 = dynamic(
  () => import("@/components/lava-lamp-procedural-v2").then((mod) => mod.LavaLampProceduralV2),
  { ssr: false }
);

export default function LavaLampProceduralV2Page() {
  return <LavaLampProceduralV2 />;
}
