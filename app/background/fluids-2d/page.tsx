"use client";

import dynamic from "next/dynamic";

const Fluids2D = dynamic(
  () => import("@/components/fluids-2d").then((mod) => mod.Fluids2D),
  { ssr: false }
);

export default function Fluids2DPage() {
  return <Fluids2D />;
}
