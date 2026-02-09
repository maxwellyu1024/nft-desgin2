"use client";

import Image from "next/image";
import { useState } from "react";

const categories = ["Art", "Gaming", "Music", "Virtual Worlds"];

const nftItems = [
  {
    id: 1,
    name: "Futurise Snums",
    image: "/nft/robot-warrior.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Art",
  },
  {
    id: 2,
    name: "Blas Mirher",
    image: "/nft/cyber-girl.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Art",
  },
  {
    id: 3,
    name: "Rols",
    image: "/nft/ape-avatar.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Art",
  },
  {
    id: 4,
    name: "Cyberpunk Citie",
    image: "/nft/cyberpunk-city.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Gaming",
  },
  {
    id: 5,
    name: "Gaming Fisher",
    image: "/nft/virtual-cube.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Gaming",
  },
  {
    id: 6,
    name: "Tech Drowms",
    image: "/nft/futuristic-helmet.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Music",
  },
  {
    id: 7,
    name: "Deathy Maritt",
    image: "/nft/space-planet.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Virtual Worlds",
  },
  {
    id: 8,
    name: "Virtual Worlds",
    image: "/nft/abstract-colorful.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Virtual Worlds",
  },
];

export function ExploreSection() {
  const [activeCategory, setActiveCategory] = useState("Art");

  const filteredItems = nftItems.filter(
    (item) => activeCategory === "All" || item.category === activeCategory
  );

  return (
    <section className="container mx-auto px-4 py-8 md:py-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 md:mb-8 gap-4">
        <h2 className="text-xl md:text-2xl lg:text-3xl font-bold text-foreground">Explore</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-4 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-medium transition-all duration-300 ${
                activeCategory === category
                  ? "bg-foreground text-background shadow-[0_0_15px_rgba(226,232,240,0.2)]"
                  : "glass-card text-muted-foreground hover:text-foreground hover:bg-secondary/60 border border-glass-border"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
        {filteredItems.slice(0, 3).map((item) => (
          <div
            key={item.id}
            className="glass-card rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer group border border-glass-border hover:border-neon-purple/50 hover:shadow-[0_0_30px_rgba(168,85,247,0.3)]"
          >
            <div className="relative aspect-[4/5]">
              <Image
                src={item.image || "/placeholder.svg"}
                alt={item.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              {/* Gradient overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
            </div>
            <div className="p-3 md:p-4">
              <h3 className="font-semibold text-foreground mb-2 md:mb-3 truncate text-sm md:text-base">{item.name}</h3>
              <div className="flex items-center justify-between text-xs md:text-sm">
                <div className="flex items-center gap-1 text-neon-cyan">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 1.5l-8 13.5h16l-8-13.5zm0 3.5l5.5 9h-11l5.5-9zm0 14l8-4.5v6l-8 4.5-8-4.5v-6l8 4.5z" />
                  </svg>
                  <span className="font-medium">{item.price}</span>
                </div>
                <div className="flex items-center gap-1 text-neon-green">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 1.5l-8 13.5h16l-8-13.5z" />
                  </svg>
                  <span className="font-medium">{item.highestBid}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
