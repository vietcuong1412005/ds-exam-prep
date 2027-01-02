import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import type { SourceVideo } from '../../types';

/** Video YouTube nhúng ngay trong trang; nhiều video thì có danh sách để đổi */
export function VideoPlayer({ videos }: { videos: SourceVideo[] }) {
  const [current, setCurrent] = useState(videos[0]);
  return (
    <div>
      <div className="aspect-video overflow-hidden rounded-xl bg-slate-900">
        <iframe
          key={current.videoId}
          src={current.embedUrl}
          title={current.title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          // YouTube từ chối phát (lỗi 153) nếu trang nhúng không gửi nguồn
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="h-full w-full border-0"
        />
      </div>
      <ul className="mt-2">
        {videos.map((video) => (
          <li key={video.videoId} className="flex items-center gap-1">
            {videos.length > 1 ? (
              <button
                type="button"
                aria-pressed={video === current}
                onClick={() => setCurrent(video)}
                className={`flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2 text-left transition ${video === current ? 'bg-indigo-50 font-semibold dark:bg-indigo-500/15' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              >
                <Play className={`h-4 w-4 shrink-0 ${video === current ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`} aria-hidden />
                {video.title}
              </button>
            ) : (
              <span className="min-w-0 flex-1 py-2 font-medium">{video.title}</span>
            )}
            <a href={video.youtubeUrl} target="_blank" rel="noreferrer" aria-label={`Mở ${video.title} trên YouTube`} title="Mở trên YouTube" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
              <ExternalLink className="h-4 w-4" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
