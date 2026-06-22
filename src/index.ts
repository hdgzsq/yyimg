import { COSClient } from './handler';
import type { Env } from './types';

let cosClient: COSClient | null = null;

function getCOSClient(env: Env): COSClient {
  if (!cosClient) {
    cosClient = new COSClient(env);
  }
  return cosClient;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // CORS 预检
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type'
        }
      });
    }

    // 图片直链 — 直接 302 跳转到 COS 域名
    if (url.pathname.startsWith('/img/') && request.method === 'GET') {
      const key = url.pathname.replace('/img/', '');
      const cosDomain = env.COS_DOMAIN;
      return new Response(null, {
        status: 302,
        headers: {
          'Location': ${cosDomain}/,
          'Cache-Control': 'public, max-age=31536000',
          'Access-Control-Allow-Origin': '*'
        }
      });
    }

    // API 路由
    const client = getCOSClient(env);

    // GET /api/images
    if (url.pathname === '/api/images' && request.method === 'GET') {
      const limit = parseInt(url.searchParams.get('limit') || '50');
      const result = await client.list(limit);
      return jsonResponse(result);
    }

    // POST /api/upload
    if (url.pathname === '/api/upload' && request.method === 'POST') {
      const formData = await request.formData();
      const file = formData.get('image') as File | null;
      if (!file) {
        return jsonResponse({ success: false, error: 'No file provided' }, 400);
      }
      const filename = file.name || 'image.png';
      const imageData = await file.arrayBuffer();
      const result = await client.upload(imageData, filename);
      return jsonResponse(result);
    }

    // DELETE /api/images/:key
    if (url.pathname.startsWith('/api/images/') && request.method === 'DELETE') {
      const key = url.pathname.replace('/api/images/', '');
      const result = await client.delete(decodeURIComponent(key));
      return jsonResponse(result);
    }

    // GET /api/info/:key
    if (url.pathname.startsWith('/api/info/') && request.method === 'GET') {
      const key = url.pathname.replace('/api/info/', '');
      const result = await client.getInfo(key);
      return jsonResponse(result);
    }

    return jsonResponse({ success: false, error: 'Not Found' }, 404);
  }
};

function jsonResponse(data: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
