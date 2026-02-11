"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV9 = dynamic(
  () => import("@/components/lava-lamp-procedural-v9").then((mod) => mod.LavaLampProceduralV9),
  { ssr: false }
);

export default function LavaLampProceduralV9Page() {
  return <LavaLampProceduralV9 />;
}
