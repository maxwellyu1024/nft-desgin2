"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, BadgeCheck } from "lucide-react";

const topCreators = [
  {
    id: 1,
    rank: 1,
    name: "Mike Donner",
    avatar: "/nft/futuristic-helmet.jpg",
    totalSales: "24,566",
    change: "+1.78%",
    progress: 85,
    verified: true,
  },
  {
    id: 2,
    rank: 2,
    name: "Alexoven",
    avatar: "/nft/cyber-girl.jpg",
    totalSales: "6,234",
    change: "+85%",
    progress: 60,
    verified: true,
  },
];

const topSellers = [
  {
    id: 1,
    rank: 8,
    name: "Mitine Derrem",
    avatar: "/nft/robot-warrior.jpg",
    totalSales: "3,853",
    change: "+5.3%",
    progress: 70,
    verified: false,
  },
  {
    id: 2,
    rank: 6,
    name: "Alarkahoka",
    avatar: "/nft/ape-avatar.jpg",
    totalSales: "11.8K",
    change: "+3.3%",
    progress: 90,
    verified: false,
  },
];

export function TopSellers() {
  return (
    <section className="container mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          Top Sellers
        </h2>
        <div className="flex gap-2">
          <button className="p-2 rounded-lg glass-card hover:bg-secondary/80 transition-all" aria-label="Previous">
            <ChevronLeft className="h-5 w-5 text-foreground" />
          </button>
          <button className="p-2 rounded-lg glass-card hover:bg-secondary/80 transition-all" aria-label="Next">
            <ChevronRight className="h-5 w-5 text-foreground" />
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-6">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Top Creators Column */}
          <div>
            <div className="flex items-center justify-between mb-4 text-sm text-muted-foreground">
              <span>Top Creators</span>
              <span>Total Sales</span>
            </div>
            <div className="space-y-4">
              {topCreators.map((creator) => (
                <div
                  key={creator.id}
                  className="flex items-center gap-4 p-3 rounded-xl hover:bg-secondary/50 transition-all cursor-pointer"
                >
                  <span className="text-muted-foreground font-medium w-6">{creator.rank}</span>
                  <div className="relative w-12 h-12 rounded-full overflow-hidden">
                    <Image
                      src={creator.avatar || "/placeholder.svg"}
                      alt={creator.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">{creator.name}</span>
                      {creator.verified && (
                        <BadgeCheck className="w-4 h-4 text-neon-cyan" />
                      )}
                    </div>
                    <div className="w-full h-1.5 bg-secondary rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple"
                        style={{ width: `${creator.progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-foreground">{creator.totalSales}</p>
                    <p className="text-xs text-neon-green">{creator.change}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Sellers Column */}
          <div>
            <div className="flex items-center justify-between mb-4 text-sm text-muted-foreground">
              <span>Top Sellers</span>
              <span>% Change</span>
            </div>
            <div className="space-y-4">
              {topSellers.map((seller) => (
                <div
                  key={seller.id}
                  className="flex items-center gap-4 p-3 rounded-xl hover:bg-secondary/50 transition-all cursor-pointer"
                >
                  <span className="text-muted-foreground font-medium w-6">{seller.rank}</span>
                  <div className="relative w-12 h-12 rounded-full overflow-hidden">
                    <Image
                      src={seller.avatar || "/placeholder.svg"}
                      alt={seller.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <span className="font-semibold text-foreground">{seller.name}</span>
                    <div className="w-full h-1.5 bg-secondary rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-neon-green to-neon-cyan"
                        style={{ width: `${seller.progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-foreground">{seller.totalSales}</p>
                    <p className="text-xs text-neon-green">{seller.change}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
