"use client";

import { Search, Wallet } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const [isConnected, setIsConnected] = useState(false);

  return (
    <nav className="glass sticky top-0 z-50 w-full">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <a href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center">
              <span className="text-white font-bold text-xl">N</span>
            </div>
          </a>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full h-10 pl-10 pr-4 rounded-full glass-card border-glass-border bg-secondary/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-neon-cyan/50 transition-all"
              />
            </div>
          </div>

          {/* Navigation Links */}
          <div className="hidden lg:flex items-center gap-6">
            <a href="#" className="text-sm font-medium text-foreground hover:text-neon-cyan transition-colors">
              Discover
            </a>
            <a href="#" className="text-sm font-medium text-muted-foreground hover:text-neon-cyan transition-colors">
              Stats
            </a>
            <a href="#" className="text-sm font-medium text-muted-foreground hover:text-neon-cyan transition-colors">
              Create
            </a>
            <a href="#" className="text-sm font-medium text-muted-foreground hover:text-neon-cyan transition-colors">
              Profile
            </a>
          </div>

          {/* Wallet Button */}
          <Button
            onClick={() => setIsConnected(!isConnected)}
            className={`shrink-0 rounded-full px-4 py-2 font-medium transition-all ${
              isConnected
                ? "bg-gradient-to-r from-neon-cyan to-neon-purple text-white neon-glow-cyan"
                : "glass-card hover:bg-secondary/80 text-foreground"
            }`}
          >
            <Wallet className="h-4 w-4 mr-2" />
            {isConnected ? "0x1a2...3b4c" : "Wallet"}
          </Button>
        </div>
      </div>
    </nav>
  );
}
