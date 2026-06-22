import type { Env, UploadResponse, ListResponse, DeleteResponse, ImageInfo } from './types';

/**
 * 腾讯云 COS 客户端
 * 基于 COS REST API v5，无需额外 SDK
 */
export class COSClient {
  private secretId: string;
  private secretKey: string;
  private bucket: string;
  private region: string;
  private domain: string;

  constructor(env: Env) {
    this.secretId = env.COS_SECRET_ID;
    this.secretKey = env.COS_SECRET_KEY;
    this.bucket = env.COS_BUCKET;
    this.region = env.COS_REGION;
    this.domain = env.COS_DOMAIN;
  }

  /**
   * HMAC-SHA256 签名
   */
  private async sign(key: Uint8Array, message: string): Promise<Uint8Array> {
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      key,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const signature = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(message));
    return new Uint8Array(signature);
  }

  private hexEncode(bytes: Uint8Array): string {
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  private hmacSha256(secret: string, data: string): Promise<Uint8Array> {
    return this.sign(new TextEncoder().encode(secret), data);
  }

  /**
   * 生成 Authorization 签名
   */
  private async generateAuth(method: string, path: string, headers: Record<string, string>, timestamp: number): Promise<string> {
    const bodyHash = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'; // SHA-256 of empty string

    const canonicalHeaders = this.buildCanonicalHeaders(headers);
    const signedHeaders = 'content-type;host;x-cos-date';

    const stringToSign = ${method}\n\n\n\n\n;

    const date = new Date(timestamp * 1000);
    const dateKey = this.hexEncode(await this.hmacSha256('TIME' + date.toISOString().split('T')[0], 'TIME' + date.toISOString().split('T')[0]));
    const dateSecret = this.hexEncode(await this.hmacSha256(dateKey, this.secretKey));
    const signKey = this.hexEncode(await this.hmacSha256(dateSecret, 'request'));
    const signature = this.hexEncode(await this.hmacSha256(signKey, stringToSign));

    return QCloud :;
  }

  private buildCanonicalHeaders(headers: Record<string, string>): string {
    const sorted = Object.keys(headers)
      .filter(k => k.toLowerCase().startsWith('x-cos-') || k.toLowerCase() === 'content-type' || k.toLowerCase() === 'host')
      .sort()
      .map(k => ${k.toLowerCase()}:)
      .join('\n');
    return sorted + '\n';
  }

  /**
   * 上传图片
   */
  async upload(imageData: ArrayBuffer, filename: string): Promise<UploadResponse> {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const ext = filename.split('.').pop()?.toLowerCase() || 'png';
      const key = ${timestamp}-.;
      const path = //;

      const headers: Record<string, string> = {
        'Content-Type': 'image/' + ext,
        'Host': ${this.bucket}.cos..myqcloud.com,
        'x-cos-date': new Date(timestamp * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/T/, ' '),
        'Authorization': await this.generateAuth('PUT', path, headers, timestamp)
      };

      const resp = await fetch(https://, {
        method: 'PUT',
        headers,
        body: imageData
      });

      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(errorText);
      }

      return {
        success: true,
        url: ${this.domain}/,
        key
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * 列出图片
   */
  async list(limit: number = 50): Promise<ListResponse> {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const path = /?prefix=&max-keys=&encoding-type=url;

      const host = ${this.bucket}.cos..myqcloud.com;
      const headers: Record<string, string> = {
        'Host': host,
        'x-cos-date': new Date(timestamp * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/T/, ' ')
      };

      const auth = await this.generateAuth('GET', path, headers, timestamp);

      const resp = await fetch(https://System.Management.Automation.Internal.Host.InternalHost, {
        method: 'GET',
        headers: { Authorization: auth }
      });

      if (!resp.ok) {
        throw new Error(List failed: );
      }

      const xmlText = await resp.text();
      const images = this.parseListXml(xmlText);

      return {
        success: true,
        images,
        total: images.length
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * 解析 COS ListObjects XML 响应
   */
  private parseListXml(xml: string): Array<{ key: string; size: number; uploadedAt: string; url: string }> {
    const images: Array<{ key: string; size: number; uploadedAt: string; url: string }> = [];

    // 简单的 XML 解析（COS 返回的是 XML 格式）
    const decodeHtml = (str: string) => {
      const textarea = document.createElement('textarea');
      textarea.innerHTML = str;
      return textarea.textContent || '';
    };

    const entries = xml.match(/<Contents>[\s\S]*?<\/Contents>/g) || [];
    for (const entry of entries) {
      const keyMatch = entry.match(/<Key>(.*?)<\/Key>/);
      const sizeMatch = entry.match(/<Size>(.*?)<\/Size>/);
      const lastModMatch = entry.match(/<LastModified>(.*?)<\/LastModified>/);

      if (keyMatch) {
        const key = decodeHtml(keyMatch[1]);
        const size = parseInt(sizeMatch?.[1] || '0', 10);
        const uploadedAt = lastModMatch?.[1] || '';

        images.push({
          key,
          size,
          uploadedAt,
          url: ${this.domain}/
        });
      }
    }

    return images;
  }

  /**
   * 删除图片
   */
  async delete(key: string): Promise<DeleteResponse> {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const path = //;

      const host = ${this.bucket}.cos..myqcloud.com;
      const headers: Record<string, string> = {
        'Host': host,
        'x-cos-date': new Date(timestamp * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/T/, ' ')
      };

      const auth = await this.generateAuth('DELETE', path, headers, timestamp);

      const resp = await fetch(https://System.Management.Automation.Internal.Host.InternalHost, {
        method: 'DELETE',
        headers: { Authorization: auth }
      });

      if (!resp.ok && resp.status !== 204) {
        throw new Error(Delete failed: );
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * 获取图片信息
   */
  async getInfo(key: string): Promise<{ success: boolean; info?: ImageInfo; error?: string }> {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const path = //;

      const host = ${this.bucket}.cos..myqcloud.com;
      const headers: Record<string, string> = {
        'Host': host,
        'x-cos-date': new Date(timestamp * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/T/, ' ')
      };

      const auth = await this.generateAuth('HEAD', path, headers, timestamp);

      const resp = await fetch(https://System.Management.Automation.Internal.Host.InternalHost, {
        method: 'HEAD',
        headers: { Authorization: auth }
      });

      if (!resp.ok) {
        return { success: false, error: 'Image not found' };
      }

      const size = parseInt(resp.headers.get('x-cos-meta-size') || resp.headers.get('content-length') || '0', 10);
      const contentType = resp.headers.get('content-type') || 'application/octet-stream';
      const lastModified = resp.headers.get('last-modified') || '';

      return {
        success: true,
        info: {
          key,
          size,
          uploadedAt: lastModified,
          contentType
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}
