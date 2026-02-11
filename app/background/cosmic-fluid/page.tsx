"use client";

import dynamic from "next/dynamic";

const CosmicFluid = dynamic(
  () => import("@/components/cosmic-fluid").then((mod) => mod.CosmicFluid),
  { ssr: false }
);

export default function CosmicFluidPage() {
  return <CosmicFluid />;
}
