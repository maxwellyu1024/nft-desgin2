"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV8 = dynamic(
  () => import("@/components/lava-lamp-procedural-v8").then((mod) => mod.LavaLampProceduralV8),
  { ssr: false }
);

export default function LavaLampProceduralV8Page() {
  return <LavaLampProceduralV8 />;
}
