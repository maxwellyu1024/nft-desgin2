"use client";

import dynamic from "next/dynamic";

const NeonFluidBackground = dynamic(
  () => import("@/components/neon-fluid-background").then((mod) => mod.NeonFluidBackground),
  { ssr: false }
);

export default function NeonFluidPage() {
  return <NeonFluidBackground className="fixed inset-0" />;
}
