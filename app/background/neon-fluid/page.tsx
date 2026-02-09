"use client";

import dynamic from "next/dynamic";
import Link from "next/link";

const NeonFluidBackground = dynamic(
  () => import("@/components/neon-fluid-background").then((mod) => mod.NeonFluidBackground),
  { ssr: false }
);

export default function NeonFluidPage() {
  return (
    <div className="min-h-screen relative">
      <NeonFluidBackground />

      {/* Content overlay */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center text-white">
        <div className="text-center space-y-6 px-4">
          <p className="text-sm uppercase tracking-widest text-cyan-400">3D NFT Carousel</p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-wide">
            Explore the Future of
            <br />
            <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 bg-clip-text text-transparent">
              Digital Collectibles
            </span>
          </h1>
          <p className="text-gray-300 max-w-md mx-auto">
            Explore digital art arousal plates and premium digital art of royal collectible.
          </p>
          <button className="mt-4 px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full font-semibold hover:opacity-90 transition-opacity">
            View Collection
          </button>
        </div>

        {/* Back link */}
        <Link
          href="/"
          className="absolute top-6 left-6 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg backdrop-blur-sm transition-colors"
        >
          &larr; 返回测试中心
        </Link>

        {/* Info */}
        <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end text-sm text-gray-400">
          <div>
            <p>移动鼠标可与背景互动</p>
            <p className="text-xs mt-1">Three.js + GLSL Shader 实现</p>
          </div>
          <div className="text-right">
            <p>霓虹流体渐变</p>
            <p className="text-xs mt-1">Simplex Noise + FBM</p>
          </div>
        </div>
      </div>
    </div>
  );
}
