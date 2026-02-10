import * as THREE from "three";
import type { Layer, BackgroundLayerConfig } from "../types";
import { backgroundVertexShader, backgroundFragmentShader } from "../shaders";

/**
 * Layer 0: 深空背景层
 * 实现径向渐变 + 噪点效果
 */
export class BackgroundLayer implements Layer<BackgroundLayerConfig> {
  private config: BackgroundLayerConfig;
  private mesh: THREE.Mesh | null = null;
  private material: THREE.ShaderMaterial | null = null;

  constructor(config: BackgroundLayerConfig) {
    this.config = config;
  }

  init(scene: THREE.Scene): void {
    const { planeSize, zPosition, centerColor, edgeColor, noiseIntensity } =
      this.config;

    const geometry = new THREE.PlaneGeometry(planeSize, planeSize);

    this.material = new THREE.ShaderMaterial({
      vertexShader: backgroundVertexShader,
      fragmentShader: backgroundFragmentShader,
      uniforms: {
        iTime: { value: 0 },
        uCenterColor: { value: new THREE.Vector3(...centerColor) },
        uEdgeColor: { value: new THREE.Vector3(...edgeColor) },
        uNoiseIntensity: { value: noiseIntensity },
      },
      depthWrite: false,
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

  setConfig(config: BackgroundLayerConfig): void {
    this.config = config;
    if (this.material) {
      this.material.uniforms.uCenterColor.value.set(...config.centerColor);
      this.material.uniforms.uEdgeColor.value.set(...config.edgeColor);
      this.material.uniforms.uNoiseIntensity.value = config.noiseIntensity;
    }
  }
}
