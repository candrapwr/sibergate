'use client';

import { useEffect, useRef, useState } from 'react';
import { Clapperboard, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VideoPreview } from '@/components/video-preview';
import { isVideoJob, VIDEO_PROXY_PATH, videoJobPath, type VideoJob } from '@/lib/video-jobs';

const POLL_INTERVAL_MS = 4_000;

async function readJob(response: Response): Promise<VideoJob> {
  const json = await response.json().catch(() => null);
  if (!response.ok) throw new Error(json?.error?.message ?? `Request failed (${response.status}).`);
  if (!isVideoJob(json)) throw new Error('The gateway did not return a video job.');
  return json;
}

export function VideoGenerator({ routes, apiKey }: { routes: string[]; apiKey: string }) {
  const [selectedRoute, setSelectedRoute] = useState('');
  const route = routes.includes(selectedRoute) ? selectedRoute : routes[0] ?? '';
  const [prompt, setPrompt] = useState('A kitten running across a moonlit rooftop');
  const [seconds, setSeconds] = useState('5');
  const [size, setSize] = useState('');
  const [busy, setBusy] = useState(false);
  const [job, setJob] = useState<VideoJob | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (videoUrl) return () => URL.revokeObjectURL(videoUrl);
  }, [videoUrl]);

  const run = async (existingJob?: VideoJob) => {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const headers = new Headers();
    if (apiKey.trim()) headers.set('Authorization', `Bearer ${apiKey.trim()}`);
    setBusy(true);
    setError('');
    setVideoUrl(null);
    try {
      let current = existingJob;
      if (!current) {
        setJob(null);
        const submitHeaders = new Headers(headers);
        submitHeaders.set('Content-Type', 'application/json');
        const submitted = await fetch(VIDEO_PROXY_PATH, {
          method: 'POST', headers: submitHeaders, signal,
          body: JSON.stringify({
            model: route, prompt: prompt.trim(),
            ...(seconds ? { seconds } : {}),
            ...(size.trim() ? { size: size.trim() } : {}),
          }),
        });
        const pendingId = submitted.headers.get('x-sibergate-video-id');
        if (submitted.status === 504 && pendingId) {
          setJob({ id: pendingId, object: 'video', status: 'queued' });
        }
        current = await readJob(submitted);
        signal.throwIfAborted();
        setJob(current);
      }
      const path = videoJobPath(current.id);
      while (current.status === 'queued' || current.status === 'in_progress') {
        await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        signal.throwIfAborted();
        current = await readJob(await fetch(path, { headers, signal, cache: 'no-store' }));
        signal.throwIfAborted();
        setJob(current);
        if (current.sibergate?.last_poll_error) throw new Error(current.sibergate.last_poll_error);
      }
      if (current.status === 'failed') throw new Error(current.error?.message ?? 'Video generation failed.');

      const response = await fetch(`${path}/content`, { headers, signal });
      if (!response.ok) {
        const json = await response.json().catch(() => null);
        throw new Error(json?.error?.message ?? `Video download failed (${response.status}).`);
      }
      const blob = await response.blob();
      signal.throwIfAborted();
      setVideoUrl(URL.createObjectURL(blob));
    } catch (err) {
      if (!signal.aborted) setError((err as Error).message);
    } finally {
      active.current = null;
      if (!signal.aborted) setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-3 pt-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="video-route">Route</Label>
            <select id="video-route" value={route} disabled={busy} onChange={(e) => setSelectedRoute(e.target.value)} className="flex h-9 w-full rounded-md border border-border bg-background px-2 text-[12px]">
              {routes.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="video-seconds">Duration (seconds)</Label>
            <Input id="video-seconds" type="number" min="1" step="1" value={seconds} disabled={busy} onChange={(e) => setSeconds(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="video-size">Size (optional)</Label>
            <Input id="video-size" value={size} disabled={busy} onChange={(e) => setSize(e.target.value)} placeholder="Provider default" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="video-prompt">Prompt</Label>
          <textarea id="video-prompt" value={prompt} disabled={busy} onChange={(e) => setPrompt(e.target.value)} rows={3} className="w-full rounded-md border border-border bg-background px-3 py-2 text-[12px]" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void run()} disabled={busy || !route || !prompt.trim()}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Clapperboard size={14} />} {busy ? 'Generating…' : 'Generate'}
          </Button>
          {error && job && job.status !== 'failed' && (
            <Button variant="outline" disabled={busy} onClick={() => void run(job)}>
              {job.status === 'completed' ? 'Retry download' : 'Resume status checks'}
            </Button>
          )}
        </div>
        {job && (
          <p role="status" className="text-[12px] text-muted-foreground">
            <span className="capitalize">{job.status.replace('_', ' ')}</span>
            {typeof job.progress === 'number' && job.progress > 0 && <> · {job.progress}%</>}
            {' · '}<code>{job.id}</code>
          </p>
        )}
        {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
        {videoUrl && <VideoPreview src={videoUrl} />}
      </CardContent>
    </Card>
  );
}
