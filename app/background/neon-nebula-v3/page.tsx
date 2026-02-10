"use client";

import dynamic from "next/dynamic";

const NeonNebulaV3 = dynamic(
  () => import("@/components/neon-nebula-v3").then((mod) => mod.NeonNebulaV3),
  { ssr: false }
);

export default function NeonNebulaV3Page() {
  return <NeonNebulaV3 />;
}
