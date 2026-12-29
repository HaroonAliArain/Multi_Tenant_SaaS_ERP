/**
 * Lightweight markdown-ish renderer for AI answers (no extra dependency).
 * Supports headings, bullets, numbered lists, bold, and paragraphs.
 */
function renderInline(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export function AssistantMessageContent({ content, isTyping = false }) {
  const lines = String(content || "").split("\n");
  const blocks = [];
  let listBuffer = null;

  const flushList = () => {
    if (!listBuffer) return;
    const Tag = listBuffer.type === "ol" ? "ol" : "ul";
    blocks.push(
      <Tag
        key={`list-${blocks.length}`}
        className={`my-1.5 space-y-1 pl-4 ${
          listBuffer.type === "ol" ? "list-decimal" : "list-disc"
        } marker:text-slate-400`}
      >
        {listBuffer.items.map((item, i) => (
          <li key={i} className="leading-relaxed text-slate-700">
            {renderInline(item)}
          </li>
        ))}
      </Tag>
    );
    listBuffer = null;
  };

  lines.forEach((rawLine, lineIndex) => {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      return;
    }

    const bullet = trimmed.match(/^[-*•]\s+(.+)$/);
    const numbered = trimmed.match(/^\d+[.)]\s+(.+)$/);

    if (bullet || numbered) {
      const type = numbered ? "ol" : "ul";
      const text = (bullet || numbered)[1];
      if (!listBuffer || listBuffer.type !== type) {
        flushList();
        listBuffer = { type, items: [text] };
      } else {
        listBuffer.items.push(text);
      }
      return;
    }

    flushList();

    if (/^#{1,3}\s+/.test(trimmed)) {
      const text = trimmed.replace(/^#{1,3}\s+/, "");
      blocks.push(
        <p
          key={`h-${lineIndex}`}
          className="mt-2 mb-1 text-[13px] font-semibold tracking-tight text-slate-900 first:mt-0"
        >
          {renderInline(text)}
        </p>
      );
      return;
    }

    blocks.push(
      <p key={`p-${lineIndex}`} className="my-1 leading-relaxed text-slate-700 first:mt-0">
        {renderInline(trimmed)}
      </p>
    );
  });

  flushList();

  return (
    <div className="text-xs sm:text-[13px]">
      {blocks.length > 0 ? blocks : <p className="text-slate-700">{content}</p>}
      {isTyping && (
        <span
          className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-[2px] bg-slate-700 align-middle animate-pulse"
          aria-hidden
        />
      )}
    </div>
  );
}
