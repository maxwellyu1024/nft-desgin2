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
  },
  {
    id: 2,
    name: "Cyberpunk",
    image: "/nft/cyberpunk-city.jpg",
    avatar: "/nft/robot-warrior.jpg",
    floorPrice: "1.5 ETH",
    volume: "1300 ETH",
  },
  {
    id: 3,
    name: "Svraoirctins",
    image: "/nft/space-planet.jpg",
    avatar: "/nft/virtual-cube.jpg",
    floorPrice: "1.5 ETH",
    volume: "2180 ETH",
  },
  {
    id: 4,
    name: "Eovor",
    image: "/nft/abstract-colorful.jpg",
    avatar: "/nft/ape-avatar.jpg",
    floorPrice: "3.0 ETH",
    volume: "890 ETH",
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
    <section className="container mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">
          Trending Collections
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => scroll("left")}
            className="p-2 rounded-lg glass-card hover:bg-secondary/80 transition-all"
            aria-label="Scroll left"
          >
            <ChevronLeft className="h-5 w-5 text-foreground" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-2 rounded-lg glass-card hover:bg-secondary/80 transition-all"
            aria-label="Scroll right"
          >
            <ChevronRight className="h-5 w-5 text-foreground" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-6 overflow-x-auto scrollbar-hide pb-4 -mx-4 px-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {collections.map((collection) => (
          <div
            key={collection.id}
            className="flex-shrink-0 w-64 glass-card rounded-2xl overflow-hidden hover:neon-glow-cyan transition-all cursor-pointer group"
          >
            <div className="relative h-40">
              <Image
                src={collection.image || "/placeholder.svg"}
                alt={collection.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-neon-cyan">
                  <Image
                    src={collection.avatar || "/placeholder.svg"}
                    alt={collection.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <span className="font-semibold text-foreground">{collection.name}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div>
                  <span className="text-muted-foreground">Floor</span>
                  <p className="text-neon-cyan font-medium">{collection.floorPrice}</p>
                </div>
                <div className="text-right">
                  <span className="text-muted-foreground flex items-center gap-1 justify-end">
                    <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 2L2 12l10 10 10-10L12 2z" />
                    </svg>
                    {collection.volume}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
