"use client";

import dynamic from "next/dynamic";

const LavaLampProcedural = dynamic(
  () => import("@/components/lava-lamp-procedural").then((mod) => mod.LavaLampProcedural),
  { ssr: false }
);

export default function LavaLampProceduralPage() {
  return <LavaLampProcedural />;
}
