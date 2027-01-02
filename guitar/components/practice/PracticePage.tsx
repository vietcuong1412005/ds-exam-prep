import { href } from '../../lib/route';
import { EarLab } from './EarLab';
import { FretboardLab } from './FretboardLab';
import { RightHandLab } from './RightHandLab';

export const ROOMS = { 'can-dan': 'Cần đàn', 'tay-phai': 'Tay phải', 'cam-am': 'Cảm âm' };
export type Room = keyof typeof ROOMS;
export const isRoom = (page: string): page is Room => page in ROOMS;

export function PracticePage({ room, item }: { room: Room; item?: string }) {
  return (
    <div>
      <nav aria-label="Phòng tập" className="mx-auto mb-5 flex max-w-md rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
        {(Object.keys(ROOMS) as Room[]).map((id) => (
          <a
            key={id}
            href={href(id)}
            aria-current={room === id ? 'page' : undefined}
            className={`flex min-h-10 flex-1 items-center justify-center rounded-lg px-2 text-sm font-semibold whitespace-nowrap transition ${
              room === id ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {ROOMS[id]}
          </a>
        ))}
      </nav>
      <h1 className="sr-only">{ROOMS[room]}</h1>
      {room === 'can-dan' ? <FretboardLab /> : room === 'tay-phai' ? <RightHandLab item={item} /> : <EarLab item={item} />}
    </div>
  );
}
