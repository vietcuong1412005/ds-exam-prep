import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  code: string;
  title?: string;
  language?: 'cpp' | 'pseudocode';
}

const KEYWORDS = new Set([
  'int', 'void', 'bool', 'char', 'float', 'double', 'long', 'const', 'struct', 'class',
  'public', 'private', 'return', 'if', 'else', 'then', 'for', 'to', 'do', 'while',
  'break', 'continue', 'new', 'delete', 'true', 'false', 'NULL', 'nullptr', 'using',
  'namespace', 'std', 'vector', 'list', 'queue', 'stack', 'string', 'and', 'or', 'not',
  'in', 'end', 'infinity',
]);

function highlightLine(line: string) {
  const commentIdx = line.indexOf('//');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens = codePart.split(/(\s+|[(){}[\];,.<>=!+\-*/&|:"'])/g).filter(Boolean);

  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.startsWith('#')) {
          return (
            <span key={i} className="text-fuchsia-600 dark:text-fuchsia-400">
              {tok}
            </span>
          );
        }
        if (KEYWORDS.has(tok)) {
          return (
            <span key={i} className="font-medium text-indigo-600 dark:text-indigo-400">
              {tok}
            </span>
          );
        }
        if (/^\d+$/.test(tok)) {
          return (
            <span key={i} className="text-amber-600 dark:text-amber-300">
              {tok}
            </span>
          );
        }
        return <span key={i}>{tok}</span>;
      })}
      {commentPart && (
        <span className="italic text-slate-400 dark:text-slate-500">{commentPart}</span>
      )}
    </>
  );
}

export function CodeBlock({ code, title, language = 'cpp' }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some non-HTTPS contexts
    }
  };

  const lines = code.split('\n');

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2 text-xs dark:border-slate-800">
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {language === 'cpp' ? 'C/C++' : 'Pseudocode'}
          </span>
          {title && <span className="truncate font-medium">{title}</span>}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          title="Sao chép code"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Đã chép' : 'Copy'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-[13px] leading-relaxed text-slate-800 dark:text-slate-200">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="flex">
              <span className="mr-4 inline-block w-5 shrink-0 select-none text-right text-xs text-slate-400 dark:text-slate-600">
                {idx + 1}
              </span>
              <span className="whitespace-pre">{highlightLine(line)}</span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
