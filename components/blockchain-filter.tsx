"use client";

import { useState } from "react";

const blockchains = [
  {
    id: "ethereum",
    name: "Ethereum",
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 1.75l-6.25 10.5L12 16l6.25-3.75L12 1.75zM5.75 13.5L12 22.25l6.25-8.75L12 17.25 5.75 13.5z" />
      </svg>
    ),
    color: "from-[#627eea] to-[#8a9cf7]",
  },
  {
    id: "solana",
    name: "Solana",
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M4 17.5L7.5 14H20l-3.5 3.5H4zM4 6.5L7.5 10H20l-3.5-3.5H4zM4 12l3.5-3.5H20L16.5 12H4z" />
      </svg>
    ),
    color: "from-[#00ffa3] to-[#9945ff]",
  },
  {
    id: "polygon",
    name: "Polygon",
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M16.5 8.5l-4.5 2.6v5.2l4.5-2.6V8.5zm-9 0v5.2l4.5 2.6v-5.2L7.5 8.5zm4.5-2.6L7.5 8.5l4.5 2.6 4.5-2.6-4.5-2.6z" />
      </svg>
    ),
    color: "from-[#8247e5] to-[#a87eff]",
  },
  {
    id: "tezos",
    name: "Tezos",
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2L8 6h3v4l-5 5v5h2v-4l5-5 5 5v4h2v-5l-5-5V6h3l-4-4h-2z" />
      </svg>
    ),
    color: "from-[#2c7df7] to-[#6eb4ff]",
  },
];

export function BlockchainFilter() {
  const [selected, setSelected] = useState("ethereum");

  return (
    <section className="container mx-auto px-4 py-8">
      <div className="flex flex-wrap justify-center gap-4">
        {blockchains.map((chain) => (
          <button
            key={chain.id}
            onClick={() => setSelected(chain.id)}
            className={`flex items-center gap-2 px-6 py-3 rounded-full font-medium transition-all ${
              selected === chain.id
                ? `bg-gradient-to-r ${chain.color} text-white shadow-lg`
                : "glass-card text-muted-foreground hover:text-foreground hover:bg-secondary/80"
            }`}
          >
            {chain.icon}
            {chain.name}
          </button>
        ))}
      </div>
    </section>
  );
}
