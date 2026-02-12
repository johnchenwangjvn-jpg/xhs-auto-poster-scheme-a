#!/usr/bin/env ts-node
/**
 * 小红书自动发文系统 - 方案 A
 * 完整独立应用：爬虫 → 分类 → AI生成 → 发布
 */

import { XhsCrawler } from "./crawler";
import { PostGenerator, ImageDownloader } from "./generator";
import { Publisher } from "./publisher";
import * as fs from "fs";
import * as path from "path";

const args = process.argv.slice(2);
const command = args[0] || "all";

async function runCrawler() {
  const crawler = new XhsCrawler();
  try {
    await crawler.initialize();
    await crawler.fetchAllKeywords();
  } finally {
    await crawler.close();
  }
}

async function runGenerator() {
  const generator = new PostGenerator();
  const keywordsPath = path.join(__dirname, "../data/keywords.json");

  if (!fs.existsSync(keywordsPath)) {
    console.error("❌ 请先运行爬虫: npm run dev crawl");
    process.exit(1);
  }

  const keywords = JSON.parse(fs.readFileSync(keywordsPath, "utf-8"));
  await generator.generateForKeywords(keywords, 10);
}

async function runPublisher() {
  const publisher = new Publisher();
  const postsPath = path.join(__dirname, "../data/generated/posts.json");

  if (!fs.existsSync(postsPath)) {
    console.error("❌ 请先生成文案: npm run dev generate");
    process.exit(1);
  }

  const posts = JSON.parse(fs.readFileSync(postsPath, "utf-8"));
  const postsWithStatus = posts.map((p: any) => ({
    ...p,
    status: "pending",
  }));

  try {
    await publisher.initialize();
    await publisher.publishBatch(postsWithStatus, 10);
    console.log(publisher.getReport());
  } finally {
    await publisher.close();
  }
}

async function runAll() {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║     小红书自动发文系统 - 方案 A：完整独立应用             ║
║                                                           ║
║  流程：爬虫 → 分类 → AI生成 → 图片搜索 → 自动发布        ║
╚═══════════════════════════════════════════════════════════╝
  `);

  try {
    // 步骤 1: 爬虫
    console.log("第 1 步：爬取小红书热搜和热门话题...");
    await runCrawler();

    console.log("\n");

    // 步骤 2: AI 生成
    console.log("第 2 步：为关键词生成文案...");
    await runGenerator();

    console.log("\n");

    // 步骤 3: 发布
    console.log("第 3 步：自动发布文案...");
    await runPublisher();

    console.log(`
╔═══════════════════════════════════════════════════════════╗
║                  ✅ 任务完成！                            ║
╚═══════════════════════════════════════════════════════════╝
    `);
  } catch (error) {
    console.error("❌ 执行出错:", error);
    process.exit(1);
  }
}

// 处理命令
switch (command) {
  case "crawl":
    runCrawler();
    break;
  case "generate":
    runGenerator();
    break;
  case "publish":
    runPublisher();
    break;
  case "all":
  default:
    runAll();
    break;
}
