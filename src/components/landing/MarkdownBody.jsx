import { Fragment } from 'react';

/** Minimal markdown to React for marketing posts (h1/h2/h3/p/ul, links, *em* and **strong**). */
export default function MarkdownBody({ source }) {
  const blocks = String(source || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .split(/\n{2,}/);

  return (
    <div className="prose">
      {blocks.map((raw, i) => {
        const block = raw.trim();
        if (!block) return null;
        const heading = /^(#{1,3})\s+(.*)$/.exec(block.split('\n')[0]);
        if (heading) {
          const Tag = `h${heading[1].length}`;
          const rest = block.split('\n').slice(1).join('\n').trim();
          return (
            <Fragment key={i}>
              <Tag>{inline(heading[2])}</Tag>
              {rest ? <MarkdownBlock text={rest} /> : null}
            </Fragment>
          );
        }
        return <MarkdownBlock key={i} text={block} />;
      })}
    </div>
  );
}

function MarkdownBlock({ text }) {
  const lines = text.split('\n');
  const listStart = lines.findIndex((l) => /^[-*]\s+/.test(l.trim()));
  if (listStart >= 0) {
    const before = lines.slice(0, listStart).join(' ').trim();
    const items = lines
      .slice(listStart)
      .map((l) => l.trim())
      .filter((l) => /^[-*]\s+/.test(l))
      .map((l) => l.replace(/^[-*]\s+/, ''));
    return (
      <>
        {before ? <p>{inline(before)}</p> : null}
        <ul>
          {items.map((item, j) => (
            <li key={j}>{inline(item)}</li>
          ))}
        </ul>
      </>
    );
  }
  return <p>{inline(text.replace(/\n/g, ' '))}</p>;
}

function inline(text) {
  const parts = [];
  const re = /(\[[^\]]+\]\((?:https?:\/\/|\/)[^)\s]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0;
  let match;
  let key = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith('[')) {
      const m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      const external = /^https?:/.test(m[2]);
      parts.push(
        <a key={key++} href={m[2]} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{m[1]}</a>,
      );
    } else if (token.startsWith('**')) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
    } else {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
    }
    last = match.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.map((p, i) => <Fragment key={i}>{p}</Fragment>);
}
