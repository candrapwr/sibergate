import type { Provider } from './types.js';

export const DASHSCOPE_VIDEO_SUBMIT_PATH = '/api/v1/services/aigc/video-generation/video-synthesis';

const DASHSCOPE_TOKEN_PLAN_ORIGINS = new Set([
  'https://token-plan.maas.qwencloudapi.com',
  'https://token-plan.ap-southeast-1.maas.aliyuncs.com',
]);

export function isDashScopeTokenPlanOrigin(origin: string): boolean {
  return DASHSCOPE_TOKEN_PLAN_ORIGINS.has(origin);
}

export function dashScopeVideoOrigin(baseUrl: string): string | null {
  try {
    const url = new URL(baseUrl);
    if (url.protocol === 'https:' && !url.port && !url.username && !url.password
      && (isDashScopeTokenPlanOrigin(url.origin) || /^[a-z0-9-]+\.maas\.qwencloudapi\.com$/.test(url.hostname))) {
      return url.origin;
    }
  } catch {
    // A malformed base URL cannot identify a DashScope provider.
  }
  return null;
}

export function buildDashScopePollUrl(provider: Pick<Provider, 'baseUrl'>, taskId: string): string {
  let base: string;
  try {
    base = new URL(provider.baseUrl).origin;
  } catch {
    // Preserve the existing best-effort fallback for image providers.
    base = provider.baseUrl.replace(/\/+$/, '');
  }
  return `${base}/api/v1/tasks/${encodeURIComponent(taskId)}`;
}
