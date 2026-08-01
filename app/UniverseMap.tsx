"use client";

import { FormEvent, PointerEvent, WheelEvent, useEffect, useMemo, useRef, useState } from "react";

type EntityType = "model" | "application" | "platform";
type RelationType = "built_on" | "competes_with" | "similar_to" | "owned_by" | "integrates_with";
type LensId = "all" | "model" | "application" | "platform" | "coding" | "multimodal" | "image" | "video" | "agent";

type NodeItem = {
  id: string;
  name: string;
  type: EntityType;
  galaxy: string;
  aliases: string[];
  x: number;
  y: number;
  z: number;
  mag: number;
  temp: number;
  capabilities: string[];
  summary: string;
  bestFor: string;
  pros: string[];
  cons: string[];
};

type Relation = {
  source: string;
  target: string;
  type: RelationType;
};

type Camera = {
  yaw: number;
  pitch: number;
  zoom: number;
};

type Point2D = {
  x: number;
  y: number;
  scale: number;
  depth: number;
  visible: boolean;
};

type SpaceStar = {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  color: string;
  twinkle: number;
};

type StarForm = "solar" | "flame" | "mist" | "water" | "crystal";

type StarAppearance = {
  form: StarForm;
  seed: number;
  primary: string;
  accent: string;
  variant: number;
  textureScale: number;
  textureWarp: number;
  asymmetry: number;
  rotationSpeed: number;
  detailCount: number;
};

type ResourceLink = {
  label: string;
  url: string;
};

const MIN_ZOOM = 0.58;
const MAX_ZOOM = 2.55;
const CAMERA_DISTANCE = 1900;
const FOCAL_LENGTH = 980;
const INTRO_MS = 5200;
const GRID_WAVE_PERIOD = 20;
const HOME_ZOOM = 0.92;
const DETAIL_EXIT_ZOOM = HOME_ZOOM + 0.06;
const DETAIL_ENTRY_ZOOM = 2.12;
const DETAIL_SNAP_OUT_ZOOM = DETAIL_ENTRY_ZOOM - 0.65;

const typeLabels: Record<EntityType, string> = {
  model: "模型",
  application: "应用",
  platform: "平台",
};

const relationLabels: Record<RelationType, string> = {
  built_on: "基于",
  competes_with: "竞品",
  similar_to: "相似",
  owned_by: "所属",
  integrates_with: "集成",
};

const lenses: Array<{ id: LensId; label: string }> = [
  { id: "all", label: "全部" },
  { id: "model", label: "模型" },
  { id: "application", label: "应用" },
  { id: "platform", label: "平台" },
  { id: "coding", label: "编程" },
  { id: "multimodal", label: "多模态" },
  { id: "image", label: "图像" },
  { id: "video", label: "视频" },
  {
    id: "gemma",
    name: "Gemma",
    type: "model",
    galaxy: "Google",
    aliases: ["google gemma", "open model"],
    x: 720,
    y: -410,
    z: -320,
    mag: 6.8,
    temp: 8900,
    capabilities: ["text", "coding"],
    summary: "Google 推出的轻量级开源模型家族，适合端侧部署和微调实验。",
    bestFor: "本地推理、模型微调和端侧 AI 应用。",
    pros: ["轻量高效", "开源友好", "端侧场景明确"],
    cons: ["通用能力弱于大模型", "社区规模尚在成长"],
  },
  {
    id: "phi",
    name: "Phi",
    type: "model",
    galaxy: "Microsoft",
    aliases: ["phi-3", "phi-4", "small model"],
    x: -680,
    y: -580,
    z: 350,
    mag: 6.5,
    temp: 8500,
    capabilities: ["text", "coding"],
    summary: "Microsoft 小型高性能模型，在极小参数量下实现出色推理能力。",
    bestFor: "资源受限环境、端侧推理和边缘计算。",
    pros: ["体积小能力强", "适合端侧", "学术研究友好"],
    cons: ["复杂任务上限明显", "多模态覆盖有限"],
  },
  {
    id: "cohere",
    name: "Cohere",
    type: "model",
    galaxy: "Cohere",
    aliases: ["command r", "cohere ai"],
    x: 880,
    y: -480,
    z: 340,
    mag: 6.7,
    temp: 7200,
    capabilities: ["text", "agent"],
    summary: "面向企业场景的 Embedding、RAG 和检索增强生成模型平台。",
    bestFor: "企业搜索、文档理解和 Embedding 服务。",
    pros: ["RAG 生态完整", "企业级部署", "Embedding 质量高"],
    cons: ["消费端认知度低", "生态工具链独立"],
  },
  {
    id: "minimax",
    name: "MiniMax",
    type: "model",
    galaxy: "MiniMax",
    aliases: ["海螺", "hailuo"],
    x: -340,
    y: -350,
    z: 480,
    mag: 7.2,
    temp: 7400,
    capabilities: ["text", "multimodal", "video"],
    summary: "覆盖文本、语音、视频的多模态 AI 模型和产品矩阵。",
    bestFor: "中文多模态对话、视频生成和语音交互。",
    pros: ["多模态覆盖广", "中文体验自然", "视频能力突出"],
    cons: ["开发者生态待扩展", "海外认知度有限"],
  },
  {
    id: "baichuan",
    name: "百川",
    type: "model",
    galaxy: "百川智能",
    aliases: ["baichuan", "baichuan ai"],
    x: -440,
    y: 400,
    z: 540,
    mag: 6.8,
    temp: 7200,
    capabilities: ["text", "coding"],
    summary: "覆盖通用、医疗和金融等垂直领域的中文模型家族。",
    bestFor: "中文知识问答、医疗辅助和金融文本处理。",
    pros: ["垂直领域深入", "中文能力扎实", "开源模型可用"],
    cons: ["通用场景竞争力需加强", "多模态进度较慢"],
  },
  {
    id: "hunyuan",
    name: "混元",
    type: "model",
    galaxy: "腾讯",
    aliases: ["tencent", "hunyuan"],
    x: 680,
    y: 340,
    z: -320,
    mag: 7.5,
    temp: 7800,
    capabilities: ["text", "multimodal", "image"],
    summary: "腾讯系通用多模态模型，深度集成微信和腾讯生态。",
    bestFor: "社交场景 AI、企业办公和多模态理解。",
    pros: ["微信生态入口强", "多模态能力均衡", "企业场景覆盖广"],
    cons: ["开放程度有限", "开发者 API 仍在完善"],
  },
  {
    id: "ernie",
    name: "文心一言",
    type: "model",
    galaxy: "百度",
    aliases: ["baidu", "wenxin", "ernie bot"],
    x: 140,
    y: 350,
    z: 460,
    mag: 7.6,
    temp: 7600,
    capabilities: ["text", "image", "multimodal"],
    summary: "百度系旗舰中文 AI 模型，结合搜索和知识图谱生态。",
    bestFor: "中文问答、知识检索、图像生成和百度生态协作。",
    pros: ["搜索结合紧密", "中文知识覆盖广", "产品入口完整"],
    cons: ["国际影响力有限", "生态开放性待提高"],
  },
  {
    id: "claude-code",
    name: "Claude Code",
    type: "application",
    galaxy: "Anthropic",
    aliases: ["claude agent", "agentic coding"],
    x: -180,
    y: -480,
    z: -80,
    mag: 7.2,
    temp: 7000,
    capabilities: ["coding", "agent"],
    summary: "Claude 的编程 Agent 形态，在终端中直接操作代码仓库和文件。",
    bestFor: "代码重构、项目理解和自动化编程任务。",
    pros: ["终端原生体验", "长上下文编码", "Anthropic 安全理念"],
    cons: ["需要终端操作习惯", "生态仍在早期"],
  },
  {
    id: "yi",
    name: "Yi",
    type: "model",
    galaxy: "01.AI",
    aliases: ["零一万物", "01 ai"],
    x: -120,
    y: 480,
    z: 520,
    mag: 6.7,
    temp: 7400,
    capabilities: ["text", "coding"],
    summary: "李开复团队推出的开源模型家族，注重中英文双语和编码能力。",
    bestFor: "中英双语任务、开源部署和代码辅助。",
    pros: ["双语能力强", "开源友好", "技术社区活跃"],
    cons: ["商业落地仍在推进", "产品形态待明确"],
  },
  {
    id: "bolt",
    name: "Bolt.new",
    type: "application",
    galaxy: "前端生成",
    aliases: ["bolt", "stackblitz"],
    x: 360,
    y: -80,
    z: -190,
    mag: 6.8,
    temp: 8000,
    capabilities: ["coding", "agent"],
    summary: "StackBlitz 推出的 prompt-to-fullstack 应用生成工具。",
    bestFor: "快速全栈原型、从想法到可运行应用的即时生成。",
    pros: ["全栈生成能力强", "即时代码预览", "开发体验流畅"],
    cons: ["复杂项目仍需人工", "生成质量随需求波动"],
  },
  {
    id: "devin",
    name: "Devin",
    type: "application",
    galaxy: "编程 Agent",
    aliases: ["cognition", "ai engineer"],
    x: -380,
    y: -150,
    z: 200,
    mag: 7.1,
    temp: 8200,
    capabilities: ["coding", "agent"],
    summary: "Cognition 推出的 AI 软件工程师，能独立完成编码、调试和部署。",
    bestFor: "独立完成开发任务、Bug 修复和项目迁移。",
    pros: ["自主完成度高", "开发流程覆盖", "持续学习迭代"],
    cons: ["使用成本较高", "复杂决策仍需人工"],
  },
  {
    id: "gamma",
    name: "Gamma",
    type: "application",
    galaxy: "内容创作",
    aliases: ["ai presentation", "ai document"],
    x: 980,
    y: -510,
    z: -440,
    mag: 6.5,
    temp: 7400,
    capabilities: ["text", "image", "multimodal"],
    summary: "AI 驱动的演示文稿和文档创作工具，从想法到精美页面。",
    bestFor: "演示文稿、提案文档和视觉内容快速生成。",
    pros: ["输出美观", "上手极快", "模板丰富"],
    cons: ["深度定制有限", "专业场景需要手动调整"],
  },
  {
    id: "udio",
    name: "Udio",
    type: "application",
    galaxy: "音乐生成",
    aliases: ["music generation", "ai song"],
    x: -1120,
    y: -280,
    z: 980,
    mag: 6.6,
    temp: 4500,
    capabilities: ["text", "multimodal"],
    summary: "高品质 AI 音乐生成平台，以音质和创作控制力见长。",
    bestFor: "音乐灵感、编曲草稿和高质量配乐生成。",
    pros: ["音质表现出色", "风格多样", "创作控制力强"],
    cons: ["生成时间较长", "版权和商用需确认"],
  },
  {
    id: "pika",
    name: "Pika",
    type: "application",
    galaxy: "视频生成",
    aliases: ["pika labs", "ai video editor"],
    x: -720,
    y: -440,
    z: 650,
    mag: 6.7,
    temp: 4800,
    capabilities: ["video", "image"],
    summary: "面向短视频创作和社交内容的 AI 视频生成与编辑工具。",
    bestFor: "短视频创作、趣味动效和社交内容制作。",
    pros: ["创意功能丰富", "社交场景适配", "编辑能力灵活"],
    cons: ["长视频支持有限", "精细控制仍需专业工具"],
  },
  {
    id: "heygen",
    name: "HeyGen",
    type: "application",
    galaxy: "视频生成",
    aliases: ["ai avatar", "digital human"],
    x: -1080,
    y: -380,
    z: 520,
    mag: 6.8,
    temp: 6200,
    capabilities: ["video", "text", "multimodal"],
    summary: "AI 数字人和视频翻译平台，面向商务和营销场景。",
    bestFor: "数字人视频、多语言翻译和商务内容制作。",
    pros: ["数字人效果逼真", "多语言覆盖", "商务场景成熟"],
    cons: ["定制化成本较高", "长篇内容节奏需人工"],
  },
  {
    id: "monica",
    name: "Monica",
    type: "application",
    galaxy: "AI 助手",
    aliases: ["monica im", "browser ai"],
    x: -1120,
    y: 220,
    z: -280,
    mag: 6.4,
    temp: 7400,
    capabilities: ["text", "agent", "image"],
    summary: "浏览器插件型 AI 助手，集成搜索、写作和阅读辅助。",
    bestFor: "网页浏览辅助、快速写作和跨页面 AI 协作。",
    pros: ["浏览器集成自然", "多模型切换", "轻量使用"],
    cons: ["深度工作流有限", "依赖浏览器环境"],
  },
  {
    id: "janus",
    name: "Janus",
    type: "model",
    galaxy: "DeepSeek",
    aliases: ["deepseek multimodal", "janus pro"],
    x: 400,
    y: -380,
    z: -290,
    mag: 6.9,
    temp: 8000,
    capabilities: ["image", "multimodal", "text"],
    summary: "DeepSeek 的多模态理解和生成模型，支持文生图和图文理解。",
    bestFor: "多模态理解、图像生成和 DeepSeek 生态内的视觉任务。",
    pros: ["多模态一体化", "DeepSeek 生态集成", "开放友好"],
    cons: ["图像能力仍在进化", "社区资料待丰富"],
  },
  {
    id: "dify",
    name: "Dify",
    type: "platform",
    galaxy: "Agent 框架",
    aliases: ["low code ai", "dify ai"],
    x: -140,
    y: -270,
    z: 440,
    mag: 6.8,
    temp: 5400,
    capabilities: ["agent", "coding", "text"],
    summary: "低代码 LLM 应用开发平台，支持 RAG、Agent 和工作流编排。",
    bestFor: "快速搭建 AI 应用、企业内部工具和知识库问答。",
    pros: ["低代码友好", "可视化编排", "部署方式灵活"],
    cons: ["深度定制需要代码", "复杂场景需要架构设计"],
  },
  {
    id: "flowise",
    name: "Flowise",
    type: "platform",
    galaxy: "Agent 框架",
    aliases: ["flowise ai", "visual langchain"],
    x: 30,
    y: -230,
    z: 450,
    mag: 6.4,
    temp: 5300,
    capabilities: ["agent", "coding"],
    summary: "基于 LangChain 的可视化节点编排工具，拖拽式搭建 LLM 流程。",
    bestFor: "可视化搭建 Chatbot、RAG 和 Agent 工作流。",
    pros: ["拖拽即用", "LangChain 生态", "开源社区活跃"],
    cons: ["性能受节点复杂度影响", "高并发场景需优化"],
  },
  {
    id: "coze",
    name: "Coze",
    type: "platform",
    galaxy: "字节",
    aliases: ["扣子", "coze bot"],
    x: 320,
    y: 160,
    z: 380,
    mag: 6.9,
    temp: 5600,
    capabilities: ["agent", "multimodal"],
    summary: "字节系低代码 Bot 搭建平台，连接多模型和多渠道发布。",
    bestFor: "快速搭建和发布 AI Bot 到社交和通讯平台。",
    pros: ["搭建效率高", "多渠道发布", "模型选择丰富"],
    cons: ["平台锁定风险", "高级定制受限"],
  },
  {
    id: "together-ai",
    name: "Together AI",
    type: "platform",
    galaxy: "推理平台",
    aliases: ["together", "inference api"],
    x: 1100,
    y: -100,
    z: 480,
    mag: 6.6,
    temp: 8600,
    capabilities: ["coding", "text"],
    summary: "专注开源模型推理和微调的 GPU 云平台。",
    bestFor: "开源模型 API 调用、微调实验和批量推理。",
    pros: ["模型覆盖广", "推理速度快", "开源生态友好"],
    cons: ["品牌认知度待提升", "专业场景需与其他平台对比"],
  },
  {
    id: "groq",
    name: "Groq",
    type: "platform",
    galaxy: "推理平台",
    aliases: ["groq ai", "lpu inference"],
    x: 1150,
    y: -210,
    z: -180,
    mag: 6.7,
    temp: 9100,
    capabilities: ["coding", "text"],
    summary: "基于 LPU 芯片的超低延迟推理平台，以速度为核心竞争力。",
    bestFor: "实时对话、高吞吐推理和延迟敏感应用。",
    pros: ["推理速度极快", "硬件差异化", "免费额度可用"],
    cons: ["模型选择有限", "生态系统仍在建设"],
  },
  {
    id: "modal",
    name: "Modal",
    type: "platform",
    galaxy: "云平台",
    aliases: ["modal labs", "serverless gpu"],
    x: 1060,
    y: -440,
    z: 160,
    mag: 6.3,
    temp: 7800,
    capabilities: ["coding", "agent"],
    summary: "Serverless GPU 云平台，以 Python 函数方式运行计算任务。",
    bestFor: "模型微调、批量推理和 GPU 密集型计算。",
    pros: ["按需计费", "Python 原生体验", "冷启动快"],
    cons: ["平台学习成本", "长期运行成本需评估"],
  },
  {
    id: "replicate",
    name: "Replicate",
    type: "platform",
    galaxy: "推理平台",
    aliases: ["replicate ai", "model api"],
    x: 960,
    y: -340,
    z: 580,
    mag: 6.5,
    temp: 6200,
    capabilities: ["image", "text", "video"],
    summary: "开源模型托管和 API 平台，一键调用社区发布的各类模型。",
    bestFor: "快速试用开源模型、API 集成和原型验证。",
    pros: ["模型库丰富", "API 调用简单", "社区驱动"],
    cons: ["性能依赖托管方", "定制化空间有限"],
  },
  { id: "agent", label: "Agent" },
  { source: "gemma", target: "gemini", type: "owned_by" },
  { source: "gemma", target: "llama", type: "similar_to" },
  { source: "phi", target: "microsoft-copilot", type: "owned_by" },
  { source: "phi", target: "gemma", type: "similar_to" },
  { source: "cohere", target: "azure-ai", type: "integrates_with" },
  { source: "cohere", target: "claude", type: "similar_to" },
  { source: "minimax", target: "doubao", type: "competes_with" },
  { source: "minimax", target: "sora", type: "similar_to" },
  { source: "baichuan", target: "qwen", type: "similar_to" },
  { source: "hunyuan", target: "doubao", type: "competes_with" },
  { source: "hunyuan", target: "ernie", type: "competes_with" },
  { source: "ernie", target: "chatgpt", type: "competes_with" },
  { source: "ernie", target: "qwen", type: "similar_to" },
  { source: "claude-code", target: "claude", type: "owned_by" },
  { source: "claude-code", target: "devin", type: "competes_with" },
  { source: "claude-code", target: "cursor", type: "competes_with" },
  { source: "yi", target: "qwen", type: "similar_to" },
  { source: "bolt", target: "v0", type: "competes_with" },
  { source: "bolt", target: "lovable", type: "similar_to" },
  { source: "devin", target: "cursor", type: "competes_with" },
  { source: "devin", target: "github-copilot", type: "competes_with" },
  { source: "gamma", target: "canva-ai", type: "competes_with" },
  { source: "udio", target: "suno", type: "competes_with" },
  { source: "pika", target: "runway", type: "competes_with" },
  { source: "heygen", target: "runway", type: "similar_to" },
  { source: "janus", target: "deepseek", type: "owned_by" },
  { source: "dify", target: "langchain", type: "integrates_with" },
  { source: "dify", target: "flowise", type: "competes_with" },
  { source: "flowise", target: "langchain", type: "built_on" },
  { source: "coze", target: "doubao", type: "owned_by" },
  { source: "coze", target: "dify", type: "competes_with" },
  { source: "together-ai", target: "llama", type: "integrates_with" },
  { source: "together-ai", target: "huggingface", type: "integrates_with" },
  { source: "groq", target: "llama", type: "integrates_with" },
  { source: "groq", target: "mistral", type: "integrates_with" },
  { source: "modal", target: "together-ai", type: "competes_with" },
  { source: "replicate", target: "huggingface", type: "competes_with" },
  { source: "replicate", target: "stable-diffusion", type: "integrates_with" },
];

const nodes: NodeItem[] = [
  {
    id: "chatgpt",
    name: "ChatGPT",
    type: "model",
    galaxy: "OpenAI",
    aliases: ["gpt", "openai"],
    x: 260,
    y: -120,
    z: 220,
    mag: 9.4,
    temp: 9500,
    capabilities: ["text", "coding", "image", "multimodal"],
    summary: "多模态通用 AI 助手，覆盖对话、图像、文本、代码和复杂工作流。",
    bestFor: "通用对话、图像理解、文本生成、编程和任务拆解。",
    pros: ["综合能力强", "交互体验成熟", "适合跨任务协作"],
    cons: ["高阶能力依赖模型选择", "实时信息需要来源核对"],
  },
  {
    id: "sora",
    name: "Sora",
    type: "model",
    galaxy: "OpenAI",
    aliases: ["openai video"],
    x: -760,
    y: -36,
    z: 145,
    mag: 7.3,
    temp: 5600,
    capabilities: ["video", "multimodal"],
    summary: "面向视频生成和视觉叙事的模型方向。",
    bestFor: "视频概念、动态镜头和视觉故事草案。",
    pros: ["视频生成心智强", "视觉叙事能力突出", "适合创意探索"],
    cons: ["生产级流程仍需剪辑", "控制和版权边界需要谨慎"],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    type: "model",
    galaxy: "DeepSeek",
    aliases: ["deepseek r1", "deepseek v3"],
    x: 330,
    y: -330,
    z: -360,
    mag: 8.8,
    temp: 8200,
    capabilities: ["text", "coding"],
    summary: "以推理、代码和中文技术语境出圈的模型家族。",
    bestFor: "推理、代码辅助、中文技术问答和私有化方案评估。",
    pros: ["推理性价比突出", "中文技术语境友好", "社区讨论度高"],
    cons: ["版本差异较大", "产品生态仍在快速变化"],
  },
  {
    id: "doubao",
    name: "豆包",
    type: "model",
    galaxy: "字节",
    aliases: ["doubao", "bytedance", "字节"],
    x: 230,
    y: 220,
    z: 285,
    mag: 7.7,
    temp: 5200,
    capabilities: ["text", "multimodal"],
    summary: "字节系面向中文对话、创作和办公场景的 AI 入口。",
    bestFor: "中文对话、内容创作、日常办公和移动端使用。",
    pros: ["中文产品体验自然", "消费级入口清晰", "内容场景覆盖广"],
    cons: ["开发者生态辨识度仍需强化", "模型细节不够透明"],
  },
  {
    id: "claude",
    name: "Claude",
    type: "model",
    galaxy: "Anthropic",
    aliases: ["anthropic"],
    x: -110,
    y: -410,
    z: -150,
    mag: 8.1,
    temp: 6600,
    capabilities: ["text", "coding"],
    summary: "重视长文本、写作质量和稳健对话体验的通用模型。",
    bestFor: "长文档理解、写作润色、产品分析和代码解释。",
    pros: ["长文本处理体验好", "语言表达稳定", "适合分析型任务"],
    cons: ["生态入口相对集中", "部分地区和集成场景受限"],
  },
  {
    id: "gemini",
    name: "Gemini",
    type: "model",
    galaxy: "Google",
    aliases: ["google", "google ai"],
    x: 650,
    y: -120,
    z: -180,
    mag: 8.0,
    temp: 9200,
    capabilities: ["text", "image", "multimodal"],
    summary: "Google 生态中的多模态模型和生产力入口。",
    bestFor: "搜索增强、办公生态、图像理解和长上下文任务。",
    pros: ["Google 生态联动强", "多模态方向明确", "检索场景自然"],
    cons: ["不同入口体验不完全一致", "国内访问和生态适配需考虑"],
  },
  {
    id: "qwen",
    name: "通义千问",
    type: "model",
    galaxy: "阿里",
    aliases: ["qwen", "aliyun"],
    x: 520,
    y: 260,
    z: 120,
    mag: 7.6,
    temp: 7800,
    capabilities: ["text", "coding", "multimodal"],
    summary: "阿里云生态下的通用与开源模型家族。",
    bestFor: "企业应用、中文任务、开源模型部署和云服务集成。",
    pros: ["开源模型线丰富", "云服务结合紧密", "中文场景友好"],
    cons: ["产品入口较多", "选择成本偏高"],
  },
  {
    id: "kimi",
    name: "Kimi",
    type: "model",
    galaxy: "Moonshot",
    aliases: ["moonshot", "月之暗面"],
    x: -255,
    y: 340,
    z: 420,
    mag: 7.0,
    temp: 7000,
    capabilities: ["text"],
    summary: "以长文本阅读和中文资料处理出圈的 AI 助手。",
    bestFor: "文档阅读、资料总结、中文问答和研究辅助。",
    pros: ["长文档场景清晰", "中文资料处理顺手", "上手门槛低"],
    cons: ["能力边界随版本变化", "复杂多模态场景辨识度较弱"],
  },
  {
    id: "openclaw",
    name: "OpenClaw",
    type: "platform",
    galaxy: "OpenClaw",
    aliases: ["claw"],
    x: -132,
    y: 62,
    z: -56,
    mag: 7.9,
    temp: 4700,
    capabilities: ["coding", "agent"],
    summary: "承载 AI 前端图形化开发体验的底层平台星体。",
    bestFor: "可视化前端生成、组件化搭建和 AI 开发工具底座。",
    pros: ["适合形成开发生态", "可承载图形化工具", "关系结构清晰"],
    cons: ["生态成熟度决定上层产品上限", "需要持续积累插件和模板"],
  },
  {
    id: "clawx",
    name: "ClawX",
    type: "application",
    galaxy: "OpenClaw",
    aliases: ["claw x"],
    x: 118,
    y: 84,
    z: 86,
    mag: 6.8,
    temp: 7600,
    capabilities: ["coding", "agent"],
    summary: "基于 OpenClaw 的前端图形化 AI 开发软件。",
    bestFor: "把前端页面、组件和交互用可视化方式生成与调整。",
    pros: ["图形化友好", "适合前端可视化开发", "与 OpenClaw 关系明确"],
    cons: ["复杂工程能力取决于底层平台", "需要清晰的模板和组件生态"],
  },
  {
    id: "cursor",
    name: "Cursor",
    type: "application",
    galaxy: "编程工具",
    aliases: ["ai ide"],
    x: -200,
    y: 170,
    z: 185,
    mag: 7.3,
    temp: 8500,
    capabilities: ["coding", "agent"],
    summary: "面向代码编辑器场景的 AI 编程工具。",
    bestFor: "工程代码生成、代码库理解、局部重构和开发协作。",
    pros: ["开发者心智强", "代码上下文体验好", "上手路径清晰"],
    cons: ["更偏代码用户", "视觉化搭建不是核心表达"],
  },
  {
    id: "windsurf",
    name: "Windsurf",
    type: "application",
    galaxy: "编程工具",
    aliases: ["codeium"],
    x: -290,
    y: 98,
    z: 275,
    mag: 6.5,
    temp: 7200,
    capabilities: ["coding", "agent"],
    summary: "面向开发者的 AI 编程与代码协作工具。",
    bestFor: "代码编辑、项目理解和 AI 辅助开发流程。",
    pros: ["开发流程贴近 IDE", "协作式编码体验明确", "适合工程用户"],
    cons: ["同类工具差异需通过场景体现", "非开发者门槛较高"],
  },
  {
    id: "v0",
    name: "v0",
    type: "application",
    galaxy: "前端生成",
    aliases: ["vercel", "ui generation"],
    x: 190,
    y: 24,
    z: -110,
    mag: 6.9,
    temp: 7800,
    capabilities: ["coding", "image"],
    summary: "偏 UI 与前端页面生成的 AI 产品形态。",
    bestFor: "快速生成界面原型、组件草稿和前端页面起点。",
    pros: ["界面生成速度快", "适合原型阶段", "前端场景聚焦"],
    cons: ["完整工程落地仍需开发判断", "复杂业务交互需要二次设计"],
  },
  {
    id: "perplexity",
    name: "Perplexity",
    type: "application",
    galaxy: "搜索增强",
    aliases: ["answer engine"],
    x: -485,
    y: 170,
    z: -80,
    mag: 6.9,
    temp: 7000,
    capabilities: ["text", "agent"],
    summary: "强调带来源回答的信息检索型 AI 产品。",
    bestFor: "资料查找、信息核对和研究问题的快速入口。",
    pros: ["来源感强", "适合研究型搜索", "回答结构清晰"],
    cons: ["深度创作不是核心优势", "来源质量仍需用户判断"],
  },
  {
    id: "midjourney",
    name: "Midjourney",
    type: "application",
    galaxy: "图像生成",
    aliases: ["image ai"],
    x: -360,
    y: -55,
    z: 250,
    mag: 7.1,
    temp: 4300,
    capabilities: ["image"],
    summary: "以审美表现和风格化图像生成著称的创作工具。",
    bestFor: "视觉概念、海报、氛围图和艺术风格探索。",
    pros: ["图像美感强", "风格表达突出", "创意探索效率高"],
    cons: ["工作流相对独立", "精确编辑和工程集成需额外工具"],
  },
  {
    id: "llama",
    name: "Llama",
    type: "model",
    galaxy: "Meta",
    aliases: ["meta ai"],
    x: 410,
    y: 55,
    z: 360,
    mag: 7.4,
    temp: 7200,
    capabilities: ["text", "coding"],
    summary: "Meta 推动的开放权重模型家族之一。",
    bestFor: "本地部署、模型微调和开源生态实验。",
    pros: ["社区生态大", "部署方式灵活", "适合二次开发"],
    cons: ["产品级体验需要额外工程", "效果依赖版本和部署方式"],
  },
  {
    id: "langchain",
    name: "LangChain",
    type: "platform",
    galaxy: "Agent 框架",
    aliases: ["agent framework"],
    x: -38,
    y: -205,
    z: 310,
    mag: 6.6,
    temp: 5000,
    capabilities: ["agent", "coding"],
    summary: "构建 LLM 应用、Agent 和工具调用流程的开发平台。",
    bestFor: "RAG、Agent、工具调用和模型应用编排。",
    pros: ["生态成熟", "集成丰富", "开发者认知高"],
    cons: ["抽象层较多", "复杂应用需要架构判断"],
  },
  {
    id: "llamaindex",
    name: "LlamaIndex",
    type: "platform",
    galaxy: "Agent 框架",
    aliases: ["rag"],
    x: 90,
    y: -158,
    z: 390,
    mag: 6.2,
    temp: 5200,
    capabilities: ["agent", "text"],
    summary: "围绕数据连接、检索增强和知识应用的 LLM 平台。",
    bestFor: "文档知识库、RAG 和企业内部数据问答。",
    pros: ["知识连接场景明确", "适合 RAG 项目", "生态插件多"],
    cons: ["最终质量依赖数据治理", "需要配合评测流程"],
  },
  {
    id: "grok",
    name: "Grok",
    type: "model",
    galaxy: "xAI",
    aliases: ["xai"],
    x: 790,
    y: -290,
    z: 520,
    mag: 7.5,
    temp: 9800,
    capabilities: ["text", "coding", "multimodal"],
    summary: "面向实时信息、对话和推理场景的通用模型家族。",
    bestFor: "实时话题、通用问答、代码辅助和开放式探索。",
    pros: ["实时信息入口鲜明", "对话风格直接", "覆盖通用任务"],
    cons: ["事实仍需交叉核验", "不同入口体验有差异"],
  },
  {
    id: "mistral",
    name: "Mistral",
    type: "model",
    galaxy: "Mistral AI",
    aliases: ["mixtral", "le chat"],
    x: 860,
    y: 120,
    z: -220,
    mag: 7.2,
    temp: 8700,
    capabilities: ["text", "coding"],
    summary: "欧洲 AI 团队构建的通用与开放模型家族。",
    bestFor: "开放模型部署、企业实验和开发者工作流。",
    pros: ["开放生态友好", "模型选择灵活", "适合工程集成"],
    cons: ["产品入口相对分散", "版本选择需要判断"],
  },
  {
    id: "glm",
    name: "GLM",
    type: "model",
    galaxy: "智谱",
    aliases: ["chatglm", "zhipu"],
    x: -800,
    y: 260,
    z: 520,
    mag: 7.0,
    temp: 7600,
    capabilities: ["text", "coding", "multimodal"],
    summary: "覆盖中文对话、推理和开发者 API 场景的模型家族。",
    bestFor: "中文问答、知识工作和企业 API 集成。",
    pros: ["中文体验自然", "开发接口完整", "场景覆盖逐步扩展"],
    cons: ["版本迭代较快", "复杂任务仍需评测"],
  },
  {
    id: "runway",
    name: "Runway",
    type: "application",
    galaxy: "视频生成",
    aliases: ["gen video", "creative ai"],
    x: -640,
    y: -350,
    z: 720,
    mag: 7.0,
    temp: 4600,
    capabilities: ["video", "image"],
    summary: "面向创意团队的视频生成、编辑和视觉实验平台。",
    bestFor: "分镜探索、短片素材、视觉特效和广告概念。",
    pros: ["视频创作入口成熟", "视觉工具链完整", "适合快速试错"],
    cons: ["精确镜头控制仍有限", "生产流程需要人工整理"],
  },
  {
    id: "comfyui",
    name: "ComfyUI",
    type: "application",
    galaxy: "生成工作流",
    aliases: ["stable diffusion", "node workflow"],
    x: 620,
    y: -280,
    z: 740,
    mag: 6.6,
    temp: 5000,
    capabilities: ["image", "video", "coding"],
    summary: "以节点工作流组织图像与视频生成的创作工具。",
    bestFor: "扩散模型编排、可复用工作流和本地生成实验。",
    pros: ["流程可视化", "插件生态丰富", "控制粒度高"],
    cons: ["学习曲线较陡", "工作流维护成本高"],
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    type: "application",
    galaxy: "声音生成",
    aliases: ["voice ai", "speech"],
    x: -920,
    y: -20,
    z: -420,
    mag: 6.8,
    temp: 4200,
    capabilities: ["text", "multimodal"],
    summary: "专注语音生成、配音和声音内容工作流的 AI 应用。",
    bestFor: "配音、播客、角色声音和多语言音频内容。",
    pros: ["声音表现力强", "创作入口清晰", "适合内容生产"],
    cons: ["声音版权需要重视", "复杂制作仍需后期工具"],
  },
  {
    id: "replit",
    name: "Replit",
    type: "application",
    galaxy: "开发协作",
    aliases: ["replit agent", "cloud ide"],
    x: -530,
    y: 350,
    z: -520,
    mag: 6.5,
    temp: 8400,
    capabilities: ["coding", "agent"],
    summary: "把浏览器开发环境、协作和 Agent 编程结合起来的产品。",
    bestFor: "快速原型、轻量应用和从想法到部署的尝试。",
    pros: ["上手门槛低", "开发与部署连贯", "适合快速验证"],
    cons: ["大型工程需要迁移", "复杂架构仍需人工把控"],
  },
  {
    id: "lovable",
    name: "Lovable",
    type: "application",
    galaxy: "前端生成",
    aliases: ["app builder", "prompt to app"],
    x: 300,
    y: 520,
    z: -470,
    mag: 6.4,
    temp: 7900,
    capabilities: ["coding", "agent"],
    summary: "通过自然语言快速生成应用原型和产品界面的开发工具。",
    bestFor: "产品概念、界面原型和早期全栈验证。",
    pros: ["从描述到界面很快", "适合产品探索", "交互反馈直接"],
    cons: ["生产级工程仍需整理", "复杂需求需要分步约束"],
  },
  {
    id: "ollama",
    name: "Ollama",
    type: "platform",
    galaxy: "本地模型",
    aliases: ["local llm", "llama runner"],
    x: 430,
    y: -520,
    z: 260,
    mag: 6.9,
    temp: 4800,
    capabilities: ["coding", "agent"],
    summary: "让开发者更容易在本地运行和管理开放模型的工具平台。",
    bestFor: "本地推理、隐私敏感任务和模型实验。",
    pros: ["本地运行简单", "适合快速试验", "开发者工具链清晰"],
    cons: ["性能受本地硬件影响", "模型能力依赖具体权重"],
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    type: "platform",
    galaxy: "开放生态",
    aliases: ["hf", "model hub"],
    x: 1000,
    y: 160,
    z: 740,
    mag: 7.2,
    temp: 5600,
    capabilities: ["coding", "multimodal", "agent"],
    summary: "连接模型、数据集、推理服务和开源社区的 AI 平台。",
    bestFor: "寻找模型、数据集实验和开源 AI 工程。",
    pros: ["生态覆盖广", "开放资源集中", "适合研究与工程衔接"],
    cons: ["资源质量差异大", "选择和部署需要经验"],
  },
  {
    id: "n8n",
    name: "n8n",
    type: "platform",
    galaxy: "自动化编排",
    aliases: ["workflow automation", "agent workflow"],
    x: -850,
    y: 460,
    z: 160,
    mag: 6.6,
    temp: 5100,
    capabilities: ["agent", "coding"],
    summary: "用可视化工作流连接模型、工具和业务系统的自动化平台。",
    bestFor: "Agent 流程、业务自动化和多服务连接。",
    pros: ["连接器丰富", "流程可视化", "适合自动化落地"],
    cons: ["复杂流程需要治理", "稳定性依赖外部服务"],
  },
  {
    id: "microsoft-copilot",
    name: "Microsoft Copilot",
    type: "application",
    galaxy: "Microsoft",
    aliases: ["copilot", "microsoft ai"],
    x: -720,
    y: -500,
    z: 280,
    mag: 7.8,
    temp: 8500,
    capabilities: ["text", "coding", "image", "multimodal"],
    summary: "嵌入 Microsoft 生产力与搜索生态的通用 AI 助手。",
    bestFor: "办公协作、信息整理、搜索问答和日常生产力。",
    pros: ["办公生态连接紧密", "入口覆盖面广", "适合日常任务"],
    cons: ["不同入口能力有差异", "部分能力依赖订阅与地区"],
  },
  {
    id: "github-copilot",
    name: "GitHub Copilot",
    type: "application",
    galaxy: "GitHub",
    aliases: ["copilot coding", "github ai"],
    x: -510,
    y: 75,
    z: 670,
    mag: 7.9,
    temp: 8800,
    capabilities: ["coding", "agent"],
    summary: "面向软件开发流程的 AI 编程助手，连接编辑器与代码仓库。",
    bestFor: "代码补全、代码解释、测试生成和开发协作。",
    pros: ["开发者覆盖面广", "编辑器集成成熟", "贴近真实代码上下文"],
    cons: ["输出仍需审查", "复杂架构需要人工判断"],
  },
  {
    id: "meta-ai",
    name: "Meta AI",
    type: "application",
    galaxy: "Meta",
    aliases: ["meta assistant", "facebook ai"],
    x: 930,
    y: -130,
    z: 250,
    mag: 7.7,
    temp: 8200,
    capabilities: ["text", "image", "multimodal"],
    summary: "连接 Meta 社交产品与 Llama 生态的通用 AI 助手。",
    bestFor: "日常问答、内容创作、图像生成和社交场景辅助。",
    pros: ["社交入口自然", "Llama 生态连接", "适合轻量日常使用"],
    cons: ["不同地区开放能力不同", "专业工作流仍需外部工具"],
  },
  {
    id: "poe",
    name: "Poe",
    type: "application",
    galaxy: "Quora",
    aliases: ["multi model chat", "quora ai"],
    x: -1120,
    y: 90,
    z: 650,
    mag: 7.0,
    temp: 6900,
    capabilities: ["text", "image", "coding"],
    summary: "聚合多家模型与用户自定义机器人的 AI 对话平台。",
    bestFor: "模型横向体验、机器人探索和轻量创作。",
    pros: ["模型入口集中", "切换体验直接", "社区机器人丰富"],
    cons: ["不同模型额度不同", "深度工作流需要自行组织"],
  },
  {
    id: "character-ai",
    name: "Character.AI",
    type: "application",
    galaxy: "Character.AI",
    aliases: ["character ai", "ai characters"],
    x: -980,
    y: -240,
    z: -360,
    mag: 7.1,
    temp: 6100,
    capabilities: ["text", "agent"],
    summary: "围绕角色人格与连续对话体验构建的消费级 AI 应用。",
    bestFor: "角色扮演、陪伴式对话和互动故事。",
    pros: ["角色体验鲜明", "社区内容活跃", "上手门槛低"],
    cons: ["事实可靠性不是核心目标", "复杂生产力任务有限"],
  },
  {
    id: "notion-ai",
    name: "Notion AI",
    type: "application",
    galaxy: "Notion",
    aliases: ["notion assistant", "workspace ai"],
    x: -650,
    y: 430,
    z: 180,
    mag: 6.9,
    temp: 7200,
    capabilities: ["text", "agent"],
    summary: "嵌入工作区与知识库的写作、总结和检索助手。",
    bestFor: "会议纪要、知识整理、项目文档和团队协作。",
    pros: ["工作区上下文自然", "文档体验统一", "适合团队知识管理"],
    cons: ["能力依赖工作区结构", "专业推理仍需更强模型"],
  },
  {
    id: "canva-ai",
    name: "Canva AI",
    type: "application",
    galaxy: "Canva",
    aliases: ["magic studio", "canva magic"],
    x: 720,
    y: 430,
    z: -360,
    mag: 7.2,
    temp: 7600,
    capabilities: ["image", "text", "multimodal"],
    summary: "把生成式 AI 融入大众设计、模板和内容生产的创作套件。",
    bestFor: "海报、演示文稿、社交内容和品牌视觉草稿。",
    pros: ["设计入口普及", "模板与生成结合", "适合非专业用户"],
    cons: ["精细控制不如专业工具", "复杂品牌系统需要人工调整"],
  },
  {
    id: "capcut",
    name: "CapCut",
    type: "application",
    galaxy: "ByteDance",
    aliases: ["剪映", "video editor ai"],
    x: 880,
    y: -420,
    z: 500,
    mag: 7.5,
    temp: 5700,
    capabilities: ["video", "image", "text"],
    summary: "面向大众短视频创作的剪辑与生成式内容工具。",
    bestFor: "短视频剪辑、字幕、配乐和社交内容制作。",
    pros: ["移动端使用普及", "短视频流程完整", "模板和自动化功能丰富"],
    cons: ["专业后期控制有限", "内容风格容易趋同"],
  },
  {
    id: "google-ai-studio",
    name: "Google AI Studio",
    type: "platform",
    galaxy: "Google",
    aliases: ["ai studio", "gemini studio"],
    x: 980,
    y: 280,
    z: -120,
    mag: 7.3,
    temp: 9000,
    capabilities: ["coding", "multimodal", "text"],
    summary: "用于试验 Gemini 能力、提示词和 API 原型的开发平台。",
    bestFor: "模型试用、提示词实验和轻量 API 原型。",
    pros: ["上手速度快", "多模态实验直接", "连接 Google 模型生态"],
    cons: ["生产级治理需要迁移", "平台能力持续变化"],
  },
  {
    id: "vertex-ai",
    name: "Vertex AI",
    type: "platform",
    galaxy: "Google Cloud",
    aliases: ["google cloud ai", "gemini api"],
    x: 1180,
    y: -370,
    z: -20,
    mag: 7.0,
    temp: 8600,
    capabilities: ["coding", "multimodal", "agent"],
    summary: "面向企业部署、评测和治理的 Google Cloud AI 平台。",
    bestFor: "企业应用、模型部署、评测和数据连接。",
    pros: ["云基础设施完整", "企业治理能力强", "模型与数据服务集中"],
    cons: ["学习和配置成本较高", "更适合已有云团队"],
  },
  {
    id: "azure-ai",
    name: "Azure AI",
    type: "platform",
    galaxy: "Microsoft Azure",
    aliases: ["azure openai", "microsoft azure ai"],
    x: -1240,
    y: 310,
    z: -120,
    mag: 7.1,
    temp: 8400,
    capabilities: ["coding", "multimodal", "agent"],
    summary: "把模型、数据、搜索和企业治理连接起来的云端 AI 平台。",
    bestFor: "企业应用、私有数据接入和生产级 AI 服务。",
    pros: ["企业集成成熟", "安全治理选项丰富", "服务组合完整"],
    cons: ["配置路径较多", "成本需要持续治理"],
  },
  {
    id: "amazon-bedrock",
    name: "Amazon Bedrock",
    type: "platform",
    galaxy: "AWS",
    aliases: ["aws ai", "foundation models"],
    x: 1200,
    y: 470,
    z: 380,
    mag: 7.0,
    temp: 7900,
    capabilities: ["coding", "multimodal", "agent"],
    summary: "在 AWS 中调用、评测和编排多家基础模型的企业平台。",
    bestFor: "企业级模型接入、Agent 编排和云端生产部署。",
    pros: ["模型选择范围广", "AWS 服务连接深入", "企业部署路径清晰"],
    cons: ["云配置复杂度较高", "不同模型体验存在差异"],
  },
  {
    id: "firefly",
    name: "Adobe Firefly",
    type: "application",
    galaxy: "Adobe",
    aliases: ["adobe ai", "creative cloud ai"],
    x: -930,
    y: -520,
    z: 820,
    mag: 7.0,
    temp: 4700,
    capabilities: ["image", "video", "text"],
    summary: "面向商业创意流程并融入 Adobe 工作流的生成式内容工具。",
    bestFor: "图像编辑、设计草稿、素材延展和品牌内容制作。",
    pros: ["创意软件连接紧密", "编辑工作流完整", "适合商业设计流程"],
    cons: ["高级创作仍需人工把控", "能力与订阅生态绑定"],
  },
  {
    id: "suno",
    name: "Suno",
    type: "application",
    galaxy: "音乐生成",
    aliases: ["music ai", "song generator"],
    x: -1200,
    y: -150,
    z: 900,
    mag: 6.9,
    temp: 4300,
    capabilities: ["text", "multimodal"],
    summary: "从文字描述生成歌曲、演唱和编曲草稿的创作应用。",
    bestFor: "音乐灵感、短片配乐和歌曲小样制作。",
    pros: ["创作反馈速度快", "适合灵感探索", "音乐入口直观"],
    cons: ["成品仍需后期制作", "版权和商用边界需要确认"],
  },
  {
    id: "stable-diffusion",
    name: "Stable Diffusion",
    type: "model",
    galaxy: "Stability AI",
    aliases: ["sdxl", "stable diffusion xl"],
    x: 760,
    y: -570,
    z: 620,
    mag: 7.3,
    temp: 4600,
    capabilities: ["image", "video", "coding"],
    summary: "推动本地化与可定制图像生成生态的开放模型家族。",
    bestFor: "本地图像生成、工作流定制和模型实验。",
    pros: ["生态与插件丰富", "部署方式灵活", "可定制程度高"],
    cons: ["配置学习成本较高", "输出质量依赖工作流和模型版本"],
  },
  {
    id: "openai-o3",
    name: "OpenAI o3",
    type: "model",
    galaxy: "OpenAI",
    aliases: ["o3", "openai reasoning"],
    x: -560,
    y: -120,
    z: -330,
    mag: 7.8,
    temp: 9500,
    capabilities: ["text", "coding", "agent"],
    summary: "OpenAI 推理模型，通过强化学习和思维链实现复杂逻辑任务的突破性表现。",
    bestFor: "数学竞赛、编程竞赛、科学研究等需要深度推理的场景。",
    pros: ["推理能力顶尖", "数学/编程表现极强", "OpenAI 生态接入"],
    cons: ["速度较慢", "成本较高", "通用对话非最强"],
  },
  {
    id: "manus",
    name: "Manus",
    type: "agent",
    galaxy: "Manus AI",
    aliases: ["manus ai", "通用 agent"],
    x: 540,
    y: 480,
    z: -420,
    mag: 7.6,
    temp: 8200,
    capabilities: ["agent", "coding", "text"],
    summary: "2025年爆火的通用 AI Agent，能自主完成多步骤复杂任务。",
    bestFor: "自动化办公、研究报告撰写、多步骤任务编排。",
    pros: ["任务自主性强", "多步骤规划", "结果交付完整"],
    cons: ["任务耗时较长", "复杂场景仍需人工把关"],
  },
  {
    id: "veo",
    name: "Veo",
    type: "video",
    galaxy: "Google",
    aliases: ["google veo", "veo 2"],
    x: -840,
    y: -280,
    z: 720,
    mag: 7.4,
    temp: 5200,
    capabilities: ["video", "multimodal"],
    summary: "Google DeepMind 推出的视频生成模型，画质和一致性行业领先。",
    bestFor: "高质量视频生成、电影级画面和广告创意制作。",
    pros: ["画质出色", "运动一致性佳", "Google 生态整合"],
    cons: ["可用范围受限", "生成速度待提升"],
  },
  {
    id: "ideogram",
    name: "Ideogram",
    type: "image",
    galaxy: "Ideogram AI",
    aliases: ["ideogram 3"],
    x: 480,
    y: 520,
    z: 580,
    mag: 7.1,
    temp: 6800,
    capabilities: ["image", "text"],
    summary: "以精准文字渲染著称的图像生成模型，logo和设计场景表现出众。",
    bestFor: "LOGO 设计、海报、带文字的视觉内容和品牌设计。",
    pros: ["文字渲染精准", "设计感强", "专业场景适配"],
    cons: ["写实能力弱于竞品", "视频不支持"],
  },
  {
    id: "jimeng",
    name: "即梦",
    type: "video",
    galaxy: "字节跳动",
    aliases: ["jimeng", "dreamina", "seedance"],
    x: -300,
    y: 280,
    z: -550,
    mag: 7.5,
    temp: 5000,
    capabilities: ["video", "image", "multimodal"],
    summary: "字节跳动推出的视频与图像生成平台，深度整合抖音创作者生态。",
    bestFor: "短视频创作、社交媒体图像和视频广告生成。",
    pros: ["抖音生态入口", "中文创作友好", "视频生成成熟"],
    cons: ["海外知名度有限", "API 生态待扩展"],
  },
  {
    id: "yuanbao",
    name: "元宝",
    type: "application",
    galaxy: "腾讯",
    aliases: ["yuanbao", "tencent ai"],
    x: 720,
    y: -200,
    z: -140,
    mag: 7.4,
    temp: 7800,
    capabilities: ["text", "multimodal", "agent"],
    summary: "腾讯 AI 助手，深度嵌入微信和 QQ 生态，用户量巨大。",
    bestFor: "日常对话、微信场景 AI 辅助、社交内容生成。",
    pros: ["微信用户基础庞大", "腾讯生态融合深", "中文体验自然"],
    cons: ["开放程度有限", "独立产品影响力待提升"],
  },
  {
    id: "kling",
    name: "可灵",
    type: "video",
    galaxy: "快手",
    aliases: ["kling", "kling ai", "kling 2"],
    x: -540,
    y: -400,
    z: -310,
    mag: 7.6,
    temp: 5100,
    capabilities: ["video", "image", "multimodal"],
    summary: "快手推出的视频生成模型，以高画质和精准动作控制见长。",
    bestFor: "高质量视频创作、动作场景生成和广告视频制作。",
    pros: ["动作控制精准", "画质国内领先", "创意功能丰富"],
    cons: ["生成速度可优化", "海外分发有限"],
  },
  {
    id: "qwen-coder",
    name: "Qwen-Coder",
    type: "coding",
    galaxy: "阿里巴巴",
    aliases: ["qwen coder", "code qwen"],
    x: 160,
    y: -480,
    z: 450,
    mag: 7.3,
    temp: 8600,
    capabilities: ["coding", "text"],
    summary: "阿里通义千问的代码专精模型，在编程任务上表现突出。",
    bestFor: "代码生成、开源项目开发和编程辅助。",
    pros: ["代码质量高", "开源友好", "中文编程适配好"],
    cons: ["通用对话略弱", "多模态不覆盖"],
  },
  {
    id: "autogpt",
    name: "AutoGPT",
    type: "agent",
    galaxy: "AutoGPT",
    aliases: ["auto gpt"],
    x: 740,
    y: 280,
    z: 560,
    mag: 7.0,
    temp: 8100,
    capabilities: ["agent", "coding", "text"],
    summary: "开源 AI Agent 先驱，推动自主任务执行和工具调用范式。",
    bestFor: "自动化研究、自主任务执行和 Agent 原型。",
    pros: ["开源 Agent 先驱", "社区活跃", "工具调用成熟"],
    cons: ["稳定性待提升", "商业落地探索中"],
  },
  {
    id: "spark",
    name: "星火",
    type: "model",
    galaxy: "科大讯飞",
    aliases: ["xinghuo", "iflytek", "spark"],
    x: 180,
    y: 530,
    z: 420,
    mag: 7.3,
    temp: 7400,
    capabilities: ["text", "multimodal", "coding", "speech"],
    summary: "科大讯飞旗舰中文模型，语音和文本多模态能力突出。",
    bestFor: "语音交互、中文问答和教育场景 AI 辅助。",
    pros: ["语音能力行业领先", "中文教育场景强", "硬件集成广"],
    cons: ["国际影响力有限", "通用推理待加强"],
  },
  {
    id: "zidong",
    name: "紫东太初",
    type: "multimodal",
    galaxy: "中国科学院",
    aliases: ["zidong taichu"],
    x: -180,
    y: -550,
    z: -290,
    mag: 6.8,
    temp: 7200,
    capabilities: ["multimodal", "image", "text", "video"],
    summary: "中科院研发的多模态大模型，主打科学研究和跨模态理解。",
    bestFor: "科学研究、遥感影像分析和多模态理解。",
    pros: ["学术背景深厚", "多模态能力全面", "科研场景适配"],
    cons: ["消费端认知度低", "商业化路径尚待明确"],
  },
  {
    id: "step2",
    name: "Step-2",
    type: "model",
    galaxy: "阶跃星辰",
    aliases: ["step-2", "stepfun"],
    x: -700,
    y: 480,
    z: -380,
    mag: 7.1,
    temp: 7600,
    capabilities: ["text", "coding", "multimodal"],
    summary: "阶跃星辰推出的旗舰模型，融资规模国产最大之一。",
    bestFor: "中文知识问答、行业应用和编程任务。",
    pros: ["融资实力强", "技术迭代快", "多模态覆盖"],
    cons: ["品牌知名度待提升", "生态建设初期"],
  },
  {
    id: "seedream",
    name: "Seedream",
    type: "image",
    galaxy: "字节跳动",
    aliases: ["seedream", "bytedance image"],
    x: 560,
    y: -80,
    z: 640,
    mag: 7.2,
    temp: 6900,
    capabilities: ["image"],
    summary: "字节跳动的图像生成模型，专注高质量视觉内容创作。",
    bestFor: "广告素材生成、社交媒体图像和视觉设计。",
    pros: ["图像质量高", "字节生态支持", "商业化清晰"],
    cons: ["品牌独立度待提升", "与即梦定位有重叠"],
  },
  {
    id: "flux",
    name: "Flux",
    type: "image",
    galaxy: "Black Forest Labs",
    aliases: ["flux pro", "flux dev"],
    x: 880,
    y: -180,
    z: -550,
    mag: 7.5,
    temp: 6600,
    capabilities: ["image"],
    summary: "Stable Diffusion 原班人马打造的开源图像生成模型。",
    bestFor: "本地图像生成、专业摄影和艺术创作。",
    pros: ["开源最强", "生成质量极高", "社区活跃"],
    cons: ["推理资源要求高", "商用条款需关注"],
  },
  {
    id: "recraft",
    name: "Recraft V3",
    type: "image",
    galaxy: "Recraft",
    aliases: ["recraft", "recraft v3"],
    x: -900,
    y: 300,
    z: 560,
    mag: 6.9,
    temp: 7000,
    capabilities: ["image", "coding"],
    summary: "专注矢量图和设计领域的 AI 图像生成工具，设计师首选的矢量生成平台。",
    bestFor: "矢量图设计、品牌视觉和 UI 素材生成。",
    pros: ["矢量图生成独特", "设计行业认可", "输出可直接编辑"],
    cons: ["写实图像非强项", "应用场景较垂直"],
  },
  {
    id: "notebooklm",
    name: "NotebookLM",
    type: "application",
    galaxy: "Google",
    aliases: ["notebook lm", "notebooklm"],
    x: -580,
    y: 420,
    z: -460,
    mag: 7.3,
    temp: 7400,
    capabilities: ["text", "multimodal"],
    summary: "Google AI 笔记工具，可从文档生成播客式对话摘要，现象级爆火。",
    bestFor: "学习笔记、文档理解和音频摘要生成。",
    pros: ["播客生成创新", "文档理解深入", "学习场景强大"],
    cons: ["功能场景较集中", "更新迭代靠 Google"],
  },
  {
    id: "pi",
    name: "Pi",
    type: "application",
    galaxy: "Inflection AI",
    aliases: ["pi ai", "personal ai"],
    x: 420,
    y: -380,
    z: -480,
    mag: 7.0,
    temp: 7000,
    capabilities: ["text", "agent"],
    summary: "Inflection AI 的个人助手，以同理心和对话深度著称。",
    bestFor: "情感陪伴、深度对话和个人心理健康支持。",
    pros: ["情商极高", "对话有温度", "陪伴感强"],
    cons: ["功能范围窄", "企业场景不适用"],
  },
  {
    id: "cogvideox",
    name: "CogVideoX",
    type: "video",
    galaxy: "智谱",
    aliases: ["cogvideo", "cogvideox"],
    x: -200,
    y: -220,
    z: -570,
    mag: 7.0,
    temp: 5000,
    capabilities: ["video"],
    summary: "智谱推出的开源视频生成模型，中文视频生态的重要参与者。",
    bestFor: "开源视频生成实验、学术研究和中文视频创作。",
    pros: ["开源可部署", "中文理解好", "学术友好"],
    cons: ["视频质量待提升", "时长限制明显"],
  },
  {
    id: "pixverse",
    name: "PixVerse",
    type: "video",
    galaxy: "PixVerse",
    aliases: ["pixverse ai"],
    x: 860,
    y: 200,
    z: 520,
    mag: 6.9,
    temp: 5300,
    capabilities: ["video", "image"],
    summary: "国产视频生成出海明星，在海外市场获得大量用户。",
    bestFor: "社交媒体视频创作、短视频出海和动画生成。",
    pros: ["出海成绩亮眼", "用户增长快", "动画风格多样"],
    cons: ["长视频能力有限", "品牌认知仍需巩固"],
  },
  {
    id: "hailuo-ai",
    name: "海螺 AI",
    type: "application",
    galaxy: "MiniMax",
    aliases: ["hailuo app", "minimax app"],
    x: -360,
    y: -500,
    z: -140,
    mag: 7.2,
    temp: 7400,
    capabilities: ["text", "video", "multimodal"],
    summary: "MiniMax 推出的多模态 AI 助手应用，视频生成和对话一体化。",
    bestFor: "视频创作、日常对话和创意内容生成。",
    pros: ["多模态一体", "视频能力突出", "出海增长迅速"],
    cons: ["国内竞争激烈", "差异化待强化"],
  },
  {
    id: "vidu",
    name: "Vidu",
    type: "video",
    galaxy: "生数科技",
    aliases: ["vidu", "shengshu"],
    x: 40,
    y: 170,
    z: -620,
    mag: 7.1,
    temp: 5200,
    capabilities: ["video"],
    summary: "生数科技推出的视频生成模型，国产视频赛道重要选手。",
    bestFor: "视频内容创作、广告制作和短片生成。",
    pros: ["国内视频赛道领先", "技术积累扎实", "学术团队背景"],
    cons: ["消费市场认知有限", "需持续迭代"],
  },
  {
    id: "wan2",
    name: "Wan2.1",
    type: "video",
    galaxy: "阿里巴巴",
    aliases: ["wan", "wan2.1", "wanx"],
    x: -720,
    y: 180,
    z: 330,
    mag: 7.2,
    temp: 5300,
    capabilities: ["video", "image"],
    summary: "阿里推出的视频与图像生成模型，开源且能力全面。",
    bestFor: "视频生成、图像创作和开源 AI 实验。",
    pros: ["开源可部署", "阿里生态支持", "图像视频通吃"],
    cons: ["社区生态仍在早期", "与通义家族品牌区隔模糊"],
  },
  {
    id: "luma",
    name: "Luma",
    type: "video",
    galaxy: "Luma Labs",
    aliases: ["luma ai", "dream machine"],
    x: 380,
    y: 420,
    z: 630,
    mag: 7.0,
    temp: 5400,
    capabilities: ["video", "image"],
    summary: "Luma Labs 推出的视频生成产品，在海外创意社区拥有大量用户。",
    bestFor: "创意视频生成、3D 场景重建和视觉探索。",
    pros: ["创意社区活跃", "3D 能力独特", "新功能推出快"],
    cons: ["稳定性有时不足", "企业级应用有限"],
  },
  {
    id: "mochi",
    name: "Mochi 1",
    type: "video",
    galaxy: "Genmo",
    aliases: ["mochi", "mochi 1"],
    x: -840,
    y: -560,
    z: 420,
    mag: 6.6,
    temp: 5100,
    capabilities: ["video"],
    summary: "Genmo 推出的开源视频生成模型，在运动质量和平滑度上表现突出。",
    bestFor: "开源视频生成实验、学术研究和高质量视频创作。",
    pros: ["运动平滑度佳", "开源可部署", "学术关注度高"],
    cons: ["知名度有限", "生态仍在建设"],
  },
  {
    id: "mureka",
    name: "Mureka",
    type: "audio",
    galaxy: "昆仑万维",
    aliases: ["mureka ai", "sky music"],
    x: 1020,
    y: 380,
    z: 850,
    mag: 6.8,
    temp: 4600,
    capabilities: ["text", "multimodal"],
    summary: "昆仑万维推出的 AI 音乐生成产品，面向全球音乐创作市场。",
    bestFor: "音乐创作、配乐生成和歌曲制作。",
    pros: ["全球化定位", "音乐风格多样", "昆仑生态支持"],
    cons: ["品牌认知度待提升", "竞品差距明显"],
  },
  {
    id: "musicgen",
    name: "MusicGen",
    type: "audio",
    galaxy: "Meta",
    aliases: ["musicgen", "meta music"],
    x: 840,
    y: -520,
    z: 780,
    mag: 6.9,
    temp: 4500,
    capabilities: ["text", "multimodal"],
    summary: "Meta 推出的开源音乐生成模型，可基于文本描述生成多样化音频。",
    bestFor: "音乐灵感创作、背景配乐和音频实验。",
    pros: ["开源高质量", "Meta 生态支持", "研究者友好"],
    cons: ["消费端产品缺失", "商用授权需确认"],
  },
  {
    id: "whee",
    name: "WHEE",
    type: "image",
    galaxy: "美图",
    aliases: ["whee", "meitu ai"],
    x: -520,
    y: 560,
    z: 360,
    mag: 6.7,
    temp: 6900,
    capabilities: ["image"],
    summary: "美图推出的 AI 图像生成和编辑平台，深耕人像和视觉美学。",
    bestFor: "人像美化、视觉设计和社交媒体内容生成。",
    pros: ["美颜人像专业", "美图生态入口", "亚洲审美优化"],
    cons: ["国际市场影响有限", "风格偏特定审美"],
  },
  {
    id: "trellis",
    name: "TRELLIS",
    type: "model",
    galaxy: "微软",
    aliases: ["trellis 3d", "microsoft 3d"],
    x: -460,
    y: -160,
    z: -500,
    mag: 6.8,
    temp: 8800,
    capabilities: ["multimodal", "coding"],
    summary: "微软推出的 3D 生成和理解模型，在空间智能方向有独特积累。",
    bestFor: "3D 资产生成、空间理解和 AR/VR 内容创作。",
    pros: ["3D 生成独特", "微软研究实力", "空间理解前沿"],
    cons: ["消费端落地有限", "场景较垂直"],
  },
  {
    id: "pixeldance",
    name: "PixelDance",
    type: "video",
    galaxy: "字节跳动",
    aliases: ["pixeldance", "bytedance video"],
    x: 220,
    y: 570,
    z: -510,
    mag: 7.2,
    temp: 5300,
    capabilities: ["video", "image"],
    summary: "字节跳动视频生成模型，在动作流畅度和画面一致性方面表现出色。",
    bestFor: "舞蹈视频生成、动作场景和高质量视频创作。",
    pros: ["动作流畅度好", "字节生态加持", "生成速度快"],
    cons: ["与其他字节系品牌区分待理清"],
  },
];

const relations: Relation[] = [
  { source: "clawx", target: "openclaw", type: "built_on" },
  { source: "clawx", target: "cursor", type: "competes_with" },
  { source: "clawx", target: "v0", type: "similar_to" },
  { source: "cursor", target: "windsurf", type: "competes_with" },
  { source: "sora", target: "chatgpt", type: "owned_by" },
  { source: "chatgpt", target: "claude", type: "competes_with" },
  { source: "chatgpt", target: "gemini", type: "competes_with" },
  { source: "deepseek", target: "qwen", type: "similar_to" },
  { source: "kimi", target: "claude", type: "similar_to" },
  { source: "perplexity", target: "chatgpt", type: "competes_with" },
  { source: "llama", target: "qwen", type: "similar_to" },
  { source: "langchain", target: "llamaindex", type: "similar_to" },
  { source: "langchain", target: "openclaw", type: "integrates_with" },
  { source: "grok", target: "chatgpt", type: "competes_with" },
  { source: "mistral", target: "llama", type: "similar_to" },
  { source: "glm", target: "qwen", type: "similar_to" },
  { source: "runway", target: "sora", type: "competes_with" },
  { source: "comfyui", target: "midjourney", type: "similar_to" },
  { source: "replit", target: "cursor", type: "competes_with" },
  { source: "lovable", target: "v0", type: "similar_to" },
  { source: "ollama", target: "llama", type: "integrates_with" },
  { source: "huggingface", target: "llama", type: "integrates_with" },
  { source: "n8n", target: "openclaw", type: "integrates_with" },
  { source: "microsoft-copilot", target: "chatgpt", type: "competes_with" },
  { source: "github-copilot", target: "cursor", type: "competes_with" },
  { source: "github-copilot", target: "microsoft-copilot", type: "owned_by" },
  { source: "meta-ai", target: "llama", type: "integrates_with" },
  { source: "poe", target: "claude", type: "integrates_with" },
  { source: "poe", target: "chatgpt", type: "integrates_with" },
  { source: "character-ai", target: "claude", type: "similar_to" },
  { source: "notion-ai", target: "chatgpt", type: "integrates_with" },
  { source: "canva-ai", target: "midjourney", type: "competes_with" },
  { source: "capcut", target: "doubao", type: "owned_by" },
  { source: "google-ai-studio", target: "gemini", type: "integrates_with" },
  { source: "vertex-ai", target: "gemini", type: "owned_by" },
  { source: "azure-ai", target: "chatgpt", type: "integrates_with" },
  { source: "amazon-bedrock", target: "claude", type: "integrates_with" },
  { source: "amazon-bedrock", target: "llama", type: "integrates_with" },
  { source: "firefly", target: "midjourney", type: "competes_with" },
  { source: "suno", target: "chatgpt", type: "similar_to" },
  { source: "stable-diffusion", target: "comfyui", type: "integrates_with" },
  { source: "stable-diffusion", target: "huggingface", type: "integrates_with" },
  // 视频
  { source: "veo", target: "sora", type: "competes_with" },
  { source: "veo", target: "gemini", type: "owned_by" },
  { source: "jimeng", target: "doubao", type: "owned_by" },
  { source: "jimeng", target: "sora", type: "competes_with" },
  { source: "jimeng", target: "kling", type: "competes_with" },
  { source: "kling", target: "sora", type: "competes_with" },
  { source: "kling", target: "luma", type: "competes_with" },
  { source: "cogvideox", target: "wan2", type: "similar_to" },
  { source: "cogvideox", target: "glm", type: "owned_by" },
  { source: "cogvideox", target: "kling", type: "competes_with" },
  { source: "pixverse", target: "hailuo-ai", type: "competes_with" },
  { source: "vidu", target: "sora", type: "competes_with" },
  { source: "vidu", target: "kling", type: "competes_with" },
  { source: "wan2", target: "qwen", type: "owned_by" },
  { source: "wan2", target: "cogvideox", type: "similar_to" },
  { source: "wan2", target: "sora", type: "competes_with" },
  { source: "luma", target: "sora", type: "competes_with" },
  { source: "luma", target: "runway", type: "competes_with" },
  { source: "mochi", target: "luma", type: "similar_to" },
  { source: "pixeldance", target: "doubao", type: "owned_by" },
  { source: "pixeldance", target: "kling", type: "competes_with" },
  // 音频
  { source: "elevenlabs", target: "suno", type: "competes_with" },
  { source: "mureka", target: "suno", type: "competes_with" },
  { source: "mureka", target: "suno", type: "similar_to" },
  { source: "musicgen", target: "llama", type: "owned_by" },
  { source: "musicgen", target: "suno", type: "similar_to" },
  // 图像
  { source: "ideogram", target: "midjourney", type: "competes_with" },
  { source: "ideogram", target: "firefly", type: "competes_with" },
  { source: "flux", target: "stable-diffusion", type: "similar_to" },
  { source: "flux", target: "comfyui", type: "integrates_with" },
  { source: "seedream", target: "doubao", type: "owned_by" },
  { source: "seedream", target: "flux", type: "competes_with" },
  { source: "seedream", target: "midjourney", type: "competes_with" },
  { source: "recraft", target: "canva-ai", type: "competes_with" },
  { source: "whee", target: "recraft", type: "competes_with" },
  { source: "whee", target: "canva-ai", type: "similar_to" },
  // 模型
  { source: "openai-o3", target: "chatgpt", type: "owned_by" },
  { source: "openai-o3", target: "claude", type: "competes_with" },
  { source: "openai-o3", target: "deepseek", type: "similar_to" },
  { source: "spark", target: "qwen", type: "similar_to" },
  { source: "spark", target: "glm", type: "competes_with" },
  { source: "zidong", target: "glm", type: "similar_to" },
  { source: "zidong", target: "step2", type: "competes_with" },
  { source: "step2", target: "qwen", type: "similar_to" },
  { source: "step2", target: "deepseek", type: "competes_with" },
  // 应用 / Agent
  { source: "manus", target: "cursor", type: "competes_with" },
  { source: "manus", target: "autogpt", type: "similar_to" },
  { source: "manus", target: "claude", type: "integrates_with" },
  { source: "autogpt", target: "manus", type: "similar_to" },
  { source: "autogpt", target: "langchain", type: "similar_to" },
  { source: "yuanbao", target: "hunyuan", type: "owned_by" },
  { source: "yuanbao", target: "doubao", type: "competes_with" },
  { source: "notebooklm", target: "gemini", type: "owned_by" },
  { source: "notebooklm", target: "gemini", type: "integrates_with" },
  { source: "pi", target: "character-ai", type: "competes_with" },
  { source: "pi", target: "chatgpt", type: "similar_to" },
  { source: "hailuo-ai", target: "minimax", type: "owned_by" },
  { source: "hailuo-ai", target: "doubao", type: "competes_with" },
  { source: "hailuo-ai", target: "chatgpt", type: "competes_with" },
  // 其他
  { source: "trellis", target: "microsoft-copilot", type: "owned_by" },
  { source: "trellis", target: "azure-ai", type: "integrates_with" },
  { source: "qwen-coder", target: "qwen", type: "owned_by" },
  { source: "qwen-coder", target: "github-copilot", type: "competes_with" },
  { source: "qwen-coder", target: "claude-code", type: "similar_to" },
];

const resourceLinks: Record<string, ResourceLink> = {
  chatgpt: { label: "打开 ChatGPT 官网", url: "https://chatgpt.com/" },
  sora: { label: "打开 Sora 官网", url: "https://sora.com/" },
  deepseek: { label: "打开 DeepSeek 官网", url: "https://www.deepseek.com/" },
  doubao: { label: "打开豆包官网", url: "https://www.doubao.com/" },
  claude: { label: "打开 Claude 官网", url: "https://claude.ai/" },
  gemini: { label: "打开 Gemini 官网", url: "https://gemini.google.com/" },
  qwen: { label: "打开通义千问官网", url: "https://tongyi.aliyun.com/qianwen/" },
  kimi: { label: "打开 Kimi 官网", url: "https://www.kimi.com/" },
  openclaw: { label: "查看 OpenClaw 项目", url: "https://github.com/openclaw/openclaw" },
  clawx: { label: "查看 ClawX 相关仓库", url: "https://github.com/search?q=ClawX&type=repositories" },
  cursor: { label: "打开 Cursor 官网", url: "https://www.cursor.com/" },
  windsurf: { label: "打开 Windsurf 官网", url: "https://windsurf.com/" },
  v0: { label: "打开 v0 官网", url: "https://v0.dev/" },
  perplexity: { label: "打开 Perplexity 官网", url: "https://www.perplexity.ai/" },
  midjourney: { label: "打开 Midjourney 官网", url: "https://www.midjourney.com/" },
  llama: { label: "打开 Llama 官网", url: "https://www.llama.com/" },
  langchain: { label: "打开 LangChain 官网", url: "https://www.langchain.com/" },
  llamaindex: { label: "打开 LlamaIndex 官网", url: "https://www.llamaindex.ai/" },
  grok: { label: "打开 Grok 官网", url: "https://grok.com/" },
  mistral: { label: "打开 Mistral 官网", url: "https://mistral.ai/" },
  glm: { label: "打开 GLM 官网", url: "https://chatglm.cn/" },
  runway: { label: "打开 Runway 官网", url: "https://runwayml.com/" },
  comfyui: { label: "查看 ComfyUI 项目", url: "https://github.com/comfyanonymous/ComfyUI" },
  elevenlabs: { label: "打开 ElevenLabs 官网", url: "https://elevenlabs.io/" },
  replit: { label: "打开 Replit 官网", url: "https://replit.com/" },
  lovable: { label: "打开 Lovable 官网", url: "https://lovable.dev/" },
  ollama: { label: "打开 Ollama 官网", url: "https://ollama.com/" },
  huggingface: { label: "打开 Hugging Face 官网", url: "https://huggingface.co/" },
  n8n: { label: "打开 n8n 官网", url: "https://n8n.io/" },
  "microsoft-copilot": { label: "打开 Microsoft Copilot", url: "https://copilot.microsoft.com/" },
  "github-copilot": { label: "打开 GitHub Copilot", url: "https://github.com/features/copilot" },
  "meta-ai": { label: "打开 Meta AI 官网", url: "https://www.meta.ai/" },
  poe: { label: "打开 Poe 官网", url: "https://poe.com/" },
  "character-ai": { label: "打开 Character.AI", url: "https://character.ai/" },
  "notion-ai": { label: "查看 Notion AI", url: "https://www.notion.so/product/ai" },
  "canva-ai": { label: "查看 Canva AI", url: "https://www.canva.com/ai-image-generator/" },
  capcut: { label: "打开 CapCut 官网", url: "https://www.capcut.com/" },
  "google-ai-studio": { label: "打开 Google AI Studio", url: "https://aistudio.google.com/" },
  "vertex-ai": { label: "查看 Vertex AI", url: "https://cloud.google.com/vertex-ai" },
  "azure-ai": { label: "查看 Azure AI", url: "https://azure.microsoft.com/products/ai-services" },
  "amazon-bedrock": { label: "查看 Amazon Bedrock", url: "https://aws.amazon.com/bedrock/" },
  firefly: { label: "打开 Adobe Firefly", url: "https://firefly.adobe.com/" },
  suno: { label: "打开 Suno 官网", url: "https://suno.com/" },
  "stable-diffusion": { label: "查看 Stable Diffusion", url: "https://stability.ai/stable-image" },
  gemma: { label: "打开 Gemma 官网", url: "https://ai.google.dev/gemma" },
  phi: { label: "打开 Phi 官网", url: "https://azure.microsoft.com/products/phi" },
  cohere: { label: "打开 Cohere 官网", url: "https://cohere.com/" },
  minimax: { label: "打开 MiniMax 官网", url: "https://www.minimax.io/" },
  baichuan: { label: "打开百川官网", url: "https://www.baichuan-ai.com/" },
  hunyuan: { label: "打开混元官网", url: "https://hunyuan.tencent.com/" },
  ernie: { label: "打开文心一言", url: "https://yiyan.baidu.com/" },
  "claude-code": { label: "查看 Claude Code", url: "https://docs.anthropic.com/en/docs/claude-code" },
  yi: { label: "打开 Yi 官网", url: "https://www.01.ai/" },
  bolt: { label: "打开 Bolt.new", url: "https://bolt.new/" },
  devin: { label: "打开 Devin 官网", url: "https://www.cognition.ai/" },
  gamma: { label: "打开 Gamma 官网", url: "https://gamma.app/" },
  udio: { label: "打开 Udio 官网", url: "https://www.udio.com/" },
  pika: { label: "打开 Pika 官网", url: "https://pika.art/" },
  heygen: { label: "打开 HeyGen 官网", url: "https://www.heygen.com/" },
  monica: { label: "打开 Monica 官网", url: "https://monica.im/" },
  janus: { label: "查看 Janus 项目", url: "https://github.com/deepseek-ai/Janus" },
  dify: { label: "打开 Dify 官网", url: "https://dify.ai/" },
  flowise: { label: "打开 Flowise 官网", url: "https://flowiseai.com/" },
  coze: { label: "打开 Coze 官网", url: "https://www.coze.com/" },
  "together-ai": { label: "打开 Together AI", url: "https://www.together.ai/" },
  groq: { label: "打开 Groq 官网", url: "https://groq.com/" },
  modal: { label: "打开 Modal 官网", url: "https://modal.com/" },
  replicate: { label: "打开 Replicate", url: "https://replicate.com/" },
  "openai-o3": { label: "查看 OpenAI o3", url: "https://openai.com/o3/" },
  manus: { label: "打开 Manus 官网", url: "https://manus.im/" },
  veo: { label: "查看 Veo", url: "https://deepmind.google/technologies/veo/" },
  ideogram: { label: "打开 Ideogram 官网", url: "https://ideogram.ai/" },
  jimeng: { label: "打开即梦官网", url: "https://jimeng.jianying.com/" },
  yuanbao: { label: "打开元宝官网", url: "https://yuanbao.tencent.com/" },
  kling: { label: "打开可灵官网", url: "https://klingai.com/" },
  "qwen-coder": { label: "查看 Qwen-Coder", url: "https://github.com/QwenLM/Qwen2.5-Coder" },
  autogpt: { label: "查看 AutoGPT 项目", url: "https://github.com/Significant-Gravitas/AutoGPT" },
  spark: { label: "打开星火官网", url: "https://xinghuo.xfyun.cn/" },
  zidong: { label: "查看紫东太初", url: "https://taichu-web.ia.ac.cn/" },
  step2: { label: "查看阶跃星辰", url: "https://www.stepfun.com/" },
  seedream: { label: "查看 Seedream 项目", url: "https://github.com/bytedance/seedream" },
  flux: { label: "查看 Flux 模型", url: "https://blackforestlabs.ai/" },
  recraft: { label: "打开 Recraft 官网", url: "https://www.recraft.ai/" },
  notebooklm: { label: "打开 NotebookLM", url: "https://notebooklm.google.com/" },
  pi: { label: "打开 Pi 官网", url: "https://pi.ai/" },
  cogvideox: { label: "查看 CogVideoX", url: "https://github.com/THUDM/CogVideo" },
  pixverse: { label: "打开 PixVerse 官网", url: "https://pixverse.ai/" },
  "hailuo-ai": { label: "打开海螺 AI", url: "https://hailuoai.com/" },
  vidu: { label: "打开 Vidu 官网", url: "https://www.vidu.com/" },
  wan2: { label: "查看 Wan2.1 项目", url: "https://github.com/Wan-Video/Wan2.1" },
  luma: { label: "打开 Luma 官网", url: "https://lumalabs.ai/" },
  mochi: { label: "查看 Mochi 1", url: "https://www.genmo.ai/" },
  mureka: { label: "打开 Mureka 官网", url: "https://www.mureka.ai/" },
  musicgen: { label: "查看 MusicGen", url: "https://github.com/facebookresearch/audiocraft" },
  whee: { label: "打开 WHEE 官网", url: "https://www.whee.com/" },
  trellis: { label: "查看 TRELLIS", url: "https://github.com/microsoft/TRELLIS" },
  pixeldance: { label: "查看 PixelDance", url: "https://www.bytedance.com/" },
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function normalizeAngle(value: number) {
  return Math.atan2(Math.sin(value), Math.cos(value));
}

function lerp(current: number, target: number, speed: number) {
  return current + (target - current) * speed;
}

function easeOutCubic(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

function colorByTemp(temp: number) {
  if (temp > 9000) return "#c8e7ff";
  if (temp > 7600) return "#f7fbff";
  if (temp > 6200) return "#fff2be";
  if (temp > 5000) return "#ffc571";
  return "#ff9242";
}

function randomStarColor(seed: number) {
  if (seed > 0.955) return "#ffba48";
  if (seed > 0.87) return "#c6452f";
  if (seed < 0.17) return "#4d67ff";
  if (seed < 0.34) return "#9cc7ff";
  return "#f4f7ff";
}

function hashNoise(x: number, y: number) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function smoothNoise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const a = hashNoise(x0, y0);
  const b = hashNoise(x0 + 1, y0);
  const c = hashNoise(x0, y0 + 1);
  const d = hashNoise(x0 + 1, y0 + 1);
  return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
}

function plasmaNoise(x: number, y: number) {
  return smoothNoise(x * 2.8, y * 2.8) * 0.52 + smoothNoise(x * 7.2, y * 7.2) * 0.3 + smoothNoise(x * 17, y * 17) * 0.18;
}

function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const starAppearanceCache = new Map<string, StarAppearance>();
function getStarAppearance(node: NodeItem): StarAppearance {
  const cached = starAppearanceCache.get(node.id);
  if (cached) return cached;
  const seed = stableHash(node.id);
  const form = (["solar", "flame", "mist", "water", "crystal"] as StarForm[])[seed % 5];
  const palettes: Record<StarForm, Array<Pick<StarAppearance, "primary" | "accent">>> = {
    solar: [
      { primary: "#ffb35f", accent: "#a9c4ff" },
      { primary: "#ffd36b", accent: "#fff1c2" },
      { primary: "#ff8b45", accent: "#ffd1a8" },
      { primary: "#f7c3ff", accent: "#fff8e7" },
    ],
    flame: [
      { primary: "#ff5d2e", accent: "#ffd28b" },
      { primary: "#ff3d72", accent: "#ffc0d6" },
      { primary: "#ff7f32", accent: "#fff0b2" },
      { primary: "#d94cff", accent: "#ffb5e8" },
    ],
    mist: [
      { primary: "#d9c9ff", accent: "#8db6ff" },
      { primary: "#b6f0ff", accent: "#d8ffff" },
      { primary: "#f0c8ff", accent: "#b79aff" },
      { primary: "#c4ffd7", accent: "#a7d9ff" },
    ],
    water: [
      { primary: "#4eb5ff", accent: "#d9f6ff" },
      { primary: "#2ce1d1", accent: "#d3ffff" },
      { primary: "#4d82ff", accent: "#d1dcff" },
      { primary: "#7ad7ff", accent: "#f0fbff" },
    ],
    crystal: [
      { primary: "#b96cff", accent: "#f3dcff" },
      { primary: "#ff63c8", accent: "#ffe1f4" },
      { primary: "#7e7bff", accent: "#d8d7ff" },
      { primary: "#52d7ff", accent: "#dcffff" },
    ],
  };
  const variant = (seed >>> 5) % palettes[form].length;
  const direction = seed & 1 ? 1 : -1;
  const baseSpeed = form === "flame" ? 0.12 : form === "water" ? 0.08 : form === "mist" ? 0.035 : 0.055;
  const result = {
    form,
    seed,
    variant,
    ...palettes[form][variant],
    textureScale: 0.72 + ((seed >>> 9) % 100) / 100 * 1.08,
    textureWarp: 0.035 + ((seed >>> 16) % 100) / 100 * 0.16,
    asymmetry: 0.02 + ((seed >>> 23) % 100) / 100 * 0.1,
    rotationSpeed: baseSpeed * direction * (0.82 + ((seed >>> 12) % 100) / 100 * 0.34),
    detailCount: 5 + ((seed >>> 20) % 6),
  };
  starAppearanceCache.set(node.id, result);
  return result;
}

function matchesLens(node: NodeItem, lens: LensId) {
  if (lens === "all") return true;
  if (lens === "model" || lens === "application" || lens === "platform") return node.type === lens;
  return node.capabilities.includes(lens);
}

function matchesQuery(node: NodeItem, query: string) {
  const term = query.toLowerCase();
  return [node.name, node.galaxy, ...node.aliases, ...node.capabilities].some((item) => item.toLowerCase().includes(term));
}

export function UniverseMap() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shellRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const spaceStarsRef = useRef<SpaceStar[]>([]);
  const introStartRef = useRef(0);
  const cameraRef = useRef<Camera>({ yaw: -0.18, pitch: 0.05, zoom: 0.92 });
  const targetCameraRef = useRef<Camera>({ yaw: -0.18, pitch: 0.05, zoom: 0.92 });
  const dragRef = useRef({ active: false, x: 0, y: 0, yaw: 0, pitch: 0 });
  const zoomHandleRef = useRef<HTMLSpanElement | null>(null);
  const selectedRef = useRef<string | null>(null);
  const lastSelectedRef = useRef<string | null>(null);
  const hoveredRef = useRef<string | null>(null);
  const labelOpacityRef = useRef<Record<string, number>>({});
  const detailOpenRef = useRef(false);
  const detailTransitionStartZoomRef = useRef<number | null>(null);
  const detailSwitchRef = useRef<{ from: string; to: string; startedAt: number } | null>(null);
  const detailSwitchTimerRef = useRef<number | null>(null);
  const returnToNebulaRef = useRef(false);
  const detailFadeTimerRef = useRef<number | null>(null);
  const zoomDraggingRef = useRef(false);
  const zoomSettleTimerRef = useRef<number | null>(null);
  const detailPanelRef = useRef<HTMLElement | null>(null);
  const detailScrollDragRef = useRef({ active: false, y: 0, scrollTop: 0 });
  const detailTextureCache = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const lensRef = useRef<LensId>("all");
  const queryRef = useRef("");
  const userInteractedRef = useRef(false);
  const relationFadeRef = useRef<Record<string, number>>({});
  const [size, setSize] = useState({ width: 1280, height: 760 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [lens, setLens] = useState<LensId>("all");
  const [query, setQuery] = useState("");
  const [isEntering, setIsEntering] = useState(true);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailSwitching, setDetailSwitching] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), []);
  const selectedNode = selectedId ? nodeMap.get(selectedId) : null;

  useEffect(() => {
    selectedRef.current = selectedId;
    if (selectedId) lastSelectedRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    hoveredRef.current = hoveredId;
  }, [hoveredId]);

  useEffect(() => {
    lensRef.current = lens;
  }, [lens]);

  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  useEffect(() => {
    detailOpenRef.current = detailOpen;
  }, [detailOpen]);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsEntering(false), Math.round(INTRO_MS * 0.7));
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const resize = () => {
      const rect = shell.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(shell);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    spaceStarsRef.current = createSpaceField(size.width, size.height);
  }, [size]);

  // 只在首次挂载时记录 intro 开始时间，resize 不重置
  useEffect(() => {
    introStartRef.current = performance.now();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.ceil(size.width * dpr);
    canvas.height = Math.ceil(size.height * dpr);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let last = performance.now();
    const draw = (now: number) => {
      const delta = Math.min((now - last) / 16.67, 2);
      last = now;
      const target = targetCameraRef.current;
      const camera = cameraRef.current;

      const driftYaw = Math.sin(now * 0.00009) * 0.00075 + Math.sin(now * 0.00017) * 0.00045;
      const driftPitch = Math.cos(now * 0.00011) * 0.00048 + Math.sin(now * 0.00007) * 0.00032;
      if (!dragRef.current.active) {
        target.yaw += driftYaw * delta;
        target.pitch = clamp(target.pitch + driftPitch * delta, -0.55, 0.55);
      }

      const angleEase = dragRef.current.active ? 0.42 : 0.075;
      const zoomEase = dragRef.current.active ? 0.16 : 0.045;
      camera.yaw = lerp(camera.yaw, target.yaw, angleEase);
      camera.pitch = lerp(camera.pitch, target.pitch, angleEase);
      camera.zoom = lerp(camera.zoom, target.zoom, zoomEase);
      if (zoomHandleRef.current) {
        const handleProgress = clamp((MAX_ZOOM - camera.zoom) / (MAX_ZOOM - MIN_ZOOM), 0, 1);
        zoomHandleRef.current.style.top = `${handleProgress * 100}%`;
      }
      if (returnToNebulaRef.current && detailOpenRef.current && camera.zoom <= DETAIL_EXIT_ZOOM) {
        returnToNebulaRef.current = false;
        exitDetailToNebula();
      }
      const detailBlend = getDetailBlend();

      const introLinear = clamp((now - introStartRef.current) / INTRO_MS, 0, 1);
      const intro = easeOutCubic(introLinear);
      const sceneScale = 0.12 + intro * 0.88;
      const wobble = {
        x: Math.sin(now * 0.00019) * 7 + Math.sin(now * 0.00031) * 3,
        y: Math.cos(now * 0.00021) * 5 + Math.sin(now * 0.00013) * 3,
        rotate: Math.sin(now * 0.00008) * 0.006 + Math.cos(now * 0.00015) * 0.003,
      };

      ctx.clearRect(0, 0, size.width, size.height);
      drawSpace(ctx);
      drawSpaceField(ctx, sceneScale, wobble, introLinear, now * 0.001);
      const planeReveal = clamp((introLinear - 0.5) / 0.5, 0, 1);
      drawGalaxyPlane(ctx, sceneScale, now * 0.001, (1 - detailBlend) * planeReveal);
      drawRelations(ctx, sceneScale, wobble, 1 - detailBlend, now * 0.001, detailBlend);
      drawAiStars(ctx, sceneScale, wobble, now * 0.001, detailBlend);
      if (introLinear < 1) drawIntroWarp(ctx, introLinear, now * 0.001);

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [nodeMap, size]);

  function createSpaceField(width: number, height: number): SpaceStar[] {
    let seed = 4217;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const count = clamp(Math.round((width * height) / 130), 5600, 9200);
    const field: SpaceStar[] = [];
    for (let i = 0; i < count; i += 1) {
      const theta = random() * Math.PI * 2;
      const mode = random();
      const disk = mode < 0.78;
      const radius = disk
        ? 70 + Math.pow(random(), mode < 0.52 ? 1.85 : 0.82) * (mode < 0.52 ? 2050 : 3400)
        : 380 + Math.pow(random(), 0.72) * 3600;
      let x = 0;
      let y = 0;
      let z = 0;
      if (disk) {
        const thickness = 80 + radius * 0.13;
        y = (random() + random() + random() - 1.5) * thickness;
        const flatten = 0.78 + random() * 0.22;
        x = Math.cos(theta) * radius;
        z = Math.sin(theta) * radius * flatten;
      } else {
        const phi = Math.acos(1 - random() * 2);
        x = Math.sin(phi) * Math.cos(theta) * radius;
        y = Math.cos(phi) * radius;
        z = Math.sin(phi) * Math.sin(theta) * radius;
      }
      field.push({
        x,
        y,
        z,
        size: 0.28 + random() * (disk ? 0.88 : 0.68),
        alpha: disk ? 0.22 + random() * 0.6 : 0.14 + random() * 0.48,
        color: randomStarColor(random()),
        twinkle: random() * Math.PI * 2,
      });
    }
    return field;
  }

  function rotatePoint(x: number, y: number, z: number, camera = cameraRef.current) {
    const cosY = Math.cos(camera.yaw);
    const sinY = Math.sin(camera.yaw);
    const cosX = Math.cos(camera.pitch);
    const sinX = Math.sin(camera.pitch);
    const rx = x * cosY - z * sinY;
    const rz = x * sinY + z * cosY;
    const ry = y * cosX - rz * sinX;
    const rz2 = y * sinX + rz * cosX;
    return { x: rx, y: ry, z: rz2 };
  }

  function getDetailBlend() {
    if (!detailOpenRef.current || !selectedRef.current) return 0;
    const transitionStartZoom = detailTransitionStartZoomRef.current ?? DETAIL_ENTRY_ZOOM;
    const linear = clamp(
      (cameraRef.current.zoom - transitionStartZoom) / (MAX_ZOOM - transitionStartZoom),
      0,
      1,
    );
    return linear * linear * (3 - 2 * linear);
  }

  function getDetailPanelWidth() {
    return size.width > 900 ? Math.min(size.width * 0.31, 520) : 0;
  }

  function project(x: number, y: number, z: number, sceneScale = 1, wobble = { x: 0, y: 0, rotate: 0 }): Point2D {
    const rotated = rotatePoint(x, y, z);
    const depth = CAMERA_DISTANCE + rotated.z;
    if (depth < 170) return { x: 0, y: 0, scale: 0, depth, visible: false };
    const perspective = (FOCAL_LENGTH / depth) * cameraRef.current.zoom * sceneScale;
    const px = rotated.x * perspective;
    const py = rotated.y * perspective;
    const cos = Math.cos(wobble.rotate);
    const sin = Math.sin(wobble.rotate);
    const detailPanelWidth = getDetailPanelWidth();
    const detailOffsetX = getDetailBlend() * detailPanelWidth * 0.5;
    return {
      x: size.width / 2 + detailOffsetX + px * cos - py * sin + wobble.x,
      y: size.height / 2 + px * sin + py * cos + wobble.y,
      scale: perspective,
      depth,
      visible: true,
    };
  }

  function drawSpace(ctx: CanvasRenderingContext2D) {
    const gradient = ctx.createRadialGradient(size.width * 0.48, size.height * 0.48, 20, size.width / 2, size.height / 2, Math.max(size.width, size.height));
    gradient.addColorStop(0, "#030713");
    gradient.addColorStop(0.44, "#01030a");
    gradient.addColorStop(1, "#000");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size.width, size.height);
  }

  function drawSpaceField(
    ctx: CanvasRenderingContext2D,
    sceneScale: number,
    wobble: { x: number; y: number; rotate: number },
    introLinear: number,
    time: number,
  ) {
    const stars = spaceStarsRef.current;
    if (!stars.length) return;
    const travel = clamp(1 - introLinear / 0.82, 0, 1);
    const centerX = size.width / 2 + wobble.x;
    const centerY = size.height / 2 + wobble.y;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const sampleStep = introLinear < 0.72 ? 2 : 1;
    for (let index = 0; index < stars.length; index += sampleStep) {
      const star = stars[index];
      const point = project(star.x, star.y, star.z, sceneScale, wobble);
      if (!point.visible || point.x < -40 || point.x > size.width + 40 || point.y < -40 || point.y > size.height + 40) continue;

      const depthFade = clamp(1.24 - point.depth / 4300, 0.24, 1);
      const pulse = 0.86 + Math.sin(time * (0.35 + star.size * 0.16) + star.twinkle) * 0.14;
      const radius = clamp(star.size * (0.34 + point.scale * 0.68), 0.34, 2.5);
      const alpha = star.alpha * depthFade * pulse * (0.72 + sceneScale * 0.28);

      if (travel > 0.03 && index % 16 === 0) {
        const dx = point.x - centerX;
        const dy = point.y - centerY;
        const distance = Math.max(1, Math.hypot(dx, dy));
        const tail = Math.min(distance * 0.58, 180 * travel + point.scale * 18);
        ctx.globalAlpha = alpha * travel * 0.72;
        ctx.strokeStyle = star.color;
        ctx.lineWidth = Math.max(0.35, radius * 0.42);
        ctx.beginPath();
        ctx.moveTo(point.x - (dx / distance) * tail, point.y - (dy / distance) * tail);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
      }

      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGalaxyPlane(ctx: CanvasRenderingContext2D, sceneScale: number, time: number, visibility = 1) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const maxRadius = Math.max(size.width, size.height) * 2.2;
    const cycle = (time % GRID_WAVE_PERIOD) / GRID_WAVE_PERIOD;
    const waveActive = cycle < 0.74;
    const waveProgress = clamp(cycle / 0.74, 0, 1);
    const waveRadius = 80 + waveProgress * maxRadius;
    const waveFade = waveActive ? (cycle > 0.64 ? 1 - (cycle - 0.64) / 0.1 : 1) : 0;

    const drawProjectedRing = (radius: number, lineWidth: number, alpha: number, blur: number) => {
      ctx.save();
      ctx.globalAlpha = alpha * visibility;
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = "#6f98ff";
      ctx.lineCap = "round";
      ctx.filter = `blur(${blur}px)`;
      ctx.beginPath();
      let started = false;
      for (let angle = 0; angle <= Math.PI * 2 + 0.04; angle += 0.075) {
        const ripple = Math.sin(angle * 12 + radius * 0.022 + time * 0.12) * Math.min(8, radius * 0.006);
        const point = project(Math.cos(angle) * (radius + ripple), Math.sin(angle * 2 + time * 0.08) * Math.min(4, radius * 0.003), Math.sin(angle) * (radius + ripple), sceneScale);
        if (!point.visible) continue;
        if (!started) {
          ctx.moveTo(point.x, point.y);
          started = true;
        } else {
          ctx.lineTo(point.x, point.y);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    if (waveFade > 0.01) {
      drawProjectedRing(waveRadius - 62, 24, waveFade * 0.03, 18);
      drawProjectedRing(waveRadius - 22, 18, waveFade * 0.045, 14);
      drawProjectedRing(waveRadius + 18, 10, waveFade * 0.06, 10);
      drawProjectedRing(waveRadius + 64, 5, waveFade * 0.035, 18);
    }

    for (let r = 90; r <= maxRadius; r += 34) {
      ctx.beginPath();
      let started = false;
      for (let angle = 0; angle <= Math.PI * 2 + 0.04; angle += 0.065) {
        const ripple = Math.sin(angle * 12 + r * 0.022 + time * 0.12) * Math.min(8, r * 0.006);
        const x = Math.cos(angle) * (r + ripple);
        const z = Math.sin(angle) * (r + ripple);
        const y = Math.sin(angle * 2 + time * 0.08) * Math.min(4, r * 0.003);
        const point = project(x, y, z, sceneScale);
        if (!point.visible) continue;
        if (!started) {
          ctx.moveTo(point.x, point.y);
          started = true;
        } else {
          ctx.lineTo(point.x, point.y);
        }
      }
      const distance = r - waveRadius;
      const front = clamp(1 - Math.abs(distance) / 210, 0, 1);
      const edgeGlow = clamp(1 - Math.abs(distance) / 390, 0, 1) * 0.24;
      const outerFade = clamp(1 - r / (maxRadius * 0.94), 0.08, 1);
      ctx.globalAlpha = (front * 0.28 + edgeGlow * 0.08) * waveFade * outerFade * visibility;
      ctx.lineWidth = r % 170 < 34 ? 0.82 : 0.46;
      ctx.strokeStyle = r % 170 < 34 ? "#7e9bff" : "#315ee8";
      ctx.stroke();
    }

    for (let ray = 0; ray < 34; ray += 1) {
      const angle = (ray / 34) * Math.PI * 2 + 0.08;
      ctx.beginPath();
      let started = false;
      for (let r = Math.max(110, waveRadius - 310); r <= Math.min(maxRadius * 0.88, waveRadius + 310); r += 40) {
        const point = project(Math.cos(angle) * r, 0, Math.sin(angle) * r, sceneScale);
        if (!point.visible) continue;
        if (!started) {
          ctx.moveTo(point.x, point.y);
          started = true;
        } else {
          ctx.lineTo(point.x, point.y);
        }
      }
      ctx.globalAlpha = waveFade * (0.025 + (ray % 5 === 0 ? 0.08 : 0)) * visibility;
      ctx.lineWidth = ray % 5 === 0 ? 0.7 : 0.4;
      ctx.strokeStyle = "#4c72e8";
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawRelations(
    ctx: CanvasRenderingContext2D,
    sceneScale: number,
    wobble: { x: number; y: number; rotate: number },
    visibility = 1,
    now: number,
    detailBlend = 0,
  ) {
    const selected = selectedRef.current;
    const hovered = hoveredRef.current;
    const detailMode = detailOpenRef.current && Boolean(selected);

    // Pre-compute detail center
    const detailPanelWidth = size.width > 900 ? Math.min(size.width * 0.31, 520) : 0;
    const detailCenter = detailMode
      ? { x: detailPanelWidth + (size.width - detailPanelWidth) * 0.5, y: size.height * 0.5 }
      : null;

    // Iterate ALL relations to update fades and allow decay
    relations.forEach((relation) => {
      const relationKey = `${relation.source}|${relation.target}`;
      const isHoverLine = hovered && userInteractedRef.current && (relation.source === hovered || relation.target === hovered);
      const isSelectLine = !isHoverLine && selected && detailOpenRef.current && (relation.source === selected || relation.target === selected);
      const wanted = isHoverLine || isSelectLine;

      // Smooth fade in/out
      const targetFade = wanted ? 1 : 0;
      const currentFade = relationFadeRef.current[relationKey] ?? 0;
      const newFade = lerp(currentFade, targetFade, 0.04);
      relationFadeRef.current[relationKey] = newFade;

      if (newFade < 0.005) return;

      const source = nodeMap.get(relation.source);
      const target = nodeMap.get(relation.target);
      if (!source || !target) return;
      let sourcePoint = project(source.x, source.y, source.z, sceneScale, wobble);
      let targetPoint = project(target.x, target.y, target.z, sceneScale, wobble);
      if (!sourcePoint.visible || !targetPoint.visible) return;

      // Apply detail-center offset to selected star
      if (detailCenter && selected) {
        if (relation.source === selected) {
          sourcePoint = { ...sourcePoint, x: lerp(sourcePoint.x, detailCenter.x, detailBlend), y: lerp(sourcePoint.y, detailCenter.y, detailBlend) };
        }
        if (relation.target === selected) {
          targetPoint = { ...targetPoint, x: lerp(targetPoint.x, detailCenter.x, detailBlend), y: lerp(targetPoint.y, detailCenter.y, detailBlend) };
        }
      }

      // Active end
      const activeId = isHoverLine ? hovered : selected;
      if (!activeId) return;
      const activeIsSource = relation.source === activeId;
      const activePoint = activeIsSource ? sourcePoint : targetPoint;
      const otherPoint = activeIsSource ? targetPoint : sourcePoint;
      const dx = otherPoint.x - activePoint.x;
      const dy = otherPoint.y - activePoint.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return;
      const dirX = dx / dist;
      const dirY = dy / dist;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const baseAlpha = (isHoverLine ? 0.7 : isSelectLine ? 0.35 : 0.2) * (isSelectLine ? 1 : visibility);
      const lineAlpha = baseAlpha * newFade;

      const startW = 0.9;
      const endW = 0.08;
      const perpX = -dirY;
      const perpY = dirX;

      // Outer glow trapezoid
      ctx.globalAlpha = lineAlpha * 0.35;
      ctx.fillStyle = "#aaccff";
      ctx.shadowColor = "#7ec8ff";
      ctx.shadowBlur = 6;
      ctx.beginPath();
      const glowW = 2.2;
      ctx.moveTo(activePoint.x + perpX * startW * glowW, activePoint.y + perpY * startW * glowW);
      ctx.lineTo(activePoint.x - perpX * startW * glowW, activePoint.y - perpY * startW * glowW);
      ctx.lineTo(otherPoint.x - perpX * endW * glowW, otherPoint.y - perpY * endW * glowW);
      ctx.lineTo(otherPoint.x + perpX * endW * glowW, otherPoint.y + perpY * endW * glowW);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      // Core trapezoid
      const gradient = ctx.createLinearGradient(activePoint.x, activePoint.y, otherPoint.x, otherPoint.y);
      gradient.addColorStop(0, "rgba(255,255,255,0.95)");
      gradient.addColorStop(0.2, "rgba(200,225,255,0.85)");
      gradient.addColorStop(0.6, "rgba(100,150,220,0.4)");
      gradient.addColorStop(1, "rgba(30,60,140,0.05)");
      ctx.globalAlpha = lineAlpha * 0.85;
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(activePoint.x + perpX * startW, activePoint.y + perpY * startW);
      ctx.lineTo(activePoint.x - perpX * startW, activePoint.y - perpY * startW);
      ctx.lineTo(otherPoint.x - perpX * endW, otherPoint.y - perpY * endW);
      ctx.lineTo(otherPoint.x + perpX * endW, otherPoint.y + perpY * endW);
      ctx.closePath();
      ctx.fill();

      // Light shuttle (only if bright enough)
      if (lineAlpha > 0.25) {
        const phase = (now * 1.5) % 1;
        const midX = activePoint.x + dirX * dist * phase;
        const midY = activePoint.y + dirY * dist * phase;
        const halfLen = dist * 0.09;
        const headX = midX + dirX * halfLen;
        const headY = midY + dirY * halfLen;
        const tailX = midX - dirX * halfLen;
        const tailY = midY - dirY * halfLen;
        const shuttleW = startW * 0.7;

        const shuttleGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
        shuttleGrad.addColorStop(0, "rgba(180,210,255,0)");
        shuttleGrad.addColorStop(0.3, "rgba(200,230,255,0.35)");
        shuttleGrad.addColorStop(0.5, "rgba(255,255,255,0.72)");
        shuttleGrad.addColorStop(0.7, "rgba(200,230,255,0.35)");
        shuttleGrad.addColorStop(1, "rgba(180,210,255,0)");

        ctx.globalAlpha = lineAlpha * 0.65 * visibility;
        ctx.fillStyle = shuttleGrad;
        ctx.shadowColor = "#fff";
        ctx.shadowBlur = 3;
        ctx.beginPath();
        ctx.ellipse(midX, midY, halfLen, shuttleW, Math.atan2(dirY, dirX), 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      ctx.restore();
    });
  }

  function drawAiStars(
    ctx: CanvasRenderingContext2D,
    sceneScale: number,
    wobble: { x: number; y: number; rotate: number },
    time: number,
    detailBlend: number,
  ) {
    const selected = selectedRef.current;
    const hovered = hoveredRef.current;
    const currentLens = lensRef.current;
    const currentQuery = queryRef.current.trim();
    const detailMode = detailOpenRef.current && Boolean(selected);
    const detailSwitch = detailSwitchRef.current;
    const switchProgress = detailSwitch
      ? clamp((time * 1000 - detailSwitch.startedAt) / 680, 0, 1)
      : 1;
    const related = new Set<string>();
    if (selected) related.add(selected);
    // Also collect nodes related to hovered for label display
    const activeNodeForRelations = hovered || selected;
    if (activeNodeForRelations) {
      relations.forEach((relation) => {
        if (relation.source === activeNodeForRelations) related.add(relation.target);
        if (relation.target === activeNodeForRelations) related.add(relation.source);
      });
    }
    const sceneReveal = clamp((sceneScale - 0.12) / 0.88, 0, 1);
    const detailPanelWidth = getDetailPanelWidth();
    const detailCenter = detailMode
      ? { x: detailPanelWidth + (size.width - detailPanelWidth) * 0.5, y: size.height * 0.5 }
      : null;

    const labelBoxes: Array<{ left: number; right: number; top: number; bottom: number }> = [];

    nodes.forEach((node) => {
      const switchingFrom = detailSwitch?.from === node.id && switchProgress < 1;
      const point = project(node.x, node.y, node.z, sceneScale, wobble);
      const isSelected = node.id === selected;
      const renderPoint = detailMode && isSelected
        ? {
            ...point,
            x: lerp(point.x, detailCenter?.x ?? point.x, detailBlend),
            y: lerp(point.y, detailCenter?.y ?? point.y, detailBlend),
          }
        : point;
      if (!point.visible || (!isSelected && (point.x < -140 || point.x > size.width + 140 || point.y < -140 || point.y > size.height + 140))) return;
      const isHovered = node.id === hovered;
      const dimmed = !matchesLens(node, currentLens) || (currentQuery.length > 0 && !matchesQuery(node, currentQuery) && !related.has(node.id));
      const inForeground = point.depth < CAMERA_DISTANCE + 220;
      const nearViewCenter = Math.hypot(point.x - size.width * 0.5, point.y - size.height * 0.5) < Math.min(size.width, size.height) * 0.24;
      const zoomRevealsLabels = cameraRef.current.zoom > 1.34;
      const zoomHidesLabels = cameraRef.current.zoom < 0.96;
      const mapSettled = sceneReveal > 0.94;
      const categoryActive = currentLens !== "all" && matchesLens(node, currentLens);
      const core = colorByTemp(node.temp);
      const haloColor = node.temp < 5600 ? "#ff6a00" : node.temp > 8000 ? "#516bff" : "#ffb000";
      const zoomRatio = clamp((cameraRef.current.zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM), 0, 1);
      const depthFade = clamp(1.3 - point.depth / 3600, 0.28, 1);
      const distanceToDetailCenter = detailCenter
        ? Math.hypot(renderPoint.x - detailCenter.x, renderPoint.y - detailCenter.y)
        : Number.POSITIVE_INFINITY;
      const overlapVisibility = detailMode && !isSelected
        ? clamp((distanceToDetailCenter - 90) / 220, 0.28, 1)
        : 1;
      const baseVisibility = switchingFrom ? 1 : detailMode ? (isSelected ? 1 : 0.34) : 1;
      const switchVisibility = detailSwitch?.to === node.id ? switchProgress : switchingFrom ? 1 - switchProgress : 1;
      const starVisibility = baseVisibility * switchVisibility * overlapVisibility;
      const haloRadius = clamp((node.mag * 9 + 12) * renderPoint.scale, 12, 86);
      const coreRadius = clamp(haloRadius * (0.08 + zoomRatio * 0.12), 1.3, isSelected ? 8.2 : 5.8);
      const alpha = (dimmed ? 0.16 : isSelected ? 1 : isHovered ? 0.95 : related.has(node.id) ? 0.84 : 0.68) * (0.28 + sceneReveal * 0.72);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha * depthFade * starVisibility;
      const halo = ctx.createRadialGradient(renderPoint.x, renderPoint.y, 0, renderPoint.x, renderPoint.y, haloRadius);
      halo.addColorStop(0, "rgba(255,255,255,0.88)");
      halo.addColorStop(0.06, `${core}d8`);
      halo.addColorStop(0.2, `${haloColor}66`);
      halo.addColorStop(0.52, `${haloColor}18`);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(renderPoint.x, renderPoint.y, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha * starVisibility;
      ctx.shadowColor = core;
      ctx.shadowBlur = 10 + zoomRatio * 16;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(renderPoint.x, renderPoint.y, coreRadius + (isSelected ? Math.sin(time * 2.2) * 0.35 : 0), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Enhanced pulsating outer glow when hovered or selected
      if ((!detailMode || detailBlend < 0.2) && (isSelected || isHovered)) {
        const glowPhase = Math.sin(time * 2.8) * 0.25 + 0.75;
        const glowRadius = coreRadius + 12 + glowPhase * 8;
        ctx.globalAlpha = 0.45 * starVisibility * glowPhase;
        const outerGlow = ctx.createRadialGradient(renderPoint.x, renderPoint.y, coreRadius + 2, renderPoint.x, renderPoint.y, glowRadius);
        outerGlow.addColorStop(0, "rgba(255,255,255,0.7)");
        outerGlow.addColorStop(0.3, `${core}88`);
        outerGlow.addColorStop(0.6, `${core}22`);
        outerGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = outerGlow;
        ctx.beginPath();
        ctx.arc(renderPoint.x, renderPoint.y, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      const isRelatedToHovered = hovered && related.has(node.id) && hovered !== node.id;
      const wantsLabel = detailMode
        ? isSelected || isHovered || isRelatedToHovered || (related.has(node.id) && overlapVisibility > 0.82)
        : userInteractedRef.current && !zoomHidesLabels && (isHovered || isRelatedToHovered) || (userInteractedRef.current && !zoomHidesLabels && sceneReveal > 0.58 && (isSelected || (!dimmed && (mapSettled || inForeground || nearViewCenter || zoomRevealsLabels || categoryActive))));
      const labelOpacity = lerp(labelOpacityRef.current[node.id] ?? 0, wantsLabel ? 1 : 0, 0.06);
      labelOpacityRef.current[node.id] = labelOpacity;
      if (labelOpacity > 0.012) {
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = labelOpacity * (isSelected ? 0.96 : 0.72) * starVisibility;
        ctx.fillStyle = "#fff";
        const labelFontSize = isSelected ? 15 : 11;
        ctx.font = `${labelFontSize}px Georgia, 'Times New Roman', 'Noto Serif SC', 'SimSun', serif`;
        const labelWidth = ctx.measureText(node.name).width;
        const labelHeight = labelFontSize + 4;
        const candidates = [
          { x: renderPoint.x + coreRadius + 8, y: renderPoint.y + 4 },
          { x: renderPoint.x - coreRadius - labelWidth - 8, y: renderPoint.y + 4 },
          { x: renderPoint.x - labelWidth * 0.5, y: renderPoint.y - coreRadius - 8 },
          { x: renderPoint.x - labelWidth * 0.5, y: renderPoint.y + coreRadius + labelHeight },
          { x: renderPoint.x + coreRadius + 8, y: renderPoint.y - coreRadius - 5 },
          { x: renderPoint.x - coreRadius - labelWidth - 8, y: renderPoint.y - coreRadius - 5 },
        ];
        const getLabelBox = (candidate: { x: number; y: number }) => ({
          left: candidate.x - 3,
          right: candidate.x + labelWidth + 3,
          top: candidate.y - labelHeight,
          bottom: candidate.y + 4,
        });
        const overlaps = (a: typeof labelBoxes[number], b: typeof labelBoxes[number]) =>
          a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const labelCandidate = candidates.find((candidate) => {
          const box = getLabelBox(candidate);
          return box.right >= 0 && box.left <= size.width && box.bottom >= 0 && box.top <= size.height
            && !labelBoxes.some((other) => overlaps(box, other));
        }) ?? candidates[0];
        labelBoxes.push(getLabelBox(labelCandidate));
        ctx.fillText(node.name, labelCandidate.x, labelCandidate.y);
      }
      ctx.restore();
    });
    if (detailSwitch && switchProgress >= 1) detailSwitchRef.current = null;
  }

  function createDetailTexture(node: NodeItem) {
    const textureSize = 448;
    const appearance = getStarAppearance(node);
    const texture = document.createElement("canvas");
    texture.width = textureSize;
    texture.height = textureSize;
    const textureCtx = texture.getContext("2d");
    if (!textureCtx) return texture;

    const image = textureCtx.createImageData(textureSize, textureSize);
    const temperature = clamp((node.temp - 4700) / 6000, 0, 1);
    const seedX = (appearance.seed % 997) * 0.013;
    const seedY = (appearance.seed % 1499) * 0.009;
    const noiseAngle = ((appearance.seed >>> 3) % 360) * (Math.PI / 180);
    const noiseCos = Math.cos(noiseAngle);
    const noiseSin = Math.sin(noiseAngle);
    for (let y = 0; y < textureSize; y += 1) {
      for (let x = 0; x < textureSize; x += 1) {
        const nx = (x / (textureSize - 1)) * 2 - 1;
        const ny = (y / (textureSize - 1)) * 2 - 1;
        const radiusSquared = nx * nx + ny * ny;
        const pixel = (y * textureSize + x) * 4;
        if (radiusSquared > 1) {
          image.data[pixel + 3] = 0;
          continue;
        }

        const normalZ = Math.sqrt(1 - radiusSquared);
        const light = clamp(normalZ * 0.86 - nx * 0.13 - ny * 0.18, 0, 1);
        const warpedX = nx * noiseCos - ny * noiseSin + Math.sin(ny * 5.2 + seedX) * appearance.textureWarp;
        const warpedY = nx * noiseSin + ny * noiseCos + Math.sin(nx * 4.6 - seedY) * appearance.textureWarp;
        const scale = appearance.textureScale;
        const low = plasmaNoise(warpedX * (1.35 * scale) + 2.2 + seedX, warpedY * (1.35 * scale) - 1.4 - seedY);
        const mid = plasmaNoise(warpedX * (4.2 * scale) - 3.7 + seedY, warpedY * (4.2 * scale) + 2.8 + seedX);
        const grain = plasmaNoise(warpedX * (12.5 * scale) + 6.1 + seedX, warpedY * (12.5 * scale) - 5.4 - seedY);
        const convection = low * 0.5 + mid * 0.32 + grain * 0.18;
        const cloud = plasmaNoise(warpedX * (2.1 * scale) + seedY, warpedY * (2.1 * scale) - seedX);
        const darkCell = clamp((0.42 - convection) * (appearance.form === "water" ? 1.85 : 1.42) + (1 - normalZ) * 0.12, 0, 1);
        const hotCell = clamp(light * 0.58 + convection * 0.58 + (appearance.form === "flame" ? cloud * 0.2 : 0), 0, 1);
        const limb = Math.pow(normalZ, 0.23);
        const edge = clamp((1 - radiusSquared + (cloud - 0.5) * (appearance.form === "mist" ? 0.28 : 0.1)) * (5.1 + appearance.asymmetry * 5), 0, 1);
        let red = 246 + hotCell * 9 - darkCell * 96;
        let green = 120 + temperature * 72 + hotCell * 64 - darkCell * 56;
        let blue = 42 + temperature * 136 + hotCell * 88 - darkCell * 24;

        if (appearance.form === "water") {
          red = 60 + hotCell * 104 - darkCell * 30;
          green = 150 + hotCell * 84 - darkCell * 72;
          blue = 218 + hotCell * 35 - darkCell * 22;
        } else if (appearance.form === "mist") {
          red = 150 + hotCell * 92 - darkCell * 55;
          green = 152 + hotCell * 82 - darkCell * 58;
          blue = 224 + hotCell * 29 - darkCell * 28;
        } else if (appearance.form === "crystal") {
          red = 172 + hotCell * 78 - darkCell * 70;
          green = 80 + hotCell * 116 - darkCell * 48;
          blue = 226 + hotCell * 28 - darkCell * 22;
        } else if (appearance.form === "flame") {
          red = 250 + hotCell * 5 - darkCell * 92;
          green = 74 + hotCell * 146 - darkCell * 52;
          blue = 24 + hotCell * 94 - darkCell * 18;
        }

        image.data[pixel] = clamp(red, 0, 255);
        image.data[pixel + 1] = clamp(green, 0, 255);
        image.data[pixel + 2] = clamp(blue, 0, 255);
        image.data[pixel + 3] = clamp(edge * limb * (appearance.form === "mist" ? 220 : 255), 0, 255);
      }
    }
    textureCtx.putImageData(image, 0, 0);
    return texture;
  }

  function traceStarSilhouette(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    appearance: StarAppearance,
    time: number,
  ) {
    const steps = appearance.form === "crystal" ? 12 : 72;
    const phase = appearance.seed * 0.00017;
    ctx.beginPath();
    for (let index = 0; index <= steps; index += 1) {
      const angle = (index / steps) * Math.PI * 2;
      let shape = 1;
      if (appearance.form === "flame") {
        shape += Math.max(0, Math.sin(angle * (5 + appearance.variant) + phase + time * 0.42)) * (0.014 + appearance.asymmetry * 0.18);
      } else if (appearance.form === "mist") {
        shape += Math.sin(angle * (3 + appearance.variant) + phase) * appearance.asymmetry * 0.2;
        shape += Math.sin(angle * 7 - phase) * appearance.textureWarp * 0.12;
      } else if (appearance.form === "water") {
        shape += Math.sin(angle * 2 + phase) * appearance.asymmetry * 0.12;
      } else if (appearance.form === "crystal") {
        shape += Math.cos(angle * 6 + phase) * (0.012 + appearance.asymmetry * 0.08);
      } else {
        shape += Math.sin(angle * 5 + phase) * appearance.asymmetry * 0.08;
      }
      const x = cx + Math.cos(angle) * radius * shape;
      const y = cy + Math.sin(angle) * radius * shape * (appearance.form === "mist" ? 0.94 : 1);
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawDetailStar(
    ctx: CanvasRenderingContext2D,
    node: NodeItem,
    point: Point2D,
    time: number,
    progress: number,
    fade = 1,
  ) {
    const cx = point.x;
    const cy = point.y;
    const appearance = getStarAppearance(node);
    const transitionStartZoom = detailTransitionStartZoomRef.current ?? DETAIL_ENTRY_ZOOM;
    const zoomProgress = clamp(
      (cameraRef.current.zoom - transitionStartZoom) / (MAX_ZOOM - transitionStartZoom),
      0,
      1,
    );
    const growth = zoomProgress * zoomProgress * (3 - 2 * zoomProgress);
    const overviewRadius = clamp((node.mag * 9 + 12) * point.scale * 0.08, 1.4, 5.2);
    const maxRadius = Math.min(size.width, size.height) * 0.29;
    const radius = lerp(overviewRadius, maxRadius, growth) * progress;
    const opacity = progress * fade;
    const warm = appearance.primary;
    const cool = appearance.accent;
    const surfaceRotation = time * appearance.rotationSpeed;
    if (radius < 1) return;

    const cached = detailTextureCache.current.get(node.id);
    const texture = cached ?? createDetailTexture(node);
    if (!cached) detailTextureCache.current.set(node.id, texture);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const outer = ctx.createRadialGradient(cx, cy, radius * 0.06, cx, cy, radius * 1.8);
    outer.addColorStop(0, "rgba(255,255,255,0.92)");
    outer.addColorStop(0.1, `${cool}b8`);
    outer.addColorStop(0.28, `${cool}68`);
    outer.addColorStop(0.56, `${warm}38`);
    outer.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = opacity * 0.88;
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.8, 0, Math.PI * 2);
    ctx.fill();

    const bloom = ctx.createRadialGradient(cx, cy, radius * 0.48, cx, cy, radius * 1.18);
    bloom.addColorStop(0, "rgba(255,255,255,0.72)");
    bloom.addColorStop(0.48, `${cool}72`);
    bloom.addColorStop(0.76, `${warm}48`);
    bloom.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = opacity * 0.72;
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.24, 0, Math.PI * 2);
    ctx.fill();

    if (appearance.form === "mist") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let index = 0; index < appearance.detailCount; index += 1) {
        const angle = (index / appearance.detailCount) * Math.PI * 2 + appearance.seed * 0.00001;
        const distance = radius * (0.76 + ((index + appearance.variant) % 4) * 0.12);
        const cloudX = cx + Math.cos(angle) * distance;
        const cloudY = cy + Math.sin(angle) * distance * (0.62 + appearance.asymmetry);
        const cloudRadius = radius * (0.15 + ((index + appearance.variant) % 5) * 0.035);
        const cloudGradient = ctx.createRadialGradient(cloudX, cloudY, 0, cloudX, cloudY, cloudRadius);
        cloudGradient.addColorStop(0, `${cool}40`);
        cloudGradient.addColorStop(0.5, `${warm}22`);
        cloudGradient.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = opacity * 0.42;
        ctx.fillStyle = cloudGradient;
        ctx.beginPath();
        ctx.ellipse(cloudX, cloudY, cloudRadius * 1.45, cloudRadius * 0.62, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.globalAlpha = opacity * 0.98;
    ctx.globalCompositeOperation = "source-over";
    traceStarSilhouette(ctx, cx, cy, radius, appearance, time);
    ctx.clip();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(surfaceRotation);
    ctx.drawImage(texture, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();

    if (appearance.form === "flame") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(surfaceRotation);
      ctx.globalCompositeOperation = "lighter";
      for (let index = 0; index < appearance.detailCount + 4; index += 1) {
        const tongueCount = appearance.detailCount + 4;
        const angle = (index / tongueCount) * Math.PI * 2 + appearance.seed * 0.00002;
        const length = radius * (0.07 + ((index * 17 + appearance.variant) % 6) * 0.04);
        const inner = radius * 0.88;
        const outer = inner + length * (0.65 + Math.sin(time * 0.0011 + index) * 0.18);
        const glowX = Math.cos(angle) * outer;
        const glowY = Math.sin(angle) * outer;
        const glowRadius = radius * (0.055 + (index % 3) * 0.018);
        const glow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowRadius);
        glow.addColorStop(0, `${index % 2 === 0 ? cool : warm}66`);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = opacity * (0.22 + (index % 3) * 0.04);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(Math.cos(angle) * inner, Math.sin(angle) * inner, glowRadius * 0.72, length * 0.58, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (appearance.form === "water") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(surfaceRotation);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = opacity * 0.1;
      ctx.filter = `blur(${Math.max(1, radius * 0.018)}px)`;
      for (let index = 0; index < 2 + (appearance.variant % 2); index += 1) {
        const band = ctx.createLinearGradient(-radius, radius * (0.08 + index * 0.16), radius, radius * (0.08 + index * 0.16));
        band.addColorStop(0, "rgba(0,0,0,0)");
        band.addColorStop(0.48, `${cool}55`);
        band.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = band;
        ctx.beginPath();
        ctx.ellipse(-radius * 0.08, radius * (0.1 + index * 0.16), radius * (0.62 + index * 0.08), radius * (0.15 + index * 0.035), -0.08 + index * 0.28, 0.12, Math.PI * 1.82);
        ctx.fill();
      }
      ctx.filter = "none";
      ctx.restore();
    } else if (appearance.form === "crystal") {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(surfaceRotation);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = opacity * 0.12;
      const rayCount = 5 + (appearance.variant % 3);
      for (let index = 0; index < rayCount; index += 1) {
        const angle = (index / rayCount) * Math.PI * 2 + appearance.seed * 0.00001;
        const x = Math.cos(angle) * radius * 0.62;
        const y = Math.sin(angle) * radius * 0.62;
        const shard = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.18);
        shard.addColorStop(0, `${cool}50`);
        shard.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = shard;
        ctx.beginPath();
        ctx.ellipse(x, y, radius * 0.06, radius * 0.17, angle, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawIntroWarp(ctx: CanvasRenderingContext2D, introLinear: number, time: number) {
    const warp = clamp(1 - introLinear / 0.9, 0, 1);
    if (warp <= 0.01) return;

    const cx = size.width / 2;
    const cy = size.height / 2;
    const maxRadius = Math.hypot(size.width, size.height) * 0.72;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    const aperture = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.min(size.width, size.height) * 0.44);
    aperture.addColorStop(0, `rgba(255,255,255,${0.44 * warp})`);
    aperture.addColorStop(0.035, `rgba(148,185,255,${0.38 * warp})`);
    aperture.addColorStop(0.2, `rgba(36,86,220,${0.16 * warp})`);
    aperture.addColorStop(0.56, "rgba(9,18,71,0.04)");
    aperture.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aperture;
    ctx.globalAlpha = warp;
    ctx.fillRect(0, 0, size.width, size.height);

    ctx.lineCap = "round";
    ctx.shadowBlur = 18;
    for (let i = 0; i < 34; i += 1) {
      const angle = (i / 34) * Math.PI * 2 + time * 0.06;
      const phase = (introLinear * 1.55 + (i % 11) / 11) % 1;
      const inner = 22 + phase * maxRadius * 0.58;
      const outer = Math.min(maxRadius, inner + 110 + 100 * warp);
      ctx.globalAlpha = (1 - phase) * warp * (i % 4 === 0 ? 0.2 : 0.09);
      ctx.strokeStyle = i % 4 === 0 ? "#d9e9ff" : "#4775ff";
      ctx.lineWidth = i % 4 === 0 ? 1.35 : 0.7;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner * 0.64);
      ctx.lineTo(cx + Math.cos(angle + 0.018) * outer, cy + Math.sin(angle + 0.018) * outer * 0.64);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  function getNodeAt(clientX: number, clientY: number) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let nearest: NodeItem | null = null;
    let nearestDistance = Infinity;
    nodes.forEach((node) => {
      const point = project(node.x, node.y, node.z);
      if (!point.visible) return;
      const hit = clamp((node.mag * 8 + 24) * Math.max(point.scale, 0.72), 24, 58);
      const distance = Math.hypot(point.x - x, point.y - y);
      if (distance < hit && distance < nearestDistance) {
        nearest = node;
        nearestDistance = distance;
      }
    });
    return nearest;
  }

  function aimCameraAtNode(node: NodeItem, zoom = 2.5) {
    const target = targetCameraRef.current;
    const targetYaw = Math.atan2(node.x, node.z);
    const targetZ = node.x * Math.sin(targetYaw) + node.z * Math.cos(targetYaw);
    target.yaw += normalizeAngle(targetYaw - target.yaw);
    target.pitch = clamp(Math.atan2(node.y, targetZ), -0.7, 0.7);
    target.zoom = Math.max(target.zoom, zoom);
  }

  function openDetail(node: NodeItem) {
    returnToNebulaRef.current = false;
    setAboutOpen(false);

    if (!detailOpenRef.current) {
      detailTransitionStartZoomRef.current = cameraRef.current.zoom;
      detailSwitchRef.current = null;
      if (detailSwitchTimerRef.current) window.clearTimeout(detailSwitchTimerRef.current);
      detailSwitchTimerRef.current = null;
      setDetailSwitching(false);
      setSelectedId(node.id);
    } else if (selectedRef.current && selectedRef.current !== node.id) {
      // Start switching animation on old content first
      detailSwitchRef.current = { from: selectedRef.current, to: node.id, startedAt: performance.now() };
      if (detailSwitchTimerRef.current) window.clearTimeout(detailSwitchTimerRef.current);
      setDetailSwitching(true);
      // Switch to new content only after the fade-out animation completes (~260ms)
      detailSwitchTimerRef.current = window.setTimeout(() => {
        setSelectedId(node.id);
        setDetailSwitching(false);
        detailSwitchTimerRef.current = null;
      }, 260);
    }
    lastSelectedRef.current = node.id;
    aimCameraAtNode(node);
    setDetailOpen(true);
  }

  function fadeOutDetailPanel() {
    const fadingId = selectedRef.current;
    if (detailFadeTimerRef.current) window.clearTimeout(detailFadeTimerRef.current);
    if (!fadingId) return;
    detailFadeTimerRef.current = window.setTimeout(() => {
      if (!detailOpenRef.current && selectedRef.current === fadingId) {
        selectedRef.current = null;
        setSelectedId(null);
      }
      detailFadeTimerRef.current = null;
    }, 760);
  }

  function exitDetailToNebula() {
    returnToNebulaRef.current = false;
    setAboutOpen(false);
    detailTransitionStartZoomRef.current = null;
    detailSwitchRef.current = null;
    if (detailSwitchTimerRef.current) window.clearTimeout(detailSwitchTimerRef.current);
    detailSwitchTimerRef.current = null;
    setDetailSwitching(false);
    setDetailOpen(false);
    hoveredRef.current = null;
    setHoveredId(null);
    lastSelectedRef.current = null;
    fadeOutDetailPanel();
  }

  function applyZoom(zoom: number, deferTransitions = false) {
    returnToNebulaRef.current = false;
    const nextZoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM);
    targetCameraRef.current.zoom = nextZoom;

    if (!deferTransitions && detailOpenRef.current && nextZoom <= DETAIL_EXIT_ZOOM) {
      exitDetailToNebula();
    }
  }

  function settleZoom() {
    const zoom = targetCameraRef.current.zoom;

    if (detailOpenRef.current && zoom <= DETAIL_SNAP_OUT_ZOOM) {
      returnToNebulaRef.current = true;
      targetCameraRef.current.zoom = HOME_ZOOM;
    }
  }

  function focusNode(node: NodeItem) {
    openDetail(node);
  }

  function toggleAbout() {
    setAboutOpen((open) => !open);
  }

  function resetFocus() {
    setAboutOpen(false);
    if (detailOpenRef.current) {
      returnToNebulaRef.current = true;
      targetCameraRef.current.zoom = HOME_ZOOM;
      return;
    }
    returnToNebulaRef.current = false;
    setSelectedId(null);
    lastSelectedRef.current = null;
    targetCameraRef.current = { yaw: -0.18, pitch: 0.05, zoom: HOME_ZOOM };
  }

  function setZoomFromClientY(clientY: number, deferTransitions = false) {
    const rail = document.querySelector(".zoom-track");
    if (!(rail instanceof HTMLElement)) return;
    const rect = rail.getBoundingClientRect();
    const progress = clamp((clientY - rect.top) / rect.height, 0, 1);
    const zoom = MAX_ZOOM - progress * (MAX_ZOOM - MIN_ZOOM);
    applyZoom(zoom, deferTransitions);
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    userInteractedRef.current = true;
    canvasRef.current?.setPointerCapture(event.pointerId);
    const target = targetCameraRef.current;
    dragRef.current = {
      active: true,
      x: event.clientX,
      y: event.clientY,
      yaw: target.yaw,
      pitch: target.pitch,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const node = getNodeAt(event.clientX, event.clientY);
    const nextHovered = node?.id ?? null;
    if (nextHovered !== hoveredRef.current) {
      hoveredRef.current = nextHovered;
      setHoveredId(nextHovered);
    }

    const drag = dragRef.current;
    if (!drag.active) return;
    const target = targetCameraRef.current;
    target.yaw = drag.yaw + (event.clientX - drag.x) * 0.0038;
    target.pitch = clamp(drag.pitch + (event.clientY - drag.y) * 0.0028, -0.7, 0.7);
  }

  function handlePointerUp(event: PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    const moved = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    dragRef.current.active = false;
    if (moved < 5) {
      const node = getNodeAt(event.clientX, event.clientY);
      if (node) {
        openDetail(node);
      }
    }
  }

  function handleWheel(event: WheelEvent<HTMLElement>) {
    userInteractedRef.current = true;
    event.preventDefault();
    const target = targetCameraRef.current;
    const deltaUnit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size.height : 1;
    const delta = clamp(event.deltaY * deltaUnit, -480, 480);
    applyZoom(target.zoom * Math.exp(-delta * 0.0005));
    if (zoomSettleTimerRef.current) window.clearTimeout(zoomSettleTimerRef.current);
    zoomSettleTimerRef.current = window.setTimeout(() => {
      settleZoom();
      zoomSettleTimerRef.current = null;
    }, 220);
  }

  function handleDetailPanelPointerDown(event: PointerEvent<HTMLElement>) {
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("a,button")) return;
    const panel = event.currentTarget;
    if (panel.scrollHeight <= panel.clientHeight) return;
    detailScrollDragRef.current = { active: true, y: event.clientY, scrollTop: panel.scrollTop };
    panel.setPointerCapture(event.pointerId);
    panel.classList.add("is-scroll-dragging");
  }

  function handleDetailPanelPointerMove(event: PointerEvent<HTMLElement>) {
    const drag = detailScrollDragRef.current;
    if (!drag.active) return;
    event.preventDefault();
    event.currentTarget.scrollTop = drag.scrollTop - (event.clientY - drag.y);
  }

  function handleDetailPanelPointerUp(event: PointerEvent<HTMLElement>) {
    if (!detailScrollDragRef.current.active) return;
    detailScrollDragRef.current.active = false;
    event.currentTarget.releasePointerCapture(event.pointerId);
    event.currentTarget.classList.remove("is-scroll-dragging");
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const term = query.trim().toLowerCase();
    if (!term) return;
    const match = nodes.find((node) => matchesQuery(node, term));
    if (match) focusNode(match);
  }

  const selectedRelations = selectedId ? relations.filter((relation) => relation.source === selectedId || relation.target === selectedId) : [];
  const selectedResource = selectedId ? resourceLinks[selectedId] : null;
  return (
    <main className={`universe-shell${isEntering ? " is-entering" : ""}${detailOpen ? " detail-open" : ""}${aboutOpen ? " about-open" : ""}`} ref={shellRef}>
      <canvas
        ref={canvasRef}
        className="universe-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        aria-label="AI-Galaxy 宇宙"
      />

      <header className="site-title">
        <strong>AI-Galaxy</strong>
      </header>

      <form className="search-panel" onSubmit={handleSearch}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search AI-Galaxy stars" aria-label="搜索模型或应用" />
        <button type="submit">定位</button>
      </form>

      <nav className="lens-bar" aria-label="星图视角">
        {lenses.map((item) => (
          <button key={item.id} className={lens === item.id ? "active" : ""} onClick={() => setLens(item.id)}>
            {item.label}
          </button>
        ))}
      </nav>

      <button className="focus-button" type="button" onClick={resetFocus}>
        回到星云
      </button>

      <div className="zoom-rail" aria-label="缩放控制">
        <div
          className="zoom-track"
          onWheel={handleWheel}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            zoomDraggingRef.current = true;
            setZoomFromClientY(event.clientY, true);
          }}
          onPointerMove={(event) => {
            if (event.buttons === 1) setZoomFromClientY(event.clientY, true);
          }}
          onPointerUp={() => {
            zoomDraggingRef.current = false;
            settleZoom();
          }}
          onPointerCancel={() => {
            zoomDraggingRef.current = false;
            settleZoom();
          }}
        >
          <span ref={zoomHandleRef} className="zoom-handle" style={{ top: `${((MAX_ZOOM - HOME_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100}%` }} />
        </div>
        <button className="about-button" type="button" onClick={toggleAbout} aria-label="关于本站" aria-expanded={aboutOpen}>
          ?
        </button>
      </div>

      <section
        ref={detailPanelRef}
        className={`info-panel detail-panel${aboutOpen || (selectedNode && detailOpen) ? " open" : ""}${aboutOpen ? " about-panel" : ""}${detailSwitching ? " is-switching" : ""}`}
        aria-label="星体详情"
        onPointerDown={handleDetailPanelPointerDown}
        onPointerMove={handleDetailPanelPointerMove}
        onPointerUp={handleDetailPanelPointerUp}
        onPointerCancel={handleDetailPanelPointerUp}
      >
        {aboutOpen ? (
          <>
            <div className="info-topline">
              <span>ABOUT THE MAP</span>
              <span>AI-Galaxy</span>
            </div>
            <div className="info-heading">
              <h1>关于这张星图</h1>
            </div>
            <div className="info-meta">
              <div>
                <small>开发时间</small>
                <strong>@2026</strong>
              </div>
              <div>
                <small>开发人员</small>
                <strong>MajorSam</strong>
              </div>
            </div>
            <h2 className="about-section-title">创建意义</h2>
            <p>AI 模型、应用和开发平台正在快速增长，但它们之间的关系越来越难以被一张传统列表讲清。这张星图希望把复杂的 AI 生态转化为空间关系，让每一个模型、应用和平台都能被看见、比较和理解。</p>
            <h2 className="about-section-title">开发者寄语</h2>
            <p>我希望这里不是一个堆满参数的目录，而是一张可以慢慢探索的知识地图。你可以从一个熟悉的名字出发，沿着归属、竞品、集成和相似关系，找到下一个值得了解的 AI。</p>
            <dl>
              <div>
                <dt>参考项目</dt>
                <dd>100,000 Stars、AI Agents Map、Cosmograph、Sigma.js</dd>
              </div>
              <div>
                <dt>当前内容</dt>
                <dd>{nodes.length} 个 AI 星点，{relations.length} 条关系线</dd>
              </div>
            </dl>
            <a className="resource-link" href="https://github.com/SJ3199" target="_blank" rel="noreferrer">
              <span>访问 MajorSam 的 GitHub</span>
              <span aria-hidden="true">↗</span>
            </a>
          </>
        ) : selectedNode && (
          <>
            <div className="info-topline">
              <span>AI RESOURCE</span>
              <span>{typeLabels[selectedNode.type]}</span>
            </div>
            <div className="info-heading">
              <h1>{selectedNode.name}</h1>
            </div>
            <div className="info-meta">
              <div>
                <small>类型</small>
                <strong>{typeLabels[selectedNode.type]}</strong>
              </div>
              <div>
                <small>归属</small>
                <strong>{selectedNode.galaxy}</strong>
              </div>
            </div>
            <p>{selectedNode.summary}</p>
            {selectedResource && (
              <a className="resource-link" href={selectedResource.url} target="_blank" rel="noreferrer">
                <span>{selectedResource.label}</span>
                <span aria-hidden="true">↗</span>
              </a>
            )}
            <dl>
              <div>
                <dt>适合</dt>
                <dd>{selectedNode.bestFor}</dd>
              </div>
            </dl>
            <div className="capability-row">
              {selectedNode.capabilities.map((capability) => (
                <span key={capability}>{capability}</span>
              ))}
            </div>
            <div className="mini-columns">
              <div>
                <h2>优势</h2>
                {selectedNode.pros.map((item) => (
                  <small key={item}>{item}</small>
                ))}
              </div>
              <div>
                <h2>短板</h2>
                {selectedNode.cons.map((item) => (
                  <small key={item}>{item}</small>
                ))}
              </div>
            </div>
            <div className="relation-list">
              {selectedRelations.map((relation) => {
                const otherId = relation.source === selectedId ? relation.target : relation.source;
                const otherNode = nodeMap.get(otherId);
                if (!otherNode) return null;
                return (
                  <button key={`${relation.source}-${relation.target}`} type="button" onClick={() => focusNode(otherNode)}>
                    <span>{relationLabels[relation.type]}</span>
                    {otherNode.name}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </section>

      <footer className="map-readout">
        <span>{nodes.length} AI-Galaxy stars</span>
        <span>{relations.length} relation lines</span>
      </footer>
      <div className="site-credits">
        <span>@2026 MajorSam</span>
        <span>参考 100,000 Stars · AI Agents Map · Cosmograph · Sigma.js</span>
        <a href="https://github.com/SJ3199" target="_blank" rel="noreferrer" aria-label="SJ3199 GitHub">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.4a9.6 9.6 0 0 0-3.04 18.71c.48.09.66-.21.66-.46v-1.63c-2.68.58-3.25-1.29-3.25-1.29-.44-1.14-1.07-1.44-1.07-1.44-.87-.6.07-.59.07-.59.96.07 1.47.99 1.47.99.86 1.47 2.26 1.05 2.81.8.09-.62.34-1.05.61-1.29-2.14-.24-4.39-1.07-4.39-4.77 0-1.05.38-1.9 1-2.57-.1-.24-.43-1.22.1-2.54 0 0 .81-.26 2.64.98a9.18 9.18 0 0 1 4.8 0c1.83-1.24 2.64-.98 2.64-.98.53 1.32.2 2.3.1 2.54.62.67 1 1.52 1 2.57 0 3.71-2.26 4.52-4.41 4.76.35.3.66.88.66 1.78v2.64c0 .25.17.55.67.46A9.6 9.6 0 0 0 12 2.4Z" />
          </svg>
        </a>
      </div>
    </main>
  );
}
