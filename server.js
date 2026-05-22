// Kavin 个人博客主入口
const express = require('express');
const session = require('express-session');
const flash = require('connect-flash');
const methodOverride = require('method-override');
const path = require('path');
const bcrypt = require('bcryptjs');
const { marked } = require('marked');

const db = require('./db/connection');

const app = express();
const PORT = process.env.PORT || 3000;

// 视图引擎
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 中间件
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(
  session({
    secret: 'kavin-blog-secret-2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 24 * 7 }
  })
);
app.use(flash());

// 全局变量
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.flash = {
    success: req.flash('success'),
    error: req.flash('error')
  };
  res.locals.currentPath = req.path;
  res.locals.siteName = 'Kavin · Magazine';
  res.locals.motto = 'Live With Kindness';
  next();
});

// 登录守卫
function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.flash('error', '请先登录');
    return res.redirect('/admin/login');
  }
  next();
}

// ==================== 公开页面 ====================

// 首页
app.get('/', (req, res) => {
  const featured = db
    .prepare(`SELECT * FROM posts ORDER BY created_at DESC LIMIT 1`)
    .get();
  const recentPosts = db
    .prepare(`SELECT * FROM posts ORDER BY created_at DESC LIMIT 6 OFFSET 1`)
    .all();
  const projects = db
    .prepare(`SELECT * FROM projects ORDER BY sort_order ASC LIMIT 4`)
    .all();
  res.render('index', { featured, recentPosts, projects });
});

// 文章列表
app.get('/posts', (req, res) => {
  const category = req.query.category;
  let posts;
  if (category) {
    posts = db
      .prepare(`SELECT * FROM posts WHERE category = ? ORDER BY created_at DESC`)
      .all(category);
  } else {
    posts = db.prepare(`SELECT * FROM posts ORDER BY created_at DESC`).all();
  }
  const categories = db
    .prepare(`SELECT DISTINCT category FROM posts`)
    .all()
    .map(r => r.category);
  res.render('posts', { posts, categories, currentCategory: category });
});

// 文章详情
app.get('/posts/:slug', (req, res) => {
  const post = db
    .prepare(`SELECT * FROM posts WHERE slug = ?`)
    .get(req.params.slug);
  if (!post) {
    return res.status(404).render('404');
  }
  // 浏览量 +1
  db.prepare(`UPDATE posts SET views = views + 1 WHERE id = ?`).run(post.id);
  post.views += 1;
  // 渲染 markdown
  post.html = marked.parse(post.content);
  // 上一篇 / 下一篇
  const prev = db
    .prepare(`SELECT slug, title FROM posts WHERE id < ? ORDER BY id DESC LIMIT 1`)
    .get(post.id);
  const next = db
    .prepare(`SELECT slug, title FROM posts WHERE id > ? ORDER BY id ASC LIMIT 1`)
    .get(post.id);
  res.render('post', { post, prev, next });
});

// 关于我
app.get('/about', (req, res) => {
  const messages = db
    .prepare(`SELECT * FROM messages ORDER BY created_at DESC LIMIT 20`)
    .all();
  res.render('about', { messages });
});

// 留言提交
app.post('/messages', (req, res) => {
  const { name, email, content } = req.body;
  if (!name || !content) {
    req.flash('error', '昵称和内容不能为空');
    return res.redirect('/about');
  }
  db.prepare(`INSERT INTO messages (name, email, content) VALUES (?, ?, ?)`).run(
    name.trim(),
    (email || '').trim(),
    content.trim()
  );
  req.flash('success', '留言已收到，谢谢你');
  res.redirect('/about');
});

// 项目列表
app.get('/projects', (req, res) => {
  const projects = db
    .prepare(`SELECT * FROM projects ORDER BY sort_order ASC`)
    .all();
  res.render('projects', { projects });
});

// ==================== 管理后台 ====================

// 登录页
app.get('/admin/login', (req, res) => {
  if (req.session.user) return res.redirect('/admin');
  res.render('admin/login');
});

// 登录
app.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    req.flash('error', '账号或密码错误');
    return res.redirect('/admin/login');
  }
  req.session.user = { id: user.id, username: user.username };
  req.flash('success', `欢迎回来，${user.username}`);
  res.redirect('/admin');
});

// 退出
app.post('/admin/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

// 后台首页
app.get('/admin', requireAuth, (req, res) => {
  const stats = {
    posts: db.prepare(`SELECT COUNT(*) AS c FROM posts`).get().c,
    projects: db.prepare(`SELECT COUNT(*) AS c FROM projects`).get().c,
    messages: db.prepare(`SELECT COUNT(*) AS c FROM messages`).get().c,
    totalViews: db.prepare(`SELECT IFNULL(SUM(views),0) AS s FROM posts`).get().s
  };
  const posts = db
    .prepare(`SELECT * FROM posts ORDER BY created_at DESC`)
    .all();
  res.render('admin/dashboard', { stats, posts });
});

// 新建文章
app.get('/admin/posts/new', requireAuth, (req, res) => {
  res.render('admin/edit', { post: null });
});

// 编辑文章
app.get('/admin/posts/:id/edit', requireAuth, (req, res) => {
  const post = db.prepare(`SELECT * FROM posts WHERE id = ?`).get(req.params.id);
  if (!post) return res.status(404).send('Not Found');
  res.render('admin/edit', { post });
});

// 保存文章（创建/更新）
function slugify(s) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9一-龥]+/g, '-')
    .replace(/^-+|-+$/g, '') || `post-${Date.now()}`;
}

app.post('/admin/posts', requireAuth, (req, res) => {
  const { title, excerpt, content, category, cover_emoji } = req.body;
  const slug = slugify(title);
  try {
    db.prepare(
      `INSERT INTO posts (title, slug, excerpt, content, category, cover_emoji)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(title, slug, excerpt, content, category || '随笔', cover_emoji || '📝');
    req.flash('success', '文章已发布');
    res.redirect('/admin');
  } catch (e) {
    req.flash('error', '发布失败：' + e.message);
    res.redirect('/admin/posts/new');
  }
});

app.put('/admin/posts/:id', requireAuth, (req, res) => {
  const { title, excerpt, content, category, cover_emoji } = req.body;
  db.prepare(
    `UPDATE posts SET title=?, excerpt=?, content=?, category=?, cover_emoji=?,
     updated_at=CURRENT_TIMESTAMP WHERE id=?`
  ).run(title, excerpt, content, category, cover_emoji, req.params.id);
  req.flash('success', '已更新');
  res.redirect('/admin');
});

app.delete('/admin/posts/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM posts WHERE id = ?`).run(req.params.id);
  req.flash('success', '文章已删除');
  res.redirect('/admin');
});

// 留言管理
app.get('/admin/messages', requireAuth, (req, res) => {
  const messages = db
    .prepare(`SELECT * FROM messages ORDER BY created_at DESC`)
    .all();
  res.render('admin/messages', { messages });
});

app.delete('/admin/messages/:id', requireAuth, (req, res) => {
  db.prepare(`DELETE FROM messages WHERE id = ?`).run(req.params.id);
  res.redirect('/admin/messages');
});

// 404
app.use((req, res) => res.status(404).render('404'));

app.listen(PORT, () => {
  console.log(`🚀 Kavin Blog 运行中：http://localhost:${PORT}`);
  console.log(`📝 后台入口：http://localhost:${PORT}/admin/login`);
});
