/**
 * 环境变量类型定义
 * 通过 wrangler.toml 注入
 */

export interface Env {
  // 腾讯云 COS 配置
  COS_SECRET_ID: string;
  COS_SECRET_KEY: string;
  COS_BUCKET: string;
  COS_REGION: string;
  COS_DOMAIN: string;
}

export interface UploadResponse {
  success: boolean;
  url?: string;
  key?: string;
  error?: string;
}

export interface ListResponse {
  success: boolean;
  images?: Array<{ key: string; size: number; uploadedAt: string; url: string }>;
  total?: number;
  error?: string;
}

export interface DeleteResponse {
  success: boolean;
  error?: string;
}

export interface ImageInfo {
  key: string;
  size: number;
  uploadedAt: string;
  contentType: string;
}
