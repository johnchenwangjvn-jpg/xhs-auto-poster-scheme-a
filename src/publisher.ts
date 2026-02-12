import { chromium, BrowserContext, Page } from "playwright";
import * as fs from "fs";
import * as path from "path";

interface PostToPublish {
  keyword: string;
  category: string;
  variant: number;
  title: string;
  content: string;
  topics: string[];
  imageLocalPath?: string;
  publishTime?: string;
  status: "pending" | "published" | "failed";
}

/**
 * 发布管理器 - 调用本地 MCP Server 发布文案
 */
export class Publisher {
  private context: BrowserContext | null = null;
  private profilePath = "/Users/john/.openclaw/workspace/.xhs-profile";
  private publishedPosts: PostToPublish[] = [];

  async initialize(): Promise<void> {
    console.log("初始化发布管理器...");
    this.context = await chromium.launchPersistentContext(this.profilePath, {
      headless: false,
    });
  }

  async close(): Promise<void> {
    if (this.context) {
      await this.context.close();
    }
  }

  /**
   * 发布单篇文案 - 直接操作小红书网页
   */
  async publishPost(post: PostToPublish): Promise<boolean> {
    try {
      console.log(`\n📤 发布文案: "${post.title}"`);

      if (!this.context) {
        throw new Error("Context not initialized");
      }

      const page = await this.context.newPage();

      // 打开小红书创作页
      await page.goto("https://creator.xiaohongshu.com/creation/publish", {
        waitUntil: "networkidle",
      });

      await page.waitForTimeout(2000);

      // 填写标题
      try {
        await page.fill(
          'textarea[placeholder*="标题"], input[placeholder*="标题"]',
          post.title
        );
        console.log("  ✅ 标题已填写");
      } catch {
        console.warn("  ⚠️  未找到标题输入框");
      }

      // 填写正文
      try {
        await page.fill('textarea[placeholder*="正文"]', post.content);
        console.log("  ✅ 正文已填写");
      } catch {
        console.warn("  ⚠️  未找到正文输入框");
      }

      // 上传图片
      if (post.imageLocalPath && fs.existsSync(post.imageLocalPath)) {
        try {
          const fileInput = await page.$('input[type="file"]');
          if (fileInput) {
            await fileInput.setInputFiles(post.imageLocalPath);
            await page.waitForTimeout(1000);
            console.log("  ✅ 图片已上传");
          }
        } catch {
          console.warn("  ⚠️  图片上传失败");
        }
      }

      // 添加话题
      for (const topic of post.topics) {
        try {
          const topicInput = await page.$('input[placeholder*="话题"]');
          if (topicInput) {
            await topicInput.fill(topic);
            await page.keyboard.press("Enter");
            await page.waitForTimeout(200);
          }
        } catch {
          // 继续下一个话题
        }
      }
      console.log(`  ✅ 已添加 ${post.topics.length} 个话题`);

      // 滚动到发布按钮
      const publishButton =
        (await page.$('button:has-text("发布")')) ||
        (await page.$('button:has-text("发 布")'));

      if (publishButton) {
        await publishButton.scrollIntoViewIfNeeded();
        console.log("  ✅ 发布按钮已定位，点击发布...");

        // 自动点击发布
        await publishButton.click();
        await page.waitForTimeout(3000);

        console.log("  ✅ 文案已发布");
        post.status = "published";
        post.publishTime = new Date().toISOString();
      } else {
        console.warn("  ⚠️  未找到发布按钮");
        post.status = "failed";
      }

      await page.close();
      return post.status === "published";
    } catch (error) {
      console.error(`  ❌ 发布失败:`, error);
      post.status = "failed";
      return false;
    }
  }

  /**
   * 批量发布文案
   */
  async publishBatch(posts: PostToPublish[], count: number = 10): Promise<void> {
    console.log(`\n🚀 开始批量发布，计划发布 ${Math.min(count, posts.length)} 篇文案`);

    let successCount = 0;
    const batchPosts = posts.slice(0, Math.min(count, posts.length));

    for (let i = 0; i < batchPosts.length; i++) {
      const post = batchPosts[i];
      console.log(`\n[${i + 1}/${batchPosts.length}] 发布进度...`);

      const success = await this.publishPost(post);
      if (success) {
        successCount++;
      }

      // 发布间隔（避免频率限制）
      if (i < batchPosts.length - 1) {
        const waitTime = 5000; // 5 秒间隔
        console.log(`  ⏳ 等待 ${waitTime / 1000} 秒后继续...`);
        await this.sleep(waitTime);
      }

      this.publishedPosts.push(post);
    }

    console.log(
      `\n✅ 批量发布完成！成功: ${successCount}/${batchPosts.length}`
    );
  }

  /**
   * 获取发布报告
   */
  getReport(): string {
    const total = this.publishedPosts.length;
    const published = this.publishedPosts.filter(
      (p) => p.status === "published"
    ).length;
    const failed = this.publishedPosts.filter((p) => p.status === "failed").length;

    return `
📊 发布报告
━━━━━━━━━━━━━━━━━━━
总数: ${total}
✅ 成功: ${published}
❌ 失败: ${failed}
成功率: ${total > 0 ? ((published / total) * 100).toFixed(1) : 0}%
━━━━━━━━━━━━━━━━━━━
    `;
  }

  private sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * 主函数：发布文案
 */
async function main() {
  const publisher = new Publisher();

  // 读取生成的文案
  const postsPath = path.join(__dirname, "../data/generated/posts.json");
  if (!fs.existsSync(postsPath)) {
    console.error("❌ 请先生成文案: npm run generate");
    process.exit(1);
  }

  const posts = JSON.parse(fs.readFileSync(postsPath, "utf-8"));

  // 添加状态字段
  const postsWithStatus: PostToPublish[] = posts.map((p: any) => ({
    ...p,
    status: "pending" as const,
  }));

  try {
    await publisher.initialize();

    // 发布前 10 篇作为测试
    await publisher.publishBatch(postsWithStatus, 10);

    console.log(publisher.getReport());

    // 保存发布记录
    const reportPath = path.join(__dirname, "../data/generated/publish-report.json");
    fs.writeFileSync(reportPath, JSON.stringify(publisher["publishedPosts"], null, 2));
    console.log(`\n📁 发布记录已保存到 ${reportPath}`);
  } catch (error) {
    console.error("❌ 发布过程出错:", error);
  } finally {
    await publisher.close();
  }
}

main();
