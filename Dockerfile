# ============================================
# 第一阶段：构建依赖
# ============================================
FROM node:20-alpine AS builder

# 切换 Alpine apk 源到中科大镜像
RUN sed -i 's|dl-cdn.alpinelinux.org|mirrors.ustc.edu.cn|g' /etc/apk/repositories

# 装基础工具（兜底用，预编译二进制可用时不会触发编译）
RUN apk add --no-cache python3 make g++

WORKDIR /app

# 用环境变量配置 npm 和 better-sqlite3 的镜像源
# npm_config_* 是 npm 标准的环境变量传递方式，比 npm config set 更兼容
ENV npm_config_registry=https://registry.npmmirror.com
ENV npm_config_better_sqlite3_binary_host=https://registry.npmmirror.com/-/binary/better-sqlite3
ENV npm_config_disturl=https://registry.npmmirror.com/-/binary/node

COPY package*.json ./

# 优先用预编译二进制，跳过 C++ 编译（10-20s 完成）
RUN npm install --omit=dev --prefer-offline --no-audit --no-fund

# ============================================
# 第二阶段：运行时镜像
# ============================================
FROM node:20-alpine

RUN sed -i 's|dl-cdn.alpinelinux.org|mirrors.ustc.edu.cn|g' /etc/apk/repositories

# 时区设置
RUN apk add --no-cache tzdata sqlite \
    && cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime \
    && echo "Asia/Shanghai" > /etc/timezone \
    && apk del tzdata

RUN addgroup -S kavin && adduser -S kavin -G kavin

WORKDIR /app

COPY --from=builder --chown=kavin:kavin /app/node_modules ./node_modules
COPY --chown=kavin:kavin package*.json ./
COPY --chown=kavin:kavin server.js ./
COPY --chown=kavin:kavin db ./db
COPY --chown=kavin:kavin views ./views
COPY --chown=kavin:kavin public ./public
COPY --chown=kavin:kavin docker-entrypoint.sh ./

RUN mkdir -p /app/data && chown -R kavin:kavin /app/data \
    && chmod +x docker-entrypoint.sh

USER kavin

ENV NODE_ENV=production
ENV PORT=3000
ENV DB_DIR=/app/data

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "server.js"]
