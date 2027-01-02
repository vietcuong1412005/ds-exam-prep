import { Check, ChevronRight } from 'lucide-react';
import { href } from '../../lib/route';

export interface LinkItem {
  to: string;
  title: string;
  detail?: string;
  done?: boolean;
}

/** Danh sách mở sang trang khác, mỗi dòng một mục */
export function LinkList({ items }: { items: LinkItem[] }) {
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {items.map(({ to, title, detail, done }) => (
        <li key={to}>
          <a href={href(to)} className="group flex min-h-12 items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-400">{title}</span>
              {detail && <span className="block text-sm text-slate-500 dark:text-slate-400">{detail}</span>}
            </span>
            {done && <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Đã đánh sạch" />}
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden />
          </a>
        </li>
      ))}
    </ul>
  );
}
