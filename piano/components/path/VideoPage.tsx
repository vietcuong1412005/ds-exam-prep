import { ChevronDown } from 'lucide-react';
import { CARD } from '../../../src/components/layout/ui';
import { findLesson, lessonNumber, lessonPath, sources, findSource, videos } from '../../lib/course';
import { href } from '../../lib/route';
import type { VideoPick } from '../../types';
import { VideoCard } from './VideoCard';

const minutes = (list: VideoPick[]) => Math.round(list.reduce((sum, video) => sum + findSource(video.code).durationSec, 0) / 60);

/** Trả lời câu hỏi: trong 63 video, cái nào cần xem */
export function VideoPage() {
  const watch = videos.filter((video) => video.use === 'watch');
  const songs = videos.filter((video) => video.use === 'song');
  const skip = videos.filter((video) => video.use === 'skip');
  return (
    <div>
      <h1 className="text-2xl font-bold">Video nào cần xem</h1>
      <p className="mt-2 text-slate-700 dark:text-slate-300">
        Chỉ cần {watch.length} trong {sources.length} video, khoảng {minutes(watch)} phút. Đó là những chỗ phải nhìn tay người chơi hoặc nghe trọn bài. Danh sách này dựa vào tên, loại bài và độ dài, chưa dựa vào nội dung từng video.
      </p>

      <Group title={`Nên xem (${watch.length})`} list={watch} />
      <section className="mt-9">
        <h2 className="text-lg font-bold">Xem khi muốn tập bài đó ({songs.length})</h2>
        <p className="mt-1 text-slate-700 dark:text-slate-300">Các bài này còn bản quyền nên trang không chép nốt. Học tới bài ghi bên dưới là đủ sức tập theo video.</p>
        <List list={songs} prefix="Sau" />
      </section>

      <details className="group mt-9">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-lg font-bold">
          Không cần xem ({skip.length})
          <ChevronDown className="h-5 w-5 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <p className="mt-1 text-slate-700 dark:text-slate-300">Nội dung đã có trong bài học, làm trực tiếp nhanh hơn ngồi xem {Math.round(minutes(skip) / 60)} tiếng.</p>
        <ul className={`${CARD} mt-3 divide-y divide-slate-100 px-4 sm:px-5 dark:divide-slate-800`}>
          {skip.map((video) => {
            const lesson = findLesson(video.lesson)!;
            return (
              <li key={video.code} className="flex flex-wrap items-center justify-between gap-x-4 py-2.5">
                <a href={findSource(video.code).youtubeUrl} target="_blank" rel="noreferrer" className="min-w-0 hover:underline">
                  {video.title}
                </a>
                <a href={href(lessonPath(lesson))} className="text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">
                  Học ở Bài {lessonNumber(lesson)}
                </a>
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}

function Group({ title, list }: { title: string; list: VideoPick[] }) {
  return (
    <section className="mt-7">
      <h2 className="text-lg font-bold">{title}</h2>
      <List list={list} prefix="Xem cùng" />
    </section>
  );
}

function List({ list, prefix }: { list: VideoPick[]; prefix: string }) {
  return (
    <ul className={`${CARD} mt-3 divide-y divide-slate-100 px-4 sm:px-5 dark:divide-slate-800`}>
      {list.map((video) => {
        const lesson = findLesson(video.lesson)!;
        return (
          <li key={video.code} className="py-4">
            <VideoCard video={video}>
              <a href={href(lessonPath(lesson))} className="mt-1 inline-block text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-300">
                {prefix} Bài {lessonNumber(lesson)}: {lesson.title}
              </a>
            </VideoCard>
          </li>
        );
      })}
    </ul>
  );
}
