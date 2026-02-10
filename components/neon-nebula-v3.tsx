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

    // --- Color Palette: 参考 bg.png 彩虹渐变配色 ---
    vec3 deepBlack = vec3(0.01, 0.005, 0.03);    // 深黑背景
    vec3 deepPurple = vec3(0.05, 0.02, 0.12);    // 深紫

    // 彩虹色系
    vec3 hotPink = vec3(1.0, 0.08, 0.58);        // 粉红
    vec3 orange = vec3(1.0, 0.5, 0.1);           // 橙色
    vec3 yellow = vec3(1.0, 0.95, 0.2);          // 黄色
    vec3 green = vec3(0.2, 1.0, 0.4);            // 绿色
    vec3 cyan = vec3(0.0, 0.95, 0.95);           // 青色
    vec3 blue = vec3(0.3, 0.5, 1.0);             // 蓝色
    vec3 purple = vec3(0.6, 0.2, 1.0);           // 紫色

    // Base: deep black/purple field
    vec3 base = mix(deepBlack, deepPurple, smoothstep(-0.5, 0.6, f));

    // 根据位置和时间计算彩虹色
    float hue = uv.x * 0.3 + uv.y * 0.2 + f * 0.2 + t * 0.08;
    hue = fract(hue);

    // 彩虹色插值
    vec3 rainbowColor;
    if (hue < 0.14) {
      rainbowColor = mix(hotPink, orange, hue / 0.14);
    } else if (hue < 0.28) {
      rainbowColor = mix(orange, yellow, (hue - 0.14) / 0.14);
    } else if (hue < 0.42) {
      rainbowColor = mix(yellow, green, (hue - 0.28) / 0.14);
    } else if (hue < 0.57) {
      rainbowColor = mix(green, cyan, (hue - 0.42) / 0.15);
    } else if (hue < 0.71) {
      rainbowColor = mix(cyan, blue, (hue - 0.57) / 0.14);
    } else if (hue < 0.85) {
      rainbowColor = mix(blue, purple, (hue - 0.71) / 0.14);
    } else {
      rainbowColor = mix(purple, hotPink, (hue - 0.85) / 0.15);
    }

    // Primary blobs with rainbow color
    float blobMask1 = smoothstep(0.15, 0.55, f1) * smoothstep(0.85, 0.45, f1);
    blobMask1 = pow(blobMask1, 0.8);
    base += rainbowColor * blobMask1 * 0.55;

    // Secondary blobs with offset rainbow
    float hue2 = fract(hue + 0.5);
    vec3 rainbowColor2;
    if (hue2 < 0.14) {
      rainbowColor2 = mix(hotPink, orange, hue2 / 0.14);
    } else if (hue2 < 0.28) {
      rainbowColor2 = mix(orange, yellow, (hue2 - 0.14) / 0.14);
    } else if (hue2 < 0.42) {
      rainbowColor2 = mix(yellow, green, (hue2 - 0.28) / 0.14);
    } else if (hue2 < 0.57) {
      rainbowColor2 = mix(green, cyan, (hue2 - 0.42) / 0.15);
    } else if (hue2 < 0.71) {
      rainbowColor2 = mix(cyan, blue, (hue2 - 0.57) / 0.14);
    } else if (hue2 < 0.85) {
      rainbowColor2 = mix(blue, purple, (hue2 - 0.71) / 0.14);
    } else {
      rainbowColor2 = mix(purple, hotPink, (hue2 - 0.85) / 0.15);
    }

    float blobMask2 = smoothstep(0.1, 0.5, f2) * smoothstep(0.8, 0.4, f2);
    blobMask2 = pow(blobMask2, 0.9);
    base += rainbowColor2 * blobMask2 * 0.35;

    // Overlap glow
    float overlapMask = blobMask1 * blobMask2;
    base += mix(rainbowColor, rainbowColor2, 0.5) * overlapMask * 0.5;

    // Bright core glow at peaks
    float peakGlow = smoothstep(0.55, 0.85, f);
    base += rainbowColor * peakGlow * 0.2;

    // Subtle purple atmospheric scattering in dark regions
    float darkMask = 1.0 - smoothstep(-0.3, 0.2, f);
    base += vec3(0.03, 0.01, 0.08) * darkMask * 0.8;

    // Luminance-dependent color boost
    float lum = dot(base, vec3(0.299, 0.587, 0.114));
    base += vec3(0.02, 0.005, 0.05) * lum * 1.2;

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

export function NeonNebulaV3() {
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
