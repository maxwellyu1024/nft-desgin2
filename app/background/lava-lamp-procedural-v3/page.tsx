"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV3 = dynamic(
  () => import("@/components/lava-lamp-procedural-v3").then((mod) => mod.LavaLampProceduralV3),
  { ssr: false }
);

export default function LavaLampProceduralV3Page() {
  return <LavaLampProceduralV3 />;
}
