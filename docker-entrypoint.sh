#!/bin/sh
# 容器启动脚本：检查并初始化数据库
set -e

DB_FILE="${DB_DIR:-/app/data}/blog.db"

# 判断是否需要初始化：
# 1. 文件不存在 → 需要初始化
# 2. 文件存在但是空的（没建表）→ 需要初始化
NEED_INIT=0

if [ ! -f "$DB_FILE" ]; then
  echo "🗄️  数据库文件不存在，需要初始化"
  NEED_INIT=1
else
  # 检查表是否存在（用 sqlite3 命令查询）
  TABLE_COUNT=$(sqlite3 "$DB_FILE" "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='posts';" 2>/dev/null || echo "0")
  if [ "$TABLE_COUNT" = "0" ]; then
    echo "⚠️  数据库文件存在但表未建立，重新初始化"
    rm -f "$DB_FILE" "$DB_FILE-journal" "$DB_FILE-wal" "$DB_FILE-shm"
    NEED_INIT=1
  else
    echo "✓ 数据库已就绪，跳过初始化"
  fi
fi

if [ "$NEED_INIT" = "1" ]; then
  node db/init.js
  echo "✓ 数据库初始化完成"
fi

# 执行 CMD 传入的命令（默认是 node server.js）
exec "$@"
