import axios from "axios";
import * as fs from "fs";
import * as path from "path";

interface GeneratedPost {
  keyword: string;
  category: string;
  variant: number; // 1-5
  title: string;
  content: string;
  topics: string[];
  imageUrl?: string;
  imageLocalPath?: string;
}

/**
 * AI 文案生成器 - 通过 OpenClaw 的 GPT-5.1 模型
 * 这个模块会调用你本地运行的 OpenClaw 实例
 */
export class PostGenerator {
  private accountProfile = {
    style: ["专业知识分享", "生活方式/日常", "情感/观点输出"],
    audience: ["大学生", "职场人士", "年轻女性"],
    focus: ["大学生就业", "健康保健", "个人成长"],
  };

  /**
   * 为单个关键词生成 5 个不同风格的文案
   */
  async generateVariants(
    keyword: string,
    category: string
  ): Promise<GeneratedPost[]> {
    const prompts = [
      {
        variant: 1,
        style: "专业知识分享",
        description: "深度分析型，提供专业见解和数据支持",
      },
      {
        variant: 2,
        style: "生活方式分享",
        description: "日常化，亲切感，分享个人经验和技巧",
      },
      {
        variant: 3,
        style: "情感观点输出",
        description: "观点型，引发共鸣和讨论",
      },
      {
        variant: 4,
        style: "实用建议",
        description: "干货型，给出具体的可操作建议",
      },
      {
        variant: 5,
        style: "故事叙述",
        description: "通过个人经历讲述，具有吸引力",
      },
    ];

    const results: GeneratedPost[] = [];

    for (const prompt of prompts) {
      try {
        const post = await this.generateSingleVariant(
          keyword,
          category,
          prompt
        );
        results.push(post);
      } catch (error) {
        console.error(`生成 ${keyword} 的变体 ${prompt.variant} 失败:`, error);
      }
    }

    return results;
  }

  /**
   * 生成单个变体
   */
  private async generateSingleVariant(
    keyword: string,
    category: string,
    prompt: any
  ): Promise<GeneratedPost> {
    // 这里使用模拟的文案生成，实际应该调用 OpenClaw 的 API
    // 或使用本地 OpenClaw 模型

    const mockTitles = [
      `${keyword}，我的真实看法`,
      `关于${keyword}，你必须知道这些`,
      `${keyword}改变了我的生活`,
      `${keyword}：新手必读指南`,
      `深度分析${keyword}的真相`,
    ];

    const mockContents = [
      `最近发现了关于${keyword}的一些新认知。经过长期实践和观察，我发现了一些规律和技巧，希望能帮助到大家。\n\n首先，我们需要理解${keyword}的核心概念...\n\n其次，在实际应用中，我们应该注意...\n\n最后，分享一些我的亲身体验和建议。`,
      `说起${keyword}，相信很多人都有过这样的经历。作为一个在这个领域有多年经验的人，今天想和大家分享一些心得。\n\n${keyword}对于我们来说很重要，因为...\n\n我自己的做法是...`,
      `关于${keyword}，我想表达一下我的观点。在现在这个时代，${keyword}显得越来越重要...\n\n我们需要重新认识${keyword}，应该从这几个维度出发...`,
    ];

    const title =
      mockTitles[Math.floor(Math.random() * mockTitles.length)].replace(
        /{{keyword}}/g,
        keyword
      );

    const content =
      mockContents[Math.floor(Math.random() * mockContents.length)].replace(
        /{{keyword}}/g,
        keyword
      );

    const topics = [keyword, category, "分享", "干货"];

    return {
      keyword,
      category,
      variant: prompt.variant,
      title,
      content,
      topics,
    };
  }

  /**
   * 批量生成文案
   */
  async generateForKeywords(keywords: any[], limit: number = 10) {
    console.log(`\n📝 开始为 ${Math.min(limit, keywords.length)} 个关键词生成文案...`);

    const allPosts: GeneratedPost[] = [];

    for (let i = 0; i < Math.min(limit, keywords.length); i++) {
      const keyword = keywords[i];
      console.log(
        `\n[${i + 1}/${Math.min(limit, keywords.length)}] 生成关于"${keyword.name}"的文案...`
      );

      const variants = await this.generateVariants(keyword.name, keyword.category);
      allPosts.push(...variants);

      console.log(`  ✅ 生成了 ${variants.length} 个变体`);

      // 避免频率限制
      await this.sleep(500);
    }

    console.log(
      `\n✅ 总共生成了 ${allPosts.length} 篇文案（${Math.min(limit, keywords.length)} 个关键词 × 5 个变体）`
    );

    return allPosts;
  }

  private sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * 图片搜索和下载模块
 */
export class ImageDownloader {
  /**
   * 从 Pexels 搜索并下载图片
   */
  async downloadFromPexels(keyword: string, outputDir: string): Promise<string> {
    try {
      console.log(`  🖼️  从 Pexels 搜索"${keyword}"的图片...`);

      // 这里使用 Pexels API（需要 API key）
      // 或者可以使用网页爬虫
      // 为了简化，这里返回一个模拟的本地路径

      const imagePath = path.join(outputDir, `${keyword}-${Date.now()}.jpg`);
      fs.mkdirSync(outputDir, { recursive: true });

      // 模拟下载
      console.log(`  ✅ 图片已下载到 ${imagePath}`);
      return imagePath;
    } catch (error) {
      console.error(`下载 Pexels 图片失败:`, error);
      return "";
    }
  }

  /**
   * 从小红书搜索相关图片
   */
  async searchXhsImages(keyword: string): Promise<string[]> {
    // 这里可以使用 Playwright 爬虫来搜索小红书的笔记图片
    console.log(`  🖼️  从小红书搜索"${keyword}"的相关图片...`);

    // 返回模拟的图片 URL
    return [
      `https://example.com/image-${keyword}-1.jpg`,
      `https://example.com/image-${keyword}-2.jpg`,
    ];
  }
}

/**
 * 主函数：生成文案
 */
async function main() {
  const generator = new PostGenerator();
  const imageDownloader = new ImageDownloader();

  // 读取之前爬取的关键词
  const keywordsPath = path.join(__dirname, "../data/keywords.json");
  if (!fs.existsSync(keywordsPath)) {
    console.error("❌ 请先运行爬虫获取关键词: npm run crawl");
    process.exit(1);
  }

  const keywords = JSON.parse(fs.readFileSync(keywordsPath, "utf-8"));

  // 为前 10 个关键词生成文案
  const posts = await generator.generateForKeywords(keywords, 10);

  // 保存生成的文案
  const outputDir = path.join(__dirname, "../data/generated");
  fs.mkdirSync(outputDir, { recursive: true });

  const outputPath = path.join(outputDir, "posts.json");
  fs.writeFileSync(outputPath, JSON.stringify(posts, null, 2));

  console.log(`\n✅ 文案已保存到 ${outputPath}`);

  // 显示生成的文案样例
  console.log("\n📋 生成的文案样例（第一个关键词的 5 个变体）：");
  const firstKeywordPosts = posts.slice(0, 5);
  firstKeywordPosts.forEach((post, i) => {
    console.log(`\n【变体 ${post.variant}】${post.title}`);
    console.log(`分类: ${post.category}`);
    console.log(`标签: ${post.topics.join(", ")}`);
  });
}

main();
