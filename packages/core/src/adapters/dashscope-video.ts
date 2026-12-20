import { buildDashScopePollUrl, dashScopeVideoOrigin, isDashScopeTokenPlanOrigin, DASHSCOPE_VIDEO_SUBMIT_PATH } from '../dashscope.js';
import type { NormalizedToolCall } from '../mcp/normalize.js';
import { GatewayCallError, sendUpstream, type AdapterCall } from '../provider.js';

const WAN_VIDEO_MODELS = new Set(['wan3.0-video', 'wan3.0-video-prime']);
const RATIOS = ['21:9', '16:9', '4:3', '1:1', '3:4', '9:16'];
const RESOLUTIONS = ['480P', '720P', '1080P'];

type VideoTask = Pick<NormalizedToolCall, 'taskRef' | 'taskStatus' | 'status' | 'progress' | 'text' | 'videoUrls' | 'otherUrls'>;
type DashScopeCall = Pick<AdapterCall, 'provider' | 'signal' | 'dispatcher' | 'relay'>;

function invalid(message: string): never {
  throw new GatewayCallError('invalid_video_request', message, 400);
}

function mapWanVideo(body: AdapterCall['body'], model: string) {
  if (typeof body.prompt !== 'string' || !body.prompt.trim()) invalid('A non-empty prompt is required.');
  if (body.input_reference != null) invalid('This Wan video route supports text-to-video. Omit input_reference.');

  const seconds = body.seconds ?? 5;
  const duration = typeof seconds === 'number' || (typeof seconds === 'string' && /^\d+$/.test(seconds))
    ? Number(seconds) : NaN;
  if (!Number.isInteger(duration) || duration < 2 || duration > 30) {
    invalid('seconds must be an integer between 2 and 30.');
  }

  const requestedResolution = typeof body.resolution === 'string' ? body.resolution.trim().toUpperCase() : undefined;
  if (body.resolution !== undefined && (!requestedResolution || !RESOLUTIONS.includes(requestedResolution))) {
    invalid('resolution must be 480P, 720P, or 1080P.');
  }

  let resolution = requestedResolution ?? '480P';
  let ratio = 'adaptive';
  if (body.size !== undefined) {
    const dimensions = typeof body.size === 'string' ? /^(\d{1,4})x(\d{1,4})$/.exec(body.size) : null;
    const width = Number(dimensions?.[1]);
    const height = Number(dimensions?.[2]);
    const sizeResolution = `${Math.min(width, height)}P`;
    const aspect = RATIOS.find((candidate) => {
      const [w, h] = candidate.split(':').map(Number);
      return Math.abs(width * h! - height * w!) <= height * w! * 0.01;
    });
    if (!RESOLUTIONS.includes(sizeResolution) || !aspect) {
      invalid('size must use a 480, 720, or 1080 pixel short side and a supported Wan aspect ratio, for example 1280x720.');
    }
    if (requestedResolution && requestedResolution !== sizeResolution) {
      invalid('resolution must match the short side of size when both are supplied.');
    }
    resolution = sizeResolution;
    ratio = aspect;
  }
  return { model, input: { prompt: body.prompt }, parameters: { resolution, ratio, duration } };
}

function requireDashScopeCredentials(call: DashScopeCall, origin: string): void {
  const { provider } = call;
  const tokenPlan = isDashScopeTokenPlanOrigin(origin);
  if (provider.authScheme !== 'bearer' || !provider.apiKey.trim() || provider.apiKey.startsWith('sk-sp-') !== tokenPlan) {
    throw new GatewayCallError('unsupported', 'Use a bearer API key matching the configured QwenCloud billing endpoint.');
  }
}

async function readVideoTask(response: Response): Promise<VideoTask> {
  const data = await response.json().catch(() => null) as {
    code?: string;
    message?: string;
    output?: { task_id?: string; task_status?: string; video_url?: string; code?: string; message?: string };
  } | null;
  const output = data?.output;
  const taskStatus = typeof output?.task_status === 'string' ? output.task_status : null;
  const taskRef = typeof output?.task_id === 'string' && output.task_id.trim() ? output.task_id : null;
  const videoUrl = typeof output?.video_url === 'string' && /^https?:\/\//i.test(output.video_url) ? output.video_url : null;
  const message = output?.message || output?.code || data?.message || data?.code;
  const text = typeof message === 'string' ? message : '';
  let status: VideoTask['status'];
  switch (taskStatus) {
    case 'PENDING': status = 'queued'; break;
    case 'RUNNING': status = 'in_progress'; break;
    case 'SUCCEEDED': status = 'completed'; break;
    case 'FAILED':
    case 'CANCELED':
    case 'UNKNOWN': status = 'failed'; break;
    default: status = null;
  }
  return { taskRef, taskStatus, status, progress: null, text, videoUrls: videoUrl ? [videoUrl] : [], otherUrls: [] };
}

function dashScopeHeaders(call: DashScopeCall, submitHeaders?: Record<string, string>) {
  const headers = new Headers({ ...call.provider.headers, ...submitHeaders });
  // Auth and content type come from sendUpstream. Async applies to submit only.
  headers.delete('authorization');
  headers.delete('content-type');
  headers.delete('x-dashscope-async');
  if (submitHeaders) headers.set('x-dashscope-async', 'enable');
  return Object.fromEntries(headers.entries());
}

export async function submitDashScopeVideo(call: AdapterCall): Promise<Response> {
  const origin = dashScopeVideoOrigin(call.provider.baseUrl);
  if (!origin || call.mapping !== 'auto' || !WAN_VIDEO_MODELS.has(call.model)) {
    throw new GatewayCallError('unsupported', 'DashScope video requires a QwenCloud host, a Wan 3.0 video model, and auto-map.');
  }
  if (isDashScopeTokenPlanOrigin(origin) && call.model === 'wan3.0-video-prime') {
    throw new GatewayCallError('unsupported', 'wan3.0-video-prime requires a QwenCloud Pay-as-you-go endpoint.');
  }
  requireDashScopeCredentials(call, origin);
  const { provider, signal, dispatcher, relay, passthroughHeaders } = call;
  const response = await sendUpstream({
    url: `${origin}${DASHSCOPE_VIDEO_SUBMIT_PATH}`,
    provider: { ...provider, headers: dashScopeHeaders(call, passthroughHeaders ?? {}) },
    body: JSON.stringify(mapWanVideo(call.body, call.model)),
    signal, dispatcher, relay,
    redirect: 'error',
  });
  const task = await readVideoTask(response);
  if ((!task.taskRef && task.status !== 'failed' && !task.videoUrls.length)
      || (task.status === 'completed' && !task.videoUrls.length)) {
    throw new GatewayCallError('server_error', task.text || 'DashScope did not return a usable video task.');
  }
  return Response.json({ ...task, upstreamOrigin: origin });
}

export async function pollDashScopeVideo(call: DashScopeCall, origin: string, taskRef: string): Promise<VideoTask> {
  if (dashScopeVideoOrigin(call.provider.baseUrl) !== origin) {
    throw new GatewayCallError('unsupported', 'The QwenCloud endpoint changed after the video was submitted.');
  }
  requireDashScopeCredentials(call, origin);
  const response = await sendUpstream({
    ...call,
    provider: { ...call.provider, headers: dashScopeHeaders(call) },
    url: buildDashScopePollUrl(call.provider, taskRef),
    method: 'GET',
    redirect: 'error',
  });
  const task = await readVideoTask(response);
  if (!task.status || (task.status === 'completed' && !task.videoUrls.length)) {
    throw new GatewayCallError('server_error', task.text || 'DashScope returned an incomplete video task result.');
  }
  return task;
}
