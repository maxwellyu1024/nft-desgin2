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
    gradient: "from-neon-cyan via-neon-purple to-neon-purple",
  },
  {
    id: 2,
    rank: 2,
    name: "Alexoven",
    avatar: "/nft/cyber-girl.jpg",
    totalSales: "6,234",
    change: "+85%",
    progress: 55,
    verified: true,
    gradient: "from-neon-cyan via-neon-green to-neon-green",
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
    gradient: "from-neon-pink via-neon-purple to-neon-purple",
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
    gradient: "from-neon-green via-neon-cyan to-neon-cyan",
  },
];

export function TopSellers() {
  return (
    <section className="container mx-auto px-4 py-8 md:py-12">
      <div className="flex items-center justify-between mb-6 md:mb-8">
        <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-foreground">
          Top Sellers
        </h2>
        <div className="flex gap-2">
          <button className="p-2 rounded-lg glass-card hover:bg-secondary/80 transition-all border border-glass-border" aria-label="Previous">
            <ChevronLeft className="h-4 w-4 md:h-5 md:w-5 text-foreground" />
          </button>
          <button className="p-2 rounded-lg glass-card hover:bg-secondary/80 transition-all border border-glass-border" aria-label="Next">
            <ChevronRight className="h-4 w-4 md:h-5 md:w-5 text-foreground" />
          </button>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-4 md:p-6 border border-glass-border">
        <div className="grid md:grid-cols-2 gap-6 md:gap-8">
          {/* Top Creators Column */}
          <div>
            <div className="flex items-center justify-between mb-4 text-xs md:text-sm text-muted-foreground px-2">
              <span>Top Creators</span>
              <span>Total Sales</span>
            </div>
            <div className="space-y-3">
              {topCreators.map((creator) => (
                <div
                  key={creator.id}
                  className="flex items-center gap-3 md:gap-4 p-2 md:p-3 rounded-xl hover:bg-secondary/30 transition-all cursor-pointer group"
                >
                  <span className="text-muted-foreground font-medium w-5 text-sm">{creator.rank}</span>
                  <div className="relative w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden ring-2 ring-glass-border group-hover:ring-neon-cyan/50 transition-all">
                    <Image
                      src={creator.avatar || "/placeholder.svg"}
                      alt={creator.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-foreground text-sm md:text-base truncate">{creator.name}</span>
                      {creator.verified && (
                        <BadgeCheck className="w-4 h-4 text-neon-cyan shrink-0" />
                      )}
                    </div>
                    <div className="w-full h-1.5 bg-secondary/60 rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${creator.gradient} transition-all duration-500`}
                        style={{ width: `${creator.progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-foreground text-sm md:text-base">{creator.totalSales}</p>
                    <p className="text-xs text-neon-green">{creator.change}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Sellers Column */}
          <div>
            <div className="flex items-center justify-between mb-4 text-xs md:text-sm text-muted-foreground px-2">
              <span>Top Sellers</span>
              <span>% Change</span>
            </div>
            <div className="space-y-3">
              {topSellers.map((seller) => (
                <div
                  key={seller.id}
                  className="flex items-center gap-3 md:gap-4 p-2 md:p-3 rounded-xl hover:bg-secondary/30 transition-all cursor-pointer group"
                >
                  <span className="text-muted-foreground font-medium w-5 text-sm">{seller.rank}</span>
                  <div className="relative w-10 h-10 md:w-12 md:h-12 rounded-full overflow-hidden ring-2 ring-glass-border group-hover:ring-neon-purple/50 transition-all">
                    <Image
                      src={seller.avatar || "/placeholder.svg"}
                      alt={seller.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="font-semibold text-foreground text-sm md:text-base truncate block">{seller.name}</span>
                    <div className="w-full h-1.5 bg-secondary/60 rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${seller.gradient} transition-all duration-500`}
                        style={{ width: `${seller.progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-foreground text-sm md:text-base">{seller.totalSales}</p>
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
