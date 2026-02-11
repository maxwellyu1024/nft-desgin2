"use client";

import dynamic from "next/dynamic";

const LavaLampProceduralV6 = dynamic(
  () => import("@/components/lava-lamp-procedural-v6").then((mod) => mod.LavaLampProceduralV6),
  { ssr: false }
);

export default function LavaLampProceduralV6Page() {
  return <LavaLampProceduralV6 />;
}
