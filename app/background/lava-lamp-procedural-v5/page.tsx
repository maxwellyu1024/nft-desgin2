"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV5 = dynamic(
  () => import("@/components/lava-lamp-procedural-v5").then((mod) => mod.LavaLampProceduralV5),
  { ssr: false }
);

export default function LavaLampProceduralV5Page() {
  return <LavaLampProceduralV5 />;
}
