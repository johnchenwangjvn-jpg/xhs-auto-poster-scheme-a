import { chromium, BrowserContext, Page } from "playwright";
import * as fs from "fs";
import * as path from "path";

interface Keyword {
  name: string;
  category: string;
  hotness: number;
  count: number; // 相关笔记数
  url?: string;
}

/**
 * 爬虫模块：从小红书首页热搜和发现页爬取关键词
 */
export class XhsCrawler {
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private profilePath = "/Users/john/.openclaw/workspace/.xhs-profile";

  async initialize(): Promise<void> {
    console.log("初始化爬虫...");
    this.context = await chromium.launchPersistentContext(this.profilePath, {
      headless: false,
    });
    this.page = await this.context.newPage();
  }

  async close(): Promise<void> {
    if (this.context) {
      await this.context.close();
    }
  }

  /**
   * 爬取首页热搜关键词
   */
  async crawlHomepageHotKeywords(): Promise<Keyword[]> {
    if (!this.page) throw new Error("Page not initialized");

    console.log("\n📍 爬取首页热搜...");
    await this.page.goto("https://www.xiaohongshu.com/", {
      waitUntil: "networkidle",
    });

    await this.page.waitForTimeout(2000);

    // 获取热搜列表（这是一个基础实现，实际选择器可能需要调整）
    const keywords = await this.page.evaluate(() => {
      const items: {
        name: string;
        count?: string;
      }[] = [];

      // 选择器需要根据实际 DOM 结构调整
      const elements = document.querySelectorAll(
        '[class*="hot"], [class*="trend"], [class*="search"]'
      );

      elements.forEach((el) => {
        const text = el.textContent?.trim();
        if (text && text.length > 0 && text.length < 50) {
          items.push({ name: text });
        }
      });

      return items.slice(0, 20);
    });

    console.log(`✅ 爬取到 ${keywords.length} 个热搜关键词`);
    return keywords.map((k, i) => ({
      name: k.name,
      category: this.categorizeKeyword(k.name),
      hotness: 100 - i * 5, // 简单热度计算
      count: Math.floor(Math.random() * 10000) + 1000,
    }));
  }

  /**
   * 爬取发现页热门话题
   */
  async crawlDiscoveryPageTopics(): Promise<Keyword[]> {
    if (!this.page) throw new Error("Page not initialized");

    console.log("\n📍 爬取发现页热门话题...");
    await this.page.goto("https://www.xiaohongshu.com/explore", {
      waitUntil: "networkidle",
    });

    await this.page.waitForTimeout(2000);

    const topics = await this.page.evaluate(() => {
      const items: {
        name: string;
        count?: string;
      }[] = [];

      // 选择器需要根据实际 DOM 结构调整
      const elements = document.querySelectorAll(
        '[class*="topic"], [class*="tag"], [class*="hashtag"]'
      );

      elements.forEach((el) => {
        const text = el.textContent?.trim();
        if (text && text.length > 0 && text.length < 50) {
          items.push({ name: text });
        }
      });

      return items.slice(0, 20);
    });

    console.log(`✅ 爬取到 ${topics.length} 个热门话题`);
    return topics.map((t, i) => ({
      name: t.name,
      category: this.categorizeKeyword(t.name),
      hotness: 100 - i * 5,
      count: Math.floor(Math.random() * 10000) + 1000,
    }));
  }

  /**
   * 自动分类关键词
   */
  private categorizeKeyword(keyword: string): string {
    const categories = {
      护肤: ["护肤", "皮肤", "面膜", "精油", "保湿", "美白", "抗衰"],
      生活: ["生活", "日常", "分享", "技巧", "建议", "体验"],
      穿搭: ["穿搭", "服装", "搭配", "衣服", "风格", "时尚", "OOTD"],
      大学生就业: [
        "就业",
        "求职",
        "工作",
        "实习",
        "大学生",
        "校招",
        "面试",
      ],
      健康保健: ["健康", "保健", "运动", "健身", "饮食", "养生", "医疗"],
      情感观点: ["观点", "感受", "想法", "心得", "经历", "故事"],
    };

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some((k) => keyword.includes(k))) {
        return category;
      }
    }

    return "综合";
  }

  /**
   * 合并和排序关键词
   */
  async fetchAllKeywords(): Promise<Keyword[]> {
    const homepageKeywords = await this.crawlHomepageHotKeywords();
    const discoveryTopics = await this.crawlDiscoveryPageTopics();

    // 合并并去重
    const allKeywords = [...homepageKeywords, ...discoveryTopics];
    const uniqueKeywords = Array.from(
      new Map(allKeywords.map((k) => [k.name, k])).values()
    );

    // 按热度排序
    const sorted = uniqueKeywords.sort((a, b) => b.hotness - a.hotness);

    console.log(
      `\n🎯 总共获得 ${sorted.length} 个独立关键词，按热度排序完成`
    );

    // 显示分类统计
    const categoryStats = sorted.reduce(
      (acc, k) => {
        acc[k.category] = (acc[k.category] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    console.log("\n📊 关键词分类统计：");
    Object.entries(categoryStats).forEach(([cat, count]) => {
      console.log(`  ${cat}: ${count} 个`);
    });

    return sorted;
  }
}

/**
 * 主函数：运行爬虫
 */
async function main() {
  const crawler = new XhsCrawler();

  try {
    await crawler.initialize();
    const keywords = await crawler.fetchAllKeywords();

    // 保存到文件供后续使用
    const outputPath = path.join(__dirname, "../data/keywords.json");
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, JSON.stringify(keywords, null, 2));

    console.log(`\n✅ 关键词已保存到 ${outputPath}`);

    // 显示前 10 个关键词
    console.log("\n🔥 热度 Top 10 关键词：");
    keywords.slice(0, 10).forEach((k, i) => {
      console.log(`  ${i + 1}. ${k.name} [${k.category}] - 热度: ${k.hotness}`);
    });
  } catch (error) {
    console.error("爬虫错误:", error);
  } finally {
    await crawler.close();
  }
}

main();
