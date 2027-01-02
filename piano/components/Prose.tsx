import { Fragment } from 'react';

/** Đoạn văn có chữ đậm viết bằng **...** */
export function Prose({ text }: { text: string }) {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-slate-900 dark:text-white">{part}</strong> : <Fragment key={i}>{part}</Fragment>));
}
