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
    volume: "12 ETH",
  },
  {
    id: 4,
    name: "Cyber Girl",
    image: "/nft/cyber-girl.jpg",
    price: "2.5 ETH",
    volume: "89 ETH",
  },
  {
    id: 5,
    name: "Abstract Art",
    image: "/nft/abstract-colorful.jpg",
    price: "1.8 ETH",
    volume: "45 ETH",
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

  const getCardStyle = (index: number) => {
    const diff = index - currentIndex;
    const normalizedDiff = ((diff + featuredNFTs.length) % featuredNFTs.length);
    const adjustedDiff = normalizedDiff > featuredNFTs.length / 2 ? normalizedDiff - featuredNFTs.length : normalizedDiff;
    
    if (adjustedDiff === 0) {
      return {
        transform: "translateX(0) translateZ(0) rotateY(0deg) scale(1)",
        zIndex: 30,
        opacity: 1,
      };
    } else if (adjustedDiff === 1) {
      return {
        transform: "translateX(120%) translateZ(-100px) rotateY(-15deg) scale(0.85)",
        zIndex: 20,
        opacity: 0.8,
      };
    } else if (adjustedDiff === -1) {
      return {
        transform: "translateX(-120%) translateZ(-100px) rotateY(15deg) scale(0.85)",
        zIndex: 20,
        opacity: 0.8,
      };
    } else if (adjustedDiff === 2) {
      return {
        transform: "translateX(200%) translateZ(-200px) rotateY(-25deg) scale(0.7)",
        zIndex: 10,
        opacity: 0.5,
      };
    } else if (adjustedDiff === -2) {
      return {
        transform: "translateX(-200%) translateZ(-200px) rotateY(25deg) scale(0.7)",
        zIndex: 10,
        opacity: 0.5,
      };
    }
    return {
      transform: "translateX(0) scale(0)",
      zIndex: 0,
      opacity: 0,
    };
  };

  return (
    <section className="container mx-auto px-4 py-8 md:py-12 relative">
      {/* Floating decorative elements */}
      <div className="absolute top-20 left-10 w-0 h-0 border-l-[15px] border-l-transparent border-r-[15px] border-r-transparent border-b-[25px] border-b-neon-cyan/30 animate-pulse hidden lg:block" />
      <div className="absolute top-40 left-20 w-2 h-2 bg-neon-cyan rounded-full animate-ping hidden lg:block" />
      <div className="absolute bottom-20 left-16 w-3 h-3 bg-neon-purple/50 rounded-full hidden lg:block" />
      
      <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
        {/* Left Content */}
        <div className="flex-1 space-y-6 text-center lg:text-left max-w-lg">
          <div className="inline-block">
            <span className="px-4 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-neon-purple/30 to-neon-cyan/30 border border-neon-purple/50 text-neon-cyan">
              3D NFT Carousel
            </span>
          </div>
          
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight text-balance">
            <span className="text-foreground">Explore the Future of</span>
            <br />
            <span className="bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink bg-clip-text text-transparent">
              Digital Collectibles
            </span>
          </h1>
          
          <p className="text-muted-foreground text-base md:text-lg max-w-md mx-auto lg:mx-0">
            Explore digital art carousel plates and premium digital art of visual collectible.
          </p>
          
          <Button className="px-8 py-3 h-auto rounded-full bg-gradient-to-r from-neon-cyan to-neon-purple text-white font-medium hover:opacity-90 transition-all shadow-[0_0_30px_rgba(0,212,255,0.3)]">
            View Collection
          </Button>
        </div>

        {/* Right Content - 3D NFT Carousel */}
        <div className="flex-1 w-full max-w-2xl relative">
          <div 
            className="relative flex items-center justify-center h-[350px] md:h-[420px]"
            style={{ perspective: "1000px" }}
          >
            {/* Navigation Buttons */}
            <button
              onClick={prevSlide}
              className="absolute left-0 md:-left-4 z-40 p-2 rounded-full glass-card hover:bg-secondary/80 transition-all border border-glass-border"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-5 w-5 text-foreground" />
            </button>

            {/* 3D NFT Cards */}
            <div 
              className="relative w-full h-full flex items-center justify-center"
              style={{ transformStyle: "preserve-3d" }}
            >
              {featuredNFTs.map((nft, index) => {
                const style = getCardStyle(index);
                const isActive = index === currentIndex;
                
                return (
                  <div
                    key={nft.id}
                    className="absolute transition-all duration-500 ease-out"
                    style={{
                      transform: style.transform,
                      zIndex: style.zIndex,
                      opacity: style.opacity,
                    }}
                  >
                    <div 
                      className={`glass-card rounded-2xl p-3 transition-all duration-300 ${
                        isActive ? "shadow-[0_0_40px_rgba(168,85,247,0.4)] border-neon-purple/50" : "border-glass-border"
                      }`}
                      style={{ border: isActive ? "1px solid rgba(168,85,247,0.5)" : undefined }}
                    >
                      <div className="relative w-40 h-48 md:w-48 md:h-56 rounded-xl overflow-hidden">
                        <Image
                          src={nft.image || "/placeholder.svg"}
                          alt={nft.name}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="mt-3 space-y-2">
                        <h3 className="font-semibold text-foreground truncate text-sm md:text-base">{nft.name}</h3>
                        <div className="flex items-center justify-between text-xs md:text-sm">
                          <span className="text-neon-cyan flex items-center gap-1">
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 1.5l-8 13.5h16l-8-13.5zm0 3.5l5.5 9h-11l5.5-9zm0 14l8-4.5v6l-8 4.5-8-4.5v-6l8 4.5z" />
                            </svg>
                            {nft.price}
                          </span>
                          <span className="text-muted-foreground flex items-center gap-1">
                            <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M12 1.5l-8 13.5h16l-8-13.5z" />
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
              className="absolute right-0 md:-right-4 z-40 p-2 rounded-full glass-card hover:bg-secondary/80 transition-all border border-glass-border"
              aria-label="Next slide"
            >
              <ChevronRight className="h-5 w-5 text-foreground" />
            </button>
          </div>

          {/* Carousel Indicators */}
          <div className="flex justify-center gap-2 mt-4">
            {featuredNFTs.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === currentIndex
                    ? "w-6 bg-neon-cyan shadow-[0_0_10px_rgba(0,212,255,0.5)]"
                    : "w-2 bg-muted-foreground/40 hover:bg-muted-foreground"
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
