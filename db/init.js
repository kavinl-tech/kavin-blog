// 数据库初始化脚本：建表 + 种子数据
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const dbDir = process.env.DB_DIR || path.join(__dirname);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const dbPath = path.join(dbDir, 'blog.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

// 建表
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    excerpt TEXT,
    content TEXT NOT NULL,
    category TEXT DEFAULT '随笔',
    cover_emoji TEXT DEFAULT '📝',
    views INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    tech_stack TEXT,
    link TEXT,
    emoji TEXT DEFAULT '🚀',
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 种子用户：admin / kavin123456
const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
if (userCount === 0) {
  const hash = bcrypt.hashSync('kavin123456', 10);
  db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run('admin', hash);
  console.log('✓ 默认管理员已创建：admin / kavin123456');
}

// 种子文章
const postCount = db.prepare('SELECT COUNT(*) AS c FROM posts').get().c;
if (postCount === 0) {
  const insert = db.prepare(`
    INSERT INTO posts (title, slug, excerpt, content, category, cover_emoji)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const seedPosts = [
    {
      title: '从零开始搭建个人博客',
      slug: 'building-blog-from-scratch',
      excerpt: '记录一次完整的全栈实践：技术选型、架构设计、踩坑笔记。',
      content: `# 从零开始搭建个人博客

## 为什么要写博客

写博客是一种**主动学习**的方式。把模糊的想法落到文字上，需要更深入地思考。

## 技术选型

- 后端：Node.js + Express
- 数据库：SQLite（轻量、零配置）
- 模板：EJS
- 风格：杂志式排版

## 一些感想

> 工具不重要，能持续输出才重要。

代码示例：

\`\`\`js
const express = require('express');
const app = express();
app.get('/', (req, res) => res.send('Hello Kavin'));
\`\`\`
`,
      category: '技术',
      cover_emoji: '🛠️'
    },
    {
      title: '关于阅读的一些思考',
      slug: 'thoughts-on-reading',
      excerpt: '今年读了不少书，挑几本印象深的聊聊。',
      content: `# 关于阅读的一些思考

读书的乐趣在于**与作者的灵魂对话**。

## 推荐书单

1. 《思考，快与慢》—— 认识自己的认知偏误
2. 《刻意练习》—— 任何技能都可以系统提升
3. 《沉默的大多数》—— 王小波的杂文

## 摘抄

> 一个人只拥有此生此世是不够的，他还应该拥有诗意的世界。
`,
      category: '生活',
      cover_emoji: '📚'
    },
    {
      title: '我的 2026 年中复盘',
      slug: 'mid-year-review-2026',
      excerpt: '半年过去了，做了什么、放弃了什么、还想坚持什么。',
      content: `# 我的 2026 年中复盘

## 完成的事

- 上线了个人博客
- 系统读完了 5 本书
- 跑了 200 公里

## 没做到的事

- 学完一门新语言（搁置中）
- 写完毕业论文（推进 60%）

## 下半年方向

保持节奏比追求完美更重要。
`,
      category: '随笔',
      cover_emoji: '🪄'
    },
    {
      title: 'Kavin 的座右铭',
      slug: 'kavin-motto',
      excerpt: 'Live With Kindness — 三个词，一种态度。',
      content: `# Kavin 的座右铭

## Live With Kindness

**L**ive — 认真生活，不糊弄每一个当下
**W**ith — 与世界、与人、与自己温柔相处
**K**indness — 善意是最长久的力量

## 另一种解读

- **L**earn 学习
- **W**ork 工作
- **K**eep going 不停

不论哪一种，都是关于"持续"的故事。
`,
      category: '随笔',
      cover_emoji: '✨'
    }
  ];
  seedPosts.forEach(p =>
    insert.run(p.title, p.slug, p.excerpt, p.content, p.category, p.cover_emoji)
  );
  console.log(`✓ 已插入 ${seedPosts.length} 篇示例文章`);
}

// 种子项目
const projectCount = db.prepare('SELECT COUNT(*) AS c FROM projects').get().c;
if (projectCount === 0) {
  const insert = db.prepare(`
    INSERT INTO projects (name, description, tech_stack, link, emoji, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const seeds = [
    ['Kavin Blog', '你正在浏览的这个杂志风个人博客系统', 'Node.js · Express · SQLite · EJS', '#', '📰', 1],
    ['上下文亲和调度', '硕士论文项目：基于上下文亲和度的任务调度算法', 'Python · 仿真实验', '#', '🧠', 2],
    ['每日一句', '简洁的英文金句生成器，灵感来自 Kavin 座右铭', 'JavaScript · CSS', '#', '💬', 3],
    ['读书笔记库', '把读过的书做成可检索的知识图谱', 'React · D3', '#', '📚', 4]
  ];
  seeds.forEach(s => insert.run(...s));
  console.log(`✓ 已插入 ${seeds.length} 个示例项目`);
}

console.log('✓ 数据库初始化完成：' + dbPath);
db.close();
