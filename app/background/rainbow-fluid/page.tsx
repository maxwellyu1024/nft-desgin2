"use client";

import dynamic from "next/dynamic";

const RainbowFluid = dynamic(
  () => import("@/components/rainbow-fluid").then((mod) => mod.RainbowFluid),
  { ssr: false }
);

export default function RainbowFluidPage() {
  return <RainbowFluid />;
}
