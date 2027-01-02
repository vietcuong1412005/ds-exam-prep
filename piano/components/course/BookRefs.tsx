import { useSyncExternalStore } from 'react';
import { FileUp } from 'lucide-react';
import type { BookId, BookRef } from '../../types';

const BOOKS: Record<BookId, string> = { beyer: 'Beyer Op. 101', czerny: 'Czerny Op. 599', omt: 'Open Music Theory' };

/** Sách người học tự mở từ máy, chỉ giữ trong lúc trang còn mở và không tải đi đâu */
let files: Partial<Record<BookId, string>> = {};
const listeners = new Set<() => void>();
function openBook(book: BookId, file: File) {
  const old = files[book];
  if (old) URL.revokeObjectURL(old);
  files = { ...files, [book]: URL.createObjectURL(file) };
  listeners.forEach((listener) => listener());
}
const useBooks = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => files
  );

export function BookRefs({ refs }: { refs: BookRef[] }) {
  const books = useBooks();
  const order = (Object.keys(BOOKS) as BookId[]).filter((book) => refs.some((ref) => ref.book === book));
  return (
    <div className="space-y-5">
      {order.map((book) => (
        <div key={book}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">{BOOKS[book]}</h3>
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 text-sm font-medium text-indigo-600 focus-within:underline hover:underline dark:text-indigo-400">
              <FileUp className="h-4 w-4" aria-hidden />
              {books[book] ? 'Đổi file' : 'Mở file PDF trên máy'}
              <input type="file" accept="application/pdf" className="sr-only" onChange={(event) => event.target.files?.[0] && openBook(book, event.target.files[0])} />
            </label>
          </div>
          <ul className="mt-1 space-y-1.5 text-sm">
            {refs
              .filter((ref) => ref.book === book)
              .map((ref) => (
                <li key={`${ref.page}${ref.label}`}>
                  {books[book] ? (
                    <a href={`${books[book]}#page=${ref.page}`} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                      {ref.label}, trang {ref.page}
                    </a>
                  ) : (
                    <span className="font-medium">
                      {ref.label}, trang {ref.page}
                    </span>
                  )}
                  <span className="text-slate-600 dark:text-slate-400">: {ref.note}</span>
                </li>
              ))}
          </ul>
        </div>
      ))}
      <p className="text-sm text-slate-500 dark:text-slate-400">Số trang là trang của file PDF. File chỉ mở trong trình duyệt này, mỗi lần tải lại trang phải chọn lại.</p>
    </div>
  );
}
