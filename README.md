# 🚀 小红书自动发文系统 - 方案 A：完整独立应用

> **特点**：全自动流程，独立运行，无需 OpenClaw 交互

## 架构

```
小红书首页热搜 ──┐
                │  爬虫（Playwright）
小红书发现页 ──┘
    ⬇️
关键词 (去重 + 分类)
    ⬇️
AI 文案生成（GPT-5.1）
    ⬇️
图片搜索与下载（Pexels/小红书）
    ⬇️
自动发布（Playwright + 网页操作）
```

## 快速开始

### 1. 安装依赖

```bash
cd /Users/john/.openclaw/workspace/xhs-auto-poster-scheme-a
npm install
npm run playwright:install
```

### 2. 运行完整流程

```bash
npm run dev
```

或者分步运行：

```bash
npm run crawl      # 第 1 步：爬取关键词
npm run generate   # 第 2 步：生成文案
npm run publish    # 第 3 步：发布文案
```

## 输出

**关键词数据**：`data/keywords.json`
```json
[
  {
    "name": "护肤秘诀",
    "category": "护肤",
    "hotness": 95,
    "count": 12500
  }
]
```

**生成的文案**：`data/generated/posts.json`
```json
[
  {
    "keyword": "护肤秘诀",
    "category": "护肤",
    "variant": 1,
    "title": "护肤秘诀，我的真实看法",
    "content": "...",
    "topics": ["护肤秘诀", "护肤", "分享", "干货"]
  }
]
```

**发布报告**：`data/generated/publish-report.json`

## 功能详解

### 爬虫模块 (`crawler.ts`)

- **首页热搜**：爬取小红书首页的实时热搜榜
- **发现页话题**：爬取发现页的热门话题
- **自动分类**：根据关键词内容自动分类为：
  - 护肤、生活、穿搭、大学生就业、健康保健、情感观点
- **热度排序**：按热度排序，获取 Top 20

### 文案生成模块 (`generator.ts`)

为每个关键词生成 **5 个不同风格**的文案：

1. **专业知识分享** - 深度分析型，提供数据支持
2. **生活方式分享** - 日常化，亲切感
3. **情感观点输出** - 引发共鸣和讨论
4. **实用建议** - 干货型，可操作建议
5. **故事叙述** - 个人经历，具有吸引力

### 图片下载模块

- 支持从 **Pexels** 搜索下载
- 支持从 **小红书** 爬取相关图片
- 自动本地化存储

### 发布模块 (`publisher.ts`)

- 用 Playwright 自动打开小红书创作页
- 自动填写：标题、正文、上传图片、添加话题
- **自动点击发布按钮** ✅
- 支持批量发布，可配置发布间隔
- 生成详细的发布报告（成功率、失败分析等）

## 配置

编辑 `src/generator.ts` 中的 `accountProfile` 对象：

```typescript
private accountProfile = {
  style: ["专业知识分享", "生活方式/日常", "情感/观点输出"],
  audience: ["大学生", "职场人士", "年轻女性"],
  focus: ["大学生就业", "健康保健", "个人成长"],
};
```

## 说明事项

⚠️ **首次运行**：
- 浏览器会要求登录小红书
- 在打开的浏览器中手动登录一次
- 登录态会被保存，后续自动使用

⚠️ **小红书反爬**：
- 如果遇到验证码，需要手动处理
- 可以调整爬虫的等待时间和延迟

⚠️ **AI 文案生成**：
- 目前使用模拟数据，需要集成 OpenClaw 的 GPT-5.1
- 或者调用你本地 OpenClaw 实例的 API

## 开发路线图

- [ ] 集成 OpenClaw GPT-5.1 API 调用
- [ ] 实现 Pexels 图片搜索 API
- [ ] 添加小红书图片爬虫
- [ ] 支持发布排期（定时发布）
- [ ] 添加 Web 管理界面
- [ ] 支持自定义分类规则
- [ ] 添加文案质量评分

## 故障排查

**问题**：浏览器无法打开
```bash
# 检查 Playwright 是否正确安装
npm run playwright:install
```

**问题**：小红书登录过期
```bash
# 删除旧的登录信息
rm -rf /Users/john/.openclaw/workspace/.xhs-profile
# 重新运行，手动登录
```

**问题**：爬虫找不到元素
```
小红书经常更新 UI，需要调整选择器
编辑 crawler.ts 中的 querySelector 选择器
```

## 许可证

MIT
