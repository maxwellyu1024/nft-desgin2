"use client";

import dynamic from "next/dynamic";
import { DemoContent } from "@/components/demo-content";

const NeonNebula = dynamic(
  () => import("@/components/neon-nebula").then((mod) => mod.NeonNebula),
  { ssr: false }
);

export default function NeonNebulaPage() {
  return (
    <>
      <NeonNebula />
      <DemoContent />
    </>
  );
}
