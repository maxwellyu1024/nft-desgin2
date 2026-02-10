import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import type { PostProcessingConfig } from "../types";
import { createVignetteShader } from "../shaders";

/**
 * 后处理层
 * 管理 Bloom 和 Vignette 效果
 *
 * 注意：这个类主要用于独立使用场景，
 * SceneManager 内部直接管理后处理以获得更好的性能
 */
export class PostProcessingLayer {
  private config: PostProcessingConfig;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private vignettePass: ShaderPass | null = null;

  constructor(config: PostProcessingConfig) {
    this.config = config;
  }

  init(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    width: number,
    height: number
  ): EffectComposer {
    this.composer = new EffectComposer(renderer);

    // 渲染 Pass
    const renderPass = new RenderPass(scene, camera);
    this.composer.addPass(renderPass);

    // Bloom Pass
    const { bloom, vignette } = this.config;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      bloom.strength,
      bloom.radius,
      bloom.threshold
    );
    this.composer.addPass(this.bloomPass);

    // Vignette Pass
    this.vignettePass = new ShaderPass(
      createVignetteShader(vignette.darkness, vignette.offset)
    );
    this.composer.addPass(this.vignettePass);

    return this.composer;
  }

  render(): void {
    this.composer?.render();
  }

  onResize(width: number, height: number): void {
    this.composer?.setSize(width, height);
  }

  setConfig(config: PostProcessingConfig): void {
    this.config = config;

    if (this.bloomPass) {
      this.bloomPass.strength = config.bloom.strength;
      this.bloomPass.radius = config.bloom.radius;
      this.bloomPass.threshold = config.bloom.threshold;
    }

    if (this.vignettePass) {
      this.vignettePass.uniforms.darkness.value = config.vignette.darkness;
      this.vignettePass.uniforms.offset.value = config.vignette.offset;
    }
  }

  dispose(): void {
    this.composer?.dispose();
    this.composer = null;
    this.bloomPass = null;
    this.vignettePass = null;
  }

  getComposer(): EffectComposer | null {
    return this.composer;
  }

  getBloomPass(): UnrealBloomPass | null {
    return this.bloomPass;
  }

  getVignettePass(): ShaderPass | null {
    return this.vignettePass;
  }
}

/**
 * 创建后处理层实例
 */
export function createPostProcessingLayer(
  config: PostProcessingConfig
): PostProcessingLayer {
  return new PostProcessingLayer(config);
}
