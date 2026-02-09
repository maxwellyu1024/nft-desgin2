"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef } from "react";

const collections = [
  {
    id: 1,
    name: "Creator Name",
    image: "/nft/cyber-girl.jpg",
    avatar: "/nft/futuristic-helmet.jpg",
    floorPrice: "2.9 ETH",
    volume: "1538 ETH",
    borderColor: "border-neon-purple/60",
    glowColor: "hover:shadow-[0_0_30px_rgba(168,85,247,0.4)]",
  },
  {
    id: 2,
    name: "Cyberpunk",
    image: "/nft/cyberpunk-city.jpg",
    avatar: "/nft/robot-warrior.jpg",
    floorPrice: "1.5 ETH",
    volume: "1300 ETH",
    borderColor: "border-neon-cyan/60",
    glowColor: "hover:shadow-[0_0_30px_rgba(0,212,255,0.4)]",
  },
  {
    id: 3,
    name: "Svraoirctins",
    image: "/nft/space-planet.jpg",
    avatar: "/nft/virtual-cube.jpg",
    floorPrice: "1.5 ETH",
    volume: "2180 ETH",
    borderColor: "border-neon-pink/60",
    glowColor: "hover:shadow-[0_0_30px_rgba(236,72,153,0.4)]",
  },
  {
    id: 4,
    name: "Eovor",
    image: "/nft/abstract-colorful.jpg",
    avatar: "/nft/ape-avatar.jpg",
    floorPrice: "3.0 ETH",
    volume: "890 ETH",
    borderColor: "border-neon-green/60",
    glowColor: "hover:shadow-[0_0_30px_rgba(34,197,94,0.4)]",
  },
];

export function TrendingCollections() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 300;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section className="container mx-auto px-4 py-8 md:py-12 relative">
      {/* Decorative wireframe sphere */}
      <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-32 h-32 opacity-20 pointer-events-none">
        <div className="w-full h-full rounded-full border border-neon-cyan/30" style={{ 
          background: "radial-gradient(circle, transparent 60%, rgba(0,212,255,0.1) 100%)"
        }} />
      </div>
      
      <div className="flex items-center justify-between mb-6 md:mb-8">
        <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-foreground">
          Trending Collections
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => scroll("left")}
            className="p-2 rounded-lg glass-card hover:bg-secondary/80 transition-all border border-glass-border"
            aria-label="Scroll left"
          >
            <ChevronLeft className="h-4 w-4 md:h-5 md:w-5 text-foreground" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-2 rounded-lg glass-card hover:bg-secondary/80 transition-all border border-glass-border"
            aria-label="Scroll right"
          >
            <ChevronRight className="h-4 w-4 md:h-5 md:w-5 text-foreground" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 md:gap-6 overflow-x-auto pb-4 -mx-4 px-4 snap-x snap-mandatory"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {collections.map((collection) => (
          <div
            key={collection.id}
            className={`flex-shrink-0 w-56 md:w-64 glass-card rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer group border ${collection.borderColor} ${collection.glowColor} snap-start`}
          >
            <div className="relative h-32 md:h-40 overflow-hidden">
              <Image
                src={collection.image || "/placeholder.svg"}
                alt={collection.name}
                fill
                className="object-cover group-hover:scale-110 transition-transform duration-500"
              />
              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
            </div>
            <div className="p-3 md:p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="relative w-8 h-8 md:w-9 md:h-9 rounded-full overflow-hidden border-2 border-neon-cyan shadow-[0_0_10px_rgba(0,212,255,0.3)]">
                  <Image
                    src={collection.avatar || "/placeholder.svg"}
                    alt={collection.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <span className="font-semibold text-foreground text-sm md:text-base">{collection.name}</span>
              </div>
              <div className="flex items-center justify-between text-xs md:text-sm">
                <div>
                  <span className="text-muted-foreground text-xs">Floor</span>
                  <p className="text-neon-cyan font-semibold">{collection.floorPrice}</p>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground flex items-center gap-1 justify-end text-xs">
                    <svg className="w-3 h-3 text-neon-green" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 1.5l-8 13.5h16l-8-13.5z" />
                    </svg>
                    {collection.volume}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
        {/* Peek card for scroll indication */}
        <div className="flex-shrink-0 w-16 md:w-24" aria-hidden="true" />
      </div>
    </section>
  );
}
