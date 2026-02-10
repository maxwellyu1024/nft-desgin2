import * as THREE from "three";

// =====================================================
// 配置类型定义
// =====================================================

/**
 * 背景层配置
 */
export interface BackgroundLayerConfig {
  /** 中心颜色 (RGB 0-1) */
  centerColor: [number, number, number];
  /** 边缘颜色 (RGB 0-1) */
  edgeColor: [number, number, number];
  /** 噪点强度 */
  noiseIntensity: number;
  /** 平面尺寸 */
  planeSize: number;
  /** Z 轴位置 */
  zPosition: number;
}

/**
 * 流体层配置
 */
export interface FluidLayerConfig {
  /** 动画速度倍率 */
  speed: number;
  /** 发光强度 */
  glowIntensity: number;
  /** 光带边缘宽度 */
  edgeWidth: number;
  /** 波浪振幅 */
  waveAmplitude: number;
  /** 颜色饱和度 */
  colorSaturation: number;
  /** 平面尺寸 */
  planeSize: number;
  /** Z 轴位置 */
  zPosition: number;
}

/**
 * 粒子层配置
 */
export interface ParticleLayerConfig {
  /** 粒子数量 */
  count: number;
  /** 分布范围 [x, y, z] */
  spread: [number, number, number];
  /** 尺寸范围 [min, max] */
  sizeRange: [number, number];
  /** 闪烁速度 */
  twinkleSpeed: number;
  /** 透明度 */
  opacity: number;
}

/**
 * 几何体定义
 */
export interface GeometryDefinition {
  /** 几何体类型 */
  type: "tetrahedron" | "octahedron" | "icosahedron" | "dodecahedron" | "sphere";
  /** 尺寸/半径 */
  size: number;
  /** 位置 [x, y, z] */
  position: [number, number, number];
  /** 颜色 (RGB 0-1) */
  color: [number, number, number];
  /** 边缘颜色 (RGB 0-1) */
  edgeColor: [number, number, number];
  /** 是否显示边缘线 */
  showEdges: boolean;
  /** 球体细分度 (仅对 sphere 有效) */
  segments?: number;
}

/**
 * 几何体层配置
 */
export interface GeometryLayerConfig {
  /** 几何体列表 */
  geometries: GeometryDefinition[];
  /** 旋转速度基数 */
  rotationSpeed: number;
  /** 浮动幅度 */
  floatAmplitude: number;
  /** 浮动速度基数 */
  floatSpeed: number;
}

/**
 * Bloom 配置
 */
export interface BloomConfig {
  /** 强度 */
  strength: number;
  /** 半径 */
  radius: number;
  /** 阈值 */
  threshold: number;
}

/**
 * Vignette 配置
 */
export interface VignetteConfig {
  /** 暗角深度 */
  darkness: number;
  /** 偏移量 */
  offset: number;
}

/**
 * 后处理配置
 */
export interface PostProcessingConfig {
  /** Bloom 发光效果 */
  bloom: BloomConfig;
  /** Vignette 暗角效果 */
  vignette: VignetteConfig;
}

/**
 * 时间控制器配置
 */
export interface TimeControllerConfig {
  /** 初始速度倍率 */
  speed: number;
  /** 是否自动播放 */
  autoPlay: boolean;
}

/**
 * 完整配置
 */
export interface NeonFluidConfig {
  background: BackgroundLayerConfig;
  fluid: FluidLayerConfig;
  particles: ParticleLayerConfig;
  geometry: GeometryLayerConfig;
  postProcessing: PostProcessingConfig;
  time: TimeControllerConfig;
}

// =====================================================
// 控制器接口
// =====================================================

/**
 * 运行时控制器接口
 */
export interface NeonFluidController {
  /** 播放动画 */
  play: () => void;
  /** 暂停动画 */
  pause: () => void;
  /** 设置速度倍率 */
  setSpeed: (speed: number) => void;
  /** 更新配置 */
  setConfig: (config: Partial<NeonFluidConfig>) => void;
  /** 销毁资源 */
  dispose: () => void;
  /** 获取当前是否播放中 */
  isPlaying: () => boolean;
  /** 获取当前速度 */
  getSpeed: () => number;
}

// =====================================================
// 组件 Props
// =====================================================

/**
 * 预设主题类型
 */
export type PresetType = "default" | "cyberpunk" | "nature" | "sunset" | "ocean";

/**
 * NeonFluidBackground 组件 Props
 */
export interface NeonFluidBackgroundProps {
  /** 自定义 CSS 类名 */
  className?: string;
  /** 自定义配置 (会与预设合并) */
  config?: DeepPartial<NeonFluidConfig>;
  /** 预设主题 */
  preset?: PresetType;
  /** 组件就绪回调，返回控制器实例 */
  onReady?: (controller: NeonFluidController) => void;
}

// =====================================================
// 内部类型
// =====================================================

/**
 * Layer 基础接口
 */
export interface Layer<TConfig = unknown> {
  /** 初始化 Layer */
  init: (scene: THREE.Scene, camera: THREE.Camera) => void;
  /** 更新 Layer (每帧调用) */
  update: (time: number, deltaTime: number) => void;
  /** 销毁 Layer */
  dispose: () => void;
  /** 更新配置 */
  setConfig?: (config: TConfig) => void;
  /** 处理窗口大小变化 */
  onResize?: (width: number, height: number) => void;
}

/**
 * 深度可选类型工具
 */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

/**
 * 场景管理器配置
 */
export interface SceneManagerConfig {
  /** 容器元素 */
  container: HTMLElement;
  /** 完整配置 */
  config: NeonFluidConfig;
}
