"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV11 = dynamic(
  () => import("@/components/lava-lamp-procedural-v11").then((mod) => mod.LavaLampProceduralV11),
  { ssr: false }
);

export default function LavaLampProceduralV11Page() {
  return <LavaLampProceduralV11 />;
}
