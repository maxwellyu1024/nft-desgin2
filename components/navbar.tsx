"use client";

import { Search, Wallet } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const [isConnected, setIsConnected] = useState(false);

  return (
    <nav className="sticky top-4 z-50 mx-4 md:mx-8">
      <div className="glass rounded-full px-4 py-2 md:px-6 md:py-3 max-w-6xl mx-auto">
        <div className="flex items-center justify-between gap-3 md:gap-6">
          {/* Logo */}
          <a href="/" className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center shadow-[0_0_15px_rgba(0,212,255,0.3)]">
              <span className="text-white font-bold text-lg md:text-xl">N</span>
            </div>
          </a>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-sm">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neon-cyan" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full h-9 pl-10 pr-4 rounded-full bg-secondary/60 border border-glass-border text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-neon-cyan/30 focus:border-neon-cyan/50 transition-all"
              />
            </div>
          </div>

          {/* Navigation Links */}
          <div className="hidden lg:flex items-center gap-5">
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
            className={`shrink-0 rounded-full px-4 py-2 h-9 font-medium text-sm transition-all flex items-center gap-2 ${
              isConnected
                ? "bg-gradient-to-r from-neon-cyan to-neon-purple text-white shadow-[0_0_20px_rgba(0,212,255,0.3)]"
                : "glass-card hover:bg-secondary/80 text-foreground border border-glass-border"
            }`}
          >
            <Wallet className="h-4 w-4" />
            <span className="hidden sm:inline">{isConnected ? "0x1a2...3b4c" : "Wallet"}</span>
            {/* Green indicator dot */}
            <span className="w-2 h-2 rounded-full bg-neon-green shadow-[0_0_6px_rgba(34,197,94,0.8)]" />
          </Button>
        </div>
      </div>
    </nav>
  );
}
