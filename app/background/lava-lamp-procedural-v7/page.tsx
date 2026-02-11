"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV7 = dynamic(
  () => import("@/components/lava-lamp-procedural-v7").then((mod) => mod.LavaLampProceduralV7),
  { ssr: false }
);

export default function LavaLampProceduralV7Page() {
  return <LavaLampProceduralV7 />;
}
