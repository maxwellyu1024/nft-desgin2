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

  #define PI 3.14159265359
  #define NUM_BUBBLES 6

  // ---- Hash ----
  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }

  float hash1(float n) {
    return fract(sin(n) * 43758.5453123);
  }

  // ---- Simple noise for internal texture ----
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float a = hash1(dot(i, vec2(1.0, 157.0)));
    float b = hash1(dot(i + vec2(1.0, 0.0), vec2(1.0, 157.0)));
    float c = hash1(dot(i + vec2(0.0, 1.0), vec2(1.0, 157.0)));
    float d = hash1(dot(i + vec2(1.0, 1.0), vec2(1.0, 157.0)));

    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // ---- Iridescent rainbow color from thin-film interference ----
  vec3 iridescence(float angle, float thickness) {
    float phase = 2.0 * PI * thickness * cos(angle);
    return vec3(
      0.5 + 0.5 * cos(phase),
      0.5 + 0.5 * cos(phase - 2.094),
      0.5 + 0.5 * cos(phase - 4.189)
    );
  }

  // ---- Single bubble SDF + rendering ----
  struct Bubble {
    vec2 center;
    float radius;
    float phase;
  };

  vec4 renderBubble(vec2 uv, Bubble b) {
    vec2 d = uv - b.center;
    float dist = length(d);

    if (dist > b.radius * 1.3) return vec4(0.0);

    // Soft glow halo outside the bubble
    float glow = smoothstep(b.radius * 1.3, b.radius, dist);
    float glowStrength = glow * 0.15;

    // Inside the sphere
    float inside = smoothstep(b.radius, b.radius - 0.003, dist);

    // Normalized position on sphere surface (pseudo-3D)
    vec2 nxy = d / b.radius;
    float z = sqrt(max(0.0, 1.0 - dot(nxy, nxy)));

    // Fresnel - stronger color at edges
    float fresnel = 1.0 - z;
    fresnel = pow(fresnel, 2.5);

    // View-dependent thin-film iridescence
    float filmThickness = 1.2 + 0.6 * sin(b.phase + uTime * 0.5)
                        + 0.3 * noise(nxy * 4.0 + uTime * 0.2);
    vec3 iriColor = iridescence(fresnel * PI * 0.5, filmThickness);

    // Rainbow shift across the surface
    float rainbowAngle = atan(nxy.y, nxy.x) / (2.0 * PI) + 0.5;
    vec3 rainbowShift = vec3(
      0.5 + 0.5 * sin(rainbowAngle * 6.28 + b.phase + 0.0),
      0.5 + 0.5 * sin(rainbowAngle * 6.28 + b.phase + 2.094),
      0.5 + 0.5 * sin(rainbowAngle * 6.28 + b.phase + 4.189)
    );

    // Blend iridescence and rainbow - much brighter
    vec3 surfColor = mix(iriColor, rainbowShift, 0.5) * (0.6 + 0.8 * fresnel);

    // Specular highlight (bright reflection spot)
    vec2 lightDir = normalize(vec2(0.4, 0.6));
    float spec = dot(nxy, lightDir) * 0.5 + 0.5;
    spec = pow(spec, 40.0) * 0.9;

    // Second smaller highlight
    vec2 lightDir2 = normalize(vec2(-0.3, 0.4));
    float spec2 = dot(nxy, lightDir2) * 0.5 + 0.5;
    spec2 = pow(spec2, 60.0) * 0.4;

    // Edge rim glow
    float rim = pow(fresnel, 3.0);
    vec3 rimColor = iriColor * 0.6;

    // Compose bubble - brighter colors
    vec3 bubbleColor = surfColor * 1.2 + rimColor * rim * 1.5 + vec3(spec + spec2) * 1.2;

    // Transparency: more visible like design
    float alpha = inside * (0.4 + 0.5 * fresnel);

    // Add bright outer glow
    vec3 glowColor = iriColor * glowStrength * 2.0;

    return vec4(bubbleColor * alpha + glowColor, alpha + glowStrength * 1.5);
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / uResolution.y;
    vec2 p = vec2(uv.x * aspect, uv.y);

    float t = uTime * 0.06;

    // Deep purple/blue base background like design
    vec3 bg = vec3(0.05, 0.02, 0.12);

    // Purple gradient
    bg += vec3(0.08, 0.03, 0.15) * (1.0 - length(uv - 0.5) * 0.8);

    // Background noise for depth
    float bgn = noise(uv * 6.0 + t);
    bg += vec3(0.03, 0.01, 0.06) * bgn;

    vec3 color = bg;
    float totalAlpha = 0.0;

    // --- Generate large bubbles like design reference ---
    for (int i = 0; i < NUM_BUBBLES; i++) {
      float fi = float(i);
      float seed = fi * 7.13;

      // Large bubble sizes like design
      float radius = 0.25 + 0.20 * hash1(seed + 1.0);

      // Slow floating motion
      float speed = 0.2 + 0.15 * hash1(seed + 2.0);
      float orbitX = 0.1 + 0.08 * hash1(seed + 3.0);
      float orbitY = 0.08 + 0.06 * hash1(seed + 4.0);

      vec2 basePos = vec2(
        0.1 + hash1(seed + 5.0) * (aspect - 0.2),
        0.1 + hash1(seed + 6.0) * 0.8
      );

      vec2 center = basePos + vec2(
        orbitX * sin(t * speed + fi * 1.7),
        orbitY * cos(t * speed * 0.8 + fi * 2.3)
      );

      // Slow breathing - radius pulses
      float r = radius + 0.03 * sin(t * 1.0 + fi * 3.0);

      Bubble b;
      b.center = center;
      b.radius = r;
      b.phase = fi * 2.5 + t * 0.8;

      vec4 bubbleResult = renderBubble(p, b);

      // Alpha composite (over blending)
      color = color * (1.0 - bubbleResult.a * 0.5) + bubbleResult.rgb;
      totalAlpha += bubbleResult.a;
    }

    // Soft overall vignette
    float dist = length(uv - 0.5);
    float vignette = 1.0 - smoothstep(0.4, 1.1, dist);
    color *= vignette;

    gl_FragColor = vec4(color, 1.0);
  }
`

export function RainbowBubbles() {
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
        className="pointer-events-none fixed inset-0 -z-10 opacity-[0.02]"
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
