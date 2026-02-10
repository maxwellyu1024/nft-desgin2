"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"

// 简单的全屏顶点着色器
const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// 基于 Shadertoy 参考代码的 2D 气泡效果 - V4 减弱反光和光晕
const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;

  varying vec2 vUv;

  vec4 NC0 = vec4(0.0, 157.0, 113.0, 270.0);
  vec4 NC1 = vec4(1.0, 158.0, 114.0, 271.0);

  vec2 hash2a(vec2 x, float anim) {
    float r = 523.0 * sin(dot(x, vec2(53.3158, 43.6143)));
    float xa1 = fract(anim);
    float xb1 = anim - xa1;
    anim += 0.5;
    float xa2 = fract(anim);
    float xb2 = anim - xa2;

    vec2 z1 = vec2(fract(15.32354 * (r + xb1)), fract(17.25865 * (r + xb1)));
    r = r + 1.0;
    vec2 z2 = vec2(fract(15.32354 * (r + xb1)), fract(17.25865 * (r + xb1)));
    r = r + 1.0;
    vec2 z3 = vec2(fract(15.32354 * (r + xb2)), fract(17.25865 * (r + xb2)));
    r = r + 1.0;
    vec2 z4 = vec2(fract(15.32354 * (r + xb2)), fract(17.25865 * (r + xb2)));
    return (mix(z1, z2, xa1) + mix(z3, z4, xa2)) * 0.5;
  }

  float hashNull(vec2 x) {
    float r = fract(523.0 * sin(dot(x, vec2(53.3158, 43.6143))));
    return r;
  }

  vec4 hash4(vec4 n) { return fract(sin(n) * 753.5453123); }
  vec2 hash2(vec2 n) { return fract(sin(n) * 753.5453123); }

  float noise2(vec2 x) {
    vec2 p = floor(x);
    vec2 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n = p.x + p.y * 157.0;
    vec2 s1 = mix(hash2(vec2(n) + NC0.xy), hash2(vec2(n) + NC1.xy), vec2(f.x));
    return mix(s1.x, s1.y, f.y);
  }

  float noise3(vec3 x) {
    vec3 p = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);

    float n = p.x + dot(p.yz, vec2(157.0, 113.0));
    vec4 s1 = mix(hash4(vec4(n) + NC0), hash4(vec4(n) + NC1), vec4(f.x));
    return mix(mix(s1.x, s1.y, f.y), mix(s1.z, s1.w, f.y), f.z);
  }

  vec4 bubble(vec2 te, vec2 pos, float numCells) {
    float d = dot(te, te);

    vec2 te1 = te + (pos - vec2(0.5, 0.5)) * 0.4 / numCells;
    vec2 te2 = -te1;

    // 减弱高光强度：降低 pow 指数和乘数
    float zb1 = max(pow(noise2(te2 * 1000.11 * d), 15.0), 0.01);
    float zb2 = noise2(te1 * 1000.11 * d);
    float zb3 = noise2(te1 * 200.11 * d);
    float zb4 = noise2(te1 * 200.11 * d + vec2(20.0));

    vec4 colorb = vec4(1.0);
    colorb.xyz = colorb.xyz * (0.8 + noise2(te1 * 1000.11 * d) * 0.2);

    // 减弱镜面反光：降低 pow 指数和乘数
    zb2 = max(pow(zb2, 25.0), 0.01);
    colorb.xyz = colorb.xyz * (zb2 * 0.8);

    vec4 color = vec4(noise2(te2 * 10.8), noise2(te2 * 9.5 + vec2(15.0, 15.0)), noise2(te2 * 11.2 + vec2(12.0, 12.0)), 1.0);
    color = mix(color, vec4(1.0), noise2(te2 * 20.5 + vec2(200.0, 200.0)) * 0.6);
    color.xyz = color.xyz * (0.8 + noise2(te2 * 1000.11 * d) * 0.2);
    // 减弱反光乘数
    color.xyz = color.xyz * (0.3 + zb1 * 0.9);

    float r1 = max(min((0.033 - min(0.04, d)) * 100.0 / sqrt(numCells), 1.0), -1.6);
    float d2 = (0.06 - min(0.06, d)) * 10.0;
    d = (0.04 - min(0.04, d)) * 10.0;
    // 减弱高光叠加
    color.xyz = color.xyz + colorb.xyz * d * 0.8;

    float f1 = min(d * 10.0, 0.5 - d) * 2.2;
    f1 = pow(f1, 4.0);
    float f2 = min(min(d * 4.1, 0.9 - d) * 2.0 * r1, 1.0);

    // 减弱光晕效果
    float f3 = min(d2 * 2.0, 0.7 - d2) * 1.5;
    f3 = pow(f3, 5.0);

    // 减弱整体输出强度
    return vec4(color * max(min(f1 + f2, 1.0), -0.5) * 0.9 + vec4(zb3) * f3 * 0.5 - vec4(zb4) * (f2 * 0.3 + f1 * 0.3) * 0.3);
  }

  vec4 Cells(vec2 uv, vec2 p, vec2 move, float numCells, float count, float blur, float time) {
    vec2 inp = p + move;
    inp *= numCells;
    float d = 1.0;
    vec2 te;
    vec2 pos;

    for (int xo = -1; xo <= 1; xo++) {
      for (int yo = -1; yo <= 1; yo++) {
        vec2 tp = floor(inp) + vec2(float(xo), float(yo));
        vec2 rr = mod(tp, numCells);
        tp = tp + (hash2a(rr, time * 0.1) + hash2a(rr, time * 0.1 + 0.25)) * 0.5;
        vec2 l = inp - tp;
        float dr = dot(l, l);
        if (hashNull(rr) > count) {
          if (d > dr) {
            d = dr;
            pos = tp;
          }
        }
      }
    }

    if (d >= 0.06) return vec4(0.0);
    te = inp - pos;

    if (blur > 0.0001) {
      vec4 c = vec4(0.0);
      for (float x = -1.0; x < 1.0; x += 0.5) {
        for (float y = -1.0; y < 1.0; y += 0.5) {
          c += bubble(te + vec2(x, y) * blur, p, numCells);
        }
      }
      return c * 0.05;
    }

    return bubble(te, p, numCells);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution.y * 0.5;
    float time = uTime;

    vec2 l1 = vec2(time * 0.02, time * 0.02);
    vec2 l2 = vec2(-time * 0.01, time * 0.007);
    vec2 l3 = vec2(0.0, time * 0.01);

    // 背景噪声 - 稍微降低强度
    vec4 e = vec4(
      noise3(vec3(uv * 2.0, time * 0.1)),
      noise3(vec3(uv * 2.0 + vec2(200.0, 0.0), time * 0.1)),
      noise3(vec3(uv * 2.0 + vec2(50.0, 0.0), time * 0.1)),
      0.0
    ) * 0.8;

    // 多层气泡
    vec4 cr1 = Cells(uv, uv, vec2(20.2449, 93.78) + l1, 2.0, 0.5, 0.005, time);
    vec4 cr2 = Cells(uv, uv, vec2(0.0, 0.0), 3.0, 0.5, 0.003, time);
    vec4 cr3 = Cells(uv, uv, vec2(230.79, 193.2) + l2, 4.0, 0.5, 0.0, time);
    vec4 cr4 = Cells(uv, uv, vec2(200.19, 393.2) + l3, 7.0, 0.8, 0.01, time);
    vec4 cr5 = Cells(uv, uv, vec2(10.3245, 233.645) + l3, 9.2, 0.9, 0.02, time);
    vec4 cr6 = Cells(uv, uv, vec2(10.3245, 233.645) + l3, 14.2, 0.95, 0.05, time);

    // 组合各层 - 降低各层叠加强度
    e = max(e - vec4(dot(cr6, cr6)) * 0.05, 0.0) + cr6 * 0.9;
    e = max(e - vec4(dot(cr5, cr5)) * 0.05, 0.0) + cr5 * 0.9;
    e = max(e - vec4(dot(cr4, cr4)) * 0.05, 0.0) + cr4 * 0.8;
    e = max(e - vec4(dot(cr3, cr3)) * 0.05, 0.0) + cr3 * 0.7;
    e = max(e - vec4(dot(cr2, cr2)) * 0.05, 0.0) + cr2 * 0.85;
    e = max(e - vec4(dot(cr1, cr1)) * 0.05, 0.0) + cr1 * 1.0;

    gl_FragColor = e;
  }
`

export function FloatingBubblesV4() {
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
    <div
      ref={containerRef}
      className="fixed inset-0 -z-20"
      aria-hidden="true"
    />
  )
}
