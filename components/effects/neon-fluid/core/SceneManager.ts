import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

import type {
  NeonFluidConfig,
  NeonFluidController,
  DeepPartial,
} from "../types";
import { TimeController } from "./TimeController";
import { createVignetteShader } from "../shaders";
import { BackgroundLayer } from "../layers/BackgroundLayer";
import { FluidLayer } from "../layers/FluidLayer";
import { ParticleLayer } from "../layers/ParticleLayer";
import { GeometryLayer } from "../layers/GeometryLayer";

/**
 * 场景管理器
 * 统一管理 Three.js 场景、渲染器和所有 Layer
 */
export class SceneManager implements NeonFluidController {
  private container: HTMLElement;
  private config: NeonFluidConfig;

  // Three.js 核心
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;

  // 后处理 Pass
  private bloomPass: UnrealBloomPass;
  private vignettePass: ShaderPass;

  // 时间控制
  private timeController: TimeController;

  // Layers
  private backgroundLayer: BackgroundLayer;
  private fluidLayer: FluidLayer;
  private particleLayer: ParticleLayer;
  private geometryLayer: GeometryLayer;

  // 状态
  private disposed: boolean = false;

  constructor(container: HTMLElement, config: NeonFluidConfig) {
    this.container = container;
    this.config = config;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // 初始化场景
    this.scene = new THREE.Scene();

    // 初始化相机
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    this.camera.position.z = 5;

    // 初始化渲染器
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 1);
    container.appendChild(this.renderer.domElement);

    // 初始化后处理
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Bloom Pass
    const { bloom } = config.postProcessing;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      bloom.strength,
      bloom.radius,
      bloom.threshold
    );
    this.composer.addPass(this.bloomPass);

    // Vignette Pass
    const { vignette } = config.postProcessing;
    this.vignettePass = new ShaderPass(
      createVignetteShader(vignette.darkness, vignette.offset)
    );
    this.composer.addPass(this.vignettePass);

    // 初始化 Layers
    this.backgroundLayer = new BackgroundLayer(config.background);
    this.fluidLayer = new FluidLayer(config.fluid);
    this.particleLayer = new ParticleLayer(config.particles);
    this.geometryLayer = new GeometryLayer(config.geometry);

    // 初始化所有 Layer
    this.backgroundLayer.init(this.scene, this.camera);
    this.fluidLayer.init(this.scene, this.camera);
    this.particleLayer.init(this.scene, this.camera);
    this.geometryLayer.init(this.scene, this.camera);

    // 初始化时间控制器
    this.timeController = new TimeController(config.time);
    this.timeController.onUpdate(this.onUpdate.bind(this));

    // 监听窗口大小变化
    window.addEventListener("resize", this.handleResize);
  }

  /**
   * 每帧更新
   */
  private onUpdate(time: number, deltaTime: number): void {
    if (this.disposed) return;

    // 更新所有 Layer
    this.backgroundLayer.update(time, deltaTime);
    this.fluidLayer.update(time, deltaTime);
    this.particleLayer.update(time, deltaTime);
    this.geometryLayer.update(time, deltaTime);

    // 渲染
    this.composer.render();
  }

  /**
   * 处理窗口大小变化
   */
  private handleResize = (): void => {
    if (this.disposed) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);

    // 通知 Layers
    this.backgroundLayer.onResize?.(width, height);
    this.fluidLayer.onResize?.(width, height);
    this.particleLayer.onResize?.(width, height);
    this.geometryLayer.onResize?.(width, height);
  };

  // ========== NeonFluidController 接口实现 ==========

  /**
   * 播放动画
   */
  play(): void {
    this.timeController.play();
  }

  /**
   * 暂停动画
   */
  pause(): void {
    this.timeController.pause();
  }

  /**
   * 设置速度倍率
   */
  setSpeed(speed: number): void {
    this.timeController.setSpeed(speed);
  }

  /**
   * 更新配置
   */
  setConfig(partialConfig: DeepPartial<NeonFluidConfig>): void {
    // 深度合并配置
    this.config = deepMerge(this.config, partialConfig);

    // 更新 Layers 配置
    if (partialConfig.background) {
      this.backgroundLayer.setConfig?.(this.config.background);
    }
    if (partialConfig.fluid) {
      this.fluidLayer.setConfig?.(this.config.fluid);
    }
    if (partialConfig.particles) {
      this.particleLayer.setConfig?.(this.config.particles);
    }
    if (partialConfig.geometry) {
      this.geometryLayer.setConfig?.(this.config.geometry);
    }

    // 更新后处理
    if (partialConfig.postProcessing?.bloom) {
      const { bloom } = this.config.postProcessing;
      this.bloomPass.strength = bloom.strength;
      this.bloomPass.radius = bloom.radius;
      this.bloomPass.threshold = bloom.threshold;
    }
    if (partialConfig.postProcessing?.vignette) {
      const { vignette } = this.config.postProcessing;
      this.vignettePass.uniforms.darkness.value = vignette.darkness;
      this.vignettePass.uniforms.offset.value = vignette.offset;
    }

    // 更新时间配置
    if (partialConfig.time?.speed !== undefined) {
      this.timeController.setSpeed(partialConfig.time.speed);
    }
  }

  /**
   * 销毁资源
   */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    window.removeEventListener("resize", this.handleResize);

    // 销毁时间控制器
    this.timeController.dispose();

    // 销毁所有 Layers
    this.backgroundLayer.dispose();
    this.fluidLayer.dispose();
    this.particleLayer.dispose();
    this.geometryLayer.dispose();

    // 销毁后处理
    this.composer.dispose();

    // 销毁渲染器
    this.renderer.dispose();
    this.container.removeChild(this.renderer.domElement);
  }

  /**
   * 获取当前是否播放中
   */
  isPlaying(): boolean {
    return this.timeController.playing();
  }

  /**
   * 获取当前速度
   */
  getSpeed(): number {
    return this.timeController.getSpeed();
  }
}

/**
 * 深度合并对象
 */
function deepMerge<T extends object>(target: T, source: DeepPartial<T>): T {
  const result = { ...target };

  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = source[key as keyof typeof source];
      const targetValue = target[key as keyof T];

      if (
        sourceValue !== undefined &&
        sourceValue !== null &&
        typeof sourceValue === "object" &&
        !Array.isArray(sourceValue) &&
        typeof targetValue === "object" &&
        !Array.isArray(targetValue)
      ) {
        (result as Record<string, unknown>)[key] = deepMerge(
          targetValue as object,
          sourceValue as DeepPartial<object>
        );
      } else if (sourceValue !== undefined) {
        (result as Record<string, unknown>)[key] = sourceValue;
      }
    }
  }

  return result;
}

/**
 * 创建场景管理器实例
 */
export function createSceneManager(
  container: HTMLElement,
  config: NeonFluidConfig
): SceneManager {
  return new SceneManager(container, config);
}
