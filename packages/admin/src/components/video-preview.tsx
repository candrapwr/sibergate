import { Download } from 'lucide-react';

export function VideoPreview({ src }: { src: string }) {
  return (
    <div className="space-y-2">
      <video controls playsInline preload="metadata" src={src} className="max-h-96 w-full rounded-md border border-border bg-black" />
      <a href={src} download="sibergate-video.mp4" className="inline-flex items-center gap-1 text-[12px] text-primary hover:underline">
        <Download size={12} /> Download video
      </a>
    </div>
  );
}
