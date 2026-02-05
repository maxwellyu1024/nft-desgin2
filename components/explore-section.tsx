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
    name: "Cyberpunk Citie",
    image: "/nft/cyberpunk-city.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Gaming",
  },
  {
    id: 3,
    name: "Blas Mirher",
    image: "/nft/cyber-girl.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Art",
  },
  {
    id: 4,
    name: "Gaming Fisher",
    image: "/nft/virtual-cube.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Gaming",
  },
  {
    id: 5,
    name: "Tech Drowms",
    image: "/nft/futuristic-helmet.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Music",
  },
  {
    id: 6,
    name: "Rols",
    image: "/nft/ape-avatar.jpg",
    price: "0.5 ETH",
    highestBid: "1 ETH",
    category: "Art",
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
    <section className="container mx-auto px-4 py-12">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
        <h2 className="text-2xl md:text-3xl font-bold text-foreground">Explore</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                activeCategory === category
                  ? "bg-foreground text-background"
                  : "glass-card text-muted-foreground hover:text-foreground hover:bg-secondary/80"
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="glass-card rounded-2xl overflow-hidden hover:neon-glow-purple transition-all cursor-pointer group"
          >
            <div className="relative aspect-square">
              <Image
                src={item.image || "/placeholder.svg"}
                alt={item.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-4">
              <h3 className="font-semibold text-foreground mb-3 truncate">{item.name}</h3>
              <div className="flex items-center justify-between text-xs md:text-sm">
                <div className="flex items-center gap-1 text-neon-cyan">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2L2 12l10 10 10-10L12 2z" />
                  </svg>
                  {item.price}
                </div>
                <div className="flex items-center gap-1 text-neon-green">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2L2 12l10 10 10-10L12 2z" />
                  </svg>
                  {item.highestBid}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
