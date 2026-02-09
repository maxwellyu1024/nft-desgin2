"use client";

import { useState } from "react";
import Image from "next/image";

const blockchains = [
  {
    id: "ethereum",
    name: "Ethereum",
    logo: "https://cryptologos.cc/logos/ethereum-eth-logo.svg?v=029",
    color: "from-[#627eea] to-[#8a9cf7]",
    glowColor: "rgba(98,126,234,0.4)",
  },
  {
    id: "solana",
    name: "Solana",
    logo: "https://cryptologos.cc/logos/solana-sol-logo.svg?v=029",
    color: "from-[#14f195] to-[#9945ff]",
    glowColor: "rgba(153,69,255,0.4)",
  },
  {
    id: "polygon",
    name: "Polygon",
    logo: "https://cryptologos.cc/logos/polygon-matic-logo.svg?v=029",
    color: "from-[#8247e5] to-[#a87eff]",
    glowColor: "rgba(130,71,229,0.4)",
  },
  {
    id: "tezos",
    name: "Tezos",
    logo: "https://cryptologos.cc/logos/tezos-xtz-logo.svg?v=029",
    color: "from-[#2c7df7] to-[#44d7b6]",
    glowColor: "rgba(44,125,247,0.4)",
  },
];

export function BlockchainFilter() {
  const [selected, setSelected] = useState("tezos");

  return (
    <section className="container mx-auto px-4 py-6 md:py-8">
      <div className="flex flex-wrap justify-center gap-3 md:gap-4">
        {blockchains.map((chain) => {
          const isSelected = selected === chain.id;
          return (
            <button
              key={chain.id}
              onClick={() => setSelected(chain.id)}
              className={`flex items-center gap-2 px-5 md:px-6 py-2.5 md:py-3 rounded-full font-medium transition-all duration-300 ${
                isSelected
                  ? `bg-gradient-to-r ${chain.color} text-white`
                  : "glass-card text-muted-foreground hover:text-foreground hover:bg-secondary/80 border border-glass-border"
              }`}
              style={{
                boxShadow: isSelected ? `0 0 25px ${chain.glowColor}` : undefined,
              }}
            >
              {/* Chain Logo */}
              <div className="relative w-5 h-5">
                <Image
                  src={chain.logo || "/placeholder.svg"}
                  alt={chain.name}
                  fill
                  className={`object-contain ${isSelected ? "brightness-0 invert" : ""}`}
                />
              </div>
              <span className="text-sm md:text-base">{chain.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
