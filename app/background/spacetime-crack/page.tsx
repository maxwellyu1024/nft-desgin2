"use client";

import dynamic from "next/dynamic";
import Link from "next/link";

const SpacetimeCrackBackground = dynamic(
  () => import("@/components/spacetime-crack-background").then((mod) => mod.SpacetimeCrackBackground),
  { ssr: false }
);

export default function SpacetimeCrackPage() {
  return (
    <div className="min-h-screen relative">
      <SpacetimeCrackBackground />

      {/* Content overlay */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center text-white">
        <div className="text-center space-y-6 px-4">
          <h1 className="text-4xl md:text-6xl font-bold tracking-wider">
            时空裂缝
          </h1>
          <p className="text-lg md:text-xl text-gray-300 max-w-md mx-auto">
            3D 碎片化背景效果，支持鼠标交互
          </p>
        </div>

        {/* Back link */}
        <Link
          href="/"
          className="absolute top-6 left-6 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg backdrop-blur-sm transition-colors"
        >
          &larr; 返回测试中心
        </Link>
      </div>
    </div>
  );
}
