/**
 * Neon Fluid Background 模块统一导出
 *
 * @example
 * // 简单使用
 * import { NeonFluidBackground } from "@/components/effects/neon-fluid";
 * <NeonFluidBackground className="fixed inset-0 -z-10" />
 *
 * @example
 * // 使用预设
 * <NeonFluidBackground preset="cyberpunk" />
 *
 * @example
 * // 自定义配置
 * import { NeonFluidBackground, defaultConfig } from "@/components/effects/neon-fluid";
 * <NeonFluidBackground
 *   config={{
 *     particles: { count: 200 },
 *     postProcessing: { bloom: { strength: 0.8 } }
 *   }}
 * />
 *
 * @example
 * // 运行时控制
 * import { NeonFluidBackground, type NeonFluidController } from "@/components/effects/neon-fluid";
 *
 * const [controller, setController] = useState<NeonFluidController | null>(null);
 *
 * <NeonFluidBackground onReady={setController} />
 *
 * // 后续使用
 * controller?.pause();
 * controller?.setSpeed(0.5);
 */

// 主组件
export { NeonFluidBackground, default } from "./NeonFluidBackground";

// 类型导出
export type {
  NeonFluidBackgroundProps,
  NeonFluidConfig,
  NeonFluidController,
  PresetType,
  DeepPartial,
  BackgroundLayerConfig,
  FluidLayerConfig,
  ParticleLayerConfig,
  GeometryLayerConfig,
  GeometryDefinition,
  PostProcessingConfig,
  BloomConfig,
  VignetteConfig,
  TimeControllerConfig,
  Layer,
} from "./types";

// 配置导出
export {
  defaultConfig,
  getDefaultConfig,
  presets,
  getPresetConfig,
  getAvailablePresets,
} from "./configs";

// 核心模块导出 (高级用户)
export { TimeController, createTimeController } from "./core/TimeController";
export { SceneManager, createSceneManager } from "./core/SceneManager";

// Layer 导出 (高级用户)
export { BackgroundLayer } from "./layers/BackgroundLayer";
export { FluidLayer } from "./layers/FluidLayer";
export { ParticleLayer } from "./layers/ParticleLayer";
export { GeometryLayer } from "./layers/GeometryLayer";
export { PostProcessingLayer, createPostProcessingLayer } from "./layers/PostProcessingLayer";

// Shader 导出 (高级用户)
export {
  backgroundVertexShader,
  backgroundFragmentShader,
  backgroundDefaultUniforms,
  fluidVertexShader,
  fluidFragmentShader,
  fluidDefaultUniforms,
  particleVertexShader,
  particleFragmentShader,
  particleDefaultUniforms,
  geometryVertexShader,
  geometryFragmentShader,
  geometryDefaultUniforms,
  VignetteShader,
  createVignetteShader,
} from "./shaders";
