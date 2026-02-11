import Link from "next/link";
import Image from "next/image";

// 测试页面配置
const testPages = [
  {
    category: "首页设计",
    description: "NFT 市场首页整体布局和视觉效果测试",
    pages: [
      {
        name: "设计方案 1",
        path: "/home/design1",
        description: "3D 背景 + 卡片轮播 + 完整布局",
        status: "completed",
        screenshot: "/screenshots/design1.png",
      },
    ],
  },
  {
    category: "背景特效",
    description: "Three.js 3D 背景动画效果测试",
    pages: [
      {
        name: "时空裂缝",
        path: "/background/spacetime-crack",
        description: "3D 碎片化背景，Three.js + shader 实现",
        status: "completed",
        screenshot: "/screenshots/spacetime-crack.png",
      },
      {
        name: "霓虹流体",
        path: "/background/neon-fluid",
        description: "动态流体渐变，Simplex Noise + FBM 实现",
        status: "completed",
        screenshot: "/screenshots/neon-fluid.png",
      },
      {
        name: "霓虹星云",
        path: "/background/neon-nebula",
        description: "Domain Warping 流体星云，FBM + 赛博朋克配色",
        status: "completed",
        screenshot: "/screenshots/neon-nebula.png",
      },
      {
        name: "霓虹星云 V2",
        path: "/background/neon-nebula-v2",
        description: "熔岩灯效果，双层 Domain Warping + 洋红/霓虹绿配色",
        status: "completed",
        screenshot: "/screenshots/neon-nebula-v2.png",
      },
      {
        name: "霓虹星云 V3",
        path: "/background/neon-nebula-v3",
        description: "彩虹流体边缘，参考 bg.png 配色方案",
        status: "completed",
        screenshot: "/screenshots/neon-nebula-v3.png",
      },
      {
        name: "彩虹气泡",
        path: "/background/rainbow-bubbles",
        description: "薄膜干涉彩虹气泡，带虹彩反射效果",
        status: "completed",
        screenshot: "/screenshots/rainbow-bubbles.png",
      },
      {
        name: "彩虹流体",
        path: "/background/rainbow-fluid",
        description: "多彩 blob 流体动画，7 色有机运动",
        status: "completed",
        screenshot: "/screenshots/rainbow-fluid.png",
      },
      {
        name: "浮动气泡",
        path: "/background/floating-bubbles",
        description: "3D 彩虹气泡，薄膜干涉 + 菲涅尔效果，从底部持续上浮",
        status: "completed",
        screenshot: "/screenshots/floating-bubbles.png",
      },
      {
        name: "浮动气泡 V2",
        path: "/background/floating-bubbles-v2",
        description: "优化版：Fresnel 环境反射 + 不规则油膜斑块 + 更透明",
        status: "completed",
        screenshot: "/screenshots/floating-bubbles-v2.png",
      },
      {
        name: "浮动气泡 V3",
        path: "/background/floating-bubbles-v3",
        description: "2D 气泡效果：Voronoi/Cells 算法 + 多层气泡组合",
        status: "completed",
        screenshot: "/screenshots/floating-bubbles-v3.png",
      },
      {
        name: "浮动气泡 V4",
        path: "/background/floating-bubbles-v4",
        description: "V3 优化版：减弱镜面反光和光晕效果",
        status: "completed",
        screenshot: "/screenshots/floating-bubbles-v4.png",
      },
      {
        name: "浮动气泡 V5",
        path: "/background/floating-bubbles-v5",
        description: "纯 Fresnel 折射反射，无光斑，CubeCamera 环境映射",
        status: "completed",
        screenshot: "/screenshots/floating-bubbles-v5.png",
      },
      {
        name: "流体玻璃",
        path: "/background/liquid-glass",
        description: "Rapier 物理引擎 + MarchingCubes 流体融合 + 玻璃材质",
        status: "completed",
        screenshot: "/screenshots/liquid-glass.png",
      },
      {
        name: "流体玻璃 V2",
        path: "/background/liquid-glass-v2",
        description: "边缘轨道运动 + 自动相机旋转 + 无鼠标交互",
        status: "completed",
        screenshot: "/screenshots/liquid-glass-v2.png",
      },
      {
        name: "流体玻璃 V3",
        path: "/background/liquid-glass-v3",
        description: "页面边缘大块流体 + 固定相机 + 聚合运动",
        status: "completed",
        screenshot: "/screenshots/liquid-glass-v3.png",
      },
      {
        name: "流体玻璃 V4",
        path: "/background/liquid-glass-v4",
        description: "neon-nebula-v3 背景 + 纯透明流体 + 四边运动",
        status: "completed",
        screenshot: "/screenshots/liquid-glass-v4.png",
      },
      {
        name: "流体玻璃 V5",
        path: "/background/liquid-glass-v5",
        description: "不透明荧光七彩流体 + 粘稠慢速运动",
        status: "completed",
        screenshot: "/screenshots/liquid-glass-v5.png",
      },
      {
        name: "流体玻璃 V6",
        path: "/background/liquid-glass-v6",
        description: "半透明荧光流体 + 四周覆盖 + 更大面积",
        status: "completed",
        screenshot: "/screenshots/liquid-glass-v6.png",
      },
      {
        name: "宇宙流体",
        path: "/background/cosmic-fluid",
        description: "太空主题流体 + 彩虹发光 + 漂浮几何体 + 星空",
        status: "completed",
        screenshot: "/screenshots/cosmic-fluid.png",
      },
      {
        name: "流动彩带",
        path: "/background/flowing-ribbon",
        description: "多层流动彩带 + 青紫粉渐变 + 波浪变形 + 闪烁高光",
        status: "completed",
        screenshot: "/screenshots/flowing-ribbon.png",
      },
      {
        name: "2D 流体模拟",
        path: "/background/fluids-2d",
        description: "Navier-Stokes 流体求解器 + 鼠标交互 + 实时模拟",
        status: "completed",
        screenshot: "/screenshots/fluids-2d.png",
      },
      {
        name: "气泡效果",
        path: "/background/bubble",
        description: "Fresnel 折射气泡 + 色散效果 + 环境反射",
        status: "completed",
        screenshot: "/screenshots/bubble.png",
      },
      {
        name: "赛博朋克场景",
        path: "/background/cyberpunk-scene",
        description: "3D模型 + Bloom发光 + 色差 + 鼠标交互 + 自动旋转",
        status: "completed",
        screenshot: "/screenshots/cyberpunk-scene.png",
      },
      {
        name: "熔岩霓虹灯",
        path: "/background/lava-neon",
        description: "流动熔岩 + UV扭曲 + 发光遮罩 + 纹理动画",
        status: "completed",
        screenshot: "/screenshots/lava-neon.png",
      },
      {
        name: "熔岩霓虹灯 V2",
        path: "/background/lava-neon-v2",
        description: "双层流动 + Blob结构强化 + 边缘发光 + 体积感",
        status: "completed",
        screenshot: "/screenshots/lava-neon-v2.png",
      },
      {
        name: "熔岩灯（程序化）",
        path: "/background/lava-lamp-procedural",
        description: "纯 Shader 程序化生成 + FBM 噪声 + 彩虹渐变 + 星空背景 + Bloom",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural.png",
      },
      {
        name: "熔岩灯 V2",
        path: "/background/lava-lamp-procedural-v2",
        description: "条带状流体 + SDF边界定义 + 噪声边缘扰动",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v2.png",
      },
      {
        name: "熔岩灯 V3",
        path: "/background/lava-lamp-procedural-v3",
        description: "S形波浪轨迹 + 正弦波路径 + 相位偏移",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v3.png",
      },
      {
        name: "熔岩灯 V4",
        path: "/background/lava-lamp-procedural-v4",
        description: "4条流体 + 修复背景 + 更多星星",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v4.png",
      },
      {
        name: "熔岩灯 V5",
        path: "/background/lava-lamp-procedural-v5",
        description: "纯流体效果 + 无背景星星 + 更强发光 + 4条彩虹流体",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v5.png",
      },
      {
        name: "熔岩灯 V6",
        path: "/background/lava-lamp-procedural-v6",
        description: "3条流体 + 降低亮度 + 增大间距 + 可见背景",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v6.png",
      },
      {
        name: "熔岩灯 V7",
        path: "/background/lava-lamp-procedural-v7",
        description: "4条大流体 + 锐化边界 + 深紫背景 + 充满画面",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v7.png",
      },
      {
        name: "熔岩灯 V8（Metaball）",
        path: "/background/lava-lamp-procedural-v8",
        description: "融球算法 + 噪声动画 + HSB彩虹 + 抗锯齿 + 斑点融合",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v8.png",
      },
      {
        name: "熔岩灯 V9（Gooey）",
        path: "/background/lava-lamp-procedural-v9",
        description: "Gooey Metaballs + 鼠标交互 + 噪声纹理 + HSB彩虹 + 抗锯齿",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v9.png",
      },
      {
        name: "熔岩灯 V10（带控制面板）",
        path: "/background/lava-lamp-procedural-v10",
        description: "Gooey Metaballs + 实时参数调节 + 可折叠控制面板 + 6个参数",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v10.png",
      },
      {
        name: "熔岩灯 V11（粘稠慢速）",
        path: "/background/lava-lamp-procedural-v11",
        description: "慢速粘稠流体 + 每个blob内七彩渐变 + 更大流体 + 控制面板",
        status: "completed",
        screenshot: "/screenshots/lava-lamp-procedural-v11.png",
      },
    ],
  },
  {
    category: "盲盒设计",
    description: "NFT 盲盒开箱动画和交互效果",
    pages: [],
  },
  {
    category: "组件特效",
    description: "单独组件的动画和交互效果测试",
    pages: [],
  },
];

export default function TestIndexPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-12">
        {/* 页面标题 */}
        <header className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            NFT 设计测试中心
          </h1>
          <p className="text-lg text-gray-400 max-w-2xl mx-auto">
            这里汇集了所有正在开发和测试的页面效果，点击链接可预览各个设计方案
          </p>
        </header>

        {/* 测试页面列表 */}
        <div className="space-y-12">
          {testPages.map((category) => (
            <section key={category.category} className="bg-white/5 backdrop-blur-sm rounded-2xl p-6 md:p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">
                  {category.category}
                </h2>
                <p className="text-gray-400">{category.description}</p>
              </div>

              {category.pages.length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {category.pages.map((page) => (
                    <Link
                      key={page.path}
                      href={page.path}
                      className="group block bg-white/5 hover:bg-white/10 rounded-xl border border-white/10 hover:border-purple-500/50 transition-all duration-300 overflow-hidden"
                    >
                      {/* 截图预览 */}
                      {page.screenshot && (
                        <div className="relative aspect-video overflow-hidden">
                          <Image
                            src={page.screenshot}
                            alt={page.name}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        </div>
                      )}

                      {/* 文字内容 */}
                      <div className="p-5">
                        <div className="flex items-start justify-between mb-3">
                          <h3 className="text-lg font-semibold text-white group-hover:text-purple-400 transition-colors">
                            {page.name}
                          </h3>
                          <span
                            className={`px-2 py-1 text-xs rounded-full ${
                              page.status === "completed"
                                ? "bg-green-500/20 text-green-400"
                                : "bg-yellow-500/20 text-yellow-400"
                            }`}
                          >
                            {page.status === "completed" ? "已完成" : "开发中"}
                          </span>
                        </div>
                        <p className="text-sm text-gray-400 line-clamp-2">{page.description}</p>
                        <div className="mt-4 flex items-center text-purple-400 text-sm">
                          <span>查看效果</span>
                          <svg
                            className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <p>暂无测试页面，敬请期待...</p>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* 底部说明 */}
        <footer className="mt-16 text-center text-gray-500 text-sm">
          <p>提示：取消注释 page.tsx 中的配置项即可添加新的测试页面入口</p>
        </footer>
      </div>
    </div>
  );
}
