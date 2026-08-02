# AI-Galaxy · AI 生态星图 🚀

[English](#english) | [中文](#中文)

AI-Galaxy 是一个交互式 AI 生态星图。AI 模型、应用和平台以星辰的形式分布在可导航的 3D 空间中，彼此之间的所有权、竞争、集成、相似和构建关系以连线展示。

这是一个面向视觉探索的前端原型，目前是基于 Canvas 2D 的确定性渲染体验，暂未接入后端数据。

🔗 **在线体验：https://ai-galaxy.shaojiang3199.workers.dev**

---

## 中文

### 项目目标

- 让快速变化的 AI 生态更容易通过空间探索来理解
- 以模型、应用和平台为第一实体
- 展示关系网络而不是用密集的表格
- 保持受 100,000 Stars 启发的冷静、电影感氛围
- 所有视觉状态确定化，不同用户看到同一张星图

### 当前体验

- 全屏星图，带慢速空间漂移
- 开场太空穿梭动画
- Canvas 渲染的类 3D 星空 + 水平星系平面
- 73 颗 AI 星体 & 106 条关系连线
- 搜索 + 分类透镜：全部 / 模型 / 应用 / 平台 / 编程 / 多模态 / 图像 / 视频 / Agent
- 点击星体平滑飞入详情视图，查看名称、归属、能力标签、最适合场景、优势与短板
- 星体对比功能（最多 5 个），毛玻璃对比窗口，支持 ESC 一键退出
- 详情态下其他星体仍可见，亮度降低
- 右键拖拽旋转，滚轮平滑缩放
- 缩放到一定阈值自动返回星云视图
- `?` 按钮打开"关于本站"

### 当前数据规模

- 73 颗 AI 星体（模型、应用、Agent、视频、图像、音频等）
- 106 条关系连线
- 覆盖 OpenAI、Google、Meta、Anthropic、字节跳动、阿里巴巴、腾讯、快手、DeepSeek、智谱等国内外主要 AI 玩家

### 主要文件

```text
app/UniverseMap.tsx   星体数据、关系、Canvas 渲染、相机、输入、UI
app/globals.css       视觉系统、布局、响应式规则、面板样式
app/page.tsx          页面入口
app/layout.tsx        根布局和元数据
public/               静态资源
package.json          脚本和依赖
vite.config.ts        Vinext/Vite 配置
```

### 技术栈

- React / TypeScript
- Canvas 2D API
- Vinext / Vite（SSR + Cloudflare Workers 部署）
- 确定性渲染（无随机，同数据同画面）

### 本地运行

```bash
npm install
npm run dev
```

访问 `http://localhost:3000/`

### 构建验证

```bash
npm run build
```

构建使用 vinext，可能会打印路由分类警告（动态框架行为），以 `Build complete` 为成功标志。

### 数据与内容

原型数据定义在 `app/UniverseMap.tsx` 顶部：

- `nodes`：AI 模型、应用和平台
- `relations`：节点间关系边
- `resourceLinks`：官网和项目链接
- `lenses`：分类筛选器

新增 AI 实体时同步更新 node、resource link 和 relations，保持坐标稳定确保同位同显。

### 交互规则

- 点击星体启动连续相机过渡，不是硬切页面
- 选中星体移向右侧视区，详情面板左侧淡入
- 详情态其他星体保留在场景中，靠近选中星体时变暗减轻遮挡
- 标签由相机深度、视口缩放、分类选择和选中状态驱动；hover 仅改变高亮
- 选择分类后，匹配星体的名称会显示
- 点击 `?` 打开/关闭关于面板
- ESC 一键清除对比和详情，返回星云视图

### 开发者

- 开发者：MajorSam
- GitHub：https://github.com/SJ3199
- 参考：Google 100,000 Stars · AI Agents Map · Cosmograph · Sigma.js

---

## English

AI-Galaxy is an interactive AI ecosystem map. AI models, applications, and platforms are represented as stars in a navigable 3D-like space. Relations such as ownership, competition, integration, similarity, and built-on structure are shown as connections between stars.

🔗 **Live: https://ai-galaxy.shaojiang3199.workers.dev**

### Project Goals

- Make a rapidly changing AI ecosystem easier to explore spatially
- Keep models, applications, and platforms as the primary entities
- Show relationships without turning the homepage into a dense table
- Preserve a calm, cinematic atmosphere inspired by 100,000 Stars
- Keep every visual state deterministic so different users see the same map

### Current Experience

- Full-screen star map with slow spatial drift
- Intro space-travel animation on first load
- Canvas-rendered 3D-like star field and horizontal galaxy plane
- 73 AI stars & 106 relation lines
- Search + category lenses: All / Models / Apps / Platforms / Coding / Multimodal / Image / Video / Agents
- Click a star to fly into detail view with name, source, capability tags, best-for, pros & cons
- Star comparison (up to 5), frosted-glass compare window, ESC to dismiss all
- Other stars dim but remain visible in detail state
- Right-drag to rotate, smooth wheel zoom
- Zoom below threshold returns to nebula view
- `?` button for About panel

### Data Scale

- 73 AI stars (models, apps, agents, video, image, audio, etc.)
- 106 relation lines
- Covers OpenAI, Google, Meta, Anthropic, ByteDance, Alibaba, Tencent, Kuaishou, DeepSeek, Zhipu, and more

### Tech Stack

- React / TypeScript
- Canvas 2D API
- Vinext / Vite (SSR + Cloudflare Workers)
- Deterministic rendering

### Run Locally

```bash
npm install
npm run dev
# → http://localhost:3000/  (or open live: https://ai-galaxy.shaojiang3199.workers.dev)
```

### Build

```bash
npm run build
```

### Credits

- Developer: MajorSam
- GitHub: https://github.com/SJ3199
- References: Google 100,000 Stars · AI Agents Map · Cosmograph · Sigma.js

---

## Future Work / 后续计划

- 将节点和关系数据迁移到版本化 JSON 或数据库
- 为 AI 信息添加来源日期和置信度
- 支持按公司、地区、许可证、模态和可用性筛选
- 星图大幅增长时替换为 WebGL 或可扩展图渲染层
- 添加可分享的相机 URL 和引导式导览
