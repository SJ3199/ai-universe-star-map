# AI-Galaxy

AI-Galaxy is an interactive AI ecosystem map. AI models, applications, and
platforms are represented as stars in a navigable 3D-like space. Relations such
as ownership, competition, integration, similarity, and built-on structure are
shown as connections between stars.

This is a frontend prototype designed for visual exploration and future data
expansion. It is currently a deterministic Canvas 2D experience rather than a
backend-connected catalog.

## Project Goals

- Make a rapidly changing AI ecosystem easier to explore spatially.
- Keep models, applications, and platforms as the primary entities.
- Show relationships without turning the homepage into a dense table.
- Preserve a calm, cinematic atmosphere inspired by 100,000 Stars.
- Keep every visual state deterministic so different users see the same map.

## Current Experience

- Full-screen star map with slow spatial drift.
- Intro space-travel animation when the page opens.
- Canvas-rendered 3D-like star field and horizontal galaxy plane.
- 73 AI stars and 106 relation lines in the current prototype.
- Search and category lenses for models, applications, platforms, coding,
  multimodal, image, video, and agents.
- Click a star to smoothly aim and zoom into its detail state.
- Other stars remain visible in detail state with reduced brightness.
- The right rail supports pointer dragging and smooth wheel zooming.
- Zooming below the detail threshold returns to the nebula state.
- The `?` button opens an About panel describing the project and developer.
- The GitHub credit links to `https://github.com/SJ3199`.

## Main Files

```text
app/UniverseMap.tsx   Star data, relations, canvas rendering, camera, input, UI
app/globals.css       Visual system, layout, responsive rules, panel styles
app/page.tsx          Page entry point
app/layout.tsx        Root layout and metadata
public/               Static assets
package.json          Scripts and dependencies
vite.config.ts        Vinext/Vite configuration
```

## Requirements

- Node.js `>=22.13.0`
- npm

## Run Locally

From the project directory:

```bash
npm install
npm run dev
```

Open:

```text
http://localhost:3000/
```

## Verify a Build

```bash
npm run build
```

The current build uses vinext and may print a route-classification warning for
dynamic framework behavior. A successful build ends with `Build complete`.

## Data and Content

The prototype data is defined near the top of `app/UniverseMap.tsx`:

- `nodes`: AI models, applications, and platforms.
- `relations`: relation edges between nodes.
- `resourceLinks`: official websites and project links.
- `lenses`: category filters.

When adding an AI entity, update its node record, official resource link, and
relations where appropriate. Keep coordinates stable so the same entity appears
in the same place for every user.

## Interaction Rules

- A star click starts a continuous camera transition. It does not hard cut to a
  separate page.
- The selected star moves toward the right-side viewing area while the detail
  panel fades in on the left.
- Other stars stay in the scene during detail state and are dimmed near the
  selected star to reduce overlap.
- Labels are driven by camera depth, view scale, category selection, and
  selected state. Hover only changes highlight behavior.
- Selecting a category reveals the names of matching stars.
- Clicking the About `?` opens and closes the site information panel.

## Live Site

🔗 **https://ai-galaxy.shaojiang3199.workers.dev**

## Deployment Notes

This repository can be uploaded to GitHub as-is. Do not commit generated or
machine-specific directories such as `node_modules`, `dist`, `.next`,
`.wrangler`, or local log files. Install dependencies again on the deployment
platform and use the project's build command:

```bash
npm install
npm run build
```

The exact production adapter depends on the target platform. Cloudflare/Vinext
configuration is already present in the repository; review `vite.config.ts`,
`next.config.ts`, and `.openai/hosting.json` before publishing.

## Credits and References

- Developer: MajorSam
- GitHub: https://github.com/SJ3199
- Reference: https://stars.chromeexperiments.com/
- AI map reference: https://aiagentslist.com/ai-agents-map
- Graph rendering references: https://cosmograph.app/docs-general/
- Graph rendering references: https://www.sigmajs.org/

---

## 中文说明 / Chinese

AI-Galaxy 是一个交互式 AI 生态星图。AI 模型、应用和平台以星辰的形式分布在可导航的 3D 空间中，彼此之间的所有权、竞争、集成、相似和构建关系以连线展示。

### 核心特性

- **全屏星图**：慢速空间漂移，营造沉浸感
- **开场穿梭动画**：初次打开时的太空旅行效果
- **Canvas 2D 渲染**：模拟 3D 星空和水平星系平面
- **星体探索**：点击任意星辰平滑聚焦，查看详细信息
- **搜索与分类**：支持按名称搜索，按模型/应用/平台/编程/多模态/图像/视频/代理筛选
- **互动操控**：支持拖拽旋转、滚轮缩放，缩放到一定程度返回星云视图
- **关系可视化**：展示超过 70 条星辰之间的关联关系

### 当前数据规模

- 73 颗 AI 星体（模型、应用、Agent、视频、图像、音频等）
- 106 条关系连线
- 覆盖 OpenAI、Google、Meta、Anthropic、字节跳动、阿里巴巴、腾讯、快手等国内外主要 AI 玩家

### 技术栈

- Next.js / React
- TypeScript
- Canvas 2D API
- Vinext / Vite

### 本地运行

```bash
npm install
npm run dev
```

访问 `http://localhost:3000/`

### 开发者

- 开发者：MajorSam
- GitHub：https://github.com/SJ3199
- 参考：Google 100,000 Stars、AI Agents Map

---

## Future Work

- Move node and relation data into a versioned JSON or database source.
- Add source dates and confidence levels to AI facts.
- Add filtering by company, region, license, modality, and availability.
- Replace prototype Canvas rendering with a more scalable graph/WebGL layer if
  the map grows substantially.
- Add shareable camera URLs and a guided map tour.
