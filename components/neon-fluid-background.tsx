/**
 * 向后兼容导出
 *
 * 此文件保留以确保现有导入路径继续工作
 * 推荐使用新的模块化路径: @/components/effects/neon-fluid
 *
 * @deprecated 推荐使用 `import { NeonFluidBackground } from "@/components/effects/neon-fluid"`
 */

export { NeonFluidBackground } from "./effects/neon-fluid";
export type { NeonFluidBackgroundProps } from "./effects/neon-fluid";

// 为默认导出提供支持
export { default } from "./effects/neon-fluid";
