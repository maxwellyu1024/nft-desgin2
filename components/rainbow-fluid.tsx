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

  // ---- Hash noise ----
  vec2 hash(vec2 p) {
    p = vec2(
      dot(p, vec2(127.1, 311.7)),
      dot(p, vec2(269.5, 183.3))
    );
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  float noise(vec2 p) {
    const float K1 = 0.366025404;
    const float K2 = 0.211324865;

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

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    float f = 1.0;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p * f);
      f *= 2.0;
      a *= 0.5;
    }
    return v;
  }

  // Smooth blob shape
  float blob(vec2 uv, vec2 center, float radius, float softness) {
    float d = length(uv - center);
    return smoothstep(radius + softness, radius - softness, d);
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / uResolution.y;
    vec2 p = vec2(uv.x * aspect, uv.y);

    float t = uTime * 0.08;

    // Deep purple base like design
    vec3 darkBase = vec3(0.06, 0.02, 0.15);

    // --- Bright rainbow blob colors like design ---
    vec3 cyan     = vec3(0.0, 1.0, 1.0);
    vec3 magenta  = vec3(1.0, 0.1, 0.8);
    vec3 violet   = vec3(0.7, 0.2, 1.0);
    vec3 neonGreen= vec3(0.2, 1.0, 0.6);
    vec3 hotPink  = vec3(1.0, 0.2, 0.6);
    vec3 deepBlue = vec3(0.2, 0.3, 1.0);
    vec3 orange   = vec3(1.0, 0.6, 0.1);

    // --- Animated blob positions (slow organic motion) ---
    // Each blob drifts independently using noise-based offsets
    vec2 c1 = vec2(
      0.25 * aspect + 0.3 * sin(t * 1.1 + 1.0) + 0.15 * fbm(vec2(t * 0.3, 1.0)),
      0.75 + 0.2 * cos(t * 0.8 + 2.0) + 0.1 * fbm(vec2(t * 0.25, 3.0))
    );
    vec2 c2 = vec2(
      0.7 * aspect + 0.25 * cos(t * 0.9 + 3.0) + 0.1 * fbm(vec2(t * 0.35, 5.0)),
      0.3 + 0.25 * sin(t * 1.2 + 1.0) + 0.1 * fbm(vec2(t * 0.2, 7.0))
    );
    vec2 c3 = vec2(
      0.15 * aspect + 0.2 * sin(t * 1.4 + 5.0) + 0.12 * fbm(vec2(t * 0.28, 9.0)),
      0.25 + 0.2 * cos(t * 0.7 + 4.0) + 0.08 * fbm(vec2(t * 0.22, 11.0))
    );
    vec2 c4 = vec2(
      0.85 * aspect + 0.2 * cos(t * 0.6 + 2.0) + 0.1 * fbm(vec2(t * 0.32, 13.0)),
      0.8 + 0.15 * sin(t * 1.0 + 6.0) + 0.1 * fbm(vec2(t * 0.18, 15.0))
    );
    vec2 c5 = vec2(
      0.5 * aspect + 0.3 * sin(t * 0.5 + 7.0) + 0.15 * fbm(vec2(t * 0.26, 17.0)),
      0.5 + 0.25 * cos(t * 0.9 + 3.0) + 0.12 * fbm(vec2(t * 0.3, 19.0))
    );
    vec2 c6 = vec2(
      0.4 * aspect + 0.2 * cos(t * 1.3 + 4.0) + 0.1 * fbm(vec2(t * 0.24, 21.0)),
      0.15 + 0.2 * sin(t * 0.6 + 8.0) + 0.1 * fbm(vec2(t * 0.2, 23.0))
    );
    vec2 c7 = vec2(
      0.65 * aspect + 0.25 * sin(t * 0.7 + 9.0) + 0.12 * fbm(vec2(t * 0.22, 25.0)),
      0.65 + 0.2 * cos(t * 1.1 + 5.0) + 0.08 * fbm(vec2(t * 0.28, 27.0))
    );

    // Warp the sampling position for extra organic feel
    vec2 warp = vec2(
      fbm(p * 1.5 + t * 0.3),
      fbm(p * 1.5 + vec2(5.0) + t * 0.25)
    );
    vec2 wp = p + warp * 0.12;

    // --- Large blob masks like design ---
    float b1 = blob(wp, c1, 0.35 + 0.06 * sin(t * 1.5), 0.25);
    float b2 = blob(wp, c2, 0.40 + 0.05 * cos(t * 1.2), 0.30);
    float b3 = blob(wp, c3, 0.30 + 0.07 * sin(t * 0.8 + 1.0), 0.22);
    float b4 = blob(wp, c4, 0.38 + 0.06 * cos(t * 1.0 + 2.0), 0.28);
    float b5 = blob(wp, c5, 0.45 + 0.08 * sin(t * 0.6 + 3.0), 0.35);
    float b6 = blob(wp, c6, 0.28 + 0.05 * cos(t * 1.3 + 4.0), 0.20);
    float b7 = blob(wp, c7, 0.35 + 0.06 * sin(t * 0.9 + 5.0), 0.26);

    // --- Composite blobs - brighter like design ---
    vec3 color = darkBase;
    color += cyan     * b1 * 0.9;
    color += magenta  * b2 * 0.85;
    color += neonGreen* b3 * 0.8;
    color += violet   * b4 * 0.8;
    color += hotPink  * b5 * 0.75;
    color += deepBlue * b6 * 0.7;
    color += orange   * b7 * 0.6;

    // Where blobs overlap, add extra brightness
    float totalBlob = b1 + b2 + b3 + b4 + b5 + b6 + b7;
    float overlap = smoothstep(0.6, 1.4, totalBlob);
    color += vec3(0.25, 0.15, 0.35) * overlap;

    // Internal glow - much brighter cores like design
    color += cyan    * pow(b1, 2.0) * 0.6;
    color += magenta * pow(b2, 2.0) * 0.55;
    color += neonGreen * pow(b3, 2.0) * 0.5;
    color += violet  * pow(b4, 2.0) * 0.5;
    color += hotPink * pow(b5, 2.0) * 0.45;

    // Atmospheric background noise for depth
    float bgNoise = fbm(p * 2.5 + t * 0.12);
    color += vec3(0.05, 0.02, 0.10) * smoothstep(-0.3, 0.4, bgNoise);

    // Softer vignette
    float dist = length(uv - 0.5);
    float vignette = 1.0 - smoothstep(0.5, 1.1, dist);
    color *= vignette;

    gl_FragColor = vec4(color, 1.0);
  }
`

export function RainbowFluid() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const renderer = new THREE.WebGLRenderer({ antialias: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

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

    let animationId: number
    const clock = new THREE.Clock()

    const animate = () => {
      uniforms.uTime.value = clock.getElapsedTime()
      renderer.render(scene, camera)
      animationId = requestAnimationFrame(animate)
    }
    animate()

    const handleResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      renderer.setSize(w, h)
      uniforms.uResolution.value.set(w, h)
    }
    window.addEventListener("resize", handleResize)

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
      <div
        ref={containerRef}
        className="fixed inset-0 -z-20"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.03]"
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
