"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV10 = dynamic(
  () => import("@/components/lava-lamp-procedural-v10").then((mod) => mod.LavaLampProceduralV10),
  { ssr: false }
);

export default function LavaLampProceduralV10Page() {
  return <LavaLampProceduralV10 />;
}
