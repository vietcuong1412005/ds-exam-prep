import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

interface HubPageLayoutProps {
  title: string;
  onBack: () => void;
  children: ReactNode;
}

/** Khung chung cho trang Thời gian học và Cài đặt. */
export function HubPageLayout({ title, onBack, children }: HubPageLayoutProps) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-medium text-slate-600 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden />
        Quay lại
      </button>
      <h1 className="mt-2 mb-6 text-2xl font-bold">{title}</h1>
      {children}
    </main>
  );
}
