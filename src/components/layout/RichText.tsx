import { CodeBlock } from './CodeBlock';

// `code`, x^2, x^{n-1}, 2^(h-1), a_{k-1}, x_n. Tên biến như f_min hay new_node được giữ nguyên.
const TOKEN =
  /(`[^`]+`)|\^\{([^}]+)\}|\^\(([^)]+)\)|\^(-?[A-Za-z0-9]+)|_\{([^}]+)\}|(?<=\b[A-Za-z])_([A-Za-z0-9])(?![A-Za-z0-9_])/g;

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const [whole, code, supBraces, supParens, supWord, subBraces, subWord] = match;
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const sup = supBraces ?? supParens ?? supWord;
    if (code) {
      nodes.push(
        <code key={match.index} className="rounded bg-slate-500/15 px-1 py-0.5 text-[0.875em] break-words">
          {code.slice(1, -1)}
        </code>
      );
    } else if (sup) {
      nodes.push(<sup key={match.index}>{sup}</sup>);
    } else {
      nodes.push(<sub key={match.index}>{subBraces ?? subWord}</sub>);
    }
    last = match.index + whole.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function RichText({ text }: { text: string }) {
  return <>{renderInline(text)}</>;
}

/** Văn bản xen khối code dạng ```cpp ... ```, ``` ... ``` (mã giả) hoặc ```text ... ```. */
export function RichBlocks({ text, textClassName = '' }: { text: string; textClassName?: string }) {
  return (
    <div className="space-y-4">
      {text.split(/(```[a-z]*\n[\s\S]*?\n```)/).map((part, index) => {
        const block = part.match(/^```([a-z]*)\n([\s\S]*?)\n```$/);
        if (!block) {
          const content = part.trim();
          return content ? (
            <p key={index} className={`whitespace-pre-line break-words ${textClassName}`}>
              <RichText text={content} />
            </p>
          ) : null;
        }
        if (block[1] === 'text') {
          return (
            <pre
              key={index}
              className="w-fit max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed dark:border-slate-800 dark:bg-slate-950"
            >
              {block[2]}
            </pre>
          );
        }
        return <CodeBlock key={index} code={block[2]} language={block[1] === 'cpp' ? 'cpp' : 'pseudocode'} />;
      })}
    </div>
  );
}
