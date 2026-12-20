import type { AdapterCall } from '../provider.js';
import { mcpVideoSubmit } from '../mcp/media.js';
import { submitDashScopeVideo } from './dashscope-video.js';

/**
 * Video generation — modality 'video' (OpenAI-style /v1/videos).
 *
 * v1 mendukung provider protocol='mcp' (mis. Kling text_to_video /
 * image_to_video): body OpenAI-style {model, prompt, seconds, size,
 * input_reference?} dipetakan ke arguments tool via inputSchema, lalu
 * tools/call dijalankan. Respons adapter = payload ternormalisasi
 * (taskRef/status/videoUrls/...) — handler /v1/videos yang membuat job row
 * dan membentuk objek video OpenAI (status queued/completed) darinya.
 *
 * REST targets use the DashScope adapter for Wan 3.0 video.
 */
export async function video(call: AdapterCall): Promise<Response> {
  const { provider, model, body, signal } = call;
  if (provider.protocol !== 'mcp') return submitDashScopeVideo(call);
  const normalized = await mcpVideoSubmit(
    provider,
    model,
    call.toolMeta,
    { pollTool: provider.mcpOptions?.pollTool, pollToolArg: provider.mcpOptions?.pollToolArg },
    body,
    { signal, dispatcher: call.dispatcher },
  );
  return new Response(JSON.stringify(normalized), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
