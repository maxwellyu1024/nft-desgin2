/**
 * Shader 模块统一导出
 */

// Background Shader
export {
  backgroundVertexShader,
  backgroundFragmentShader,
  backgroundDefaultUniforms,
} from "./background";

// Fluid Shader
export {
  fluidVertexShader,
  fluidFragmentShader,
  fluidDefaultUniforms,
} from "./fluid";

// Particle Shader
export {
  particleVertexShader,
  particleFragmentShader,
  particleDefaultUniforms,
} from "./particle";

// Geometry Shader
export {
  geometryVertexShader,
  geometryFragmentShader,
  geometryDefaultUniforms,
} from "./geometry";

// Vignette Shader
export {
  VignetteShader,
  createVignetteShader,
  type VignetteUniforms,
} from "./vignette";
