"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  varying vec2 vUv;

  // ---- Simplex-like hash noise ----
  vec2 hash(vec2 p) {
    p = vec2(
      dot(p, vec2(127.1, 311.7)),
      dot(p, vec2(269.5, 183.3))
    );
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(vec2 p) {
    const float K1 = 0.366025404; // (sqrt(3)-1)/2
    const float K2 = 0.211324865; // (3-sqrt(3))/6

    vec2 i = floor(p + (p.x + p.y) * K1);
    vec2 a = p - i + (i.x + i.y) * K2;
    float m = step(a.y, a.x);
    vec2 o = vec2(m, 1.0 - m);
    vec2 b = a - o + K2;
    vec2 c = a - 1.0 + 2.0 * K2;

    vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
    vec3 n = h * h * h * h * vec3(
      dot(a, hash(i + 0.0)),
      dot(b, hash(i + o)),
      dot(c, hash(i + 1.0))
    );

    return dot(n, vec3(70.0));
  }

  // ---- Fractal Brownian Motion ----
  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    for (int i = 0; i < 6; i++) {
      value += amplitude * noise(p * frequency);
      frequency *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }

  // ---- Domain Warping (two-pass for lava lamp blob effect) ----
  float domainWarp(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p + vec2(1.7, 9.2) + t * 0.25),
      fbm(p + vec2(8.3, 2.8) + t * 0.18)
    );

    vec2 r = vec2(
      fbm(p + 3.5 * q + vec2(5.2, 1.3) + t * 0.12),
      fbm(p + 3.5 * q + vec2(2.8, 7.1) + t * 0.10)
    );

    return fbm(p + 3.5 * r);
  }

  // Second warp layer for independent blob motion
  float domainWarp2(vec2 p, float t) {
    vec2 q = vec2(
      fbm(p + vec2(4.1, 6.8) + t * 0.20),
      fbm(p + vec2(3.5, 1.2) + t * 0.28)
    );

    vec2 r = vec2(
      fbm(p + 3.0 * q + vec2(9.1, 4.7) + t * 0.08),
      fbm(p + 3.0 * q + vec2(0.3, 6.5) + t * 0.14)
    );

    return fbm(p + 3.0 * r);
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / uResolution.y;
    vec2 p = vec2(uv.x * aspect, uv.y) * 2.5;

    float t = uTime * 0.12; // slow lava lamp speed

    // Two independent warp fields for richer blob interactions
    float f1 = domainWarp(p, t);
    float f2 = domainWarp2(p * 0.8 + vec2(3.0), t * 1.1);
    float f  = f1 * 0.6 + f2 * 0.4; // blend two layers

    // --- Color Palette: Deep Indigo / Electric Magenta / Neon Green ---
    vec3 deepIndigo = vec3(0.02, 0.01, 0.12);     // #05031F - darkest base
    vec3 midIndigo  = vec3(0.06, 0.02, 0.22);     // mid tone indigo
    vec3 magenta    = vec3(0.95, 0.05, 0.55);     // electric magenta
    vec3 neonGreen  = vec3(0.1, 1.0, 0.4);        // neon green
    vec3 hotPink    = vec3(1.0, 0.2, 0.7);        // hot pink accent

    // Base: deep indigo field
    vec3 base = mix(deepIndigo, midIndigo, smoothstep(-0.5, 0.6, f));

    // Magenta blobs - primary lava lamp shapes
    float magentaMask = smoothstep(0.15, 0.55, f1) * smoothstep(0.85, 0.45, f1);
    magentaMask = pow(magentaMask, 0.8); // soften falloff
    base += magenta * magentaMask * 0.55;

    // Neon green blobs - secondary lava lamp shapes (offset timing)
    float greenMask = smoothstep(0.1, 0.5, f2) * smoothstep(0.8, 0.4, f2);
    greenMask = pow(greenMask, 0.9);
    base += neonGreen * greenMask * 0.35;

    // Hot pink accent where magenta and green blobs overlap
    float overlapMask = magentaMask * greenMask;
    base += hotPink * overlapMask * 0.6;

    // Bright core glow at peaks
    float peakGlow = smoothstep(0.55, 0.85, f);
    base += mix(magenta, neonGreen, sin(t * 2.0) * 0.5 + 0.5) * peakGlow * 0.2;

    // Subtle indigo atmospheric scattering in dark regions
    float darkMask = 1.0 - smoothstep(-0.3, 0.2, f);
    base += vec3(0.04, 0.01, 0.10) * darkMask * 0.8;

    // Luminance-dependent color boost
    float lum = dot(base, vec3(0.299, 0.587, 0.114));
    base += vec3(0.02, 0.005, 0.06) * lum * 1.2;

    // --- Vignette (softer for lava lamp feel) ---
    float dist = length(uv - 0.5);
    float vignette = 1.0 - smoothstep(0.35, 0.9, dist);
    base *= vignette;

    // Very subtle star sparkle
    float stars = noise(uv * 150.0 + uTime * 0.3);
    stars = smoothstep(0.88, 0.96, stars) * 0.25;
    base += vec3(stars);

    gl_FragColor = vec4(base, 1.0);
  }
`

export function NeonNebulaV2() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // --- Three.js Setup ---
    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const renderer = new THREE.WebGLRenderer({ antialias: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    // --- Shader Material ---
    const uniforms = {
      uTime: { value: 0 },
      uResolution: {
        value: new THREE.Vector2(container.clientWidth, container.clientHeight),
      },
    }

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
    })

    const geometry = new THREE.PlaneGeometry(2, 2)
    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)

    // --- Animation Loop ---
    let animationId: number
    const clock = new THREE.Clock()

    const animate = () => {
      uniforms.uTime.value = clock.getElapsedTime()
      renderer.render(scene, camera)
      animationId = requestAnimationFrame(animate)
    }
    animate()

    // --- Resize Handler ---
    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      renderer.setSize(w, h)
      uniforms.uResolution.value.set(w, h)
    }
    window.addEventListener("resize", handleResize)

    // --- Cleanup ---
    return () => {
      window.removeEventListener("resize", handleResize)
      cancelAnimationFrame(animationId)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      container.removeChild(renderer.domElement)
    }
  }, [])

  return (
    <>
      {/* WebGL Canvas */}
      <div
        ref={containerRef}
        className="fixed inset-0 -z-20"
        aria-hidden="true"
      />

      {/* SVG Noise Overlay for film grain texture */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.04]"
        aria-hidden="true"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
          backgroundSize: "256px 256px",
        }}
      />
    </>
  )
}
