import { useState } from 'react';
import { Check, ChevronRight, Copy } from 'lucide-react';
import type { CodingProblem, CodingStatus } from '../../types/dsa';
import { LEVEL_LABELS } from '../../utils/practiceData';
import { CodeBlock } from '../layout/CodeBlock';
import { RichText } from '../layout/RichText';
import { CARD, Segmented } from '../layout/ui';

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Sao chép ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          // Trình duyệt chặn clipboard
        }
      }}
      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2 text-sm text-slate-600 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
      {copied ? 'Đã chép' : 'Chép'}
    </button>
  );
}

function SampleBox({ title, text, copyLabel }: { title: string; text: string; copyLabel: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-center justify-between py-1.5 pl-4 pr-2">
        <span className="text-sm font-medium">{title}</span>
        <CopyButton text={text} label={copyLabel} />
      </div>
      <pre className="max-h-72 overflow-auto px-4 pb-3 text-sm leading-relaxed">{text}</pre>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-1.5 max-w-prose whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">{children}</div>
    </section>
  );
}

function Reveal({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border border-slate-200 dark:border-slate-800">
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 py-2 font-medium [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
        {title}
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

interface CodingProblemDetailProps {
  problem: CodingProblem;
  groupLabel: string;
  status: CodingStatus | null;
  onStatusChange: (status: CodingStatus | null) => void;
}

export function CodingProblemDetail({ problem, groupLabel, status, onStatusChange }: CodingProblemDetailProps) {
  return (
    <article className={`${CARD} p-5 sm:p-7`}>
      <h2 className="text-xl font-bold">{problem.title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        {[problem.source, groupLabel, LEVEL_LABELS[problem.level]].join(' · ')}
      </p>
      <Segmented
        label="Trạng thái bài"
        value={status ?? 'todo'}
        onChange={(value) => onStatusChange(value === 'todo' ? null : value)}
        className="mt-4 w-full sm:w-auto"
        options={[
          { value: 'todo', label: 'Chưa làm' },
          { value: 'done', label: 'Đã làm' },
          { value: 'review', label: 'Cần xem lại' },
        ]}
      />

      <Section title="Đề bài"><RichText text={problem.statement} /></Section>
      <Section title="Input"><RichText text={problem.input} /></Section>
      <Section title="Output"><RichText text={problem.output} /></Section>
      <Section title="Ràng buộc"><RichText text={problem.constraints.join('\n')} /></Section>

      <section className="mt-6">
        <h3 className="font-semibold">Test mẫu</h3>
        <div className="mt-2 space-y-4">
          {problem.samples.map((sample, index) => (
            <div key={index}>
              <div className="grid gap-3 sm:grid-cols-2">
                <SampleBox title="Input" text={sample.input} copyLabel={`input mẫu ${index + 1}`} />
                <SampleBox title="Output" text={sample.output} copyLabel={`output mẫu ${index + 1}`} />
              </div>
              {(sample.note || sample.selfMade) && (
                <p className="mt-2 max-w-prose text-sm text-slate-600 dark:text-slate-400">
                  {[sample.note, sample.selfMade && 'Test tự tạo, không phải từ đề gốc.'].filter(Boolean).join(' ')}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <Section title="Độ phức tạp"><RichText text={problem.complexity} /></Section>

      <div className="mt-6 space-y-3">
        <Reveal title="Gợi ý ý tưởng">
          <p className="max-w-prose whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
            <RichText text={problem.hint} />
          </p>
        </Reveal>
        <Reveal title="Code mẫu C++17">
          <CodeBlock code={problem.solution.trimEnd()} title={`${problem.id}.cpp`} language="cpp" />
        </Reveal>
      </div>
    </article>
  );
}
