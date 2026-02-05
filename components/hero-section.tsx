"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";

const featuredNFTs = [
  {
    id: 1,
    name: "Futuristic Cames",
    image: "/nft/futuristic-helmet.jpg",
    price: "3 ETH",
    volume: "258 ETH",
  },
  {
    id: 2,
    name: "Cyberpunk NFT",
    image: "/nft/cyberpunk-city.jpg",
    price: "8 ETH",
    volume: "36 ETH",
  },
  {
    id: 3,
    name: "Cobart Elove",
    image: "/nft/space-planet.jpg",
    price: "4.5 ETH",
    volume: "120 ETH",
  },
];

export function HeroSection() {
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % featuredNFTs.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + featuredNFTs.length) % featuredNFTs.length);
  };

  return (
    <section className="container mx-auto px-4 py-12">
      <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-16">
        {/* Left Content */}
        <div className="flex-1 space-y-6 text-center lg:text-left">
          <div className="inline-block">
            <span className="px-4 py-1.5 rounded-full text-xs font-medium bg-gradient-to-r from-neon-purple/20 to-neon-cyan/20 border border-neon-purple/30 text-neon-purple">
              3D NFT Carousel
            </span>
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight text-balance">
            <span className="text-foreground">Explore the Future of</span>
            <br />
            <span className="bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink bg-clip-text text-transparent neon-text-cyan">
              Digital Collectibles
            </span>
          </h1>
          
          <p className="text-muted-foreground text-lg max-w-md mx-auto lg:mx-0">
            Explore digital art carousel plates and premium digital art of visual collectible.
          </p>
          
          <Button className="px-8 py-3 rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple text-white font-medium hover:opacity-90 neon-glow-cyan transition-all">
            View Collection
          </Button>
        </div>

        {/* Right Content - NFT Carousel */}
        <div className="flex-1 w-full max-w-2xl">
          <div className="relative flex items-center justify-center">
            {/* Navigation Buttons */}
            <button
              onClick={prevSlide}
              className="absolute left-0 z-10 p-2 rounded-full glass-card hover:bg-secondary/80 transition-all"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-6 w-6 text-foreground" />
            </button>

            {/* NFT Cards */}
            <div className="flex items-center justify-center gap-4 overflow-hidden px-12">
              {featuredNFTs.map((nft, index) => {
                const isActive = index === currentIndex;
                const isPrev = index === (currentIndex - 1 + featuredNFTs.length) % featuredNFTs.length;
                const isNext = index === (currentIndex + 1) % featuredNFTs.length;
                
                if (!isActive && !isPrev && !isNext) return null;

                return (
                  <div
                    key={nft.id}
                    className={`transition-all duration-500 ${
                      isActive
                        ? "scale-100 opacity-100 z-20"
                        : "scale-75 opacity-50 z-10"
                    } ${isPrev ? "-translate-x-4" : ""} ${isNext ? "translate-x-4" : ""}`}
                  >
                    <div className="glass-card rounded-2xl p-3 neon-glow-purple">
                      <div className="relative w-48 h-56 md:w-56 md:h-64 rounded-xl overflow-hidden">
                        <Image
                          src={nft.image || "/placeholder.svg"}
                          alt={nft.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="mt-3 space-y-2">
                        <h3 className="font-semibold text-foreground truncate">{nft.name}</h3>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-neon-cyan flex items-center gap-1">
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 2L2 12l10 10 10-10L12 2zm0 3.3l6.7 6.7-6.7 6.7-6.7-6.7L12 5.3z" />
                            </svg>
                            {nft.price}
                          </span>
                          <span className="text-muted-foreground flex items-center gap-1">
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 2L2 12l10 10 10-10L12 2z" />
                            </svg>
                            {nft.volume}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={nextSlide}
              className="absolute right-0 z-10 p-2 rounded-full glass-card hover:bg-secondary/80 transition-all"
              aria-label="Next slide"
            >
              <ChevronRight className="h-6 w-6 text-foreground" />
            </button>
          </div>

          {/* Carousel Indicators */}
          <div className="flex justify-center gap-2 mt-6">
            {featuredNFTs.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`w-2 h-2 rounded-full transition-all ${
                  index === currentIndex
                    ? "w-6 bg-neon-cyan"
                    : "bg-muted-foreground/50 hover:bg-muted-foreground"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
