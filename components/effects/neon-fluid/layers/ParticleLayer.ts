import * as THREE from "three";
import type { Layer, ParticleLayerConfig } from "../types";
import { particleVertexShader, particleFragmentShader } from "../shaders";

/**
 * Layer 2: 星尘粒子层
 * 实现闪烁的星尘效果
 */
export class ParticleLayer implements Layer<ParticleLayerConfig> {
  private config: ParticleLayerConfig;
  private points: THREE.Points | null = null;
  private geometry: THREE.BufferGeometry | null = null;
  private material: THREE.ShaderMaterial | null = null;

  constructor(config: ParticleLayerConfig) {
    this.config = config;
  }

  init(scene: THREE.Scene): void {
    const { count, spread, sizeRange, twinkleSpeed, opacity } = this.config;

    // 创建粒子属性
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spread[0];
      positions[i * 3 + 1] = (Math.random() - 0.5) * spread[1];
      positions[i * 3 + 2] = (Math.random() - 0.5) * spread[2] - spread[2] / 2;
      sizes[i] = Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0];
      phases[i] = Math.random() * Math.PI * 2;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );
    this.geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    this.geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      uniforms: {
        iTime: { value: 0 },
        uTwinkleSpeed: { value: twinkleSpeed },
        uOpacity: { value: opacity },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    scene.add(this.points);
  }

  update(time: number): void {
    if (this.material) {
      this.material.uniforms.iTime.value = time;
    }
  }

  dispose(): void {
    if (this.points) {
      if (this.geometry) {
        this.geometry.dispose();
        this.geometry = null;
      }
      if (this.material) {
        this.material.dispose();
        this.material = null;
      }
      this.points.parent?.remove(this.points);
      this.points = null;
    }
  }

  setConfig(config: ParticleLayerConfig): void {
    this.config = config;
    if (this.material) {
      this.material.uniforms.uTwinkleSpeed.value = config.twinkleSpeed;
      this.material.uniforms.uOpacity.value = config.opacity;
    }
    // 注意：更改 count 或 spread 需要重建粒子，这里只支持运行时更新简单参数
  }
}
