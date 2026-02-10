"use client"

import { Sparkles, Zap, Layers, Eye } from "lucide-react"

const features = [
  {
    icon: Sparkles,
    title: "Fractal Brownian Motion",
    description:
      "Multi-octave simplex noise layers create organic, natural-looking fluid patterns with rich detail at every scale.",
  },
  {
    icon: Zap,
    title: "Domain Warping",
    description:
      "Recursive coordinate distortion produces mesmerizing ink-in-water dynamics that never repeat.",
  },
  {
    icon: Layers,
    title: "Cyberpunk Palette",
    description:
      "Deep purple base with aurora cyan and neon pink highlights, blended with additive luminance for glowing gas effects.",
  },
  {
    icon: Eye,
    title: "GPU Accelerated",
    description:
      "All heavy math runs in GLSL shaders on the GPU, maintaining 60 FPS even with complex UI interactions.",
  },
]

export function DemoContent() {
  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 py-20">
      {/* Header */}
      <div className="mb-16 text-center">
        <h1 className="mb-4 text-5xl font-bold tracking-tight text-white md:text-7xl text-balance">
          Neon Nebula
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-white/60 text-pretty">
          A real-time fluid dynamics background powered by Three.js and GLSL
          shaders. Fractal Brownian Motion meets Domain Warping to create an
          ever-evolving digital cosmos.
        </p>
      </div>

      {/* Glassmorphism Cards */}
      <div className="grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-2">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="group rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 backdrop-blur-md backdrop-saturate-150 transition-all duration-300 hover:border-white/[0.15] hover:bg-white/[0.06]"
          >
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.05]">
              <feature.icon className="h-5 w-5 text-cyan-400" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-white">
              {feature.title}
            </h3>
            <p className="text-sm leading-relaxed text-white/50">
              {feature.description}
            </p>
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div className="mt-16 flex flex-col items-center gap-4 sm:flex-row">
        <button
          type="button"
          className="rounded-full bg-white/10 px-8 py-3 text-sm font-medium text-white backdrop-blur-lg transition-all duration-300 hover:bg-white/20 border border-white/10"
        >
          View Source
        </button>
        <button
          type="button"
          className="rounded-full bg-cyan-500/20 px-8 py-3 text-sm font-medium text-cyan-300 backdrop-blur-lg transition-all duration-300 hover:bg-cyan-500/30 border border-cyan-500/20"
        >
          Learn More
        </button>
      </div>
    </div>
  )
}
