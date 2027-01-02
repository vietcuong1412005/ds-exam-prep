import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { BUTTON } from '../../../src/components/layout/ui';
import { findSource } from '../../lib/course';
import type { VideoPick } from '../../types';

/** Video chỉ tải khi người học bấm mở */
export function VideoCard({ video, children }: { video: VideoPick; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const source = findSource(video.code);
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-64">
          <p className="font-semibold">
            {video.title} <span className="font-normal text-slate-600 tabular-nums dark:text-slate-400">({source.duration})</span>
          </p>
          {video.why && <p className="mt-0.5 text-slate-700 dark:text-slate-300">{video.why}</p>}
          {children}
        </div>
        {open ? (
          <a href={source.youtubeUrl} target="_blank" rel="noreferrer" className={BUTTON}>
            Mở trên YouTube
            <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
        ) : (
          <button type="button" className={BUTTON} onClick={() => setOpen(true)} aria-label={`Xem video ${video.title}`}>
            <Play className="h-4 w-4" aria-hidden />
            Xem
          </button>
        )}
      </div>
      {open && (
        <div className="mt-3 aspect-video overflow-hidden rounded-xl bg-slate-900">
          <iframe
            src={`${source.embedUrl}?autoplay=1`}
            title={`Video ${video.title}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            // YouTube từ chối phát (lỗi 153) nếu trang nhúng không gửi nguồn
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      )}
    </div>
  );
}
