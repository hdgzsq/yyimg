# 图床服务 - 项目日志

## 项目启动
- 启动日期：2026-06-21
- 启动原因：需要一个低成本、高性能的个人图床服务

## 关键决策记录

| 日期 | 决策内容 | 决策依据 |
|------|----------|----------|
| 2026-06-21 | 使用 Cloudflare R2 + Workers | 零流量费用、边缘部署 |
| 2026-06-22 | 迁移至腾讯云 COS | 国内访问速度更快，降低延迟 |

## 问题记录

| 日期 | 问题描述 | 解决方案 | 备注 |
|------|----------|----------|------|
| 2026-06-21 | 内嵌 HTML 不利于维护 | 分离为 public/ 目录下的静态文件 | 使用 Wrangler assets 功能 |

## 迁移记录（2026-06-22）

### 变更内容
- `src/handler.ts` — 重写为 COS REST API 调用，使用 Cloudflare Workers 内置 crypto.subtle 进行 HMAC-SHA256 签名
- `src/index.ts` — 图片直链改为 302 跳转 COS 域名
- `src/types.ts` — 添加 COS 环境变量类型定义
- `wrangler.toml` — 移除 R2 绑定，改用 vars 环境变量
- `package.json` — 无需额外 COS SDK，使用原生 Crypto API

### 优势
- 无需安装任何第三方 SDK，零额外依赖
- Workers 内置 crypto.subtle 支持 HMAC-SHA256，完美兼容 COS 签名算法
- 图片直链通过 302 跳转，Workers 不产生流量费用