"use client";

import dynamic from "next/dynamic";

const NeonNebulaV2 = dynamic(
  () => import("@/components/neon-nebula-v2").then((mod) => mod.NeonNebulaV2),
  { ssr: false }
);

export default function NeonNebulaV2Page() {
  return <NeonNebulaV2 />;
}
