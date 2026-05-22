# Kavin Magazine · 个人博客

一个杂志风格的个人博客系统，带后端、数据库、登录与发布功能。

> Live With Kindness — 三个字母，一种态度。

## 技术栈

- 后端：Node.js + Express
- 数据库：SQLite（better-sqlite3）
- 模板：EJS
- 样式：纯 CSS，杂志风排版
- 正文：Markdown（marked 渲染）

## 功能

- 杂志风首页（Hero + 头版文章 + 最新文章 + 项目集 + 留言 CTA）
- 文章列表 + 分类筛选
- 文章详情页（Markdown 正文 + 阅读进度条 + 上下篇导航）
- 项目作品展示
- 关于我 + 留言板（公开提交，后台管理）
- 管理后台：登录 / 文章 CRUD / 留言管理 / 站点统计

---

## 方式一：用 Docker 运行（推荐）

### 前置条件

需要先安装 Docker Desktop（Windows / Mac）或 Docker Engine（Linux）。安装好后在终端运行 `docker --version` 能看到版本号即可。

### 一键启动

在项目根目录执行：

```bash
docker compose up -d
```

第一次会自动构建镜像（大概 1-3 分钟，取决于网速），构建完成后容器自动后台运行。

打开浏览器访问 `http://localhost:3000` 就能看到博客。

### 常用命令

```bash
docker compose logs -f       # 查看实时日志
docker compose ps            # 查看容器状态
docker compose stop          # 停止容器（保留数据）
docker compose down          # 停止并删除容器（数据卷保留）
docker compose up -d --build # 改了代码后重新构建并启动
```

### 不用 compose 的话

也可以手动构建和运行：

```bash
# 构建镜像
docker build -t kavin-blog:latest .

# 运行容器（数据持久化到宿主机 ./data）
docker run -d \
  --name kavin-blog \
  -p 3000:3000 \
  -v "$(pwd)/data:/app/data" \
  --restart unless-stopped \
  kavin-blog:latest
```

Windows PowerShell 把 `$(pwd)` 换成 `${PWD}`，CMD 换成 `%cd%`。

### 数据持久化说明

容器内 `/app/data` 目录挂载到宿主机的 `./data` 目录，数据库文件 `blog.db` 就放在这里。即使容器删除重建，文章、留言、用户都不会丢。

如果想完全清空数据重新开始，删掉宿主机的 `data/` 目录再启动即可。

### 首次启动会发生什么

容器启动时 `docker-entrypoint.sh` 会判断 `/app/data/blog.db` 是否存在：

- **不存在**：自动跑 `node db/init.js`，建表 + 写入示例数据 + 创建默认管理员
- **已存在**：跳过初始化，直接启动 web 服务

所以你只需要 `docker compose up -d`，剩下的它自己会处理。

### 修改默认密码

⚠️ 上线前一定要改密码。两种方法：

第一种：在容器里改

```bash
docker exec -it kavin-blog node -e "
  const bcrypt = require('bcryptjs');
  const db = require('./db/connection');
  const hash = bcrypt.hashSync('你的新密码', 10);
  db.prepare('UPDATE users SET password_hash=? WHERE username=?').run(hash, 'admin');
  console.log('密码已更新');
"
```

第二种：用 SQL 工具直接编辑 `data/blog.db` 的 `users` 表。

### 改端口

默认监听 3000 端口。如果想改成 8080，编辑 `docker-compose.yml`：

```yaml
ports:
  - "8080:3000"   # 宿主机端口:容器端口
```

容器内仍然是 3000，只改宿主机暴露的端口即可。

### 部署到服务器

把整个项目目录上传到服务器（VPS、云主机均可），登录上去执行：

```bash
docker compose up -d
```

如果要绑定域名 + HTTPS，建议在前面挂一个 Nginx 或 Caddy 做反向代理。Caddy 配置最简单，`Caddyfile` 写一行：

```
yourdomain.com {
  reverse_proxy localhost:3000
}
```

---

## 方式二：本地直接跑（不用 Docker）

### 1. 安装依赖

```bash
cd kavin-blog
npm install
```

### 2. 初始化数据库

```bash
npm run init-db
```

执行后会生成 `db/blog.db` 文件，并自动创建：

- 默认管理员账号：`admin` / `kavin123456`
- 4 篇示例文章
- 4 个示例项目

### 3. 启动服务

```bash
npm start          # 生产模式
npm run dev        # 开发模式（nodemon 热重载）
```

访问 `http://localhost:3000` 即可。

---

## 路由表

| 路径 | 说明 |
|------|------|
| `/` | 首页（杂志风 Hero） |
| `/posts` | 文章列表 |
| `/posts/:slug` | 文章详情 |
| `/projects` | 项目作品集 |
| `/about` | 关于我 + 留言板 |
| `/admin/login` | 管理员登录 |
| `/admin` | 后台控制台 |

## 默认账号

```
账号：admin
密码：kavin123456
```

## 目录结构

```
kavin-blog/
├── server.js                 # 主入口
├── package.json
├── README.md
├── Dockerfile                # Docker 镜像构建
├── docker-compose.yml        # 一键启动配置
├── docker-entrypoint.sh      # 容器启动脚本（自动初始化 DB）
├── .dockerignore
├── db/
│   ├── init.js               # 建表 + 种子数据
│   ├── connection.js         # 数据库单例（支持 DB_DIR 环境变量）
│   └── blog.db               # 本地运行后生成
├── data/                     # Docker 数据卷挂载点（容器运行后生成）
│   └── blog.db
├── views/                    # EJS 模板
│   ├── index.ejs
│   ├── posts.ejs / post.ejs
│   ├── about.ejs / projects.ejs / 404.ejs
│   ├── partials/             # header / footer
│   └── admin/                # 后台四件套
└── public/
    ├── css/style.css         # 杂志风样式
    └── js/main.js            # 前端交互
```

## 主题色调整

打开 `public/css/style.css`，顶部的 `:root` 变量区集中了配色：

```css
--color-bg: #f5f1e8;       /* 奶白底 */
--color-paper: #fbf8f1;    /* 卡片底 */
--color-ink: #1a1a1a;      /* 主文字 */
--color-accent: #b8412c;   /* 砖红点缀 */
--color-gold: #c9a961;     /* 金色辅色 */
```

## 故障排查

| 现象 | 排查方向 |
|------|----------|
| 端口已被占用 | 改 `docker-compose.yml` 里的端口映射 |
| better-sqlite3 编译报错 | Dockerfile 已带 python3 + g++ 工具链；本地运行需 Node.js 18+ |
| 数据没保存 | 确认是否挂载了 `./data:/app/data` 数据卷 |
| 容器启动后立刻退出 | `docker compose logs` 查看日志，多半是数据库权限问题 |
| 页面显示 404 | 确认 server.js 在容器内正常监听 3000 端口 |

## License

MIT · 自由修改使用。
