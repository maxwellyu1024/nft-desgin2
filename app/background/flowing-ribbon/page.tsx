"use client";

import dynamic from "next/dynamic";

const FlowingRibbon = dynamic(
  () => import("@/components/flowing-ribbon").then((mod) => mod.FlowingRibbon),
  { ssr: false }
);

export default function FlowingRibbonPage() {
  return <FlowingRibbon />;
}
