import * as THREE from "three";
import type { Layer, FluidLayerConfig } from "../types";
import { fluidVertexShader, fluidFragmentShader } from "../shaders";

/**
 * Layer 1: 流体霓虹渐变层
 * 实现边缘流动光带效果
 */
export class FluidLayer implements Layer<FluidLayerConfig> {
  private config: FluidLayerConfig;
  private mesh: THREE.Mesh | null = null;
  private material: THREE.ShaderMaterial | null = null;
  private width: number = 1920;
  private height: number = 1080;

  constructor(config: FluidLayerConfig) {
    this.config = config;
  }

  init(scene: THREE.Scene): void {
    const { planeSize, zPosition, speed, glowIntensity, edgeWidth, waveAmplitude, colorSaturation } =
      this.config;

    const geometry = new THREE.PlaneGeometry(planeSize, planeSize);

    this.material = new THREE.ShaderMaterial({
      vertexShader: fluidVertexShader,
      fragmentShader: fluidFragmentShader,
      uniforms: {
        iTime: { value: 0 },
        iResolution: { value: new THREE.Vector2(this.width, this.height) },
        uSpeed: { value: speed },
        uGlowIntensity: { value: glowIntensity },
        uEdgeWidth: { value: edgeWidth },
        uWaveAmplitude: { value: waveAmplitude },
        uColorSaturation: { value: colorSaturation },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.position.z = zPosition;
    scene.add(this.mesh);
  }

  update(time: number): void {
    if (this.material) {
      this.material.uniforms.iTime.value = time;
    }
  }

  dispose(): void {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      if (this.material) {
        this.material.dispose();
      }
      this.mesh.parent?.remove(this.mesh);
      this.mesh = null;
      this.material = null;
    }
  }

  setConfig(config: FluidLayerConfig): void {
    this.config = config;
    if (this.material) {
      this.material.uniforms.uSpeed.value = config.speed;
      this.material.uniforms.uGlowIntensity.value = config.glowIntensity;
      this.material.uniforms.uEdgeWidth.value = config.edgeWidth;
      this.material.uniforms.uWaveAmplitude.value = config.waveAmplitude;
      this.material.uniforms.uColorSaturation.value = config.colorSaturation;
    }
  }

  onResize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    if (this.material) {
      this.material.uniforms.iResolution.value.set(width, height);
    }
  }
}
