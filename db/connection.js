// 数据库连接单例
// 支持 DB_DIR 环境变量，方便 Docker 挂载持久化卷
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbDir = process.env.DB_DIR || __dirname;
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const dbPath = path.join(dbDir, 'blog.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

module.exports = db;
