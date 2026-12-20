export const VIDEO_PROXY_PATH = '/api/v1/videos';

export interface VideoJob {
  id: string;
  object: 'video';
  status: 'queued' | 'in_progress' | 'completed' | 'failed';
  progress?: number;
  error?: { message?: string };
  sibergate?: { last_poll_error?: string };
}

export function isVideoJob(value: unknown): value is VideoJob {
  if (!value || typeof value !== 'object') return false;
  const job = value as Partial<VideoJob>;
  return job.object === 'video' && typeof job.id === 'string' && job.id.length > 0
    && (job.status === 'queued' || job.status === 'in_progress' || job.status === 'completed' || job.status === 'failed');
}

export function videoJobPath(id: string): string {
  return `${VIDEO_PROXY_PATH}/${encodeURIComponent(id)}`;
}
