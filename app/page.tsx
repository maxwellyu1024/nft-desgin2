"use client";

import dynamic from "next/dynamic";
import { Navbar } from "@/components/navbar";
import { HeroSection } from "@/components/hero-section";
import { BlockchainFilter } from "@/components/blockchain-filter";
import { TrendingCollections } from "@/components/trending-collections";
import { TopSellers } from "@/components/top-sellers";
import { ExploreSection } from "@/components/explore-section";
import { Footer } from "@/components/footer";

// Dynamically import Three.js background to avoid SSR issues
const ThreeBackground = dynamic(
  () => import("@/components/three-background").then((mod) => mod.ThreeBackground),
  { ssr: false }
);

export default function NFTMarketplace() {
  return (
    <div className="min-h-screen relative overflow-x-hidden">
      {/* 3D Animated Background */}
      <ThreeBackground />

      {/* Main Content */}
      <div className="relative z-10">
        <div className="pt-4">
          <Navbar />
        </div>
        <main className="pt-4">
          <HeroSection />
          <BlockchainFilter />
          <TrendingCollections />
          <TopSellers />
          <ExploreSection />
        </main>
        <Footer />
      </div>
    </div>
  );
}
